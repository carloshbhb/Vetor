# Lemo Theme + Investigative Queue Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** (A) Make Remotion compositions visually consume `lemoStyleId` as a family-level palette + treatment theme; (B) let the production queue drive the Investigative Stickman pilot (script scenes + narration sync) as a new template.

**Architecture:** Phase A adds a pure theme resolver (`resolveLemoTheme`) mapping the 99-style Lemo catalog to `{accent, background, treatment}` by family, applied to `StickmanReviewLandscape` and `InvestigativeStickmanPilot` via React context with `?? <current literal>` fallbacks so renders without a style are byte-identical. Phase B adds `visualStyle: 'investigative'` end-to-end (API → orchestrator markers → template resolver → router → `renderVideo` compositionId), plus a pure content engine that converts queue `EditorialScene[]` into pilot scenes with narration frames, opening/closing, audio and captions; the fixed Learjet content becomes the no-props default.

**Tech Stack:** Remotion 4 (React 18, TS strict, `calculateMetadata`), Node `.mjs` scripts with `node:assert/strict` tests, `tsx` for `.ts` tests, GitHub Actions CI (`npx tsc --noEmit` is the type gate — no local `node_modules`).

**Spec:** In-session approved design (2026-12-02): "Paleta + tratamento por família" + "Fila passa a dirigir o piloto" + "sync completo com narração"; two PRs in sequence (A then B).

## Global Constraints

- Never run `npm install`/`npm ci` locally; never run the project locally. Verification = `node`/`npx tsx` pure tests locally + CI (`quality` job = `tsc --noEmit`).
- Tests use `node:assert/strict`; register every new test in `.github/workflows/video-pipeline-validation.yml` using the sibling line style `node --import tsx <path>` (for `.ts`) or `node <path>` (for `.mjs`), inside the existing `working-directory: video` step context as the neighboring lines do.
- Commits: identity via `git -c user.name="carloshbhb" -c user.email="52144179+carloshbhb@users.noreply.github.com"` (never edit git config); PowerShell has no heredoc — use multiple `-m` flags.
- Zero-regression rule: with no `lemoStyleId` and no queue props, both compositions must render exactly as today (same literals, same 1800-frame Learjet pilot).
- PR flow: Phase A → PR `feat/lemo-style-theme` (from `main`); Phase B → PR `feat/investigative-queue-template` (branch from `main` **after** Phase A merges, since it touches the same pilot files).
- Catalog import from `src/` uses `.mjs` with existing `allowJs` precedent (`visual-sequence-planner.mjs`).

## Review Focus

1. **Neutral theme byte-identity** — a bug here recolors every existing render. Pinned by Task 1 test (`resolveLemoTheme(undefined/'')` → `NEUTRAL_LEMO_THEME`) and Task 3's `?? <current literal>` fallbacks at every call site.
2. **`scenes` field-name collision** — queue payload sends `scenes: EditorialScene[]`; the pilot's old prop was `scenes?: InvestigativeStickmanScene[]`. Renamed to `investigativeScenes` (Task 8); Task 8 test asserts shape discrimination (`text` field present → queue mode).
3. **Duration vs narration** — pilot fixed at 1800 frames would truncate narration. Pinned by Task 9 `calculateInvestigativePilotMetadata` tests (with `totalDuration` → `ceil(totalDuration*fps)`; without → `scenes.length*300`).
4. **Format guard** — pilot is 1080×1920; a `long` 16:9 job must not route into it. Pinned by Task 6 test (`resolveVisualTemplate` throws on `videoFormat === 'long'` for investigative).
5. **Manual pilot workflow identity** — `render-investigative-stickman-pilot.yml` must still render the 60s Learjet default. Pinned by Task 8 default-equality test + Task 10 keeping the default render step and adding a queue-mode render beside it.

---

## Phase A — Lemo theme (PR #1)

### Task 1: `resolveLemoTheme` pure resolver

**Files:**
- Create: `video/src/theme/lemo-theme.ts`
- Test: `video/src/theme/lemo-theme.test.ts`

