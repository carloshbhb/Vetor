# Vetor video engine — implementation roadmap and restart point

> **Persistent handoff for every new chat. Read this file first before continuing.**
> Last updated: 2026-12-03 (America/Sao_Paulo).
> Main revision checked immediately before this roadmap refresh: 687caac7081d4cd83efc75c2e4661e953233b43c. This documentation commit will advance main again; re-check GitHub HEAD and Production on the next resume.
> Always report what is complete, what remains unverified, and the next action, including when resuming in a new chat.
> Never equate a CI fixture, isolated creative pilot, GitHub artifact, or Vercel READY status with a production YouTube upload.

## How to resume in a new chat

1. Read this file first.
2. Verify main, the newest relevant GitHub Actions runs, and the newest Vercel Production deployment.
3. Continue with the first incomplete phase in the order below.
4. Update this roadmap after every phase change, meaningful merge, production deployment, or newly verified blocker.
5. Report in Portuguese under three short headings: Concluído, Falta / não comprovado, Próxima ação.

## Non-negotiable constraints

- Deploy Production from main only. Never create, enable, or promote a Vercel Preview deployment.
- Use only Supabase project jcfbkwnkruncefrnnwqv; do not migrate, swap, or recreate the database.
- Remotion is the primary renderer.
- Edge TTS only, voice pt-BR-FranciscaNeural.
- Do not use OpenArt.
- Manual generation must not consume scheduled quotas.
- Preserve the operating targets: 15 Shorts/day in three sequential batches of five; 15 long videos/day in three independent batches of five.
- No automatic YouTube upload during engineering/QA tests unless the user explicitly asks for a publishing run. A GitHub Actions artifact is not a YouTube publication.

## Current phase dashboard

| Phase | Status | Confirmed work | Remaining / not yet proven |
|---|---|---|---|
| 1. Queue orchestration, concurrency and quota safety | Implemented; real scheduled operation still unproven | PR #48 merged: atomic claims, duplicate guards, publish-slot reservations, worker fan-out, retry handling, manual quota bypass and 15-Shorts/10-long schedule. Regression tests for atomic claims and slot allocation pass. | Need a successful post-merge scheduled campaign batch, real worker telemetry, correct quota accounting, retry/dedupe behavior and no duplicate YouTube IDs. |
| 2. Editorial intelligence, research and LLM provider resilience | Partial; live FreeLLMAPI blocked on infrastructure/credentials | News/trend discovery, product relevance mapping, script word-budget validation, editorial validators and LLM fallbacks exist. PR #49 merged, adding optional FreeLLMAPI provider #4 after OpenRouter, Groq and NVIDIA. Mock HTTP/routing tests pass. A dedicated Docker Compose/Caddy deployment runbook already exists under ops/freellmapi. | Vercel project inspection confirmed FREELLMAPI_BASE_URL and FREELLMAPI_API_KEY are both absent. No persistent VPS/domain has been provisioned in this work. GitHub connector cannot list Actions secrets, so their presence is unknown. Need a Linux VPS, DNS hostname, HTTPS, provider keys stored inside FreeLLMAPI, then the unified inference key from its dashboard; add the gateway URL/key to Vercel Production and GitHub Actions. Only then run the one-request live smoke test and a sourced, duration-compliant long script. |
| 3. Manifesto V3 storyboard → Remotion composition | Implemented in main; fixture and isolated pilot QA green | PR #51 merged: V3 beat seconds are bound to local Remotion frame ranges for hook/scenes/CTA; shot treatment, highlighted text, camera motion, 3D motion graphics, PixelFX weather and post-FX reach portrait and landscape comps. Tests cover frame mapping, scene boundaries, legacy fallback and camera intent. | Need one real queue-generated item with its persisted V3 JSON and proof that its actual final rendered frames follow those beats. Existing fixture props and separate creative pilot are not queue proof. |
| 4. Remotion Motion Graphics and character animation | Stickman V2 selectively integrated as a separate composition; production use partial | PR #52 merged: dedicated 1080×1920, 30fps, 692-frame Stickman V2 composition; 54-joint Ossature hierarchy; MIT-attributed Figures engine; locomotion/foot-plant channels, two-bone IK, deterministic camera and frame-indexed audio. Stickman render + MP4 metadata/contact-sheet QA passed. Redmi Pad mixed creative pilot rendered 64.8s and passed render + visual QA with zero errors/warnings. | Not a full production skinned/physics rig: weighted skin deformation, complete ground-contact IK/physics, mocap retargeting, cloth/hair secondary motion remain. Human review on real content and integration into automatic queue are not complete. PR #47 remains open/experimental; do not merge it wholesale. |
| 5. Distributed rendering and performance | Partial | GitHub Actions worker matrix and Remotion render paths are in place; fixture and isolated pilots render. | Benchmark current full-length queue videos, profile assets/audio/scenes, record render wall time and worker time, and optimize without lowering quality. Historical reference: 266.1s video took 596.1s to render. |
| 6. Safe zones and audiovisual QA | Safe-zone regression fixed; smoke QA and isolated pilot QA pass | PR #50 fixed landscape safe-zone clipping by placing the stationary clip outside moving camera content. PR #51 smoke tests pass Remotion QA, artifact QA, visual exposure/diversity QA in portrait and landscape. PR #52 stickman metadata/contact-sheet and Redmi pilot QA passed. | Need full-length, queue-generated, news-driven video with retained MP4, contact sheet, audio-sync and visual QA, followed by human review. |
| 7. YouTube delivery, affiliate URLs and CTA | Code/configuration present; production upload not proven | YouTube OAuth Production checks, upload path, metadata/chapters, affiliate/review links and CTA-comment retry logic exist. | Need one controlled queue item to return a real YouTube video ID/URL, verify thumbnail/title/description, purchase and review URLs, and confirm CTA comment publication. |
| 8. Autonomous operations and performance feedback | Schedules configured; operating loop partial | Campaign schedules for 15 Shorts and 15 long per day are configured; workflows support batched workers and manual bypass. | Need successful real post-merge scheduled batches, failure/retry metrics, no duplicate publication, analytics for views/retention/clicks, and template-level feedback-based creative selection. |

