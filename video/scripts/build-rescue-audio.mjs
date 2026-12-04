/**
 * Builds the complete 90s audio mix for "Fuga e Resgate":
 * procedural cinematic score + SFX + pt-BR narration with sidechain ducking.
 *
 * Everything is synthesized deterministically (seeded noise), so re-running
 * the script produces the same WAV. Narration is generated separately by
 * scripts/generate-rescue-vo.ps1 with the offline Microsoft Maria voice.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const outDir = path.join(root, "public", "audio", "rescue");
const voDir = path.join(outDir, "vo");
fs.mkdirSync(outDir, { recursive: true });

const SR = 48000;
const DURATION = 90;
const TOTAL = SR * DURATION;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
const smooth = (x) => x * x * (3 - 2 * x);

let seed = 0x9e3779b9;
const rand = () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const noise = () => rand() * 2 - 1;

const makeBus = () => ({
  l: new Float32Array(TOTAL),
  r: new Float32Array(TOTAL),
});
const music = makeBus();
const drums = makeBus();
const sfx = makeBus();
const rain = makeBus();

const panGains = (pan) => {
  const p = clamp(pan, -1, 1);
  return [Math.cos(((p + 1) * Math.PI) / 4), Math.sin(((p + 1) * Math.PI) / 4)];
};

function addTone(
  bus,
  {
    start,
    dur,
    freq,
    amp = 0.1,
    type = "sine",
    attack = 0.02,
    release = 0.25,
    pan = 0,
    detune = 0,
    vibrato = 0,
    vibratoRate = 5,
    cutoff = 0,
    phase = 0.13,
  },
) {
  const startSample = Math.floor(start * SR);
  const length = Math.floor(dur * SR);
  const [gl, gr] = panGains(pan);
  const alpha = cutoff ? 1 - Math.exp((-2 * Math.PI * cutoff) / SR) : 1;
  let ph1 = phase;
  let ph2 = phase * 0.7;
  let lpL = 0;
  let lpR = 0;

  for (let n = 0; n < length; n++) {
    const idx = startSample + n;
    if (idx >= TOTAL) break;
    const t = n / SR;
    let env = 1;
    if (t < attack) env = smooth(clamp(t / attack, 0, 1));
    const tail = dur - t;
    if (tail < release) env *= smooth(clamp(tail / release, 0, 1));
    if (env <= 0) continue;

    const f =
      freq *
      (1 + (vibrato ? Math.sin(2 * Math.PI * vibratoRate * t) * vibrato : 0));
    ph1 += f / SR;
    if (ph1 >= 1) ph1 -= 1;

    let s;
    switch (type) {
      case "saw":
        s = 2 * ph1 - 1;
        break;
      case "square":
        s = ph1 < 0.5 ? 1 : -1;
        break;
      case "triangle":
        s = 1 - 4 * Math.abs(ph1 - 0.5);
        break;
      default:
        s = Math.sin(2 * Math.PI * ph1);
    }

    if (detune) {
      ph2 += (f * (1 + detune)) / SR;
      if (ph2 >= 1) ph2 -= 1;
      const s2 =
        type === "saw" ? 2 * ph2 - 1 : Math.sin(2 * Math.PI * ph2);
      s = (s + s2) * 0.5;
    }

    if (cutoff) {
      lpL += alpha * (s - lpL);
      lpR += alpha * (s - lpR);
      s = (lpL + lpR) * 0.5;
    }

    const v = s * amp * env;
    bus.l[idx] += v * gl;
    bus.r[idx] += v * gr;
  }
}

function addNoise(
  bus,
  {
    start,
    dur,
    amp = 0.1,
    pan = 0,
    attack = 0.01,
    release = 0.2,
    lowpass = 0,
    highpass = 0,
    sweepLowpassFrom = 0,
    sweepLowpassTo = 0,
  },
) {
  const startSample = Math.floor(start * SR);
  const length = Math.floor(dur * SR);
  const [gl, gr] = panGains(pan);
  let lp = 0;
  let hp = 0;
  let lpState = 0;
  let hpPrev = 0;

  for (let n = 0; n < length; n++) {
    const idx = startSample + n;
    if (idx >= TOTAL) break;
    const t = n / SR;
    let env = 1;
    if (t < attack) env = smooth(clamp(t / attack, 0, 1));
    const tail = dur - t;
    if (tail < release) env *= smooth(clamp(tail / release, 0, 1));
    if (env <= 0) continue;

    const fc = sweepLowpassFrom
      ? sweepLowpassFrom +
        (sweepLowpassTo - sweepLowpassFrom) * clamp(t / dur, 0, 1)
      : lowpass;
    if (fc) {
      const a = 1 - Math.exp((-2 * Math.PI * fc) / SR);
      lp += a * (noise() - lp);
    }
    let s = fc ? lp : noise();
    if (highpass) {
      const a = Math.exp((-2 * Math.PI * highpass) / SR);
      hp = a * (hp + s - hpPrev);
      hpPrev = s;
      s = hp;
    }
    const v = s * amp * env;
    bus.l[idx] += v * gl;
    bus.r[idx] += v * gr;
  }
}

function addKick(bus, start, amp = 0.3, pan = 0) {
  const dur = 0.5;
  const startSample = Math.floor(start * SR);
  const length = Math.floor(dur * SR);
  const [gl, gr] = panGains(pan);
  let phase = 0;
  for (let n = 0; n < length; n++) {
    const idx = startSample + n;
    if (idx >= TOTAL) break;
    const t = n / SR;
    const f = 42 + 110 * Math.exp(-t * 22);
    phase += f / SR;
    const env = Math.exp(-t * 7.5);
    const v = Math.sin(2 * Math.PI * phase) * env * amp;
    bus.l[idx] += v * gl;
    bus.r[idx] += v * gr;
  }
}

function addThump(bus, start, amp = 0.2, pan = 0) {
  const dur = 0.7;
  const startSample = Math.floor(start * SR);
  const length = Math.floor(dur * SR);
  const [gl, gr] = panGains(pan);
  let phase = 0;
  for (let n = 0; n < length; n++) {
    const idx = startSample + n;
    if (idx >= TOTAL) break;
    const t = n / SR;
    const f = 34 + 46 * Math.exp(-t * 9);
    phase += f / SR;
    const env = Math.exp(-t * 4.2);
    const v = Math.sin(2 * Math.PI * phase) * env * amp;
    bus.l[idx] += v * gl;
    bus.r[idx] += v * gr;
  }
}

function addSnare(bus, start, amp = 0.12, pan = 0) {
  const dur = 0.28;
  const startSample = Math.floor(start * SR);
  const length = Math.floor(dur * SR);
  const [gl, gr] = panGains(pan);
  let phase = 0;
  let lp = 0;
  for (let n = 0; n < length; n++) {
    const idx = startSample + n;
    if (idx >= TOTAL) break;
    const t = n / SR;
    phase += 185 / SR;
    const tone = Math.sin(2 * Math.PI * phase) * Math.exp(-t * 28);
    lp += 0.35 * (noise() - lp);
    const hiss = lp * Math.exp(-t * 16);
    const v = (tone * 0.4 + hiss * 0.9) * amp;
    bus.l[idx] += v * gl;
    bus.r[idx] += v * gr;
  }
}

function addHat(bus, start, amp = 0.02, pan = 0) {
  const dur = 0.07;
  const startSample = Math.floor(start * SR);
  const length = Math.floor(dur * SR);
  const [gl, gr] = panGains(pan);
  let hp = 0;
  let prev = 0;
  for (let n = 0; n < length; n++) {
    const idx = startSample + n;
    if (idx >= TOTAL) break;
    const t = n / SR;
    const a = Math.exp((-2 * Math.PI * 7000) / SR);
    hp = a * (hp + noise() - prev);
    prev = noise();
    const v = hp * Math.exp(-t * 55) * amp;
    bus.l[idx] += v * gl;
    bus.r[idx] += v * gr;
  }
}

function addMetal(bus, start, amp = 0.14) {
  const partials = [173, 271, 419, 631, 887];
  partials.forEach((f, i) => {
    addTone(bus, {
      start,
      dur: 1.6 - i * 0.18,
      freq: f,
      amp: amp / (i + 1.4),
      attack: 0.002,
      release: 0.8,
      pan: i % 2 ? 0.35 : -0.3,
    });
  });
  addNoise(bus, {
    start,
    dur: 0.4,
    amp: amp * 1.1,
    lowpass: 3500,
    highpass: 500,
    attack: 0.001,
    release: 0.3,
  });
}

function addChime(bus, start, amp = 0.04, pan = 0) {
  const base = 1180;
  [1, 1.5, 2.02, 2.51].forEach((ratio, i) => {
    addTone(bus, {
      start,
      dur: 2.4 - i * 0.35,
      freq: base * ratio,
      amp: amp / (i + 1.2),
      attack: 0.002,
      release: 1.6,
      pan: pan + (i % 2 ? 0.18 : -0.12),
    });
  });
}

function addRiser(bus, start, dur = 4, amp = 0.07) {
  addNoise(bus, {
    start,
    dur,
    amp,
    attack: 0.4,
    release: 0.15,
    sweepLowpassFrom: 240,
    sweepLowpassTo: 6500,
    highpass: 180,
  });
  const startSample = Math.floor(start * SR);
  const length = Math.floor(dur * SR);
  let phase = 0;
  for (let n = 0; n < length; n++) {
    const idx = startSample + n;
    if (idx >= TOTAL) break;
    const t = n / SR;
    const f = 90 + 900 * Math.pow(clamp(t / dur, 0, 1), 2.2);
    phase += f / SR;
    const env = Math.pow(clamp(t / dur, 0, 1), 2) * (1 - clamp((t - dur + 0.2) / 0.2, 0, 1));
    const v = Math.sin(2 * Math.PI * phase) * env * amp * 0.5;
    bus.l[idx] += v;
    bus.r[idx] += v;
  }
}

function addWhoosh(bus, start, amp = 0.05) {
  addNoise(bus, {
    start,
    dur: 0.9,
    amp,
    attack: 0.25,
    release: 0.5,
    sweepLowpassFrom: 500,
    sweepLowpassTo: 4800,
    highpass: 220,
  });
}

function addAlarm(bus, start, dur, amp = 0.02, rate = 4) {
  const startSample = Math.floor(start * SR);
  const length = Math.floor(dur * SR);
  const [gl, gr] = panGains(0.25);
  let phase = 0;
  for (let n = 0; n < length; n++) {
    const idx = startSample + n;
    if (idx >= TOTAL) break;
    const t = n / SR;
    const step = Math.floor(t * rate);
    const f = step % 2 === 0 ? 740 : 932;
    phase += f / SR;
    if (phase >= 1) phase -= 1;
    const trem = 0.55 + 0.45 * Math.sin(2 * Math.PI * 7 * t);
    const env = Math.min(1, t / 0.4) * Math.min(1, (dur - t) / 0.5);
    const v = (phase < 0.5 ? 1 : -1) * trem * env * amp;
    bus.l[idx] += v * gl;
    bus.r[idx] += v * gr;
  }
}

function addPulse(bus, start, dur, freq = 78, rate = 3.2, amp = 0.04) {
  const startSample = Math.floor(start * SR);
  const length = Math.floor(dur * SR);
  const [gl, gr] = panGains(0.1);
  let phase = 0;
  for (let n = 0; n < length; n++) {
    const idx = startSample + n;
    if (idx >= TOTAL) break;
    const t = n / SR;
    phase += freq / SR;
    if (phase >= 1) phase -= 1;
    const trem = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * rate * t), 2);
    const env = Math.min(1, t / 0.6) * Math.min(1, (dur - t) / 0.8);
    const v = (2 * phase - 1) * trem * env * amp;
    bus.l[idx] += v * gl;
    bus.r[idx] += v * gr;
  }
}

function addRainBed(bus, start, dur, amp = 0.02) {
  const startSample = Math.floor(start * SR);
  const length = Math.floor(dur * SR);
  let lp = 0;
  let hp = 0;
  let prev = 0;
  for (let n = 0; n < length; n++) {
    const idx = startSample + n;
    if (idx >= TOTAL) break;
    const t = n / SR;
    const a = 1 - Math.exp((-2 * Math.PI * 2400) / SR);
    lp += a * (noise() - lp);
    const ha = Math.exp((-2 * Math.PI * 420) / SR);
    hp = ha * (hp + lp - prev);
    prev = lp;
    const mod = 0.7 + 0.3 * Math.sin(2 * Math.PI * 0.07 * t + 1.3);
    const v = hp * amp * mod;
    bus.l[idx] += v * 0.9;
    bus.r[idx] += v * 1.1;
  }
}

/* ------------------------------------------------------------------ */
/* Score                                                               */
/* ------------------------------------------------------------------ */

