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
const characterKeys = FIGURE_SPEC.actors[0].keys;
console.log("DEBUG stickman keys:", JSON.stringify(characterKeys.map(({t, item, pose, rot}) => ({t, item, pose, rot}))));
assert.ok(characterKeys.some((key) => key.item === "briefcase"), "the exit sequence retains its briefcase prop");
assert.ok(characterKeys.some((key) => key.pose === "thumbs_up_left"), "the CTA has a dedicated left-hand thumbs-up pose");
assert.ok(characterKeys.some((key) => key.t === 12.833333 && key.rot === -90), "the character lands horizontally on frame 385");
assert.ok(characterKeys.some((key) => key.t === 19.966667 && key.pose === "lying" && key.rot === -90), "the character remains lying until frame 599");
console.log("Stickman timeline: 692 frames, 8 contiguous scenes, character and visual props OK.");
