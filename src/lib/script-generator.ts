import { chatCompletion, getLLMProvider } from './llm-provider';
import { stripSpokenUrls } from '../../video/scripts/video-format.mjs';

export interface VideoScript {
  hook: string;
  scenes: VideoScene[];
  totalDuration: number;
  callToAction: string;
  generationVersion?: 3;
  visualDirectionVersion?: 1;
  videoFormat?: "short" | "long";
  creativeAngle?: string;
  score?: number;
}

export const VIDEO_VISUAL_TEMPLATE_IDS = [
  "premium-product-3d",
  "exploded-teardown",
  "hologram-hud",
  "kinetic-typography",
  "isometric-explainer",
  "cinematic-2d",
  "lifestyle-demo",
  "data-storytelling",
  "comparison-arena",
  "editorial-luxury",
] as const;

export type VideoVisualTemplateId = typeof VIDEO_VISUAL_TEMPLATE_IDS[number];

const VISUAL_TEMPLATE_SET = new Set<string>(VIDEO_VISUAL_TEMPLATE_IDS);

function fallbackVisualDirection(scene: Partial<VideoScene>, index: number, comparison = false) {
  const text = [scene.visualCue, scene.text, scene.visualIntent].filter(Boolean).join(" ")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (comparison || /compar|versus|\bvs\b|alternativa|concorrente/.test(text)) {
    return {
      visualTemplates: ["comparison-arena", "data-storytelling", "kinetic-typography"] as VideoVisualTemplateId[],
      visualIntent: "Entrada dos produtos em lados opostos, enquadramento dividido e câmera com aproximação curta no momento do critério.",
    };
  }
  if (/preco|valor|custo|frete|oferta|desconto|parcel/.test(text)) {
    return {
      visualTemplates: ["data-storytelling", "kinetic-typography", "editorial-luxury"] as VideoVisualTemplateId[],
      visualIntent: "Número confirmado cresce em contador animado, gráfico entra em camadas e a câmera aproxima no dado principal.",
    };
  }
  if (/limita|ressalva|contra|nao tem|sem gps|sem nfc|incompatib|garantia/.test(text)) {
    return {
      visualTemplates: ["kinetic-typography", "cinematic-2d", "editorial-luxury"] as VideoVisualTemplateId[],
      visualIntent: "Palavra-chave surge com impacto, recortes 2D se deslocam em parallax e a câmera faz uma aproximação curta.",
    };
  }
  if (/desmont|interno|componente|placa logica|sensor interno|arquitetura interna/.test(text)) {
    return {
      visualTemplates: ["exploded-teardown", "premium-product-3d", "hologram-hud"] as VideoVisualTemplateId[],
      visualIntent: "Somente componentes internos documentados se separam em camadas 3D, com rótulos técnicos e câmera orbital lenta.",
    };
  }
  if (/bateria|autonomia|mah|armazenamento|memoria ram|\bram\b|\bgb\b|\btb\b|\bhz\b|resolucao|processador|chip/.test(text)) {
    return {
      visualTemplates: ["hologram-hud", "data-storytelling", "premium-product-3d"] as VideoVisualTemplateId[],
      visualIntent: "Painéis HUD aparecem ao redor do produto, dado confirmado anima em contador e a câmera faz um push-in controlado.",
    };
  }
  if (/rotina|dia a dia|estudo|trabalho|jogo|jogos|assistir|mobilidade|portatil|conforto|uso real|viagem|cozinha|treino/.test(text)) {
    return {
      visualTemplates: ["lifestyle-demo", "cinematic-2d", "isometric-explainer"] as VideoVisualTemplateId[],
      visualIntent: "Corte para contexto de uso ilustrativo, camadas de cenário em parallax e movimento de câmera lateral suave.",
    };
  }
  if (/tela|display|camera|acabamento|material|construcao|design|porta|audio|microfone|bluetooth|conexao|ergonomia|sensor/.test(text)) {
    return {
      visualTemplates: ["premium-product-3d", "editorial-luxury", "hologram-hud"] as VideoVisualTemplateId[],
      visualIntent: "Close macro do detalhe externo com luz de recorte, câmera faz pan lento e HUD discreto identifica apenas características confirmadas.",
    };
  }
  if (/veredito|vale a pena|recomend|para quem|conclus/.test(text)) {
    return {
      visualTemplates: ["editorial-luxury", "premium-product-3d", "kinetic-typography"] as VideoVisualTemplateId[],
      visualIntent: "Produto em hero shot editorial, luz de recorte e headline final entra com tipografia cinética.",
    };
  }
  if (index === 0) {
    return {
      visualTemplates: ["kinetic-typography", "premium-product-3d", "cinematic-2d"] as VideoVisualTemplateId[],
      visualIntent: "Gancho com palavra-chave em impacto, produto revelado em 3D gráfico e câmera avança rapidamente.",
    };
  }
  return {
    visualTemplates: ["premium-product-3d", "cinematic-2d", "kinetic-typography"] as VideoVisualTemplateId[],
    visualIntent: "Produto em destaque com luz de estúdio, profundidade em camadas e câmera com movimento flutuante discreto.",
  };
}

