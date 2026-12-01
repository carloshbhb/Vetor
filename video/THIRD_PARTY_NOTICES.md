# Third-party source and license notes

The production design adapts patterns into Vetor-owned components; it does not vendor the referenced applications.

- **video-shotcraft** — Apache-2.0: https://github.com/Vincentwei1021/video-shotcraft
- **RemotionUI** — MIT: https://github.com/riaz37/remotion-ui
- **Onda** — MIT: https://github.com/degueba/onda
- **RenderComp Free Remotion Templates** — MIT: https://github.com/RenderComp/free-remotion-templates
- **remotion-qa** — MIT: https://github.com/GroMarketing/remotion-qa
- **audio-bed-check** — MIT: https://github.com/oo-pibe/audio-bed-check (evaluated; not integrated until the pipeline includes a separate licensed music bed)

Remotion has its own separate license terms. The licenses above apply only to the referenced component libraries and tools. Preserve copyright, SPDX and NOTICE requirements whenever directly copying source or assets from third-party repositories.

- **Lemo-Opuscar core**: optional render engine fetched on demand from [lemomo-ai/lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar). The core renderer and bundled code are MIT-licensed; the repository's Markdown style guides are CC BY-NC 4.0 with a separate permission for adapting them into the user's own commercial film projects. The initial Vetor integration uses the official core renderer with an original Vetor composition and does not redistribute the style-guide Markdown or third-party demo assets. See the upstream [LICENSE](https://github.com/lemomo-ai/lemo-opuscar/blob/main/LICENSE).

## Integrated optional sources

- **PixelFX** — MIT: https://github.com/patch-gg/pixelfx. The production integration pins commit `5294518ce7c72e48b6100a744596e0acf57f2826` and imports only the upstream `weather/rain` effect through the optional Remotion overlay. The upstream effect file credits its adapted Sprite Fusion rain implementation under MIT; the Patch Pixel font and gallery assets are not used.

## Evaluated but not vendored

- **mcp-for-blender** — MIT: https://github.com/ahujasid/mcp-for-blender (local authoring workflow documented; the MCP server is not installed on the user's workstation by a GitHub change).
- **librosa** — ISC: https://github.com/librosa/librosa (evaluated; no production dependency added).
- **awesome-opus5-5-videos**: https://github.com/yihui-dev/awesome-opus5-5-videos (reference collection only; no source prompt files redistributed).
- **opus-video-prompts**: https://github.com/joeseesun/opus-video-prompts (reference collection only; no source prompt files redistributed).

The two prompt collections must be checked file-by-file for licensing and adapted into tested Vetor-authored prompts before they are shipped in a commercial production pipeline. Do not infer a license from repository availability.


- **@react-three/drei** — MIT: https://github.com/pmndrs/drei. Pinned to 10.7.9; the 3D product stage uses its ContactShadows helper with fixed props and no external HDRI/environment downloads.\n- **React Postprocessing concepts** — adapted as original deterministic Remotion overlays in `ScenePostProcessing.tsx`; no upstream source code or assets are bundled. Upstream: https://github.com/pmndrs/react-postprocessing (MIT).
- **ClaudeAnimationBase concepts** — independently implemented as frame-driven SVG stroke animation in `HandDrawnMotionLayer.tsx`; no upstream code/assets are copied. Upstream: https://github.com/JohnHeibel/ClaudeAnimationBase (MIT).
- **Librosa** — optional isolated Python analysis worker pinned in `audio-analysis/requirements.txt`; ISC. It emits advisory beat/energy metadata only; Edge TTS word-boundary timing remains authoritative. Upstream: https://github.com/librosa/librosa.
- **Opus prompt references** — adapted into original Vetor-authored recipes; no upstream prompt text or demo assets redistributed.


## Stickman short visual engine

- **figures** — MIT: https://github.com/cherifya/figures. Its deterministic SVG skeleton, pose transitions, two-bone IK, planted-foot locomotion, facial expression system, seeded secondary motion and vector props are vendored in \`video/src/stickman-short/vendor/figures-engine.js\`, with the full upstream license at \`video/src/stickman-short/vendor/LICENSE.figures\`.
- The upstream project credits portions of its pose library, props and effects to **stix** by Bassime Ledath, also MIT: https://github.com/bassimeledath/stix. That attribution is retained in the vendored source.
- Vetor's adaptation changes the palette, character clothing, gloves, head shading, line weight and background handling. It adds no third-party character artwork.
- **StickFigure-Animation-Engine** — MIT: https://github.com/GmasterPo/StickFigure-Animation-Engine. Reviewed for the 18-bone skeleton, pose blending and procedural gait architecture; its source is not bundled in this implementation.
- **Stickman MCP** — MIT source with separate data provenance: https://github.com/vallahrich/stickman-mcp. Reviewed as a source of motion/prop catalogue ideas. CMU-derived motion clips are not copied or bundled; any future clip requires its individual rights record to be reviewed first.
- No CMU motion-capture data, non-MIT animation clips, paid artwork, OpenArt assets or remote character assets are bundled by the stickman short pilot.
