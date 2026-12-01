import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const VIDEO_DIR = path.join(ROOT, 'video');
const PUBLIC_DIR = path.join(VIDEO_DIR, 'public');
const AUDIO_DIR = path.join(PUBLIC_DIR, 'audio');
const ARTIFACT_DIR = path.join(VIDEO_DIR, 'artifacts');
const AUDIO_FILE = path.join(AUDIO_DIR, 'character-engine-pilot.mp3');
const BOUNDARIES_FILE = path.join(ARTIFACT_DIR, 'character-engine-word-boundaries.jsonl');
const PROPS_FILE = path.join(ARTIFACT_DIR, 'character-engine-pilot-props.json');
const OUTPUT_FILE = path.join(ARTIFACT_DIR, 'vetor-character-engine-pilot.mp4');

const NARRATION = [
  'A rotina parece normal. Nosso personagem está concentrado no trabalho, até que uma notificação aparece. Ele olha, hesita, alcança o telefone e começa a rolar a tela. O que seria apenas um segundo vira uma sequência de distrações.',
  'Quando percebe, ele se levanta e atravessa o corredor. A atenção já não está na tarefa original. Uma porta se abre e a distração o leva para fora do ambiente onde precisava se concentrar.',
  'Na rua, tudo parece urgente. Ele acelera, corre e encontra um obstáculo no caminho. Em vez de congelar, flexiona as pernas, salta e continua. O movimento mostra que uma ação pode ser dividida em etapas claras, com começo, antecipação, execução e aterrissagem.',
  'No laboratório, ele chega a um painel, alcança um controle e o aciona. Depois aponta para o resultado e explica a mudança. O personagem não é mais uma figura parada ao lado de um texto: ele interage com objetos e com o espaço.',
  'A tecnologia continua disponível. A diferença está em escolher quando prestar atenção, quando agir e quando parar. Um personagem animado precisa fazer parte da história, não apenas ilustrar a narração. Este é o novo motor de atuação do Vetor.'
].join(' ');

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd || ROOT,
    env: options.env || process.env,
    encoding: 'utf8',
    stdio: options.stdio || 'pipe',
    timeout: options.timeout || 900000,
    maxBuffer: 24 * 1024 * 1024,
    windowsHide: true,
  });
  if (result.error || result.status !== 0) {
    const detail = [result.stdout, result.stderr].filter(Boolean).join('\n').slice(-10000);
    throw new Error(command + ' failed (exit=' + result.status + '): ' +
      (result.error?.message || detail || 'sem diagnóstico'));
  }
  return result;
}

function mediaDuration(filePath) {
  const result = run('ffprobe', [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1',
    filePath,
  ]);
  const duration = Number(String(result.stdout || '').trim());
  if (!Number.isFinite(duration) || duration < 35) {
    throw new Error('Edge TTS retornou uma narração curta demais para o piloto: ' + duration + 's.');
  }
  return duration;
}

async function main() {
  fs.mkdirSync(AUDIO_DIR, { recursive: true });
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
  for (const file of [AUDIO_FILE, BOUNDARIES_FILE, PROPS_FILE, OUTPUT_FILE]) {
    if (fs.existsSync(file)) fs.unlinkSync(file);
  }

  const python = process.env.PYTHON || 'python';
  run(python, [
    path.join(ROOT, 'scripts/tts.py'),
    NARRATION,
    AUDIO_FILE,
  ], {
    env: {
      ...process.env,
      EDGE_TTS_BOUNDARIES_PATH: BOUNDARIES_FILE,
      EDGE_TTS_RATE: process.env.EDGE_TTS_RATE || '+8%',
    },
    timeout: 240000,
  });
  const duration = mediaDuration(AUDIO_FILE);
  console.log('[CHARACTER_ENGINE_TTS] voice=pt-BR-FranciscaNeural duration=' + duration.toFixed(2) + 's');

  const sceneFrames = Math.ceil((Math.max(75, duration) * 30) / 5);
  const totalFrames = sceneFrames * 5;
  fs.writeFileSync(PROPS_FILE, JSON.stringify({
    audioUrl: '/audio/character-engine-pilot.mp3',
    audioDurationSeconds: duration,
  }, null, 2), 'utf8');

  run('npx', [
    'remotion', 'render', 'src/Root.tsx', 'CharacterEnginePilot',
    OUTPUT_FILE, '--props=' + PROPS_FILE, '--log=error',
  ], { cwd: VIDEO_DIR, timeout: 900000, stdio: 'inherit' });

  run('node', [
    path.join(VIDEO_DIR, 'scripts/render-artifact-qa.mjs'),
    '--input', OUTPUT_FILE,
    '--profile', 'landscape',
    '--require-audio', 'true',
    '--max-black-seconds', '1.2',
  ]);

  const scenes = {
    fps: 30,
    allowRepeatedScenes: false,
    scenes: [
      { id: 'office', startFrame: 0, endFrame: sceneFrames },
      { id: 'corridor', startFrame: sceneFrames, endFrame: sceneFrames * 2 },
      { id: 'street', startFrame: sceneFrames * 2, endFrame: sceneFrames * 3 },
      { id: 'lab', startFrame: sceneFrames * 3, endFrame: sceneFrames * 4 },
      { id: 'studio', startFrame: sceneFrames * 4, endFrame: totalFrames },
    ],
  };
  const sceneFile = path.join(ARTIFACT_DIR, 'character-engine-pilot-scenes.json');
  fs.writeFileSync(sceneFile, JSON.stringify(scenes, null, 2), 'utf8');
  run('node', [
    path.join(VIDEO_DIR, 'scripts/visual-artifact-qa.mjs'),
    '--input', OUTPUT_FILE,
    '--scenes-json', sceneFile,
    '--report', path.join(ARTIFACT_DIR, 'character-engine-pilot-visual-qa.json'),
  ]);
  console.log('[CHARACTER_ENGINE_OUTPUT] ' + OUTPUT_FILE);
}

main().catch((error) => {
  console.error('[CHARACTER_ENGINE_FAILED] ' + (error instanceof Error ? error.stack || error.message : String(error)));
  process.exitCode = 1;
});
