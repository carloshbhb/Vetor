---
name: remotion-3d-scenes
description: Rules and patterns for building deterministic 3D scenes in Remotion using @remotion/three, React Three Fiber, and @react-three/drei with offline-safe HDRI studio lighting.
---

# Remotion 3D Scenes (`@remotion/three` + R3F + Drei)

## Non-Negotiable Remotion 3D Rules
1. **Never use `useFrame()`** from `@react-three/fiber`. Drive every position, rotation, camera move, and shader uniform from `useCurrentFrame()` and `useVideoConfig()` so parallel Chrome workers never flicker.
2. **Wrap scenes in `<ThreeCanvas width={width} height={height}>`** from `@remotion/three`.
3. **Use `<Sequence layout="none">` inside `<ThreeCanvas>`** when sequencing 3D meshes, because `<div>` wrappers are invalid inside Three.js scene graphs.
4. **Offline-safe studio HDRI:** Never rely on remote `.hdr` presets (`preset="studio"` fetches from GitHub/CDN and can fail offline). Always build procedural studio reflections using Drei's `<Environment resolution={256} frames={1}>` with `<Lightformer>` panels.
5. **Ground models with `<ContactShadows>`** (`resolution={256}`, `frames={1}`) and use `meshPhysicalMaterial` (`clearcoat`, `roughness`, `metalness`) for glass, anodized metal, and matte plastics.

## Installed Ecosystem Components
- `src/motion-graphics/SceneProductStage3D.tsx`: Product 3D stage with GLTF loader, parametric archetypes, and procedural studio `<Environment>`.
- `src/integrations/SmartphoneStage3D.tsx`: Ready-to-use 3D smartphone showcase inspired by `remotion-dev/template-three`.
