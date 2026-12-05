/**
 * Voiceover-driven timing.
 *
 * Every scene has a VO line. If a word-timestamp file exists (from `npm run transcribe`),
 * scene boundaries and per-word cues come from the real audio. If not, timings are
 * estimated at a calm narration pace, so the episode still previews correctly.
 */

export type Word = { w: string; s: number; e: number };

export type TimedScene = {
  id: string;
  from: number; // frame the scene starts
  dur: number; // frames
  /** normalized token + frame offset inside the scene */
  words: { t: string; f: number }[];
};

export type Timeline = { scenes: TimedScene[]; total: number; fromAudio: boolean };

export const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[’]/g, "'")
    .replace(/[^a-z0-9']/g, '');

/** Delivery tags like [sigh] are for the voice, not timing, so they are skipped. */
export const tokenize = (vo: string) =>
  vo
    .replace(/\[[^\]]*\]|<[^>]*>/g, ' ')
    .split(/\s+/)
    .map((raw) => ({ raw, t: norm(raw) }))
    .filter((x) => x.t.length > 0);

type SceneLike = { id: string; vo: string; tail?: number };

const PACE = 0.4; // seconds per word, ~150 wpm
const SENTENCE_PAUSE = 0.35;
const SCENE_GAP = 0.45;
const LEAD = 0.25; // scene cuts this long before its first word

/** Estimated word times when there is no recording yet. */
const estimate = (scenes: SceneLike[]): number[][] => {
  let t = 0.5;
  return scenes.map((s) => {
    const times = tokenize(s.vo).map((tok) => {
      const st = t;
      t += PACE + (/[.?!]$/.test(tok.raw) ? SENTENCE_PAUSE : /[,;:]$/.test(tok.raw) ? 0.12 : 0);
      return st;
    });
    t += SCENE_GAP + (s.tail ?? 0);
    return times;
  });
};

/**
 * Alignment options. `near` (Ep 3 on): short common words ("and", "an", "the") may only match the next
 * couple of transcript words. Without it, a number Whisper wrote as digits ("319" for "three hundred
 * and nineteen") can make "and" jump ahead to a later sentence and lose a whole stretch of cues.
 */
export type AlignOpts = { near?: boolean };
/** Per-episode alignment options (older episodes keep the exact timing they were published with). */
export const alignFor = (ep: string): AlignOpts => ({ near: Number(ep.replace(/\D/g, '')) >= 3 });

/** Greedy in-order alignment of script words to transcript words, with interpolation for misses. */
const align = (scenes: SceneLike[], words: Word[], opts: AlignOpts = {}): number[][] => {
  const flat: { si: number; t: string }[] = [];
  scenes.forEach((s, si) => tokenize(s.vo).forEach((tok) => flat.push({ si, t: tok.t })));
  const tw = words.map((w) => ({ ...w, t: norm(w.w) }));
  const times: (number | null)[] = flat.map(() => null);
  let j = 0;
  flat.forEach((tok, i) => {
    const reach = opts.near && tok.t.length <= 3 ? 2 : 8;
    for (let k = j; k < Math.min(tw.length, j + reach); k++) {
      if (tw[k].t === tok.t) {
        times[i] = tw[k].s;
        j = k + 1;
        return;
      }
    }
  });
  // fill gaps by interpolation
  const known = times.map((t, i) => (t === null ? -1 : i)).filter((i) => i >= 0);
  if (known.length === 0) return estimate(scenes);
  for (let i = 0; i < times.length; i++) {
    if (times[i] !== null) continue;
    const prev = [...known].reverse().find((k) => k < i);
    const next = known.find((k) => k > i);
    if (prev === undefined) times[i] = Math.max(0, (times[next!] as number) - (next! - i) * PACE);
    else if (next === undefined) times[i] = (times[prev] as number) + (i - prev) * PACE;
    else times[i] = (times[prev] as number) + (((times[next] as number) - (times[prev] as number)) * (i - prev)) / (next - prev);
  }
  const out: number[][] = scenes.map(() => []);
  flat.forEach((tok, i) => out[tok.si].push(times[i] as number));
  return out;
};

export const buildTimeline = (scenes: SceneLike[], words: Word[] | null, fps: number, endHold = 3, opts: AlignOpts = {}): Timeline => {
  const times = words && words.length ? align(scenes, words, opts) : estimate(scenes);
  // If the recording stops before the script does, the last lines get extrapolated past the audio.
  // Take whichever is later so the final scene (the end screen) always keeps its full hold.
  const lastSpoken = times[times.length - 1].slice(-1)[0] + PACE;
  const lastWordEnd = words && words.length ? Math.max(words[words.length - 1].e, lastSpoken) : lastSpoken;
  const starts = times.map((t, i) => (i === 0 ? 0 : Math.max(0, t[0] - LEAD)));
  const out: TimedScene[] = scenes.map((s, i) => {
    const st = starts[i];
    const en = i < scenes.length - 1 ? starts[i + 1] : lastWordEnd + Math.max(endHold, s.tail ?? 0);
    const from = Math.round(st * fps);
    const dur = Math.max(1, Math.round(en * fps) - from);
    const toks = tokenize(s.vo);
    return { id: s.id, from, dur, words: toks.map((tok, k) => ({ t: tok.t, f: Math.round((times[i][k] - st) * fps) })) };
  });
  const last = out[out.length - 1];
  return { scenes: out, total: last.from + last.dur, fromAudio: !!(words && words.length) };
};

/**
 * Cue lookup for one scene: w('scan') = frame offset where "scan" is spoken,
 * w('scan@2') = second "scan", w('scan', 6) = 6 frames after it.
 */
export const cueFn = (ts: TimedScene) => (word: string, offset = 0): number => {
  const [base, nth] = word.split('@');
  const target = norm(base);
  const n = nth ? Number(nth) : 1;
  let seen = 0;
  for (const x of ts.words) {
    if (x.t === target && ++seen === n) return x.f + offset;
  }
  throw new Error(`Cue "${word}" not found in scene ${ts.id}`);
};
