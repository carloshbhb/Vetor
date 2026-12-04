// Gera o áudio do piloto stickman v3 (narração pt-BR + ambiência + passos).
// Padrão do Vetor: edge-tts, voz pt-BR-ThiagoNeural, rate +5%, mix final
// normalizado a -14 LUFS (mesmo alvo da narração do pipeline).
//
// MEIO USADO (fallback documentado): o edge-tts NÃO funcionou neste ambiente
// — o WebSocket wss://speech.platform.bing.com falha no TLS direto
// (EPROTO/WRONG_VERSION_NUMBER) e, via proxy de saída, o handshake é
// rejeitado (101 Invalid connection header). Testado com a biblioteca Node
// `edge-tts` (já instalada) e com o CLI Python `edge-tts` 7.4.2 (o mesmo que
// o worker do Vetor usa). A narração foi gerada com a síntese de voz da
// plataforma (`/opt/hatch/bin/tts`, skill spoken-audio), voz Helio
// (avocado_v2:MAI_03, masculina), idioma pt-BR, velocidade 105 — e NÃO com
// a voz ThiagoNeural. Para a produção final, rode este script num ambiente
// com acesso direto ao edge-tts e troque a voz de volta para ThiagoNeural.
//
//
// Uso:  node scripts/generate-stickman-v3-audio.mjs
// Saídas: video/public/audio/stickman-v3-mix.mp3 (asset do render Remotion)
//         e cópia das fontes em ~/workspace/vetor-stickman-library/pilot/audio-sources/
//
// Mix (timeline de 23,07 s, 30 fps):
//   narração 1 "Finalmente, saí!"      -> 3,50 s (frame 105, legenda 105-165)
//   narração 2 "Estou exausto!"        -> 7,00 s (frame 210, legenda 210-267)
//   narração 3 "Lá vamos nós de novo!" -> 17,23 s (frame 517, legenda 517-562)
//   passos na calçada (ciclo v3: 36 frames/passo, contato a cada 18 frames)
//              -> 6,80 / 7,40 / 8,00 / 8,60 / 9,20 / 9,80 s (frames 204..294)
//   pop do botão INSCREVA-SE          -> 20,00 s (frame 600, sfx/pop.mp3)
//   vento noturno (ruído marrom filtrado, bem baixo) -> 0-23,07 s
// Sem música: nada com direitos autorais; ambiência e passos são sintetizados
// com ffmpeg, o pop é o sfx já existente no projeto.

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
const TOTAL_SECONDS = 692 / 30; // 23,0667 s
// Narração via síntese da plataforma (fallback documentado — ver cabeçalho).
const TTS_VOICE = 'avocado_v2:MAI_03'; // Helio, masculina
const TTS_LANGUAGE = 'pt_BR';
const TTS_SPEED = '105'; // ~ +5%, como o EDGE_TTS_RATE do Vetor

const NARRATION = [
  { id: 'finalmente', text: 'Finalmente, saí!', atSeconds: 105 / 30, speed: '105' },
  { id: 'exausto', text: 'Estou exausto!', atSeconds: 210 / 30, speed: '105' },
  // "Lá vamos nós de novo!" a 105 ficava com ~1,9 s para uma janela de 1,50 s;
  // a 150 fica em ~1,6 s e termina junto com a legenda.
  { id: 'de-novo', text: 'Lá vamos nós de novo!', atSeconds: 517 / 30, speed: '150' },
];
// Contato do calcanhar no ciclo v3 (passo completo = 36 frames; contatos em
// 204, 222, 240, 258, 276, 294 — frames 195-300 da caminhada).
const FOOTSTEPS_SECONDS = [204, 222, 240, 258, 276, 294].map((f) => f / 30);
const POP_SECONDS = 600 / 30;

async function ffprobeDuration(file) {
  const { stdout } = await run('ffprobe', [
    '-v', 'error', '-show_entries', 'format=duration',
    '-of', 'csv=p=0', file,
  ]);
  return parseFloat(stdout.trim());
}

// O loudnorm com print_format=json escreve o JSON no stderr junto com logs
// do ffmpeg; extrai só o objeto (o JSON não tem chaves aninhadas).
function parseLoudnormJson(stderr) {
  const match = stderr.match(/\{[^{}]*\}/s);
  if (!match) throw new Error(`loudnorm JSON não encontrado em: ${stderr.slice(0, 500)}`);
  return JSON.parse(match[0]);
}

