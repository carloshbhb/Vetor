import { execFileSync, execSync, spawn, spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { computePublishSlot } from './publish-slot.mjs';
import { getQueueApiMaxAttempts, getQueueApiRetryDelayMs, isRetryableQueueApiFailure } from './queue-api-retry.mjs';
import { buildCaptionEntries, buildNarrationTimings, buildTimedCaptionEntries, buildCtaComment, buildVideoDescription, buildVideoTitle, resolveVideoFormat, stripSpokenUrls, validateSpokenScriptBudget } from './video-format.mjs';
import { renderWithHyperFrames } from '../hyperframes/render-video.mjs';
import { resolveRenderEngine, withRenderEngineSelection, shouldFallbackToRemotion } from './render-engine-router.mjs';
import { renderWithLemoOpuscar } from './render-lemo-opuscar.mjs';
import { resolveLemoStyleIdFromAssets } from './lemo-style-catalog.mjs';
import { researchProduct } from './research-product.mjs';
import { resolveVisualTemplate } from './stickman-template.mjs';
import { resolveVetorVisualTemplate } from './visual-template-registry.mjs';
import { planVetorSceneMixes } from './visual-sequence-planner.mjs';
import { verifyProductModelAssetIntegrity } from './product-model-verification.mjs';
import { compileV3Storyboard, validateV3Storyboard } from './v3-storyboard.mjs';

const SITE_URL = (process.env.VETOR_SITE_URL || 'https://www.vetor.blog').replace(/\/$/, '');
const CRON_SECRET = process.env.CRON_SECRET;
const EDGE_TTS_RATE = process.env.EDGE_TTS_RATE || '+5%';

async function verifyYouTubeOAuth() {
  const result = await queueApi("youtubeOAuthCheck");
  if (result.authorized !== true || result.credentialSource !== "vercel-production") {
    throw new Error("YouTube OAuth Production não foi confirmado; nenhum item da fila foi reivindicado.");
  }
  console.log("[YOUTUBE_OAUTH] Credenciais Production confirmadas no Vercel.");
}

async function createYouTubeClient() {
  const result = await queueApi("youtubeAccessToken");
  if (typeof result.accessToken !== "string" || !result.accessToken) {
    throw new Error("API Production não retornou access token válido do YouTube.");
  }
  const { google } = await import("googleapis");
  const oauth2Client = new google.auth.OAuth2();
  oauth2Client.setCredentials({ access_token: result.accessToken });
  return google.youtube({ version: "v3", auth: oauth2Client });
}

function extractYouTubeVideoId(video) {
  if (typeof video.youtube_video_id === 'string' && video.youtube_video_id.trim()) {
    return video.youtube_video_id.trim();
  }
  const value = typeof video.youtube_url === 'string' ? video.youtube_url : '';
  try {
    const url = new URL(value);
    if (url.hostname === 'youtu.be') return url.pathname.split('/').filter(Boolean)[0] || '';
    return url.searchParams.get('v') || '';
  } catch {
    return '';
  }
}

async function getYouTubeChannelId(youtube) {
  const response = await youtube.channels.list({ part: ['id'], mine: true });
  const channelId = response.data.items?.find((item) => typeof item.id === 'string' && item.id)?.id || '';
  if (!channelId) throw new Error('YouTube não retornou o ID do canal autenticado.');
  return channelId;
}

async function insertCtaComment(youtube, videoId, text, channelId) {
  const response = await youtube.commentThreads.insert({
    part: ['snippet'],
    requestBody: {
      snippet: {
        channelId,
        videoId,
        topLevelComment: { snippet: { textOriginal: text } },
      },
    },
  });
  const commentId = response.data.id || response.data.snippet?.topLevelComment?.id || '';
  if (!commentId) throw new Error('YouTube não retornou ID para o comentário CTA.');
  return commentId;
}

async function queueApi(action, payload = {}) {
  if (!CRON_SECRET) throw new Error('CRON_SECRET ausente: o worker precisa acessar a fila autenticada do Vetor.');
  const maxAttempts = getQueueApiMaxAttempts(action);

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    let response;
    try {
      response = await fetch(`${SITE_URL}/api/cron/video-queue-worker/`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${CRON_SECRET}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action, ...payload }),
        signal: AbortSignal.timeout(45000),
      });
    } catch (error) {
      const errorName = error && typeof error === 'object' ? String(error.name || '') : '';
      if (!isRetryableQueueApiFailure(action, { errorName }) || attempt === maxAttempts) throw error;
      const delayMs = getQueueApiRetryDelayMs(attempt);
      console.warn(`[QUEUE_API_RETRY] action=${action} attempt=${attempt}/${maxAttempts} network=${errorName || 'unknown'} wait=${delayMs}ms`);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      continue;
    }

    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.success !== true) {
      const error = new Error(`Queue API failure (HTTP ${response.status}): ${result.error || 'invalid response'}`);
      if (!isRetryableQueueApiFailure(action, { status: response.status }) || attempt === maxAttempts) throw error;
      const delayMs = getQueueApiRetryDelayMs(attempt);
      console.warn(`[QUEUE_API_RETRY] action=${action} attempt=${attempt}/${maxAttempts} HTTP=${response.status} wait=${delayMs}ms`);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      continue;
    }
    return result;
  }

  throw new Error('Queue API retry attempts exhausted for action=' + action);
}

async function getPendingVideos(
  limit = Number(process.env.MAX_VIDEOS || 1),
  manualOverride = process.env.MANUAL_RUN === 'true'
) {
  const format = process.env.PUBLICATION_FORMAT === 'short' ? 'short' : 'long';
  const result = await queueApi('next', { limit, manualOverride, format });
  return Array.isArray(result.videos) ? result.videos : [];
}

async function getVideoById(id) {
  const result = await queueApi('get', { id });
  return result.video || null;
}

async function updateVideoStatus(id, updates) {
  await queueApi('update', { id, updates });
}

async function claimVideo(id, manualOverride, format) {
  const result = await queueApi('claim', { id, manualOverride, format });
  if (result.claimed !== true || !result.video) return null;
  return result.video;
}

async function retryPendingCtaComments() {
  let pending = [];
  try {
    const response = await queueApi("pendingComments", { limit: 10 });
    pending = Array.isArray(response.videos) ? response.videos : [];
  } catch (error) {
    console.warn("[CTA_COMMENT_RETRY] Não foi possível consultar comentários pendentes: " +
      (error instanceof Error ? error.message : String(error)));
    return;
  }
  if (pending.length === 0) return;

  let youtube;
  try {
    youtube = await createYouTubeClient();
  } catch (error) {
    console.warn("[CTA_COMMENT_RETRY] Não foi possível autenticar para corrigir comentários pendentes: " +
      (error instanceof Error ? error.message : String(error)));
    return;
  }

  let channelId = "";
  for (const video of pending) {
    const videoId = extractYouTubeVideoId(video);
    const purchaseUrl = String(video.shortened_affiliate_url || video.affiliate_url || "").trim();
    const reviewUrl = String(video.review_url || "").trim();
    if (!videoId || !/^https?:\/\//i.test(purchaseUrl)) {
      console.warn("[CTA_COMMENT_PENDING] queue_id=" + video.id + " faltam ID do YouTube ou links válidos.");
      continue;
    }

    const commentText = buildCtaComment({
      productTitle: String(video.product_title || "este produto"),
      purchaseUrl,
      reviewUrl,
      format: resolveVideoFormat(video.media_assets),
    });

    try {
      // Scheduled uploads remain private until publishAt. YouTube comments are
      // attempted only after the API confirms the video is public or unlisted.
      const listing = await youtube.videos.list({ part: ["status"], id: [videoId] });
      const publishedVideo = (listing.data.items || []).find((item) => item.id === videoId);
      const privacyStatus = publishedVideo?.status?.privacyStatus || "";
      if (privacyStatus !== "public" && privacyStatus !== "unlisted") {
        console.log("[CTA_COMMENT_WAITING_PUBLIC] queue_id=" + video.id +
          " video_id=" + videoId + " privacy=" + (privacyStatus || "not-visible"));
        continue;
      }

      // A retry is idempotent: if YouTube accepted the comment but the queue
      // update failed, detect the existing text instead of posting it twice.
      const existing = await youtube.commentThreads.list({
        part: ["snippet"],
        videoId,
        maxResults: 100,
        textFormat: "plainText",
      });
      const existingThread = (existing.data.items || []).find((thread) =>
        String(thread.snippet?.topLevelComment?.snippet?.textOriginal ||
          thread.snippet?.topLevelComment?.snippet?.textDisplay || "") === commentText
      );
      if (existingThread) {
        await updateVideoStatus(video.id, { error_message: null });
        console.log("[CTA_COMMENT_ALREADY_EXISTS] queue_id=" + video.id +
          " thread_id=" + (existingThread.id || "confirmed"));
        continue;
      }

      if (!channelId) channelId = await getYouTubeChannelId(youtube);
      const commentId = await insertCtaComment(youtube, videoId, commentText, channelId);
      await updateVideoStatus(video.id, { error_message: null });
      console.log("[CTA_COMMENT_RETRIED] queue_id=" + video.id + " comment_id=" + commentId);
    } catch (error) {
      const message = (error instanceof Error ? error.message : String(error)).slice(0, 3000);
      try {
        await updateVideoStatus(video.id, { error_message: "[CTA_COMMENT_PENDING] " + message });
      } catch (updateError) {
        console.warn("[CTA_COMMENT_RETRY] Não foi possível salvar diagnóstico: " +
          (updateError instanceof Error ? updateError.message : String(updateError)));
      }
      console.warn("[CTA_COMMENT_PENDING] queue_id=" + video.id + " reason=" + message.slice(0, 700));
    }
  }
}

function getAudioDuration(filePath, provider) {
  if (!fs.existsSync(filePath) || fs.statSync(filePath).size < 1000) {
    throw new Error(provider + " não produziu um arquivo de áudio utilizável.");
  }
  const durationStr = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
    { encoding: 'utf-8', timeout: 10000 }
  ).trim();
  const duration = parseFloat(durationStr);
  if (!Number.isFinite(duration) || duration <= 0) throw new Error('ffprobe não conseguiu validar a duração de ' + provider + '.');
  return duration;
}

