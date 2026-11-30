/**
 * Small, curated PixelFX bridge for Vetor scene plans.
 * The upstream library is imported from a pinned MIT Git revision by the Remotion overlay.
 * Effects are opt-in by narrative beat or an explicit per-scene marker; they never replace footage.
 */
const EFFECTS = Object.freeze({
  rain: Object.freeze({
    id: "rain",
    source: "pixelfx/fx/weather/rain",
    treatment: "pixel-fx-atmosphere",
    selection: "narrative-auto",
  }),
});

const normalize = (value) => String(value || "")
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function selectPixelFxEffect({ scene = {}, beat = "feature" } = {}) {
  const requested = normalize(scene.pixelFxEffectId || scene.pixelFxEffect || "");
  if (requested) {
    const effect = EFFECTS[requested];
    return effect ? { ...effect, selection: "scene-manual" } : null;
  }

  if (beat === "weather") {
    return { ...EFFECTS.rain, selection: "narrative-auto" };
  }

  return null;
}

export function listPixelFxEffects() {
  return Object.values(EFFECTS).map((effect) => ({ ...effect }));
}