## Production target update — 2026-12-03

- Daily output target: 15 Shorts + 15 long-form videos (30 unique queue items), with independent quotas and duplicate guards.
- Long-form runs three independent batches of five at 08:00, 13:00 and 18:00 America/Sao_Paulo; Shorts retain three sequential batches of five from the 08:00 campaign.
- Publication slots are format-specific and non-overlapping: long-form on half-hour marks and Shorts on the hour, distributed across the day. The 13:00 and evening audience peaks are represented.
- Each queue item receives its own script and separately generated narration. Edge TTS remains the approved Brazilian Portuguese neural voice (pt-BR-FranciscaNeural); voice consistency does not imply audio reuse.
- Topic discovery continues through fresh Google Trends Brazil topics and related news. Product recommendations remain gated by direct topic/category relevance; unrelated products must be skipped.
- Treat this change as code/configuration until CI passes, main-branch Production is READY, and a real campaign returns confirmed YouTube IDs. A queued row or successful render alone is not proof of publication.

## Merged work and evidence

### Queue and video engine

- PR #48 — render farm / queue safety: 3572117957fbcbff98c3f63f9629291f35be1eec.
- PR #49 — optional FreeLLMAPI fallback: 69f36a941f5ac146a0ebfadc3f9a5db39dfb4f30.
- PR #50 — landscape safe-zone clipping fix: 4980a1bcc848bee6a97ff9f52733f35e20ad56ac.
- PR #51 — Manifesto V3 → Remotion actual composition binding: 736025048ee29feb0537dbdc9f589c83a0a92e84.
- PR #52 — selective Stickman Motion Engine V2 integration: c01f03afb976710c42d673f5024a4d39a7624dff.
- PR #55 — dual ONNX install guard for nested and top-level runtimes: 34143a83681aaa14d0a0e94d66076e8a1b300599.
- PR #57 — pinned npm 11 install-script policy: e325ebe7d032a75b0afd225b97874a0d87f9fcbd.
- Roadmap handoff update: a23104cd1625cc3f141a28f01324516cb61bb079. This is documentation only; its Production deployment was still BUILDING at last verification.