const sections = [
  { start: 0, end: 12, chord: [50, 53, 57], bass: 38, amp: 0.05, cutoff: 620 },
  { start: 12, end: 26, chord: [50, 53, 57, 46], bass: 38, amp: 0.055, cutoff: 820 },
  { start: 26, end: 42, chord: [53, 57, 60, 65], bass: 41, amp: 0.06, cutoff: 1250 },
  { start: 42, end: 58, chord: [50, 53, 57, 62], bass: 38, amp: 0.065, cutoff: 1100 },
  { start: 58, end: 72, chord: [50, 53, 57, 62, 65], bass: 38, amp: 0.078, cutoff: 1850 },
  { start: 72, end: 84, chord: [50, 53, 57, 62], bass: 38, amp: 0.072, cutoff: 1650 },
  { start: 84, end: 90, chord: [50, 54, 57, 62, 66], bass: 38, amp: 0.082, cutoff: 2450 },
];

for (const section of sections) {
  const padDur = section.end - section.start + 2.5;
  for (const note of section.chord) {
    addTone(music, {
      start: section.start,
      dur: padDur,
      freq: midi(note),
      amp: section.amp / section.chord.length,
      type: "saw",
      attack: section.start === 84 ? 0.5 : 1.4,
      release: 2.2,
      pan: (note % 3) * 0.18 - 0.18,
      detune: 0.004,
      cutoff: section.cutoff,
    });
    addTone(music, {
      start: section.start,
      dur: padDur,
      freq: midi(note) * 2,
      amp: (section.amp / section.chord.length) * 0.22,
      type: "sine",
      attack: 1.8,
      release: 2.4,
      pan: (note % 2 ? 0.3 : -0.3),
    });
  }

  addTone(music, {
    start: section.start,
    dur: padDur,
    freq: midi(section.bass),
    amp: section.amp * 1.15,
    type: "sine",
    attack: 0.8,
    release: 2.2,
  });
  addTone(music, {
    start: section.start,
    dur: padDur,
    freq: midi(section.bass - 12),
    amp: section.amp * 0.9,
    type: "sine",
    attack: 1.2,
    release: 2.4,
  });
}

