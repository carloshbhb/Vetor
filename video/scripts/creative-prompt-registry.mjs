/**
 * Original Vetor creative briefs inspired by broad filmmaking techniques.
 * No creator-submitted Opus prompts or third-party art assets are reproduced.
 */
const RECIPES = Object.freeze({
  "documentary-timeline": { id: "documentary-timeline", beat: "storytelling", handDrawnStyleId: "timeline", brief: "Construa uma cronologia visual em cartões conectados; cada marco precisa ter data ou fato fornecido no roteiro, com transições por continuidade espacial e sem inventar acontecimentos." },
  "how-it-works": { id: "how-it-works", beat: "storytelling", handDrawnStyleId: "diagram", brief: "Explique o processo em etapas visuais, conectando causa e consequência. Use somente etapas presentes no roteiro e mantenha um elemento focal por vez." },
  "technical-explainer": { id: "technical-explainer", beat: "specification", handDrawnStyleId: "diagram", brief: "Apresente especificações em painéis técnicos; cada número deve vir dos dados verificados da cena, com unidade e contexto legíveis." },
  "product-launch": { id: "product-launch", beat: "hook", handDrawnStyleId: "orbit", brief: "Abra com uma revelação em três tempos: silhueta, detalhe verificável e contexto de uso. Não represente geometria exata sem modelo aprovado." },
  "product-macro": { id: "product-macro", beat: "detail", handDrawnStyleId: "orbit", brief: "Mostre um detalhe real da fotografia ou vídeo de origem, usando aproximação e luz de recorte; não invente textura, porta ou componente oculto." },
  "comparison-arena": { id: "comparison-arena", beat: "comparison", handDrawnStyleId: "diagram", brief: "Compare os itens lado a lado com o mesmo critério, unidade e fonte. Destaque diferenças relevantes sem criar pontuações não fornecidas." },
  "hand-painted-story": { id: "hand-painted-story", beat: "storytelling", handDrawnStyleId: "story", brief: "Use ilustração desenhada à mão com movimentos contínuos e pequenas variações de traço. Cada plano precisa ter uma ação ou mudança visual, sem lettering decorativo." },
  "news-explainer": { id: "news-explainer", beat: "storytelling", handDrawnStyleId: "timeline", brief: "Organize a notícia em contexto, acontecimento confirmado, impacto e o que ainda não se sabe. Diferencie fatos, hipóteses e ilustrações." },
  "premium-minimal": { id: "premium-minimal", beat: "verdict", handDrawnStyleId: "orbit", brief: "Componha com espaço negativo, câmera lenta e um único ponto de interesse. Preserve o produto e deixe preço e conclusão apoiados em dados verificáveis." },
  "pixel-schematic": { id: "pixel-schematic", beat: "feature", handDrawnStyleId: "diagram", brief: "Use pixel art como camada de atmosfera ou diagrama esquemático; nunca transforme um efeito abstrato em representação factual do produto." },
  "data-proof": { id: "data-proof", beat: "price-check", handDrawnStyleId: "diagram", brief: "Anime apenas métricas e comparações presentes nos dados de entrada; mantenha escala, unidade, período e fonte visíveis." },
});

function normalize(value) {
  return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

const KEYWORDS = [
  ["documentary-timeline", /historia|historico|cronologia|linha-do-tempo|timeline|documentario|documentary/],
  ["how-it-works", /como-funciona|processo|etapas|passo-a-passo|mecanismo|funcionamento/],
  ["news-explainer", /noticia|reportagem|acidente|investigacao|breaking|news|evento-confirmado/],
  ["comparison-arena", /compar|versus|\bvs\b|alternativa|concorrente/],
  ["technical-explainer", /especificacao|ficha-tecnica|chip|processador|memoria|resolucao/],
  ["product-macro", /detalhe|acabamento|material|conector|porta|macro/],
  ["premium-minimal", /veredito|conclusao|vale-a-pena|recomendacao/],
  ["data-proof", /preco|valor|custo|desconto|economia|metric|dado/],
  ["product-launch", /lancamento|revelacao|novidade|estreia|unboxing/],
];

export function selectCreativePromptRecipe({ beat = "feature", scene = {}, title = "", category = "" } = {}) {
  const requested = normalize(scene.creativePromptRecipeId || scene.promptRecipeId || "");
  if (requested && RECIPES[requested]) return { ...RECIPES[requested], selection: "scene-manual", source: "vetor-authored" };
  const text = normalize([scene.type, scene.kind, scene.title, scene.text, scene.visualCue, title, category].join(" "));
  for (const [id, pattern] of KEYWORDS) {
    if (pattern.test(text)) return { ...RECIPES[id], selection: "narrative-auto", source: "vetor-authored" };
  }
  const byBeat = Object.values(RECIPES).find((recipe) => recipe.beat === beat);
  return { ...(byBeat || RECIPES["premium-minimal"]), selection: "beat-fallback", source: "vetor-authored" };
}

export function listCreativePromptRecipes() {
  return Object.values(RECIPES).map((recipe) => ({ ...recipe }));
}
