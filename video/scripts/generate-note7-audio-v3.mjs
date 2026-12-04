// Gera o áudio do Short 1 v3 — Note 7 (narração pt-BR por CENA + SFX).
// Diferenças para o v2:
// - Voz: Edge TTS pt-BR-AntonioNeural, ritmo NATURAL (+0%, v100), via
//   `scripts/edge_tts_ws.py` (cliente WebSocket com proxy — ver o
//   cabeçalho dele para o porquê das rotas anteriores falharem).
//   O pt-BR-ThiagoNeural NÃO existe mais no serviço Edge (o servidor
//   responde "Unsupported voice" — lista atual só tem AntonioNeural,
//   FranciscaNeural e ThalitaMultilingualNeural). Para a produção
//   final, se ThiagoNeural voltar ao catálogo, trocar a voz de volta.
// - SEM escada de velocidade: não existe mais 115/130. Se um clip
//   passar de 1,45 s, o script FALHA e pede para reescrever o beat em
//   note7.ts (regra do projeto: fala que não cabe é reescrita, nunca
//   acelerada). Medido em 2026-12-04: Antonio fala ~2,7 palavras/s,
//   todos os 39 beats falados cabem em v100 (total ~40,5 s); o único
//   beat reescrito foi o 5 ("setembro 2016" → "setembro 16").
// - Verificação de silêncio com limiar 0,5 s (v2 usava 0,6 s). O beat
//   36 é silêncio intencional (a virada, 1,5 s) e aparece no relatório.
//
// Uso:  node scripts/generate-note7-audio-v3.mjs
// Saídas: video/public/audio/note7-short-mix-v3.mp3
//         video/src/stickman-library/note7-timing.ts (gerado)
//         cópias em ~/workspace/vetor-youtube-analysis/shorts/audio-sources/

import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const VIDEO_DIR = path.resolve(__dirname, '..');
const PUBLIC_AUDIO = path.join(VIDEO_DIR, 'public', 'audio');
const WORKSPACE_AUDIO = path.resolve(
  process.env.HOME ?? '~',
  'workspace/vetor-youtube-analysis/shorts/audio-sources',
);
const TOTAL_SECONDS = 60;
const FPS = 30;
const TTS_VOICE = 'pt-BR-AntonioNeural'; // Edge TTS, masculina (ver cabeçalho)
const MAX_BEAT_SECONDS = 1.45;
const FOOTSTEPS_SECONDS = [13.8, 14.4, 26.1, 26.7, 30.3, 30.9, 42.3, 42.9, 52.8, 53.4];
const BOOM_SECONDS = 0.2;
const POP_SECONDS = 1710 / FPS;
const SILENCE_INTENTIONAL = { start: 52.5, end: 54.0 }; // beat 36, a virada

// Lê os `speak` de note7.ts, na ordem dos beats (fonte única de verdade).
const note7Ts = fs.readFileSync(
  path.join(VIDEO_DIR, 'src', 'stickman-library', 'note7.ts'),
  'utf8',
);
const SPEAKS = [...note7Ts.matchAll(/speak:\s*'([^']*)'/g)].map((m) => m[1]);
if (SPEAKS.length !== 40) {
  throw new Error(`Esperava 40 speaks em note7.ts, achei ${SPEAKS.length}`);
}

async function ffprobeDuration(file) {
  const { stdout } = await run('ffprobe', [
    '-v', 'error', '-show_entries', 'format=duration',
    '-of', 'csv=p=0', file,
  ]);
  return parseFloat(stdout.trim());
}

function parseLoudnormJson(stderr) {
  const match = stderr.match(/\{[^{}]*\}/s);
  if (!match) throw new Error(`loudnorm JSON não encontrado em: ${stderr.slice(0, 500)}`);
  return JSON.parse(match[0]);
}

async function synthBeatClip(tmp, index, text) {
  const file = path.join(tmp, `narracao-beat-${String(index + 1).padStart(2, '0')}.mp3`);
  // 2 tentativas (o serviço às vezes fecha a conexão sem áudio).
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      await run('python3', [path.join(__dirname, 'edge_tts_ws.py'), text, TTS_VOICE, file], { timeout: 90000 });
      break;
    } catch (err) {
      if (attempt === 2) throw new Error(`Edge TTS falhou no beat ${index + 1} (${text}): ${err.message}`);
      console.log(`  beat ${index + 1}: tentativa 1 falhou, tentando de novo...`);
    }
  }
  const trimmed = path.join(tmp, `narracao-beat-${String(index + 1).padStart(2, '0')}-trim.mp3`);
  await run('ffmpeg', ['-y', '-v', 'error', '-i', file, '-af',
    'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse',
    '-ar', '44100', '-ac', '2', trimmed]);
  fs.copyFileSync(trimmed, file);
  const duration = await ffprobeDuration(file);
  console.log(`  beat ${index + 1} (${text.slice(0, 30)}…): ${duration.toFixed(2)} s @v100`);
  if (duration > MAX_BEAT_SECONDS) {
    throw new Error(
      `Beat ${index + 1} (${text}) tem ${duration.toFixed(2)} s em velocidade natural — ` +
      `passou de ${MAX_BEAT_SECONDS} s. REESCREVA o beat em note7.ts (mais curto), não acelere.`,
    );
  }
  return { file, duration, speed: 100 };
}

