# Vetor Character Animation Engine

## Purpose

A reusable 2D character-animation layer for Remotion. The engine is frame-deterministic: pose, movement, facial acting, props and camera cues are derived from the current Remotion frame. It does not use CSS animation clocks, random values or real-time timers.

## Core modules

- `CharacterAnimationEngine.tsx` — rig, frame-sampled motion library, action-timeline validator, timeline sampler, scene environments and Remotion components.
- `CharacterEnginePilot.tsx` — 60-second 16:9 showcase with five staged environments and a complete action sequence.
- `character-engine.test.mjs` — tests action coverage, walking/running differentiation, jump arcs, pickup pose, timeline position interpolation and invalid/overlapping intervals.
- `render-character-engine-pilot.mjs` — renders a local Edge TTS narration, renders the Remotion composition and runs final-media and visual-diversity QA. It never publishes to YouTube.

## Available actions

`idle`, `sit`, `stand`, `notice`, `turn-head`, `walk`, `run`, `reach`, `pickup`, `scroll`, `open-door`, `jump`, `wave`, `talk`, `point`, `think`, `celebrate`, `warning`.

Actions are represented as frame ranges. A timeline may also specify horizontal/vertical travel and facing direction:

```ts
const actions = [
  { id: 'walk-in', action: 'walk', startFrame: 0, endFrame: 120, fromX: 240, toX: 900, facing: 1 },
  { id: 'jump', action: 'jump', startFrame: 120, endFrame: 180, fromX: 900, toX: 1050, facing: 1 },
  { id: 'talk', action: 'talk', startFrame: 180, endFrame: 300, fromX: 1050, toX: 1050, facing: -1 },
];
```

Use `assertValidActionTimeline()` at authoring/planning boundaries. It rejects invalid actions, zero-length intervals, non-finite positions and overlapping segments. `sampleCharacterTimeline()` returns the current rig pose and interpolated stage position for any frame.

## Existing Stickman integration

The existing `StickmanReviewLandscape` template now uses the articulated rig for its present/point/think/warning/celebrate states. It therefore gets independent arms, elbows, hips, knees, head movement and frame-driven expressions without changing its queue marker or render-engine routing.

## Pilot

`CharacterEnginePilot` is a 60-second, 1920×1080 Remotion composition:
1. Office — sit, notice, turn, reach, pick up and scroll.
2. Corridor — stand, walk, open a door and leave.
3. Street — run, jump an obstacle and continue running.
4. Lab — enter, reach, activate a control, point and explain.
5. Studio — walk to camera, talk, point and wave.

Render locally from the repository root:

```bash
python -m pip install edge-tts
cd video
node scripts/render-character-engine-pilot.mjs
```

The output is `video/artifacts/vetor-character-engine-pilot.mp4`. QA failures stop the script. This path is separate from the YouTube publishing queue; no queue row, quota or OAuth token is used.

## CI

The video-pipeline validation workflow runs the engine contract tests, verifies the composition is registered, renders an 8-second landscape sample with an audible synthetic track and validates the produced MP4. A manual `run_character_engine_pilot` workflow input renders the full narrated pilot and uploads it as a GitHub Actions artifact. The pilot is not auto-published.

## Design constraints

- Remotion remains the compositor and renderer.
- Edge TTS remains the narration voice for the standalone pilot.
- Existing production queue, independent daily quotas, OAuth, Supabase and publishing workflow are not modified.
- Blender/Three.js remain optional for scenes that need 3D assets; the 2D character engine does not require external render services.
- No OpenArt dependency is introduced.
