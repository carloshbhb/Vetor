# Video engine implementation roadmap

> **Resume here in every new chat.** Read this file first before continuing video-engine work.
> Last verified: 2026-12-01 (America/Sao_Paulo).
> Current main code commit: `c01f03afb976710c42d673f5024a4d39a7624dff`.
> Always state what is complete, what is missing/unverified, and the next action in every user-facing status.
> Update this file whenever a phase changes; never mark a fixture smoke test as a production upload.

## Restart protocol

1. Read this roadmap before making more changes, even in a new ChatGPT conversation.
2. Verify GitHub `main`, current Actions runs and latest Vercel Production deployment before assuming anything is still current.
3. Continue from the first incomplete phase in the order below.
4. Update this file with new commits, PRs, QA evidence, deployment status and remaining blockers.
5. Report status to the user with three parts: **concluído**, **falta/risco**, **próxima ação**.

## Non-negotiable project constraints

- Production deploys only from `main`. Never create or promote a Vercel Preview deployment.
- The only Supabase project is `jcfbkwnkruncefrnnwqv`; do not switch databases or migrate data.
- Remotion is the primary production renderer.
- Edge TTS only, using `pt-BR-FranciscaNeural`.
- Do not use OpenArt.
- GitHub Actions can orchestrate and parallelize renders, but a green fixture smoke test is not proof of a production queue upload.
- Manual video runs must not consume automatic quotas; preserve the target 15 Shorts/day (three batches of five) and 10 long/day (two batches of five).

## Phase status

| Phase | Status | Evidence / what is still missing |
|---|---|---|
| 1. Render orchestration and queue safety | **Implemented; production schedule configured** | PR #48 merged as `3572117957fbcbff98c3f63f9629291f35be1eec`. Atomic claims, publish-slot allocation, batch workers, duplicate guards and manual quota bypass exist. Still need a real scheduled post-merge batch to prove reliability at operating volume. |
| 2. Editorial intelligence and script generation | **Partial** | Research, trend parser, product relevance, spoken-word budget and editorial validators exist. PR #49 merged as `69f36a941f5ac146a0ebfadc3f9a5db39dfb4f30`, adding FreeLLMAPI as optional provider #4 after OpenRouter, Groq and NVIDIA. Mock HTTP contract and routing tests pass. **Not operational yet:** reachable HTTPS gateway, independent provider/model config, GitHub Actions secrets `FREELLMAPI_BASE_URL` + `FREELLMAPI_API_KEY`, Production environment variables and a successful live smoke test are still required. Then generate a real long-form script and validate duration, sourced claims and editorial quality. |
| 3. Manifesto V3 storyboard and Remotion consumption | **Implemented in main; fixture QA green** | PR #51 merged as `736025048ee29feb0537dbdc9f589c83a0a92e84`. Persisted V3 beats are converted from seconds into local Remotion frames for opening, each scene and CTA. Shot treatment overlays, highlight tokens, camera motion, 3D motion graphics, PixelFX weather and post-FX now reach the vertical and landscape compositions. Frame-binding, scene-boundary, legacy compatibility and camera mapping tests pass. **Still missing:** one real queue-generated video whose saved V3 JSON is confirmed to produce the expected final frames, rather than only the CI props fixtures. |
| 4. Remotion Motion Graphics and character animation | **Stickman V2 integrated as a separate Remotion composition; production character use still partial** | PR #52 merged as `c01f03afb976710c42d673f5024a4d39a7624dff`. Main now contains the 1080x1920/30fps/692-frame `StickmanWorkSleepRepeat` composition, 54-joint Ossature hierarchy, figures SVG source with MIT attribution, distance-driven gait/foot-plant channels, IK, deterministic cinematic camera, audio track component and regression/motion QA. Stickman render run `46798539287` passed all 16 steps; MP4 metadata verified H.264/yuv420p, 1080x1920, 30/1 fps, 23.066667 seconds, plus 25-frame contact sheet. The Redmi Pad 2 Pro pilot run `46798539274` rendered 64.8 seconds with final render and visual QA passing (zero errors/warnings). Both artifacts are GitHub Actions outputs only, not YouTube uploads. **Still not a production character rig:** it is procedural/group-based, not a weighted skinned mesh or full physics solve; full-foot IK/physical contacts beyond tested constraints, mocap retargeting and cloth/hair secondary motion remain. Human review on a real queue-generated script is still required before assigning it to automatic publishing. |
| 5. Distributed rendering and performance | **Partial** | GitHub Actions worker fan-out and Remotion render smoke exist. Historical 266.1-second long render took 596.1 seconds. Need benchmark full current queue videos, profile scenes/assets/audio and improve bundle reuse/concurrency without reducing output quality. |
| 6. Audiovisual QA and safe zones | **Safe-zone regression fixed; fixture and isolated pilot QA green** | PR #50 merged as `4980a1bcc848bee6a97ff9f52733f35e20ad56ac`. A stationary clip outside the landscape camera movement encloses scene and captions. PR #51 smoke run `46797007561` passed vertical Remotion + PixelFX and 12-second landscape Remotion + 3D, `remotion-qa`, artifact QA and visual exposure/diversity QA. PR #52 render run `46798539285` passed all 28 validation steps; stickman pilot `46798539287` passed MP4 metadata and contact-sheet validation; Redmi pilot `46798539274` passed `render-artifact-qa` and `visual-artifact-qa` with zero errors/warnings. **Still missing:** a full news-driven production queue video with its own saved QA evidence and subsequent human visual/audio review. |
| 7. YouTube delivery and affiliate metadata | **Configured; real upload not yet proven** | OAuth Production checks, upload code, descriptions, chapters, affiliate/review links and CTA-comment retry exist. PR #51 pilot was rendered and uploaded as a GitHub Actions artifact only; it was **not** published to YouTube. Need one controlled queue item with confirmed YouTube video ID/URL, correct title/description/thumbnail, affiliate and review URLs, and published CTA comment. |
| 8. Autonomous operations and feedback | **Partial** | 15 Shorts/day (three sequential batches of five) and 10 long/day (two batches of five) are scheduled. Need successful post-merge scheduled campaign runs, worker/failure/retry telemetry, view/retention/click analytics, template-level performance and feedback-driven creative selection. |

