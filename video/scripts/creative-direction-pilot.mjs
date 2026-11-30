import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { planVetorSceneMixes } from './visual-sequence-planner.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REPO = resolve(ROOT, '..');
const PREFIX = 'creative-direction-pilot';
const FPS = 30;
const ARTIFACTS = resolve(ROOT, 'artifacts');
const TEMP = resolve(ROOT, 'public/tmp');

function run(command, args, options = {}) {
  execFileSync(command, args, { stdio: 'inherit', ...options });
}

function durationOf(file) {
  return Number(execFileSync('ffprobe', [
    '-v', 'error', '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1', file,
  ], { encoding: 'utf8' }).trim());
}

function frames(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) throw new Error(`Invalid duration: ${seconds}`);
  return Math.max(1, Math.round(seconds * FPS));
}

function subtitleEntries(parts, durations) {
  let cursor = 0;
  return parts.map((part, index) => {
    const entry = { start: cursor, end: cursor + durations[index], text: part.text };
    cursor = entry.end;
    return entry;
  });
}

function assertCreativePlan(scenes, opening, closing) {
  const templates = scenes.map((scene) => scene.creativeDirection?.primaryTemplate).filter(Boolean);
  const recipes = scenes.map((scene) => scene.creativeDirection?.shotcraftRecipeId).filter(Boolean);
  const errors = [];
  if (scenes.length < 5) errors.push('At least five scenes are required');
  if (templates.length !== scenes.length) errors.push('Every scene needs a primary template');
  if (new Set(templates).size < 4) errors.push('At least four distinct primary templates are required');
  if (recipes.length !== scenes.length) errors.push('Every scene needs a Shotcraft recipe');
  if (scenes.some((scene) => !scene.creativeDirection?.renderPlan?.renderer)) errors.push('Every scene needs a render plan');
  if (!opening?.primaryTemplate || !closing?.primaryTemplate) errors.push('Hook and CTA need creative directions');
  if (scenes.some((scene) => scene.creativeDirection.renderPlan.usesTrueProductGeometry
    && scene.creativeDirection.renderPlan.productRepresentation !== 'verified-gltf-model')) {
    errors.push('Unverified geometry cannot be represented as exact SKU geometry');
  }
  const report = {
    pass: errors.length === 0,
    errors,
    uniquePrimaryTemplates: new Set(templates).size,
    uniqueShotcraftRecipes: new Set(recipes).size,
  };
  if (!report.pass) throw new Error(`Creative QA failed: ${errors.join('; ')}`);
  return report;
}

