# Vetor Stickman Motion Engine V2

## Purpose

Replace the flat SVG-only short composition with a deterministic 3D character and environment layer inside Remotion. The pilot keeps the original delivery contract: 1080×1920, 30 fps, 692 frames (23.0667 seconds), existing scene boundaries and karaoke-caption timings.

## Architecture

- `StickmanWorkSleepRepeat3D.tsx`: composition and caption/CTA overlay.
- `CharacterRig3D.tsx`: frame-sampled acting curves, hierarchical articulated mesh rig, camera, lights, environment sets and contact shadows.
- `timeline-v2.test.ts`: frame-by-frame deterministic state, finiteness, acting beat and continuity tests.
- Remotion `ThreeCanvas` is the only 3D render surface. Time is sourced from `useCurrentFrame()`, never wall-clock time or `useFrame()`, so frame rendering can be evaluated out of order.

## Character and acting

The character is a group hierarchy with a pelvis/root, torso, head, shoulder pivots, elbow pivots, hip pivots and knee pivots. The arm and leg segments are independent mesh children. The animation track defines distinct work, fatigue, exit, night travel, collapse, sleep/breathing, waking, stretch and CTA actions. Pose channels are continuous values; transitions use easing and explicit blend functions.

The model is generated from authored Three.js geometry. No external GLB, paid character model or non-redistributable motion capture is bundled. This makes the pilot self-contained and avoids a runtime asset download dependency.

## Sets and camera

Separate 3D set layers are authored for the office, clock insert, night street, bedroom and CTA stage. Lighting uses ambient, hemisphere, directional and local point lights. The bedroom has a floor, platform/bed, pillow/blanket and dawn progression. Contact shadows provide grounding. Camera transform is a pure function of the global frame and shot region.

## Upstream technical references

- Existing Vetor implementation: `video/src/motion-graphics/SceneProductStage3D.tsx` and `video/MOTION_GRAPHICS_THREE.md`.
- Remotion Three adapter: https://github.com/remotion-dev/remotion/tree/main/packages/three
- React Three Fiber: https://github.com/pmndrs/react-three-fiber
- Drei helpers (including `ContactShadows`): https://github.com/pmndrs/drei

The project already pins these dependencies. This V2 pilot reuses them rather than introducing a new runtime dependency or copying an unreviewed codebase wholesale.

## Validation gate

The isolated GitHub Actions workflow runs the timeline and rig regression tests, TypeScript, Remotion render, ffprobe metadata validation, and a 25-frame contact sheet. It uploads render artifacts only; it has no credentials or steps for YouTube, Supabase, Vercel or production deployment.

## Scope and known limitations

This is a procedural, group-based cartoon rig—not a weighted production skinned mesh, motion-capture solve, or physics simulation. Hand/finger articulation, ground-contact IK, cloth/hair secondary motion and contact-aware interaction remain follow-on capabilities. The pilot is now a genuine 3D articulated scene, but it must still pass rendered visual review before being considered production-ready.