/** Preserve AI choices when valid; fill only missing or malformed creative direction so generation never stalls. */
export function ensureSceneVisualDirections<T extends Partial<VideoScene>>(
  scenes: T[],
  options: { comparison?: boolean } = {},
): Array<Omit<T, "visualIntent" | "visualTemplates"> & {
  visualIntent: string;
  visualTemplates: VideoVisualTemplateId[];
}> {
  return scenes.map((scene, index) => {
    const fallback = fallbackVisualDirection(
      scene,
      index,
      Boolean(options.comparison && (scene as Partial<ComparisonVideoScene>).type === "comparison"),
    );
    const supplied = Array.isArray(scene.visualTemplates)
      ? [...new Set(scene.visualTemplates.filter((id): id is VideoVisualTemplateId =>
          typeof id === "string" && VISUAL_TEMPLATE_SET.has(id)
        ))].slice(0, 3)
      : [];
    const visualTemplates = supplied.length >= 2
      ? supplied
      : supplied.length === 1
        ? [...supplied, ...fallback.visualTemplates.filter((id) => id !== supplied[0])].slice(0, 3)
        : fallback.visualTemplates;
    const visualIntent = typeof scene.visualIntent === "string" && scene.visualIntent.trim()
      ? scene.visualIntent.trim().slice(0, 500)
      : fallback.visualIntent;
    return { ...scene, visualIntent, visualTemplates };
  });
}

export interface VideoScene {
  id: number;
  text: string;
  duration: number;
  visualCue: string;
  brollKeywords: string[];
  /** Creative intent written by the LLM director for this specific scene. */
  visualIntent?: string;
  /** 1-3 validated template IDs; first is the lead, remaining IDs are supporting layers. */
  visualTemplates?: VideoVisualTemplateId[];
}

export interface ProductInfo {
  title: string;
  category: string;
  price: string;
  specifications?: Record<string, string>;
  marketplace: string;
  editorialContext?: string;
  creativeAngle?: string;
  recentHooksToAvoid?: string[];
  videoFormat?: "short" | "long";
  researchBrief?: string;
}