## Recent merged changes and verified evidence

- PR #48 — render farm / queue safety: `3572117957fbcbff98c3f63f9629291f35be1eec`.
- PR #49 — optional FreeLLMAPI fallback: `69f36a941f5ac146a0ebfadc3f9a5db39dfb4f30`.
- PR #50 — fixed landscape safe-zone clipping and regression test: `4980a1bcc848bee6a97ff9f52733f35e20ad56ac`.
- PR #51 — Manifesto V3 -> Remotion frame binding, shot treatments, camera motion, 3D and PixelFX: `736025048ee29feb0537dbdc9f589c83a0a92e84`.
- PR #52 — selective Stickman Motion Engine V2 integration: `c01f03afb976710c42d673f5024a4d39a7624dff`.
- PR #52 validation on head `73aea2735425df1b57b4fb0f2c3cc0c90219c47d`: Validate Video Pipeline run `46798539285` **success** (28 steps); Editorial Quality Checks run `46798539268` **success** (15 steps); Validate Manifesto V3 Renderer run `46798539381` **success** (11 steps); Stickman V2 render run `46798539287` **success** (16 steps); Redmi Pad 2 Pro render/QA run `46798539274` **success** (17 steps).
- Stickman V2 artifact: https://github.com/carloshbhb/Vetor/actions/runs/46798539287/artifacts/15564673273
  - 692 deterministic frames, 1080x1920, 30fps, H.264/yuv420p, 23.066667 seconds; 25-frame contact sheet included.
- Redmi Pad 2 Pro creative pilot artifact: https://github.com/carloshbhb/Vetor/actions/runs/46798539274/artifacts/15566061814
  - 64.8 seconds, 1080x1920, 30fps, H.264/yuv420p, AAC; render-artifact QA and visual-artifact QA PASS with zero errors/warnings.
- PR #52 adds `feat/stickman-v2-selective-integration: false` to Vercel `git.deploymentEnabled`. No Preview deployment was created.

- PR #51 checks on head `8abec722ed7cf1c2383b1607f54be7bb9e8b568a`: Validate Video Pipeline run `46797007561` **success** (28 successful steps); Editorial Quality Checks run `46797007584` **success** (type checks and production build); Validate Manifesto V3 Renderer run `46797007636` **success**; Render Redmi Pad 2 Pro Creative Pilot run `46797007673` **success**.
- CI MP4 fixtures: vertical render with PixelFX and horizontal 12-second render with V3 3D both passed Remotion QA, artifact QA, safe-zone QA, visual-diversity and exposure QA. The Lemo-Opuscar renderer smoke also passed.
- Editorial pilot artifact (MP4 + QA reports): https://github.com/carloshbhb/Vetor/actions/runs/46797007673/artifacts/15564444341
  - 64.8 seconds, 1080x1920, 30 fps, H.264/yuv420p video, AAC audio.
  - `render-artifact-qa`: PASS; no errors/warnings.
  - `visual-artifact-qa`: PASS; no errors/warnings.
  - It is a standalone creative pilot, not a queue-generated news video and not a YouTube upload.
