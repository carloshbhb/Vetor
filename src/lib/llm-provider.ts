import OpenAI from 'openai';

type ProviderKind = 'openrouter' | 'groq' | 'nvidia' | 'google' | 'freellmapi';

interface LLMProvider {
  client: OpenAI | null;
  model: string;
  provider: ProviderKind;
}

type OpenRouterCatalogModel = {
  id?: string;
  pricing?: { prompt?: string | number; completion?: string | number };
  architecture?: { input_modalities?: string[]; output_modalities?: string[] };
};

// Ordered by OpenRouter's current free-model adoption ranking, with general
// editorial-capable text models only. Inkling is excluded because its free
// endpoint is scheduled to retire on 2026-11-04; specialized code/moderation,
// embedding and reranking models are not content generators.
export const OPENROUTER_FREE_MODEL_PRIORITY = [
  'nvidia/nemotron-3-ultra-550b-a55b:free',
  'nvidia/nemotron-3.5-super-vl:free',
  'dots-studio/dots-3-note-preview:free',
  'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free',
] as const;

const OPENROUTER_FREE_CATALOG_TTL_MS = 5 * 60_000;
const OPENROUTER_FREE_CATALOG_TIMEOUT_MS = 3_500;
const DEFAULT_GROQ_MODEL = 'openai/gpt-oss-120b';
const DEFAULT_GROQ_FALLBACK_MODEL = 'openai/gpt-oss-20b';
const DEFAULT_GROQ_SECONDARY_FALLBACK_MODEL = 'qwen/qwen3.8-27b';
const DEFAULT_NVIDIA_MODEL = 'nvidia/nemotron-3.5-lightning-30b-a3b';
const DEFAULT_NVIDIA_FALLBACK_MODELS = [
  'nvidia/nemotron-3-ultra-550b-a55b',
  'z-ai/glm-5.3-flash',
];

let cachedProviders: LLMProvider[] | null = null;
let cachedOpenRouterFreeModels: { expiresAt: number; models: string[] } | null = null;
const groqNextAllowedAtByModel = new Map<string, number>();

export type GroqRequestPolicy = {
  maxTokens: number;
  minimumIntervalMs: number;
};

export function getGroqRequestPolicy(model: string, requestedMaxTokens: number): GroqRequestPolicy {
  const requested = Math.max(1, Math.floor(Number(requestedMaxTokens) || 1));
  if (model.startsWith('qwen/')) {
    return { maxTokens: Math.min(requested, 900), minimumIntervalMs: 60_000 };
  }
  if (model.startsWith('openai/gpt-oss')) {
    return { maxTokens: Math.min(requested, 2_600), minimumIntervalMs: 60_000 };
  }
  return { maxTokens: requested, minimumIntervalMs: 30_000 };
}

async function waitForGroqRequestSlot(model: string, deadline: number): Promise<boolean> {
  const policy = getGroqRequestPolicy(model, Number.MAX_SAFE_INTEGER);
  const nextAllowedAt = groqNextAllowedAtByModel.get(model) || 0;
  const waitMs = Math.max(0, nextAllowedAt - Date.now());
  if (Date.now() + waitMs > deadline - 5_000) return false;
  if (waitMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, waitMs));
  }
  if (Date.now() >= deadline - 2_000) return false;
  groqNextAllowedAtByModel.set(model, Date.now() + policy.minimumIntervalMs);
  return true;
}

function isZeroPrice(value: string | number | undefined): boolean {
  return value !== undefined && Number(value) === 0;
}

