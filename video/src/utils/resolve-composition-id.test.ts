import assert from 'node:assert/strict';
import { resolveCompositionId } from './resolve-composition-id';

// type 'comparison' vence qualquer templateId.
assert.equal(resolveCompositionId({ type: 'comparison' }), 'ComparisonVideo');
assert.equal(resolveCompositionId({ type: 'comparison', templateId: 'stickman-review' }), 'ComparisonVideo');
assert.equal(resolveCompositionId({ type: 'comparison', templateId: 'investigative-stickman' }), 'ComparisonVideo');

// templateId 'stickman-review' vence type 'long'.
assert.equal(resolveCompositionId({ type: 'review', templateId: 'stickman-review' }), 'StickmanReviewLandscape');
assert.equal(resolveCompositionId({ type: 'long', templateId: 'stickman-review' }), 'StickmanReviewLandscape');

// templateId 'investigative-stickman' vence type 'long'.
assert.equal(resolveCompositionId({ type: 'review', templateId: 'investigative-stickman' }), 'InvestigativeStickmanPilot');
assert.equal(resolveCompositionId({ type: 'long', templateId: 'investigative-stickman' }), 'InvestigativeStickmanPilot');

// type 'long' sem templateId reconhecido cai no landscape.
assert.equal(resolveCompositionId({ type: 'long' }), 'LongReviewVideo');

// Qualquer outro payload cai no review padrão.
assert.equal(resolveCompositionId({ type: 'review' }), 'ReviewVideo');
assert.equal(resolveCompositionId({}), 'ReviewVideo');

console.log('[resolve-composition-id] all branches passed.');