// Chase pulse
for (let t = 12; t < 26; t += 0.75) {
  addKick(drums, t, t % 3 < 0.1 ? 0.2 : 0.14);
  addHat(drums, t + 0.375, 0.014, t % 1.5 < 0.1 ? 0.25 : -0.25);
}
for (let t = 42; t < 58; t += 0.375) {
  addKick(drums, t, t % 0.75 < 0.01 ? 0.22 : 0.13);
  addHat(drums, t + 0.1875, 0.018, t % 1.5 < 0.1 ? 0.3 : -0.3);
}
for (let t = 58; t < 72; t += 0.75) {
  addKick(drums, t, 0.26);
  addHat(drums, t + 0.375, 0.02, 0.28);
  addSnare(drums, t + 0.5625, 0.05, -0.2);
}
for (let t = 72; t < 84; t += 0.25) {
  const accent = t % 1 < 0.01;
  addKick(drums, t, accent ? 0.3 : 0.16);
  addHat(drums, t + 0.125, accent ? 0.026 : 0.018, t % 0.5 < 0.1 ? 0.3 : -0.3);
}
for (let t = 72; t < 84; t += 0.5) {
  addSnare(drums, t + 0.25, 0.05, t % 1 < 0.1 ? 0.25 : -0.25);
}

// Heartbeat under the discovery
for (let t = 26; t < 42; t += 1.1) {
  addThump(drums, t, 0.18);
  addThump(drums, t + 0.2, 0.11);
}

