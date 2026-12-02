# Video engine implementation roadmap

> Durable source of truth for future work sessions. Read this file before continuing video-engine implementation.
> Last verified: 2026-12-01 (America/Sao_Paulo).

## Non-negotiable project constraints

- Production deploys only from `main`. Never create or promote a Vercel Preview deployment.
- The only Supabase project is `jcfbkwnkruncefrnnwqv`; do not switch databases or migrate data.
- Remotion is the primary production renderer.
- Edge TTS only, using `pt-BR-FranciscaNeural`.
- Do not use OpenArt.
- GitHub Actions may orchestrate and parallelize renders, but a green fixture smoke test is not proof of editorial quality or a successful YouTube upload.

## Phase status

| Phase | Status | Evidence / remaining work |
|---|---|---|
| 1. Render orchestration and queue safety | Implemented | PR #48 merged to `main` as `3572117957fbcbff98c3f63f9629291f35be1eec`. Atomic claims, publish-slot allocation, batch workers and duplicate guards exist. |
| 2. Editorial intelligence and script generation | Partial | Production route and research integration exist. Historical long-video run failed on LLM timeouts and a script below the spoken-word budget. PR #49 (`feat/freellmapi-fallback`) is open; its provider contract and smoke checks are still being validated. A configured, reachable fallback gateway and a successful live generation are still required. |
| 3. Manifesto V3 storyboard and direction | Partial | `v3-storyboard.mjs` compiles and validates a deterministic beat manifest and the worker writes `video-*-storyboard-v3.json`. Scene direction also uses `visual-sequence-planner.mjs`. Remaining: demonstrate that the V3 beat decisions drive the actual Remotion scene timeline/treatments end-to-end, rather than treating a valid manifest as evidence that the final visuals follow it. |
| 4. Remotion Motion Graphics engine | Partial / not visually approved | Remotion scenes, Three/R3F product stages, procedural overlays, Shotcraft recipes, PixelFX and visual templates are in the repository. PR #47 (cinematic character motion lab) remains open and currently reports merge conflicts / `mergeable=false`. Natural character acting, varied cinematography and visual quality on complete real videos still need artifact-level review. |
| 5. Distributed rendering and performance | Partial | GitHub Actions render workers and fixture smoke renders exist. A historical long-form render took about 596 seconds for a 266-second video. Need benchmark full renders on current `main`, profile slow scenes, and improve throughput without degrading visual output. |
| 6. Audiovisual QA | Partial | Technical artifact QA, visual QA and safe-zone tests exist. Historical Shorts and long-form renders were blocked by safe-zone intrusions. This branch adds a fixed landscape safe-zone clip around the moving camera layer and captions; it still needs CI and an actual rendered-artifact verification. |
| 7. YouTube delivery and affiliate metadata | Configured; end-to-end unverified | OAuth Production checks, upload code, descriptions, chapters and CTA-comment retry logic exist. Need one successful post-merge real queue item with rendered MP4, QA report, YouTube video ID/URL and verified affiliate/review links. |
| 8. Autonomous operations and feedback | Partial | Scheduled Shorts and long-form workflows are configured. Need reliable real runs, failure telemetry, performance metrics (retention/views/clicks), template-level evaluation and feedback-driven creative selection. |

## Known historical production blockers

- Long-form workflow run: https://github.com/carloshbhb/Vetor/actions/runs/46635308721 — script generation/provider timeouts, one short script, and a Remotion render blocked by landscape safe-zone QA; no upload.
- Shorts workflow run: https://github.com/carloshbhb/Vetor/actions/runs/46539996592 — provider timeouts and safe-zone QA rejections; no upload.
- Fixture smoke renders are not a substitute for a full editorial pilot or a successful YouTube upload.

## Current work item

- Branch: `fix/landscape-safe-zone-global-clip`
- Change: wrap the landscape camera-transformed foreground and captions in a fixed clipping rectangle inset 4px inside the platform safe zone; add a regression test.
- Vercel Preview deployments are explicitly disabled for this branch in `vercel.json`. Keep that setting.
- Pending: run the relevant test suites, review CI, open/review the PR, then merge only after checks pass. After merge, verify the Production deployment from `main`; never use Preview.

## Definition of done for the overall engine

Do not mark the engine complete until a current-branch end-to-end pilot has:
1. Current, sourced editorial research and an approved script within the spoken-duration budget.
2. A persisted Manifesto V3 storyboard whose beats are reflected in the Remotion composition.
3. A complete MP4 with natural motion, scene variation, readable graphics, real contextual media where appropriate, and properly mixed Edge TTS narration.
4. Passing technical, safe-zone, visual-sequence and audio QA with retained evidence.
5. A confirmed YouTube upload with correct title/description/thumbnail, affiliate URL and review URL, plus a correctly published CTA comment.
6. A production run record showing render duration, worker time, failures/retries and resulting YouTube URL.

Update this file whenever a phase changes status. In user-facing updates, always state both what is complete and what remains blocked or unverified.
