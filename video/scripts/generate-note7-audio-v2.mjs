// Gera o áudio do Short 1 v2 — Note 7 (narração pt-BR por CENA + SFX).
// Corrige o descasamento do v1: a narração do v1 vinha em 8 blocos de
// 4,5–7,5 s (medido: gancho 4,54 s, onda2 7,14 s — estourando as janelas)
// enquanto a legenda trocava a cada 1,5 s, linearmente, sem relação com
// a fala. No v2 cada cena tem o seu próprio clip TTS (note7.ts, `speak`),
// gerado a velocidade 100 (natural). O script MEDE a duração real de
// cada clip (ffprobe, após remover silêncio das pontas) e:
//   - se o clip passar de 1,45 s, regenera mais rápido (115, depois 130
//     — teto; nunca acelera até ficar robótico);
//   - posiciona os clips em sequência, sem sobrepor: um clip começa no
//     início do beat, ou 0,05 s depois do anterior, se o anterior estourou;
//   - grava `video/src/stickman-library/note7-timing.ts` com início,
//     duração e tempos palavra a palavra (distribuídos dentro da duração
//     MEDIDA do clip) — é esse arquivo que a cena usa no karaokê.
// Voz: edge-tts pt-BR-ThiagoNeural quando disponível; neste ambiente o
// edge-tts está bloqueado (provado no v3), então usa a síntese da
// plataforma, voz Helio (avocado_v2:MAI_03) — documentado, como no v1.
// Para a produção final, trocar a voz de volta para pt-BR-ThiagoNeural.
//
// Uso:  node scripts/generate-note7-audio-v2.mjs
// Saídas: video/public/audio/note7-short-mix-v2.mp3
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
const TTS_VOICE = 'avocado_v2:MAI_03'; // Helio, masculina (fallback — ver cabeçalho)
const TTS_LANGUAGE = 'pt_BR';
const MAX_BEAT_SECONDS = 1.45;
const FOOTSTEPS_SECONDS = [13.8, 14.4, 26.1, 26.7, 30.3, 30.9, 42.3, 42.9, 52.8, 53.4];
const BOOM_SECONDS = 0.2;
const POP_SECONDS = 1710 / FPS;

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
  for (const speed of [100, 115, 130]) {
    const file = path.join(tmp, `narracao-beat-${String(index + 1).padStart(2, '0')}.mp3`);
    await run('/opt/hatch/bin/tts', ['speak', '--voice', TTS_VOICE,
      '--language', TTS_LANGUAGE, '--speed', String(speed),
      '--output', file, '--text', text]);
    const trimmed = path.join(tmp, `narracao-beat-${String(index + 1).padStart(2, '0')}-trim.mp3`);
    await run('ffmpeg', ['-y', '-v', 'error', '-i', file, '-af',
      'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse',
      '-ar', '44100', '-ac', '2', trimmed]);
    fs.copyFileSync(trimmed, file);
    const duration = await ffprobeDuration(file);
    console.log(`  beat ${index + 1} (${text.slice(0, 30)}…): ${duration.toFixed(2)} s @v${speed}`);
    if (duration <= MAX_BEAT_SECONDS || speed === 130) {
      if (duration > MAX_BEAT_SECONDS) {
        console.log(`    AVISO: beat ${index + 1} ainda com ${duration.toFixed(2)} s no teto v130 — vai deslocar o próximo em ${(duration - 1.5).toFixed(2)} s.`);
      }
      return { file, duration, speed };
    }
    console.log(`    estourou 1,45 s — tentando v${speed === 100 ? 115 : 130}...`);
  }
  throw new Error('unreachable');
}

async function main() {
  fs.mkdirSync(PUBLIC_AUDIO, { recursive: true });
  fs.mkdirSync(WORKSPACE_AUDIO, { recursive: true });
  const tmp = fs.mkdtempSync(path.join('/tmp', 'note7-audio-v2-'));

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
    fs.copyFileSync(clip.file, path.join(WORKSPACE_AUDIO, `narracao-v2-beat-${String(i + 1).padStart(2, '0')}.mp3`));
    cursor = start + clip.duration;
  }
  console.log(`\nÚltimo clip termina em ${cursor.toFixed(2)} s (limite 60 s).`);
  if (cursor > 59.9) {
    console.error('ERRO: narração passa de 60 s — o fim seria cortado no mix. Encurte os beats mais longos em note7.ts (reescrever, não acelerar) e rode de novo.');
  }

  // 2) Grava o mapa de tempos medidos (fonte do karaokê na cena).
  const timingData = clips.map((c) => ({
    beatIndex: c.index,
    start: +c.start.toFixed(3),
    duration: +c.duration.toFixed(3),
    speed: c.speed,
    words: c.words,
  }));
  const timingTs = '// GERADO por scripts/generate-note7-audio-v2.mjs — NÃO edite à mão.\n' +
    '// Tempos MEDIDOS (ffprobe) de cada clip de narração do Short Note 7 v2.\n' +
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
  const finalMix = path.join(PUBLIC_AUDIO, 'note7-short-mix-v2.mp3');
  await run('ffmpeg', ['-y', '-v', 'error', '-i', rawMix, '-af',
    `loudnorm=I=-14:TP=-1.5:LRA=11:${measured}`,
    '-ar', '44100', '-ac', '2', finalMix]);
  fs.copyFileSync(finalMix, path.join(WORKSPACE_AUDIO, 'note7-short-mix-v2.mp3'));

  const duration = await ffprobeDuration(finalMix);
  const verify = await run('ffmpeg', ['-i', finalMix, '-af',
    'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-']);
  const verifyJson = parseLoudnormJson(verify.stderr);
  console.log(`\nMix final: ${finalMix}`);
  console.log(`  duração: ${duration.toFixed(2)} s | após normalizar: I=${verifyJson.input_i} LUFS, TP=${verifyJson.input_tp} dBTP`);
  console.log(`  clips: ${spoken.length} falados + 1 silêncio (beat 36) | velocidades: ${[...new Set(spoken.map((c) => c.speed))].join(', ')}`);
  if (cursor > 59.9) {
    console.error('FALHA: mix gerado, mas a narração original passa de 60 s — o CTA foi cortado. Não use este mix.');
    process.exitCode = 1;
  }
  // 6) Verificação: silêncios > 0,6 s no mix (onde NÃO há fala).
  const { stderr: sil } = await run('ffmpeg', ['-i', finalMix, '-af',
    'silencedetect=noise=-40dB:d=0.6', '-f', 'null', '-']);
  const gaps = [...sil.matchAll(/silence_(start|end): ([0-9.]+)/g)];
  console.log(`  silêncios >0,6 s detectados: ${gaps.length ? '' : 'nenhum'}`);
  for (let i = 0; i < gaps.length; i += 2) {
    console.log(`    silêncio ${gaps[i][2]}s → ${gaps[i + 1] ? gaps[i + 1][2] : '?'}s`);
  }
}

main().catch((err) => { console.error(err); process.exit(1); });
