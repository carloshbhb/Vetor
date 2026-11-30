# Creative direction pilot (Remotion)

This isolated pilot exercises the same per-scene planner used by `process-video.mjs` and renders the existing `ReviewVideo` composition. It does not enqueue or publish anything and does not change the production worker.

## Commands

Run from `video/`:

- `npm run pilot:creative:prepare` — generate one measured Edge TTS segment for the hook, every scene and the CTA; plan visual direction per scene; write the storyboard and Remotion props under `artifacts/`.
- `npm run pilot:creative:render` — render the prepared props through `src/Root.tsx` / `ReviewVideo`, validate the MP4 with `ffprobe`, and write the QA report.
- `npm run test:creative-direction` — verify scene coverage, template routing, Shotcraft routing and the verified-3D asset policy.

The storyboard must pass creative QA before rendering. The output is 1080×1920, 30fps, H.264 with AAC audio.

## Asset policy

A parametric product archetype is illustrative only. It must not be described as SKU-accurate geometry unless a verified product GLB is supplied. The demo fixture intentionally supplies no B-roll, so lifestyle scenes are graphic illustrations rather than purported live footage. A production-ready cinematic product review needs approved B-roll and product-specific 3D assets wherever the selected direction requires them.

## Isolation

These files are a manual QA harness. YouTube publishing, queue processing, quota accounting, Supabase and Vercel deployments are not invoked.