export function toSpokenProductName(value: string): string {
  const raw = String(value || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  if (!raw) return "produto selecionado";
  const featureTail = /\b(?:wi-?fi|bluetooth|google tv|hdr10\+|dolby(?: atmos| vision)?|assistente de voz|controle por voz)\b/i;
  const match = featureTail.exec(raw);
  const compact = (match && match.index >= 16 ? raw.slice(0, match.index) : raw).trim();
  const words = compact.split(/\s+/);
  let result = compact;
  while (result.length > 72 && words.length > 3) {
    words.pop();
    result = words.join(" ");
  }
  return result.slice(0, 72).trim();
}

export function isShortSpokenWordBudgetValid(script: {
  hook?: unknown;
  scenes?: Array<{ text?: unknown }>;
  callToAction?: unknown;
}): boolean {
  const spoken = [
    String(script.hook || ""),
    ...(Array.isArray(script.scenes) ? script.scenes.map((scene) => String(scene?.text || "")) : []),
    String(script.callToAction || ""),
  ].join(" ").trim();
  const words = spoken ? spoken.split(/\s+/).filter(Boolean).length : 0;
  return words >= 155 && words <= 190;
}

export function isLongSpokenWordBudgetValid(script: {
  hook?: unknown;
  scenes?: Array<{ text?: unknown }>;
  callToAction?: unknown;
}): boolean {
  const scenes = Array.isArray(script.scenes) ? script.scenes : [];
  if (scenes.length < 8 || scenes.length > 10) return false;
  const sceneCounts = scenes.map((scene) => String(scene?.text || "").trim().split(/\s+/).filter(Boolean).length);
  if (sceneCounts.some((count) => count < 65 || count > 110)) return false;
  const spoken = [
    String(script.hook || ""),
    ...scenes.map((scene) => String(scene?.text || "")),
    String(script.callToAction || ""),
  ].join(" ").trim();
  const words = spoken ? spoken.split(/\s+/).filter(Boolean).length : 0;
  return words >= 640 && words <= 1120;
}

export function isReusableCachedVideoScript(
  script: unknown,
  videoFormat: "long" | "short"
): boolean {
  if (!script || typeof script !== "object") return false;
  const candidate = script as Record<string, any>;
  if (
    candidate.generationVersion !== 3 ||
    candidate.visualDirectionVersion !== 1 ||
    candidate.videoFormat !== videoFormat ||
    typeof candidate.creativeAngle !== "string" ||
    !candidate.creativeAngle.trim() ||
    !Array.isArray(candidate.scenes) ||
    candidate.scenes.length < (videoFormat === "long" ? 8 : 6) ||
    candidate.scenes.some((scene: any) =>
      !scene || typeof scene.visualIntent !== "string" || !scene.visualIntent.trim() ||
      !Array.isArray(scene.visualTemplates) || scene.visualTemplates.length < 2 || scene.visualTemplates.length > 3
    )
  ) return false;

  // Cached V3 scripts are reusable only when their spoken copy still satisfies
  // the current format budget. Old short/partial scripts must be regenerated.
  return videoFormat === "long"
    ? isLongSpokenWordBudgetValid(candidate)
    : isShortSpokenWordBudgetValid(candidate);
}

export function buildScriptPrompt(product: ProductInfo): string {
  const isLong = product.videoFormat === "long";
  const specs = product.specifications && Object.keys(product.specifications).length
    ? Object.entries(product.specifications).map(([key, value]) => "- " + key + ": " + value).join("\n")
    : "Nenhuma especificação estruturada foi fornecida.";
  const context = (product.editorialContext || "Não há mais dados editoriais disponíveis.")
    .replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").slice(0, 6500);
  const hooks = (product.recentHooksToAvoid || []).filter(Boolean).slice(0, 12)
    .map((hook) => "- " + String(hook).slice(0, 180)).join("\n") || "- Nenhum roteiro anterior foi fornecido.";
  const isTrendNews = Boolean(product.researchBrief?.includes("PAUTA JORNALÍSTICA EM ALTA"));
  const trendInstructions = isTrendNews
    ? "FORMATO NOTÍCIA + RECOMENDAÇÃO: este vídeo precisa contar a pauta jornalística descrita nas fontes, não virar um review comum. Organize contexto, fatos que as manchetes confirmam, impacto plausível sem especulação e o que acompanhar a seguir. Diferencie notícia de opinião; não invente dados, citações, datas ou desdobramentos. Só apresente o produto no encerramento, explique a conexão real com o interesse do público e recomende explicitamente seu nome e categoria na última cena e no CTA. Transparência: é uma recomendação de afiliado independente, não patrocínio da notícia."
    : "";
  const instructions = isLong
    ? "VÍDEO LONGO HORIZONTAL, 4–7 MINUTOS. Crie 8–10 cenas de 29–40 segundos e aproximadamente 70–100 palavras por cena. O roteiro falado completo (gancho + cenas + CTA) precisa ter entre 640 e 1.120 palavras para sustentar 4–7 minutos de narração natural; não declare uma duração nominal maior do que o texto realmente comporta. Conte uma decisão de compra completa: pergunta central, contexto, recursos que importam, implicações práticas baseadas nos fatos fornecidos, limitações, para quem serve/não serve, critérios de comparação e veredito. Cada visualCue deve ser um capítulo específico. Não leia a ficha técnica."
    : "YOUTUBE SHORTS VERTICAL, 60–90 SEGUNDOS. Crie exatamente 7 cenas de aproximadamente 9 segundos e 18–22 palavras faladas por cena. Mantenha o roteiro completo (gancho + 7 cenas + CTA) entre 155 e 190 palavras; esse intervalo precisa sustentar pelo menos 60 segundos de narração natural na voz Edge TTS a +5%, sem ultrapassar 90 segundos. Não repita o título completo do anúncio nem acrescente frases para preencher tempo. Um único assunto, gancho nos dois primeiros segundos, argumentos específicos e decisão rápida.";

  return [
    "Você é roteirista editorial e apresentador de tecnologia do Vetor.blog. Escreva em português brasileiro natural, para ser falado por uma pessoa real.",
    "OBJETIVO COMERCIAL: ajude a pessoa a decidir se o produto serve para seu uso e o que precisa conferir antes de comprar. Entregue valor antes de convidar a consultar o review e a oferta. Nunca prometa desconto, estoque, testes ou economia sem fonte.",
    "PRODUTO: " + product.title,
    "Categoria: " + product.category + " | Preço informado: " + product.price + " | Marketplace: " + product.marketplace,
    "Formato: " + (isLong ? "Vídeo longo" : "Short"),
    "ESPECIFICAÇÕES DOCUMENTADAS:\n" + specs,
    "CONTEXTO EDITORIAL REAL:\n" + context,
    "PESQUISA SERP + YOUTUBE:\n" + (product.researchBrief || "Não disponível."),
    trendInstructions,
    "ÂNGULO NARRATIVO OBRIGATÓRIO:\n" + (product.creativeAngle || "Escolha o ângulo mais específico para este produto."),
    "Esse ângulo deve guiar a abertura, ordem dos argumentos, exemplos e conclusão; não troque apenas o nome do produto num roteiro padrão.",
    "DIREÇÃO CRIATIVA POR CENA: você também é diretor de motion design. Não aplique uma única estética de review em todo o vídeo. Escolha 1 template principal e 1 ou 2 templates de apoio PARA CADA CENA, combinando linguagens diferentes conforme o objetivo narrativo. Varie a sequência; uma mesma peça pode alternar 3D, HUD, tipografia cinética, parallax, lifestyle, infográficos, comparação e tratamento editorial.",
    "IDs permitidos: " + VIDEO_VISUAL_TEMPLATE_IDS.join(", ") + ". Retorne visualTemplates como array com 2 ou 3 IDs exatos, sem inventar novos IDs; a primeira escolha é o template principal. Retorne também visualIntent com uma instrução visual concreta e executável, incluindo objeto em foco, ação, movimento de câmera e ritmo.",
    "GUIA DE DIREÇÃO: premium-product-3d = hero shot, macro, luz e órbita; exploded-teardown = camadas internas somente quando o roteiro trouxer fatos internos documentados; hologram-hud = dados e interfaces; kinetic-typography = palavras e impactos sincronizados à fala; isometric-explainer = cenários e conexões em perspectiva; cinematic-2d = recortes e parallax; lifestyle-demo = contexto real ilustrativo, sem fingir teste ou experiência; data-storytelling = números confirmados virando gráficos; comparison-arena = duelo de alternativas e critérios; editorial-luxury = composição limpa, macro e movimentos precisos.",
    "Não repita a mesma combinação em cenas consecutivas, a menos que haja continuidade narrativa. Não use exploded-teardown para detalhes externos, nem infográficos com números não fornecidos. Não peça B-roll que sugira testes que não ocorreram. visualCue e brollKeywords devem continuar concretos para orientar a busca de mídia real.",
    "ABERTURAS RECENTES A NÃO IMITAR:\n" + hooks,
    "TOM E PRECISÃO: seja conversacional, idiomático e seguro. Varie cadência e construção. Evite propaganda, superlativos vazios, listas mecânicas e frases burocráticas. Não alegue testes ou experiências pessoais. Não invente especificações, compatibilidade, autonomia, desempenho, acessórios, avaliações ou preços. Se um dado faltar, diga exatamente o que o comprador deve confirmar. Cada cena acrescenta uma ideia nova e concreta.",
    instructions,
    'Retorne somente JSON válido com esta estrutura: {"hook":"abertura específica e curiosa","scenes":[{"id":1,"text":"narração factual e natural","duration":' + (isLong ? "32" : "9") + ',"visualCue":"ação ou capítulo visual único","brollKeywords":["termo visual concreto em inglês"],"visualIntent":"direção visual executável para esta cena","visualTemplates":["premium-product-3d","kinetic-typography"]}],"callToAction":"convite para consultar review e preço atualizado"}',
    'Não escreva URLs, domínios nem endereços no callToAction: diga apenas "no link da descrição".'
  ].join("\n\n");
}

function normalizeHookTokens(value: string): Set<string> {
  const stopwords = new Set(["antes", "depois", "sobre", "para", "este", "esta", "isso", "esse", "essa", "como", "qual", "vale", "pena", "produto", "veja", "aqui", "mais", "muito", "seu", "sua", "com", "sem", "uma", "que", "por", "dos", "das"]);
  return new Set(value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9]+/).filter((word) => word.length >= 3 && !stopwords.has(word)));
}