// Snare rolls before the rescue and the final sprint
for (let t = 54; t < 58; t += 0.125) {
  const k = (t - 54) / 4;
  addSnare(drums, t, 0.03 + k * 0.09, (t * 10) % 2 < 1 ? 0.3 : -0.3);
}
for (let t = 68; t < 72; t += 0.125) {
  const k = (t - 68) / 4;
  addSnare(drums, t, 0.04 + k * 0.1, (t * 10) % 2 < 1 ? 0.3 : -0.3);
}
for (let t = 80; t < 84; t += 0.125) {
  const k = (t - 80) / 4;
  addSnare(drums, t, 0.05 + k * 0.12, (t * 10) % 2 < 1 ? 0.35 : -0.35);
}

// Toms at cuts
for (const t of [26, 42, 58, 72, 84]) {
  addTone(drums, {
    start: t,
    dur: 0.7,
    freq: 92,
    amp: 0.18,
    attack: 0.002,
    release: 0.6,
    pan: -0.15,
  });
  addTone(drums, {
    start: t + 0.08,
    dur: 0.55,
    freq: 138,
    amp: 0.11,
    attack: 0.002,
    release: 0.5,
    pan: 0.25,
  });
}

// Music box motif
const motif = [
  [28.0, 74], [29.2, 77], [30.4, 81], [31.8, 86],
  [36.0, 81], [37.2, 77], [38.4, 74],
  [60.0, 74], [61.2, 77], [62.4, 81], [63.8, 84],
  [84.5, 74], [85.7, 78], [86.9, 81], [88.1, 86],
];
motif.forEach(([start, note], i) => {
  addTone(music, {
    start,
    dur: 2.2,
    freq: midi(note),
    amp: 0.032,
    attack: 0.004,
    release: 1.6,
    pan: i % 2 ? 0.35 : -0.35,
  });
  addTone(music, {
    start,
    dur: 1.4,
    freq: midi(note) * 2.01,
    amp: 0.012,
    attack: 0.002,
    release: 1.1,
    pan: i % 2 ? -0.2 : 0.2,
  });
});