**Interfaces:**
- Consumes: `normalizeLemoStyleId(value)`, `resolveLemoStyle(id)`, `LEMO_STYLE_CATALOG` from `../../scripts/lemo-style-catalog.mjs` (each style: `{id,name,category,family,accent;background,imageGenerationRequired}`).
- Produces (Task 2/3 rely on these exact names):
  ```ts
  export type LemoTreatment = 'none'|'frame'|'grain'|'halftone'|'glow'|'grid'|'stamp'|'blocks';
  export type LemoTheme = { styleId: string|null; styleName: string|null; family: string|null; accent: string|null; background: string|null; treatment: LemoTreatment };
  export const NEUTRAL_LEMO_THEME: LemoTheme; // all null / 'none'
  export function lemoTreatmentForFamily(family: string): LemoTreatment;
  export function resolveLemoTheme(lemoStyleId?: string|null): LemoTheme;
  ```
- Family → treatment map (pinned): `documentary→frame, painterly→grain, sketch→frame, craft→grain, print→halftone, graphic→blocks, cartoon→blocks, game→blocks, diagram→grid, dataviz→grid, analog→grain, interface→glow, neon→glow, miniature→frame, evidence→stamp`; unknown family → `'none'`.

- [ ] **Step 1: Write the failing test** `video/src/theme/lemo-theme.test.ts` (tsx, `node:assert/strict`) asserting:
  - `resolveLemoTheme(undefined)`, `resolveLemoTheme('')`, `resolveLemoTheme('no-such-style')` each deep-equal `NEUTRAL_LEMO_THEME`;
  - `resolveLemoTheme('ukiyoe')` → `{styleId:'ukiyoe', family:'craft', accent:'#D96C4B', background:'#201B20', treatment:'grain'}`;
  - `resolveLemoTheme('neon-tubes')` → `family:'neon', accent:'#A78BFA', background:'#080B1A', treatment:'glow'`;
  - `resolveLemoTheme('dataviz')` → `family:'dataviz', treatment:'grid', accent:'#63A6FF'`;
  - alias: `resolveLemoTheme('ukiyo-e')` deep-equals `resolveLemoTheme('ukiyoe')`;
  - `lemoTreatmentForFamily('evidence') === 'stamp'`; `lemoTreatmentForFamily('made-up') === 'none'`.
- [ ] **Step 2: Run and confirm RED** — `npx tsx src/theme/lemo-theme.test.ts` → `ERR_MODULE_NOT_FOUND` for `./lemo-theme`.
- [ ] **Step 3: Implement** `video/src/theme/lemo-theme.ts`: import the catalog helpers; `resolveLemoTheme` returns `NEUTRAL_LEMO_THEME` when `normalizeLemoStyleId` yields `null`, otherwise `{styleId, styleName: style.name, family: style.family, accent: style.accent, background: style.background, treatment: lemoTreatmentForFamily(style.family)}` from `resolveLemoStyle`.
- [ ] **Step 4: GREEN** — `npx tsx src/theme/lemo-theme.test.ts` → all assertions pass; also run `npx tsx src/compositions/investigative-stickman-scenes.test.ts` (still passes).
- [ ] **Step 5: Register test** in `.github/workflows/video-pipeline-validation.yml` next to the existing `node --import tsx src/compositions/investigative-stickman-scenes.test.ts` line: add `node --import tsx src/theme/lemo-theme.test.ts` (same indentation).
- [ ] **Step 6: Commit** — `feat(video): add lemo style theme resolver` (+ test + workflow line).

### Task 2: Theme context + treatment overlay

**Files:**
- Create: `video/src/theme/lemo-theme-context.ts`
- Create: `video/src/theme/LemoTreatmentOverlay.tsx`