/** Keeps only curated, currently listed text models with zero input and output pricing. */
export function rankOpenRouterFreeModels(catalog: OpenRouterCatalogModel[]): string[] {
  const available = new Set(
    catalog
      .filter((model) => {
        const id = String(model.id || '');
        const input = model.architecture?.input_modalities || [];
        const output = model.architecture?.output_modalities || [];
        return id.endsWith(':free') &&
          OPENROUTER_FREE_MODEL_PRIORITY.includes(id as (typeof OPENROUTER_FREE_MODEL_PRIORITY)[number]) &&
          isZeroPrice(model.pricing?.prompt) &&
          isZeroPrice(model.pricing?.completion) &&
          input.includes('text') &&
          output.includes('text');
      })
      .map((model) => String(model.id))
  );

  return OPENROUTER_FREE_MODEL_PRIORITY.filter((id) => available.has(id));
}

export function limitProviderModelCounts<T extends { provider: ProviderKind }>(
  providers: T[],
  limits: Partial<Record<ProviderKind, number>> = {},
): T[] {
  const used = new Map<ProviderKind, number>();
  return providers.filter((provider) => {
    const limit = limits[provider.provider];
    if (limit === undefined) return true;
    const count = used.get(provider.provider) || 0;
    if (count >= Math.max(0, Math.floor(limit))) return false;
    used.set(provider.provider, count + 1);
    return true;
  });
}

export function buildLLMProviderOrder(
  hasOpenRouter: boolean,
  hasGroq: boolean,
  hasNvidia: boolean,
  hasFreeLLMApi = false,
  hasGoogle = false,
): ProviderKind[] {
  return [
    ...(hasOpenRouter ? ['openrouter' as const] : []),
    ...(hasGroq ? ['groq' as const] : []),
    ...(hasNvidia ? ['nvidia' as const] : []),
    // Use the existing Google AI key as a native JSON-capable fallback before
    // the final OpenAI-compatible FreeLLMAPI gateway.
    ...(hasGoogle ? ['google' as const] : []),
    ...(hasFreeLLMApi ? ['freellmapi' as const] : []),
  ];
}

/**
 * FreeLLMAPI exposes the OpenAI-compatible API under /v1. Accept either the
 * origin or a full /v1 base URL, but reject credentials/query strings and
 * insecure remote HTTP in production.
 */
export function normalizeFreeLLMApiBaseURL(
  raw: string,
  requireHttps = process.env.NODE_ENV === 'production',
): string {
  const value = raw.trim();
  if (!value) throw new Error('FREELLMAPI_BASE_URL está vazio.');

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error('FREELLMAPI_BASE_URL precisa ser uma URL absoluta.');
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error('FREELLMAPI_BASE_URL deve usar HTTP ou HTTPS.');
  }
  if (url.username || url.password) {
    throw new Error('Não coloque credenciais dentro de FREELLMAPI_BASE_URL.');
  }
  if (url.search || url.hash) {
    throw new Error('FREELLMAPI_BASE_URL não pode conter query string ou fragmento.');
  }

  const hostname = url.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  const isLoopback = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
  if (requireHttps && url.protocol !== 'https:' && !isLoopback) {
    throw new Error('FREELLMAPI_BASE_URL deve usar HTTPS em produção; HTTP só é permitido para localhost.');
  }

  const pathname = url.pathname.replace(/\/+$/, '');
  url.pathname = pathname.endsWith('/v1') ? pathname : pathname + '/v1';
  return url.toString().replace(/\/+$/, '');
}

