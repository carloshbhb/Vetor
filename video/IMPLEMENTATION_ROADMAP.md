# Video engine implementation roadmap

> Durable source of truth for future work sessions. Read this file before continuing video-engine implementation.
> Last verified: 2026-12-01 (America/Sao_Paulo).
> Main verified commit: `4980a1bcc848bee6a97ff9f52733f35e20ad56ac`.
> **Always update this roadmap when a phase changes, and always report both completed work and remaining blockers to the user.**

## Non-negotiable project constraints

- Production deploys only from `main`. Never create or promote a Vercel Preview deployment.
- The only Supabase project is `jcfbkwnkruncefrnnwqv`; do not switch databases or migrate data.
- Remotion is the primary production renderer.
- Edge TTS only, using `pt-BR-FranciscaNeural`.
- Do not use OpenArt.
- GitHub Actions can orchestrate and parallelize renders, but a green fixture smoke test is not proof of editorial quality or a successful YouTube upload.
- Manual video runs must not consume automatic quotas; preserve the 15 Shorts/day and 10 long/day campaign limits.

## Phase status

| Phase | Status | Evidence / remaining work |
|---|---|---|
| 1. Render orchestration and queue safety | **Implemented** | PR #48 merged as `3572117957fbcbff98c3f63f9629291f35be1eec`. Atomic claims, publish-slot allocation, batch workers, duplicate guards, manual quota bypass and campaign scheduling are in the production branch. Still need to observe successful real scheduled runs after merge. |
| 2. Editorial intelligence and script generation | **Partial** | Research, trend parser, product relevance, spoken-word budget and quality validators exist. PR #49 merged as `69f36a941f5ac146a0ebfadc3f9a5db39dfb4f30`, adding FreeLLMAPI as optional provider #4 after OpenRouter, Groq and NVIDIA. Mock HTTP contract and routing tests pass. **Not operational yet:** a reachable HTTPS gateway, configured independent providers/models, GitHub Actions secrets `FREELLMAPI_BASE_URL` + `FREELLMAPI_API_KEY`, Production environment variables and a successful manual live smoke test are still required. Then run an actual long-form script generation and validate word budget, sourced claims and editorial quality. |
| 3. Manifesto V3 storyboard and direction | **Partial** | `v3-storyboard.mjs` compiles and validates a deterministic beat manifest, saved as `video-*-storyboard-v3.json`. Remotion uses `visual-sequence-planner.mjs` and `creativeDirection`, but the V3 beat decisions are not yet demonstrably driving the Remotion scene timeline and treatment end-to-end. The V3 renderer CI smoke (including H.264 MP4) passes; this only proves the renderer contract, not that the editorial composition follows every V3 beat. |
| 4. Remotion Motion Graphics engine | **Partial / not approved for production quality** | Main contains Remotion compositions, Three/R3F product stages, procedural overlays, Shotcraft, PixelFX, template registry and visual planner. PR #47 (`feat/cinematic-character-motion-lab`) remains open and unmerged; its isolated Stickman V2 pilot successfully rendered 692 frames at 1080x1920, 30fps, H.264/yuv420p and produced a contact sheet, and its Redmi Pad mixed-creative pilot rendered 64.8 seconds with artifact QA and visual QA passing. These are isolated pilots on an experimental branch; human review and safe integration into the primary queue remain. Procedural stickman still lacks production weighted-skin deformation, full foot-ground IK/physical contacts, mocap retargeting and cloth/hair secondary motion. |
| 5. Distributed rendering and performance | **Partial** | GitHub Actions worker fan-out and Remotion render smoke are in place. Historical 266.1-second long render took 596.1 seconds. Need benchmark full current production videos, profile slow scenes/assets/audio, and optimize bundle reuse/concurrency without reducing quality. |
| 6. Audiovisual QA and safe zones | **Safe-zone regression fixed; overall QA partial** | PR #50 merged as `4980a1bcc848bee6a97ff9f52733f35e20ad56ac`. A fixed clipping rectangle is outside the moving landscape camera layer and encloses the scene plus captions. The dedicated regression test passed (subtest 12), and CI rendered a 12-second landscape MP4 with Remotion QA, artifact QA and visual QA passing with no landscape warnings. Still need a full-length real editorial render, frame/contact-sheet review and audio/narration synchronization checks. |
| 7. YouTube delivery and affiliate metadata | **Configured; end-to-end unverified** | OAuth Production checks, upload code, descriptions, chapters, affiliate/review links and CTA-comment retry logic exist. No current post-merge end-to-end queue item has yet been confirmed with MP4 + QA + YouTube video ID/URL + verified links + published CTA comment. Do not claim upload success until YouTube returns a video ID/URL. |
| 8. Autonomous operations and performance feedback | **Partial** | 15 Shorts/day (three sequential batches of five) and 10 long/day (two batches of five) are scheduled. Need confirmed real post-merge campaign runs, worker/failure/retry telemetry, analytics for retention/views/clicks, template-level performance measurement and feedback-driven creative selection. |