// Risers, whooshes, alarms, impacts
addRainBed(rain, 0, 90, 0.016);
addRiser(sfx, 54, 4, 0.055);
addRiser(sfx, 68, 4, 0.075);
addRiser(sfx, 80, 4, 0.1);
for (const t of [12, 26, 42, 58, 72, 84]) addWhoosh(sfx, t - 0.35, 0.045);
addAlarm(sfx, 58.4, 13.2, 0.018, 4);
addAlarm(sfx, 72.0, 11.0, 0.015, 6);

addNoise(sfx, {
  start: 42.4,
  dur: 1.1,
  amp: 0.16,
  lowpass: 650,
  attack: 0.005,
  release: 0.9,
});
addThump(sfx, 42.4, 0.16);
addNoise(sfx, {
  start: 58.1,
  dur: 1.3,
  amp: 0.2,
  lowpass: 520,
  attack: 0.004,
  release: 1.0,
});
addThump(sfx, 58.1, 0.2);
addMetal(sfx, 80.55, 0.16);
addChime(sfx, 30.5, 0.035, 0.2);
addChime(sfx, 87.4, 0.045, -0.1);

// New beats: the distant groan that pulls him deeper into the alley,
// the beam slipping from his hands, the drone coming back, and the
// metal pipe levering the beam off the kid.
addMetal(sfx, 26.2, 0.05);
addNoise(sfx, {
  start: 26.2,
  dur: 1.0,
  amp: 0.035,
  lowpass: 900,
  attack: 0.05,
  release: 0.8,
});
addMetal(sfx, 44.6, 0.07);
addNoise(sfx, {
  start: 46.3,
  dur: 1.2,
  amp: 0.18,
  lowpass: 480,
  attack: 0.003,
  release: 1.0,
});
addThump(sfx, 46.3, 0.18);
addPulse(sfx, 50.0, 8.0, 78, 3.2, 0.045);
addPulse(sfx, 58.0, 13.0, 72, 4.0, 0.032);
addMetal(sfx, 63.4, 0.06);
// The beam falls back to the ground behind them as they walk away.
addNoise(sfx, {
  start: 67.9,
  dur: 1.2,
  amp: 0.19,
  lowpass: 460,
  attack: 0.003,
  release: 0.95,
});
addThump(sfx, 67.9, 0.18);
addMetal(sfx, 67.92, 0.09);

