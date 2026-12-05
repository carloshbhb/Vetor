// Generates every sound effect and the music bed from code (no samples, no downloads).
// Output: public/sfx/*.wav and public/music/bed.wav
// Run: npm run audio
import fs from 'node:fs';
import path from 'node:path';

const SR = 44100;
const TAU = Math.PI * 2;

/* ---------- tiny DSP kit ---------- */

let seed = 1234567;
const rand = () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const noise = () => rand() * 2 - 1;
const buf = (sec) => new Float32Array(Math.round(sec * SR));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/** State-variable filter. mode: 'lp' | 'hp' | 'bp'. cutoff may be a function of time (s). */
const svf = (input, cutoff, q = 0.7, mode = 'lp') => {
  const out = new Float32Array(input.length);
  let low = 0;
  let band = 0;
  for (let i = 0; i < input.length; i++) {
    const fc = typeof cutoff === 'function' ? cutoff(i / SR) : cutoff;
    const f = 2 * Math.sin((Math.PI * clamp(fc, 20, SR / 2.2)) / SR);
    const high = input[i] - low - band / q;
    band += f * high;
    low += f * band;
    out[i] = mode === 'lp' ? low : mode === 'hp' ? high : band;
  }
  return out;
};

const env = (len, a, d, curve = 4) => (i) => {
  const t = i / SR;
  if (t < a) return t / a;
  return Math.exp((-(t - a) / d) * curve * 0.25);
};
const window_ = (len) => (i) => Math.sin((Math.PI * i) / len);

const mix = (...parts) => {
  const n = Math.max(...parts.map(([b, , off = 0]) => b.length + Math.round(off * SR)));
  const out = new Float32Array(n);
  for (const [b, g = 1, off = 0] of parts) {
    const o = Math.round(off * SR);
    for (let i = 0; i < b.length && i + o < n; i++) out[i + o] += b[i] * g;
  }
  return out;
};

const osc = (sec, freq, type = 'sine', amp = 1, envFn = () => 1) => {
  const b = buf(sec);
  let ph = 0;
  for (let i = 0; i < b.length; i++) {
    const t = i / SR;
    const fr = typeof freq === 'function' ? freq(t) : freq;
    ph += fr / SR;
    const p = ph % 1;
    const v = type === 'sine' ? Math.sin(TAU * p) : type === 'saw' ? 2 * p - 1 : type === 'square' ? (p < 0.5 ? 1 : -1) : 1 - 4 * Math.abs(p - 0.5);
    b[i] = v * amp * envFn(i, b.length);
  }
  return b;
};

const noiseBuf = (sec, envFn = () => 1) => {
  const b = buf(sec);
  for (let i = 0; i < b.length; i++) b[i] = noise() * envFn(i, b.length);
  return b;
};

const applyEnv = (b, envFn) => {
  for (let i = 0; i < b.length; i++) b[i] *= envFn(i, b.length);
  return b;
};

const fadeEdges = (b, inS = 0.004, outS = 0.02) => {
  const ni = Math.round(inS * SR);
  const no = Math.round(outS * SR);
  for (let i = 0; i < ni && i < b.length; i++) b[i] *= i / ni;
  for (let i = 0; i < no && i < b.length; i++) b[b.length - 1 - i] *= i / no;
  return b;
};

const normalize = (b, peak = 0.89) => {
  let m = 0;
  for (const v of b) m = Math.max(m, Math.abs(v));
  if (m > 0) for (let i = 0; i < b.length; i++) b[i] = (b[i] / m) * peak;
  return b;
};

const sat = (b, drive = 2) => {
  for (let i = 0; i < b.length; i++) b[i] = Math.tanh(b[i] * drive);
  return b;
};

