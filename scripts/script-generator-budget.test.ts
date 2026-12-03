import assert from "node:assert/strict";
import { getVideoScriptGenerationBudget, isReusableCachedVideoScript } from "../src/lib/script-generator";
import { isValidComparisonVideoScriptResponse } from "../src/lib/script-generator";

const budget = getVideoScriptGenerationBudget();
assert.equal(budget.deadlineMs, 220_000);
assert.equal(budget.maxOpenRouterModels, 1);
assert.equal(budget.maxAttemptsPerModel, 1);
assert.equal(budget.providerTimeouts.openrouter, 18_000);
assert.equal(budget.providerTimeouts.groq, 16_000);
assert.equal(budget.providerTimeouts.nvidia, 30_000);
assert.equal(budget.providerTimeouts.google, 60_000);
assert.equal(budget.providerTimeouts.freellmapi, 25_000);
assert.equal(budget.maxAttemptsByProvider.google, 2);
assert.equal(budget.maxModelsByProvider.groq, 2);
assert.equal(budget.maxModelsByProvider.nvidia, 2);
assert.ok(
  budget.deadlineMs < 240_000 && budget.deadlineMs > 120_000,
  "the bounded OpenRouter, Groq, NVIDIA, Gemini and FreeLLMAPI fallbacks must fit inside the 240-second Vercel route limit"
);

const longCacheFixture = {
  generationVersion: 3,
  visualDirectionVersion: 1,
  videoFormat: "long",
  creativeAngle: "Decisão de compra baseada em fatos documentados.",
  hook: "O que realmente importa antes de escolher este produto?",
  scenes: Array.from({ length: 8 }, (_, index) => ({
    text: Array.from({ length: 80 }, (_, word) => "contexto" + index + word).join(" "),
    visualIntent: "Cena " + index + " com movimento de câmera e foco narrativo.",
    visualTemplates: ["premium-product-3d", "kinetic-typography"],
    duration: 30,
  })),
  callToAction: "Confira o review e as condições atuais no link da descrição.",
};
assert.equal(
  isReusableCachedVideoScript(longCacheFixture, "long"),
  true,
  "um cache V3 longo com 8 cenas e orçamento falado válido deve ser reutilizado"
);
const shortCachedScript = {
  ...longCacheFixture,
  scenes: longCacheFixture.scenes.map((scene) => ({
    ...scene,
    text: Array.from({ length: 40 }, (_, word) => "curto" + word).join(" "),
  })),
};
assert.equal(
  isReusableCachedVideoScript(shortCachedScript, "long"),
  false,
  "um cache antigo com cenas curtas deve ser rejeitado para forçar regeneração"
);
assert.equal(
  isReusableCachedVideoScript({ ...longCacheFixture, videoFormat: "short" }, "long"),
  false,
  "um cache de outro formato nunca deve ser reutilizado"
);

const product1 = "Samsung Galaxy A56";
const product2 = "Samsung Galaxy A57";
const safeComparisonResponse = JSON.stringify({
  hook: "Samsung Galaxy A56 ou Samsung Galaxy A57: quais pontos você precisa conferir antes de decidir?",
  scenes: Array.from({ length: 6 }, (_, index) => ({
    id: index + 1,
    type: index % 2 === 0 ? "product1" : "comparison",
    text: [
      "Compare a versão exata anunciada e confira se os nomes correspondem aos modelos que você procura.",
      "Consulte a ficha oficial dos dois aparelhos antes de considerar qualquer diferença de hardware ou software.",
      "Verifique quais recursos realmente importam para seus aplicativos, rotina de trabalho, estudo e entretenimento.",
      "Compare garantia, atualizações, assistência e conteúdo da embalagem em condições equivalentes.",
      "Confira preço final, frete e disponibilidade nos anúncios, sem presumir que o modelo novo sempre compensa.",
      "Escolha depois de confirmar os dados oficiais e priorizar o que faz diferença no seu uso.",
    ][index],
    duration: 9,
    visualCue: "Quadro visual distinto " + (index + 1),
    brollKeywords: ["smartphone comparison", "official product details"],
    visualIntent: "Entrada visual dinâmica com foco no produto e transição cinética",
    visualTemplates: index % 2 === 0
      ? ["premium-product-3d", "kinetic-typography"]
      : ["comparison-arena", "data-storytelling"],
  })),
  callToAction: "Veja o comparativo completo e confira os dados oficiais antes de comprar.",
});
assert.equal(
  isValidComparisonVideoScriptResponse(safeComparisonResponse, product1, product2),
  true,
  "roteiro neutro baseado apenas nos nomes e na categoria deve passar"
);
const parsedSafe = JSON.parse(safeComparisonResponse);
const hallucinatedComparisonResponse = JSON.stringify({
  ...parsedSafe,
  scenes: parsedSafe.scenes.map((scene: any, index: number) => ({
    ...scene,
    text: index === 0 ? "O Galaxy A57 usa Exynos 1680 e tela AMOLED de 120Hz." : scene.text,
  })),
});
assert.equal(
  isValidComparisonVideoScriptResponse(hallucinatedComparisonResponse, product1, product2),
  false,
  "alegações técnicas sem dados fornecidos devem ser recusadas antes da aceitação"
);

console.log("script generator fallback budget tests passed");
