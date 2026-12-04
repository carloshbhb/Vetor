// Gera o áudio da demo da Investigadora (narração pt-BR + ambiência + passos).
// Padrão do Vetor: narração normalizada a -14 LUFS, mix de 23,0 s (690 frames).
//
// VOZ USADA: Aria (avocado_v2:MAI_01, feminina), síntese da plataforma
// (`/opt/hatch/bin/tts`, skill spoken-audio), pt-BR, velocidade 105.
// Por quê: a investigadora é uma personagem feminina; o Helio (voz do v3)
// é masculino. O edge-tts NÃO funcionou neste ambiente (documentado no v3:
// WebSocket wss://speech.platform.bing.com falha no TLS direto e o
// handshake é rejeitado via proxy). Para a produção final, rodar este script
// num ambiente com acesso ao edge-tts e trocar a voz por uma voz feminina
// pt-BR do edge-tts (ex.: pt-BR-FranciscaNeural). O mix, os tempos e a
// normalização já estão prontos.
//
// Uso:  node scripts/generate-investigadora-audio.mjs
// Saídas: video/public/audio/investigadora-mix.mp3
//         e cópia das fontes em ~/workspace/vetor-stickman-library/pilot/audio-sources/
//
// Mix (timeline de 23,0 s, 30 fps):
//   narração 1 "Um caso misterioso chegou à minha mesa." -> 1,00 s (frame 30)
//   narração 2 "Achei a pista! O celular explodiu sozinho." -> 7,00 s (frame 210)
//   narração 3 "Quem fez isso? A bateria, é claro." -> 12,00 s (frame 360)
//   narração 4 "Caso resolvido! Inscreva-se no canal." -> 17,00 s (frame 510)
//   passos na calçada (caminhada: 36 frames/ciclo, contato a cada 18 frames)
//              -> 0,60 / 1,20 / 1,80 / 2,40 / 3,00 / 3,60 / 4,20 / 4,80 / 5,40 s
//   pop do botão INSCREVA-SE          -> 16,00 s (frame 480)
//   vento noturno (ruído marrom filtrado, bem baixo) -> 0-23,0 s
// Sem música: nada com direitos autorais.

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
  'workspace/vetor-stickman-library/pilot/audio-sources',
);
const TOTAL_SECONDS = 690 / 30; // 23,0 s
const TTS_VOICE = 'avocado_v2:MAI_01'; // Aria, feminina
const TTS_LANGUAGE = 'pt_BR';
const TTS_SPEED = '105';

const NARRATION = [
  { id: 'caso', text: 'Um caso misterioso chegou à minha mesa.', atSeconds: 30 / 30, speed: '105' },
  { id: 'pista', text: 'Achei a pista! O celular explodiu sozinho.', atSeconds: 210 / 30, speed: '105' },
  { id: 'quem', text: 'Quem fez isso? A bateria, é claro.', atSeconds: 360 / 30, speed: '105' },
  { id: 'resolvido', text: 'Caso resolvido! Inscreva-se no canal.', atSeconds: 510 / 30, speed: '105' },
];
const FOOTSTEPS_SECONDS = [18, 36, 54, 72, 90, 108, 126, 144, 162].map((f) => f / 30);
const POP_SECONDS = 480 / 30;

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