### Render and QA artifacts

- PR #51 isolated Redmi Pad 2 Pro creative pilot: https://github.com/carloshbhb/Vetor/actions/runs/46797007673/artifacts/15564444341
  - 64.8s; 1080×1920; 30fps; H.264/yuv420p; AAC.
  - Render-artifact QA and visual-artifact QA passed with zero errors and zero warnings.
  - GitHub Actions artifact only, not a YouTube upload.
- PR #52 Stickman V2 artifact: https://github.com/carloshbhb/Vetor/actions/runs/46798539287/artifacts/15564673273
  - 692 frames; 1080×1920; 30fps; H.264/yuv420p; 23.066667s; 25-frame contact sheet included.
- PR #52 Redmi Pad creative pilot: https://github.com/carloshbhb/Vetor/actions/runs/46798539274/artifacts/15566061814
  - 64.8s; 1080×1920; 30fps; H.264/yuv420p; AAC; render and visual QA passed.
- PR #51 smoke run 46797007561: vertical PixelFX and 12s landscape 3D Remotion samples, Remotion QA, artifact QA and visual diversity/exposure QA passed (28 steps).
- PR #51 editorial/production build run 46797007584 passed; Manifesto V3 validation run 46797007636 passed.
- PR #57 pre-merge checks all passed: Technical Audit Checks 46800746156, Editorial Quality Checks 46800746154, Remotion GitHub Actions Contract Checks 46800746181. This included clean npm ci, lockfile-backed install-script policy test, app/Remotion type checks, lint, production build, Actionlint and queue/publish-slot regression tests.
- Post-merge Technical Audit for e325ebe: run 46801175652 completed success (21 successful steps, including production build).

### Vercel / npm install recovery

- Failed cold install on commit 78bd93d: nested onnxruntime-node@1.21.0 attempted an optional CUDA archive download and received 404.
- Lockfile contains nested onnxruntime-node@1.21.0 and root onnxruntime-node@1.30.0; install hooks use different skip flags.
- PR #55 configures both .npmrc keys and Vercel install command:
  - onnxruntime-node-install=skip
  - onnxruntime-node-install-cuda=skip
  - npm install --onnxruntime-node-install=skip --onnxruntime-node-install-cuda=skip


- FreeLLMAPI environment check performed 2026-12-02 with decrypted values disabled: project Vercel has neither FREELLMAPI_BASE_URL nor FREELLMAPI_API_KEY. GitHub's available connector does not support listing Actions secrets, so their existence remains unknown.
- The upstream FreeLLMAPI documentation says the unified inference key is copied from the dashboard Keys page header (or desktop tray popover), after the operator adds provider keys. It is not a provider API key. The current official upstream README calls FreeLLMAPI local-first/single-user; use the repo's persistent-VPS deployment with HTTPS and restricted admin interface for this service, not a Vercel Function.