// Normalize the narration to -14 LUFS, the level YouTube plays at, so voice and the
// quieter music/SFX layers sit at a predictable loudness. Never fatal: on any failure,
// or if the processed file drifts from the original timeline (word boundaries were
// measured against the original), the untouched narration is kept.
function normalizeNarrationLoudness(audioPath, originalDuration) {
  if (process.env.NARRATION_LOUDNORM === 'false') return originalDuration;
  const normalizedPath = audioPath.replace(/\.mp3$/i, '-loudnorm.mp3');
  try {
    execFileSync('ffmpeg', [
      '-y', '-v', 'error', '-i', audioPath,
      '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11,aresample=44100',
      '-codec:a', 'libmp3lame', '-q:a', '2',
      normalizedPath,
    ], { stdio: 'pipe', timeout: 120000 });
    const duration = getAudioDuration(normalizedPath, 'loudnorm');
    if (Math.abs(duration - originalDuration) > 0.15) {
      throw new Error('duração mudou de ' + originalDuration.toFixed(2) + 's para ' + duration.toFixed(2) + 's');
    }
    fs.renameSync(normalizedPath, audioPath);
    console.log('   [AUDIO] Narração normalizada para -14 LUFS; duração=' + duration.toFixed(2) + 's.');
    return duration;
  } catch (error) {
    console.warn('   [AUDIO] Normalização de loudness ignorada: ' +
      (error instanceof Error ? error.message : String(error)).slice(0, 240));
    return originalDuration;
  } finally {
    if (fs.existsSync(normalizedPath)) fs.unlinkSync(normalizedPath);
  }
}

function escapeXml(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

async function generateVoiceover(text, outputPath, wordBoundariesPath = null) {
  // Única voz de narração do Vetor: Edge TTS neural pt-BR-FranciscaNeural.
  const voice = 'pt-BR-FranciscaNeural';
  const tempFile = outputPath.replace(/\.mp3$/i, '-temp.mp3');
  const textFile = outputPath.replace(/\.mp3$/i, '-text.txt');
  const safeText = String(text || '')
    .replace(/[\u2014\u2013]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (!safeText) throw new Error('[TTS] Não é possível gerar áudio de um roteiro vazio.');
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(textFile, safeText, 'utf8');
  for (const stale of [tempFile, outputPath]) if (fs.existsSync(stale)) fs.unlinkSync(stale);
  if (wordBoundariesPath && fs.existsSync(wordBoundariesPath)) fs.unlinkSync(wordBoundariesPath);

  try {
    if (wordBoundariesPath) {
      execFileSync(process.env.PYTHON || 'python', [
        path.resolve('scripts/tts.py'),
        safeText,
        tempFile,
      ], {
        stdio: 'pipe',
        timeout: 180000,
        maxBuffer: 2 * 1024 * 1024,
        env: { ...process.env, EDGE_TTS_BOUNDARIES_PATH: wordBoundariesPath, EDGE_TTS_RATE },
      });
    } else {
      execFileSync('edge-tts', ['--voice', voice, '--rate', EDGE_TTS_RATE, '--file', textFile, '--write-media', tempFile], {
        stdio: 'pipe',
        timeout: 120000,
      });
    }
    if (!fs.existsSync(tempFile) || fs.statSync(tempFile).size < 1000) {
      throw new Error('Edge TTS não produziu um MP3 utilizável.');
    }
    const duration = getAudioDuration(tempFile, 'Edge TTS neural');
    fs.renameSync(tempFile, outputPath);
    const boundarySize = wordBoundariesPath && fs.existsSync(wordBoundariesPath)
      ? fs.statSync(wordBoundariesPath).size
      : 0;
    console.log('   [TTS] Provider=Edge TTS neural; voz=' + voice +
      '; rate=' + EDGE_TTS_RATE +
      '; duração=' + duration.toFixed(2) + 's' +
      (boundarySize ? '; word-boundaries=' + boundarySize + ' bytes.' : '.'));
    return duration;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const stderr = error && typeof error === 'object' && 'stderr' in error
      ? String(error.stderr || '').replace(/\s+/g, ' ').slice(-500) : '';
    throw new Error('[TTS] A única voz configurada (' + voice + ') falhou: ' + (stderr || message).slice(0, 700));
  } finally {
    for (const file of [textFile, tempFile]) if (fs.existsSync(file)) fs.unlinkSync(file);
  }
}
function loadEdgeWordBoundaries(filePath) {
  if (!filePath || !fs.existsSync(filePath)) return [];
  try {
    return fs.readFileSync(filePath, 'utf8')
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line) => JSON.parse(line))
      .filter((item) => item && item.type === 'WordBoundary');
  } catch (error) {
    console.warn('[TTS] Não foi possível ler word-boundaries; usando temporização estimada:',
      error instanceof Error ? error.message.slice(0, 240) : String(error).slice(0, 240));
    return [];
  }
}

async function combineAudioFiles(audioFiles, outputPath) {
  const existingFiles = audioFiles.filter(f => fs.existsSync(f));
  if (existingFiles.length === 0) {
    console.error('   ⚠️ No audio files to combine');
    return;
  }
  if (existingFiles.length === 1) {
    fs.copyFileSync(existingFiles[0], outputPath);
    return;
  }

  const concatList = audioFiles.map(f => `file '${f}'`).join('\n');
  const listPath = outputPath.replace('.mp3', '-list.txt');
  fs.writeFileSync(listPath, concatList);

  try {
    execSync(
      `ffmpeg -y -f concat -safe 0 -i "${listPath}" -c copy "${outputPath}"`,
      { stdio: 'pipe', timeout: 60000 }
    );
  } finally {
    if (fs.existsSync(listPath)) fs.unlinkSync(listPath);
  }
}

async function renderWithRemotion(videoData, outputPath) {
  const outputDir = path.dirname(outputPath);
  const dataPath = path.join(outputDir, 'remotion-input.json');
  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(dataPath, JSON.stringify(videoData, null, 2));

  try {
    // Remove a saída de mesmo ID e exclui resultados antigos da lista de candidatos.
    if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
    const renderedDir = path.resolve('video/out');
    const existingMp4 = new Set(
      fs.readdirSync(renderedDir).filter((name) => name.endsWith('.mp4'))
    );
    const renderStartedAt = Date.now();

    // Capturar stdout/stderr no erro permite registrar a causa real do Remotion.
    const tsxEntrypoint = path.resolve('video/node_modules/tsx/dist/cli.mjs');
    if (!fs.existsSync(tsxEntrypoint)) {
      throw new Error('tsx não encontrado em video/node_modules; execute npm ci no diretório video antes de renderizar.');
    }
    const videoProjectRoot = path.resolve(process.cwd(), 'video');
    console.log('   [Remotion] Executando no diretório do projeto para reutilizar o Chrome previamente instalado.');
    const renderOutput = await new Promise((resolve, reject) => {
      const child = spawn(
        process.execPath,
        [tsxEntrypoint, 'src/utils/renderVideo.ts', String(videoData.type || 'review'), path.resolve(dataPath)],
        {
          cwd: videoProjectRoot,
          stdio: ['ignore', 'pipe', 'pipe'],
          signal: AbortSignal.timeout(2700000),
        }
      );
      let outputTail = '';
      const collect = (target, chunk) => {
        const value = chunk.toString();
        target.write(value);
        outputTail = (outputTail + value).slice(-24000);
      };
      child.stdout.on('data', (chunk) => collect(process.stdout, chunk));
      child.stderr.on('data', (chunk) => collect(process.stderr, chunk));
      child.once('error', (error) => reject(new Error('Não foi possível iniciar o processo Remotion: ' + error.message)));
      child.once('close', (code, signal) => {
        if (code === 0) resolve(outputTail);
        else reject(new Error(
          'Processo Remotion encerrado (exit=' + code + ', signal=' + (signal || 'none') +
          '). Últimos logs:\\n' + outputTail
        ));
      });
    });
    if (String(renderOutput).trim()) {
      console.log('   [Remotion] Processo finalizado; logs transmitidos em tempo real.');
    }

    if (!fs.existsSync(renderedDir)) {
      throw new Error('Remotion finalizou sem criar o diretório de saída video/out.');
    }
    const candidates = fs.readdirSync(renderedDir)
      .filter((name) => name.endsWith('.mp4') && path.join(renderedDir, name) !== outputPath)
      .filter((name) => !existingMp4.has(name))
      .map((name) => ({
        path: path.join(renderedDir, name),
        mtime: fs.statSync(path.join(renderedDir, name)).mtimeMs,
      }))
      .filter((candidate) => candidate.mtime >= renderStartedAt - 1000)
      .sort((left, right) => right.mtime - left.mtime);

    if (!fs.existsSync(outputPath)) {
      if (candidates.length === 0) {
        throw new Error('Remotion terminou sem produzir um MP4 novo nesta execução.');
      }
      fs.renameSync(candidates[0].path, outputPath);
    }

    if (!fs.existsSync(outputPath) || fs.statSync(outputPath).size < 10000) {
      throw new Error('MP4 renderizado ausente ou pequeno demais.');
    }

    // Tamanho não prova integridade: confirme stream de vídeo, resolução e duração.
    const probeOutput = execFileSync(
      'ffprobe',
      [
        '-v', 'error',
        '-show_entries', 'format=duration:stream=codec_type,codec_name,width,height',
        '-of', 'json',
        outputPath,
      ],
      { encoding: 'utf8', stdio: 'pipe', timeout: 30000, maxBuffer: 1024 * 1024 }
    );
    const media = JSON.parse(probeOutput);
    const duration = Number(media.format?.duration);
    const videoStream = Array.isArray(media.streams)
      ? media.streams.find((stream) => stream.codec_type === 'video')
      : null;
    const width = Number(videoStream?.width || 0);
    const height = Number(videoStream?.height || 0);
    if (
      !Number.isFinite(duration) || duration <= 0 || !videoStream || !videoStream.codec_name ||
      width <= 0 || height <= 0 ||
      (videoData.type === "long" && width <= height) ||
      (videoData.type !== "long" && width >= height)
    ) {
      throw new Error('MP4 inválido: ffprobe não confirmou duração, stream e orientação compatível com o formato.');
    }
    console.log(
      '   [Remotion] MP4 validado pelo ffprobe: ' +
      duration.toFixed(2) + 's, ' + videoStream.width + 'x' + videoStream.height +
      ', codec=' + videoStream.codec_name + '.'
    );
  } finally {
    if (fs.existsSync(dataPath)) fs.unlinkSync(dataPath);
  }
}


