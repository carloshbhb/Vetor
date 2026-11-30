# Creative reference adapters

Vetor uses original, tested scene treatments rather than copying entire creative applications into the production renderer.

- React Postprocessing concepts are implemented as deterministic Remotion overlays in `src/motion-graphics/ScenePostProcessing.tsx`; the React Three Fiber scene remains the optional 3D layer.
- ClaudeAnimationBase-inspired drawn strokes are implemented independently in `HandDrawnMotionLayer.tsx`.
- Librosa is isolated in `audio-analysis/`; it is optional, advisory-only and must not replace Edge TTS word-boundary timing.
- Opus collections are adapted into original prompt recipes in `OPUS_ADAPTED_PROMPTS.md`.
- Blender MCP is a local authoring integration, not a hosted production dependency.

No upstream prompt text, demo assets, or proprietary style files are redistributed. Check each source file's license before direct copying.