function hookSimilarity(left: string, right: string): number {
  const a = normalizeHookTokens(left);
  const b = normalizeHookTokens(right);
  if (!a.size || !b.size) return 0;
  let intersection = 0;
  for (const word of a) if (b.has(word)) intersection++;
  return intersection / (a.size + b.size - intersection);
}

function isDistinctScriptResponse(content: string, product: ProductInfo): boolean {
  try {
    const parsed = JSON.parse(content);
    const isLong = product.videoFormat === "long";
    const minScenes = isLong ? 8 : 7;
    const maxScenes = isLong ? 10 : 7;
    const minDuration = isLong ? 29 : 9;
    const maxDuration = isLong ? 40 : 10;
    if (typeof parsed.hook !== "string" || !parsed.hook.trim()) return false;
    if (!Array.isArray(parsed.scenes) || parsed.scenes.length < minScenes || parsed.scenes.length > maxScenes) return false;
    if (parsed.scenes.some((scene: any) =>
      !scene || typeof scene.text !== "string" ||
      scene.text.trim().split(/\s+/).length < (isLong ? 35 : 18) ||
      !Number.isFinite(scene.duration) || scene.duration < minDuration || scene.duration > maxDuration ||
      typeof scene.visualCue !== "string" || !scene.visualCue.trim() ||
      !Array.isArray(scene.brollKeywords)
    )) return false;
    const cues = parsed.scenes.map((scene: any) => scene.visualCue.trim().toLowerCase());
    if (new Set(cues).size < Math.min(6, cues.length)) return false;
    if (isLong) {
      if (!isLongSpokenWordBudgetValid(parsed)) return false;
    } else {
      const sceneWordCounts = parsed.scenes.map((scene: any) => scene.text.trim().split(/\s+/).filter(Boolean).length);
      if (sceneWordCounts.some((count: number) => count < 18 || count > 24)) return false;
      if (!isShortSpokenWordBudgetValid(parsed)) return false;
    }
    const banned = [/está na categoria/i, /o preço informado é/i, /antes de comprar .{0,100} confira a versão exata/i, /pare! antes de comprar/i, /testamos|em nossos testes|nos nossos testes|medimos|testei pessoalmente/i];
    if (banned.some((pattern) => pattern.test([parsed.hook, ...parsed.scenes.map((scene: any) => scene.text)].join(" ")))) return false;
    const seconds = parsed.scenes.reduce((sum: number, scene: any) => sum + Number(scene.duration || 0), 8);
    if (isLong && (seconds < 240 || seconds > 420)) return false;
    if (!isLong && (seconds < 60 || seconds > 90)) return false;
    return !(product.recentHooksToAvoid || []).some((hook) => hookSimilarity(parsed.hook, hook) >= 0.68);
  } catch { return false; }
}

