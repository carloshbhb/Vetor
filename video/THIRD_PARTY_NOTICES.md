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

- **PixelFX** — MIT: https://github.com/patch-gg/pixelfx. The production integration pins commit 5294518ce7c72e48b6100a744596e0acf57f2826 and imports only the upstream weather/rain effect through the optional Remotion overlay. The upstream effect file credits its adapted Sprite Fusion rain implementation under MIT; the Patch Pixel font and gallery assets are not used.
- **pmndrs/react-postprocessing** — MIT: https://github.com/pmndrs/react-postprocessing. Integrated as two opt-in EffectComposer presets (cinematic-glow and hud-clean) inside the existing ThreeCanvas; it does not change the default scene or renderer.
- **postprocessing** — Zlib license (verified in the pinned npm package metadata): https://github.com/pmndrs/postprocessing. Used through the official React Three Fiber adapter for Bloom, Chromatic Aberration, Noise and Vignette passes.
- **p5** — LGPL-2.1: https://github.com/processing/p5.js (pinned runtime package 2.3.3).\n- **p5.brush** — MIT: https://github.com/acamposuribe/p5.brush. Integrated through its standalone WebGL2 entry point for original Vetor hand-drawn scene overlays. No sample gallery artwork is redistributed.
- **ClaudeAnimationBase** — MIT: https://github.com/JohnHeibel/ClaudeAnimationBase. The integration adapts only the broad hand-drawn animation technique (12fps line variation) into an original Vetor component; no Clawd character, artwork or upstream prompt text is bundled.
- **librosa** — ISC: https://github.com/librosa/librosa. Production worker pins librosa==0.11.0 in video/requirements-audio.txt. It produces optional onset/energy metadata; it does not synthesize speech or replace Edge TTS word-boundary timing.

## Evaluated but not vendored

- **mcp-for-blender** — MIT: https://github.com/ahujasid/mcp-for-blender. Windows install/check scripts and safe local configuration are included. The user must enable the add-on and start the localhost server inside their own Blender desktop; a GitHub change cannot activate that local application.
## Reference-only creative catalogs

- **awesome-opus5-5-videos** — repository index: MIT, https://github.com/yihui-dev/awesome-opus5-5-videos. The Vetor integration keeps the reference link and independently authored creative briefs; it does not copy creator-submitted prompt text or third-party visual assets.
- **opus-video-prompts** — https://github.com/joeseesun/opus-video-prompts. No repository license was found during this audit. Treat the prompt files as reference-only; the Vetor creative registry contains original briefs and does not redistribute source prompts.

Preserve upstream notices and individual creator rights. The Opus catalogs are references for broad techniques, not a source of prompt text to copy into a commercial video pipeline.