async function getOpenRouterFreeModels(apiKey: string): Promise<string[]> {
  if (cachedOpenRouterFreeModels && cachedOpenRouterFreeModels.expiresAt > Date.now()) {
    return cachedOpenRouterFreeModels.models;
  }

  try {
    // Use the authenticated catalog: it reflects this API key's actual model
    // access, including account-level data-policy/guardrail restrictions.
    // The public catalog can list free models that this key is not allowed to call.
    const response = await fetch('https://openrouter.ai/api/v1/models', {
      headers: { Authorization: 'Bearer ' + apiKey },
      signal: AbortSignal.timeout(OPENROUTER_FREE_CATALOG_TIMEOUT_MS),
      cache: 'no-store',
    });
    if (!response.ok) throw new Error('OpenRouter model catalog HTTP ' + response.status);

    const body = await response.json() as { data?: OpenRouterCatalogModel[] };
    const curated = rankOpenRouterFreeModels(Array.isArray(body.data) ? body.data : []);
    // This is a free-only router; it is used only when the curated catalog
    // temporarily fails to expose any of the known zero-priced chat models.
    const selected = buildOpenRouterFreeModelOrder(curated);
    cachedOpenRouterFreeModels = {
      expiresAt: Date.now() + OPENROUTER_FREE_CATALOG_TTL_MS,
      models: selected,
    };
    console.log('[LLM] OpenRouter free catalog: ' + selected.join(', '));
    return selected;
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.warn('[LLM] OpenRouter free catalog unavailable; using the free-only auto-router: ' + detail.slice(0, 180));
    return ['openrouter/free'];
  }
}

function uniqueModels(values: Array<string | undefined>): string[] {
  const models: string[] = [];
  for (const value of values) {
    const model = String(value || '').trim();
    if (model && !models.includes(model)) models.push(model);
  }
  return models;
}

export function buildGroqModelOrder(configuredPrimary?: string, configuredFallback?: string): string[] {
  // GPT-OSS 120B produced valid Vetor scripts but its daily quota can be
  // exhausted. GPT-OSS 20B is a separate Groq model with an independent
  // per-model quota; Qwen remains the final Groq alternate.
  return uniqueModels([
    DEFAULT_GROQ_MODEL,
    DEFAULT_GROQ_FALLBACK_MODEL,
    configuredPrimary,
    DEFAULT_GROQ_SECONDARY_FALLBACK_MODEL,
    configuredFallback,
  ]);
}

export function buildOpenRouterFreeModelOrder(curatedModels: string[]): string[] {
  // The script generator currently permits only two OpenRouter attempts per
  // request to preserve time for Groq and NVIDIA. Put the free-only router
  // second so it is actually reached after one account-verified model instead
  // of being stranded behind the full curated catalog.
  const [primary, ...remaining] = curatedModels;
  return uniqueModels([primary, "openrouter/free", ...remaining]);
}

