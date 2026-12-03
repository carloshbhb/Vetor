import { Easing, interpolate, spring } from 'remotion';
import { FPS } from './theme';

/** Eased tween from `from` to `to` between frames a and b, clamped. */
export const tw = (f: number, a: number, b: number, from: number, to: number) =>
  interpolate(f, [a, b], [from, to], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

/** Bouncy 0 -> 1 pop starting at frame `start`. */
export const pop = (f: number, start = 0) =>
  spring({ frame: f - start, fps: FPS, config: { damping: 11, stiffness: 170 } });

/** Is frame f at or after second s? */
export const at = (f: number, s: number) => f >= Math.round(s * FPS);

/** Seconds to frames. */
export const sec = (s: number) => Math.round(s * FPS);

/** Jitter for shaking things. */
export const shake = (f: number, amt: number) => Math.sin(f * 2.7) * amt;