async function renderWithPillowV3(videoData, outputPath, storyboardPath, audioPath) {
  const script = path.resolve("video/scripts/v3-pillow-renderer.py");
  const args = [script, "--storyboard", storyboardPath, "--output", outputPath];
  if (audioPath) args.push("--audio", audioPath);
  const result = execFileSync(process.env.PYTHON || "python", args, {
    cwd: process.cwd(), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
    timeout: 2700000, maxBuffer: 5 * 1024 * 1024,
  });
  if (String(result || "").trim()) console.log("[PYTHON_V3] " + String(result).trim().slice(-2500));
  if (!fs.existsSync(outputPath) || fs.statSync(outputPath).size < 10000) {
    throw new Error("[PYTHON_V3] Renderer terminou sem MP4 utilizável.");
  }
  const probe = JSON.parse(execFileSync("ffprobe", [
    "-v", "error", "-show_entries", "format=duration:stream=codec_type,codec_name,width,height,r_frame_rate",
    "-of", "json", outputPath,
  ], { encoding: "utf8", timeout: 30000, maxBuffer: 1024 * 1024 }));
  const stream = (probe.streams || []).find((item) => item.codec_type === "video");
  const expected = videoData.type === "long" ? [1920, 1080] : [1080, 1920];
  if (!stream || stream.codec_name !== "h264" || Number(stream.width) !== expected[0] ||
      Number(stream.height) !== expected[1] || stream.r_frame_rate !== "30/1" ||
      !(Number(probe.format?.duration) > 0)) {
    throw new Error("[PYTHON_V3] ffprobe rejeitou codec, resolução, FPS ou duração.");
  }
  console.log("[PYTHON_V3_MP4_VALIDATED] " + stream.width + "x" + stream.height +
    " @ " + stream.r_frame_rate + " H.264; " + Number(probe.format.duration).toFixed(2) + "s.");
}

function runV3QualityGate(videoPath, videoFormat, videoId, storyboard) {
  const validation = validateV3Storyboard(storyboard);
  if (!validation.valid) throw new Error("[V3_STORYBOARD_INVALID] " + validation.errors.join(" "));
  const safeId = safeVideoAssetId(videoId), outputDir = path.dirname(videoPath);
  const options = { cwd: process.cwd(), encoding: "utf8", timeout: 180000, maxBuffer: 4 * 1024 * 1024 };
  const artifactScript = fileURLToPath(new URL("./render-artifact-qa.mjs", import.meta.url));
  const artifactReport = path.join(outputDir, "video-" + safeId + "-v3-artifact-qa.json");
  const profile = videoFormat === "long" ? "landscape" : "shorts";
  const artifact = spawnSync(process.execPath, [artifactScript, "--input", videoPath,
    "--profile", profile, "--require-audio", "true", "--max-black-seconds", "1.2",
    "--report", artifactReport], options);
  if (artifact.error || artifact.status !== 0) {
    throw new Error("[V3_ARTIFACT_QA_FAILED] " +
      String(artifact.stderr || artifact.stdout || artifact.error?.message || artifact.status).slice(-5000));
  }
  const scenes = storyboard.beats.map((beat) => ({
    id: beat.beat_id,
    startFrame: Math.max(0, Math.round(Number(beat.start_sec || 0) * 30)),
    endFrame: Math.max(1, Math.round((Number(beat.start_sec || 0) + Number(beat.duration_sec)) * 30)),
  })).filter((scene) => scene.endFrame > scene.startFrame);
  const scenesPath = path.join(outputDir, "video-" + safeId + "-v3-scenes.json");
  const visualReport = path.join(outputDir, "video-" + safeId + "-v3-visual-qa.json");
  fs.writeFileSync(scenesPath, JSON.stringify({ fps: 30, scenes, allowRepeatedScenes: false }, null, 2));
  const visualScript = fileURLToPath(new URL("./visual-artifact-qa.mjs", import.meta.url));
  const visual = spawnSync(process.execPath, [visualScript, "--input", videoPath,
    "--scenes-json", scenesPath, "--report", visualReport], options);
  if (fs.existsSync(scenesPath)) fs.unlinkSync(scenesPath);
  if (visual.error || visual.status !== 0) {
    throw new Error("[V3_VISUAL_QA_FAILED] " +
      String(visual.stderr || visual.stdout || visual.error?.message || visual.status).slice(-5000));
  }
  console.log("[V3_QA_PASS] queue_id=" + videoId + " profile=" + profile +
    " beats=" + storyboard.beats.length + " reports=" + artifactReport + "," + visualReport);
}

function runRemotionQualityGate(videoPath, captionEntries, videoFormat, videoId, videoData = {}) {
  const safeId = safeVideoAssetId(videoId);
  const outputDir = path.dirname(videoPath);
  const beatsPath = path.join(outputDir, "video-" + safeId + "-beats.json");
  const framesDir = path.join(outputDir, "qa-" + safeId + "-frames");
  const channel = videoFormat === "long" ? "yt-landscape" : "yt-shorts";
  // The opening hook and final CTA are checked for safe-zone placement in the render,
  // while the timed scene captions are measured for reading speed and dead air.
  const captionList = Array.isArray(captionEntries) ? captionEntries : [];
  const sceneCaptions = captionList.filter((entry) => entry.segmentKind === "scene");
  const beats = (sceneCaptions.length ? sceneCaptions : captionList.slice(1, -1))
    .map((entry) => ({
      start: Number(entry.start),
      end: Number(entry.end),
      text: String(entry.text || ""),
    }))
    .filter((entry) => Number.isFinite(entry.start) && Number.isFinite(entry.end) && entry.end > entry.start && entry.text);
  fs.writeFileSync(beatsPath, JSON.stringify(beats, null, 2));

  const args = [
    "check", videoPath,
    "--beats", beatsPath,
    "--channel", channel,
    "--max-dead", "1",
    "--frames", framesDir,
    "--json",
  ];
  const options = {
    cwd: process.cwd(),
    encoding: "utf8",
    timeout: 180000,
    maxBuffer: 4 * 1024 * 1024,
    windowsHide: true,
    shell: process.platform === "win32",
  };

  let result = spawnSync(process.env.REMOTION_QA_BIN || "remotion-qa", args, options);
  if (result.error && result.error.code === "ENOENT") {
    result = spawnSync("npx", ["--yes", "remotion-qa@0.1.3", ...args], options);
  }
  if (result.error || result.status !== 0) {
    const output = [result.stdout, result.stderr]
      .filter(Boolean)
      .join("\n")
      .replace(/\s+/g, " ")
      .slice(-6500);
    throw new Error(
      "[VIDEO_QA_FAILED] " + channel + " rejeitou o render de " + videoId +
      ". O vídeo não será enviado ao YouTube. Diagnóstico: " +
      (output || (result.error ? result.error.message : "QA exit=" + result.status))
    );
  }

  const artifactQaPath = fileURLToPath(new URL("./render-artifact-qa.mjs", import.meta.url));
  const artifactReportPath = path.join(outputDir, "video-" + safeId + "-artifact-qa.json");
  const artifactProfile = videoFormat === "long" ? "landscape" : "shorts";
  const artifactResult = spawnSync(process.execPath, [
    artifactQaPath,
    "--input", videoPath,
    "--profile", artifactProfile,
    "--require-audio", "true",
    "--max-black-seconds", "1.2",
    "--report", artifactReportPath,
  ], options);
  if (artifactResult.error || artifactResult.status !== 0) {
    const artifactOutput = [artifactResult.stdout, artifactResult.stderr]
      .filter(Boolean).join("\n").replace(/\s+/g, " ").slice(-6500);
    throw new Error(
      "[VIDEO_ARTIFACT_QA_FAILED] " + channel + " bloqueou o upload de " + videoId +
      ". Diagnóstico: " + (artifactOutput || (artifactResult.error ? artifactResult.error.message : "QA exit=" + artifactResult.status))
    );
  }
  console.log("[VIDEO_ARTIFACT_QA_PASS] queue_id=" + videoId + " profile=" + artifactProfile +
    " report=" + artifactReportPath);

  const visualQaScript = fileURLToPath(new URL("./visual-artifact-qa.mjs", import.meta.url));
  const visualScenesPath = path.join(outputDir, "video-" + safeId + "-visual-scenes.json");
  const visualReportPath = path.join(outputDir, "video-" + safeId + "-visual-qa.json");
  const visualFps = Number(videoData.fps) > 0 ? Number(videoData.fps) : 30;
  const visualTotalFrames = Math.max(1, Math.round(Number(videoData.totalDuration || 0) * visualFps));
  const sceneFrames = (Array.isArray(videoData.scenes) ? videoData.scenes : [])
    .map((scene, index) => ({
      id: scene.id ?? scene.sceneId ?? "scene-" + (index + 1),
      startFrame: Number(scene.startFrame),
      endFrame: Number(scene.endFrame),
    }))
    .filter((scene) => Number.isFinite(scene.startFrame) && Number.isFinite(scene.endFrame) &&
      scene.endFrame > scene.startFrame);
  const hookFrames = Math.max(0, Math.round(Number(videoData.hookDuration || 0) * visualFps));
  if (hookFrames > visualFps) {
    sceneFrames.unshift({ id: "opening-hook", startFrame: 0, endFrame: hookFrames });
  }
  const latestSceneEnd = sceneFrames.reduce((max, scene) => Math.max(max, scene.endFrame), hookFrames);
  if (visualTotalFrames - latestSceneEnd > visualFps) {
    sceneFrames.push({ id: "closing-verdict", startFrame: latestSceneEnd, endFrame: visualTotalFrames });
  }
  const selectedStyle = [
    videoData.templateId,
    videoData.visualTemplateId,
    videoData.renderProfile,
    videoData.lemoStyleId,
    videoData.contentType,
  ].join(" ").toLowerCase();
  const allowRepeatedScenes = /(talking.?head|interview|podcast|single.?camera)/i.test(selectedStyle);
  const allowDarkScenes = /(horror|film.?noir|thriller|suspense|low.?key.?cinema|night.?sequence)/i.test(selectedStyle);
  fs.writeFileSync(visualScenesPath, JSON.stringify({
    fps: visualFps,
    scenes: sceneFrames,
    allowRepeatedScenes,
    allowDarkScenes,
  }, null, 2));
  const visualResult = spawnSync(process.execPath, [
    visualQaScript,
    "--input", videoPath,
    "--scenes-json", visualScenesPath,
    "--report", visualReportPath,
  ], options);
  if (visualResult.error || visualResult.status !== 0) {
    const visualOutput = [visualResult.stdout, visualResult.stderr]
      .filter(Boolean).join("\n").replace(/\s+/g, " ").slice(-6500);
    throw new Error(
      "[VIDEO_VISUAL_QA_FAILED] " + channel + " bloqueou o upload de " + videoId +
      ". Diagnóstico: " + (visualOutput || (visualResult.error ? visualResult.error.message : "QA exit=" + visualResult.status))
    );
  }
  console.log("[VIDEO_VISUAL_QA_PASS] queue_id=" + videoId +
    " report=" + visualReportPath + "; samples=" + sceneFrames.length);
  if (fs.existsSync(visualScenesPath)) fs.unlinkSync(visualScenesPath);

  console.log("[VIDEO_QA_PASS] queue_id=" + videoId + " channel=" + channel +
    " checks=caption-readability,dead-air,safe-zones,media-streams,resolution,fps,audio-levels,black-frames,visual-diversity,exposure");
  if (fs.existsSync(beatsPath)) fs.unlinkSync(beatsPath);
  if (fs.existsSync(framesDir)) fs.rmSync(framesDir, { recursive: true, force: true });
}