## Recent merged changes and deployment

- PR #48 — render farm / queue safety: `3572117957fbcbff98c3f63f9629291f35be1eec`.
- PR #49 — optional FreeLLMAPI fallback: `69f36a941f5ac146a0ebfadc3f9a5db39dfb4f30`.
- PR #50 — fixed landscape safe-zone clipping and regression test: `4980a1bcc848bee6a97ff9f52733f35e20ad56ac`.
- The PR #50 commit has PR #49's merge commit as its parent; current `main` includes both.
- Vercel deployment for `main` / `4980a1b`: `dpl_AZy7e5ecof8PBatf6V5YmfftmXz9`, **Production READY**, aliases include `www.vetor.blog`, `vetor.blog`, and `vetor-blog.vercel.app`. No Preview deployment was created.
- Post-merge workflow `Validate Manifesto V3 Renderer` run `46794950146` passed. Post-merge `Validate Video Pipeline` run `46794950155` was still in progress at the time of this update; recheck it before relying on the main-branch verification.
- Production READY means the web application deployed; it does **not** mean the video engine has passed its real-world editorial/YouTube acceptance test.

## Known historical production blockers

- Long-form workflow run: https://github.com/carloshbhb/Vetor/actions/runs/46635308721 — provider timeouts, one script under spoken-word budget, and a Remotion render blocked by landscape safe-zone QA; no upload.
- Shorts workflow run: https://github.com/carloshbhb/Vetor/actions/runs/46539996592 — provider timeouts and safe-zone QA rejections; no upload.
- These failures predate PR #48/#49/#50. They are historical evidence, not proof that the new pipeline still fails.
- The isolated pilots/fixture smoke tests above are not substitutes for a complete queue-driven video and successful YouTube upload.

## Next implementation order

1. Confirm post-merge main workflow `46794950155` and the next real scheduled run; investigate any remaining failures.
2. Wire Manifesto V3 beats into actual Remotion scene timing, treatment/overlay and camera/shot decisions, with a regression test proving beat-to-frame consumption.
3. Review PR #47's isolated character and mixed-creative artifacts; resolve its base conflicts and selectively integrate only the tested improvements. Do not merge the whole experimental branch blindly.
4. Provision the FreeLLMAPI gateway securely, configure the two secrets and Production variables, and run the explicit live smoke test. Never write credentials into the repository.
5. Produce one real long-form pilot from current news/research through Edge TTS, V3 storyboard, Remotion, full QA and MP4 artifact review.
6. Only after that pilot is approved, run one controlled YouTube upload and validate description, affiliate/review links and CTA comment.
7. Re-measure render speed and only then scale back to 15 Shorts + 10 long per day with telemetry and feedback loops.

## Definition of done for the overall engine

Do not mark the engine complete until a current-`main`, queue-driven end-to-end pilot has:
1. Current, sourced editorial research and an approved script within the spoken-duration budget.
2. A persisted Manifesto V3 storyboard whose beat choices are reflected in actual Remotion frames/compositions.
3. A complete MP4 with natural motion, meaningful scene variation, readable graphics, contextual media where appropriate, and properly mixed Edge TTS narration.
4. Passing technical, safe-zone, visual-sequence and audio QA, plus retained MP4/contact-sheet/report evidence.
5. A confirmed YouTube upload with correct title, description, thumbnail, affiliate URL and review URL, plus the CTA comment.
6. A production run record with render duration, worker time, failures/retries and resulting YouTube URL.
7. At least one successful post-merge scheduled batch and evidence that automatic quotas and manual bypass behave correctly.

Update this file whenever a phase changes status. In user-facing updates, always state both what is complete and what remains blocked or unverified.
