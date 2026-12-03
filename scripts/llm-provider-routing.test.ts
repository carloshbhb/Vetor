import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import {
  buildLLMProviderOrder,
  limitProviderModelCounts,
  buildGroqModelOrder,
  chatCompletion,
  buildOpenRouterFreeModelOrder,
  OPENROUTER_FREE_MODEL_PRIORITY,
  getGroqRequestPolicy,
  normalizeFreeLLMApiBaseURL,
  rankOpenRouterFreeModels,
} from "../src/lib/llm-provider";

const freeCatalog = [
  {
    id: "dots-studio/dots-3-note-preview:free",
    pricing: { prompt: "0", completion: "0" },
    architecture: { input_modalities: ["text", "image"], output_modalities: ["text"] },
  },
  {
    id: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
    pricing: { prompt: 0, completion: 0 },
    architecture: { input_modalities: ["text", "image"], output_modalities: ["text"] },
  },
  {
    id: "nvidia/nemotron-3.5-super-vl:free",
    pricing: { prompt: "0", completion: "0" },
    architecture: { input_modalities: ["text", "image", "video"], output_modalities: ["text"] },
  },
  {
    id: "nvidia/nemotron-3-ultra-550b-a55b:free",
    pricing: { prompt: "0", completion: "0" },
    architecture: { input_modalities: ["text"], output_modalities: ["text"] },
  },
  {
    id: "nvidia/nemotron-3.5-lightning:free",
    pricing: { prompt: "0", completion: "0" },
    architecture: { input_modalities: ["text"], output_modalities: ["text"] },
  },
  {
    id: "google/gemma-4-31b-it:free",
    pricing: { prompt: "0", completion: "0" },
    architecture: { input_modalities: ["text", "image"], output_modalities: ["text"] },
  },
  {
    id: "thinkingmachines/inkling:free",
    pricing: { prompt: "0", completion: "0" },
    architecture: { input_modalities: ["text"], output_modalities: ["text"] },
  },
  {
    id: "nvidia/nemotron-3-ultra-550b-a55b",
    pricing: { prompt: "0", completion: "0" },
    architecture: { input_modalities: ["text"], output_modalities: ["text"] },
  },
  {
    id: "nvidia/nemotron-3-ultra-550b-a55b:free",
    pricing: { prompt: "0.000001", completion: "0" },
    architecture: { input_modalities: ["text"], output_modalities: ["text"] },
  },
];

assert.deepEqual(
  rankOpenRouterFreeModels(freeCatalog),
  [
    "nvidia/nemotron-3-ultra-550b-a55b:free",
    "nvidia/nemotron-3.5-super-vl:free",
    "dots-studio/dots-3-note-preview:free",
    "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
  ],
  "only account-verified, zero-cost text models that passed the free-model smoke test should be returned in priority order"
);

assert.ok(
  !OPENROUTER_FREE_MODEL_PRIORITY.includes("thinkingmachines/inkling:free" as never),
  "the soon-to-be-retired Inkling free endpoint must not be selected"
);
assert.ok(
  !OPENROUTER_FREE_MODEL_PRIORITY.includes("google/gemma-4-31b-it:free" as never),
  "a public model blocked by this account's policy must not be selected"
);
assert.ok(
  !OPENROUTER_FREE_MODEL_PRIORITY.includes("nvidia/nemotron-3.5-lightning:free" as never),
  "a free endpoint that repeatedly returns no final response must not be selected"
);

assert.deepEqual(
  getGroqRequestPolicy("qwen/qwen3.8-27b", 2600),
  { maxTokens: 900, minimumIntervalMs: 60_000 },
  "Qwen output must stay below the observed 1000-token-per-minute ceiling"
);
assert.deepEqual(
  getGroqRequestPolicy("openai/gpt-oss-120b", 3600),
  { maxTokens: 2_600, minimumIntervalMs: 60_000 },
  "GPT-OSS allows a bounded 2600-token output for 4–7 minute scripts while retaining the 60-second model pacing"
);

assert.deepEqual(
  getGroqRequestPolicy("openai/gpt-oss-20b", 3600),
  { maxTokens: 2_600, minimumIntervalMs: 60_000 },
  "GPT-OSS 20B uses the same bounded output and per-model pacing policy"
);
assert.deepEqual(
  buildGroqModelOrder("qwen/qwen3.8-27b", "custom/fallback"),
  ["openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.8-27b", "custom/fallback"],
  "GPT-OSS 20B is tried after the exhausted 120B quota, with Qwen and configured fallbacks retained"
);

