import assert from "node:assert/strict";
import { planVetorSceneMixes, classifyNarrativeBeat } from "./visual-sequence-planner.mjs";
import { SHOTCRAFT_RECIPES } from "./shotcraft-recipe-registry.mjs";
import { listPixelFxEffects, selectPixelFxEffect } from "./pixel-fx-recipe-registry.mjs";
import { composite, createFrame, createFx } from "pixelfx";
import { listCreativePromptRecipes } from "./creative-prompt-registry.mjs";
import * as rain from "pixelfx/fx/weather/rain";

const scenes = [
  { id: 1, text: "Veja o Redmi Pad 2 Pro em destaque", visualCue: "Revelação do produto" },
  { id: 2, text: "Tela de 12,1 polegadas e resolução 2,5K", visualCue: "Especificações" },
  { id: 3, text: "Bateria de 12.000 mAh", visualCue: "Autonomia" },
  { id: 4, text: "Assista, estude e trabalhe em qualquer lugar", visualCue: "Rotina e uso real" },
  { id: 5, text: "A tela é LCD, não AMOLED", visualCue: "Ponto de atenção" },
  { id: 6, text: "Confira o preço e compare alternativas", visualCue: "Preço e comparação" },
];

assert.equal(classifyNarrativeBeat(scenes[1]), "specification");
assert.equal(classifyNarrativeBeat(scenes[3]), "lifestyle");
assert.equal(classifyNarrativeBeat(scenes[4]), "tradeoff");
assert.equal(classifyNarrativeBeat({ text: "Tela grande e acabamento metálico", visualCue: "Detalhes externos" }), "detail");
assert.equal(classifyNarrativeBeat({ text: "Chip interno e arquitetura dos componentes", visualCue: "Desmontagem técnica" }), "teardown");

const plan = planVetorSceneMixes({
  scenes,
  title: "Redmi Pad 2 Pro",
  category: "Tablets",
  hasProductGallery: true,
  hasBroll: true,
});
assert.equal(plan.length, scenes.length);
assert.ok(plan.every((item) => item.templateIds.length >= 2));
assert.ok(plan.every((item) => item.visualLayers.length >= 6));
assert.ok(plan.some((item) => item.primaryTemplate === "hologram-hud"));
assert.ok(plan.some((item) => item.primaryTemplate === "lifestyle-demo"));
assert.ok(plan.some((item) => item.primaryTemplate === "kinetic-typography"));
assert.equal(plan[0].assets.realProductImage, true);
assert.equal(plan[3].assets.lifestyleFootage, true);

const aiDirected = planVetorSceneMixes({
  scenes: [{
    id: 99,
    text: "Tela com dados técnicos",
    visualIntent: "Orbit de câmera no produto com painéis holográficos",
    visualTemplates: ["hologram-hud", "premium-product-3d", "kinetic-typography"],
  }],
});
assert.equal(aiDirected[0].primaryTemplate, "hologram-hud");
assert.deepEqual(aiDirected[0].supportTemplates, ["premium-product-3d", "kinetic-typography"]);
assert.equal(aiDirected[0].directionSource, "ai-scene-direction");
assert.match(aiDirected[0].artDirection, /Orbit de câmera/);

const invalidAI = planVetorSceneMixes({
  scenes: [{ id: 100, text: "Cena comum", visualTemplates: ["invented-style", "not-a-template"] }],
});
assert.equal(invalidAI[0].primaryTemplate, "kinetic-typography");
assert.equal(invalidAI[0].directionSource, "narrative-rules");
assert.ok(invalidAI[0].templateIds.length <= 3);

const manual = planVetorSceneMixes({ scenes, manualTemplateId: "editorial-luxury" });
assert.ok(manual.every((item) => item.primaryTemplate === "editorial-luxury"));
assert.ok(manual.every((item) => item.supportTemplates.length >= 1));

assert.ok(plan.every((item) => Object.prototype.hasOwnProperty.call(SHOTCRAFT_RECIPES, item.shotcraftRecipeId)));
assert.equal(plan[0].shotcraftRecipeId, "spotlight-hero-card");
assert.equal(plan[5].shotcraftRecipeId, "product-card-progressive-assemble");
assert.ok(plan.every((item) => ["narrative-auto", "manual", "scene-manual"].includes(item.shotcraftRecipeSelection)));

const recipeManual = planVetorSceneMixes({
  scenes,
  manualShotcraftRecipeId: "flying-words",
});
assert.ok(recipeManual.every((item) => item.shotcraftRecipeId === "flying-words"));
assert.ok(recipeManual.every((item) => item.shotcraftRecipeSelection === "manual"));

