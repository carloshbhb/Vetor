// Gera o áudio do Short 1 — Note 7 (narração pt-BR + ambiência + SFX).
// Padrão do Vetor: edge-tts, voz pt-BR-ThiagoNeural, rate +5%, mix final
// normalizado a -14 LUFS (mesmo alvo da narração do pipeline).
//
// MEIO USADO (fallback documentado): o edge-tts NÃO funciona neste ambiente.
// - O CLI Python `edge-tts` não está instalado aqui (e o WebSocket
//   wss://speech.platform.bing.com já foi provado bloqueado no v3: TLS
//   direto falha com EPROTO e o proxy rejeita o handshake com 101).
// - A lib Node `edge-tts` existe no node_modules, mas não carrega
//   (erro de stripping de tipos ao dar require).
// A narração foi gerada com a síntese de voz da plataforma
// (`/opt/hatch/bin/tts`, skill spoken-audio), voz Helio
// (avocado_v2:MAI_03, masculina), pt-BR — e NÃO com a ThiagoNeural.
// Para a produção final, rode este script num ambiente com acesso ao
// edge-tts e troque a voz de volta para `pt-BR-ThiagoNeural`.
//
// Narração em 8 blocos (note7.ts, NOTE7_NARRATION_CHUNKS): cada bloco
// começa no início de um beat e tem uma janela. O script mede a duração
// gerada e, se estourar a janela, regenera o bloco mais rápido
// (+15 de velocidade, até 3 tentativas, teto 150).
//
// Uso:  node scripts/generate-note7-audio.mjs
// Saídas: video/public/audio/note7-short-mix.mp3 (asset do render Remotion)
//         e cópia das fontes em ~/workspace/vetor-youtube-analysis/shorts/audio-sources/
//
// Mix (timeline de 60 s, 30 fps):
//   narração: 8 blocos (ver NOTE7_NARRATION_CHUNKS — gancho, contexto,
//     onda1, recall, onda2, onda3, virada, CTA)
//   boom da explosão (gancho)      -> 0,20 s (sintetizado com ffmpeg)
//   vento (ruído marrom filtrado)  -> 0–60 s, volume baixo
//   passos na calçada              -> 10 batidas nas cenas de caminhada
//   pop do botão INSCREVA-SE       -> 57,00 s (frame 1710, sfx/pop.mp3)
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
  'workspace/vetor-youtube-analysis/shorts/audio-sources',
);
const TOTAL_SECONDS = 60;
const FPS = 30;
// Narração via síntese da plataforma (fallback documentado — ver cabeçalho).
const TTS_VOICE = 'avocado_v2:MAI_03'; // Helio, masculina
const TTS_LANGUAGE = 'pt_BR';

const NARRATION = [
  { id: 'gancho', text: 'Um celular explodiu no bolso de um homem. Não era um celular velho. Era o lançamento do ano.', atSeconds: 0 / FPS, windowEndSeconds: 135 / FPS, speed: '115' },
  { id: 'contexto', text: 'Em setembro de 2016, em Seul, às cinco da tarde, a Samsung chamou a imprensa.', atSeconds: 148.5 / FPS, windowEndSeconds: 315 / FPS, speed: '105' },
  { id: 'onda1', text: 'Trinta e cinco celulares já tinham pegado fogo. O Galaxy Note 7 era o melhor celular do mundo. E a bateria dele explodia.', atSeconds: 316.5 / FPS, windowEndSeconds: 495 / FPS, speed: '110' },
  { id: 'recall', text: 'A Samsung recolheu dois milhões e meio de aparelhos. Deu um celular novo para cada cliente. E aí o celular novo pegou fogo também.', atSeconds: 508.5 / FPS, windowEndSeconds: 720 / FPS, speed: '110' },
  { id: 'onda2', text: 'Um explodiu dentro de um avião. Outro, no bolso de um passageiro. As companhias aéreas proibiram o Note 7 nos voos. Nem desligado ele podia embarcar.', atSeconds: 742.5 / FPS, windowEndSeconds: 945 / FPS, speed: '115' },
  { id: 'onda3', text: 'A Samsung não tinha o que consertar. Em outubro, menos de dois meses depois do lançamento, ela matou o próprio celular.', atSeconds: 955.5 / FPS, windowEndSeconds: 1170 / FPS, speed: '100' },
  { id: 'virada', text: 'Dois milhões e meio de aparelhos, destruídos. O melhor celular do mundo durou cinquenta e quatro dias.', atSeconds: 1170 / FPS, windowEndSeconds: 1440 / FPS, speed: '100' },
  { id: 'cta', text: 'Antes de comprar o seu próximo celular, vê o review no vetor ponto blog. Inscreva-se.', atSeconds: 1665 / FPS, windowEndSeconds: 1800 / FPS, speed: '140' },
];
const FOOTSTEPS_SECONDS = [13.8, 14.4, 26.1, 26.7, 30.3, 30.9, 42.3, 42.9, 52.8, 53.4];
const BOOM_SECONDS = 0.2;
const POP_SECONDS = 1710 / FPS;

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

