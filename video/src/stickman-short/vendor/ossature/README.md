# Vendored Ossature rig

Source: https://github.com/VicenteBarrientos/ossature

Vendored files:
- `types.ts`
- `bones.ts`
- `factory.ts`
- `poses.ts`

The original MIT license is included as `LICENSE`. Copyright (c) 2026 Vicente Barrientos.

Vetor uses the upstream hierarchical bone definitions and procedural pose helpers, but adapts the renderer, character geometry, clothing, and frame-driven animation for Remotion. Diagnostic skeleton/flesh/muscle meshes from the upstream factory are hidden in the final cartoon character; the hierarchy is retained and clothed with original Vetor-specific geometry.

Upstream files are kept intact in this directory so attribution and provenance remain auditable. Local adaptations live in `../OssatureCharacter3D.tsx`.