export function getVideoScriptGenerationBudget() {
  return {
    // One verified OpenRouter model, then bounded direct providers. Reserve a
    // dedicated Gemini window before the final self-hosted gateway fallback.
    deadlineMs: 220000,
    maxOpenRouterModels: 1,
    maxModelsByProvider: { groq: 2, nvidia: 2 },
    maxAttemptsPerModel: 1 as const,
    maxAttemptsByProvider: { google: 2 },
    providerTimeouts: {
      openrouter: 18000,
      groq: 16000,
      nvidia: 30000,
      google: 60000,
      freellmapi: 25000,
    },
  };
}

export async function generateVideoScript(product: ProductInfo): Promise<VideoScript> {
  const prompt = buildScriptPrompt(product);
  const isLong = product.videoFormat === "long";
  getLLMProvider();
  const content = await chatCompletion({
    systemPrompt: "Você é roteirista editorial de tecnologia do Vetor.blog. Produza roteiro falado, natural, factual e distinto. Responda somente JSON válido.",
    userPrompt: prompt,
    temperature: isLong ? 0.74 : 0.82,
    maxTokens: isLong ? 3600 : 1600,
    ...getVideoScriptGenerationBudget(),
    responseFormat: { type: "json_object" },
    validateResponse: (candidate) => isDistinctScriptResponse(candidate, product),
  });

  let parsed: any;
  try {
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("Modelo não retornou JSON.");
    parsed = JSON.parse(jsonMatch[0]);
  } catch (error) {
    throw new Error("[video-script] JSON inválido: " + (error instanceof Error ? error.message : String(error)));
  }

  const rawScenes = Array.isArray(parsed.scenes) ? parsed.scenes : [];
  const scenes = ensureSceneVisualDirections(rawScenes) as VideoScene[];
  const minScenes = isLong ? 8 : 7;
  const maxScenes = isLong ? 10 : 7;
  const minDuration = isLong ? 29 : 9;
  const maxDuration = isLong ? 40 : 10;
  if (
    typeof parsed.hook !== "string" || !parsed.hook.trim() ||
    scenes.length < minScenes || scenes.length > maxScenes ||
    scenes.some((scene: unknown) => {
      if (!scene || typeof scene !== "object") return true;
      const item = scene as Partial<VideoScene>;
      const sceneWords = typeof item.text === "string" ? item.text.trim().split(/\s+/).filter(Boolean).length : 0;
      return typeof item.text !== "string" || sceneWords < (isLong ? 65 : 18) ||
        (isLong ? sceneWords > 110 : sceneWords > 24) ||
        !Number.isFinite(item.duration) || (item.duration as number) < minDuration || (item.duration as number) > maxDuration ||
        typeof item.visualCue !== "string" || !item.visualCue.trim() || !Array.isArray(item.brollKeywords);
    })
  ) throw new Error("[video-script] Roteiro reprovado: estrutura, duração ou cenas incompletas.");
  if (isLong && !isLongSpokenWordBudgetValid(parsed)) {
    throw new Error("[video-script] Roteiro longo deve ter 640–1.120 palavras faladas para sustentar 4–7 minutos.");
  }
  if (!isLong && !isShortSpokenWordBudgetValid(parsed)) {
    throw new Error("[video-script] Short deve ter 155–190 palavras faladas em 7 cenas para sustentar 60–90 segundos.");
  }

  const sceneSeconds = scenes.reduce((sum: number, scene: VideoScene) => sum + scene.duration, 0);
  const computedDuration = sceneSeconds + 8;
  if (isLong && (computedDuration < 240 || computedDuration > 420)) {
    throw new Error("[video-script] Duração longa fora de 4–7 minutos: " + computedDuration + "s.");
  }
  if (!isLong && (computedDuration < 60 || computedDuration > 90)) {
    throw new Error("[video-script] Duração do Short inválida: " + computedDuration + "s.");
  }
  const scriptText = [parsed.hook, ...scenes.map((scene: VideoScene) => scene.text), parsed.callToAction || ""].join(" ");
  if (/\b(testamos|vamos testar|vou testar|em nossos testes|nos nossos testes|medimos|rodo tudo liso|sem engasgos)\b/i.test(scriptText)) {
    throw new Error("[video-script] Roteiro reprovado: alegação de teste/experiência não fornecida.");
  }

  return {
    hook: parsed.hook.trim(),
    scenes: scenes as VideoScene[],
    totalDuration: computedDuration,
    callToAction: stripSpokenUrls(parsed.callToAction) ||
      "Veja o review completo e confira a oferta atual na descrição.",
    generationVersion: 3,
    visualDirectionVersion: 1,
    videoFormat: product.videoFormat || "short",
    creativeAngle: product.creativeAngle || "Ângulo editorial definido pelo gerador.",
  };
}

