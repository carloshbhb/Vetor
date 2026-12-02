import assert from 'node:assert/strict';
import {
  resolvePilotMode,
  buildPilotScenes,
  calculateInvestigativePilotMetadata,
  type PilotPropsInput,
} from './investigative-pilot-content';

console.log('[investigative-pilot-content] Running RED tests...');

// --- Mode discrimination ---

// fixed mode: investigativeScenes present
const fixedModeProps: PilotPropsInput = {
  investigativeScenes: [{ id: 'test', title: 'T', chapter: 'C', subtitle: 'S', costume: 'shirt', mood: 'curious', action: 'point', background: 'night', visual: 'crash' }],
};
assert.equal(resolvePilotMode(fixedModeProps), 'fixed', 'investigativeScenes -> fixed');

// queue mode: scenes array with text property
const queueModeProps: PilotPropsInput = {
  scenes: [{ id: 1, text: 'Scene text', duration: 10, visualCue: 'VC', brollKeywords: [], startFrame: 0, endFrame: 300 }],
};
assert.equal(resolvePilotMode(queueModeProps), 'queue', 'scenes with text -> queue');

// fixed mode fallback: no investigativeScenes, no valid scenes
const fallbackProps: PilotPropsInput = { title: 'Test' };
assert.equal(resolvePilotMode(fallbackProps), 'fixed', 'no scenes -> fixed fallback');

// --- Conversion pins (editorialSceneToInvestigative) ---
// One editorial scene -> exact object incl. uppercase title, chapter format, frame passthrough, first-cycle costume 'detective'
const editorialScene = {
  id: 42,
  text: 'Test scene text',
  duration: 10,
  visualCue: 'Visual Cue Text',
  brollKeywords: [],
  startFrame: 100,
  endFrame: 400,
};
const queueWithEditorial: PilotPropsInput = {
  scenes: [editorialScene],
  category: 'ANÁLISE',
  hookDuration: 0,
  totalDuration: 0,
};
const converted = buildPilotScenes(queueWithEditorial);
assert.equal(converted.length, 1);
const c0 = converted[0];
assert.equal(c0.id, 'scene-1', 'id format scene-1');
assert.equal(c0.title, 'VISUAL CUE TEXT', 'uppercase title from visualCue');
assert.equal(c0.chapter, '01 / ANÁLISE', 'chapter format with padded index and uppercase category');
assert.equal(c0.subtitle, 'Test scene text', 'subtitle from text');
assert.equal(c0.costume, 'detective', 'first cycle costume detective');
assert.equal(c0.mood, 'focused', 'first cycle mood focused');
assert.equal(c0.action, 'point', 'first cycle action point');
assert.equal(c0.background, 'office', 'first cycle background office');
assert.equal(c0.visual, 'board', 'first cycle visual board');
assert.equal(c0.startFrame, 100, 'startFrame passthrough');
assert.equal(c0.endFrame, 400, 'endFrame passthrough');

// --- Opening/Closing derivation ---
const fullQueueProps: PilotPropsInput = {
  title: 'Test Title',
  hook: 'Test Hook',
  category: 'INVESTIGAÇÃO',
  callToAction: 'Check it out',
  hookDuration: 3,
  totalDuration: 45,
  fps: 30,
  scenes: [
    { id: 1, text: 'Scene 1', duration: 10, visualCue: 'VC1', brollKeywords: [], startFrame: 90, endFrame: 390 },
    { id: 2, text: 'Scene 2', duration: 10, visualCue: 'VC2', brollKeywords: [], startFrame: 390, endFrame: 690 },
    { id: 3, text: 'Scene 3', duration: 10, visualCue: 'VC3', brollKeywords: [], startFrame: 690, endFrame: 990 },
    { id: 4, text: 'Scene 4', duration: 10, visualCue: 'VC4', brollKeywords: [], startFrame: 990, endFrame: 1290 },
  ],
};
const withOpeningClosing = buildPilotScenes(fullQueueProps);
// opening scene present (hookDuration > 0)
const opening = withOpeningClosing[0];
assert.equal(opening.id, 'opening');
assert.equal(opening.title, 'TEST HOOK', 'opening title uppercase from hook');
assert.equal(opening.chapter, '01 / INVESTIGAÇÃO', 'opening chapter');
assert.equal(opening.subtitle, 'Test Title', 'opening subtitle from title');
assert.equal(opening.startFrame, 0, 'opening startFrame 0');
assert.equal(opening.endFrame, 90, 'opening endFrame = round(3*30)=90');

// closing scene present (totalDuration*fps > lastEnd)
const closing = withOpeningClosing[withOpeningClosing.length - 1];
assert.equal(closing.id, 'closing');
assert.equal(closing.title, 'CHECK IT OUT', 'closing title uppercase from callToAction');
assert.equal(closing.chapter, '06 / VEREDITO', 'closing chapter padded total / VEREDITO');
assert.equal(closing.subtitle, '', 'closing subtitle empty');
assert.equal(closing.visual, 'solved', 'closing visual solved');
assert.equal(closing.action, 'present', 'closing action present');
assert.equal(closing.startFrame, 1290, 'closing startFrame = last scene endFrame');
assert.equal(closing.endFrame, 1350, 'closing endFrame = ceil(45*30)=1350');

// --- calculateInvestigativePilotMetadata ---
const meta1 = calculateInvestigativePilotMetadata({ totalDuration: 45, fps: 30 });
assert.equal(meta1.durationInFrames, 1350, 'metadata from totalDuration*fps');

const meta2 = calculateInvestigativePilotMetadata({});
// default: 6 scenes * 300 frames = 1800
assert.equal(meta2.durationInFrames, 1800, 'metadata default 1800');

// --- Fixed mode returns INVESTIGATIVE_STICKMAN_SCENES unchanged ---
import { INVESTIGATIVE_STICKMAN_SCENES } from './investigative-stickman-scenes';
const fixedProps: PilotPropsInput = { investigativeScenes: INVESTIGATIVE_STICKMAN_SCENES };
const fixedResult = buildPilotScenes(fixedProps);
assert.deepStrictEqual(fixedResult, INVESTIGATIVE_STICKMAN_SCENES, 'fixed mode returns default scenes unchanged');
assert.deepStrictEqual(fixedResult[0], INVESTIGATIVE_STICKMAN_SCENES[0], 'first scene deep equal');
assert.deepStrictEqual(fixedResult[5], INVESTIGATIVE_STICKMAN_SCENES[5], 'last scene deep equal');

console.log('[investigative-pilot-content] All RED tests passed (unexpected - should fail before implementation).');