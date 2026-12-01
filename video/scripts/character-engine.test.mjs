import assert from 'node:assert/strict';
import {
  CHARACTER_ACTIONS,
  assertValidActionTimeline,
  sampleCharacterMotion,
  sampleCharacterTimeline,
} from '../src/character-engine/CharacterAnimationEngine.ts';

assert.equal(CHARACTER_ACTIONS.length, 18, 'the action library must expose the full core vocabulary');
assertValidActionTimeline([
  { id: 'walk', action: 'walk', startFrame: 0, endFrame: 120, fromX: 200, toX: 1000 },
  { id: 'jump', action: 'jump', startFrame: 120, endFrame: 180, fromX: 1000, toX: 1100 },
]);

assert.throws(() => assertValidActionTimeline([
  { id: 'a', action: 'walk', startFrame: 0, endFrame: 100 },
  { id: 'b', action: 'run', startFrame: 90, endFrame: 160 },
]), /sobrepostas/);

assert.throws(() => assertValidActionTimeline([
  { id: 'bad', action: 'fly', startFrame: 0, endFrame: 30 },
]), /inválido/);

const walk = sampleCharacterMotion('walk', 0.5, 12, 30);
const run = sampleCharacterMotion('run', 0.5, 12, 30);
assert.notEqual(walk.leftLeg, walk.rightLeg, 'walk cycle must alternate the legs');
assert.ok(Math.abs(run.leftArm - 45) > Math.abs(walk.leftArm - 34), 'running must have a larger arm swing than walking');

const jump = sampleCharacterMotion('jump', 0.5, 30, 30);
assert.ok(jump.lift > 60, 'jump must produce a visible vertical arc');

const pickup = sampleCharacterMotion('pickup', 0.5, 20, 30);
assert.ok(pickup.torso > 10 && pickup.rightElbow > 60, 'pickup must bend the torso and articulate the arm');

const actions = [
  { id: 'walk', action: 'walk', startFrame: 0, endFrame: 120, fromX: 200, toX: 1000 },
  { id: 'jump', action: 'jump', startFrame: 120, endFrame: 180, fromX: 1000, toX: 1100 },
];
const middle = sampleCharacterTimeline(actions, 60, 30, 200);
assert.equal(middle.action, 'walk');
assert.ok(middle.x > 550 && middle.x < 700, 'timeline must interpolate character travel');
const airborne = sampleCharacterTimeline(actions, 150, 30, 200);
assert.equal(airborne.action, 'jump');
assert.ok(airborne.pose.lift > 60, 'timeline must pass the jump arc to the rig');

const idle = sampleCharacterTimeline([], 0, 30, 430);
assert.equal(idle.action, 'idle');
assert.equal(idle.x, 430);

console.log('[character-engine] rig actions, locomotion, timeline validation and frame sampling passed');
