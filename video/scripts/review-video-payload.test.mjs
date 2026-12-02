import assert from "node:assert/strict";
import { buildReviewVideoPayload } from "./review-video-payload.mjs";

// O worker grava lemoStyleId no JSON; o payload de props precisa carregá-lo até o Remotion.
const rawData = {
  title: "Samsung Galaxy S24 Ultra",
  imageUrl: "/images/samsung-s24.png",
  score: 9,
  category: "Smartphones",
  hook: "Pare!",
  callToAction: "Confira!",
  audioUrl: "/audio/review.mp3",
  subtitleEntries: [{ start: 0, end: 3, text: "Pare!" }],
  productImages: ["/images/samsung-s24.png"],
  brollVideos: ["/broll/clip.mp4"],
  musicUrl: "/audio/music.mp3",
  productModelUrl: "https://exemplo.com/modelo",
  reviewUrl: "https://www.vetor.blog/reviews/x",
  templateId: "stickman-review",
  visualTemplateId: "editorial-review",
  lemoStyleId: "visual-investigation",
  openingCreativeDirection: { templateIds: ["zoom"] },
  closingCreativeDirection: { templateIds: ["cta"] },
};

const timings = {
  exact: true,
  hookDuration: 3,
  totalDuration: 42.5,
  scenes: [
    { id: 1, text: "a", startFrame: 90, endFrame: 240 },
    { id: 2, text: "b", startFrame: 240, endFrame: 420 },
  ],
};

const manifestoBinding = {
  scenes: timings.scenes.map((scene) => ({ ...scene, manifestBeats: [] })),
  openingManifestBeats: [{ beatId: "opening-1", startFrame: 0, endFrame: 30 }],
  closingManifestBeats: [{ beatId: "closing-1", startFrame: 400, endFrame: 420 }],
  boundBeatCount: 2,
  sourceBeatCount: 2,
};

const payload = buildReviewVideoPayload({
  rawData,
  type: "review",
  timings,
  manifestoBinding,
  fps: 30,
});

// Bug 2: lemoStyleId morria ao reconstruir as props — tem de chegar intacto.
assert.equal(payload.lemoStyleId, "visual-investigation");
assert.equal(payload.type, "review");
assert.equal(payload.templateId, "stickman-review");
assert.equal(payload.visualTemplateId, "editorial-review");
assert.equal(payload.hookDuration, 3);
assert.equal(payload.totalDuration, 42.5);
assert.equal(payload.fps, 30);
assert.equal(payload.scenes, manifestoBinding.scenes);
assert.equal(payload.openingManifestBeats, manifestoBinding.openingManifestBeats);
assert.equal(payload.closingManifestBeats, manifestoBinding.closingManifestBeats);
assert.equal(payload.reviewUrl, "https://www.vetor.blog/reviews/x");
assert.equal(payload.musicUrl, "/audio/music.mp3");
assert.equal(payload.productModelUrl, "https://exemplo.com/modelo");
assert.equal(payload.openingCreativeDirection, rawData.openingCreativeDirection);
assert.equal(payload.closingCreativeDirection, rawData.closingCreativeDirection);
assert.equal(payload.title, "Samsung Galaxy S24 Ultra");
assert.equal(payload.productImages, rawData.productImages);
assert.equal(payload.brollVideos, rawData.brollVideos);
assert.equal(payload.subtitleEntries, rawData.subtitleEntries);

// Valor não-string não vaza para as props.
const invalid = buildReviewVideoPayload({
  rawData: { ...rawData, lemoStyleId: 42 },
  type: "long",
  timings,
  manifestoBinding,
  fps: 30,
});
assert.equal(invalid.lemoStyleId, undefined);
assert.equal(invalid.type, "long");

const missing = buildReviewVideoPayload({
  rawData: { ...rawData, lemoStyleId: undefined },
  type: "review",
  timings,
  manifestoBinding,
  fps: 30,
});
assert.equal(missing.lemoStyleId, undefined);

console.log("[review-video-payload] lemoStyleId and review/long props propagation passed.");