function prepare() {
  const configPath = resolve(ROOT, 'test-data/creative-direction-pilot.json');
  const config = JSON.parse(readFileSync(configPath, 'utf8'));
  if (!config.title || !config.category || !config.imageUrl || !config.hook
    || !config.callToAction || !Array.isArray(config.scenes) || config.scenes.length < 5) {
    throw new Error('Pilot input requires title, category, imageUrl, hook, five or more scenes and callToAction');
  }
  const edgeTts = process.env.EDGE_TTS_BIN || resolve(REPO, '.venv-v3/bin/edge-tts');
  if (!existsSync(edgeTts)) throw new Error('Edge TTS executable not found. Set EDGE_TTS_BIN or install .venv-v3/bin/edge-tts.');
  mkdirSync(ARTIFACTS, { recursive: true });
  mkdirSync(TEMP, { recursive: true });

  const parts = [
    { id: 'hook', text: config.hook },
    ...config.scenes.map((scene) => ({ id: `scene-${scene.id}`, text: scene.text })),
    { id: 'cta', text: config.callToAction },
  ];
  const audioFiles = [];
  const durations = [];
  for (let index = 0; index < parts.length; index += 1) {
    const stem = `${PREFIX}-${String(index + 1).padStart(2, '0')}`;
    const textPath = resolve(TEMP, `${stem}.txt`);
    const audioPath = resolve(TEMP, `${stem}.mp3`);
    const subtitlePath = resolve(TEMP, `${stem}.srt`);
    writeFileSync(textPath, parts[index].text, 'utf8');
    run(edgeTts, [
      '--file', textPath,
      '--voice', config.voice || 'pt-BR-FranciscaNeural',
      '--rate', config.rate || '-5%',
      '--write-media', audioPath,
      '--write-subtitles', subtitlePath,
      '--no-progress',
    ]);
    const measured = durationOf(audioPath);
    if (!Number.isFinite(measured) || measured <= 0) throw new Error(`Invalid Edge TTS audio for ${parts[index].id}`);
    audioFiles.push(audioPath);
    durations.push(measured);
  }

  const audioPath = resolve(TEMP, `${PREFIX}.mp3`);
  const concatPath = resolve(TEMP, `${PREFIX}-concat.txt`);
  writeFileSync(concatPath, audioFiles.map((file) => `file '${file}'`).join('\n') + '\n');
  run('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'concat', '-safe', '0',
    '-i', concatPath, '-c:a', 'libmp3lame', '-q:a', '3', audioPath]);

  const hookDuration = durations[0];
  let cursorFrame = frames(hookDuration);
  const timedScenes = config.scenes.map((scene, index) => {
    const startFrame = cursorFrame;
    cursorFrame += frames(durations[index + 1]);
    return { ...scene, duration: (cursorFrame - startFrame) / FPS, startFrame, endFrame: cursorFrame };
  });
  const common = {
    title: config.title,
    category: config.category,
    hasProductGallery: (config.productImages || []).length > 1,
    hasBroll: timedScenes.map((scene) => Boolean(scene.brollUrl)),
  };
  const directions = planVetorSceneMixes({ scenes: timedScenes, ...common });
  const scenes = timedScenes.map((scene, index) => ({
    ...scene,
    creativeDirection: directions[index],
  }));
  const opening = planVetorSceneMixes({
    scenes: [{ id: 'hook', text: config.hook, visualCue: 'Hook de impacto' }],
    ...common,
  })[0];
  const closing = planVetorSceneMixes({
    scenes: [{ id: 'cta', text: config.callToAction, visualCue: 'CTA e decisão' }],
    ...common,
  })[0];
  const creativeQA = assertCreativePlan(scenes, opening, closing);
  const audioDuration = durationOf(audioPath);
  const totalDuration = audioDuration + 0.75;

  const props = {
    title: config.title,
    imageUrl: config.imageUrl,
    score: Number(config.score || 0),
    category: config.category,
    hook: config.hook,
    scenes,
    callToAction: config.callToAction,
    audioUrl: `tmp/${PREFIX}.mp3`,
    subtitleEntries: subtitleEntries(parts, durations),
    productImages: config.productImages || [],
    productModelUrl: config.productModelUrl || undefined,
    brollVideos: config.brollVideos || [],
    totalDuration,
    fps: FPS,
    hookDuration,
    openingCreativeDirection: opening,
    closingCreativeDirection: closing,
  };
  const propsPath = resolve(ARTIFACTS, `${PREFIX}-props.json`);
  writeFileSync(propsPath, JSON.stringify(props, null, 2) + '\n');

  const storyboard = {
    schema: 'vetor.creative-direction-pilot.v1',
    title: config.title,
    format: {
      width: 1080, height: 1920, fps: FPS,
      totalDurationSeconds: Number(totalDuration.toFixed(3)),
      audioDurationSeconds: Number(audioDuration.toFixed(3)),
    },
    renderer: {
      engine: 'Remotion',
      compositionId: 'ReviewVideo',
      components: ['EditorialReview', 'BeatStage', 'SceneProductStage3D',
        'SceneCreativeTreatment', 'ShotcraftRecipeRenderer'],
    },
    audio: {
      provider: 'Edge TTS',
      voice: config.voice || 'pt-BR-FranciscaNeural',
      rate: config.rate || '-5%',
      segmentDurationsSeconds: durations,
    },
    assets: {
      heroImage: config.imageUrl,
      brollCount: (config.brollVideos || []).length,
      verifiedGlb: Boolean(config.productModelUrl),
      policy: 'Parametric 3D is illustrative, not verified SKU geometry.',
    },
    creativeQA,
    openingDirection: opening,
    scenes: scenes.map((scene) => ({
      id: scene.id, text: scene.text, visualCue: scene.visualCue,
      visualIntent: scene.visualIntent, durationSeconds: scene.duration,
      startFrame: scene.startFrame, endFrame: scene.endFrame,
      creativeDirection: scene.creativeDirection,
    })),
    closingDirection: closing,
    callToAction: config.callToAction,
    render: { status: 'storyboard-ready', output: `artifacts/${PREFIX}.mp4` },
  };
  const storyboardPath = resolve(ARTIFACTS, `${PREFIX}-storyboard.json`);
  writeFileSync(storyboardPath, JSON.stringify(storyboard, null, 2) + '\n');
  console.log(JSON.stringify({
    storyboard: relative(ROOT, storyboardPath),
    props: relative(ROOT, propsPath),
    audio: relative(ROOT, audioPath),
    scenes: scenes.length,
    templates: creativeQA.uniquePrimaryTemplates,
    shotcraft: creativeQA.uniqueShotcraftRecipes,
    durationSeconds: Number(totalDuration.toFixed(3)),
  }, null, 2));
}

