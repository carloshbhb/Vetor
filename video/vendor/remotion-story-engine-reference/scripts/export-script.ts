// Writes docs/scripts/epNN.md: just the lines to record (with voice tags). Run: npm run script   (or: tsx scripts/export-script.ts ep01)
// Each episode gets its own file, so an older episode's script is never overwritten.
import fs from 'node:fs';
import { getEpisode } from '../src/episodes';

const EP = process.argv[2] ?? 'ep03';
const out = `docs/scripts/${EP}.md`;
fs.mkdirSync('docs/scripts', { recursive: true });
fs.writeFileSync(out, getEpisode(EP).map((s) => s.vo).join('\n\n') + '\n');
console.log(`${out} written`);