const sceneRecipeManual = planVetorSceneMixes({
  scenes: [{ id: "custom", text: "Detalhe do produto", shotcraftRecipeId: "chart-live-moves" }],
});
assert.equal(sceneRecipeManual[0].shotcraftRecipeId, "chart-live-moves");
assert.equal(sceneRecipeManual[0].shotcraftRecipeSelection, "scene-manual");

const weatherPlan = planVetorSceneMixes({
  scenes: [{ id: "storm", text: "A tempestade trouxe chuva forte para a região", visualCue: "Temporal e chuva" }],
});
assert.equal(weatherPlan[0].narrativeBeat, "rain");
assert.equal(weatherPlan[0].primaryTemplate, "pixel-fx-atmosphere");
assert.equal(weatherPlan[0].pixelFxEffectId, "rain");
assert.equal(weatherPlan[0].pixelFxSelection, "narrative-auto");

const snowPlan = planVetorSceneMixes({
  scenes: [{ id: "snow", text: "A nevasca cobriu as ruas de neve", visualCue: "Neve e granizo" }],
});
assert.equal(snowPlan[0].narrativeBeat, "weather");
assert.equal(snowPlan[0].pixelFxEffectId, null, "Rain overlay must not be selected for snow scenes");

const manualPixelFx = planVetorSceneMixes({
  scenes: [{ id: "manual-rain", text: "Cena editorial", pixelFxEffectId: "rain" }],
});
assert.equal(manualPixelFx[0].pixelFxEffectId, "rain");
assert.equal(manualPixelFx[0].pixelFxSelection, "scene-manual");

const storyPlan = planVetorSceneMixes({
  scenes: [{ id: "history", text: "A história evoluiu ao longo de uma linha do tempo", visualCue: "Cronologia" }],
});
assert.equal(storyPlan[0].narrativeBeat, "storytelling");
assert.equal(storyPlan[0].primaryTemplate, "hand-drawn-narrative");
assert.equal(storyPlan[0].handDrawnStyleId, "timeline");
assert.equal(storyPlan[0].creativePromptRecipeId, "documentary-timeline");
assert.match(storyPlan[0].creativeBrief, /cronologia visual/);
assert.equal(listCreativePromptRecipes().length, 11);

const manualPromptPlan = planVetorSceneMixes({
  scenes: [{ id: "manual", text: "Cena sem classificação", creativePromptRecipeId: "how-it-works", handDrawnStyleId: "diagram" }],
});
assert.equal(manualPromptPlan[0].creativePromptRecipeId, "how-it-works");
assert.equal(manualPromptPlan[0].creativePromptRecipeSelection, "scene-manual");
assert.equal(manualPromptPlan[0].handDrawnStyleId, "diagram");

const onsetPlan = planVetorSceneMixes({
  scenes: [{ id: "voice", text: "Cena sincronizada", startFrame: 60, endFrame: 180 }],
  audioAnalysis: { onsets: [{ time: 2.0, strength: 0.8 }, { time: 3.1, strength: 0.5 }, { time: 7.0, strength: 0.7 }] },
});
assert.deepEqual(onsetPlan[0].audioSync.onsetFrameOffsets, [0, 33]);
assert.equal(onsetPlan[0].postProcessingPreset, null);
assert.deepEqual(listPixelFxEffects().map((effect) => effect.id), ["rain"]);
assert.equal(selectPixelFxEffect({ scene: { pixelFxEffectId: "not-supported" }, beat: "weather" }), null);
assert.equal(selectPixelFxEffect({ scene: {}, beat: "feature" }), null);

// Exercise the pinned upstream effect itself, not only the selector. This is an in-memory
// renderer smoke test; it creates no video artifact and never reaches the publishing worker.
const pixelFrame = createFrame(320, 180);
const rainFx = createFx(rain, {
  x: 160,
  y: 170,
  seed: 31,
  density: 0.72,
  palette: ["#0E1322", "#1A2440", "#283A5E", "#3A5482", "#5674A8", "#84A6D6", "#C0DCF8", "#F2F8FF"],
});
rainFx.update(0.5);
rainFx.draw(pixelFrame);
const pixelRgba = new Uint8ClampedArray(320 * 180 * 4);
composite(pixelFrame, pixelRgba, null, 0.42);
assert.equal(pixelRgba.length, 320 * 180 * 4);
assert.ok(pixelRgba.some((channel, index) => index % 4 === 3 && channel > 0), "PixelFX rain should render non-transparent pixels");

console.log("[visual-sequence-planner] semantic scene direction, PixelFX selector and raster smoke, mixed styles, Shotcraft routing, manual overrides and asset-awareness passed.");