async function main() {
  fs.mkdirSync(PUBLIC_AUDIO, { recursive: true });
  fs.mkdirSync(WORKSPACE_AUDIO, { recursive: true });
  const tmp = fs.mkdtempSync(path.join('/tmp', 'stickman-v3-audio-'));

  // 1) Narração via síntese da plataforma (/opt/hatch/bin/tts, pt-BR).
  const clips = [];
  for (const line of NARRATION) {
    const file = path.join(tmp, `narracao-${line.id}.mp3`);
    console.log(`tts: "${line.text}" -> ${file}`);
    await run('/opt/hatch/bin/tts', ['speak', '--voice', TTS_VOICE,
      '--language', TTS_LANGUAGE, '--speed', line.speed ?? TTS_SPEED,
      '--output', file, '--text', line.text]);
    // Corta o silêncio do início/fim do clip (o TTS deixa padding): a fala
    // começa no instante da legenda, não décimos depois.
    const trimmed = path.join(tmp, `narracao-${line.id}-trim.mp3`);
    await run('ffmpeg', ['-y', '-v', 'error', '-i', file, '-af',
      'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse',
      '-ar', '44100', '-ac', '2', trimmed]);
    fs.copyFileSync(trimmed, file);
    const duration = await ffprobeDuration(file);
    console.log(`  duração: ${duration.toFixed(2)} s (janela da legenda: ${line.id === 'de-novo' ? '1,50' : line.id === 'exausto' ? '1,90' : '2,00'} s)`);
    clips.push({ ...line, file, duration });
    fs.copyFileSync(file, path.join(WORKSPACE_AUDIO, `narracao-${line.id}.mp3`));
  }

  // 2) Amostras sintetizadas: vento (ruído marrom) e passo (sine 70 Hz c/ decay).
  const windFile = path.join(tmp, 'vento.mp3');
  await run('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i',
    `anoisesrc=color=brown:duration=${TOTAL_SECONDS}:seed=7`,
    '-af', 'lowpass=f=300,volume=0.05,afade=t=in:st=0:d=0.5,afade=t=out:st=22:d=1.07',
    '-ar', '44100', '-ac', '2', windFile]);
  const thumpFile = path.join(tmp, 'passo.mp3');
  await run('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-i',
    'sine=frequency=70:duration=0.14:sample_rate=44100',
    '-af', 'afade=t=out:st=0.02:d=0.12,volume=0.5', '-ar', '44100', '-ac', '2', thumpFile]);
  const popFile = path.join(VIDEO_DIR, 'public', 'sfx', 'pop.mp3');

  // 3) Mix: cada elemento com adelay no instante certo, tudo em 23,07 s.
  const inputs = [windFile, ...clips.map((c) => c.file), ...FOOTSTEPS_SECONDS.map(() => thumpFile), popFile];
  const args = ['-y', '-v', 'error'];
  for (const input of inputs) args.push('-i', input);
  const filters = [];
  inputs.forEach((_, i) => {
    let delayMs = 0;
    let volume = 1;
    if (i === 0) { delayMs = 0; volume = 1; } // vento: já em 0 s, volume no arquivo
    else if (i >= 1 && i <= 3) { delayMs = Math.round(clips[i - 1].atSeconds * 1000); volume = 1; }
    else if (i >= 4 && i < 4 + FOOTSTEPS_SECONDS.length) {
      delayMs = Math.round(FOOTSTEPS_SECONDS[i - 4] * 1000); volume = 0.6;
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
  // ffmpeg 8: não existe measured_offset; o ganho medido vai em `offset`
  // (= target_offset do JSON) e `linear` é booleano.
  const measured = [
    `measured_I=${json.input_i}`,
    `measured_TP=${json.input_tp}`,
    `measured_LRA=${json.input_lra}`,
    `measured_thresh=${json.input_thresh}`,
    `offset=${json.target_offset}`,
    'linear=true', // o JSON do ffmpeg 8 não traz a chave "linear"; true é o padrão e o correto aqui
  ].join(':');
  const finalMix = path.join(PUBLIC_AUDIO, 'stickman-v3-mix.mp3');
  await run('ffmpeg', ['-y', '-v', 'error', '-i', rawMix, '-af',
    `loudnorm=I=-14:TP=-1.5:LRA=11:${measured}`,
    '-ar', '44100', '-ac', '2', finalMix]);
  fs.copyFileSync(finalMix, path.join(WORKSPACE_AUDIO, 'stickman-v3-mix.mp3'));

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