async function main() {
  fs.mkdirSync(PUBLIC_AUDIO, { recursive: true });
  fs.mkdirSync(WORKSPACE_AUDIO, { recursive: true });
  const tmp = fs.mkdtempSync(path.join('/tmp', 'note7-audio-v3-'));

  // 1) Um clip por beat falado (beat 36 é silêncio — sem clip).
  const clips = [];
  let cursor = 0; // fim do clip anterior, em segundos
  for (let i = 0; i < 40; i++) {
    const text = SPEAKS[i];
    const beatStart = (i * 45) / FPS;
    if (!text) {
      console.log(`beat ${i + 1}: silêncio (virada) — sem clip`);
      clips.push({ index: i, text: '', start: beatStart, duration: 0, speed: 100, file: null, words: [] });
      continue;
    }
    const clip = await synthBeatClip(tmp, i, text);
    const start = Math.max(beatStart, cursor + 0.05);
    const words = text.split(/\s+/).filter(Boolean);
    const wordTimings = words.map((w, wi) => ({
      word: w,
      start: +(start + (wi * clip.duration) / words.length).toFixed(3),
      end: +(start + ((wi + 1) * clip.duration) / words.length).toFixed(3),
    }));
    clips.push({ index: i, text, start, duration: clip.duration, speed: clip.speed, file: clip.file, words: wordTimings });
    fs.copyFileSync(clip.file, path.join(WORKSPACE_AUDIO, `narracao-v3-beat-${String(i + 1).padStart(2, '0')}.mp3`));
    cursor = start + clip.duration;
  }
  console.log(`\nÚltimo clip termina em ${cursor.toFixed(2)} s (limite 60 s).`);
  if (cursor > 59.9) {
    throw new Error('Narração passa de 60 s — encurte beats em note7.ts e rode de novo.');
  }

  // 2) Grava o mapa de tempos medidos (fonte do karaokê na cena).
  const timingData = clips.map((c) => ({
    beatIndex: c.index,
    start: +c.start.toFixed(3),
    duration: +c.duration.toFixed(3),
    speed: c.speed,
    words: c.words,
  }));
  const timingTs = '// GERADO por scripts/generate-note7-audio-v3.mjs — NÃO edite à mão.\n' +
    '// Tempos MEDIDOS (ffprobe) de cada clip de narração do Short Note 7 v3.\n' +
    '// Voz pt-BR-AntonioNeural, ritmo natural (v100) — nenhum beat acelerado.\n' +
    '// A cena usa estes tempos para o karaokê palavra a palavra.\n' +
    "import type { Note7BeatTiming } from './note7';\n\n" +
    `export const NOTE7_TIMING: Note7BeatTiming[] = ${JSON.stringify(timingData, null, 2)};\n`;
  fs.writeFileSync(path.join(VIDEO_DIR, 'src', 'stickman-library', 'note7-timing.ts'), timingTs);
  console.log('Timing gerado: video/src/stickman-library/note7-timing.ts');

  // 3) Amostras sintetizadas: vento, passo, boom.
  const windFile = path.join(tmp, 'vento.mp3');
  await run('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i',
    `anoisesrc=color=brown:duration=${TOTAL_SECONDS}:seed=7`,
    '-af', 'lowpass=f=300,volume=0.05,afade=t=in:st=0:d=0.5,afade=t=out:st=59:d=1',
    '-ar', '44100', '-ac', '2', windFile]);
  const thumpFile = path.join(tmp, 'passo.mp3');
  await run('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i',
    'sine=frequency=70:duration=0.14:sample_rate=44100',
    '-af', 'afade=t=out:st=0.02:d=0.12,volume=0.5', '-ar', '44100', '-ac', '2', thumpFile]);
  const boomFile = path.join(tmp, 'boom.mp3');
  await run('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i',
    'sine=frequency=55:duration=0.6:sample_rate=44100',
    '-f', 'lavfi', '-i', 'anoisesrc=color=pink:duration=0.3:seed=11',
    '-filter_complex',
    '[0:a]afade=t=out:st=0.1:d=0.5,volume=0.9[low];[1:a]lowpass=f=250,afade=t=out:st=0.05:d=0.25,volume=0.7[noise];[low][noise]amix=inputs=2:normalize=0',
    '-ar', '44100', '-ac', '2', boomFile]);
  const popFile = path.join(VIDEO_DIR, 'public', 'sfx', 'pop.mp3');

  // 4) Mix: narração nos inícios MEDIDOS + vento, boom, passos, pop.
  const spoken = clips.filter((c) => c.file);
  const inputs = [windFile, boomFile, ...spoken.map((c) => c.file), ...FOOTSTEPS_SECONDS.map(() => thumpFile), popFile];
  const args = ['-y', '-v', 'error'];
  for (const input of inputs) args.push('-i', input);
  const filters = [];
  inputs.forEach((_, i) => {
    let delayMs = 0;
    let volume = 1;
    if (i === 0) { delayMs = 0; volume = 1; }
    else if (i === 1) { delayMs = Math.round(BOOM_SECONDS * 1000); volume = 0.9; }
    else if (i >= 2 && i < 2 + spoken.length) { delayMs = Math.round(spoken[i - 2].start * 1000); volume = 1; }
    else if (i >= 2 + spoken.length && i < 2 + spoken.length + FOOTSTEPS_SECONDS.length) {
      delayMs = Math.round(FOOTSTEPS_SECONDS[i - 2 - spoken.length] * 1000); volume = 0.6;
    } else { delayMs = Math.round(POP_SECONDS * 1000); volume = 0.5; }
    filters.push(`[${i}:a]adelay=${delayMs}:all=1,volume=${volume}[a${i}]`);
  });
  const mixInputs = inputs.map((_, i) => `[a${i}]`).join('');
  filters.push(`${mixInputs}amix=inputs=${inputs.length}:normalize=0,atrim=0:${TOTAL_SECONDS},apad=whole_dur=${TOTAL_SECONDS}[mix]`);
  const rawMix = path.join(tmp, 'mix-raw.mp3');
  await run('ffmpeg', [...args, '-filter_complex', filters.join(';'), '-map', '[mix]', '-ar', '44100', '-ac', '2', rawMix]);

  // 5) Normalização a -14 LUFS em duas passadas.
  const { stderr } = await run('ffmpeg', ['-i', rawMix, '-af',
    'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-']);
  const json = parseLoudnormJson(stderr);
  const measured = [
    `measured_I=${json.input_i}`,
    `measured_TP=${json.input_tp}`,
    `measured_LRA=${json.input_lra}`,
    `measured_thresh=${json.input_thresh}`,
    `offset=${json.target_offset}`,
    'linear=true',
  ].join(':');
  const finalMix = path.join(PUBLIC_AUDIO, 'note7-short-mix-v3.mp3');
  await run('ffmpeg', ['-y', '-v', 'error', '-i', rawMix, '-af',
    `loudnorm=I=-14:TP=-1.5:LRA=11:${measured}`,
    '-ar', '44100', '-ac', '2', finalMix]);
  fs.copyFileSync(finalMix, path.join(WORKSPACE_AUDIO, 'note7-short-mix-v3.mp3'));

  const duration = await ffprobeDuration(finalMix);
  const verify = await run('ffmpeg', ['-i', finalMix, '-af',
    'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-']);
  const verifyJson = parseLoudnormJson(verify.stderr);
  console.log(`\nMix final: ${finalMix}`);
  console.log(`  duração: ${duration.toFixed(2)} s | após normalizar: I=${verifyJson.input_i} LUFS, TP=${verifyJson.input_tp} dBTP`);
  console.log(`  clips: ${spoken.length} falados + 1 silêncio (beat 36) | velocidades: ${[...new Set(spoken.map((c) => c.speed))].join(', ')} (só v100)`);
  // 6) Verificação: silêncios > 0,5 s no mix (onde NÃO há fala).
  const { stderr: sil } = await run('ffmpeg', ['-i', finalMix, '-af',
    'silencedetect=noise=-40dB:d=0.5', '-f', 'null', '-']);
  const gaps = [...sil.matchAll(/silence_(start|end): ([0-9.]+)/g)];
  const pairs = [];
  for (let i = 0; i < gaps.length; i += 2) {
    pairs.push([parseFloat(gaps[i][2]), gaps[i + 1] ? parseFloat(gaps[i + 1][2]) : TOTAL_SECONDS]);
  }
  const unexpected = pairs.filter(([s, e]) => {
    const overlapsIntentional = s < SILENCE_INTENTIONAL.end && e > SILENCE_INTENTIONAL.start;
    return !overlapsIntentional;
  });
  console.log(`  silêncios >0,5 s: ${pairs.length} (intencional: virada ${SILENCE_INTENTIONAL.start}–${SILENCE_INTENTIONAL.end} s)`);
  for (const [s, e] of pairs) {
    const intentional = s < SILENCE_INTENTIONAL.end && e > SILENCE_INTENTIONAL.start;
    console.log(`    ${s.toFixed(2)}s → ${e.toFixed(2)}s (${(e - s).toFixed(2)}s)${intentional ? ' — virada intencional' : '  <<< NÃO INTENCIONAL'}`);
  }
  if (unexpected.length > 0) {
    console.error('AVISO: há silêncios >0,5 s fora da virada — ver acima.');
    process.exitCode = 1;
  }
}

main().catch((err) => { console.error(err); process.exit(1); });