const writeWav = (file, data) => {
  const bytes = Buffer.alloc(44 + data.length * 2);
  bytes.write('RIFF', 0);
  bytes.writeUInt32LE(36 + data.length * 2, 4);
  bytes.write('WAVE', 8);
  bytes.write('fmt ', 12);
  bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20);
  bytes.writeUInt16LE(1, 22);
  bytes.writeUInt32LE(SR, 24);
  bytes.writeUInt32LE(SR * 2, 28);
  bytes.writeUInt16LE(2, 32);
  bytes.writeUInt16LE(16, 34);
  bytes.write('data', 36);
  bytes.writeUInt32LE(data.length * 2, 40);
  for (let i = 0; i < data.length; i++) bytes.writeInt16LE(Math.round(clamp(data[i], -1, 1) * 32767), 44 + i * 2);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, bytes);
};

/* ---------- sound recipes ---------- */

const thudCore = (sec = 0.4, f0 = 95, f1 = 48) =>
  mix([osc(sec, (t) => f1 + (f0 - f1) * Math.exp(-t * 18), 'sine', 1, env(sec, 0.002, 0.25)), 1], [svf(noiseBuf(0.08, env(0.08, 0.001, 0.05)), 400), 0.6]);

const bell = (sec, f, partials = [[1, 1], [2.01, 0.35], [3.02, 0.15], [4.1, 0.08]], decay = 0.6) =>
  mix(...partials.map(([m, g]) => [osc(sec, f * m, 'sine', g, env(sec, 0.003, decay / m ** 0.5)), 1]));

/** Short water droplet "plip": a fast upward sine chirp. */
const plip = (f0 = 700, f1 = 2000, sec = 0.12) => fadeEdges(osc(sec, (t) => f0 + (f1 - f0) * Math.min(1, t / 0.05) ** 0.5, 'sine', 1, env(sec, 0.001, 0.05)));

/** Ambience fade in/out envelope. */
const ambEnv = (inS, outS) => (i, n) => Math.min(1, i / (inS * SR)) * Math.min(1, (n - i) / (outS * SR));