/* ------------------------------------------------------------------ */
/* Reverb (Schroeder) on the music bus                                 */
/* ------------------------------------------------------------------ */

function reverb(input, wet = 0.32) {
  const out = makeBus();
  const channel = (src, offset) => {
    const combs = [1557, 1617, 1491, 1422].map((d) => ({
      buf: new Float32Array(d + offset),
      idx: 0,
      filter: 0,
    }));
    const allpasses = [225, 556].map((d) => ({
      buf: new Float32Array(d + offset),
      idx: 0,
    }));
    const tmp = new Float32Array(TOTAL);
    for (let n = 0; n < TOTAL; n++) {
      let sum = 0;
      for (const c of combs) {
        const y = c.buf[c.idx];
        c.filter = y * 0.7 + c.filter * 0.3;
        c.buf[c.idx] = src[n] + c.filter * 0.78;
        c.idx = (c.idx + 1) % c.buf.length;
        sum += y;
      }
      tmp[n] = sum * 0.25;
    }
    for (const a of allpasses) {
      for (let n = 0; n < TOTAL; n++) {
        const bufOut = a.buf[a.idx];
        const y = -tmp[n] + bufOut;
        a.buf[a.idx] = tmp[n] + bufOut * 0.5;
        a.idx = (a.idx + 1) % a.buf.length;
        tmp[n] = y;
      }
    }
    return tmp;
  };
  const l = channel(input.l, 0);
  const r = channel(input.r, 23);
  for (let n = 0; n < TOTAL; n++) {
    out.l[n] = l[n] * wet;
    out.r[n] = r[n] * wet;
  }
  return out;
}

const musicWet = reverb(music, 0.34);
for (let n = 0; n < TOTAL; n++) {
  music.l[n] += musicWet.l[n];
  music.r[n] += musicWet.r[n];
}

/* ------------------------------------------------------------------ */
/* Narration                                                           */
/* ------------------------------------------------------------------ */

function readWav(file) {
  const buf = fs.readFileSync(file);
  if (buf.toString("ascii", 0, 4) !== "RIFF") throw new Error(`Not a WAV: ${file}`);
  let offset = 12;
  let fmt = null;
  let data = null;
  while (offset + 8 <= buf.length) {
    const id = buf.toString("ascii", offset, offset + 4);
    const size = buf.readUInt32LE(offset + 4);
    const body = offset + 8;
    if (id === "fmt ") {
      fmt = {
        audioFormat: buf.readUInt16LE(body),
        channels: buf.readUInt16LE(body + 2),
        sampleRate: buf.readUInt32LE(body + 4),
        bitsPerSample: buf.readUInt16LE(body + 14),
      };
    } else if (id === "data") {
      data = buf.subarray(body, body + size);
    }
    offset = body + size + (size % 2);
  }
  if (!fmt || !data) throw new Error(`Invalid WAV: ${file}`);
  if (fmt.audioFormat !== 1 || fmt.bitsPerSample !== 16) {
    throw new Error(`Unsupported WAV format: ${file}`);
  }
  const frames = data.length / (fmt.channels * 2);
  const channels = Array.from({ length: fmt.channels }, () => new Float32Array(frames));
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < fmt.channels; c++) {
      channels[c][i] = data.readInt16LE((i * fmt.channels + c) * 2) / 32768;
    }
  }
  return { sampleRate: fmt.sampleRate, channels };
}

function resampleLinear(input, from, to) {
  if (from === to) return input;
  const ratio = from / to;
  const length = Math.floor(input.length / ratio);
  const out = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const pos = i * ratio;
    const i0 = Math.floor(pos);
    const i1 = Math.min(i0 + 1, input.length - 1);
    const frac = pos - i0;
    out[i] = input[i0] * (1 - frac) + input[i1] * frac;
  }
  return out;
}