async function main() {
  fs.mkdirSync(PUBLIC_AUDIO, { recursive: true });
  fs.mkdirSync(WORKSPACE_AUDIO, { recursive: true });
  const tmp = fs.mkdtempSync(path.join('/tmp', 'investigadora-audio-'));

  const clips = [];
  for (const line of NARRATION) {
    const file = path.join(tmp, `investigadora-${line.id}.mp3`);
    console.log(`tts: "${line.text}" -> ${file}`);
    await run('/opt/hatch/bin/tts', ['speak', '--voice', TTS_VOICE,
      '--language', TTS_LANGUAGE, '--speed', line.speed ?? TTS_SPEED,
      '--output', file, '--text', line.text]);
    const trimmed = path.join(tmp, `investigadora-${line.id}-trim.mp3`);
    await run('ffmpeg', ['-y', '-v', 'error', '-i', file, '-af',
      'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse',
      '-ar', '44100', '-ac', '2', trimmed]);
    fs.copyFileSync(trimmed, file);
    const duration = await ffprobeDuration(file);
    console.log(`  duração: ${duration.toFixed(2)} s`);
    clips.push({ ...line, file, duration });
    fs.copyFileSync(file, path.join(WORKSPACE_AUDIO, `investigadora-${line.id}.mp3`));
  }

  const windFile = path.join(tmp, 'vento.mp3');
  await run('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i',
    `anoisesrc=color=brown:duration=${TOTAL_SECONDS}:seed=7`,
    '-af', 'lowpass=f=300,volume=0.05,afade=t=in:st=0:d=0.5,afade=t=out:st=22:d=1.0',
    '-ar', '44100', '-ac', '2', windFile]);
  const thumpFile = path.join(tmp, 'passo.mp3');
  await run('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i',
    'sine=frequency=70:duration=0.14:sample_rate=44100',
    '-af', 'afade=t=out:st=0.02:d=0.12,volume=0.5', '-ar', '44100', '-ac', '2', thumpFile]);
  const popFile = path.join(VIDEO_DIR, 'public', 'sfx', 'pop.mp3');

  const inputs = [windFile, ...clips.map((c) => c.file), ...FOOTSTEPS_SECONDS.map(() => thumpFile), popFile];
  const args = ['-y', '-v', 'error'];
  for (const input of inputs) args.push('-i', input);
  const filters = [];
  inputs.forEach((_, i) => {
    let delayMs = 0;
    let volume = 1;
    if (i === 0) { delayMs = 0; volume = 1; }
    else if (i >= 1 && i <= clips.length) { delayMs = Math.round(clips[i - 1].atSeconds * 1000); volume = 1; }
    else if (i >= 1 + clips.length && i < 1 + clips.length + FOOTSTEPS_SECONDS.length) {
      delayMs = Math.round(FOOTSTEPS_SECONDS[i - 1 - clips.length] * 1000); volume = 0.6;
    } else { delayMs = Math.round(POP_SECONDS * 1000); volume = 0.5; }
    filters.push(`[${i}:a]adelay=${delayMs}:all=1,volume=${volume}[a${i}]`);
  });
  const mixInputs = inputs.map((_, i) => `[a${i}]`).join('');
  filters.push(`${mixInputs}amix=inputs=${inputs.length}:normalize=0,atrim=0:${TOTAL_SECONDS},apad=whole_dur=${TOTAL_SECONDS}[mix]`);
  const rawMix = path.join(tmp, 'mix-raw.mp3');
  await run('ffmpeg', [...args, '-filter_complex', filters.join(';'), '-map', '[mix]', '-ar', '44100', '-ac', '2', rawMix]);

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
  const finalMix = path.join(PUBLIC_AUDIO, 'investigadora-mix.mp3');
  await run('ffmpeg', ['-y', '-v', 'error', '-i', rawMix, '-af',
    `loudnorm=I=-14:TP=-1.5:LRA=11:${measured}`,
    '-ar', '44100', '-ac', '2', finalMix]);
  fs.copyFileSync(finalMix, path.join(WORKSPACE_AUDIO, 'investigadora-mix.mp3'));

  const duration = await ffprobeDuration(finalMix);
  const verify = await run('ffmpeg', ['-i', finalMix, '-af',
    'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-']);
  const verifyJson = parseLoudnormJson(verify.stderr);
  console.log(`\nMix final: ${finalMix}`);
  console.log(`  duração: ${duration.toFixed(2)} s | entrada medida: I=${json.input_i} LUFS | após normalizar: I=${verifyJson.input_i} LUFS, TP=${verifyJson.input_tp} dBTP`);
  console.log(`  narração: ${clips.map((c) => `${c.id} ${c.duration.toFixed(2)}s @${c.atSeconds.toFixed(2)}s`).join(' | ')}`);
  console.log(`  passos: ${FOOTSTEPS_SECONDS.length} @ ${FOOTSTEPS_SECONDS.map((s) => s.toFixed(1)).join(', ')}s | pop @ ${POP_SECONDS.toFixed(1)}s`);
}

main().catch((err) => { console.error(err); process.exit(1); });
