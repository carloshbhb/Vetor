import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const VIDEO_ROOT = process.cwd();
const STORY_PATH = path.join(VIDEO_ROOT, 'pilots', 'perdido-alto-mar-lucas.json');
const OUTPUT_DIR = path.join(VIDEO_ROOT, 'public', 'audio', 'perdido-alto-mar');
const STORY = JSON.parse(readFileSync(STORY_PATH, 'utf8'));
const PYTHON = process.env.EDGE_TTS_PYTHON || 'python';
const VOICE = process.env.EDGE_TTS_VOICE || STORY.voice || 'pt-BR-ThiagoNeural';
const RATES = ['+8%', '+14%', '+20%', '+26%'];

function run(command, args) {
  const result = spawnSync(command, args, { cwd: VIDEO_ROOT, encoding: 'utf8' });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error((result.stderr || result.stdout || 'Comando falhou: ' + command).trim());
  }
  return (result.stdout || '').trim();
}

function durationSeconds(file) {
  return Number(run('ffprobe', [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1',
    file,
  ]));
}

function countWords(text) {
  return String(text).trim().split(/\s+/u).filter(Boolean).length;
}

function generate(scene, rate) {
  const output = path.join(OUTPUT_DIR, scene.id + '.mp3');
  run(PYTHON, [
    '-m', 'edge_tts',
    '--voice', VOICE,
    '--rate=' + rate,
    '--text', scene.narration,
    '--write-media', output,
  ]);
  return { file: output, duration: durationSeconds(output), rate };
}

mkdirSync(OUTPUT_DIR, { recursive: true });
if (STORY.language !== 'pt-BR') throw new Error('O roteiro precisa estar em pt-BR.');
if (!Array.isArray(STORY.scenes) || STORY.scenes.length !== 9) {
  throw new Error('O piloto precisa conter exatamente nove cenas.');
}

const results = [];
for (const scene of STORY.scenes) {
  const words = countWords(scene.narration);
  if (words < 10 || words > 12) {
    throw new Error(scene.id + ' possui ' + words + ' palavras; esperado entre 10 e 12.');
  }
  let generated = null;
  for (const rate of RATES) {
    generated = generate(scene, rate);
    if (generated.duration <= 4.85) break;
  }
  if (!generated || !Number.isFinite(generated.duration) || generated.duration > 4.85) {
    throw new Error('A fala de ' + scene.id + ' excede os cinco segundos disponíveis.');
  }
  results.push({
    scene: scene.id,
    words,
    durationSeconds: Number(generated.duration.toFixed(3)),
    rate: generated.rate,
    voice: VOICE,
    language: STORY.language,
    file: path.relative(VIDEO_ROOT, generated.file),
  });
  console.log('[TTS_OK] ' + scene.id + ': ' + generated.duration.toFixed(2) + 's, ' + words + ' palavras, ' + generated.rate);
}

const report = {
  title: STORY.title,
  language: STORY.language,
  voice: VOICE,
  scenes: results,
};
writeFileSync(path.join(OUTPUT_DIR, 'audio-manifest.json'), JSON.stringify(report, null, 2));
console.log('[TTS_COMPLETE] ' + JSON.stringify(report));
