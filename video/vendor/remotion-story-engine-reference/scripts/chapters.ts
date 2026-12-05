// Prints YouTube chapter times (one per section start) from the real VO timestamps.
// Run after `npm run transcribe`: npm run chapters   (or: tsx scripts/chapters.ts ep01)
import { existsSync, readFileSync } from 'fs';
import { getEpisode } from '../src/episodes';
import { alignFor, buildTimeline, Word } from '../src/engine/timing';

const EP = process.argv[2] ?? 'ep03';
const scenes = getEpisode(EP);
const path = `public/vo/${EP}.words.json`;
const words: Word[] | null = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null;
if (!words) console.log(`(no ${path} found, times are estimates)`);

const tl = buildTimeline(scenes, words, 30, 3, alignFor(EP));
const mmss = (frames: number) => {
  const s = Math.floor(frames / 30);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
let last = '';
scenes.forEach((s, i) => {
  if (s.section !== last) {
    console.log(`${i === 0 ? '0:00' : mmss(tl.scenes[i].from)} ${s.section}`);
    last = s.section;
  }
});
