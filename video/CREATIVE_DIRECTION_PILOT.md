# Creative direction pilot (Remotion)

This isolated pilot exercises the same per-scene planner used by `process-video.mjs` and renders the existing `ReviewVideo` composition. It does not enqueue or publish anything and does not change the production worker.

## Commands

Run from `video/`:

- `npm run pilot:creative:prepare` — download and inspect the licensed contextual B-roll, calculate the geometry source hash, generate measured Edge TTS segments, and compile per-scene directions plus Remotion props.
- `npm run pilot:creative:render` — render through `src/Root.tsx` / `ReviewVideo`, validate the MP4 with `ffprobe`, and write the QA report.
- `npm run test:creative-direction` — verify scene coverage, distinct templates, Shotcraft routing, reference-built model classification and contextual B-roll labelling.

The output is 1080×1920, 30fps, H.264 with AAC audio. The render step refuses to start unless creative QA passes.

## Product-specific 3D

`src/motion-graphics/RedmiPad2ProModel.tsx` builds a procedural Three.js exterior with a graphite chassis, 16:10 screen, front camera, rear camera cluster, side keys and speaker apertures. The body proportions follow the manufacturer-published dimensions: 279.80 × 181.65 × 7.5 mm. The asset contract calls this **reference-built geometry**, never a verified OEM model.

It is not Xiaomi CAD and is not a physical scan. Camera/button/speaker placement and cosmetic details are approximations based on public product imagery. The pilot overlays `MODELO 3D POR REFERÊNCIA` when this geometry is rendered.

Sources:
- Xiaomi specifications: https://www.mi.com/global/product/redmi-pad-2-pro/specs/
- Xiaomi product page: https://www.mi.com/global/product/redmi-pad-2-pro/

## Contextual B-roll

The pilot downloads a vertical clip by Los Muertos Crew from Pexels:
https://www.pexels.com/video/businesswoman-using-tablet-at-desk-10040717/

Pexels license: https://www.pexels.com/license/

Pexels permits free use in commercial and non-commercial projects, subject to its license terms. The shot is generic tablet use, not footage of the Redmi Pad 2 Pro. The render labels it **CONTEXTO DE USO**, not as a real demonstration of the reviewed SKU. The prepare step validates that the downloaded file is 1080×1920 and 8–20 seconds, then records its SHA-256 in the storyboard.

## Isolation

These files are a manual QA harness. YouTube publishing, queue processing, quota accounting, Supabase and Vercel deployments are not invoked.