export function isResearchExpired(research, maxAgeDays = 30) {
  if (!research || typeof research !== 'object') return true;
  const fetchedAt = research.fetched_at;
  if (typeof fetchedAt !== 'string' || !fetchedAt.trim()) return true;
  const ts = Date.parse(fetchedAt);
  if (!Number.isFinite(ts)) return true;
  return (Date.now() - ts) > maxAgeDays * 24 * 60 * 60 * 1000;
}

export async function uploadToYouTube(videoPath, title, description, tags, publishAtIso) {
  const resolvedPublishAt = String(publishAtIso || '').trim() || new Date().toISOString();

  try {
    const youtube = await createYouTubeClient();

    const response = await youtube.videos.insert({
      part: ['snippet', 'status'],
      requestBody: {
        snippet: {
          title: title.slice(0, 100),
          description: description.slice(0, 5000),
          tags: tags.slice(0, 30),
          categoryId: '28',
          defaultLanguage: 'pt',
          defaultAudioLanguage: 'pt',
        },
        status: {
          privacyStatus: 'private',
          publishAt: resolvedPublishAt,
          selfDeclaredMadeForKids: false,
        },
      },
      media: {
        body: fs.createReadStream(videoPath),
      },
    });

    const videoId = response.data.id;
    if (!videoId) {
      throw new Error('A API do YouTube não retornou ID para o vídeo enviado.');
    }

    // Confirma na API que o recurso existe e está privado com publishAt agendado; não confiar apenas no upload request.
    let confirmedPrivateVideo = null;
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      const listing = await youtube.videos.list({
        part: ['id', 'status'],
        id: [videoId],
      });
      confirmedPrivateVideo = (listing.data.items || []).find(
        (item) => item.id === videoId && item.status?.privacyStatus === 'private' && item.status?.publishAt
      ) || null;
      if (confirmedPrivateVideo) break;
      if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, 2000));
    }
    if (!confirmedPrivateVideo) {
      throw new Error(
        'Upload aceito, mas a API do YouTube não confirmou o vídeo ' + videoId +
        ' com privacyStatus=private e publishAt após três consultas.'
      );
    }

    const videoUrl = 'https://youtube.com/watch?v=' + videoId;
    // A scheduled upload is private until publishAt. Defer the CTA comment;
    // the next queue cycle checks the actual YouTube visibility before posting.
    console.log('[CTA_COMMENT_DEFERRED] video_id=' + videoId +
      ' reason=scheduled_video_is_private_until_publishAt');
    console.log('   📤 YouTube confirmado como privado com publishAt=' + resolvedPublishAt + ': ' + videoUrl);
    return { videoId, videoUrl, commentPending: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('   ❌ YouTube upload failed:', message);
    throw new Error(`YouTube upload failed: ${message}`);
  }
}

async function readResponseLimited(response, maxBytes) {
  if (!response.body) {
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length > maxBytes) throw new Error("Arquivo remoto excedeu o limite permitido.");
    return buffer;
  }
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => {});
      throw new Error("Arquivo remoto excedeu o limite permitido.");
    }
    chunks.push(Buffer.from(value));
  }
  return Buffer.concat(chunks, total);
}

function safeVideoAssetId(value) {
  return String(value || "video").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80) || "video";
}