assert.deepEqual(
  buildOpenRouterFreeModelOrder([
    "nvidia/nemotron-3-ultra-550b-a55b:free",
    "nvidia/nemotron-3.5-super-vl:free",
  ]),
  [
    "nvidia/nemotron-3-ultra-550b-a55b:free",
    "openrouter/free",
    "nvidia/nemotron-3.5-super-vl:free",
  ],
  "the free-only auto-router must be attempted second so it fits inside the two-model OpenRouter request budget"
);
assert.deepEqual(
  buildOpenRouterFreeModelOrder([
    "nvidia/nemotron-3-ultra-550b-a55b:free",
    "nvidia/nemotron-3.5-super-vl:free",
  ]).slice(0, 2),
  ["nvidia/nemotron-3-ultra-550b-a55b:free", "openrouter/free"],
  "OpenRouter's request cap of two attempts must include the free-only router"
);
assert.deepEqual(
  buildOpenRouterFreeModelOrder([]),
  ["openrouter/free"],
  "the free-only router remains available when the authenticated curated catalog is empty"
);

assert.deepEqual(
  getGroqRequestPolicy("other/model", 2600),
  { maxTokens: 2600, minimumIntervalMs: 30_000 },
  "unknown Groq models keep caller output budgets with a conservative pacing interval"
);
assert.deepEqual(
  buildLLMProviderOrder(true, true, true),
  ["openrouter", "groq", "nvidia"],
  "fallback order must be OpenRouter, then Groq, then NVIDIA"
);
assert.deepEqual(
  buildLLMProviderOrder(false, true, true),
  ["groq", "nvidia"],
  "Groq remains the first fallback when OpenRouter is not configured"
);
assert.deepEqual(
  buildLLMProviderOrder(false, false, true),
  ["nvidia"],
  "NVIDIA remains the final available fallback"
);
assert.deepEqual(
  buildLLMProviderOrder(true, true, true, true),
  ["openrouter", "groq", "nvidia", "freellmapi"],
  "FreeLLMAPI must be appended without changing the established direct-provider order"
);
assert.deepEqual(
  buildLLMProviderOrder(false, false, false, true),
  ["freellmapi"],
  "FreeLLMAPI can serve as the only configured inference gateway"
);

assert.deepEqual(
  buildLLMProviderOrder(true, true, true, true, true),
  ["openrouter", "groq", "nvidia", "google", "freellmapi"],
  "Google Gemini is a native JSON fallback before the final FreeLLMAPI gateway"
);
assert.deepEqual(
  buildLLMProviderOrder(false, false, false, false, true),
  ["google"],
  "the existing Google AI credential can independently serve as the only configured provider"
);

const providerCandidates: Array<{
  provider: "groq" | "nvidia" | "google";
  model: string;
}> = [
  { provider: "groq", model: "openai/gpt-oss-120b" },
  { provider: "groq", model: "openai/gpt-oss-20b" },
  { provider: "groq", model: "qwen/qwen3.8-27b" },
  { provider: "nvidia", model: "nvidia/nemotron-3.5-lightning-30b-a3b" },
  { provider: "nvidia", model: "nvidia/nemotron-3-ultra-550b-a55b" },
  { provider: "nvidia", model: "z-ai/glm-5.3-flash" },
  { provider: "google", model: "gemini-2.5-flash" },
];
assert.deepEqual(
  limitProviderModelCounts(providerCandidates, { groq: 2, nvidia: 2 }).map((provider) => provider.model),
  [
    "openai/gpt-oss-120b",
    "openai/gpt-oss-20b",
    "nvidia/nemotron-3.5-lightning-30b-a3b",
    "nvidia/nemotron-3-ultra-550b-a55b",
    "gemini-2.5-flash",
  ],
  "per-request limits cap Groq and NVIDIA fan-out without dropping later providers"
);
assert.equal(limitProviderModelCounts(providerCandidates, { groq: 0 }).filter((p) => p.provider === "groq").length, 0);

assert.equal(
  normalizeFreeLLMApiBaseURL("https://llm.example.com"),
  "https://llm.example.com/v1",
  "an origin-only gateway URL receives the OpenAI-compatible /v1 path"
);
assert.equal(
  normalizeFreeLLMApiBaseURL("https://llm.example.com/proxy/v1/"),
  "https://llm.example.com/proxy/v1",
  "a reverse-proxy /v1 path is preserved and trailing slashes are removed"
);
assert.equal(
  normalizeFreeLLMApiBaseURL("http://localhost:3001"),
  "http://localhost:3001/v1",
  "local development can use the default loopback gateway"
);
assert.throws(
  () => normalizeFreeLLMApiBaseURL("http://llm.example.com", true),
  /HTTPS em produção/,
  "remote production gateways must use HTTPS"
);
assert.throws(
  () => normalizeFreeLLMApiBaseURL("https://user:pass@llm.example.com"),
  /credenciais dentro/,
  "gateway credentials must not be embedded in the URL"
);
assert.throws(
  () => normalizeFreeLLMApiBaseURL("https://llm.example.com/v1?token=secret"),
  /query string/,
  "unified keys must never be passed in URL query parameters"
);