const S = {
  whoosh: () => {
    const sec = 0.75;
    return applyEnv(svf(noiseBuf(sec), (t) => 300 + 2800 * Math.sin((Math.PI * t) / sec), 1.4, 'bp'), window_(sec * SR));
  },
  riser: () => {
    const sec = 2.2;
    const up = (i) => (i / (sec * SR)) ** 2;
    return mix([applyEnv(svf(noiseBuf(sec), (t) => 200 + 5000 * (t / sec) ** 2, 2, 'bp'), up), 0.8], [osc(sec, (t) => 110 + 700 * (t / sec) ** 2, 'saw', 0.25, up), 1]);
  },
  boom: () => {
    const sec = 2;
    return sat(mix([osc(sec, (t) => 38 + 60 * Math.exp(-t * 6), 'sine', 1, env(sec, 0.004, 1.6)), 1], [svf(noiseBuf(0.5, env(0.5, 0.002, 0.3)), 220), 1.2]), 1.6);
  },
  drone: () => {
    const sec = 7;
    const e = (i, n) => Math.min(1, i / (1.5 * SR)) * Math.min(1, (n - i) / (1.5 * SR));
    return svf(mix([osc(sec, 55, 'saw', 0.5, e), 1], [osc(sec, 55.4, 'saw', 0.5, e), 1], [osc(sec, 82.6, 'saw', 0.3, e), 1], [osc(sec, 110.3, 'sine', 0.2, e), 1]), (t) => 260 + 120 * Math.sin(t * 0.9), 0.9);
  },
  hum: () => {
    const sec = 6;
    const e = (i, n) => Math.min(1, i / (0.6 * SR)) * Math.min(1, (n - i) / (0.8 * SR));
    return mix([osc(sec, 120, 'sine', 0.35, e), 1], [osc(sec, 240, 'sine', 0.12, e), 1], [svf(noiseBuf(sec, e), 700), 0.6]);
  },
  rumble: () => {
    const sec = 6;
    const e = (i, n) => Math.min(1, i / (0.8 * SR)) * Math.min(1, (n - i) / (1 * SR));
    return mix([svf(noiseBuf(sec, e), 140), 2], [osc(sec, (t) => 44 + Math.sin(t * 7) * 3, 'sine', 0.4, e), 1]);
  },
  beep: () => fadeEdges(osc(0.14, 1760, 'sine', 1, env(0.14, 0.003, 0.12, 2))),
  beep_lo: () => fadeEdges(mix([osc(0.24, 880, 'sine', 1, env(0.24, 0.003, 0.2, 2)), 1], [osc(0.24, 1760, 'sine', 0.2, env(0.24, 0.003, 0.1)), 1])),
  buzz: () => {
    const p = svf(osc(0.18, 110, 'square', 0.8, env(0.18, 0.004, 0.16, 1)), 1400);
    return mix([p, 1], [p, 1, 0.24]);
  },
  ding: () => bell(1.2, 1318.5, undefined, 0.9),
  dingdong: () => mix([bell(1.0, 659.3, undefined, 0.9), 1], [bell(1.6, 523.3, undefined, 1.2), 1, 0.55]),
  pop: () => fadeEdges(osc(0.14, (t) => 280 + 900 * (t / 0.14), 'sine', 1, env(0.14, 0.002, 0.07))),
  click: () => mix([svf(noiseBuf(0.03, env(0.03, 0.0005, 0.01)), 2500, 0.7, 'hp'), 1], [osc(0.04, 2200, 'sine', 0.5, env(0.04, 0.001, 0.015)), 1]),
  tick: () => mix([svf(noiseBuf(0.05, env(0.05, 0.0005, 0.012)), 3200, 1.5, 'bp'), 1.5], [osc(0.05, 3000, 'sine', 0.3, env(0.05, 0.001, 0.01)), 1]),
  thud: () => thudCore(),
  clunk: () => mix([thudCore(0.45, 120, 55), 1], [bell(0.45, 620, [[1, 0.3], [2.37, 0.2], [3.9, 0.1]], 0.12), 1]),
  stamp: () => mix([thudCore(0.4, 140, 60), 1], [svf(noiseBuf(0.12, env(0.12, 0.001, 0.05)), 1100, 1, 'bp'), 1.2]),
  whir: () => {
    const sec = 1.4;
    const e = window_(sec * SR);
    return mix([svf(osc(sec, (t) => 140 + 120 * Math.sin((Math.PI * t) / sec), 'saw', 0.6, e), 900), 1], [osc(sec, (t) => 520 + 200 * Math.sin((Math.PI * t) / sec), 'sine', 0.12, e), 1]);
  },
  tape: () => {
    const sec = 0.7;
    const b = svf(noiseBuf(sec), (t) => 2000 + 2500 * (t / sec), 2, 'bp');
    return applyEnv(b, (i, n) => (0.5 + 0.5 * Math.sin(i * 0.012)) * window_(n)(i));
  },
  pfft: () => mix([svf(noiseBuf(0.35, env(0.35, 0.003, 0.12)), 1500, 0.7, 'hp'), 1], [thudCore(0.2, 160, 80), 0.4]),
  slide: () => {
    const sec = 1;
    return mix([applyEnv(svf(noiseBuf(sec), (t) => 900 - 500 * (t / sec), 0.8), window_(sec * SR)), 1], [osc(sec, (t) => 420 - 220 * (t / sec), 'sine', 0.15, window_(sec * SR)), 1]);
  },
  plane: () => {
    const sec = 4.5;
    const e = window_(sec * SR);
    return mix([applyEnv(svf(noiseBuf(sec), (t) => 400 + 500 * Math.sin((Math.PI * t) / sec), 0.8), e), 1.4], [svf(osc(sec, (t) => 120 - 25 * (t / sec), 'saw', 0.4, e), 500), 1]);
  },
  street: () => {
    const sec = 6;
    const e = (i, n) => Math.min(1, i / (0.8 * SR)) * Math.min(1, (n - i) / (1 * SR));
    const car = applyEnv(svf(noiseBuf(2.4), 700, 0.8), window_(2.4 * SR));
    return mix([svf(noiseBuf(sec, e), 1200), 0.35], [car, 0.8, 1.2], [bell(0.5, 2600, [[1, 0.12]], 0.2), 1, 3.6]);
  },
  brake: () => mix([osc(0.8, (t) => 2400 + Math.sin(t * 60) * 40, 'sine', 0.25, env(0.8, 0.05, 0.6)), 1], [svf(noiseBuf(0.8, env(0.8, 0.02, 0.5)), 600), 0.8]),
  steps: () => mix([thudCore(0.25, 110, 70), 0.6], [thudCore(0.25, 105, 65), 0.6, 0.38], [thudCore(0.25, 110, 70), 0.6, 0.76]),
  shutter: () => mix([S.click(), 1], [svf(noiseBuf(0.06, env(0.06, 0.001, 0.03)), 3000, 0.7, 'hp'), 0.6, 0.02], [S.click(), 0.9, 0.09]),
  door: () => mix([svf(osc(0.7, (t) => 85 + 15 * Math.sin(t * 23), 'saw', 0.5, window_(0.7 * SR)), 700, 2, 'bp'), 1.5], [thudCore(0.3, 90, 50), 0.6, 0.6]),
  coin: () => mix([bell(0.8, 2093, [[1, 1], [1.26, 0.6], [2, 0.4], [2.52, 0.25]], 0.5), 1], [bell(0.7, 2349, [[1, 0.8], [1.5, 0.4], [2.1, 0.2]], 0.45), 0.8, 0.08]),
  truck: () => {
    const sec = 4.5;
    const e = (i, n) => Math.min(1, i / (0.3 * SR)) * Math.min(1, (n - i) / (1.6 * SR));
    return svf(mix([osc(sec, (t) => 48 + 6 * (t / sec), 'saw', 0.7, (i, n) => e(i, n) * (0.8 + 0.2 * Math.sin(i * 0.004))), 1], [osc(sec, 96, 'saw', 0.3, e), 1], [noiseBuf(sec, e), 0.15]), 420, 0.9);
  },
  gavel: () => {
    const knock = () => mix([osc(0.2, 720, 'sine', 0.7, env(0.2, 0.001, 0.05)), 1], [svf(noiseBuf(0.2, env(0.2, 0.001, 0.03)), 1200, 1.5, 'bp'), 1.2]);
    return mix([knock(), 1], [knock(), 0.9, 0.18]);
  },
  wrap: () => {
    const sec = 1.3;
    const b = buf(sec);
    for (let k = 0; k < 90; k++) {
      const at = Math.floor(rand() * (b.length - 800));
      const g = 0.3 + rand() * 0.7;
      for (let j = 0; j < 600; j++) b[at + j] += noise() * g * Math.exp(-j / 90);
    }
    return applyEnv(svf(b, 3500, 0.8, 'hp'), window_(sec * SR));
  },
  drip: () => fadeEdges(mix([osc(0.35, (t) => 600 + 1600 * (t / 0.08) ** 0.5, 'sine', 1, env(0.35, 0.002, 0.18)), 1])),

  /* ----- Ep 2 ----- */

  /** Ocean surf: slow swelling low-passed noise. */
  waves: () => {
    const sec = 7;
    const e = ambEnv(1, 1.5);
    const swell = (t) => 0.35 + 0.65 * Math.max(0, Math.sin(TAU * t * 0.22)) ** 2;
    return mix([applyEnv(svf(noiseBuf(sec), (t) => 350 + 900 * swell(t), 0.7), (i, n) => e(i, n) * swell(i / SR)), 1.4], [svf(noiseBuf(sec, e), 180), 0.6]);
  },
  /** High-altitude wind: bandpassed noise with a wandering center. */
  wind: () => {
    const sec = 6;
    const e = ambEnv(1, 1.5);
    return applyEnv(svf(noiseBuf(sec), (t) => 420 + 260 * Math.sin(t * 1.3) + 140 * Math.sin(t * 3.1), 3, 'bp'), (i, n) => e(i, n) * (0.7 + 0.3 * Math.sin((i / SR) * 0.9)));
  },
  /** Steady rain: soft hiss plus scattered droplet plips. */
  rain: () => {
    const sec = 6;
    const e = ambEnv(1, 1.5);
    const hiss = svf(svf(noiseBuf(sec, e), 5000), 900, 0.7, 'hp');
    const parts = [[hiss, 0.6]];
    for (let k = 0; k < 70; k++) parts.push([plip(500 + rand() * 900, 1400 + rand() * 1600, 0.08), 0.12 + rand() * 0.2, 0.3 + rand() * (sec - 0.8)]);
    return mix(...parts);
  },
  /** Drop hitting dry ground: a thump, a splash spray, a couple of plips. */
  splash: () =>
    mix(
      [thudCore(0.3, 160, 70), 0.6],
      [applyEnv(svf(noiseBuf(0.45), (t) => 4000 - 2500 * (t / 0.45), 1, 'bp'), env(0.45, 0.002, 0.12)), 1.4],
      [plip(800, 2200), 0.5, 0.06],
      [plip(1000, 2600), 0.35, 0.13],
    ),
  /** Freezing: glassy high crackle with a little bell shimmer. */
  freeze: () => {
    const sec = 1.2;
    const b = buf(sec);
    for (let k = 0; k < 60; k++) {
      const at = Math.floor(rand() * (b.length - 400) * 0.8);
      const g = 0.2 + rand() * 0.8;
      for (let j = 0; j < 260; j++) b[at + j] += noise() * g * Math.exp(-j / 40);
    }
    return mix([applyEnv(svf(b, 5000, 1.2, 'hp'), window_(sec * SR)), 1], [bell(1.2, 2637, [[1, 0.25], [1.5, 0.15], [2.7, 0.08]], 0.7), 0.6, 0.1]);
  },
  /** Fizz: carbonation bubbles. */
  fizz: () => {
    const sec = 1.6;
    const parts = [[applyEnv(svf(noiseBuf(sec), 7000, 0.7, 'hp'), (i, n) => window_(n)(i) * 0.4), 1]];
    for (let k = 0; k < 40; k++) parts.push([plip(1800 + rand() * 1500, 3000 + rand() * 2500, 0.03), 0.15 + rand() * 0.2, rand() * (sec - 0.1)]);
    return mix(...parts);
  },
  /** Lighter flick: wheel scrape then a soft flame puff. */
  flick: () =>
    mix(
      [applyEnv(svf(noiseBuf(0.12), 3000, 2, 'bp'), env(0.12, 0.002, 0.05)), 1.2],
      [S.click(), 0.8, 0.02],
      [applyEnv(svf(noiseBuf(0.5), 600), env(0.5, 0.03, 0.25)), 0.8, 0.08],
    ),
  /** Shimmer: soft rising sparkle for sunlight and big reveals. */
  shimmer: () => {
    const notes = [1318.5, 1568, 1975.5, 2637];
    return mix(...notes.map((f, i) => [bell(1.4, f, [[1, 0.5], [2.01, 0.15]], 1.1), 0.7, i * 0.07]));
  },

  /* ----- shared palette (added after Ep 2 so every scene can have sound) ----- */

  /** Two-beat heartbeat, for tension. */
  heartbeat: () => mix([thudCore(0.3, 70, 40), 1], [thudCore(0.3, 62, 38), 0.75, 0.28]),
  /** Night ambience: soft hiss with chirping crickets. */
  crickets: () => {
    const sec = 6;
    const e = ambEnv(1, 1.5);
    const parts = [[svf(noiseBuf(sec, e), 3000, 0.7, 'hp'), 0.08]];
    for (let k = 0; k < 26; k++) {
      const at = 0.3 + k * 0.21 + rand() * 0.05;
      parts.push([osc(0.12, 4300 + rand() * 300, 'sine', 1, (i, n) => window_(n)(i) * (0.5 + 0.5 * Math.sin(i * 0.05))), 0.25, at]);
    }
    return mix(...parts);
  },
  /** Day ambience: light air with a few bird chirps. */
  birds: () => {
    const sec = 6;
    const e = ambEnv(1, 1.5);
    const parts = [[svf(noiseBuf(sec, e), 900), 0.25]];
    for (let k = 0; k < 9; k++) {
      const f0 = 2400 + rand() * 1600;
      parts.push([osc(0.18, (t) => f0 + 900 * Math.sin(t * 60), 'sine', 1, (i, n) => window_(n)(i)), 0.35, 0.4 + rand() * 5]);
    }
    return mix(...parts);
  },
  /** Distant thunder roll. */
  thunder: () => {
    const sec = 4;
    return sat(mix([applyEnv(svf(noiseBuf(sec), (t) => 300 * Math.exp(-t * 0.8) + 60, 0.7), env(sec, 0.05, 2.5, 3)), 2], [thudCore(1, 60, 30), 0.8]), 1.4);
  },
  /** Campfire crackle. */
  fire: () => {
    const sec = 5;
    const e = ambEnv(0.8, 1.2);
    const b = svf(noiseBuf(sec, e), 600);
    for (let k = 0; k < 120; k++) {
      const at = Math.floor(rand() * (b.length - 300));
      const g = rand() * 1.5;
      for (let j = 0; j < 200; j++) b[at + j] += noise() * g * Math.exp(-j / 25);
    }
    return b;
  },
  /** Single soft footstep. */
  step: () => thudCore(0.22, 110, 70),
  /** Crunchy step (gravel, snow, dry leaves). */
  crunch: () => mix([applyEnv(svf(noiseBuf(0.25), 2500, 0.8, 'bp'), env(0.25, 0.003, 0.08)), 1.2], [thudCore(0.2, 120, 70), 0.5]),
  /** Wooden creak (door, floorboard, old chair). */
  creak: () => svf(osc(0.9, (t) => 180 + 60 * Math.sin(t * 9) + 40 * t, 'saw', 0.6, (i, n) => window_(n)(i) * (0.6 + 0.4 * Math.sin(i * 0.02))), 1200, 4, 'bp'),
  /** Glass clink. */
  clink: () => bell(0.6, 3520, [[1, 1], [2.32, 0.4], [3.9, 0.2]], 0.35),
  /** Paper rustle / page turn. */
  paper: () => applyEnv(svf(noiseBuf(0.5), (t) => 2500 + 1500 * Math.sin(t * 30), 1.2, 'bp'), (i, n) => window_(n)(i) * (0.4 + 0.6 * Math.abs(Math.sin(i * 0.004)))),
  /** Radio static with a tuning whine. */
  radio: () => {
    const sec = 1.6;
    return mix([applyEnv(svf(noiseBuf(sec), 3000, 0.6, 'bp'), window_(sec * SR)), 0.8], [osc(sec, (t) => 900 + 700 * Math.sin(t * 4), 'sine', 0.15, window_(sec * SR)), 1]);
  },
  /** Quick small swish (an arm, a page, a head turn). */
  swish: () => {
    const sec = 0.3;
    return applyEnv(svf(noiseBuf(sec), (t) => 800 + 5000 * (t / sec), 1.6, 'bp'), window_(sec * SR));
  },
  /** Soft underwater bubble. */
  bubble: () => mix([plip(300, 900, 0.15), 1], [plip(400, 1200, 0.12), 0.6, 0.07]),
  /** Phone notification ping. */
  notify: () => mix([bell(0.5, 1568, [[1, 1], [2, 0.2]], 0.3), 1], [bell(0.5, 2093, [[1, 1], [2, 0.2]], 0.3), 0.9, 0.09]),
  /** Low dramatic sting for a reveal (softer than boom). */
  sting: () => mix([osc(2.2, 55, 'sine', 1, env(2.2, 0.01, 1.6)), 0.8], [svf(osc(2.2, 110, 'saw', 0.4, env(2.2, 0.02, 1.4)), 500), 1], [bell(2, 659, [[1, 0.3], [1.5, 0.15]], 1.4), 0.6]),

  /* ----- Ep 3 ----- */

  /** Wood crack / snap (trunk tearing, tree breaking). */
  crack: () => {
    const sec = 0.6;
    const b = buf(sec);
    for (let k = 0; k < 14; k++) {
      const at = Math.floor((k / 14) * 0.12 * SR + rand() * 600);
      const g = 0.5 + rand() * 0.5;
      for (let j = 0; j < 900; j++) b[at + j] += noise() * g * Math.exp(-j / 120);
    }
    return mix([svf(b, 1800, 1, 'bp'), 1.6], [thudCore(0.4, 140, 60), 0.6]);
  },
  /** Wet mud squelch (sprouting, sinking, stepping in the swamp). */
  squelch: () => {
    const sec = 0.5;
    return mix([svf(osc(sec, (t) => 140 + 260 * Math.sin((Math.PI * t) / sec), 'saw', 0.5, window_(sec * SR)), 600, 2, 'bp'), 1.4], [applyEnv(svf(noiseBuf(sec), 900), env(sec, 0.01, 0.2)), 0.5]);
  },

  /* ----- Ep 4 ----- */

  /** Crow caw: a raspy, falling double "caw". */
  crow: () => {
    const caw = (sec) => {
      const tone = osc(sec, (t) => 720 - 260 * (t / sec) + 40 * Math.sin(t * 90), 'saw', 0.7, (i, n) => Math.min(1, i / (0.015 * SR)) * Math.pow(1 - i / n, 0.6));
      const rasp = applyEnv(svf(noiseBuf(sec), 1400, 1.2, 'bp'), (i, n) => Math.pow(1 - i / n, 0.6));
      return mix([svf(tone, 1800, 1.5, 'bp'), 1.6], [rasp, 0.7]);
    };
    return sat(mix([caw(0.32), 1], [caw(0.28), 0.85, 0.42]), 1.6);
  },
  /** A few heavy wing beats (a crow landing or taking off). */
  flap: () => {
    const beat = () => applyEnv(svf(noiseBuf(0.16), (t) => 300 + 1600 * (t / 0.16), 0.9, 'bp'), (i, n) => Math.sin((Math.PI * i) / n));
    return mix([beat(), 1], [beat(), 0.9, 0.17], [beat(), 0.8, 0.34], [beat(), 0.6, 0.52]);
  },
  /** Teeth snapping shut (a jaw clack). Hollow and short, never gory. */
  clack: () => mix([svf(noiseBuf(0.05, env(0.05, 0.0005, 0.012)), 2200, 2, 'bp'), 1.6], [osc(0.08, 1100, 'sine', 0.6, env(0.08, 0.001, 0.02)), 1], [thudCore(0.15, 180, 110), 0.35]),
  /** Low zombie crowd moan: detuned voices swelling and falling. */
  moan: () => {
    const sec = 2.6;
    const parts = [];
    for (let k = 0; k < 6; k++) {
      const f0 = 95 + rand() * 70;
      const v = osc(sec, (t) => f0 * (1 + 0.06 * Math.sin(t * (1.3 + k * 0.2)) - 0.08 * (t / sec)), 'saw', 0.4, (i, n) => Math.sin((Math.PI * i) / n) ** 1.5);
      parts.push([svf(v, (t) => 420 + 300 * Math.sin(t * 2 + k), 2.5, 'bp'), 1, rand() * 0.3]);
    }
    return mix(...parts);
  },
  /** A cloud of flies: many slightly detuned buzzes, swelling. Use as a bed. */
  flies: () => {
    const sec = 6;
    const e = ambEnv(0.8, 1.2);
    const parts = [];
    for (let k = 0; k < 7; k++) {
      const f0 = 170 + rand() * 90;
      const wob = 2 + rand() * 4;
      const v = osc(sec, (t) => f0 + 18 * Math.sin(t * wob + k), 'saw', 0.25, (i, n) => e(i, n) * (0.4 + 0.6 * Math.abs(Math.sin(i / SR * (0.6 + k * 0.23)))));
      parts.push([svf(v, 900, 1.4, 'bp'), 1]);
    }
    return mix(...parts);
  },
  /** The song from 4B: a small tune played through a cheap radio (band-limited, a little hiss). 6 s. */
  song: () => {
    const sec = 6.2;
    const out = buf(sec);
    const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
    const tune = [72, 76, 79, 76, 74, 72, 71, 72, 74, 76, 74, 72, 69, 71, 72, 72];
    const step = 0.36;
    tune.forEach((m, k) => {
      const n = osc(0.5, mtof(m), 'triangle', 0.5, env(0.5, 0.005, 0.35));
      const o = Math.round(k * step * SR);
      for (let i = 0; i < n.length && i + o < out.length; i++) out[i + o] += n[i];
    });
    const chords = [[60, 64, 67], [57, 60, 64], [55, 59, 62], [60, 64, 67]];
    chords.forEach((ch, k) => {
      for (const m of ch) {
        const n = osc(1.5, mtof(m), 'sine', 0.12, (i, len) => Math.sin((Math.PI * i) / len));
        const o = Math.round(k * 1.44 * SR);
        for (let i = 0; i < n.length && i + o < out.length; i++) out[i + o] += n[i];
      }
    });
    const radio = svf(svf(out, 3200, 0.8), 400, 0.8, 'hp');
    return mix([sat(radio, 1.5), 1], [svf(noiseBuf(sec, ambEnv(0.2, 0.4)), 4000, 0.7, 'hp'), 0.03]);
  },
  /** Fast-forward whirr: a rising tape spin with ticks. */
  ff: () => {
    const sec = 1.2;
    return mix([osc(sec, (t) => 300 + 900 * (t / sec), 'saw', 0.3, window_(sec * SR)), 0.6], [applyEnv(svf(noiseBuf(sec), (t) => 1200 + 2000 * (t / sec), 1.5, 'bp'), window_(sec * SR)), 1]);
  },
};