function configuredProviders(): LLMProvider[] {
  if (cachedProviders) return cachedProviders;

  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
  const groqKey = process.env.GROQ_API_KEY?.trim();
  const nvidiaKey = process.env.NVIDIA_API_KEY?.trim();
  const googleAiKey = process.env.GOOGLE_AI_API_KEY?.trim();
  const googleModel = process.env.GEMINI_SCRIPT_MODEL?.trim() || process.env.GEMINI_RESEARCH_MODEL?.trim() || 'gemini-2.5-flash';
  const freeLlmApiKey = process.env.FREELLMAPI_API_KEY?.trim();
  const freeLlmApiBaseURLValue = process.env.FREELLMAPI_BASE_URL?.trim();
  let freeLlmApiBaseURL: string | null = null;

  if (freeLlmApiKey && freeLlmApiBaseURLValue) {
    try {
      freeLlmApiBaseURL = normalizeFreeLLMApiBaseURL(freeLlmApiBaseURLValue);
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'URL inválida';
      console.warn('[LLM] FreeLLMAPI desativado: ' + detail);
    }
  } else if (freeLlmApiKey || freeLlmApiBaseURLValue) {
    console.warn('[LLM] FreeLLMAPI exige FREELLMAPI_API_KEY e FREELLMAPI_BASE_URL; integração ignorada até configurar ambos.');
  }

  const order = buildLLMProviderOrder(
    Boolean(openRouterKey),
    Boolean(groqKey),
    Boolean(nvidiaKey),
    Boolean(freeLlmApiKey && freeLlmApiBaseURL),
    Boolean(googleAiKey),
  );
  const groqModels = buildGroqModelOrder(
    process.env.GROQ_MODEL,
    process.env.GROQ_FALLBACK_MODEL,
  );
  const nvidiaModels = uniqueModels([
    DEFAULT_NVIDIA_MODEL,
    process.env.NVIDIA_MODEL,
    process.env.NVIDIA_FALLBACK_MODEL,
    ...DEFAULT_NVIDIA_FALLBACK_MODELS,
  ]);

  const providers: LLMProvider[] = [];
  for (const provider of order) {
    if (provider === 'openrouter' && openRouterKey) {
      providers.push({
        provider,
        model: OPENROUTER_FREE_MODEL_PRIORITY[0],
        client: new OpenAI({
          apiKey: openRouterKey,
          baseURL: 'https://openrouter.ai/api/v1',
          defaultHeaders: {
            'HTTP-Referer': 'https://www.vetor.blog',
            'X-Title': 'Vetor.blog',
          },
          timeout: 60_000,
          maxRetries: 0,
        }),
      });
    } else if (provider === 'groq' && groqKey) {
      for (const model of groqModels) {
        providers.push({
          provider,
          model,
          client: new OpenAI({
            apiKey: groqKey,
            baseURL: 'https://api.groq.com/openai/v1',
            timeout: 45_000,
            maxRetries: 0,
          }),
        });
      }
    } else if (provider === 'nvidia' && nvidiaKey) {
      for (const model of nvidiaModels) {
        providers.push({
          provider,
          model,
          client: new OpenAI({
            apiKey: nvidiaKey,
            baseURL: 'https://integrate.api.nvidia.com/v1',
            timeout: 65_000,
            maxRetries: 0,
          }),
        });
      }
    } else if (provider === 'google' && googleAiKey) {
      providers.push({ provider, model: googleModel, client: null });
    } else if (provider === 'freellmapi' && freeLlmApiKey && freeLlmApiBaseURL) {
      providers.push({
        provider,
        model: process.env.FREELLMAPI_MODEL?.trim() || 'auto',
        client: new OpenAI({
          apiKey: freeLlmApiKey,
          baseURL: freeLlmApiBaseURL,
          timeout: 60_000,
          maxRetries: 0,
        }),
      });
    }
  }

  cachedProviders = providers;
  return providers;
}

export function getLLMProvider(): LLMProvider {
  const provider = configuredProviders()[0];
  if (!provider) {
    throw new Error('[LLM] Nenhuma credencial de IA configurada. Configure OPENROUTER_API_KEY, GROQ_API_KEY, NVIDIA_API_KEY, GOOGLE_AI_API_KEY ou FREELLMAPI_API_KEY + FREELLMAPI_BASE_URL.');
  }
  return provider;
}

function getHttpStatus(error: unknown): number {
  if (typeof error === 'object' && error !== null && 'status' in error) {
    return Number((error as { status?: unknown }).status) || 0;
  }
  return 0;
}

function extractText(content: unknown): string {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => part && typeof part === 'object' && 'text' in part ? String((part as { text?: unknown }).text || '') : '')
      .join('');
  }
  return '';
}

function correctionPrompt(userPrompt: string): string {
  return [
    userPrompt,
    '',
    'CORREÇÃO OBRIGATÓRIA: a resposta anterior não passou pelo validador. Gere novamente do início, cumpra todos os campos, marcadores e limites solicitados, sem introdução, sem raciocínio interno e sem cercas de código. Retorne somente a saída final no formato solicitado.',
  ].join('\n');
}

