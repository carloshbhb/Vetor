import { useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { continueRender, delayRender } from 'remotion';
import * as THREE from 'three';

/*
 * Canvas-drawn textures (signs, screens, labels).
 * - Cached by key, so the same texture is reused across frames and scenes (no per-frame rebuilds, no GPU memory growth).
 * - Uploaded to the GPU immediately (gl.initTexture), so a frame is never captured before its texture arrives.
 * - Never drawn before the font is ready, so text cannot flip between fonts from frame to frame.
 */

const cache = new Map<string, THREE.CanvasTexture>();
const MAX = 400;

let fontHandle: number | null = null;
const fontReady = () => typeof document !== 'undefined' && document.fonts.check('800 40px Montserrat');
const waitForFont = () => {
  if (fontReady() || fontHandle !== null || typeof document === 'undefined') return;
  fontHandle = delayRender('Waiting for Montserrat before drawing textures');
  const done = () => {
    if (fontHandle !== null) continueRender(fontHandle);
    fontHandle = null;
  };
  document.fonts.load('800 40px Montserrat').then(done, done);
  setTimeout(done, 8000);
};

export const useTex = (w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, deps: unknown[]) => {
  const { gl } = useThree();
  const ready = fontReady();
  if (!ready) waitForFont();
  const key = `${w}x${h}|${ready}|${JSON.stringify(deps)}|${draw.toString().length}`;
  return useMemo(() => {
    const hit = cache.get(key);
    if (hit) return hit;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    draw(ctx, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = gl.capabilities.getMaxAnisotropy();
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    gl.initTexture(t);
    if (cache.size > MAX) {
      const first = cache.keys().next().value as string;
      cache.get(first)?.dispose();
      cache.delete(first);
    }
    cache.set(key, t);
    return t;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, gl]);
};

/** Material props for flat decals (signs, screens, labels) sitting on another surface: always win the depth test. */
export const decal = { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 } as const;

export const font = (px: number) => `800 ${px}px Montserrat, Arial Black, sans-serif`;