const cues = [
  { file: "vo-01.wav", start: 2.0 },
  { file: "vo-02.wav", start: 5.3 },
  { file: "vo-03.wav", start: 13.0 },
  { file: "vo-04.wav", start: 27.6 },
  { file: "vo-05.wav", start: 32.0 },
  { file: "vo-06.wav", start: 45.0 },
  { file: "vo-07.wav", start: 49.6 },
  { file: "vo-08.wav", start: 73.0 },
  { file: "vo-09.wav", start: 78.0 },
  { file: "vo-10.wav", start: 84.5 },
];

const vo = makeBus();
for (const cue of cues) {
  const wav = readWav(path.join(voDir, cue.file));
  const mono = wav.channels.length > 1
    ? wav.channels[0].map((v, i) => (v + wav.channels[1][i]) * 0.5)
    : wav.channels[0];
  const samples = resampleLinear(mono, wav.sampleRate, SR);
  const startSample = Math.floor(cue.start * SR);
  const fade = Math.floor(0.012 * SR);
  for (let i = 0; i < samples.length; i++) {
    const idx = startSample + i;
    if (idx >= TOTAL) break;
    let gain = 1;
    if (i < fade) gain = i / fade;
    const tail = samples.length - i;
    if (tail < fade) gain = Math.min(gain, tail / fade);
    const v = samples[i] * gain;
    vo.l[idx] += v;
    vo.r[idx] += v;
  }
}

// Envelope follower for ducking (10ms blocks, fast attack, slow release).
const block = Math.floor(SR * 0.01);
const blocks = Math.ceil(TOTAL / block);
const env = new Float32Array(blocks);
let peak = 0;
for (let b = 0; b < blocks; b++) {
  let sum = 0;
  const end = Math.min(TOTAL, (b + 1) * block);
  for (let i = b * block; i < end; i++) sum += vo.l[i] * vo.l[i];
  const rms = Math.sqrt(sum / Math.max(1, end - b * block));
  peak = Math.max(peak, rms);
  env[b] = rms;
}
const norm = peak > 0 ? 1 / peak : 0;
let follower = 0;
for (let b = 0; b < blocks; b++) {
  const target = env[b] * norm;
  follower = target > follower ? target : follower * 0.92 + target * 0.08;
  env[b] = follower;
}

const score = makeBus();
for (let n = 0; n < TOTAL; n++) {
  const b = Math.min(blocks - 1, Math.floor(n / block));
  const duck = 1 - 0.58 * clamp(env[b], 0, 1);
  score.l[n] = (music.l[n] + drums.l[n] + sfx.l[n] + rain.l[n]) * duck;
  score.r[n] = (music.r[n] + drums.r[n] + sfx.r[n] + rain.r[n]) * duck;
}

const mix = makeBus();
let max = 0;
for (let n = 0; n < TOTAL; n++) {
  mix.l[n] = score.l[n] + vo.l[n];
  mix.r[n] = score.r[n] + vo.r[n];
  max = Math.max(max, Math.abs(mix.l[n]), Math.abs(mix.r[n]));
}
const gain = max > 0 ? 0.94 / max : 1;
for (let n = 0; n < TOTAL; n++) {
  mix.l[n] = Math.tanh(mix.l[n] * gain * 1.1) / Math.tanh(1.1);
  mix.r[n] = Math.tanh(mix.r[n] * gain * 1.1) / Math.tanh(1.1);
}

function writeWav(file, bus) {
  const bytes = TOTAL * 2 * 2;
  const buf = Buffer.alloc(44 + bytes);
  buf.write("RIFF", 0, "ascii");
  buf.writeUInt32LE(36 + bytes, 4);
  buf.write("WAVE", 8, "ascii");
  buf.write("fmt ", 12, "ascii");
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36, "ascii");
  buf.writeUInt32LE(bytes, 40);
  for (let n = 0; n < TOTAL; n++) {
    const l = clamp(bus.l[n], -1, 1);
    const r = clamp(bus.r[n], -1, 1);
    buf.writeInt16LE(Math.round(l * 32767), 44 + n * 4);
    buf.writeInt16LE(Math.round(r * 32767), 44 + n * 4 + 2);
  }
  fs.writeFileSync(file, buf);
}

writeWav(path.join(outDir, "rescue-mix-raw.wav"), mix);
console.log(`Wrote ${path.join(outDir, "rescue-mix-raw.wav")} (${DURATION}s, peak normalized)`);