- PR #57 adds explicit package.json allowScripts decisions for all 16 script-bearing lockfile entries, all pinned to false, and validator scripts/validate-npm-install-script-policy.mjs. The validator fails if a new lockfile install script lacks a decision, if one is accidentally enabled, or if an allow entry becomes stale.
- Root ONNX GPU downloads remain skipped on the CPU Vercel builder. Do not change the database or runtime behavior to solve npm install.
- Latest verified code deployment: ID dpl_7u6Yd3YYFasEA6xTfgqaeCcN7Ym5; Production READY; branch main; commit e325ebe7d032a75b0afd225b97874a0d87f9fcbd. The documentation-only follow-up commit a23104cd1625cc3f141a28f01324516cb61bb079 has a new Production deployment dpl_6XxsXWmEWNHgaA3QoN7pthw9dttH which was BUILDING at the last check; verify it before marking the latest deployment state current.
- Confirmed Production aliases: www.vetor.blog, vetor.blog (redirects to www), vetor-blog.vercel.app, plus main/project aliases.
- The latest fully READY Production deployment verified before the documentation-only updates is dpl_6XxsXWmEWNHgaA3QoN7pthw9dttH for commit a23104cd1625cc3f141a28f01324516cb61bb079; it carries www.vetor.blog, vetor.blog and vetor-blog.vercel.app aliases.
- The documentation commit 965c88b552dcf5ea1c6ec1e6756752daaed70b80 was still BUILDING at the last check; the subsequent docs commit 687caac7081d4cd83efc75c2e4661e953233b43c was QUEUED. Neither should be called READY without a fresh state check.
- Vercel environment inventory was read with decryption disabled: FREELLMAPI_BASE_URL and FREELLMAPI_API_KEY are absent. GitHub connector does not support listing Actions secrets, so their existence is unknown. No persistent VPS/domain was provisioned by this work.
- Build evidence: npm install passed; the install-scripts warning list disappeared after PR #57; Next.js compiled successfully; all 143 static pages were generated; serverless functions and static assets were collected; deployment completed.
- Remaining non-blocking warnings include npm custom ONNX config keys (npm 11 does not recognize package-specific flags) and Next ESLint / img usage. These did not block the verified Production build.
- No Preview deployment was created for PR #55 or PR #57; Preview remains disabled for implementation branches.
- PR #52 also disables Preview for feat/stickman-v2-selective-integration.
- Production READY confirms web deployment only; it does not prove successful queue-driven video publication.

## Historical blockers (pre-PR #48/#51)

- Long-form run: https://github.com/carloshbhb/Vetor/actions/runs/46635308721 — provider timeouts, script under speech budget, landscape safe-zone rejection; no upload.
- Shorts run: https://github.com/carloshbhb/Vetor/actions/runs/46539996592 — provider timeouts and safe-zone rejections; no upload.
- These are historical and do not prove the merged orchestration or safe-zone fix still fails.

## Next actions — keep this order

1. Provision the FreeLLMAPI gateway on a persistent Linux VPS (Docker Engine + Compose v2), point a dedicated DNS A/AAAA hostname to it, open only SSH/80/443 and deploy the existing ops/freellmapi stack. Keep the admin dashboard loopback-only and reach it through an SSH tunnel. Add provider keys in its Keys page, enable tested chat models and an ordered fallback chain, then copy the unified inference key shown by the dashboard. Upstream instructions: https://github.com/tashfeenahmed/freellmapi/blob/main/README.md and https://github.com/tashfeenahmed/freellmapi/blob/main/cli/README.md. Do not host this SQLite gateway inside Vercel Functions.
2. Run a live FreeLLMAPI provider smoke test only after both values are configured. Then test generation of one sourced long-form script within the speech-duration budget.
3. Produce one queue-linked but non-publishing news-driven pilot: research → script → Edge TTS → saved V3 storyboard → Remotion → full technical/visual/audio QA. Preserve the MP4, JSON, contact sheet and reports.
4. Review PR #47 experimental motion artifacts and selectively integrate any still-missing improvements only after base/conflict/license review; do not merge all 40 files blindly.
5. Only after approval and explicit publishing intent, run one controlled YouTube upload and verify video ID/URL, metadata, affiliate/review links and CTA comment.
6. Measure full render time, queue worker times/retries and validate scheduled batches before increasing production volume/automation.
7. Add analytics feedback (retention, views, affiliate clicks, conversion) to choose creative templates and tune topic selection.

## Overall definition of done

Do not mark the engine complete until one current-main, queue-driven news pilot has:
1. Current sourced editorial research and a verified script within speaking-duration budget.
2. Persisted Manifesto V3 JSON whose beat choices are visible in actual Remotion frames.
3. MP4 with natural motion, varied shots, readable overlays, contextual media, Edge TTS narration and correctly mixed audio.
4. Passing technical, safe-zone, visual-sequence and audio QA with retained MP4/contact sheet/report evidence.
5. A confirmed YouTube upload with title, description, thumbnail, affiliate URL, review URL and CTA comment.
6. Production run telemetry (render time, worker time, errors/retries, resulting YouTube URL).
7. At least one successful scheduled post-merge campaign batch and proof automatic quotas/manual bypass are correct.

Update this file whenever status changes. In every conversation, state what is complete, what remains unverified, and the next action.