const llmProviderSource = readFileSync("src/lib/llm-provider.ts", "utf8");
assert.ok(!llmProviderSource.includes("deepseek-ai/deepseek-v4.1-flash"), "the NVIDIA model returning HTTP 410 must not be retried");
assert.ok(llmProviderSource.includes("GOOGLE_AI_API_KEY"), "the existing Google AI credential must be included in provider discovery");
assert.ok(llmProviderSource.includes("responseMimeType: 'application/json'"), "Gemini must request JSON output explicitly");
assert.ok(llmProviderSource.includes("index > providerIndex"), "timeout is reserved only for fallback providers that have not yet been attempted");
assert.match(llmProviderSource, /'nvidia\/nemotron-3\.5-lightning-30b-a3b'/);
assert.doesNotMatch(llmProviderSource, /'nvidia\/llama-3\.1-nemotron-ultra-253b-v1'/);

async function testFreeLLMApiOpenAIWireContract(): Promise<void> {
  let observedPath = "";
  let observedAuthorization = "";
  let observedBody: Record<string, unknown> = {};

  const mock = createServer(async (request, response) => {
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(Buffer.from(chunk));
    observedPath = request.url || "";
    observedAuthorization = request.headers.authorization || "";
    observedBody = JSON.parse(Buffer.concat(chunks).toString("utf8")) as Record<string, unknown>;
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({
      id: "chatcmpl-freellmapi-contract",
      object: "chat.completion",
      created: 1_700_000_000,
      model: "auto",
      choices: [{
        index: 0,
        message: { role: "assistant", content: '{"gateway":"ok"}' },
        finish_reason: "stop",
      }],
    }));
  });

  await new Promise<void>((resolve, reject) => {
    mock.once("error", reject);
    mock.listen(0, "127.0.0.1", resolve);
  });

  const address = mock.address();
  assert.ok(address && typeof address === "object", "mock gateway must bind to a TCP port");

  const envKeys = [
    "OPENROUTER_API_KEY",
    "GROQ_API_KEY",
    "NVIDIA_API_KEY",
    "FREELLMAPI_BASE_URL",
    "FREELLMAPI_API_KEY",
    "FREELLMAPI_MODEL",
  ] as const;
  const previousEnv = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));

  try {
    delete process.env.OPENROUTER_API_KEY;
    delete process.env.GROQ_API_KEY;
    delete process.env.NVIDIA_API_KEY;
    process.env.FREELLMAPI_BASE_URL = `http://127.0.0.1:${address.port}`;
    process.env.FREELLMAPI_API_KEY = "freellmapi-test-unified-key";
    process.env.FREELLMAPI_MODEL = "auto";

    const output = await chatCompletion({
      systemPrompt: "Return a JSON object.",
      userPrompt: "Return exactly { gateway: ok }.",
      maxTokens: 32,
      deadlineMs: 10_000,
      responseFormat: { type: "json_object" },
    });

    assert.equal(output, '{"gateway":"ok"}', "the gateway completion must be returned to the caller");
    assert.equal(observedPath, "/v1/chat/completions", "the OpenAI SDK must call the normalized /v1 route");
    assert.equal(observedAuthorization, "Bearer freellmapi-test-unified-key", "the unified key must be sent as a bearer token");
    assert.equal(observedBody?.model, "auto", "the configured automatic routing profile must be sent");
    assert.deepEqual(observedBody?.response_format, { type: "json_object" }, "JSON response mode must survive the gateway adapter");
  } finally {
    for (const key of envKeys) {
      const previous = previousEnv[key];
      if (previous === undefined) delete process.env[key];
      else process.env[key] = previous;
    }
    await new Promise<void>((resolve) => mock.close(() => resolve()));
  }
}

testFreeLLMApiOpenAIWireContract()
  .then(() => {
    console.log("LLM provider routing tests passed, including the mocked FreeLLMAPI HTTP contract.");
  })
  .catch((error: unknown) => {
    console.error("FreeLLMAPI HTTP contract test failed:", error);
    process.exitCode = 1;
  });