export type ComparisonSceneType = 'product1' | 'product2' | 'comparison';

export interface ComparisonVideoScene extends VideoScene {
  type: ComparisonSceneType;
}

export interface ComparisonVideoScript {
  hook: string;
  scenes: ComparisonVideoScene[];
  totalDuration: number;
  callToAction: string;
  generationVersion?: 3;
  visualDirectionVersion?: 1;
  videoFormat?: "short";
  creativeAngle?: string;
}

export function isValidComparisonVideoScriptResponse(
  response: string,
  product1Name: string,
  product2Name: string
): boolean {
  try {
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return false;
    const parsed = JSON.parse(jsonMatch[0]);
    if (typeof parsed.hook !== "string" || !parsed.hook.trim()) return false;
    if (typeof parsed.callToAction !== "string" || !parsed.callToAction.trim()) return false;
    if (!Array.isArray(parsed.scenes) || parsed.scenes.length < 6 || parsed.scenes.length > 7) return false;

    const validTypes = new Set(["product1", "product2", "comparison"]);
    if (parsed.scenes.some((scene: any) =>
      !scene || typeof scene !== "object" ||
      typeof scene.text !== "string" || scene.text.trim().split(/\s+/).length < 8 ||
      !Number.isFinite(scene.duration) || scene.duration < 9 || scene.duration > 10 ||
      !validTypes.has(scene.type) ||
      typeof scene.visualCue !== "string" || !scene.visualCue.trim() ||
      !Array.isArray(scene.brollKeywords) ||
      scene.brollKeywords.some((keyword: unknown) => typeof keyword !== "string" || !keyword.trim())
    )) return false;

    const cues = parsed.scenes.map((scene: any) => scene.visualCue.trim().toLowerCase());
    if (new Set(cues).size < 6) return false;
    const transcript = [parsed.hook, ...parsed.scenes.map((scene: any) => scene.text), parsed.callToAction].join(" ");
    const unsupportedClaims =
      /\b(?:exynos|snapdragon|dimensity|bluetooth|wi-?fi|amoled|oled|ips|anc|cancelamento de ru[ií]do|driver|mAh|mah|megapixels?|nits|usb-?c|ipx\d?)\b|\b\d+(?:[.,]\d+)?\s*(?:mm|mah|gb|tb|hz|mp|w|wh|db|horas?|dias?|anos?|%)\b/i;
    const unsupportedOpinion = /\b(?:vencedor|ganhador|superior|melhor que|melhor do que|nota final)\b/i;
    if (unsupportedClaims.test(transcript) || unsupportedOpinion.test(transcript)) return false;

    const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const normalizedTranscript = normalize(transcript);
    if (!normalizedTranscript.includes(normalize(product1Name)) || !normalizedTranscript.includes(normalize(product2Name))) return false;

    const duration = parsed.scenes.reduce((sum: number, scene: any) => sum + Number(scene.duration), 8);
    return duration >= 60 && duration <= 90;
  } catch {
    return false;
  }
}

