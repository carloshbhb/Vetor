# Vetor Stickman Motion Engine V2

## Purpose

Replace the flat SVG-only short composition with a deterministic 3D character and environment layer inside Remotion. The pilot keeps the original delivery contract: 1080×1920, 30 fps, 692 frames (23.0667 seconds), existing scene boundaries and karaoke-caption timings.

## Architecture

- `StickmanWorkSleepRepeat3D.tsx`: composition and caption/CTA overlay.
- `CharacterRig3D.tsx`: frame-sampled acting curves, camera, lights, environment sets and contact shadows.
- `OssatureCharacter3D.tsx`: Vetor costume and Remotion frame adapter for the vendored Ossature 54-joint hierarchy (including hands, fingers, jaw and toes), plus deterministic two-bone IK for desk/keyboard contact. The polo shell is dimensioned below the skull bind-pose range; high-contrast face plates are positioned outside the skull and torso silhouette on both camera-facing sides.
- `timeline-v2.test.ts`: frame-by-frame deterministic state, finiteness, acting beat and continuity tests, plus geometric clearance assertions that prevent the shirt from occluding the head and the face plate from sinking behind the chest.
- Remotion `ThreeCanvas` is the only 3D render surface. Time is sourced from `useCurrentFrame()`, never wall-clock time or `useFrame()`, so frame rendering can be evaluated out of order.

## Character and acting

The articulated hierarchy is adapted from [VicenteBarrientos/ossature](https://github.com/VicenteBarrientos/ossature), an MIT-licensed procedural R3F human rig. The upstream definitions provide 54 transform groups covering a segmented spine, pelvis, jaw, clavicles, upper/lower arms, five three-segment finger chains per side, thighs, shins, feet and toes. Its diagnostic meshes are hidden and the character is dressed with Vetor-specific original geometry (blue polo, dark trousers, white gloves, shoes and briefcase). The original MIT license and source files are retained under `video/src/stickman-short/vendor/ossature/`. The animation track defines distinct work, fatigue, exit, night travel, collapse, sleep/breathing, waking, stretch and CTA actions. Pose channels are continuous values; transitions use easing and explicit blend functions.

The model is generated from authored Three.js geometry. No external GLB, paid character model or non-redistributable motion capture is bundled. The Ossature files are vendored with attribution and the upstream MIT license. This makes the pilot self-contained and avoids a runtime asset download dependency.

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

This is a procedural, group-based cartoon rig—not a weighted production skinned mesh, motion-capture solve, or physics simulation. Finger and thumb articulation plus arm IK for the typing contact are now driven by the hierarchy. Foot-ground IK, physical contact solving outside the keyboard beat, weighted skin deformation, mocap retargeting and cloth/hair secondary motion remain follow-on capabilities. The isolated V2 pilot passed its render/metadata workflow and deterministic rig regression tests. It remains a procedural cartoon rig, not a complete physically simulated or mocap-retargeted production character.
