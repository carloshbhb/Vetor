import assert from "node:assert/strict";
import {assertStickmanTimeline, FIGURE_SPEC, SCENE_TIMELINE, STICKMAN_SHORT} from "./timeline";

assert.doesNotThrow(() => assertStickmanTimeline());
assert.equal(STICKMAN_SHORT.width, 1080);
assert.equal(STICKMAN_SHORT.height, 1920);
assert.equal(STICKMAN_SHORT.fps, 30);
assert.equal(STICKMAN_SHORT.durationInFrames, 692);
assert.equal(SCENE_TIMELINE[0].from, 0);
assert.equal(SCENE_TIMELINE[7].from + SCENE_TIMELINE[7].durationInFrames, 692);
assert.equal(FIGURE_SPEC.actors.length, 1);
assert.ok(FIGURE_SPEC.actors[0].look.includes("vetor-polo"));
assert.ok(FIGURE_SPEC.actors[0].keys.some((key) => key.item === "briefcase"));
assert.ok(FIGURE_SPEC.actors[0].keys.some((key) => key.pose === "thumbs_up"));
console.log("Stickman timeline: 692 frames, 8 contiguous scenes, character and visual props OK.");
