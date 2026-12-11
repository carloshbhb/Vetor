import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bundle } from '@remotion/bundler';
import { ensureBrowser, getCompositions, renderMedia, selectComposition } from '@remotion/renderer';

type JsonObject = Record<string, unknown>;
const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, '..');
const entryPoint = path.join(projectRoot, 'src/Root.tsx');
const outputRoot = path.join(projectRoot, 'out');
const args = process.argv.slice(2);

function arg(name: string, fallback?: string): string | undefined {
  const index = args.indexOf('--' + name);
  if (index < 0) return fallback;
  const value = args[index + 1];
  if (!value || value.startsWith('--')) return fallback;
  return value;
}
function fail(message: string): never {
  console.error('[template-runtime] ' + message);
  process.exit(1);
}
function readProps(file?: string): JsonObject {
  if (!file) return {};
  const absolute = path.resolve(process.cwd(), file);
  if (!fs.existsSync(absolute)) fail('Arquivo de props não encontrado: ' + absolute);
  const parsed: unknown = JSON.parse(fs.readFileSync(absolute, 'utf8'));
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) fail('Props devem ser um objeto JSON.');
  return parsed as JsonObject;
}
function safeName(value: string): string {
  return value.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 100) || 'remotion-video';
}
async function main() {
  if (!fs.existsSync(entryPoint)) fail('Entry point Remotion não encontrado: ' + entryPoint);
  const props = readProps(arg('props'));
  const browserExecutable = process.env.REMOTION_CHROME_PATH || null;
  const chromeMode = process.env.REMOTION_CHROME_MODE === 'chrome-for-testing' ? 'chrome-for-testing' : undefined;
  await ensureBrowser({ logLevel: 'error' });
  fs.mkdirSync(outputRoot, { recursive: true });
  const bundleDir = path.join(outputRoot, '.universal-template-bundle');
  console.log('[template-runtime] Bundling Remotion Root...');
  await bundle({ entryPoint, outDir: bundleDir, publicDir: path.join(projectRoot, 'public') });

  const compositions = await getCompositions({ serveUrl: bundleDir, inputProps: props, browserExecutable, chromeMode });
  const requestedId = arg('template');
  if (args.includes('--list')) {
    console.log(JSON.stringify(compositions.map((item) => ({
      id: item.id, width: item.width, height: item.height, fps: item.fps,
      durationInFrames: item.durationInFrames, durationSeconds: item.durationInFrames / item.fps,
    })), null, 2));
    return;
  }
  if (!requestedId) fail('Informe --template <composition-id> ou --list.');
  const composition = compositions.find((item) => item.id === requestedId);
  if (!composition) {
    console.error('Templates disponíveis: ' + compositions.map((item) => item.id).join(', '));
    fail('Template "' + requestedId + '" não está registrado em src/Root.tsx.');
  }

  const selected = await selectComposition({
    serveUrl: bundleDir, id: requestedId, inputProps: props, browserExecutable, chromeMode,
  });
  const requestedOutput = arg('out', path.join(outputRoot, safeName(requestedId) + '.mp4'))!;
  const output = path.resolve(process.cwd(), requestedOutput);
  fs.mkdirSync(path.dirname(output), { recursive: true });
  console.log('[template-runtime] Render: ' + selected.id + ' | ' + selected.width + 'x' + selected.height +
    ' | ' + selected.fps + 'fps | ' + selected.durationInFrames + ' frames');
  await renderMedia({
    composition: selected, serveUrl: bundleDir, codec: 'h264', outputLocation: output,
    inputProps: props, browserExecutable, chromeMode, crf: 18, pixelFormat: 'yuv420p',
    colorSpace: 'bt709', x264Preset: 'fast', audioBitrate: '192k',
    concurrency: Math.max(1, Number(process.env.REMOTION_CONCURRENCY) || 2),
    timeoutInMilliseconds: 120000,
  });
  console.log('[template-runtime] Render concluído: ' + output);
}
main().catch((error) => fail(error instanceof Error ? error.stack || error.message : String(error)));