/* ---------- music bed: 96 BPM, Am F C G, seamless loop ---------- */

const music = () => {
  const bpm = 96;
  const bar = (60 / bpm) * 4;
  const bars = 8;
  const loopLen = bar * bars;
  const total = loopLen + 3; // tail folded back into the start
  const out = buf(total);
  const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
  const chords = [
    [57, 60, 64], // Am
    [53, 57, 60], // F
    [48, 55, 64], // C
    [55, 59, 62], // G
  ];
  const add = (b, at) => {
    const o = Math.round(at * SR);
    for (let i = 0; i < b.length && i + o < out.length; i++) out[i + o] += b[i];
  };
  for (let k = 0; k < bars; k++) {
    const ch = chords[Math.floor(k / 2) % 4];
    const t0 = k * bar;
    if (k % 2 === 0) {
      // warm pad over two bars
      const len = bar * 2 + 1.2;
      const pe = (i, n) => Math.min(1, i / (0.9 * SR)) * Math.min(1, (n - i) / (1.2 * SR));
      for (const m of ch) {
        add(osc(len, mtof(m), 'triangle', 0.09, pe), t0);
        add(osc(len, mtof(m) * 1.004, 'sine', 0.07, pe), t0);
      }
      // sub
      add(osc(len, mtof(ch[0] - 12), 'sine', 0.16, pe), t0);
    }
    // soft pluck arpeggio, eighth notes
    const arp = [0, 1, 2, 1, 0, 2, 1, 2];
    for (let e = 0; e < 8; e++) {
      const m = ch[arp[e]] + 12;
      const len = 0.5;
      add(mix([osc(len, mtof(m), 'sine', 0.05, env(len, 0.004, 0.35)), 1], [osc(len, mtof(m) * 2, 'sine', 0.012, env(len, 0.004, 0.18)), 1]), t0 + e * (bar / 8));
    }
  }
  // fold the tail into the start so the loop is seamless
  const L = Math.round(loopLen * SR);
  const loop = out.slice(0, L);
  for (let i = L; i < out.length; i++) loop[i - L] += out[i];
  return svf(loop, 3500, 0.7);
};

/* ---------- write everything ---------- */

for (const [name, make] of Object.entries(S)) {
  seed = 1000 + name.length * 77;
  writeWav(`public/sfx/${name}.wav`, normalize(fadeEdges(make())));
}
writeWav('public/music/bed.wav', normalize(music(), 0.8));
console.log(`wrote ${Object.keys(S).length} sfx + music/bed.wav`);
