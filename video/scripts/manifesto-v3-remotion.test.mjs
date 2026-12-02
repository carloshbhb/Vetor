import assert from 'node:assert/strict';
import { bindManifestoV3StoryboardToRemotion, motionPresetForManifestoV3Beat } from '../src/utils/manifesto-v3-remotion.ts';

const storyboard = {
  meta: { manifest_version: 'V3', fps: 30 },
  beats: [
    { beat_id: 'hook-1', start_sec: 0, duration_sec: 2, segment_kind: 'hook', shot_treatment: 'kinetic_typography', on_screen_text: 'O DETALHE MUDA TUDO', highlight_token: 'DETALHE' },
    { beat_id: 'scene-1a', start_sec: 2, duration_sec: 2, segment_kind: 'scene', shot_treatment: 'hero_callout', render_engine: 'remotion_2d_kinetic' },
    { beat_id: 'scene-1b', start_sec: 4, duration_sec: 2, segment_kind: 'scene', shot_treatment: 'macro_zoom_callout', render_engine: 'remotion_3d_postfx' },
    { beat_id: 'scene-2', start_sec: 6, duration_sec: 3, segment_kind: 'scene', shot_treatment: 'process_flow', weather_fx: null },
    { beat_id: 'cta-1', start_sec: 9, duration_sec: 2, segment_kind: 'cta', shot_treatment: 'contextual_broll' },
  ],
};

const scenes = [
  { id: 1, startFrame: 60, endFrame: 180, text: 'Primeira cena' },
  { id: 2, startFrame: 180, endFrame: 270, text: 'Segunda cena' },
];
const mapped = bindManifestoV3StoryboardToRemotion(storyboard, scenes, 30, 60, 330);

assert.equal(mapped.sourceBeatCount, 5);
assert.equal(mapped.boundBeatCount, 5);
assert.equal(mapped.openingManifestBeats.length, 1);
assert.deepEqual(
  [mapped.openingManifestBeats[0].beatId, mapped.openingManifestBeats[0].startFrame, mapped.openingManifestBeats[0].endFrame],
  ['hook-1', 0, 60],
);
assert.deepEqual(
  mapped.scenes[0].manifestBeats.map((beat) => [beat.beatId, beat.startFrame, beat.endFrame]),
  [['scene-1a', 0, 60], ['scene-1b', 60, 120]],
);
assert.deepEqual(
  mapped.scenes[1].manifestBeats.map((beat) => [beat.beatId, beat.startFrame, beat.endFrame]),
  [['scene-2', 0, 90]],
);
assert.deepEqual(
  mapped.closingManifestBeats.map((beat) => [beat.beatId, beat.startFrame, beat.endFrame]),
  [['cta-1', 0, 60]],
);

// A beat straddling scene boundaries is split into local ranges without changing
// its stable identity; no local interval may exceed its Sequence duration.
const spanning = bindManifestoV3StoryboardToRemotion({
  beats: [{ beat_id: 'bridge', start_sec: 3.5, duration_sec: 3, segment_kind: 'scene', shot_treatment: 'depth_parallax' }],
}, scenes, 30, 60, 330);
assert.deepEqual(spanning.scenes.map((scene) => scene.manifestBeats.map((beat) => [beat.startFrame, beat.endFrame])), [
  [[45, 120]],
  [[0, 15]],
]);

// Backward compatibility: videos without V3 still render with empty manifest overlays.
const legacy = bindManifestoV3StoryboardToRemotion(undefined, scenes, 30, 60, 330);
assert.equal(legacy.sourceBeatCount, 0);
assert.equal(legacy.boundBeatCount, 0);
assert.ok(legacy.scenes.every((scene) => scene.manifestBeats.length === 0));
assert.deepEqual(legacy.openingManifestBeats, []);
assert.deepEqual(legacy.closingManifestBeats, []);

// Invalid timings are ignored instead of producing NaN or inverted Sequence offsets.
const invalid = bindManifestoV3StoryboardToRemotion({
  beats: [
    { beat_id: 'bad', start_sec: 'nan', duration_sec: 2 },
    { beat_id: 'negative', start_sec: 2, duration_sec: -1 },
  ],
}, scenes, 30, 60, 330);
assert.equal(invalid.sourceBeatCount, 2);
assert.equal(invalid.boundBeatCount, 0);


assert.equal(motionPresetForManifestoV3Beat({ cameraMotion: 'macro zoom 1.00 to 1.12; cubic ease-out', shotTreatment: 'macro_zoom_callout' }), 'push-in');
assert.equal(motionPresetForManifestoV3Beat({ cameraMotion: 'foreground 1.00x, midground 0.65x drift', shotTreatment: 'depth_parallax' }), 'float');
assert.equal(motionPresetForManifestoV3Beat({ cameraMotion: 'connector reveal; progress sweep', shotTreatment: 'process_flow' }), 'pan-right');

console.log('Manifesto V3 -> Remotion frame binding tests passed');
