import assert from "node:assert/strict";
import { analyzeAudioFile } from "./audio-analysis.mjs";

assert.equal(analyzeAudioFile("", { kind: "narration" }), null);
assert.equal(analyzeAudioFile("does-not-exist.wav", { kind: "narration" }), null);
assert.equal(analyzeAudioFile("anything.wav", { kind: "not-a-kind" }), null);
console.log("[audio-analysis] safe optional-wrapper fallbacks passed.");