- Stickman V2 artifact from PR #47 (still experimental): https://github.com/carloshbhb/Vetor/actions/runs/46644925974/artifacts/15487642612
- PR #47 mixed Redmi Pad creative pilot artifact: https://github.com/carloshbhb/Vetor/actions/runs/46644925201/artifacts/15488270332
- Latest Vercel Production deployment for the PR #51 code was triggered from `main` / `7360250` and was **BUILDING** at the last check. Recheck until READY; deployment is Production, not Preview.
- The merged PR #51 adds `feat/remotion-consumes-manifesto-v3: false` and PR #52 adds `feat/stickman-v2-selective-integration: false` to Vercel `git.deploymentEnabled`; no Preview deployments were created.
- The docs-only Production deployment for commit `78bd93d` failed on a cold npm install because `onnxruntime-node` attempted to download the CUDA EP archive (404). `vercel.json` now sets `installCommand: npm install --onnxruntime-node-install=skip` per the official ONNX Runtime Node.js install instructions; corrective commit `7bcc058bd992d9bb2a97f00772430e4166ba56f6` Production deployment `dpl_BY5NjjFDHdtvNY3QoyZ5BiixJce4` was still BUILDING at this update. The CPU EP remains available; the CUDA EP is intentionally skipped on Vercel.
- The code deployment for `7360250` had previously reached Production READY; verify the newest deployment before treating the install fix as complete.
- Production READY only confirms the web app deployment; it does not mean the video engine has passed real-world news-to-YouTube acceptance.

## Known historical production blockers

- Long-form workflow run: https://github.com/carloshbhb/Vetor/actions/runs/46635308721 — provider timeouts, one script under spoken-word budget, and a Remotion render blocked by landscape safe-zone QA; no upload.
- Shorts workflow run: https://github.com/carloshbhb/Vetor/actions/runs/46539996592 — provider timeouts and safe-zone QA rejections; no upload.
- These failures predate PRs #48/#49/#50/#51. They are historical evidence, not proof the new pipeline still fails.
- Fixture smoke tests and standalone creative pilots are not substitutes for a complete queue-driven news video and successful YouTube upload.

## Next implementation order

1. Verify the Vercel Production deployment for `7bcc058` reaches READY with the documented ONNX CPU-only install flag; recheck the build log for a successful npm install and the final Next production build.
2. Review the Stickman V2 contact sheet and 64.8-second Redmi Pad pilot artifact; validate naturalness/shot quality manually and document any remaining foot drift, pose pops or audio issues. The rig is integrated but is not yet the default renderer for automatic publishing.
3. Provision the FreeLLMAPI HTTPS gateway securely, configure `FREELLMAPI_BASE_URL` and `FREELLMAPI_API_KEY` in the correct GitHub/Vercel environments, and run the live provider smoke test. Never write credentials into the repo.
4. Produce one real news-driven long-form queue pilot from sourced research through script, Edge TTS, persisted V3 JSON, Remotion render, full QA and MP4 review.
5. Only after approval, run one controlled YouTube upload and verify title/description/thumbnail, affiliate/review links and CTA comment.
6. Re-measure full render speed and validate scheduled operations at 15 Shorts + 10 long/day with quotas, telemetry and feedback loops.

## Definition of done for the overall engine

Do not mark the engine complete until a current-`main`, queue-driven news pilot has:
1. Current, sourced editorial research and an approved script within the spoken-duration budget.
2. A persisted Manifesto V3 storyboard whose beats are reflected in actual Remotion frames/compositions.
3. A complete MP4 with natural motion, meaningful scene variation, readable graphics, contextual media when appropriate, and properly mixed Edge TTS narration.
4. Passing technical, safe-zone, visual-sequence and audio QA, with MP4/contact-sheet/report evidence retained.
5. A confirmed YouTube upload with correct title, description, thumbnail, affiliate URL and review URL, plus the CTA comment.
6. A production run record with render duration, worker time, failures/retries and resulting YouTube URL.
7. At least one successful post-merge scheduled batch and proof that automatic quotas and manual bypass behave correctly.

Update this file whenever a phase changes. In user-facing updates, always state what is complete, what is missing/unverified and the next action.
