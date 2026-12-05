# Remotion Story Engine

**Code is the video.** A TypeScript engine that turns a script into a fully animated, narrated, ~10 minute story video. Every frame is drawn by React (Three.js for 3D, SVG for 2D) inside [Remotion](https://www.remotion.dev). Every sound effect and the music bed are synthesized in code. The whole edit is timed word by word to the voiceover.

<p align="center">
  <img src="media/demo.gif" alt="Clips from five episodes rendered by the engine" width="720">
</p>

I built this to run a faceless "What If?" YouTube series end to end from code: five episodes, 300+ scenes, two art styles, zero video editors. No stock footage, no sample packs, no timeline editing.

---

## Highlights

- **Voiceover-driven timing.** Whisper produces word timestamps for the narration. Scene cuts, camera moves, animations and sound effects lock to the exact frame a word is spoken: `w('fires')`. Re-record the voice and the entire video re-syncs automatically.
- **Works before the voice exists.** Without a recording, timing is estimated at a natural narration pace, so you can preview and iterate on the full episode in Remotion Studio from the script alone.
- **Procedural audio.** 64 sound effects (wind, rain, footsteps, thunder, heartbeat, crows...) plus a looping music bed are generated from a tiny DSP kit in plain JavaScript. They regenerate in about 2 seconds on `npm install`.
- **Two complete art pipelines.**
  - **3D** (React Three Fiber): low-poly sets, cinematic lighting and shadows, color grading, instanced crowds and forests (a whole zombie horde in 8 draw calls), particles, fog, god rays, water, lightning, transitions.
  - **2D** (SVG): a stick-figure character rig with walk cycles, sitting, waving, talking and held props; dense parallax city sets (rooftops, fire escapes, crowds, parked cars, weather); depth-of-field blur, film grain, handheld camera drift.
- **A recurring character.** Vee is built from code in both styles. His head and hair are locked while his body becomes each episode's subject (a box, a raindrop, a tree, a zombie).
- **Validation built in.** `npm run check` type-checks the project and verifies that every word cue exists in its line, every sound file exists, and that the recording covers the whole script. CI runs it on every episode.
- **Publishing helpers.** It exports the recording script with TTS voice tags, generates YouTube chapters from the real audio timing, joins multi-part TTS takes, and renders a reusable end screen and fallback thumbnails.

## Gallery

| | |
| --- | --- |
| ![Ep 1: warehouse robots](media/ep01-robots.jpg) | ![Ep 2: snowflake](media/ep02-snowflake.jpg) |
| **Ep 1:** What If You Were an Amazon Package? (3D) | **Ep 2:** What If You Were a Raindrop? (3D) |
| ![Ep 3: giant millipede](media/ep03-millipede.jpg) | ![Ep 4: zombie horde](media/ep04-horde.jpg) |
| **Ep 3:** What If You Were the First Tree? (3D, instanced forest) | **Ep 4:** What If You Were a Zombie? (3D, instanced horde) |
| ![Ep 5: city street](media/ep05-street.jpg) | ![Ep 5: floating](media/ep05-float.jpg) |
| **Ep 5:** What If You Could Control Gravity? (2D kit) | **Ep 5:** premise UI and parallax street |

---

## How it works

```mermaid
flowchart LR
  A[scenes.tsx<br/>VO line + shot + sfx per scene] --> B[npm run script<br/>recording script with TTS tags]
  B --> C[Text-to-speech<br/>Gemini TTS or local Chatterbox]
  C --> D[npm run transcribe<br/>Whisper word timestamps]
  D --> E[timing.ts<br/>align script to audio]
  A --> E
  E --> F[Remotion<br/>React frames + audio]
  G[make-audio.mjs<br/>synthesized SFX + music] --> F
  F --> H[MP4]
```

An episode is just an array of scenes. Each scene has one line of narration, a shot (a React function of the frame), and optional sound cues:

```tsx
{
  id: 'a6',
  section: 'Act 1',
  vo: "You pass. <short pause> A robotic arm fires a label onto you.",
  sfx: [{ at: 'fires', s: 'pfft', v: 0.6 }],
  shot: (f, d, w) => (
    <Shot mood="cool" cam={dolly(f, d, [3, 2.2, 4.4], [2.8, 2.1, 3.8], [0, 1.5, 0], 32)}>
      <Vee3D body="box" expr={f >= w('fires') ? 'shocked' : 'neutral'} />
    </Shot>
  ),
}
```

- `f` is the frame inside the scene and `d` is the scene's length, both taken from the real audio.
- `w('fires')` is the frame where "fires" is spoken. `w('scan@2')` is the second "scan". `w('air', 6)` is 6 frames after "air".
- Voice tags like `<short pause>` and `<gasp>` go to the TTS engine and are ignored by timing.
- Unmatched words (ad-libs, numbers Whisper writes as digits) are interpolated. Short common words are only allowed to match nearby, so one bad match can't shift a whole stretch of cues.

## Quick start

Requires Node.js 18+. Voice sync also needs Python 3, ffmpeg and Whisper.

```bash
git clone https://github.com/<you>/remotion-story-engine
cd remotion-story-engine
npm install          # also synthesizes every sound effect and the music bed
npm run studio       # open Remotion Studio and scrub through any episode
```

The repo ships with word timestamps for Ep 1 to 4, so their timing matches the published cuts. The voiceover recordings themselves are not included (they're large), so those episodes play with full animation, music and sound effects but no narration. Ep 5 uses estimated timing.

### Make your own voiceover

```bash
npm run script:ep05                       # writes docs/scripts/ep05.md, the lines to record
# record it (any TTS or your own voice) and save it as public/vo/ep05.wav
pip install -U openai-whisper
npm run transcribe:ep05                   # writes public/vo/ep05.words.json
npm run check:ep05                        # confirms every cue lines up
npm run render:ep05                       # out/ep05.mp4
```

You can also do it fully locally with Chatterbox voice cloning (experimental):

```bash
pip install chatterbox-tts librosa soundfile torch
python3 scripts/tts-chatterbox.py ep05 --ref my_voice_10s.wav
```

If a TTS take cuts off early, save the rest as `public/vo/epNN-part2.wav` and run `python3 scripts/join-vo.py epNN`.

## Commands

| Command | What it does |
| --- | --- |
| `npm run studio` | Remotion Studio: live preview of every composition |
| `npm run audio` | Regenerate all 64 SFX and the music bed |
| `npm run check:all` | Type-check plus cue and sound validation for every episode |
| `npm run check:epNN` | Same, for one episode |
| `npm run script:epNN` | Export the recording script (with voice tags) |
| `npm run transcribe:epNN` | Whisper word timestamps from `public/vo/epNN.wav` |
| `npm run chapters:epNN` | YouTube chapter list from the real timing |
| `npm run render:epNN` | Final 1080p MP4 in `out/` |
| `npm run render:draft` | Half-resolution draft of the newest episode |
| `npm run still -- --frame=1200` | One frame as a PNG |

Render part of an episode: `npx remotion render src/index.ts Ep04 out/part.mp4 --gl=angle --frames=0-900` (30 frames = 1 second). If a render comes out black, swap `--gl=angle` for `--gl=swangle`.

## Project layout

```
src/
  engine/       timing.ts (VO alignment, word cues), Episode.tsx (sequences, SFX, music, VO), types.ts
  three/        3D kit: Vee3D (character), env (sets + props), Shot (camera, lights, grade),
                fx (particles, water, fog, god rays, instancing), StoryShot, EndScreen
  kit2d/        2D kit: rig (character rig), street (sky, ground, parallax camera),
                props (shops, lamps, cars, pigeons...), detail (rooftops, crowds, facades)
  kit/          theme (size, FPS, brand), anim helpers
  ep01 to ep05/ scenes.tsx (the episode) + bits.tsx (episode-only sets and props)
  looktest/     style tests (3D vs 2D, street, rig lineup)
  thumbs/       code-drawn fallback thumbnails
  episodes.ts   registry of every episode
  Root.tsx      all Remotion compositions
scripts/        make-audio.mjs, transcribe.py, check.ts, chapters.ts, export-script.ts,
                join-vo.py, tts-chatterbox.py
docs/
  scripts/      each episode's recording script with TTS tags
  fact-sheets/  research and sources behind each episode
public/         fonts, vo/ (word timestamps), sfx/ and music/ (generated)
```

## Adding an episode

1. Copy the newest `src/epNN/` folder as a pattern into `src/ep06/`.
2. Write the scenes: one narration line per scene, shots keyed to words with `w()`.
3. Register it in `src/episodes.ts` and add a `<Composition>` in `src/Root.tsx`.
4. Need a new sound? Append a recipe to `scripts/make-audio.mjs`.
5. `npm run check:ep06`, then record, transcribe, render.

Shared kits only get backward-compatible additions, so every older episode still renders exactly as published.

## The episodes

| # | Title | Scenes | Style | Notes |
| --- | --- | --- | --- | --- |
| 1 | What If You Were an Amazon Package? | 62 | 3D | Warehouse robots, conveyor sorting, the returns "destroy" bin |
| 2 | What If You Were a Raindrop? | 62 | 3D | Glassy water-body character, ice crystal and snowflake states |
| 3 | What If You Were the First Tree? | 56 | 3D HD | Instanced Devonian forest, floods, burial, fossil ending |
| 4 | What If You Were a Zombie in a Zombie Apocalypse? | 64 | 3D HD | Textured city, instanced horde, crow that rides on the head |
| 5 | What If You Could Control Gravity? | 63 | 2D | Full 2D kit: rig, parallax city, premise UI gauge |

## Tech stack

TypeScript, React 18, Remotion 4.0.242 (all Remotion packages are pinned to one exact version), Three.js / React Three Fiber, SVG, Node (procedural audio DSP), Python (OpenAI Whisper, Chatterbox), GitHub Actions.

## Lessons from building it

- Keep text on screen minimal. Story and visuals carry retention better than labels and stats.
- Flat signs and screens in 3D need to sit slightly off their surface, or they flicker on GPU renders. Two solid surfaces must never share a plane.
- Never redraw a canvas texture per frame. Cache textures and animate geometry instead.
- Instance anything you need more than a few dozen of.
- Validate cues in CI. A single misspelled `w('word')` silently breaks a whole scene's timing.

## License

MIT, see [LICENSE](LICENSE). Fonts (Montserrat, Patrick Hand) are under the SIL Open Font License.