export async function chatCompletion(params: {
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
  maxTokens?: number;
  responseFormat?: { type: 'json_object' };
  model?: string;
  validateResponse?: (content: string) => boolean;
  timeoutMs?: number;
  deadlineMs?: number;
  maxAttemptsPerModel?: number;
  maxOpenRouterModels?: number;
  providerTimeouts?: Partial<Record<ProviderKind, number>>;
  maxAttemptsByProvider?: Partial<Record<ProviderKind, number>>;
  maxModelsByProvider?: Partial<Record<ProviderKind, number>>;
}): Promise<string> {
  const providers = limitProviderModelCounts(configuredProviders(), params.maxModelsByProvider);
  if (!providers.length) {
    throw new Error('[LLM] Nenhuma credencial de IA configurada. Configure OPENROUTER_API_KEY, GROQ_API_KEY, NVIDIA_API_KEY, GOOGLE_AI_API_KEY ou FREELLMAPI_API_KEY + FREELLMAPI_BASE_URL.');
  }

  const deadline = Date.now() + (params.deadlineMs ?? 220_000);
  const groqBudgetMs = params.providerTimeouts?.groq ?? params.timeoutMs ?? 15_000;
  const nvidiaBudgetMs = params.providerTimeouts?.nvidia ?? params.timeoutMs ?? 35_000;
  const googleBudgetMs = params.providerTimeouts?.google ?? params.timeoutMs ?? 55_000;
  const freeLlmApiBudgetMs = params.providerTimeouts?.freellmapi ?? params.timeoutMs ?? 30_000;
  const maxOpenRouterModels = Math.max(1, Math.min(8, Math.floor(params.maxOpenRouterModels ?? 8)));
  const requestedAttempts = Math.max(1, Math.min(2, Math.floor(params.maxAttemptsPerModel ?? 1)));
  let lastFailure = 'nenhum provedor respondeu';

  for (let providerIndex = 0; providerIndex < providers.length; providerIndex += 1) {
    const provider = providers[providerIndex];
    if (Date.now() >= deadline - 1_000) break;

    let models = [provider.model];
    if (provider.provider === 'openrouter') {
      const freeModels = await getOpenRouterFreeModels(process.env.OPENROUTER_API_KEY?.trim() || '');
      if (params.model) {
        if (!freeModels.includes(params.model)) {
          lastFailure = 'o modelo OpenRouter solicitado não está no catálogo gratuito validado';
          console.warn('[LLM] ' + lastFailure + '; nenhum modelo pago será chamado.');
          continue;
        }
        models = [params.model];
      } else {
        models = freeModels.slice(0, maxOpenRouterModels);
      }
    } else if (params.model && providerIndex === 0) {
      // Preserve explicit model selection for provider-isolated maintenance scripts.
      models = [params.model];
    }

    for (let modelIndex = 0; modelIndex < models.length; modelIndex += 1) {
      const model = models[modelIndex];
      const remainingMs = deadline - Date.now();
      if (remainingMs < 2_500) break;

      // Reserve time only for providers that are still ahead in this ordered chain.
      // Reserving an already-failed provider used to steal time from NVIDIA/Google.
      const hasLaterProvider = (kind: ProviderKind) => providers.some((candidate, index) =>
        index > providerIndex && candidate.provider === kind
      );
      const reserveForGroq = hasLaterProvider('groq') ? groqBudgetMs : 0;
      const reserveForNvidia = hasLaterProvider('nvidia') ? nvidiaBudgetMs : 0;
      const reserveForGoogle = hasLaterProvider('google') ? googleBudgetMs : 0;
      const reserveForFreeLLMApi = hasLaterProvider('freellmapi') ? freeLlmApiBudgetMs : 0;
      const safetyReserve = (reserveForGroq || reserveForNvidia || reserveForGoogle || reserveForFreeLLMApi) ? 1_000 : 500;
      const openRouterAttemptsLeft = models.length - modelIndex;
      const providerAttempts = Math.max(1, Math.min(2, Math.floor(params.maxAttemptsByProvider?.[provider.provider] ?? requestedAttempts)));
      const configuredTimeout = params.providerTimeouts?.[provider.provider] ?? params.timeoutMs ??
        (provider.provider === 'openrouter' ? 45_000 : provider.provider === 'groq' ? 15_000 : provider.provider === 'nvidia' ? 35_000 : provider.provider === 'google' ? 55_000 : 30_000);
      const availableBeforeFallback = remainingMs - reserveForGroq - reserveForNvidia - reserveForGoogle - reserveForFreeLLMApi - safetyReserve;
      const allocatedTimeout = provider.provider === 'openrouter'
        ? Math.floor(availableBeforeFallback / openRouterAttemptsLeft)
        : provider.provider === 'groq'
          ? remainingMs - reserveForGroq - reserveForNvidia - reserveForGoogle - reserveForFreeLLMApi - safetyReserve
          : provider.provider === 'nvidia'
            ? remainingMs - reserveForNvidia - reserveForGoogle - reserveForFreeLLMApi - safetyReserve
            : provider.provider === 'google'
              ? remainingMs - reserveForFreeLLMApi - safetyReserve
              : remainingMs - safetyReserve;
      const requestTimeoutMs = Math.floor(Math.min(configuredTimeout, allocatedTimeout));
      const perAttemptTimeoutMs = provider.provider === 'google'
        ? Math.floor(requestTimeoutMs / providerAttempts)
        : requestTimeoutMs;
      if (perAttemptTimeoutMs < 2_000) {
        console.warn('[LLM] Tempo insuficiente para ' + provider.provider + '/' + model + '; preservando a janela do próximo fallback.');
        break;
      }

      for (let attempt = 0; attempt < providerAttempts; attempt += 1) {
        if (provider.provider === 'groq' && !(await waitForGroqRequestSlot(model, deadline))) {
          lastFailure = 'Groq/' + model + ' sem janela de tokens disponível antes do limite desta geração';
          console.warn('[LLM] ' + lastFailure + '; tentando o próximo fallback.');
          break;
        }
        const requestRemainingMs = deadline - Date.now();
        const timeoutMs = Math.floor(Math.min(perAttemptTimeoutMs, requestRemainingMs - safetyReserve));
        if (timeoutMs < 2_000) break;

        try {
          const groqPolicy = provider.provider === 'groq'
            ? getGroqRequestPolicy(model, params.maxTokens ?? 3_000)
            : null;
          const requestedOutputTokens = groqPolicy?.maxTokens ?? (params.maxTokens ?? 3_000);
          const createParams: Record<string, unknown> = {
            model,
            messages: [
              { role: 'system', content: params.systemPrompt },
              { role: 'user', content: attempt === 0 ? params.userPrompt : correctionPrompt(params.userPrompt) },
            ],
            temperature: params.temperature ?? 0.6,
            max_tokens: requestedOutputTokens,
          };

          if (provider.provider === 'groq') {
            // Groq's GPT-OSS endpoint uses max_completion_tokens (max_tokens is deprecated).
            createParams.max_completion_tokens = requestedOutputTokens;
            delete createParams.max_tokens;
            if (params.responseFormat) {
              createParams.response_format = params.responseFormat;
              // GPT-OSS requires an explicit reasoning format when JSON mode is enabled.
              createParams.reasoning_format = 'hidden';
            }
            if (model.startsWith('openai/gpt-oss')) createParams.reasoning_effort = 'low';
          } else if ((provider.provider === 'nvidia' || provider.provider === 'freellmapi') && params.responseFormat) {
            // FreeLLMAPI advertises OpenAI-compatible structured outputs; retain
            // the caller's JSON contract on the final gateway fallback too.
            createParams.response_format = params.responseFormat;
          }

          const requestOptions = {
            timeout: timeoutMs,
            signal: AbortSignal.timeout(timeoutMs),
            maxRetries: 0,
          };

          const startedAt = Date.now();
          let content = '';
          let servedModel = model;

          if (provider.provider === 'google') {
            const apiKey = process.env.GOOGLE_AI_API_KEY?.trim();
            if (!apiKey) throw new Error('GOOGLE_AI_API_KEY ausente durante a geração.');
            const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/' +
              encodeURIComponent(model) + ':generateContent';
            const generationConfig: Record<string, unknown> = {
              temperature: params.temperature ?? 0.6,
              maxOutputTokens: params.maxTokens ?? 3_000,
              ...(params.responseFormat ? { responseMimeType: 'application/json' } : {}),
            };
            const response = await fetch(endpoint, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': apiKey,
              },
              body: JSON.stringify({
                systemInstruction: { parts: [{ text: params.systemPrompt }] },
                contents: [{ role: 'user', parts: [{ text: attempt === 0 ? params.userPrompt : correctionPrompt(params.userPrompt) }] }],
                generationConfig,
              }),
              signal: AbortSignal.timeout(timeoutMs),
              cache: 'no-store',
            });
            const payload = await response.json().catch(() => ({})) as Record<string, any>;
            if (!response.ok) {
              const detail = String(payload?.error?.message || 'resposta sem detalhe').replace(/\s+/g, ' ').slice(0, 180);
              throw Object.assign(new Error('Google AI HTTP ' + response.status + ': ' + detail), { status: response.status });
            }
            const parts = payload?.candidates?.[0]?.content?.parts;
            content = extractText(Array.isArray(parts) ? parts : []);
            servedModel = model;
          } else if (provider.provider === 'nvidia' && model.includes('nemotron-3.5-lightning')) {
            if (!provider.client) throw new Error('Cliente OpenAI-compatible não configurado para ' + provider.provider + '.');
            const stream = await provider.client.chat.completions.create({
              ...createParams,
              stream: true,
              chat_template_kwargs: { enable_thinking: false, force_nonempty_content: true },
            } as any, requestOptions) as any;

            for await (const chunk of stream) {
              const delta = chunk?.choices?.[0]?.delta?.content;
              if (typeof delta === 'string') content += delta;
            }
          } else {
            if (!provider.client) throw new Error('Cliente OpenAI-compatible não configurado para ' + provider.provider + '.');
            const response = await provider.client.chat.completions.create(createParams as any, requestOptions);
            content = extractText(response.choices[0]?.message?.content);
            servedModel = response.model || model;
          }

          if (!content.trim()) {
            lastFailure = provider.provider + '/' + servedModel + ' retornou conteúdo vazio';
            console.warn('[LLM] ' + lastFailure + '; tentando o próximo modelo/provedor.');
            break;
          }

          if (params.validateResponse && !params.validateResponse(content)) {
            lastFailure = provider.provider + '/' + servedModel + ' reprovado pelo validador de qualidade';
            console.warn('[LLM] ' + lastFailure + '; conteúdo recusado e fallback acionado.');
            if (attempt + 1 < providerAttempts && deadline - Date.now() > safetyReserve + 2_000) continue;
            break;
          }

          const elapsedMs = Date.now() - startedAt;
          console.log('[LLM] Sucesso: ' + provider.provider + ' | modelo: ' + servedModel + ' | ' + elapsedMs + ' ms');
          return content;
        } catch (error: unknown) {
          const status = getHttpStatus(error);
          const detail = error instanceof Error ? error.message.slice(0, 180) : 'erro de rede não identificado';
          lastFailure = provider.provider + '/' + model + ' HTTP ' + (status || 'network/timeout');
          console.warn('[LLM] ' + lastFailure + ': ' + detail + '; tentando o próximo modelo/provedor.');
          if (status === 429 && deadline - Date.now() > safetyReserve + 500) {
            await new Promise((resolve) => setTimeout(resolve, Math.min(250, deadline - Date.now() - safetyReserve)));
          }
          break;
        }
      }
    }
  }

  throw new Error('[LLM] Todos os modelos OpenRouter gratuitos, Groq, NVIDIA, Google Gemini e FreeLLMAPI disponíveis falharam ou foram reprovados. Último resultado: ' + lastFailure);
}