export async function generateComparisonVideoScript(input: {
  title: string;
  category: string;
  product1: { name: string };
  product2: { name: string };
  comparisonUrl: string;
}): Promise<ComparisonVideoScript> {
  const product1Name = input.product1.name.trim();
  const product2Name = input.product2.name.trim();
  if (!product1Name || !product2Name || product1Name === product2Name) {
    throw new Error("[comparison-video-script] Dois nomes distintos de produtos são obrigatórios.");
  }
  const prompt = [
    "Crie um roteiro editorial para YouTube Shorts de 60 a 90 segundos comparando \"" + product1Name + "\" e \"" + product2Name + "\".",
    "Categoria: " + input.category,
    "Título do comparativo: " + input.title,
    "URL canônica do comparativo: " + input.comparisonUrl,
    "",
    "DADOS CONFIRMADOS: somente os nomes dos produtos, a categoria e o título acima.",
    "Não foram fornecidas fichas técnicas verificadas, medições, preços atuais, recursos confirmados ou avaliações.",
    "",
    "Retorne apenas JSON com hook, scenes e callToAction. Cada cena deve conter id, type, text, duration, visualCue, brollKeywords, visualIntent e visualTemplates.",
    "Direção visual livre por cena, sem prender o vídeo ao layout fixo de review. Combine 2 ou 3 IDs: " + VIDEO_VISUAL_TEMPLATE_IDS.join(", ") + ". Escolha o primeiro como principal; use os demais como camadas de apoio. Dê variedade entre cenas. visualIntent deve explicar enquadramento, ação e ritmo. Exploded Teardown só com fatos internos documentados; nenhum dado visual ou comparação pode inventar medições ou atributos.",
    "Use 6 ou 7 cenas, cada uma com 9 ou 10 segundos. Cada type deve ser product1, product2 ou comparison.",
    "",
    "REGRAS FACTUAIS OBRIGATÓRIAS:",
    "- Não invente nem mencione processadores, chipsets, câmera, tela, conectividade, Bluetooth, ANC, drivers, autonomia, bateria, potência, dimensões, materiais, certificações, preços ou resultados.",
    "- Não use dados presentes em outros artigos, páginas ou conhecimento de memória; neste roteiro só os nomes e a categoria foram confirmados pelo sistema.",
    "- Não declare vencedor, superioridade, notas, medições, testes ou experiência pessoal.",
    "- Oriente o público a comparar a ficha oficial da versão exata, compatibilidade, garantia, conteúdo da embalagem, preço total e necessidades de uso.",
    "- Quando faltar informação, apresente como pergunta ou critério a conferir, nunca como fato.",
    "- Use os nomes completos de ambos os produtos ao menos uma vez na narração.",
    "- As cenas devem ter visualCue distintos e brollKeywords concretos, sem sugerir teste que não ocorreu.",
    "- Não escreva URLs, domínios nem endereços no callToAction: diga apenas \"no link da descrição\".",
    "- O total, somando 8 segundos de abertura/encerramento à duração das cenas, deve ficar entre 60 e 90 segundos.",
    "- CTA sem preço, desconto ou estoque não confirmado. Peça para consultar o comparativo e verificar as condições atuais.",
    "- Responda em português brasileiro natural e somente em JSON válido.",
  ].join("\n");

  try {
    getLLMProvider();
    const response = await chatCompletion({
      systemPrompt: "Você é roteirista editorial de tecnologia do Vetor.blog. Fatos inventados são proibidos. Responda somente JSON válido.",
      userPrompt: prompt,
      temperature: 0.35,
      maxTokens: 1800,
      ...getVideoScriptGenerationBudget(),
      responseFormat: { type: "json_object" },
      validateResponse: (candidate) => isValidComparisonVideoScriptResponse(candidate, product1Name, product2Name),
    });
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("Modelo não retornou JSON.");
    const parsed = JSON.parse(jsonMatch[0]);
    if (!isValidComparisonVideoScriptResponse(response, product1Name, product2Name)) {
      throw new Error("Roteiro reprovado: estrutura incompleta ou afirmação técnica sem evidência.");
    }

    const scenes = ensureSceneVisualDirections(parsed.scenes, { comparison: true }) as ComparisonVideoScene[];
    const totalDuration = scenes.reduce((sum, scene) => sum + scene.duration, 8);
    return {
      hook: parsed.hook.trim(),
      scenes,
      totalDuration,
      callToAction: stripSpokenUrls(parsed.callToAction) ||
        "Veja o comparativo completo e confira os dados oficiais no link da descrição.",
      generationVersion: 3,
      videoFormat: "short",
      creativeAngle: "Comparação factual: nomes e categoria confirmados; demais características devem ser conferidas nas fichas oficiais.",
      visualDirectionVersion: 1,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error("[comparison-video-script] " + message);
  }
}
function generateDefaultScenes(product: ProductInfo): VideoScene[] {
  return [
    {
      id: 1,
      text: `Chegou o ${product.title}, será que vale o investimento?`,
      duration: 9,
      visualCue: 'Produto em destaque com zoom dramático',
      brollKeywords: ['product reveal', 'tech unboxing'],
    },
    {
      id: 2,
      text: `O preço informado é ${product.price}; confirme o valor e as condições no anúncio antes de comprar.`,
      duration: 9,
      visualCue: 'Preço aparecendo na tela, transição para produto em mãos',
      brollKeywords: ['price tag', 'money', 'shopping'],
    },
    {
      id: 3,
      text: 'Confira os materiais e os detalhes de construção descritos pelo fabricante.',
      duration: 9,
      visualCue: 'Close nos detalhes, materiais, acabamento',
      brollKeywords: ['product close up', 'premium design', 'hands on'],
    },
    {
      id: 4,
      text: 'Compare os recursos documentados com as tarefas que você pretende realizar.',
      duration: 9,
      visualCue: 'Produto em uso real: apps, jogos, multitarefa',
      brollKeywords: ['performance test', 'gaming', 'multitasking'],
    },
    {
      id: 5,
      text: 'Confirme autonomia, carregamento e requisitos na ficha técnica da versão exata.',
      duration: 9,
      visualCue: 'Ícone de bateria, carregador, uso contínuo',
      brollKeywords: ['battery life', 'charging', 'all day'],
    },
    {
      id: 6,
      text: 'Antes de comprar, confira o conteúdo da embalagem, a garantia e a política de devolução.',
      duration: 9,
      visualCue: 'Lista de contras aparecendo, expressão de decepção leve',
      brollKeywords: ['cons list', 'disappointed', 'expensive'],
    },
    {
      id: 7,
      text: `Veredito: avalie se os recursos documentados de ${product.title} justificam o preço para seu uso.`,
      duration: 9,
      visualCue: 'Nota final na tela, produto ao lado de concorrentes',
      brollKeywords: ['verdict', 'rating', 'comparison'],
    },
  ];
}

function generateDefaultScript(product: ProductInfo): VideoScript {
  const scenes = generateDefaultScenes(product);
  return {
    hook: `Pare! Antes de comprar o ${product.title}, veja isso!`,
    scenes,
    totalDuration: scenes.reduce((sum, s) => sum + s.duration, 0) + 6,
    callToAction: 'Confira o review completo e as condições atuais no link da descrição.',
  };
}

export function scriptToSubtitles(script: VideoScript): SubtitleEntry[] {
  const subtitles: SubtitleEntry[] = [];
  let currentTime = 0;

  subtitles.push({
    start: 0,
    end: 3,
    text: script.hook,
  });
  currentTime = 3;

  for (const scene of script.scenes) {
    subtitles.push({
      start: currentTime,
      end: currentTime + scene.duration,
      text: scene.text,
    });
    currentTime += scene.duration;
  }

  subtitles.push({
    start: currentTime,
    end: currentTime + 3,
    text: script.callToAction,
  });

  return subtitles;
}

export interface SubtitleEntry {
  start: number;
  end: number;
  text: string;
}