async function synthNarrationChunk(tmp, line) {
  let speed = parseInt(line.speed, 10);
  for (let attempt = 1; attempt <= 3; attempt++) {
    const file = path.join(tmp, `narracao-${line.id}.mp3`);
    console.log(`tts [${line.id}] tentativa ${attempt} (velocidade ${speed}): "${line.text.slice(0, 60)}..."`);
    await run('/opt/hatch/bin/tts', ['speak', '--voice', TTS_VOICE,
      '--language', TTS_LANGUAGE, '--speed', String(speed),
      '--output', file, '--text', line.text]);
    const trimmed = path.join(tmp, `narracao-${line.id}-trim.mp3`);
    await run('ffmpeg', ['-y', '-v', 'error', '-i', file, '-af',
      'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse',
      '-ar', '44100', '-ac', '2', trimmed]);
    fs.copyFileSync(trimmed, file);
    const duration = await ffprobeDuration(file);
    const windowSeconds = line.windowEndSeconds - line.atSeconds;
    console.log(`  duração: ${duration.toFixed(2)} s (janela: ${windowSeconds.toFixed(2)} s @${line.atSeconds.toFixed(2)}s)`);
    if (duration <= windowSeconds + 0.3 || attempt === 3 || speed >= 150) {
      if (duration > windowSeconds + 0.3) {
        console.log(`  AVISO: bloco ${line.id} estoura a janela em ${(duration - windowSeconds).toFixed(2)} s mesmo na velocidade ${speed} — vai sobrepor o início do próximo bloco em até ${(duration - windowSeconds).toFixed(2)} s.`);
      }
      return { ...line, file, duration, speed };
    }
    speed = Math.min(150, speed + 15);
    console.log(`  estourou a janela — tentando mais rápido (${speed})...`);
  }
  throw new Error('unreachable');
}

