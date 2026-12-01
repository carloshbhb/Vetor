import assert from 'node:assert/strict';
import {
  CHARACTER_ACTIONS,
  assertValidActionTimeline,
  sampleCharacterMotion,
  sampleCharacterTimeline,
} from '../src/character-engine/CharacterAnimationEngine.tsx';
import {
  inferCharacterActionSequence,
  planCharacterActionsForScene,
} from '../src/character-engine/character-action-planner.ts';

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

const autoActions = inferCharacterActionSequence({
  text: 'Sentado, recebe uma notificação, pega o telefone e começa a rolar a tela.',
});
assert.deepEqual(autoActions, ['sit', 'notice', 'turn-head', 'reach', 'pickup', 'scroll']);

const corridorPlan = planCharacterActionsForScene({
  id: 'corridor', durationFrames: 360, initialX: 470,
  text: 'Ele se levanta, caminha pelo corredor, abre a porta e sai.',
});
assert.deepEqual(corridorPlan.map((segment) => segment.action), ['stand', 'walk', 'open-door', 'walk']);
assert.equal(corridorPlan[0].startFrame, 0);
assert.equal(corridorPlan[corridorPlan.length - 1].endFrame, 360);
assert.ok(corridorPlan.every((segment) => segment.endFrame > segment.startFrame));
assert.ok(corridorPlan[3].toX > corridorPlan[0].fromX);

const streetPlan = planCharacterActionsForScene({
  id: 'street', durationFrames: 360, initialX: 260,
  text: 'Ele corre na rua, salta um obstáculo e continua correndo.',
});
assert.deepEqual(streetPlan.map((segment) => segment.action), ['run', 'jump', 'run']);
assert.ok(streetPlan[0].toX > streetPlan[0].fromX);

const explicitPlan = planCharacterActionsForScene({
  id: 'explicit', durationFrames: 120, initialX: 500,
  actionSequence: ['think', 'talk'],
});
assert.deepEqual(explicitPlan.map((segment) => segment.action), ['think', 'talk']);
assert.equal(explicitPlan.at(-1).endFrame, 120);

assert.throws(() => planCharacterActionsForScene({
  id: 'invalid', durationFrames: 0, text: 'Fala com a câmera.',
}), /duração positiva/);

console.log('[character-engine] scene-to-action director and deterministic choreography passed');
