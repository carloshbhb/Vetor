import assert from "node:assert/strict";
import { LEMO_STYLE_CATALOG, LEMO_STYLE_COUNT, listLemoStyles, normalizeLemoStyleId, resolveLemoStyle, resolveLemoStyleIdFromAssets } from "./lemo-style-catalog.mjs";

assert.equal(LEMO_STYLE_COUNT, 99);
assert.equal(LEMO_STYLE_CATALOG.length, 99);
assert.equal(listLemoStyles().length, 99);
assert.equal(new Set(LEMO_STYLE_CATALOG.map((style) => style.id)).size, 99);
assert.equal(new Set(LEMO_STYLE_CATALOG.map((style) => style.family)).size, 15);
assert.equal(normalizeLemoStyleId("Ukiyo-e"), "ukiyoe");
assert.equal(normalizeLemoStyleId("Premium Product 3D"), "glass-product");
assert.equal(normalizeLemoStyleId("Kinetic Typography"), "swiss-motion");
assert.equal(resolveLemoStyle("lidar-survey").family, "evidence");
assert.equal(LEMO_STYLE_CATALOG.filter((style) => style.imageGenerationRequired).length, 3);
assert.equal(LEMO_STYLE_CATALOG.every((style) => /^#[0-9A-F]{6}$/i.test(style.accent)), true);

// Contrato de propagação: o asset lemo_style explícito vence o visual_style (ex. stickman),
// e um valor inválido em visual_style não anula o fallback do roteiro.
assert.equal(
  resolveLemoStyleIdFromAssets(
    [
      { type: "publication_format", format: "long" },
      { type: "visual_style", style: "stickman" },
      { type: "lemo_style", style: "visual-investigation" },
    ],
    "",
  ),
  "visual-investigation",
);
assert.equal(
  resolveLemoStyleIdFromAssets([{ type: "visual_style", style: "stickman" }], "ukiyoe"),
  "ukiyoe",
);
assert.equal(resolveLemoStyleIdFromAssets([{ type: "visual_style", style: "stickman" }], ""), null);
assert.equal(
  resolveLemoStyleIdFromAssets(
    [{ type: "lemo_style", style: "Ukiyo-e" }, { type: "visual_style", style: "neon-tubes" }],
    "dataviz",
  ),
  "ukiyoe",
);
assert.equal(
  resolveLemoStyleIdFromAssets([{ type: "lemo_style", style: "slug-inexistente" }], "neon-tubes"),
  "neon-tubes",
);
assert.equal(resolveLemoStyleIdFromAssets([{ type: "lemo_style", profile: "dataviz" }], ""), "dataviz");
assert.equal(resolveLemoStyleIdFromAssets([{ type: "visual_style", style: "neon-tubes" }], ""), "neon-tubes");
assert.equal(resolveLemoStyleIdFromAssets(null, "ukiyoe"), "ukiyoe");
assert.equal(resolveLemoStyleIdFromAssets(undefined, ""), null);
assert.equal(resolveLemoStyleIdFromAssets("not-an-array", "ukiyoe"), "ukiyoe");

// Precedence contract: lemo_style asset > script fallback > visual_style asset.
assert.equal(resolveLemoStyleIdFromAssets([{ type: 'visual_style', style: 'neon-tubes' }], 'ukiyoe'), 'ukiyoe');
assert.equal(resolveLemoStyleIdFromAssets([{ type: 'lemo_style', style: 'dataviz' }, { type: 'visual_style', style: 'neon-tubes' }], 'ukiyoe'), 'dataviz');
console.log("[lemo-style-catalog] 99 styles, 15 visual families, aliases and image-generation flags passed.");