async function main() {
  fs.mkdirSync(PUBLIC_AUDIO, { recursive: true });
  fs.mkdirSync(WORKSPACE_AUDIO, { recursive: true });
  const tmp = fs.mkdtempSync(path.join('/tmp', 'note7-audio-'));

  // 1) Narração (8 blocos).
  const clips = [];
  for (const line of NARRATION) {
    const clip = await synthNarrationChunk(tmp, line);
    clips.push(clip);
    fs.copyFileSync(clip.file, path.join(WORKSPACE_AUDIO, `narracao-${clip.id}.mp3`));
  }

  // 2) Amostras sintetizadas: vento, passo, boom.
  const windFile = path.join(tmp, 'vento.mp3');
  await run('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i',
    `anoisesrc=color=brown:duration=${TOTAL_SECONDS}:seed=7`,
    '-af', 'lowpass=f=300,volume=0.05,afade=t=in:st=0:d=0.5,afade=t=out:st=59:d=1',
    '-ar', '44100', '-ac', '2', windFile]);
  const thumpFile = path.join(tmp, 'passo.mp3');
  await run('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i',
    'sine=frequency=70:duration=0.14:sample_rate=44100',
    '-af', 'afade=t=out:st=0.02:d=0.12,volume=0.5', '-ar', '44100', '-ac', '2', thumpFile]);
  // Boom: grave descendente + ruído curto, para a explosão do gancho.
  const boomFile = path.join(tmp, 'boom.mp3');
  await run('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i',
    'sine=frequency=55:duration=0.6:sample_rate=44100',
    '-f', 'lavfi', '-i', 'anoisesrc=color=pink:duration=0.3:seed=11',
    '-filter_complex',
    '[0:a]afade=t=out:st=0.1:d=0.5,volume=0.9[low];[1:a]lowpass=f=250,afade=t=out:st=0.05:d=0.25,volume=0.7[noise];[low][noise]amix=inputs=2:normalize=0',
    '-ar', '44100', '-ac', '2', boomFile]);
  const popFile = path.join(VIDEO_DIR, 'public', 'sfx', 'pop.mp3');

  // 3) Mix: cada elemento com adelay no instante certo, tudo em 60 s.
  const inputs = [windFile, boomFile, ...clips.map((c) => c.file), ...FOOTSTEPS_SECONDS.map(() => thumpFile), popFile];
  const args = ['-y', '-v', 'error'];
  for (const input of inputs) args.push('-i', input);
  const filters = [];
  inputs.forEach((_, i) => {
    let delayMs = 0;
    let volume = 1;
    if (i === 0) { delayMs = 0; volume = 1; } // vento
    else if (i === 1) { delayMs = Math.round(BOOM_SECONDS * 1000); volume = 0.9; } // boom
    else if (i >= 2 && i < 2 + clips.length) { delayMs = Math.round(clips[i - 2].atSeconds * 1000); volume = 1; }
    else if (i >= 2 + clips.length && i < 2 + clips.length + FOOTSTEPS_SECONDS.length) {
      delayMs = Math.round(FOOTSTEPS_SECONDS[i - 2 - clips.length] * 1000); volume = 0.6;
    } else { delayMs = Math.round(POP_SECONDS * 1000); volume = 0.5; }
    filters.push(`[${i}:a]adelay=${delayMs}:all=1,volume=${volume}[a${i}]`);
  });
  const mixInputs = inputs.map((_, i) => `[a${i}]`).join('');
  filters.push(`${mixInputs}amix=inputs=${inputs.length}:normalize=0,atrim=0:${TOTAL_SECONDS},apad=whole_dur=${TOTAL_SECONDS}[mix]`);
  const rawMix = path.join(tmp, 'mix-raw.mp3');
  await run('ffmpeg', [...args, '-filter_complex', filters.join(';'), '-map', '[mix]', '-ar', '44100', '-ac', '2', rawMix]);

  // 4) Normalização a -14 LUFS em duas passadas (medir, depois aplicar).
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
  const finalMix = path.join(PUBLIC_AUDIO, 'note7-short-mix.mp3');
  await run('ffmpeg', ['-y', '-v', 'error', '-i', rawMix, '-af',
    `loudnorm=I=-14:TP=-1.5:LRA=11:${measured}`,
    '-ar', '44100', '-ac', '2', finalMix]);
  fs.copyFileSync(finalMix, path.join(WORKSPACE_AUDIO, 'note7-short-mix.mp3'));

  const duration = await ffprobeDuration(finalMix);
  const verify = await run('ffmpeg', ['-i', finalMix, '-af',
    'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-']);
  const verifyJson = parseLoudnormJson(verify.stderr);
  console.log(`\nMix final: ${finalMix}`);
  console.log(`  duração: ${duration.toFixed(2)} s | entrada medida: I=${json.input_i} LUFS | após normalizar: I=${verifyJson.input_i} LUFS, TP=${verifyJson.input_tp} dBTP`);
  console.log(`  narração: ${clips.map((c) => `${c.id} ${c.duration.toFixed(2)}s @${c.atSeconds.toFixed(2)}s (v${c.speed})`).join(' | ')}`);
  console.log(`  boom @ ${BOOM_SECONDS.toFixed(1)}s | passos: ${FOOTSTEPS_SECONDS.length} | pop @ ${POP_SECONDS.toFixed(1)}s`);
}

main().catch((err) => { console.error(err); process.exit(1); });
