// Validates every word cue and SFX cue against the VO text, and prints the estimated runtime.
// No rendering. Run: npm run check   (or: tsx scripts/check.ts ep01)
import { existsSync, readFileSync } from 'node:fs';
import { getEpisode } from '../src/episodes';
import { alignFor, buildTimeline, cueFn, norm, tokenize, Word } from '../src/engine/timing';

const EP = process.argv[2] ?? 'ep03';
const scenes = getEpisode(EP);
const tl = buildTimeline(scenes, null, 30, 3, alignFor(EP));
let errors = 0;
const ids = new Set<string>();
scenes.forEach((s, i) => {
  if (ids.has(s.id)) {
    errors++;
    console.log(`✗ duplicate scene id ${s.id}`);
  }
  ids.add(s.id);
  const ts = tl.scenes[i];
  const w = cueFn(ts);
  for (const f of [0, Math.floor(ts.dur / 2), ts.dur - 1]) {
    try {
      s.shot(f, ts.dur, w);
    } catch (e) {
      errors++;
      console.log(`✗ ${s.id}: ${(e as Error).message}`);
      break;
    }
  }
  for (const x of s.sfx ?? []) {
    if (!existsSync(`public/sfx/${x.s}.wav`)) {
      errors++;
      console.log(`✗ ${s.id} sfx: public/sfx/${x.s}.wav missing (run npm run audio)`);
    }
    if (typeof x.at === 'string') {
      try {
        w(x.at);
      } catch (e) {
        errors++;
        console.log(`✗ ${s.id} sfx: ${(e as Error).message}`);
      }
    }
  }
});
// If a voiceover is already transcribed, warn when it stops before the script does
// (Gemini sometimes cuts off long reads, which squashes the last scenes and the end screen).
const wpath = `public/vo/${EP}.words.json`;
if (existsSync(wpath)) {
  const heard = (JSON.parse(readFileSync(wpath, 'utf8')) as Word[]).map((x) => norm(x.w));
  const tail = heard.slice(-60).join(' ');
  const lines = scenes.map((s) => tokenize(s.vo).map((t) => t.t));
  const lastHeardLine = lines.map((l) => l.slice(-4).join(' ')).reduce((acc, end, i) => (tail.includes(end) ? i : acc), -1);
  if (lastHeardLine < scenes.length - 1) {
    errors++;
    const from = scenes[lastHeardLine + 1];
    console.log(`✗ ${wpath}: the recording stops after scene ${scenes[lastHeardLine]?.id ?? '(start)'}. Missing from scene ${from.id}: "${tokenize(from.vo).slice(0, 8).map((t) => t.raw).join(' ')}..."`);
    console.log('  Generate the missing lines in Gemini as a second file and join them: python3 scripts/join-vo.py ' + EP);
  }
}
// Sound on (almost) every scene: required from Ep 3 on, a warning for older episodes.
const silent = scenes.filter((s) => s.id !== 'end' && !(s.sfx && s.sfx.length));
if (silent.length) {
  const strict = Number(EP.replace(/\D/g, '')) >= 3;
  if (strict) errors++;
  console.log(`${strict ? '✗' : '⚠'} ${silent.length} scene(s) with no sound effect: ${silent.map((s) => s.id).join(', ')}`);
}
const words = scenes.reduce((a, s) => a + tokenize(s.vo).length, 0);
console.log(`${EP}: ${scenes.length} scenes, ${words} words, estimated ${(tl.total / 30 / 60).toFixed(1)} min`);
console.log(errors ? `${errors} problem(s)` : 'all cues OK');
process.exit(errors ? 1 : 0);