async function downloadProductImage(sourceUrl, videoId, productTitle, options = {}) {
  const tempDir = path.resolve("video/public/tmp");
  fs.mkdirSync(tempDir, { recursive: true });
  const safeId = safeVideoAssetId(videoId);
  const suffix = String(options.suffix || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32);
  const allowFallback = options.allowFallback !== false;
  try {
    const parsed = new URL(String(sourceUrl || ""));
    const host = parsed.hostname.toLowerCase();
    const privateHost =
      host === "localhost" || host.endsWith(".local") || host.endsWith(".internal") ||
      host === "metadata.google.internal" || host === "169.254.169.254" ||
      host === "127.0.0.1" || host === "0.0.0.0" ||
      /^10\./.test(host) || /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2[0-9]|3[01])\./.test(host);
    if (parsed.protocol !== "https:" || privateHost || parsed.username || parsed.password) {
      throw new Error("URL de imagem não HTTPS/pública.");
    }
    const response = await fetch(parsed.toString(), {
      headers: { "User-Agent": "VetorBlog-VideoWorker/1.0", Accept: "image/avif,image/webp,image/png,image/jpeg,*/*;q=0.5" },
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw new Error("HTTP " + response.status);
    const type = (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    const extension = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" }[type];
    if (!extension) throw new Error("Content-Type não suportado: " + type);
    if (Number(response.headers.get("content-length") || 0) > 10 * 1024 * 1024) throw new Error("Imagem acima de 10 MB.");
    const buffer = await readResponseLimited(response, 10 * 1024 * 1024);
    if (buffer.length < 1000) throw new Error("Imagem remota vazia.");
    const filename = "product-" + safeId + suffix + "." + extension;
    fs.writeFileSync(path.join(tempDir, filename), buffer);
    console.log("[MEDIA] Imagem " + (suffix ? "de galeria " : "principal ") + "baixada (" + buffer.length + " bytes).");
    return "tmp/" + filename;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (!allowFallback) {
      console.warn("[MEDIA] Imagem de galeria ignorada: " + message.slice(0, 180));
      return null;
    }
    console.warn("[MEDIA] Imagem principal indisponível; gerado cartão visual local. " + message.slice(0, 180));
    const filename = "product-" + safeId + suffix + ".svg";
    const title = escapeXml(String(productTitle || "Produto").slice(0, 72));
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 1200 900"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1d3155"/><stop offset="1" stop-color="#11141c"/></linearGradient></defs><rect width="1200" height="900" fill="url(#g)"/><circle cx="970" cy="120" r="260" fill="#55b9f2" opacity=".12"/><circle cx="120" cy="820" r="300" fill="#ff6848" opacity=".1"/><text x="600" y="410" text-anchor="middle" fill="#55b9f2" font-family="Arial,sans-serif" font-size="34" font-weight="700" letter-spacing="8">VETOR • REVIEW</text><text x="600" y="495" text-anchor="middle" fill="#f3f4f7" font-family="Arial,sans-serif" font-size="48" font-weight="700">' + title + '</text></svg>';
    fs.writeFileSync(path.join(tempDir, filename), svg, "utf8");
    return "tmp/" + filename;
  }
}

async function fetchPexelsBroll(scenes, category, videoId, videoFormat = "short") {
  const sceneList = Array.isArray(scenes) ? scenes : [];
  const alignedSources = Array(sceneList.length).fill("");
  const apiKey = (process.env.PEXELS_API_KEY || process.env.PEXELS_KEY || "").trim();
  if (!apiKey) {
    console.warn("[BROLL] PEXELS_API_KEY ausente; sem B-roll externo.");
    return alignedSources;
  }

  const seenIds = new Set();
  const tempDir = path.resolve("video/public/tmp");
  fs.mkdirSync(tempDir, { recursive: true });
  const safeId = safeVideoAssetId(videoId);
  const orientation = videoFormat === "long" ? "landscape" : "portrait";
  let downloaded = 0;

  // Uma busca por cena, com teto de cinco clipes únicos por vídeo.
  for (let sceneIndex = 0; sceneIndex < sceneList.length && downloaded < 5; sceneIndex += 1) {
    const keywords = [...new Set((Array.isArray(sceneList[sceneIndex]?.brollKeywords)
      ? sceneList[sceneIndex].brollKeywords
      : []).map(value => String(value || "").trim()).filter(value => value.length >= 3))];
    if (!keywords.length) continue;

    const query = keywords.slice(0, 2).join(" ");
    try {
      const response = await fetch(
        "https://api.pexels.com/videos/search?query=" + encodeURIComponent(query) +
          "&per_page=8&orientation=" + orientation,
        { headers: { Authorization: apiKey }, signal: AbortSignal.timeout(12000) }
      );
      if (!response.ok) {
        console.warn("[BROLL] Pexels HTTP " + response.status + " na cena " + (sceneIndex + 1));
        continue;
      }
      const payload = await response.json();
      const candidates = [];
      for (const item of (Array.isArray(payload.videos) ? payload.videos : [])) {
        if (!item || seenIds.has(String(item.id))) continue;
        const files = (Array.isArray(item.video_files) ? item.video_files : [])
          .filter(file => typeof file.link === "string" && file.link.startsWith("https://"))
          .sort((a, b) => {
            const aSize = Math.max(Number(a.width) || 0, Number(a.height) || 0);
            const bSize = Math.max(Number(b.width) || 0, Number(b.height) || 0);
            const aOrientation = orientation === "portrait"
              ? Number(Number(a.height) > Number(a.width))
              : Number(Number(a.width) > Number(a.height));
            const bOrientation = orientation === "portrait"
              ? Number(Number(b.height) > Number(b.width))
              : Number(Number(b.width) > Number(b.height));
            if (aOrientation !== bOrientation) return bOrientation - aOrientation;
            const aRank = aSize > 1280 ? 10000 + aSize : Math.abs(aSize - 1280);
            const bRank = bSize > 1280 ? 10000 + bSize : Math.abs(bSize - 1280);
            return aRank - bRank;
          });
        if (files.length) candidates.push({ id: String(item.id), url: files[0].link });
      }
      if (!candidates.length) continue;

      const selected = candidates[0];
      const clip = await fetch(selected.url, {
        headers: { "User-Agent": "VetorBlog-VideoWorker/1.0", Accept: "video/mp4,*/*;q=0.5" },
        signal: AbortSignal.timeout(16000),
      });
      if (!clip.ok) throw new Error("download HTTP " + clip.status);
      const contentType = (clip.headers.get("content-type") || "").toLowerCase();
      if (!contentType.includes("video/") && !selected.url.toLowerCase().includes(".mp4")) {
        throw new Error("Resposta não é vídeo.");
      }
      if (Number(clip.headers.get("content-length") || 0) > 12 * 1024 * 1024) {
        throw new Error("Clip acima de 12 MB.");
      }
      const buffer = await readResponseLimited(clip, 12 * 1024 * 1024);
      if (buffer.length < 20000) throw new Error("Clip incompleto.");
      const filename = "broll-" + safeId + "-scene-" + sceneIndex + ".mp4";
      fs.writeFileSync(path.join(tempDir, filename), buffer);
      alignedSources[sceneIndex] = "tmp/" + filename;
      seenIds.add(selected.id);
      downloaded += 1;
      console.log("[BROLL] Cena " + (sceneIndex + 1) + " associada a clipe único para: " + query);
    } catch (error) {
      console.warn("[BROLL] Cena " + (sceneIndex + 1) + " sem clipe de apoio: " +
        (error instanceof Error ? error.message : String(error)).slice(0, 180));
    }
  }
  console.log("[BROLL] " + downloaded + " clipes únicos associados a cenas; limite=5.");
  return alignedSources;
}
export function deriveReviewSlug(reviewUrl) {
  try {
    const pathname = new URL(String(reviewUrl || '')).pathname;
    const match = pathname.match(/^\/reviews\/([^/]+)\/?$/);
    return match ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}

async function processVideo(video) {
  console.log(`\n🎬 Processando: ${video.product_title}`);
  console.log(`   ID: ${video.id}`);
  console.log(`   Hook: ${video.script_hook}`);

  const dryRunOriginalMode = process.env.DRY_RUN === 'true' ? process.env.DRY_RUN_ORIGINAL_PUBLICATION_MODE : undefined;
  await updateVideoStatus(video.id, { status: 'processing', started_at: new Date().toISOString(), error_message: null });
  const publicAudioPath = path.resolve('video/public/tmp', `video-${video.id}.mp3`);
  const videoFormat = resolveVideoFormat(video.media_assets);
  const visualTemplateId = resolveVisualTemplate(video.media_assets, videoFormat);
  let temporaryVisualAssets = [];
  let processingStage = 'roteiro';
  console.log("   Formato: " + (videoFormat === "long" ? "vídeo longo 16:9" : "Short vertical"));

  let researchBrief = null;
  const reviewSlug = deriveReviewSlug(video.review_url);
  if (reviewSlug) {
    let research = null;
    try {
      const cached = await queueApi('getReviewResearch', { slug: reviewSlug });
      research = cached && typeof cached === 'object' ? cached.research : null;
    } catch (error) {
      console.warn('[RESEARCH] Nao foi possivel ler cache de research: ' +
        (error instanceof Error ? error.message : String(error)).slice(0, 240));
    }
    const expired = isResearchExpired(research);
    if (expired) {
      try {
        research = await researchProduct({ title: video.product_title, category: video.product_category });
        await queueApi('setReviewResearch', { slug: reviewSlug, research });
        console.log('[RESEARCH] Pesquisa gerada e cacheada para slug=' + reviewSlug);
      } catch (error) {
        const message = (error instanceof Error ? error.message : String(error)).slice(0, 500);
        console.error('[RESEARCH_FAILED] slug=' + reviewSlug + ' reason=' + message);
        await updateVideoStatus(video.id, { status: 'pending', error_message: '[RESEARCH_FAILED] ' + message, ...(dryRunOriginalMode ? { publication_mode: dryRunOriginalMode } : {}) });
        return false;
      }
    } else {
      console.log('[RESEARCH] Cache valido reutilizado para slug=' + reviewSlug);
    }
    researchBrief = research && typeof research.brief === 'string' ? research.brief : null;
  } else {
    try {
      const research = await researchProduct({ title: video.product_title, category: video.product_category });
      researchBrief = research && typeof research.brief === 'string' ? research.brief : null;
      console.log('[RESEARCH] Pesquisa independente gerada para item da Lista Social: ' + video.product_title);
    } catch (error) {
      console.warn('[RESEARCH] Pesquisa externa indisponível; seguindo com dados verificados do anúncio: ' +
        (error instanceof Error ? error.message : String(error)).slice(0, 300));
    }
  }

  try {
    let script = null;
    let productImageUrls = [];
    const siteUrl = (process.env.VETOR_SITE_URL || 'https://www.vetor.blog').replace(/\/$/, '');
    const cronSecret = process.env.CRON_SECRET;
    if (!cronSecret) throw new Error('CRON_SECRET ausente: não é possível solicitar o roteiro de produção.');
    try {
      const response = await fetch(siteUrl + '/api/cron/generate-video-script/', {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + cronSecret,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ videoId: video.id, researchBrief }),
        signal: AbortSignal.timeout(230000),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.script) {
        throw new Error('Falha na preparação do vídeo (HTTP ' + response.status + '): ' + (payload.error || 'resposta inválida'));
      }
      script = payload.script;
      productImageUrls = Array.isArray(payload.productImages) ? payload.productImages : [];
      if (!Array.isArray(script.scenes) || script.scenes.length < 5) {
        throw new Error('Roteiro retornado pela API não passou pela validação mínima de cenas.');
      }
      console.log("[MEDIA] Galeria vinculada ao produto: " + productImageUrls.length + " imagem(ns).");
    } catch (error) {
      // Use an already validated script and its stored gallery when the API is temporarily unavailable.
      try {
        const cached = JSON.parse(String(video.script_text || ""));
        if (cached?.generationVersion === 3 && cached.videoFormat === videoFormat &&
            Array.isArray(cached.scenes) && cached.scenes.length >= 6) {
          script = cached;
          productImageUrls = (Array.isArray(video.media_assets) ? video.media_assets : [])
            .filter(asset => asset?.type === "product-gallery-image" && typeof asset.url === "string")
            .map(asset => asset.url);
          console.warn("[MEDIA] API indisponível; usando roteiro validado e galeria persistida.");
        } else {
          throw error;
        }
      } catch {
        throw error;
      }
    }

    const narrationBudget = validateSpokenScriptBudget(script, videoFormat);
    if (!narrationBudget.valid) {
      throw new Error('[SCRIPT_BUDGET_FAILED] Roteiro recebido ou recuperado do cache não atende ao orçamento falado de ' +
        (videoFormat === 'long' ? '640–1.120 palavras em 8–10 cenas de 65–110 palavras' :
          '155–190 palavras em 7 cenas de 18–24 palavras') +
        '. Total=' + narrationBudget.totalWords +
        '; cenas=' + narrationBudget.sceneWordCounts.join(',') +
        '. Rejeitado antes do TTS para impedir áudio fora da duração-alvo.');
    }
    console.log('[SCRIPT_BUDGET] format=' + narrationBudget.format +
      ' totalWords=' + narrationBudget.totalWords +
      ' sceneWords=' + narrationBudget.sceneWordCounts.join(',') +
      '; roteiro aceito antes do Edge TTS.');

    processingStage = 'narração';
    console.log('   [1/4] Gerando uma narração contínua para manter ritmo e entonação naturais...');
    console.log('[TTS] Voz única=Edge TTS neural pt-BR-FranciscaNeural.');
    const audioDir = path.resolve(`/tmp/video-${video.id}`);
    fs.mkdirSync(audioDir, { recursive: true });
    const combinedAudioPath = path.join(audioDir, 'combined.mp3');
    const wordBoundariesPath = path.join(audioDir, 'combined.word-boundaries.jsonl');
    // Never read a URL aloud: Edge TTS splits it into many word boundaries, which
    // used to force the caption timeline back to a coarse per-segment estimate.
    const spokenHook = stripSpokenUrls(script.hook) || String(script.hook || '').trim();
    const spokenScenes = (Array.isArray(script.scenes) ? script.scenes : []).map((scene) => ({
      ...scene,
      text: stripSpokenUrls(scene.text) || String(scene.text || '').trim(),
    }));
    const spokenCallToAction = stripSpokenUrls(script.callToAction) ||
      'Confira os detalhes e as condições atuais no link da descrição.';
    const narrationSegments = [
      { kind: 'hook', text: spokenHook },
      ...spokenScenes.map((scene) => ({ kind: 'scene', scene, text: scene.text })),
      { kind: 'cta', text: spokenCallToAction },
    ];
    const completeNarration = narrationSegments.map((segment) => segment.text).filter(Boolean).join('\n\n');
    const rawNarrationDuration = await generateVoiceover(completeNarration, combinedAudioPath, wordBoundariesPath);
    if (!fs.existsSync(combinedAudioPath) || fs.statSync(combinedAudioPath).size < 1000) {
      throw new Error('A narração contínua não foi produzida corretamente.');
    }
    const totalDuration = normalizeNarrationLoudness(combinedAudioPath, rawNarrationDuration);
    fs.mkdirSync(path.dirname(publicAudioPath), { recursive: true });
    fs.copyFileSync(combinedAudioPath, publicAudioPath);

    // Cenas e legendas seguem as palavras realmente faladas (WordBoundary do Edge TTS), então
    // o corte visual cai junto com a fala. Quando a contagem não é 1:1 (URLs, códigos de modelo,
    // números expandidos), ancoramos as palavras conhecidas e interpolamos apenas as ausentes.
    const edgeWordBoundaries = loadEdgeWordBoundaries(wordBoundariesPath);
    let narrationTimings = buildNarrationTimings(narrationSegments, edgeWordBoundaries, totalDuration);
    if (narrationTimings) {
      console.log('[TIMING] Cenas sincronizadas pelas palavras faladas (' + edgeWordBoundaries.length + ' eventos WordBoundary).');
    } else {
      narrationTimings = buildNarrationTimings(narrationSegments, edgeWordBoundaries, totalDuration, { allowApproximate: true });
      if (narrationTimings) {
        console.warn('[TIMING] WordBoundary exato indisponível; cenas sincronizadas por âncoras aproximadas (' +
          edgeWordBoundaries.length + ' eventos WordBoundary).');
      }
    }
    if (!narrationTimings) {
      console.warn('[TIMING] WordBoundary não casou com o roteiro; usando estimativa proporcional por palavras.');
      const weights = narrationSegments.map((segment) => Math.max(1, segment.text.split(/\s+/).filter(Boolean).length));
      const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
      let accumulatedSeconds = 0;
      narrationTimings = narrationSegments.map((segment, index) => {
        const start = accumulatedSeconds;
        const duration = index === narrationSegments.length - 1
          ? Math.max(0.1, totalDuration - accumulatedSeconds)
          : totalDuration * weights[index] / totalWeight;
        accumulatedSeconds += duration;
        return { ...segment, start, end: accumulatedSeconds, duration };
      });
    }
    const hookDuration = narrationTimings[0]?.duration || Math.min(3, totalDuration);

    processingStage = 'renderização Remotion';
    console.log('   [3/4] Renderizando vídeo com Remotion (motor principal)...');
    const outputDir = path.resolve('video/out');
    if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

    const fps = 30;
    const scenesWithFrames = spokenScenes.map((scene, index) => {
      const timing = narrationTimings[index + 1];
      const startFrame = Math.max(0, Math.round((timing?.start || 0) * fps));
      const endFrame = Math.max(startFrame + 1, Math.round((timing?.end || 0) * fps));
      return { ...scene, duration: timing?.duration || scene.duration, startFrame, endFrame };
    });
    const productImageSource = await downloadProductImage(video.product_image_url, video.id, video.product_title);
    temporaryVisualAssets.push(path.resolve("video/public", productImageSource));

    const gallerySources = [];
    const seenImageUrls = new Set([String(video.product_image_url || "").trim()]);
    for (let index = 0; index < productImageUrls.length && gallerySources.length < 4; index += 1) {
      const imageUrl = String(productImageUrls[index] || "").trim();
      if (!imageUrl || seenImageUrls.has(imageUrl)) continue;
      seenImageUrls.add(imageUrl);
      const localPath = await downloadProductImage(
        imageUrl, video.id, video.product_title,
        { suffix: "-gallery-" + (gallerySources.length + 1), allowFallback: false }
      );
      if (localPath) {
        gallerySources.push(localPath);
        temporaryVisualAssets.push(path.resolve("video/public", localPath));
      }
    }
    const productImages = [productImageSource, ...gallerySources].slice(0, 5);
    console.log("[MEDIA] Produto usa " + productImages.length + " imagem(ns) reais no storyboard.");

    const brollVideos = await fetchPexelsBroll(script.scenes, video.product_category, video.id, videoFormat);
    temporaryVisualAssets.push(...brollVideos.filter(Boolean).map(source => path.resolve("video/public", source)));

    const lemoStyleId = resolveLemoStyleIdFromAssets(video.media_assets, script.lemoStyleId || "");
    const visualTemplate = resolveVetorVisualTemplate({
      mediaAssets: video.media_assets,
      videoData: { title: video.product_title, category: video.product_category, scenes: script.scenes },
      script,
    });
    console.log("[VISUAL_TEMPLATE] " + visualTemplate.id + " (" + visualTemplate.selection + "); motion=" +
      visualTemplate.motion + "; transition=" + visualTemplate.transition + ". Remotion permanece como motor padrão.");

    // Visual direction is selected per narrative scene, not once for the whole video.
    // A manual style remains the lead language, while supporting techniques can still
    // be mixed to make each scene serve its own storytelling purpose.
    const modelMarker = Array.isArray(video.media_assets)
      ? video.media_assets.find((asset) => asset && ["product_model_3d", "gltf_model", "3d_model"].includes(asset.type))
      : null;
    const modelUrlCandidate = modelMarker?.url || modelMarker?.src || video.product_model_url || video.product_3d_url;
    const modelAssetInspection = await verifyProductModelAssetIntegrity({
      ...(modelMarker && typeof modelMarker === "object" ? modelMarker : {}),
      url: modelUrlCandidate,
    });
    // Never hand an unreviewed GLB to the product stage: the URL alone is not
    // proof that the mesh matches the exact SKU in the listing.
    let productModelUrl;
    if (modelAssetInspection.verified && Buffer.isBuffer(modelAssetInspection.modelBytes)) {
      // Reuse the already-verified bytes as a Remotion static asset. This avoids
      // downloading the same GLB from Supabase a second time during composition.
      const modelDirectory = path.resolve("video/public/tmp");
      fs.mkdirSync(modelDirectory, { recursive: true });
      const modelFileName = "product-model-" + safeVideoAssetId(video.id) + ".glb";
      const modelFilePath = path.join(modelDirectory, modelFileName);
      fs.writeFileSync(modelFilePath, modelAssetInspection.modelBytes);
      temporaryVisualAssets.push(modelFilePath);
      productModelUrl = "/tmp/" + modelFileName;
      console.log("[PRODUCT_3D] GLB conferido por SHA-256 e armazenado localmente para o render (" +
        modelAssetInspection.bytes + " bytes).");
    }
    if (modelAssetInspection.available && !modelAssetInspection.verified) {
      console.warn("[PRODUCT_3D] GLB ignorado como modelo fiel: " + modelAssetInspection.reason);
    }
    const shotcraftMarker = Array.isArray(video.media_assets)
      ? video.media_assets.find((asset) => asset && asset.type === "shotcraft_recipe")
      : null;
    const manualShotcraftRecipeId = shotcraftMarker?.recipeId || shotcraftMarker?.style || script.shotcraftRecipeId || null;

    const visualSequence = planVetorSceneMixes({
      scenes: scenesWithFrames,
      title: video.product_title,
      category: video.product_category,
      manualTemplateId: visualTemplate.selection === "manual" ? visualTemplate.id : null,
      hasProductGallery: productImages.length > 1,
      hasBroll: scenesWithFrames.map((_, sceneIndex) => Boolean(brollVideos[sceneIndex])),
      verified3DModel: modelAssetInspection.verified ? modelAssetInspection : null,
      hasUnverified3DModel: modelAssetInspection.available && !modelAssetInspection.verified,
      manualShotcraftRecipeId,
    });
    const scenesWithVisualDirection = scenesWithFrames.map((scene, index) => ({
      ...scene,
      creativeDirection: visualSequence[index],
    }));
    const openingCreativeDirection = planVetorSceneMixes({
      scenes: [{ id: "opening-hook", text: spokenHook, visualCue: "Hook de impacto" }],
      title: video.product_title,
      category: video.product_category,
      hasProductGallery: productImages.length > 1,
      hasBroll: brollVideos.some(Boolean),
      verified3DModel: modelAssetInspection.verified ? modelAssetInspection : null,
      hasUnverified3DModel: modelAssetInspection.available && !modelAssetInspection.verified,
      manualShotcraftRecipeId,
    })[0];
    const closingCreativeDirection = planVetorSceneMixes({
      scenes: [{ id: "closing-verdict", text: spokenCallToAction, visualCue: "Veredito final" }],
      title: video.product_title,
      category: video.product_category,
      hasProductGallery: productImages.length > 1,
      hasBroll: brollVideos.some(Boolean),
      verified3DModel: modelAssetInspection.verified ? modelAssetInspection : null,
      hasUnverified3DModel: modelAssetInspection.available && !modelAssetInspection.verified,
      manualShotcraftRecipeId,
    })[0];
    console.log("[VISUAL_DIRECTOR] " + visualSequence.map((plan, index) =>
      "cena-" + (index + 1) + "=" + plan.templateIds.join("+") + "/" + plan.transitionIn
    ).join(" | "));
    console.log("[SCENE_RENDERER] " + visualSequence.map((plan, index) => "cena-" + (index + 1) + "=" + plan.renderPlan.renderer + "/" + plan.renderPlan.shotType + "/" + plan.renderPlan.cameraMove + (plan.renderPlan.fallbackReason ? " [fallback]" : "")).join(" | "));
    console.log("[SHOTCRAFT] " + visualSequence.map((plan, index) => "cena-" + (index + 1) + "=" + plan.shotcraftRecipeId + "/" + plan.shotcraftRecipeSelection).join(" | "));
    console.log("[VISUAL_DIRECTOR] abertura=" + openingCreativeDirection.templateIds.join("+") +
      "; encerramento=" + closingCreativeDirection.templateIds.join("+"));

    const videoData = {
      type: videoFormat === "long" ? "long" : "review",
      templateId: visualTemplateId || (/\/comparativos\//i.test(String(video.review_url || "")) ? "comparison-editorial" : (videoFormat === "long" ? "product-editorial" : "shorts-retention")),
      visualTemplateId: visualTemplate.id,
      visualTemplateName: visualTemplate.name,
      visualTemplateMotion: visualTemplate.motion,
      visualTemplateTransition: visualTemplate.transition,
      lemoStyleId,
      visualTemplateCues: visualTemplate.visualCues,
      openingCreativeDirection,
      closingCreativeDirection,
      title: video.product_title,
      productModelUrl,
      imageUrl: productImageSource,
      score: Number.isFinite(Number(script.score)) && Number(script.score) > 0 && Number(script.score) <= 10 ? Number(script.score) : 0,
      category: video.product_category,
      hook: spokenHook,
      scenes: scenesWithVisualDirection,
      callToAction: spokenCallToAction,
      audioUrl: `tmp/video-${video.id}.mp3`,
      hookDuration,
      subtitleEntries: (() => {
        const wordBoundaries = edgeWordBoundaries;
        const captionOptions = {
          maxWords: videoFormat === "long" ? 9 : 10,
          maxLineChars: videoFormat === "long" ? 48 : 34,
        };
        const exactTimed = buildTimedCaptionEntries(narrationSegments, wordBoundaries, captionOptions);
        if (exactTimed) {
          console.log("[CAPTIONS] Sincronização exata com " + wordBoundaries.length + " eventos WordBoundary do Edge TTS.");
          return exactTimed;
        }
        const approximateTimed = buildTimedCaptionEntries(narrationSegments, wordBoundaries, {
          ...captionOptions,
          allowApproximate: true,
        });
        if (approximateTimed) {
          console.warn("[CAPTIONS] WordBoundary exato indisponível; legendas sincronizadas por âncoras aproximadas (" +
            wordBoundaries.length + " eventos).");
          return approximateTimed;
        }
        console.warn("[CAPTIONS] Edge TTS não retornou palavras utilizáveis; fallback de temporização por segmento.");
        return buildCaptionEntries(narrationTimings, videoFormat === "long" ? 9 : 10, { maxLineChars: videoFormat === "long" ? 48 : 34 });
      })(),
      productImages,
      brollVideos,
      totalDuration,
      fps,
      visualStyle: script.visualStyle || script.motionStyle || "",
      renderProfile: script.renderProfile || "",
    };

    const v3Storyboard = compileV3Storyboard({
      formatMode: videoFormat === "long" ? "long_form" : "shorts",
      category: video.product_category,
      title: video.product_title,
      seed: String(video.id),
      hook: spokenHook,
      totalDuration,
      segments: narrationTimings.map((timing) => ({
        kind: timing.kind || "scene",
        text: timing.text || "",
        start: Number(timing.start),
        end: Number(timing.end),
        backgroundAsset: path.resolve("video/public", productImageSource),
      })),
    });
    const v3Validation = validateV3Storyboard(v3Storyboard);
    if (!v3Validation.valid) throw new Error("[V3_STORYBOARD_INVALID] " + v3Validation.errors.join(" "));
    const v3StoryboardPath = path.join(outputDir,
      "video-" + safeVideoAssetId(video.id) + "-storyboard-v3.json");
    fs.writeFileSync(v3StoryboardPath, JSON.stringify(v3Storyboard, null, 2) + "\n");
    videoData.v3Storyboard = v3Storyboard;
    console.log("[V3_STORYBOARD_COMPILED] format=" + v3Storyboard.meta.format_mode +
      " beats=" + v3Storyboard.beats.length + " file=" + v3StoryboardPath);

    const videoFileName = "video-" + video.id + ".mp4";
    const videoPath = path.join(outputDir, videoFileName);
    const selection = resolveRenderEngine({
      mediaAssets: video.media_assets,
      videoData,
      defaultEngine: process.env.VIDEO_RENDER_ENGINE || "auto",
    });
    await updateVideoStatus(video.id, {
      media_assets: withRenderEngineSelection(video.media_assets, selection),
    });
    const renderEngine = selection.engine;
    console.log("[RENDER_ENGINE] pedido=" + selection.requestedEngine +
      " selecionado=" + renderEngine + " modo=" + selection.mode +
      " motivo=" + selection.reason);

    if (renderEngine === "python-pillow-v3") {
      processingStage = "renderização determinística Pillow V3";
      await renderWithPillowV3(videoData, videoPath, v3StoryboardPath, combinedAudioPath);
    } else if (renderEngine === "hyperframes") {
      try {
        await renderWithHyperFrames({ ...videoData, id: video.id }, videoPath);
      } catch (hyperframesError) {
        if (!shouldFallbackToRemotion(selection, process.env.HYPERFRAMES_REMOTION_FALLBACK)) throw hyperframesError;
        console.warn("[RENDER_FALLBACK] HyperFrames falhou; usando Remotion como contingência. " +
          (hyperframesError instanceof Error ? hyperframesError.message : String(hyperframesError)).slice(0, 1200));
        processingStage = "renderização Remotion (fallback HyperFrames)";
        await renderWithRemotion(videoData, videoPath);
      }
    } else if (renderEngine === "lemo-opuscar") {
      try {
        processingStage = "renderização Lemo-Opuscar";
        const audioPath = path.resolve("video/public/tmp", "video-" + video.id + ".mp3");
        await renderWithLemoOpuscar({ ...videoData, id: video.id }, videoPath, audioPath);
      } catch (lemoError) {
        if (!shouldFallbackToRemotion(selection, process.env.LEMO_REMOTION_FALLBACK)) throw lemoError;
        console.warn("[RENDER_FALLBACK] Lemo-Opuscar falhou; usando Remotion como contingência. " +
          (lemoError instanceof Error ? lemoError.message : String(lemoError)).slice(0, 1400));
        processingStage = "renderização Remotion (fallback Lemo-Opuscar)";
        await renderWithRemotion(videoData, videoPath);
      }
    } else if (renderEngine === "remotion") {
      processingStage = "renderização Remotion";
      await renderWithRemotion(videoData, videoPath);
    } else {
      throw new Error("Motor de renderização inválido: " + renderEngine);
    }
    processingStage = "controle de qualidade do vídeo";
    if (renderEngine === "python-pillow-v3") {
      runV3QualityGate(videoPath, videoFormat, video.id, v3Storyboard);
    } else {
      runRemotionQualityGate(videoPath, videoData.subtitleEntries, videoFormat, video.id, videoData);
    }

    // Queue-linked QA mode: render and validate the real queued item, but never
    // contact YouTube or reserve a publication slot. Restore it to pending so a
    // later authorized publishing run can process it normally.
    if (process.env.DRY_RUN === 'true') {
      processingStage = 'finalização do dry-run';
      const stat = fs.statSync(videoPath);
      if (stat.size < 10000) throw new Error('[DRY_RUN] MP4 final ausente ou inválido.');
      const originalPublicationMode = process.env.DRY_RUN_ORIGINAL_PUBLICATION_MODE;
      if (originalPublicationMode !== 'automatic' && originalPublicationMode !== 'manual') {
        throw new Error('[DRY_RUN] publication_mode original ausente ou inválido; recusando restaurar a fila com estado incorreto.');
      }
      await updateVideoStatus(video.id, {
        status: 'pending',
        error_message: null,
        publish_at: null,
        publication_mode: originalPublicationMode,
      });
      console.log('[DRY_RUN_RENDER_CONFIRMED] queue_id=' + video.id +
        ' mp4=' + videoPath + ' bytes=' + stat.size +
        ' format=' + videoFormat + ' storyboard=' + (v3StoryboardPath || 'not-applicable'));
      if (fs.existsSync(audioDir)) fs.rmSync(audioDir, { recursive: true });
      if (fs.existsSync(publicAudioPath)) fs.unlinkSync(publicAudioPath);
      for (const assetPath of temporaryVisualAssets) if (fs.existsSync(assetPath)) fs.unlinkSync(assetPath);
      return true;
    }

    processingStage = 'upload YouTube';
    console.log('   [4/4] Upload para YouTube...');

    const reviewUrl = (typeof video.review_url === 'string' && video.review_url.startsWith('https://'))
      ? video.review_url
      : '';
    const trendMarker = Array.isArray(video.media_assets)
      ? video.media_assets.find((asset) => asset && asset.type === 'trend-topic')
      : null;
    const trendSources = Array.isArray(script.trendSources)
      ? script.trendSources
      : Array.isArray(trendMarker?.news) ? trendMarker.news : [];
    const purchaseUrl = video.shortened_affiliate_url || video.affiliate_url;
    if (!purchaseUrl || !/^https:\/\//i.test(String(purchaseUrl))) {
      throw new Error('Link de compra/afiliado ausente ou inválido; upload bloqueado.');
    }

    const ytTitle = buildVideoTitle({
      format: videoFormat,
      productTitle: video.product_title,
      hook: spokenHook,
      contentType: script.contentType,
      topicTitle: script.topicTitle,
    });
    const chapters = videoFormat === "long"
      ? [
          { time: 0, title: "Introdução e decisão de compra" },
          ...script.scenes.map((scene, index) => ({
            time: narrationTimings[index + 1]?.start ?? 0,
            title: String(scene.visualCue || ("Ponto " + (index + 1))).replace(/[.!?]+$/, ""),
          })),
        ]
      : [];
    const ytDescription = buildVideoDescription({
      format: videoFormat,
      contentType: script.contentType,
      topicTitle: script.topicTitle,
      trendSources,
      topicalTags: script.tags,
      productTitle: video.product_title,
      category: video.product_category,
      purchaseUrl,
      reviewUrl,
      hook: spokenHook,
      highlights: spokenScenes.map((scene) => scene.text),
      callToAction: spokenCallToAction,
      chapters,
    });
    const topicalTags = Array.isArray(script.tags) ? script.tags.map(String).filter(Boolean) : [];
    const terms = `${script.topicTitle || ""} ${topicalTags.join(" ")} ${video.product_title} ${video.product_category} review análise vale a pena comprar desconto preço 2026`
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .split(/[^a-z0-9]+/)
      .filter(term => term.length >= 3);
    const ytTags = [...new Set([
      'review', 'análise de produto', 'vale a pena', 'custo-benefício',
      'tecnologia', 'Vetor Blog', '2026',
      ...(videoFormat === "long" ? ["análise completa", "guia de compra"] : ["Shorts", "shorts de tecnologia"]),
      video.product_category,
      ...topicalTags,
      ...terms,
    ])].filter(Boolean).slice(0, 30);

    const existingReservation = Date.parse(String(video.publish_at || ''));
    let publishAtIso;
    if (Number.isFinite(existingReservation) && existingReservation > Date.now() + 60_000) {
      publishAtIso = new Date(existingReservation).toISOString();
      console.log('[PUBLISH_SLOT] queue_id=' + video.id + ' reused reserved publishAt=' + publishAtIso);
    } else {
      const usedPublishAts = await (async () => {
        try {
          const result = await queueApi('publishSlots');
          return Array.isArray(result.publish_at) ? result.publish_at : [];
        } catch (error) {
          throw new Error('[PUBLISH_SLOT] Não foi possível consultar reservas existentes com segurança: ' +
            (error instanceof Error ? error.message : String(error)));
        }
      })();
      publishAtIso = computePublishSlot(usedPublishAts);
      await updateVideoStatus(video.id, { publish_at: publishAtIso });
      console.log('[PUBLISH_SLOT] queue_id=' + video.id + ' newly allocated publishAt=' + publishAtIso);
    }

    const ytResult = await uploadToYouTube(videoPath, ytTitle, ytDescription, ytTags, publishAtIso);
    if (!ytResult?.videoId || !ytResult?.videoUrl) {
      throw new Error('O YouTube não confirmou a criação do vídeo; item não marcado como concluído.');
    }

    const updates = {
      status: 'completed',
      video_url: `${siteUrl}/videos/${videoFileName}`,
      voiceover_url: combinedAudioPath,
      voiceover_duration: totalDuration,
      completed_at: new Date().toISOString(),
      youtube_video_id: ytResult.videoId,
      youtube_url: ytResult.videoUrl,
      error_message: ytResult.commentPending
        ? '[CTA_COMMENT_PENDING] Aguardando o vídeo ficar público; o comentário será publicado automaticamente após a confirmação da visibilidade.'
        : null,
    };

    await updateVideoStatus(video.id, updates);
    console.log('[UPLOAD_CONFIRMED_THIS_RUN] queue_id=' + video.id + ' youtube_url=' + ytResult.videoUrl);
    console.log(`   ✅ Vídeo concluído: ${video.product_title}`);
    if (reviewUrl) console.log(`   📝 Review: ${reviewUrl}`);
    else console.log('   🛒 Vídeo independente da review editorial; origem: Lista Social do Mercado Livre.');
    console.log(`   🛒 Compra: ${purchaseUrl}`);
    console.log(`   📺 YouTube: ${ytResult.videoUrl}`);
    if (ytResult.commentPending) {
      console.log('   💬 Comentário CTA aguardando a publicação pública do vídeo; será inserido no próximo ciclo.');
    }

    if (fs.existsSync(audioDir)) fs.rmSync(audioDir, { recursive: true });
    if (fs.existsSync(publicAudioPath)) fs.unlinkSync(publicAudioPath);
    for (const assetPath of temporaryVisualAssets) if (fs.existsSync(assetPath)) fs.unlinkSync(assetPath);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error || 'Unknown error');
    const details = error && typeof error === 'object' ? error : {};
    const stderr = details.stderr ? String(details.stderr).slice(-1800) : '';
    const stdout = details.stdout ? String(details.stdout).slice(-1000) : '';
    const commandValue = details.command || details.cmd;
    const command = commandValue ? String(commandValue).slice(0, 500) : '';
    const diagnostic = [`Etapa: ${processingStage}`, message, command ? `Comando: ${command}` : '', stderr ? `stderr: ${stderr}` : '', stdout ? `stdout: ${stdout}` : ''].filter(Boolean).join(' | ').slice(0, 4000);
    console.error(`   ❌ Erro na etapa [${processingStage}]: ${message}`);
    if (stderr) console.error(`   [diagnóstico stderr] ${stderr}`);
    if (stdout) console.error(`   [diagnóstico stdout] ${stdout}`);
    await updateVideoStatus(video.id, {
      status: 'failed',
      error_message: diagnostic,
      ...(dryRunOriginalMode ? { publication_mode: dryRunOriginalMode } : {}),
    });
    if (fs.existsSync(publicAudioPath)) fs.unlinkSync(publicAudioPath);
    const failedAudioDir = path.resolve(`/tmp/video-${video.id}`);
    if (fs.existsSync(failedAudioDir)) fs.rmSync(failedAudioDir, { recursive: true, force: true });
    for (const assetPath of temporaryVisualAssets) if (fs.existsSync(assetPath)) fs.unlinkSync(assetPath);
    return false;
  }
  return true;
}


async function main() {
  console.log('🎬 Iniciando processamento de vídeos...');
  console.log(`   Timestamp: ${new Date().toISOString()}`);
  console.log('[TTS] Voz única=Edge TTS neural pt-BR-FranciscaNeural.');

  // Test mode generates a short local sample and exits before touching the queue, Supabase or YouTube.
  if (process.env.TTS_SMOKE_TEST === 'true') {
    const smokePath = path.join('/tmp', 'vetor-tts-smoke-' + process.pid + '.mp3');
    try {
      const duration = await generateVoiceover(
        'Olá! Este é um teste de voz neural em português brasileiro para os vídeos do Vetor Blog.',
        smokePath
      );
      if (!fs.existsSync(smokePath) || fs.statSync(smokePath).size < 1000) {
        throw new Error('[TTS_SMOKE_TEST] Edge TTS não produziu um MP3 válido.');
      }
      console.log('[TTS_SMOKE_TEST] Edge TTS pt-BR-FranciscaNeural validado; duração=' + duration.toFixed(2) + 's. Nenhum vídeo foi publicado.');
    } finally {
      if (fs.existsSync(smokePath)) fs.unlinkSync(smokePath);
    }
    return;
  }
  // A single non-matrix job retries comments, avoiding concurrent duplicate comment inserts.
  if (process.env.CTA_COMMENTS_ONLY === 'true') {
    await retryPendingCtaComments();
    console.log('[CTA_COMMENT_RETRY_ONLY] Completed without touching the video queue.');
    return;
  }

  // A queue-linked dry run is restricted to one explicitly selected manual item.
  // It does not require YouTube OAuth and cannot upload or consume scheduled quota.
  const dryRun = process.env.DRY_RUN === 'true';
  const manualRun = process.env.MANUAL_RUN === 'true';
  const videoId = process.env.VIDEO_ID;
  if (dryRun && (!manualRun || !videoId)) {
    throw new Error('[DRY_RUN] Exige MANUAL_RUN=true e VIDEO_ID explícito; lote automático é proibido.');
  }
  if (dryRun && !['automatic', 'manual'].includes(process.env.DRY_RUN_ORIGINAL_PUBLICATION_MODE || '')) {
    throw new Error('[DRY_RUN] Exige publication_mode original válido para restaurar a fila sem alterar a programação.');
  }

  // Check auth and retry comments only for real publishing runs.
  if (!dryRun) {
    await verifyYouTubeOAuth();
    if (process.env.SKIP_PENDING_CTA_RETRY !== 'true') await retryPendingCtaComments();
  }

  const publicationFormat = process.env.PUBLICATION_FORMAT === 'short' ? 'short' : 'long';
  const quota = await queueApi('quota', { format: publicationFormat });
  if (!manualRun && Number(quota.remaining) <= 0) {
    console.log(`Limite automático diário atingido: ${quota.completedToday}/${quota.dailyLimit} publicações automáticas no horário de São Paulo. Execução encerrada sem reivindicar itens.`);
    return;
  }
  if (manualRun) {
    console.log(`[MANUAL_RUN] Execução manual autorizada; não consome a cota automática de ${quota.dailyLimit}/dia para o formato ${publicationFormat}. Limite deste lote: 5 vídeos. Publicações automáticas hoje: ${quota.completedToday}/${quota.dailyLimit}.`);
  }

  if (manualRun && videoId) {
    const manualSelection = await queueApi('markManual', { videoId });
    if (!manualSelection.success) {
      throw new Error('Não foi possível separar o item manual da cota automática: ' + String(manualSelection.error || 'falha desconhecida'));
    }
    console.log('[MANUAL_RUN] Item individual marcado como manual; impacto na cota automática: zero.');
  }
  const requestedLimit = videoId
    ? 1
    : Math.min(Math.max(Number(process.env.MAX_VIDEOS || 1), 1), 10, manualRun ? 10 : Number(quota.remaining));
  // Recover only render-timeout failures that definitely did not upload to YouTube.
  if (!videoId && requestedLimit > 0) {
    const remotionRecovery = await queueApi('retryRemotionTimeouts', { limit: requestedLimit });
    if (Number(remotionRecovery.retried) > 0) {
      console.log('[QUEUE_RECOVERY] Recolocados ' + Number(remotionRecovery.retried) + ' vídeo(s) que falharam por timeout no Remotion.');
    }

    const safeFailedRecovery = await queueApi('retrySafeFailed', { limit: requestedLimit });
    if (Number(safeFailedRecovery.retried) > 0) {
      console.log('[QUEUE_RECOVERY] Recolocados ' + Number(safeFailedRecovery.retried) +
        ' vídeo(s) com falha antiga, sem upload no YouTube e com links/imagens seguros.');
    }

    // Restore TTS quota failures from the retired provider as before.
    const restored = await queueApi('retryQuotaFailures', { limit: requestedLimit });
    if (Number(restored.retried) > 0) {
      console.log('[QUEUE_RECOVERY] Recolocados ' + Number(restored.retried) + ' vídeo(s) que falharam por quota_exceeded.');
    }
  }

  let failures = 0;
  let processedCount = 0;
  if (videoId) {
    const video = await getVideoById(videoId);
    if (!video) throw new Error(`Vídeo ${videoId} não encontrado na fila autenticada do Supabase conectado ao Vetor.`);
    if (video.status === 'completed' && video.youtube_url) {
      console.log(`Vídeo ${videoId} já foi publicado; evitando upload duplicado. Comentários pendentes são tratados separadamente.`);
      return;
    }
    const claimedVideo = await claimVideo(video.id, manualRun, publicationFormat);
    if (!claimedVideo) {
      console.log('[QUEUE_CLAIM_SKIPPED] queue_id=' + video.id + ' já foi reivindicado, deixou de estar pendente ou já possui upload.');
      return;
    }
    processedCount += 1;
    if (!(await processVideo(claimedVideo))) failures += 1;
  } else {
    const limit = requestedLimit;
    let videos = await getPendingVideos(limit, manualRun);

    if (videos.length < limit && limit > 0) {
      const slotsNeeded = limit - videos.length;
      console.log('Fila abaixo do lote solicitado (' + videos.length + '/' + limit + '); completando diretamente com produtos elegíveis da Lista Social do Mercado Livre.');
      let queuedFromSocialList = 0;
      try {
        const refill = await queueApi('queueFromSocialList', { limit: slotsNeeded, manualOverride: manualRun });
        queuedFromSocialList = Math.min(slotsNeeded, Math.max(0, Number(refill.queued) || 0));
        console.log(`Reposição independente da fila: ${queuedFromSocialList} vídeo(s) longo(s) da Lista Social adicionado(s).`);
      } catch (error) {
        console.warn('[QUEUE_REFILL] Não foi possível adicionar reviews: ' +
          (error instanceof Error ? error.message : String(error)));
      }
      videos = await getPendingVideos(limit, manualRun);
      if (videos.length < limit) {
        const catalogSlots = limit - videos.length;
        try {
          console.log('[QUEUE_REFILL] Lista Social insuficiente; tentando catálogo verificado de produtos (' + catalogSlots + ' vaga(s)).');
          const catalog = await queueApi('queueFromProductCatalog', { limit: catalogSlots, format: publicationFormat, manualOverride: manualRun });
          console.log('[QUEUE_REFILL] Catálogo verificado adicionou ' + Number(catalog.queued || 0) + ' vídeo(s).');
          videos = await getPendingVideos(limit, manualRun);
        } catch (error) {
          console.warn('[QUEUE_REFILL] Fallback do catálogo indisponível: ' +
            (error instanceof Error ? error.message : String(error)));
        }
      }
    }

    console.log(`   ${videos.length} vídeos pendentes encontrados (limite: ${limit}; cota automática restante: ${quota.remaining})`);
    for (const video of videos) {
      const claimedVideo = await claimVideo(video.id, manualRun, publicationFormat);
      if (!claimedVideo) {
        console.log('[QUEUE_CLAIM_SKIPPED] queue_id=' + video.id + ' já foi reivindicado por outro worker.');
        continue;
      }
      processedCount += 1;
      if (!(await processVideo(claimedVideo))) failures += 1;
    }
  }
  if (failures > 0) {
    console.error(`[video-worker] ${failures} vídeo(s) falharam. Confira error_message no Supabase.`);
    process.exitCode = 1;
  } else if (processedCount === 0) {
    console.error('\n[NO_UPLOADS_THIS_RUN] Nenhum vídeo foi processado; encerrando com erro para não sinalizar sucesso sem upload.');
    process.exitCode = 2;
  } else if (dryRun) {
    console.log(`\n[DRY_RUN_COMPLETED] ${processedCount} vídeo(s) renderizado(s) e aprovado(s) no QA; nenhum upload foi realizado.`);
  } else {
    console.log(`\n✅ Processamento concluído sem falhas: ${processedCount} vídeo(s) processado(s); confira as URLs de upload registradas acima.`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}