function render() {
  const storyboardPath = resolve(ARTIFACTS, `${PREFIX}-storyboard.json`);
  const propsPath = resolve(ARTIFACTS, `${PREFIX}-props.json`);
  const outputPath = resolve(ARTIFACTS, `${PREFIX}.mp4`);
  if (!existsSync(storyboardPath) || !existsSync(propsPath)) {
    throw new Error('Prepare the storyboard and props before rendering');
  }
  const storyboard = JSON.parse(readFileSync(storyboardPath, 'utf8'));
  if (storyboard.creativeQA?.pass !== true) throw new Error('Creative QA must pass before rendering');

  run(resolve(ROOT, 'node_modules/.bin/remotion'), [
    'render', 'src/Root.tsx', 'ReviewVideo', outputPath,
    `--props=${propsPath}`, '--codec=h264', '--crf=18', '--concurrency=2', '--log=error',
  ], { cwd: ROOT });

  const probe = JSON.parse(execFileSync('ffprobe', [
    '-v', 'error',
    '-show_entries', 'stream=codec_type,codec_name,width,height,avg_frame_rate,pix_fmt',
    '-show_entries', 'format=duration,size',
    '-of', 'json', outputPath,
  ], { encoding: 'utf8' }));
  const video = probe.streams.find((stream) => stream.codec_type === 'video');
  const audio = probe.streams.find((stream) => stream.codec_type === 'audio');
  if (!video || video.width !== 1080 || video.height !== 1920
    || video.avg_frame_rate !== '30/1' || video.pix_fmt !== 'yuv420p' || !audio) {
    throw new Error('Rendered MP4 failed technical validation');
  }
  const report = {
    status: 'PASS',
    engine: 'Remotion',
    composition: 'ReviewVideo',
    output: relative(ROOT, outputPath),
    bytes: Number(probe.format.size),
    durationSeconds: Number(Number(probe.format.duration).toFixed(3)),
    video: {
      codec: video.codec_name, width: video.width, height: video.height,
      fps: video.avg_frame_rate, pixFmt: video.pix_fmt,
    },
    audio: { codec: audio.codec_name },
    creative: storyboard.creativeQA,
  };
  writeFileSync(resolve(ARTIFACTS, `${PREFIX}-qa.json`), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--render-only')) render();
  else prepare();
}