**Interfaces:**
- Consumes: `NEUTRAL_LEMO_THEME`, `LemoTheme`, `LemoTreatment` from Task 1.
- Produces:
  ```ts
  // lemo-theme-context.ts
  export const LemoThemeContext: React.Context<LemoTheme>;
  export function useLemoTheme(): LemoTheme; // defaults to NEUTRAL_LEMO_THEME
  // LemoTreatmentOverlay.tsx
  export const LemoTreatmentOverlay: React.FC<{ treatment: LemoTreatment; accent: string | null }>; // AbsoluteFill, pointerEvents none, z-index above content; renders null when treatment === 'none'
  ```
- Overlay treatment rendering (pinned, each a single low-opacity layer): `frame` = inset border `4px solid accent@35%`; `grain` = repeating radial-gradient dots at ~4% opacity; `halftone` = `radial-gradient` dot pattern 14px grid at ~6%; `glow` = inset box-shadow vignette tinted accent; `grid` = 2 accent hairlines pattern at ~6% (reuse the grid idiom already in `SceneBackdrop`); `stamp` = rotated outlined rectangle top-right with `LEMO`-style dossier label text at ~70% opacity; `blocks` = two solid accent rectangles (top-left/bottom-right) at ~10%.

- [ ] **Step 1: Create both files** per the signatures above (no unit test — render-only; covered by `tsc` and Task 10's render).
- [ ] **Step 2: Typecheck gate** — CI `quality` job runs `tsc --noEmit`; locally run the Task 1 test again to confirm imports still resolve.
- [ ] **Step 3: Commit** — `feat(video): add lemo treatment overlay and theme context`.

### Task 3: Apply theme to `StickmanReviewLandscape`

**Files:**
- Modify: `video/src/compositions/StickmanReviewLandscape.tsx` (root component, lines ~438-468; color literals in `C` and at the call sites below)

**Interfaces:**
- Consumes: `resolveLemoTheme` (Task 1), `LemoThemeContext`/`useLemoTheme` (Task 2), `LemoTreatmentOverlay` (Task 2), `props.lemoStyleId?: string` (already on `EditorialReviewProps`).

**Pinned call sites — each changes from literal to `themeValue ?? <same literal>`; with neutral theme output is identical:**
- Root `<AbsoluteFill>`: `background: theme.background ?? C.bg`; wrap children in `<LemoThemeContext.Provider value={theme}>`.
- `Eyebrow` blue tone (line ~121): `useLemoTheme().accent ?? C.cyan`.
- `Tag` blue tone (line ~133): same replacement (hex-alpha suffixes `color + '55'/'16'` keep working because accent stays a concrete hex).
- `SceneMeta` progress gradient (line ~150): `linear-gradient(90deg,#1C4FE0,${accent})` with `accent = useLemoTheme().accent ?? '#8AD8FF'`.
- Closing score color (line ~414) and `Caption` border (line ~432): accent with the same `??` fallback (`C.cyan` / `rgba(138,216,255,.25)`).
- `SceneBackdrop` gradient base (line ~35): `theme.background ?? '#070B12'` as first/last stop.
- `<LemoTreatmentOverlay treatment={theme.treatment} accent={theme.accent ?? C.cyan}/>` as the **last child** of root AbsoluteFill.

- [ ] **Step 1: Apply the pinned edits** (theme resolved once in the root component: `const theme = resolveLemoTheme(props.lemoStyleId)`).
- [ ] **Step 2: Verify zero-regression locally** — `npx tsx src/theme/lemo-theme.test.ts` (green) + inspect diff: every changed expression must be `?? <previous literal>` (no literal removed).
- [ ] **Step 3: Commit** — `feat(video): apply lemo family theme to stickman review composition`.

### Task 4: Review follow-ups (M1, M3, nits)

**Files:**
- Modify: `video/scripts/lemo-style-catalog.test.mjs` (M3 test), `video/scripts/lemo-style-catalog.mjs` (JSDoc on `resolveLemoStyleIdFromAssets`)
- Modify: `.github/workflows/render-investigative-stickman-pilot.yml` (M1 path filters)
- Modify: `video/src/compositions/InvestigativeStickmanPilot.tsx` (`||` → `??` for kicker/brandLabel), `video/src/compositions/investigative-stickman-scenes.ts` (`return [...INVESTIGATIVE_STICKMAN_SCENES]`), `.github/workflows/video-pipeline-validation.yml` (`npx tsx` → `node --import tsx` on the pilot-scenes test line)

**Interfaces:**
- Consumes: `resolveLemoStyleIdFromAssets(mediaAssets, scriptStyleFallback)` (merged in #61).

- [ ] **Step 1: M3 test (RED→GREEN same behavior)** — add to `lemo-style-catalog.test.mjs`:
  ```js
  // Precedence contract: lemo_style asset > script fallback > visual_style asset.
  assert.equal(resolveLemoStyleIdFromAssets([{ type: 'visual_style', style: 'neon-tubes' }], 'ukiyoe'), 'ukiyoe');
  assert.equal(resolveLemoStyleIdFromAssets([{ type: 'lemo_style', style: 'dataviz' }, { type: 'visual_style', style: 'neon-tubes' }], 'ukiyoe'), 'dataviz');
  ```
  Run: `node video/scripts/lemo-style-catalog.test.mjs` → passes (documents current behavior); add a JSDoc note in `lemo-style-catalog.mjs` stating this precedence intentionally changed from the old first-match `.find()` (script fallback now outranks a valid `visual_style`).
- [ ] **Step 2: M1 path filters** — add `video/src/compositions/investigative-stickman-scenes.ts`, `video/src/compositions/InvestigativeStickmanPilot.tsx`, and `video/src/theme/**` to **both** `push.paths` and `pull_request.paths` of `render-investigative-stickman-pilot.yml` (keep existing entries).
- [ ] **Step 3: Nits** — the three pinned edits above; re-run `npx tsx src/compositions/investigative-stickman-scenes.test.ts`.
- [ ] **Step 4: Commit** — `chore(video): address review findings on pilot and style resolver`.

### Task 5: Phase A — push + PR

- [ ] **Step 1:** `git push -u origin feat/lemo-style-theme`; open PR with `gh pr create --title "feat(video): lemo family theme for Remotion compositions" --body-file <describe: resolver, overlay, stickman application, review follow-ups, zero-regression guarantee>`.
- [ ] **Step 2:** `gh pr checks --watch` until all green (fix `quality`/`tsc` if red). Do not merge.

---

## Phase B — Queue drives the pilot (PR #2, after Phase A merges)

### Task 6: Template + router resolution (worker side)

**Files:**
- Modify: `video/scripts/stickman-template.mjs` (`resolveVisualTemplate`)
- Modify: `video/scripts/render-engine-router.mjs` (line 11 branch)
- Test: `video/scripts/stickman-template.test.mjs`, `video/scripts/render-engine-router.test.mjs`

**Interfaces:**
- Produces: `resolveVisualTemplate` returns `'investigative-stickman'` when media assets contain `{type:'visual_style', style:'investigative'}` (or `video_template`/`character_style` with that value, mirroring `isStickmanReviewTemplate`'s shape) **and** `videoFormat !== 'long'`; throws `Error('O template Investigativo exige formato vertical curto (9:16).')` when `videoFormat === 'long'`. Stickman branch unchanged and evaluated first.
- Router line 11 condition becomes `templateId==="stickman-review"||visualStyle==="stickman"||templateId==="investigative-stickman"||visualStyle==="investigative"` (same Remotion-exclusive return/throw inside).

- [ ] **Step 1: RED tests** — add to `stickman-template.test.mjs`: `resolveVisualTemplate([{type:'visual_style',style:'investigative'}],'short') === 'investigative-stickman'`; `assert.throws(() => resolveVisualTemplate([{type:'visual_style',style:'investigative'}],'long'), /vertical curto/)`; stickman cases unchanged. Add to `render-engine-router.test.mjs`: `resolveRenderEngine({mediaAssets:[{type:'visual_style',style:'investigative'}],videoData:{scenes:[]}})` → `engine:'remotion'`; manual `lemo-opuscar` + investigative → throws `/exclusivo do Remotion/`.
- [ ] **Step 2: Run RED** — `node video/scripts/stickman-template.test.mjs` and `node video/scripts/render-engine-router.test.mjs` → new assertions fail.
- [ ] **Step 3: Implement** the two pinned edits; re-run both tests → GREEN; also `node video/scripts/lemo-style-catalog.test.mjs` (unchanged).
- [ ] **Step 4: Commit** — `feat(video): route investigative visual style to remotion pilot template`.

### Task 7: Queue surface (API + orchestrator + admin)

**Files:**
- Modify: `src/app/api/video/queue/route.ts` (lines 18, 28-30)
- Modify: `src/lib/video-orchestrator.ts` (line 12 type; lines 77-89 markers)
- Modify: `src/app/admin/videos/page.tsx` (line 76 state type; visualStyle selector ~line 279; lemo input line 299)

**Interfaces:**
- `route.ts`: `const visualStyle = ['stickman','investigative'].includes(body.visualStyle) ? body.visualStyle : 'standard';` and the Remotion-only 400 check applies to both `stickman` and `investigative`.
- `video-orchestrator.ts`: `visualStyle?: 'standard' | 'stickman' | 'investigative';`; marker block: `investigative` pushes `[{ type: 'publication_format', format: 'short' }, { type: 'visual_style', style: 'investigative' }]` (stickman keeps `long`); `renderEngine` guard unchanged.
- `page.tsx`: state union gains `'investigative'`; selector gains option value `investigative` label `Investigativo (vertical9:16)`; **remove `disabled={visualStyle === 'stickman'}` from the lemoStyleId input** (line 299) so styles can be set for stickman and investigative jobs; keep the renderEngine select's stickman/investigative disable logic consistent (engines limited to `auto|remotion` for both — mirror the existing `disabled` expression).

- [ ] **Step 1: Apply the three file edits** exactly as pinned.
- [ ] **Step 2: Verify** — repo-root typecheck runs in CI `quality`/`validate-v3` (no local `tsc`); grep the three files for the new literal `investigative` to confirm wiring.
- [ ] **Step 3: Commit** — `feat(video): accept investigative visual style in queue api and admin`.

### Task 8: Composition id routing

**Files:**
- Create: `video/src/utils/resolve-composition-id.ts` (pure) + `video/src/utils/resolve-composition-id.test.ts`
- Modify: `video/src/utils/renderVideo.ts` (line 134-138 ternary → call the pure function)

**Interfaces:**
- Produces: `export function resolveCompositionId(data: { type?: string; templateId?: string }): 'ComparisonVideo'|'StickmanReviewLandscape'|'InvestigativeStickmanPilot'|'LongReviewVideo'|'ReviewVideo'` with pinned order: `type==='comparison'` → ComparisonVideo; `templateId==='stickman-review'` → StickmanReviewLandscape; **`templateId==='investigative-stickman'` → InvestigativeStickmanPilot**; `type==='long'` → LongReviewVideo; else ReviewVideo.

- [ ] **Step 1: RED test** — assert all five branches incl. `resolveCompositionId({type:'review',templateId:'investigative-stickman'}) === 'InvestigativeStickmanPilot'` and stickman precedence over `type:'long'`.
- [ ] **Step 2: Implement** + swap `renderVideo.ts` to use it; run test → GREEN; register `node --import tsx src/utils/resolve-composition-id.test.ts` in `video-pipeline-validation.yml`.
- [ ] **Step 3: Commit** — `feat(video): select investigative pilot composition from render payload`.

### Task 9: Pilot content engine (pure, RED first)

**Files:**
- Create: `video/src/compositions/investigative-pilot-content.ts` + `investigative-pilot-content.test.ts`
- Modify: `video/src/compositions/investigative-stickman-scenes.ts` (extend `InvestigativeStickmanScene` with `startFrame?: number; endFrame?: number`)

**Interfaces:**
- Consumes: `EditorialScene` type (`{id, text, visualCue?, startFrame, endFrame, ...}`) from `./EditorialReview`; `InvestigativeStickmanScene` + `INVESTIGATIVE_STICKMAN_SCENES` from `./investigative-stickman-scenes`.
- Produces:
  ```ts
  export type PilotPropsInput = { investigativeScenes?: InvestigativeStickmanScene[]; scenes?: unknown; title?: string; hook?: string; category?: string; callToAction?: string; hookDuration?: number; totalDuration?: number; fps?: number };
  export type PilotMode = 'fixed' | 'queue';
  export function resolvePilotMode(props: PilotPropsInput): PilotMode;
  export function buildPilotScenes(props: PilotPropsInput): InvestigativeStickmanScene[]; // with startFrame/endFrame set in queue mode
  export function calculateInvestigativePilotMetadata(props: PilotPropsInput): { durationInFrames: number };
  ```
- **Pinned conversion rules** (`editorialSceneToInvestigative`, internal but exercised via `buildPilotScenes`): `id: 'scene-'+(index+1)`; `title: String(scene.visualCue || scene.text).toUpperCase()`; `subtitle: scene.text`; `chapter: String(index+1).padStart(2,'0') + ' / ' + String(category||'ANÁLISE').toUpperCase()`; cycles — `costume: ['detective','shirt','reporter'][index%3]`, `mood: ['focused','curious','worried','confident'][index%4]`, `action: ['point','inspect','think','present'][index%4]`, `background: ['office','lab','night','storm','studio','hangar'][index%6]`, `visual: ['board','recorder','crash','weather','plane','solved'][index%6]`; frames copied from `scene.startFrame/endFrame`.
- **Pinned queue-mode structure**: `opening` scene `{id:'opening', title: (hook||title||'').toUpperCase(), chapter:'01 / '+(category||'ESPECIAL').toUpperCase(), subtitle: title||'', ...cycle index 0..., startFrame:0, endFrame: round(hookDuration*fps)}` (only when `hookDuration>0`); script scenes in the middle; `closing` scene `{id:'closing', title: (callToAction||'').toUpperCase(), chapter: pad(total)+' / VEREDITO', subtitle:'', visual:'solved', action:'present', startFrame: lastEnd, endFrame: ceil(totalDuration*fps)}` (only when `totalDuration*fps > lastEnd`).
- **Pinned mode discrimination**: `investigativeScenes?.length` → `'fixed'`; else `Array.isArray(scenes) && scenes.length && typeof scenes[0]?.text === 'string'` → `'queue'`; else `'fixed'`.
- **Pinned metadata**: `totalDuration > 0` → `ceil(totalDuration * (fps||30))`; else `buildPilotScenes(props).length * 300` (fixed Learjet = 6×300 = 1800).

- [ ] **Step 1: RED test** asserting: mode discrimination (all three branches, incl. queue payload shaped `scenes` with `text`); conversion pins above (one editorial scene → exact object incl. uppercase title, chapter format, frame passthrough, first-cycle costume `detective`); opening/closing derivation with `hookDuration:3, fps:30, totalDuration:45` → opening `{0,90}`, closing starts at last scene end and ends at 1350; `calculateInvestigativePilotMetadata({totalDuration:45,fps:30})===1350`; `calculateInvestigativePilotMetadata({})===1800`; fixed mode returns `INVESTIGATIVE_STICKMAN_SCENES` contents unchanged (deep-equal first/last scene).
- [ ] **Step 2: Run RED** → module not found.
- [ ] **Step 3: Implement** `investigative-pilot-content.ts` per pins; GREEN; register `node --import tsx src/compositions/investigative-pilot-content.test.ts`.
- [ ] **Step 4: Commit** — `feat(video): derive investigative pilot scenes from queue script`.

### Task 10: Pilot composition consumes queue props + narration

**Files:**
- Modify: `video/src/compositions/InvestigativeStickmanPilot.tsx`
- Modify: `video/src/Root.tsx` (pilot `<Composition>`: add `calculateMetadata={calculateInvestigativePilotMetadata}`; keep 1080×1920/30fps, no `defaultProps`)

**Interfaces:**
- Consumes: Task 9 functions; Task 1/2 theme (pilot already receives `lemoStyleId` after Phase A); `resolveMediaSource` from `../utils/media-source`; `EditorialSubtitle` entries `{start,end,text}`.
- Produces: pilot props type = current (`investigativeScenes?`/`kicker?`/`brandLabel?`/`lemoStyleId?`) **plus** queue fields `title?, hook?, category?, callToAction?, hookDuration?, totalDuration?, fps?, scenes?: EditorialScene[], audioUrl?, subtitleEntries?` (all optional — absence preserves fixed mode).

**Pinned behavior:**
- Rename existing prop `scenes` → `investigativeScenes` in `InvestigativeStickmanPilotProps` (nothing else passes it today).
- `const content = buildPilotScenes(props)`; Sequences: `from = scene.startFrame ?? index*300`, `durationInFrames = (scene.endFrame - scene.startFrame) ?? 300`.
- Audio: render `<Audio src={resolveMediaSource(props.audioUrl)} volume={0.97}/>` **only when `props.audioUrl` is a non-empty string**.
- Captions: when `props.subtitleEntries?.length`, render a pilot-styled caption bar (bottom center, mirror `StickmanReviewLandscape`'s `Caption` timing logic: visible for `start ≤ frame/fps < end`) — reuse theme accent from Phase A.
- Theme: `resolveLemoTheme(props.lemoStyleId)` + provider + `LemoTreatmentOverlay` (as Task 3 did for stickman).
- Kicker/brand use `?? INVESTIGATIVE_KICKER` / `?? INVESTIGATIVE_BRAND_LABEL` (Task 4 nit already applied).

- [ ] **Step 1: Apply the edits** per pins.
- [ ] **Step 2: Verify** — re-run Task 9 + Task 4 tests; inspect diff of the fixed-mode path: Sequence timing for frames-less scenes must remain `index*300`/`300`.
- [ ] **Step 3: Commit** — `feat(video): render queue narration and scenes in investigative pilot`.

### Task 11: Queue-mode render validation in CI

**Files:**
- Create: `video/src/compositions/__fixtures__/investigative-queue-props.json` (props payload: `templateId:'investigative-stickman'`, `title`, `hook`, `category`, `callToAction`, `hookDuration:3`, `totalDuration:15`, `fps:30`, 3 editorial scenes with `startFrame`/`endFrame` inside 15s, `subtitleEntries` covering them, `audioUrl:''`, `productImages:[]`)
- Modify: `.github/workflows/render-investigative-stickman-pilot.yml` (paths: add `video/src/Root.tsx`, `video/src/utils/renderVideo.ts`, `video/src/utils/resolve-composition-id.ts`, `video/src/compositions/investigative-pilot-content.ts`, the fixture; steps: add queue-mode render)

**Interfaces:**
- Consumes: existing workflow's render step (composition id, `--output`, ffprobe assertions).

- [ ] **Step 1: Create fixture** JSON per pins.
- [ ] **Step 2: Add a second render step** after the existing one: `npx remotion render InvestigativeStickmanPilot <artifact>.mp4 --props=src/compositions/__fixtures__/investigative-queue-props.json` + ffprobe assertion expecting ~15s (±1s), H.264, 1080×1920 — mirroring the existing ffprobe step's style.
- [ ] **Step 3: Commit** — `ci(video): render investigative pilot in queue mode`.

### Task 12: Phase B — push + PR

- [ ] **Step 1:** branch `feat/investigative-queue-template` from updated `main` (Phase A merged); push; `gh pr create` describing queue surface → router → content engine → narration sync → CI validation.
- [ ] **Step 2:** `gh pr checks --watch` until green. Do not merge without explicit approval.
