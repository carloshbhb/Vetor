import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Easing, interpolate } from 'remotion';
import { INK } from '../kit2d/rig';
import { Cam, GROUND2, CURB, Layer, Svg } from '../kit2d/street';
import { Glow2, h1, Pigeon } from '../kit2d/props';
import { LABEL_FONT } from '../three/look';

/**
 * Ep 5 (What If You Could Control Gravity?) sets, props and helpers, all flat 2D.
 * World units follow kit2d: the floor / sidewalk top is GROUND2 (880).
 */

export type V2 = [number, number];
export const ease = (f: number, a: number, b: number, from: number, to: number) =>
  interpolate(f, [a, b], [from, to], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });
export const lin = (f: number, a: number, b: number, from: number, to: number) => interpolate(f, [a, b], [from, to], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const after = (f: number, cue: number) => f >= cue;
/** Smooth 0..1 from cue over len frames. */
export const ramp = (f: number, cue: number, len = 12) => ease(f, cue, cue + len, 0, 1);
/** Floaty bob for weightless things. */
export const bob = (f: number, seed = 0, amp = 8) => Math.sin(f / 22 + seed) * amp + Math.sin(f / 9 + seed * 2) * amp * 0.25;

/* ---------------- frame + grade ---------------- */

export type Mood = 'day' | 'night' | 'winter' | 'dusk' | 'interior' | 'interiorNight' | 'storm';
const GRADE: Record<Mood, string> = {
  day: 'linear-gradient(180deg, rgba(255,226,170,0.12), rgba(255,255,255,0) 50%, rgba(60,40,60,0.16))',
  interior: 'linear-gradient(180deg, rgba(255,214,150,0.16), rgba(255,255,255,0) 55%, rgba(60,30,30,0.18))',
  night: 'linear-gradient(180deg, rgba(40,50,140,0.30), rgba(20,20,60,0.10) 55%, rgba(10,5,30,0.35))',
  interiorNight: 'linear-gradient(180deg, rgba(40,50,140,0.22), rgba(255,170,90,0.06) 60%, rgba(10,5,30,0.35))',
  winter: 'linear-gradient(180deg, rgba(160,200,255,0.20), rgba(255,255,255,0) 55%, rgba(30,50,90,0.20))',
  dusk: 'linear-gradient(180deg, rgba(120,60,180,0.20), rgba(255,140,80,0.10) 60%, rgba(30,10,40,0.28))',
  storm: 'linear-gradient(180deg, rgba(60,80,140,0.35), rgba(20,20,40,0.15) 55%, rgba(10,5,20,0.40))',
};
const DIM: Partial<Record<Mood, string>> = {
  night: 'rgba(10,12,40,0.38)',
  interiorNight: 'rgba(10,12,40,0.30)',
  storm: 'rgba(20,24,50,0.35)',
};

/**
 * One 2D shot. `world` is drawn in world space under the camera; `fg` too but sharp with a halo
 * (the in-focus subject); `screen` is screen-space svg on top (rain, leaves, UI).
 * blur > 0 puts the world out of focus (close-ups).
 */
export const Frame: React.FC<{
  cam: Cam;
  f: number;
  mood?: Mood;
  back?: React.ReactNode;
  world: React.ReactNode;
  fg?: React.ReactNode;
  screen?: React.ReactNode;
  html?: React.ReactNode;
  blur?: number;
  halo?: string;
  shake?: number;
  flash?: number;
  /** Out-of-focus foreground drawn closer to the lens (parallax 1.5, blurred). */
  near?: React.ReactNode;
  /** Handheld drift (0 = locked). On by default for life in every shot. */
  drift?: number;
}> = ({ cam, f, mood = 'day', back, world, fg, screen, html, blur = 0, halo = '#FFB466', shake = 0, flash = 0, near, drift = 1 }) => {
  const sx = (shake ? Math.sin(f * 2.1) * 14 * shake + Math.sin(f * 5.3) * 6 * shake : 0) + (Math.sin(f / 47) * 9 + Math.sin(f / 23 + 1) * 4) * drift;
  const sy = (shake ? Math.cos(f * 2.7) * 10 * shake : 0) + (Math.sin(f / 53 + 2) * 6 + Math.sin(f / 29) * 3) * drift;
  const c2: Cam = { x: cam.x + sx / cam.z, y: cam.y + sy / cam.z, z: cam.z * (1 + Math.sin(f / 90) * 0.006 * drift) };
  return (
    <AbsoluteFill style={{ background: '#000', overflow: 'hidden' }}>
      <AbsoluteFill style={blur ? { filter: `blur(${blur}px) saturate(1.1)`, transform: 'scale(1.03)' } : undefined}>
        <Svg>
          {back}
          <Layer cam={c2}>{world}</Layer>
        </Svg>
      </AbsoluteFill>
      {DIM[mood] ? <AbsoluteFill style={{ background: DIM[mood], mixBlendMode: 'multiply' }} /> : null}
      {fg ? (
        <AbsoluteFill style={{ filter: `drop-shadow(0 0 4px ${halo}) drop-shadow(0 0 16px ${halo}88)` }}>
          <Svg>
            <Layer cam={c2}>{fg}</Layer>
          </Svg>
        </AbsoluteFill>
      ) : null}
      {near ? (
        <AbsoluteFill style={{ filter: 'blur(18px) brightness(0.6) saturate(0.9)' }}>
          <Svg>
            {near}
          </Svg>
        </AbsoluteFill>
      ) : null}
      {screen ? <Svg>{screen}</Svg> : null}
      <AbsoluteFill style={{ background: GRADE[mood], mixBlendMode: 'soft-light' }} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 58%, rgba(20,10,20,0.32) 100%)' }} />
      <Grain f={f} />
      {html}
      {flash > 0 ? <AbsoluteFill style={{ background: '#FFFFFF', opacity: flash }} /> : null}
    </AbsoluteFill>
  );
};
const Grain: React.FC<{ f: number }> = ({ f }) => (
  <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, opacity: 0.05, mixBlendMode: 'overlay' }}>
    <filter id="g5">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={f % 9} />
    </filter>
    <rect width="100%" height="100%" filter="url(#g5)" />
  </svg>
);

/* ---------------- the power UI ---------------- */

/** The gauge over Vee's head (world space). v = gravity value, s = size. Color goes red at extremes. */
export const Gauge: React.FC<{ x: number; y: number; v: number; s?: number; o?: number; f: number }> = ({ x, y, v, s = 1, o = 1, f }) => {
  const c = v <= 0.05 ? '#FF4A5A' : v >= 2 ? '#FF8A3A' : '#5CE6FF';
  const flick = 0.85 + 0.15 * Math.sin(f / 3);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
      <rect x={-92} y={-34} width={184} height={68} rx={18} fill="#120E1A" opacity={0.88} stroke={c} strokeWidth={5} style={{ filter: `drop-shadow(0 0 10px ${c}) drop-shadow(0 0 26px ${c})` }} />
      <text x={0} y={18} textAnchor="middle" fontFamily={LABEL_FONT} fontWeight={800} fontSize={48} fill={c} opacity={flick} style={{ filter: `drop-shadow(0 0 8px ${c})` }}>
        {v.toFixed(2)} g
      </text>
      <path d="M-10 34 L0 46 L10 34 Z" fill="#120E1A" stroke={c} strokeWidth={4} />
    </g>
  );
};
/** A small dial ring around something Vee is controlling. */
export const Dial: React.FC<{ x: number; y: number; r: number; o?: number; f: number; c?: string }> = ({ x, y, r, o = 1, f, c = '#5CE6FF' }) => (
  <g opacity={o}>
    <circle cx={x} cy={y} r={r} fill="none" stroke={c} strokeWidth={4} strokeDasharray="14 10" transform={`rotate(${f * 2} ${x} ${y})`} style={{ filter: `drop-shadow(0 0 8px ${c})` }} />
    <circle cx={x} cy={y} r={r * 0.88} fill={c} opacity={0.06} />
  </g>
);

/* ---------------- props ---------------- */

/** Paper coffee cup with lid and sleeve. tilt in degrees. */
export const Cup: React.FC<{ x: number; y: number; s?: number; tilt?: number; steam?: boolean; f?: number }> = ({ x, y, s = 1, tilt = 0, steam = true, f = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${s})`}>
    {steam
      ? [0, 1, 2].map((i) => (
          <path key={i} d={`M${-10 + i * 10} -48 q-6 -14 0 -28 q6 -14 0 -28`} fill="none" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" opacity={0.35 + 0.2 * Math.sin(f / 8 + i)} transform={`translate(0 ${-((f * 0.8 + i * 12) % 20)})`} />
        ))
      : null}
    <path d="M-20 -40 L20 -40 L15 0 L-15 0 Z" fill="#F3E6CF" stroke={INK} strokeWidth={4} />
    <rect x={-23} y={-48} width={46} height={10} rx={3} fill="#6A4A3A" stroke={INK} strokeWidth={4} />
    <rect x={-18} y={-26} width={36} height={13} fill="#C8643C" />
  </g>
);
/** Coffee leaving a cup in zero g: floating spheres. */
export const CoffeeBlobs: React.FC<{ x: number; y: number; f: number; n?: number; spread?: number }> = ({ x, y, f, n = 7, spread = 1 }) => (
  <g>
    {Array.from({ length: n }).map((_, i) => {
      const r = 6 + h1(i + 3) * 12;
      const bx = x + (h1(i) - 0.5) * 90 * spread + Math.sin(f / 20 + i) * 6;
      const by = y - h1(i + 9) * 110 * spread - f * 0.15 * (1 + h1(i)) + Math.cos(f / 17 + i) * 5;
      return (
        <g key={i}>
          <circle cx={bx} cy={by} r={r} fill="#6E4228" stroke={INK} strokeWidth={3} />
          <circle cx={bx - r * 0.35} cy={by - r * 0.35} r={r * 0.3} fill="#FFFFFF" opacity={0.45} />
        </g>
      );
    })}
  </g>
);
/** Coffee splash on the floor (t frames since impact). */
export const Splash2: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) => {
  if (t < 0) return null;
  const k = Math.min(1, t / 10);
  return (
    <g>
      <ellipse cx={x} cy={y} rx={30 + 70 * k} ry={8 + 10 * k} fill="#6E4228" stroke={INK} strokeWidth={3} opacity={0.95} />
      {Array.from({ length: 8 }).map((_, i) => {
        const a = Math.PI + (i / 7) * Math.PI;
        const d = 30 + 90 * k;
        const lift = Math.sin(Math.min(1, t / 14) * Math.PI) * 60 * (0.5 + h1(i));
        return <circle key={i} cx={x + Math.cos(a) * d} cy={y - lift + Math.sin(a) * 4} r={5 + h1(i + 4) * 5} fill="#6E4228" stroke={INK} strokeWidth={2} opacity={t > 22 ? 0 : 1} />;
      })}
    </g>
  );
};

/** Phone (in hand or floating). */
export const Phone: React.FC<{ x: number; y: number; rot?: number; s?: number; lit?: boolean }> = ({ x, y, rot = 0, s = 1, lit = true }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <rect x={-22} y={-40} width={44} height={80} rx={8} fill="#22222A" stroke={INK} strokeWidth={4} />
    <rect x={-17} y={-33} width={34} height={64} rx={3} fill={lit ? '#8FD0FF' : '#3A3A48'} />
  </g>
);

/** Fridge, can float (dy up) and tilt; door swings open (0..1); a pickle jar drifts out. */
export const Fridge: React.FC<{ x: number; y: number; dy?: number; tilt?: number; door?: number; jar?: V2 | null }> = ({ x, y, dy = 0, tilt = 0, door = 0, jar = null }) => (
  <g>
    {dy > 4 ? <ellipse cx={x} cy={y + 4} rx={90 - Math.min(60, dy * 0.2)} ry={12} fill="#000" opacity={Math.max(0.05, 0.22 - dy * 0.0008)} /> : <ellipse cx={x} cy={y + 4} rx={92} ry={12} fill="#000" opacity={0.22} />}
    <g transform={`translate(${x} ${y - dy}) rotate(${tilt} 0 -200)`}>
      <rect x={-85} y={-400} width={170} height={400} rx={14} fill="#E8EEF0" stroke={INK} strokeWidth={5} />
      <rect x={-85} y={-400} width={170} height={400} rx={14} fill="url(#shade-v)" />
      <line x1={-85} y1={-260} x2={85} y2={-260} stroke={INK} strokeWidth={4} />
      <rect x={60} y={-350} width={10} height={60} rx={5} fill="#9AA4AA" stroke={INK} strokeWidth={2} />
      <rect x={60} y={-230} width={10} height={90} rx={5} fill="#9AA4AA" stroke={INK} strokeWidth={2} />
      {/* magnets and a note */}
      <rect x={-60} y={-230} width={50} height={60} fill="#F7F3EA" stroke={INK} strokeWidth={2} transform="rotate(-6 -35 -200)" />
      <circle cx={-35} cy={-232} r={7} fill="#E8643C" stroke={INK} strokeWidth={2} />
      <circle cx={20} cy={-120} r={9} fill="#4A7A9A" stroke={INK} strokeWidth={2} />
      <rect x={-10} y={-330} width={34} height={24} rx={4} fill="#F2C84A" stroke={INK} strokeWidth={2} />
      {door > 0 ? (
        <g>
          {/* open interior + swung door */}
          <rect x={-80} y={-255} width={160} height={248} fill="#FFF8E8" stroke={INK} strokeWidth={3} />
          <line x1={-80} y1={-170} x2={80} y2={-170} stroke="#C8C0B0" strokeWidth={4} />
          <line x1={-80} y1={-90} x2={80} y2={-90} stroke="#C8C0B0" strokeWidth={4} />
          <rect x={-60} y={-210} width={40} height={40} fill="#E8403A" stroke={INK} strokeWidth={2} />
          <rect x={10} y={-140} width={50} height={50} fill="#F2EEE4" stroke={INK} strokeWidth={2} />
          <path d={`M85 -258 L${85 + 150 * door} ${-258 - 20 * door} L${85 + 150 * door} ${12 * door - 6} L85 -6 Z`} fill="#DDE4E8" stroke={INK} strokeWidth={4} />
          <Glow2 x={0} y={-140} r={160} c="white" o={0.5} />
        </g>
      ) : null}
    </g>
    {jar ? (
      <g transform={`translate(${jar[0]} ${jar[1]}) rotate(${jar[0] * 0.2})`}>
        <rect x={-22} y={-50} width={44} height={56} rx={8} fill="#B8D88A" stroke={INK} strokeWidth={4} opacity={0.95} />
        <rect x={-24} y={-60} width={48} height={14} rx={4} fill="#C8403A" stroke={INK} strokeWidth={3} />
        {[0, 1, 2].map((i) => <ellipse key={i} cx={-8 + i * 8} cy={-20 + (i % 2) * 10} rx={6} ry={16} fill="#6A8A3A" opacity={0.8} />)}
      </g>
    ) : null}
  </g>
);

/** Vee's apartment: kitchen + living area, window onto the street with the bakery sign and pigeon. */
export const Apartment: React.FC<{ f: number; night?: boolean; windowView?: React.ReactNode; children?: React.ReactNode }> = ({ f, night = false, windowView, children }) => (
  <g>
    {/* walls */}
    <rect x={-1200} y={-400} width={3600} height={1300} fill={night ? '#3A3456' : '#E8D2B0'} />
    <rect x={-1200} y={500} width={3600} height={380} fill={night ? '#332C4C' : '#DCC4A0'} />
    <rect x={-1200} y={494} width={3600} height={12} fill={night ? '#2A2440' : '#C8AE88'} />
    {/* wallpaper stripes */}
    {Array.from({ length: 60 }).map((_, i) => <rect key={i} x={-1200 + i * 60} y={-400} width={4} height={894} fill="#000" opacity={0.04} />)}
    {/* floor */}
    <rect x={-1200} y={GROUND2} width={3600} height={400} fill={night ? '#3A2A24' : '#9A6E4A'} />
    {Array.from({ length: 40 }).map((_, i) => <line key={i} x1={-1200 + i * 90} y1={GROUND2} x2={-1260 + i * 90} y2={GROUND2 + 400} stroke="#000" strokeWidth={3} opacity={0.12} />)}
    <rect x={-1200} y={GROUND2 - 14} width={3600} height={16} fill={night ? '#2A2020' : '#7A5236'} stroke={INK} strokeWidth={3} />
    {/* window with the street */}
    <g>
      <rect x={720} y={120} width={560} height={520} fill={night ? '#141634' : '#BFD9E2'} />
      <svg x={720} y={120} width={560} height={520} viewBox="0 0 560 520" overflow="hidden">
        {windowView}
      </svg>
      <rect x={720} y={120} width={560} height={520} fill="url(#glass)" />
      <rect x={705} y={105} width={590} height={550} fill="none" stroke="#F2EEE4" strokeWidth={26} />
      <rect x={705} y={105} width={590} height={550} fill="none" stroke={INK} strokeWidth={4} />
      <line x1={1000} y1={120} x2={1000} y2={640} stroke="#F2EEE4" strokeWidth={16} />
      <rect x={690} y={650} width={620} height={26} fill="#F2EEE4" stroke={INK} strokeWidth={4} />
      {/* plant on sill */}
      <g transform="translate(1210 650)">
        <path d="M-26 -40 L26 -40 L20 0 L-20 0 Z" fill="#C86A4A" stroke={INK} strokeWidth={3} />
        {Array.from({ length: 6 }).map((_, i) => <ellipse key={i} cx={Math.cos(i) * 20} cy={-60 - i * 8} rx={20} ry={9} fill={i % 2 ? '#4E8A4A' : '#6AA65A'} stroke={INK} strokeWidth={2} transform={`rotate(${i * 30 - 70 + Math.sin(f / 30 + i) * 3} ${Math.cos(i) * 20} ${-60 - i * 8})`} />)}
      </g>
      {/* curtains */}
      <path d={`M650 90 Q${690 + Math.sin(f / 40) * 6} 380 640 690 L700 690 Q720 380 710 90 Z`} fill="#C8553D" stroke={INK} strokeWidth={4} />
      <path d={`M1350 90 Q${1310 + Math.sin(f / 37) * 6} 380 1360 690 L1300 690 Q1280 380 1290 90 Z`} fill="#C8553D" stroke={INK} strokeWidth={4} />
      <rect x={630} y={76} width={740} height={16} rx={8} fill="#6A4A3A" stroke={INK} strokeWidth={3} />
      {!night ? <path d="M720 120 L1280 120 L1500 880 L500 880 Z" fill="#FFF2D0" opacity={0.12} /> : null}
    </g>
    {/* kitchen: counter, cabinets, stove, kettle */}
    <g>
      <rect x={-640} y={140} width={520} height={200} fill="#5A7A6A" stroke={INK} strokeWidth={4} />
      {[0, 1, 2].map((i) => <rect key={i} x={-628 + i * 172} y={152} width={160} height={176} rx={6} fill="#6A8A7A" stroke={INK} strokeWidth={3} />)}
      {[0, 1, 2].map((i) => <circle key={i} cx={-560 + i * 172} cy={300} r={6} fill="#D8B060" stroke={INK} strokeWidth={2} />)}
      <rect x={-660} y={600} width={560} height={30} fill="#E8E0D0" stroke={INK} strokeWidth={4} />
      <rect x={-650} y={630} width={540} height={250} fill="#5A7A6A" stroke={INK} strokeWidth={4} />
      {[0, 1, 2].map((i) => <rect key={i} x={-638 + i * 178} y={646} width={166} height={220} rx={6} fill="#6A8A7A" stroke={INK} strokeWidth={3} />)}
      <rect x={-640} y={420} width={520} height={180} fill="#F2EEE4" opacity={0.5} />
      {Array.from({ length: 12 }).map((_, i) => <line key={i} x1={-640 + i * 44} y1={420} x2={-640 + i * 44} y2={600} stroke="#C8C0B0" strokeWidth={2} />)}
      <g transform="translate(-520 600)">
        <path d="M-40 0 Q-46 -70 0 -76 Q46 -70 40 0 Z" fill="#E8643C" stroke={INK} strokeWidth={4} />
        <path d="M30 -40 Q70 -50 60 -10" fill="none" stroke={INK} strokeWidth={6} />
        <rect x={-14} y={-90} width={28} height={16} rx={6} fill="#2A2A2A" />
      </g>
      <g transform="translate(-300 600)">
        {[0, 1, 2, 3].map((i) => <rect key={i} x={-60 + i * 30} y={-60 - (i % 2) * 12} width={24} height={60 + (i % 2) * 12} rx={4} fill={['#F2C84A', '#4A7A9A', '#C8553D', '#7A9A5A'][i]} stroke={INK} strokeWidth={2} />)}
      </g>
    </g>
    {/* living: shelf with books, frames, lamp, rug, small table, chair */}
    <g>
      <rect x={1500} y={260} width={420} height={18} fill="#6E4A30" stroke={INK} strokeWidth={3} />
      {Array.from({ length: 12 }).map((_, i) => <rect key={i} x={1512 + i * 32} y={198 + (i % 3) * 6} width={26} height={62 - (i % 3) * 6} fill={['#C8553D', '#E2B54A', '#4A7A9A', '#7A9A5A', '#E8E0D0', '#8A5A9A'][i % 6]} stroke={INK} strokeWidth={2} />)}
      <rect x={1560} y={340} width={140} height={110} fill="#E2B54A" stroke="#2A2020" strokeWidth={10} />
      <rect x={1740} y={320} width={110} height={140} fill="#7AB0D0" stroke="#2A2020" strokeWidth={10} />
      <g transform="translate(2020 880)">
        <rect x={-6} y={-420} width={12} height={420} fill="#2A2420" />
        <path d="M-70 -520 L70 -520 L50 -420 L-50 -420 Z" fill="#F6D4A0" stroke={INK} strokeWidth={4} />
        {night ? <Glow2 x={0} y={-470} r={300} c="amber" o={0.8} /> : null}
      </g>
      <ellipse cx={1600} cy={960} rx={420} ry={50} fill="#A86A56" stroke={INK} strokeWidth={4} />
      <ellipse cx={1600} cy={960} rx={340} ry={36} fill="#C8856A" />
      <g transform="translate(260 880)">
        <rect x={-150} y={-190} width={300} height={22} rx={6} fill="#8A5A3A" stroke={INK} strokeWidth={4} />
        <path d="M-130 -168 L-120 0 M130 -168 L120 0" stroke={INK} strokeWidth={12} strokeLinecap="round" />
      </g>
    </g>
    {children}
  </g>
);

/** What you see through the apartment window (draw inside a 560x520 box). */
export const WindowView: React.FC<{ f: number; night?: boolean; pigeonY?: number; pigeonFlap?: boolean; walt?: boolean }> = ({ f, night = false, pigeonY = 0, pigeonFlap = false, walt = false }) => (
  <g>
    <rect width={560} height={520} fill={night ? '#141634' : '#C8DEE6'} />
    {/* building across the street */}
    <rect x={-20} y={60} width={600} height={520} fill={night ? '#2A2440' : '#E7D2B4'} stroke={INK} strokeWidth={3} />
    {[0, 1, 2].map((c) => <rect key={c} x={30 + c * 180} y={90} width={120} height={90} fill={night ? (c === 1 ? '#F7D58A' : '#1E2040') : '#5A6A80'} stroke="#F2EEE4" strokeWidth={8} />)}
    <rect x={-20} y={230} width={600} height={80} fill="#2F5A4A" stroke={INK} strokeWidth={3} />
    <text x={280} y={286} textAnchor="middle" fontFamily={LABEL_FONT} fontWeight={800} fontSize={44} fill="#F7EBDA" letterSpacing={2}>
      BAKERY
    </text>
    {Array.from({ length: 12 }).map((_, i) => <path key={i} d={`M${i * 50 - 10} 310 L${i * 50 + 40} 310 L${i * 50 + 42} 380 Q${i * 50 + 15} 396 ${i * 50 - 8} 380 Z`} fill={i % 2 ? '#F7EBDA' : '#E8643C'} stroke={INK} strokeWidth={2} />)}
    <rect x={-20} y={390} width={600} height={140} fill="#E4D6BE" />
    {/* the pigeon on the sign */}
    <g transform={`translate(380 ${226 - pigeonY})`}>
      <ellipse cx={0} cy={-14} rx={18} ry={10} fill="#8A90A0" stroke={INK} strokeWidth={2.5} />
      <circle cx={13} cy={-24} r={8} fill="#7A8090" stroke={INK} strokeWidth={2.5} />
      <circle cx={16} cy={-25} r={1.8} fill={INK} />
      <path d="M20 -24 L27 -22 L20 -20 Z" fill="#D8A060" />
      {pigeonFlap ? <path d={`M-4 -18 Q-14 ${-40 - Math.sin(f) * 14} -30 ${-34 - Math.sin(f) * 18} Q-10 -26 4 -16 Z`} fill="#9EA4B2" stroke={INK} strokeWidth={2} /> : <path d="M-14 -18 Q-2 -24 10 -16 Q-2 -10 -14 -14 Z" fill="#7A8090" stroke={INK} strokeWidth={1.5} />}
      {pigeonY < 2 ? <path d="M-2 -6 L-3 2 M4 -6 L5 2" stroke="#C86A4A" strokeWidth={2} /> : null}
    </g>
    {walt ? (
      <g transform="translate(150 470) scale(0.42)">
        <circle cx={0} cy={-360} r={50} fill="#17121C" />
        <path d="M-40 -300 Q-46 -160 -30 -120 L30 -120 Q46 -160 40 -300 Z" fill="#8A6A4A" stroke={INK} strokeWidth={6} />
        <path d="M-18 -120 L-20 0 M18 -120 L22 0" stroke={INK} strokeWidth={14} />
        <ellipse cx={0} cy={-398} rx={56} ry={14} fill="#5A4A3A" />
        <rect x={-34} y={-430} width={68} height={34} rx={6} fill="#5A4A3A" />
      </g>
    ) : null}
  </g>
);

/** City bus, side view. slide = sideways sliding angle (deg), lights on. */
export const Bus2D: React.FC<{ x: number; y: number; dir?: 1 | -1; f: number; spin?: number; rot?: number; heads?: number; slam?: number }> = ({ x, y, dir = 1, f, spin = 0, rot = 0, heads = 9, slam = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${dir} ${1 - slam * 0.06}) rotate(${rot})`}>
    <ellipse cx={0} cy={8} rx={420} ry={16} fill="#000" opacity={0.25} />
    <rect x={-400} y={-300} width={800} height={270} rx={30} fill="#3E8A7A" stroke={INK} strokeWidth={6} />
    <rect x={-400} y={-120} width={800} height={60} fill="#F2C23A" stroke={INK} strokeWidth={4} />
    <rect x={-400} y={-300} width={800} height={36} rx={18} fill="#E8EEF0" stroke={INK} strokeWidth={4} />
    {Array.from({ length: 7 }).map((_, i) => (
      <g key={i}>
        <rect x={-370 + i * 104} y={-250} width={90} height={110} rx={8} fill="#BFD8E8" stroke={INK} strokeWidth={4} />
        {i < heads ? <circle cx={-325 + i * 104} cy={-180 + Math.sin(f / 7 + i) * 2} r={24} fill="#17121C" /> : null}
        {i < heads ? (
          <>
            <ellipse cx={-334 + i * 104} cy={-184} rx={5} ry={7} fill="#FFF" />
            <ellipse cx={-316 + i * 104} cy={-184} rx={5} ry={7} fill="#FFF" />
          </>
        ) : null}
        <rect x={-370 + i * 104} y={-250} width={90} height={110} rx={8} fill="url(#glass)" />
      </g>
    ))}
    <rect x={300} y={-260} width={80} height={230} rx={6} fill="#2A4A44" stroke={INK} strokeWidth={4} />
    <rect x={312} y={-250} width={56} height={120} fill="#BFD8E8" stroke={INK} strokeWidth={3} />
    <rect x={-380} y={-292} width={240} height={26} rx={6} fill="#1A1A20" />
    <text x={-260} y={-272} textAnchor="middle" fontFamily={LABEL_FONT} fontWeight={800} fontSize={20} fill="#F7A83A" transform={dir < 0 ? 'scale(-1 1) translate(520 0)' : undefined}>
      14 CROSSTOWN
    </text>
    <rect x={392} y={-90} width={16} height={22} rx={4} fill="#FFF2C0" />
    <Glow2 x={410} y={-80} r={80} c="warm" o={0.6} />
    {[-260, 250].map((wx) => (
      <g key={wx} transform={`translate(${wx} -26) rotate(${spin})`}>
        <circle r={52} fill="#22222A" stroke={INK} strokeWidth={5} />
        <circle r={26} fill="#B8BCC4" stroke={INK} strokeWidth={4} />
        <line x1={-20} y1={0} x2={20} y2={0} stroke={INK} strokeWidth={4} />
        <line x1={0} y1={-20} x2={0} y2={20} stroke={INK} strokeWidth={4} />
      </g>
    ))}
  </g>
);

/** Window AC unit (can fall, tilt). */
export const ACUnit: React.FC<{ x: number; y: number; rot?: number; drip?: number }> = ({ x, y, rot = 0, drip = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <rect x={-70} y={-50} width={140} height={100} rx={8} fill="#D8DCD8" stroke={INK} strokeWidth={5} />
    {Array.from({ length: 7 }).map((_, i) => <line key={i} x1={-56} y1={-34 + i * 11} x2={20} y2={-34 + i * 11} stroke="#8A9090" strokeWidth={4} />)}
    <rect x={30} y={-36} width={30} height={20} rx={3} fill="#B8BCB8" stroke={INK} strokeWidth={2} />
    <circle cx={45} cy={18} r={9} fill="#8A9090" stroke={INK} strokeWidth={2} />
    {drip > 0 ? [0, 1, 2].map((i) => <ellipse key={i} cx={-40 + i * 30} cy={60 + ((drip * 3 + i * 20) % 60)} rx={3} ry={6} fill="#9AC8E8" opacity={0.8} />) : null}
  </g>
);

export const Stroller: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={4} rx={70} ry={8} fill="#000" opacity={0.18} />
    <path d="M-60 -120 Q-60 -170 0 -170 L40 -170 L40 -70 L-60 -70 Z" fill="#5A7AB8" stroke={INK} strokeWidth={4} />
    <path d="M-60 -120 Q-30 -170 20 -170" fill="none" stroke="#3E5A90" strokeWidth={10} />
    <path d="M40 -150 L80 -200" stroke={INK} strokeWidth={8} strokeLinecap="round" />
    <path d="M-40 -70 L-50 -26 M30 -70 L40 -26" stroke={INK} strokeWidth={6} />
    {[-50, 40].map((wx) => <circle key={wx} cx={wx} cy={-20} r={18} fill="#2A2A30" stroke={INK} strokeWidth={4} />)}
  </g>
);

/** Black SUV (side view). */
export const SUV: React.FC<{ x: number; y: number; dir?: 1 | -1; f: number; exhaust?: boolean }> = ({ x, y, dir = 1, f, exhaust = true }) => (
  <g transform={`translate(${x} ${y}) scale(${dir} 1)`}>
    <ellipse cx={0} cy={6} rx={230} ry={14} fill="#000" opacity={0.3} />
    <path d="M-220 -40 L-214 -120 L-150 -130 L-110 -220 L130 -220 L170 -130 L220 -116 L224 -40 Z" fill="#17171C" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    <path d="M-96 -206 L-6 -206 L-6 -136 L-130 -136 Z M8 -206 L120 -206 L150 -136 L8 -136 Z" fill="#2A2E3A" stroke="#3A3E4A" strokeWidth={3} />
    <path d="M-80 -196 L-40 -146" stroke="#FFFFFF" strokeWidth={5} opacity={0.2} />
    <rect x={212} y={-110} width={14} height={14} rx={3} fill="#FFF2C0" />
    <rect x={-226} y={-110} width={10} height={16} rx={3} fill="#C8302A" />
    <Glow2 x={-224} y={-100} r={40} c="red" o={0.6} />
    {[-140, 140].map((wx) => (
      <g key={wx} transform={`translate(${wx} -32)`}>
        <circle r={42} fill="#101014" stroke={INK} strokeWidth={4} />
        <circle r={20} fill="#5A5E66" stroke={INK} strokeWidth={3} />
      </g>
    ))}
    {exhaust ? [0, 1, 2].map((i) => <circle key={i} cx={-250 - ((f * 1.5 + i * 20) % 60)} cy={-36 - ((f + i * 20) % 60) * 0.3} r={10 + ((f + i * 20) % 60) * 0.25} fill="#9AA0AA" opacity={0.3 - ((f + i * 20) % 60) / 220} />) : null}
  </g>
);

/** Quadcopter drone with a blinking red light. */
export const Drone: React.FC<{ x: number; y: number; f: number; s?: number }> = ({ x, y, f, s = 1 }) => (
  <g transform={`translate(${x} ${y + Math.sin(f / 9) * 6}) scale(${s})`}>
    {[-1, 1].map((sx) => (
      <g key={sx}>
        <line x1={0} y1={0} x2={sx * 70} y2={-14} stroke={INK} strokeWidth={8} />
        <ellipse cx={sx * 70} cy={-22} rx={44} ry={6} fill="#C8D0D8" opacity={0.5 + 0.3 * Math.sin(f * 2 + sx)} />
      </g>
    ))}
    <rect x={-34} y={-16} width={68} height={34} rx={10} fill="#2A2A34" stroke={INK} strokeWidth={4} />
    <circle cx={0} cy={22} r={12} fill="#101014" stroke={INK} strokeWidth={3} />
    <circle cx={2} cy={21} r={5} fill="#3A5A8A" />
    <circle cx={26} cy={-8} r={5} fill={f % 30 < 15 ? '#FF3A3A' : '#5A1A1A'} />
    {f % 30 < 15 ? <Glow2 x={26} y={-8} r={30} c="red" o={0.8} /> : null}
  </g>
);

/** Rooftop at night with the skyline and a river beyond. lift 0..1 lifts the river (gravity off). */
export const Roof: React.FC<{ f: number; lift?: number; storm?: number; children?: React.ReactNode }> = ({ f, lift = 0, storm = 0, children }) => (
  <g>
    {/* skyline */}
    {Array.from({ length: 40 }).map((_, i) => {
      const w = 90 + h1(i) * 140;
      const h = 220 + h1(i + 5) * 520;
      const x = -1600 + i * 130;
      return (
        <g key={i}>
          <rect x={x} y={560 - h} width={w} height={h} fill={i % 3 ? '#1E2246' : '#262A52'} stroke="#2E3260" strokeWidth={2} />
          {Array.from({ length: Math.floor(h / 40) }).map((__, r) =>
            [0, 1, 2].map((c) => (h1(i * 31 + r * 7 + c) > 0.55 ? <rect key={`${r}-${c}`} x={x + 12 + c * (w / 3.4)} y={560 - h + 16 + r * 40} width={w / 6} height={16} fill="#F7D58A" opacity={0.85} /> : null)),
          )}
        </g>
      );
    })}
    {/* river with bridge: it lifts as one sheet when lift > 0 */}
    <g>
      <rect x={-1700} y={560} width={5400} height={120} fill="#1A2448" />
      <g transform={`translate(0 ${-lift * 260})`} opacity={1 - storm * 0}>
        <path d={`M-1700 ${590 + Math.sin(f / 6) * lift * 20} Q0 ${560 - lift * 80} 1700 ${590} T3700 590 L3700 680 L-1700 680 Z`} fill="#3A5A9A" opacity={0.95} />
        {Array.from({ length: 30 }).map((_, i) => <line key={i} x1={-1600 + i * 180} y1={610 + (i % 3) * 18} x2={-1520 + i * 180} y2={610 + (i % 3) * 18} stroke="#9AC8FF" strokeWidth={3} opacity={0.5} />)}
        {lift > 0.05 ? Array.from({ length: 40 }).map((_, i) => <circle key={'d' + i} cx={-1600 + h1(i) * 5000} cy={560 - h1(i + 3) * 400 * lift} r={6 + h1(i + 6) * 10} fill="#7AA8E8" opacity={0.7} />) : null}
      </g>
      <path d="M-400 560 L-400 470 Q200 380 800 470 L800 560" fill="none" stroke="#3A3E60" strokeWidth={14} />
      <line x1={-500} y1={500} x2={900} y2={500} stroke="#3A3E60" strokeWidth={12} />
      {Array.from({ length: 14 }).map((_, i) => <Glow2 key={i} x={-480 + i * 100} y={494} r={18} c="warm" o={0.8} />)}
    </g>
    <rect x={-1700} y={680} width={5400} height={100} fill="#161A36" />
    {/* the roof itself */}
    <rect x={-1700} y={GROUND2 - 40} width={5400} height={500} fill="#4A4652" />
    <rect x={-1700} y={GROUND2 - 70} width={5400} height={36} fill="#5A5664" stroke={INK} strokeWidth={4} />
    {Array.from({ length: 50 }).map((_, i) => <line key={i} x1={-1700 + i * 110} y1={GROUND2 - 40} x2={-1760 + i * 110} y2={GROUND2 + 460} stroke="#000" strokeWidth={2} opacity={0.12} />)}
    {/* water tank */}
    <g transform="translate(1500 840)">
      <path d="M-100 -60 L-90 0 M100 -60 L90 0 M-100 -60 L100 0 M100 -60 L-100 0" stroke={INK} strokeWidth={8} />
      <rect x={-120} y={-330} width={240} height={270} rx={20} fill="#8A5A3A" stroke={INK} strokeWidth={5} />
      {[0, 1, 2].map((i) => <line key={i} x1={-120} y1={-260 + i * 80} x2={120} y2={-260 + i * 80} stroke="#5A3A2A" strokeWidth={6} />)}
      <path d="M-130 -330 L0 -420 L130 -330 Z" fill="#6A4A3A" stroke={INK} strokeWidth={5} />
    </g>
    {/* vents, antenna, door */}
    <g transform="translate(-300 840)">
      <rect x={-60} y={-90} width={120} height={90} fill="#6A6A74" stroke={INK} strokeWidth={4} />
      <circle cx={0} cy={-45} r={30} fill="#4A4A54" stroke={INK} strokeWidth={4} />
      <line x1={-26} y1={-45} x2={26} y2={-45} stroke={INK} strokeWidth={4} transform={`rotate(${f * 6} 0 -45)`} />
    </g>
    <g transform="translate(-900 840)">
      <rect x={-120} y={-260} width={240} height={260} fill="#5A5664" stroke={INK} strokeWidth={5} />
      <rect x={-50} y={-200} width={100} height={200} fill="#2A2630" stroke={INK} strokeWidth={4} />
      <Glow2 x={0} y={-230} r={70} c="warm" o={0.7} />
      <rect x={-16} y={-250} width={32} height={14} rx={4} fill="#FFE2A0" />
    </g>
    <g transform="translate(500 840)">
      <line x1={0} y1={0} x2={0} y2={-420} stroke={INK} strokeWidth={8} />
      <line x1={-60} y1={-360} x2={60} y2={-360} stroke={INK} strokeWidth={6} />
      <line x1={-40} y1={-300} x2={40} y2={-300} stroke={INK} strokeWidth={6} />
      <circle cx={0} cy={-424} r={8} fill={f % 40 < 20 ? '#FF3A3A' : '#5A1A1A'} />
    </g>
    {children}
  </g>
);

/** Upward-rushing debris (gravity off): leaves, paper, hats, cans. k = strength 0..1, t = frames since start. */
export const Debris: React.FC<{ t: number; k: number; n?: number; seed?: number }> = ({ t, k, n = 60, seed = 1 }) => {
  if (k <= 0) return null;
  return (
    <g>
      {Array.from({ length: n }).map((_, i) => {
        const x = h1(i + seed) * 1920;
        const speed = 18 + h1(i + seed + 40) * 26;
        const y = 1180 - ((t * speed * k + h1(i + seed + 9) * 1300) % 1400);
        const kind = i % 5;
        const rot = t * (4 + h1(i) * 10) + i * 40;
        const c = ['#E2A93A', '#F2EEE4', '#C8643C', '#4A7A9A', '#8AB45A'][i % 5];
        return (
          <g key={i} transform={`translate(${x + Math.sin(t / 8 + i) * 20} ${y}) rotate(${rot})`} opacity={k}>
            {kind === 0 ? <ellipse rx={12} ry={6} fill={c} stroke={INK} strokeWidth={2} /> : null}
            {kind === 1 ? <rect x={-16} y={-12} width={32} height={24} fill="#F2EEE4" stroke={INK} strokeWidth={2} /> : null}
            {kind === 2 ? <rect x={-8} y={-14} width={16} height={28} rx={4} fill="#C8403A" stroke={INK} strokeWidth={2} /> : null}
            {kind === 3 ? <path d="M-22 6 L22 6 L14 -2 L14 -14 L-14 -14 L-14 -2 Z" fill="#3A3A48" stroke={INK} strokeWidth={2} /> : null}
            {kind === 4 ? <line x1={-4} y1={-40} x2={4} y2={40} stroke="#DDE8FF" strokeWidth={4} opacity={0.6} /> : null}
          </g>
        );
      })}
    </g>
  );
};

/** Glass shards bursting out of windows (screen space), t frames since burst. */
export const Shards: React.FC<{ t: number; seed?: number; n?: number }> = ({ t, seed = 1, n = 50 }) => {
  if (t < 0) return null;
  return (
    <g>
      {Array.from({ length: n }).map((_, i) => {
        const ox = h1(i + seed) * 1920;
        const oy = 200 + h1(i + seed + 3) * 600;
        const vx = (h1(i + seed + 6) - 0.5) * 30;
        const vy = -10 - h1(i + seed + 9) * 22;
        const x = ox + vx * t;
        const y = oy + vy * t;
        return <path key={i} d="M0 -10 L8 6 L-6 8 Z" fill="#DDF0FF" stroke="#FFFFFF" strokeWidth={1.5} opacity={Math.max(0, 0.9 - t / 60)} transform={`translate(${x} ${y}) rotate(${t * 12 + i * 30}) scale(${1 + h1(i) * 1.5})`} />;
      })}
    </g>
  );
};

/** Snow falling (screen space). */
export const Snow: React.FC<{ f: number; n?: number; o?: number }> = ({ f, n = 120, o = 0.8 }) => (
  <g>
    {Array.from({ length: n }).map((_, i) => {
      const x = (h1(i) * 2100 + f * (1 + h1(i + 4))) % 2100 - 90;
      const y = (h1(i + 8) * 1200 + f * (2 + h1(i + 2) * 2)) % 1200 - 60;
      return <circle key={i} cx={x + Math.sin(f / 20 + i) * 10} cy={y} r={2 + h1(i + 12) * 4} fill="#FFFFFF" opacity={o * (0.5 + h1(i + 6) * 0.5)} />;
    })}
  </g>
);

/** Icy road with a crosswalk at x0 (world space). */
export const IcyRoad: React.FC<{ x0?: number }> = ({ x0 = 1700 }) => (
  <g>
    <rect x={-2000} y={CURB + 16} width={8000} height={600} fill="#6A7280" />
    {Array.from({ length: 30 }).map((_, i) => <ellipse key={i} cx={-1800 + i * 260} cy={CURB + 120 + (i % 3) * 60} rx={120} ry={14} fill="#DDEEFF" opacity={0.35} />)}
    {Array.from({ length: 6 }).map((_, i) => <rect key={i} x={x0 + i * 70} y={CURB + 20} width={46} height={300} fill="#F2F2F2" opacity={0.85} transform={`skewX(-20)`} />)}
    <rect x={-2000} y={GROUND2} width={8000} height={CURB - GROUND2} fill="#F2F4F6" opacity={0.5} />
  </g>
);

/** Brownstone stoop steps for Walt (steps go up to the left). */
export const Stoop: React.FC<{ x: number; y: number; n?: number }> = ({ x, y, n = 6 }) => (
  <g>
    {Array.from({ length: n }).map((_, i) => (
      <rect key={i} x={x - i * 60} y={y - (i + 1) * 40} width={360 + i * 60} height={42} fill="#C8BCA8" stroke={INK} strokeWidth={3} />
    ))}
    <path d={`M${x + 360} ${y} L${x + 360} ${y - n * 40 - 80} M${x - (n - 1) * 60} ${y - n * 40} L${x - (n - 1) * 60} ${y - n * 40 - 80}`} stroke={INK} strokeWidth={8} />
    <path d={`M${x + 360} ${y - 80} L${x - (n - 1) * 60} ${y - n * 40 - 80}`} stroke={INK} strokeWidth={8} />
  </g>
);

/** Red balloon on a string (top at x, y). */
export const Balloon: React.FC<{ x: number; y: number; f: number; c?: string; len?: number }> = ({ x, y, f, c = '#E8403A', len = 160 }) => (
  <g>
    <path d={`M${x} ${y + 60} q${Math.sin(f / 10) * 14} ${len / 2} 0 ${len}`} fill="none" stroke={INK} strokeWidth={2} />
    <ellipse cx={x} cy={y} rx={44} ry={56} fill={c} stroke={INK} strokeWidth={4} />
    <ellipse cx={x - 14} cy={y - 18} rx={10} ry={16} fill="#FFFFFF" opacity={0.35} />
    <path d={`M${x - 8} ${y + 58} L${x + 8} ${y + 58} L${x} ${y + 66} Z`} fill={c} stroke={INK} strokeWidth={2} />
  </g>
);

/** Bakery counter interior (ending). */
export const Counter: React.FC<{ f: number }> = ({ f }) => (
  <g>
    <rect x={-1200} y={-400} width={3600} height={1300} fill="#F0DCC0" />
    {Array.from({ length: 30 }).map((_, i) => <rect key={i} x={-1200 + i * 120} y={-400} width={60} height={1300} fill="#E8D0B0" opacity={0.5} />)}
    <rect x={-1200} y={GROUND2} width={3600} height={500} fill="#7A5A44" />
    {Array.from({ length: 40 }).map((_, i) => <line key={'fl' + i} x1={-1200 + i * 90} y1={GROUND2} x2={-1260 + i * 90} y2={GROUND2 + 500} stroke="#000" strokeWidth={3} opacity={0.12} />)}
    {/* menu board */}
    <rect x={300} y={60} width={760} height={300} rx={10} fill="#2A3430" stroke="#6E4A30" strokeWidth={18} />
    {['CROISSANT  3', 'CINNAMON SWIRL  3.5', 'COFFEE  2.5'].map((l, i) => (
      <text key={i} x={680} y={150 + i * 74} textAnchor="middle" fontFamily="Patrick Hand, cursive" fontSize={50} fill="#F2EEE4">
        {l}
      </text>
    ))}
    {/* pendant lamps */}
    {[-200, 680, 1560].map((x, i) => (
      <g key={i}>
        <line x1={x} y1={-400} x2={x} y2={-60} stroke={INK} strokeWidth={4} />
        <path d={`M${x - 60} -60 L${x + 60} -60 L${x + 40} -110 L${x - 40} -110 Z`} fill="#2F5A4A" stroke={INK} strokeWidth={4} />
        <Glow2 x={x} y={-30} r={200} c="warm" o={0.7 + 0.05 * Math.sin(f / 10 + i)} />
      </g>
    ))}
    {/* glass case with pastries */}
    <rect x={-600} y={560} width={2400} height={322} fill="#8A5A3A" stroke={INK} strokeWidth={5} />
    <rect x={-560} y={440} width={1200} height={130} fill="#E8F4FF" opacity={0.4} stroke={INK} strokeWidth={4} />
    {Array.from({ length: 10 }).map((_, i) => <ellipse key={i} cx={-500 + i * 110} cy={540} rx={40} ry={20} fill={i % 2 ? '#D8A060' : '#C88A48'} stroke={INK} strokeWidth={2} />)}
    <rect x={-640} y={550} width={2480} height={24} fill="#E8E0D0" stroke={INK} strokeWidth={4} />
    {/* register */}
    <g transform="translate(1300 550)">
      <rect x={-90} y={-120} width={180} height={120} rx={10} fill="#3A3A44" stroke={INK} strokeWidth={4} />
      <rect x={-70} y={-104} width={140} height={50} fill="#8FD0FF" />
    </g>
  </g>
);

/* ---------------- title card + end screen ---------------- */

export const TitleCard2D: React.FC<{ f: number; d: number }> = ({ f, d }) => {
  const o = ramp(f, 4, 14);
  const s = 0.9 + 0.1 * o + f * 0.0006;
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', opacity: o * (1 - ramp(f, d - 12, 12)) }}>
      <div
        style={{
          fontFamily: LABEL_FONT,
          fontWeight: 800,
          fontSize: 112,
          lineHeight: 1.02,
          color: '#FFFFFF',
          textAlign: 'center',
          letterSpacing: -2,
          transform: `scale(${s})`,
          WebkitTextStroke: '10px #17121C',
          paintOrder: 'stroke',
          textShadow: '0 10px 0 rgba(0,0,0,0.5), 0 0 40px rgba(92,230,255,0.45)',
        }}
      >
        WHAT IF YOU COULD
        <br />
        <span style={{ color: '#5CE6FF' }}>CONTROL GRAVITY?</span>
      </div>
    </div>
  );
};

/** 2D end screen with the same slot geometry as the 3D one (END_SLOTS). */
export const EndScreen2D: React.FC<{ f: number; children?: React.ReactNode }> = ({ f, children }) => {
  const o = ramp(f, 10, 14);
  const slot = (x: number, y: number, k: number) => (
    <div style={{ position: 'absolute', left: x, top: y, width: 620, height: 349, borderRadius: 18, border: '4px solid #F3E9D2', background: 'rgba(20,20,24,0.45)', boxShadow: '0 18px 50px rgba(0,0,0,0.35)', opacity: k, transform: `scale(${0.92 + k * 0.08})` }} />
  );
  return (
    <AbsoluteFill>
      {children}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 150, textAlign: 'center', fontFamily: LABEL_FONT, fontWeight: 800, fontSize: 72, color: '#F3E9D2', letterSpacing: -1, textShadow: '0 6px 24px rgba(0,0,0,0.45)', opacity: o }}>
        WHAT IF YOU...
      </div>
      {slot(150, 300, o)}
      {slot(1150, 300, ramp(f, 16, 14))}
    </AbsoluteFill>
  );
};

/* ================= Ep 5 revision: extra set detail + fantasy pieces ================= */

/** A 2D cat (sitting, tail swish, blinks). lookUp tilts the head up. */
export const Cat2D: React.FC<{ x: number; y: number; f: number; s?: number; lookUp?: number; c?: string; float?: number }> = ({ x, y, f, s = 1, lookUp = 0, c = '#E2A060', float = 0 }) => {
  const blink = f % 120 < 5;
  return (
    <g transform={`translate(${x} ${y - float}) scale(${s}) rotate(${float ? Math.sin(f / 20) * 10 : 0})`}>
      {!float ? <ellipse cx={0} cy={4} rx={60} ry={9} fill="#000" opacity={0.18} /> : null}
      <path d={`M40 -10 Q${90 + Math.sin(f / 12) * 20} -20 ${70 + Math.sin(f / 12) * 26} -80`} fill="none" stroke={INK} strokeWidth={20} strokeLinecap="round" />
      <path d={`M40 -10 Q${90 + Math.sin(f / 12) * 20} -20 ${70 + Math.sin(f / 12) * 26} -80`} fill="none" stroke={c} strokeWidth={12} strokeLinecap="round" />
      <ellipse cx={0} cy={-45} rx={52} ry={48} fill={c} stroke={INK} strokeWidth={4} />
      {[-20, 0, 20].map((k) => <path key={k} d={`M${k - 8} -80 Q${k} -60 ${k + 8} -80`} fill="none" stroke="#C07A3A" strokeWidth={4} />)}
      <g transform={`translate(-6 -100) rotate(${-lookUp * 18})`}>
        <path d="M-34 -10 L-30 -52 L-8 -30 Z M34 -10 L30 -52 L8 -30 Z" fill={c} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        <circle cx={0} cy={0} r={36} fill={c} stroke={INK} strokeWidth={4} />
        {blink ? (
          <>
            <path d="M-20 -4 L-8 -4 M8 -4 L20 -4" stroke={INK} strokeWidth={4} strokeLinecap="round" />
          </>
        ) : (
          <>
            <ellipse cx={-14} cy={-4 - lookUp * 4} rx={6} ry={9} fill={INK} />
            <ellipse cx={14} cy={-4 - lookUp * 4} rx={6} ry={9} fill={INK} />
          </>
        )}
        <path d="M-4 8 L4 8 L0 13 Z" fill="#E86A7A" />
        <path d="M-30 10 L-48 6 M-30 16 L-48 18 M30 10 L48 6 M30 16 L48 18" stroke={INK} strokeWidth={2} />
      </g>
    </g>
  );
};

/** Extra apartment clutter: string lights, hanging plants, posters, rug, radiator, coat rack, cat bed. */
export const HomeClutter: React.FC<{ f: number; night?: boolean }> = ({ f, night }) => (
  <g>
    {/* string lights along the ceiling */}
    <path d="M-700 40 Q-300 110 100 40 Q500 110 900 40 Q1300 110 1700 40 Q2000 100 2300 40" fill="none" stroke="#2A2420" strokeWidth={2} />
    {Array.from({ length: 40 }).map((_, i) => {
      const x = -700 + i * 75;
      const ph = ((x + 700) % 800) / 800;
      const y = 44 + Math.sin(ph * Math.PI) * 56;
      const tw = 0.7 + 0.3 * Math.sin(f / 11 + i * 1.3);
      return (
        <g key={i}>
          <Glow2 x={x} y={y + 8} r={night ? 34 : 20} c="warm" o={(night ? 0.8 : 0.35) * tw} />
          <circle cx={x} cy={y + 8} r={6} fill="#FFE2A0" opacity={tw} />
        </g>
      );
    })}
    {/* posters */}
    <g transform="translate(-60 240) rotate(-2)">
      <rect x={0} y={0} width={190} height={260} fill="#2F4A6A" stroke={INK} strokeWidth={4} />
      <circle cx={95} cy={110} r={56} fill="#F2C84A" />
      <path d="M20 220 L70 160 L110 200 L140 170 L170 220 Z" fill="#1E3048" />
      <rect x={20} y={232} width={150} height={10} fill="#F2EEE4" />
    </g>
    <g transform="translate(190 300) rotate(3)">
      <rect x={0} y={0} width={150} height={190} fill="#E8643C" stroke={INK} strokeWidth={4} />
      <circle cx={75} cy={80} r={34} fill="#17121C" />
      <rect x={20} y={150} width={110} height={10} fill="#F7EBDA" />
    </g>
    {/* hanging plants */}
    {[560, 1420].map((x, i) => (
      <g key={i} transform={`rotate(${Math.sin(f / 50 + i) * 2} ${x} -100)`}>
        <line x1={x} y1={-100} x2={x} y2={150} stroke={INK} strokeWidth={2} />
        <path d={`M${x - 40} 150 L${x + 40} 150 L${x + 30} 200 L${x - 30} 200 Z`} fill="#F2EEE4" stroke={INK} strokeWidth={3} />
        {Array.from({ length: 9 }).map((_, k) => (
          <path key={k} d={`M${x - 30 + k * 7} 160 Q${x - 50 + k * 12} ${230 + k * 6} ${x - 40 + k * 10} ${280 + (k % 3) * 30}`} fill="none" stroke={k % 2 ? '#4E8A4A' : '#6AA65A'} strokeWidth={6} strokeLinecap="round" />
        ))}
      </g>
    ))}
    {/* radiator under the window */}
    <g transform="translate(760 700)">
      <rect x={0} y={0} width={480} height={150} rx={10} fill="#E8E4DC" stroke={INK} strokeWidth={4} />
      {Array.from({ length: 12 }).map((_, i) => <rect key={i} x={14 + i * 38} y={14} width={26} height={122} rx={10} fill="#F2EEE8" stroke="#B8B4AC" strokeWidth={2} />)}
    </g>
    {/* coat rack with the hoodie and a scarf */}
    <g transform="translate(-160 880)">
      <rect x={-6} y={-500} width={12} height={500} fill="#6E4A30" />
      <path d="M-60 0 L0 -40 L60 0" fill="none" stroke="#6E4A30" strokeWidth={10} />
      <path d="M0 -480 L-40 -500 M0 -480 L40 -500" stroke="#6E4A30" strokeWidth={8} strokeLinecap="round" />
      <path d="M-40 -490 Q-70 -380 -40 -300 L20 -300 Q40 -380 -40 -490 Z" fill="#E2A93A" stroke={INK} strokeWidth={3} />
    </g>
    {/* cat bed */}
    <ellipse cx={1820} cy={890} rx={120} ry={30} fill="#8A5A9A" stroke={INK} strokeWidth={4} />
    <ellipse cx={1820} cy={880} rx={90} ry={18} fill="#A87AB8" />
    {/* stack of books on the floor, mug, socks */}
    <g transform="translate(1380 880)">
      {[0, 1, 2, 3].map((i) => <rect key={i} x={-60 + i * 4} y={-24 - i * 22} width={120 - i * 8} height={22} fill={['#C8553D', '#4A7A9A', '#E2B54A', '#7A9A5A'][i]} stroke={INK} strokeWidth={2} />)}
      <rect x={-20} y={-140} width={36} height={44} rx={4} fill="#F2EEE4" stroke={INK} strokeWidth={3} />
    </g>
    {/* dust motes in the light */}
    {Array.from({ length: 40 }).map((_, i) => (
      <circle key={i} cx={760 + h1(i + 7) * 700 + Math.sin(f / 30 + i) * 20} cy={200 + ((h1(i + 3) * 700 + f * 0.3) % 700)} r={1.5 + h1(i) * 2} fill="#FFF6E0" opacity={night ? 0.15 : 0.5} />
    ))}
  </g>
);

/** The full moon with halo and soft clouds (screen space). */
export const Moon: React.FC<{ x: number; y: number; r?: number; f: number; pull?: number }> = ({ x, y, r = 110, f, pull = 0 }) => (
  <g>
    <circle cx={x} cy={y} r={r * 3.4 * (1 + pull * 0.3)} fill="url(#gl-white)" opacity={0.35} />
    <circle cx={x} cy={y} r={r * (1 + pull * 0.25)} fill="#F4F0E2" stroke="#D8D2BE" strokeWidth={4} />
    {[[-30, -20, 22], [26, 10, 16], [-10, 40, 12], [40, -36, 10]].map(([cx, cy, cr], i) => <circle key={i} cx={x + cx * (r / 110)} cy={y + cy * (r / 110)} r={cr * (r / 110)} fill="#DCD6C4" />)}
    {[0, 1, 2].map((i) => {
      const cx = x - 260 + ((f * (0.4 + i * 0.15) + i * 260) % 700);
      return <ellipse key={i} cx={cx} cy={y + 60 + i * 50} rx={160 + i * 40} ry={24} fill="#3A4070" opacity={0.6} />;
    })}
  </g>
);

/** Rooftop extras: string lights, deck chairs, a pigeon coop (Walt's), plants, a neon billboard. */
export const RoofExtras: React.FC<{ f: number; lift?: number }> = ({ f, lift = 0 }) => (
  <g>
    {/* neon billboard on the next roof */}
    <g transform={`translate(-1250 ${560 - lift * 60})`}>
      <rect x={-20} y={-40} width={16} height={60} fill="#2A2A34" />
      <rect x={300} y={-40} width={16} height={60} fill="#2A2A34" />
      <rect x={-60} y={-260} width={420} height={220} rx={10} fill="#1A1A2A" stroke="#2A2A3A" strokeWidth={6} />
      <text x={150} y={-150} textAnchor="middle" fontFamily="Montserrat, sans-serif" fontWeight={800} fontSize={74} fill="#FF7AB0" opacity={0.85 + 0.15 * Math.sin(f / 3)} style={{ filter: 'drop-shadow(0 0 12px #FF7AB0)' }}>
        DINER
      </text>
      <text x={150} y={-78} textAnchor="middle" fontFamily="Montserrat, sans-serif" fontWeight={800} fontSize={40} fill="#7AF0E0" style={{ filter: 'drop-shadow(0 0 10px #7AF0E0)' }}>
        OPEN ALL NIGHT
      </text>
      <Glow2 x={150} y={-150} r={300} c="pink" o={0.35} />
    </g>
    {/* string lights across the roof */}
    <path d={`M-1100 ${GROUND2 - 340} Q-300 ${GROUND2 - 250} 400 ${GROUND2 - 340} Q1000 ${GROUND2 - 250} 1500 ${GROUND2 - 400}`} fill="none" stroke="#2A2420" strokeWidth={2} />
    {Array.from({ length: 34 }).map((_, i) => {
      const x = -1100 + i * 76;
      const seg = x < 400 ? (x + 1100) / 1500 : (x - 400) / 1100;
      const y = GROUND2 - 340 + Math.sin(seg * Math.PI) * 80 - (x > 400 ? seg * 30 : 0);
      const tw = 0.7 + 0.3 * Math.sin(f / 9 + i);
      return (
        <g key={i}>
          <Glow2 x={x} y={y + 8} r={30} c="warm" o={0.8 * tw} />
          <circle cx={x} cy={y + 8} r={6} fill="#FFE2A0" opacity={tw} />
        </g>
      );
    })}
    {/* Walt's pigeon coop */}
    <g transform="translate(1100 840)">
      <rect x={-130} y={-200} width={260} height={200} fill="#9A7A5A" stroke={INK} strokeWidth={5} />
      {Array.from({ length: 6 }).map((_, i) => <line key={i} x1={-130 + i * 52} y1={-200} x2={-130 + i * 52} y2={0} stroke="#7A5A3A" strokeWidth={3} />)}
      <path d="M-150 -200 L0 -270 L150 -200 Z" fill="#6A4A3A" stroke={INK} strokeWidth={5} />
      <rect x={-90} y={-150} width={180} height={90} fill="#2A2420" stroke={INK} strokeWidth={3} />
      {Array.from({ length: 7 }).map((_, i) => <line key={i} x1={-90 + i * 30} y1={-150} x2={-90 + i * 30} y2={-60} stroke="#C8C0B0" strokeWidth={2} />)}
      <Pigeon x={-40} y={-206} f={f} seed={31} s={0.8} />
      <Pigeon x={50} y={-206} f={f} seed={32} s={0.8} dir={-1} />
    </g>
    {/* deck chairs + plants */}
    {[60, 260].map((x, i) => (
      <g key={i} transform={`translate(${x} 860)`}>
        <path d="M-60 0 L-30 -70 L50 -70 L70 0" fill="none" stroke={INK} strokeWidth={6} />
        <path d="M-30 -70 L-10 -140" stroke={INK} strokeWidth={6} />
        <path d="M-40 -66 L46 -66 L36 -110 L-24 -136 Z" fill={i ? '#3E8A7A' : '#E8643C'} stroke={INK} strokeWidth={3} />
      </g>
    ))}
    {[-600, -470, 1700].map((x, i) => (
      <g key={i} transform={`translate(${x} 850)`}>
        <rect x={-40} y={-60} width={80} height={60} fill="#C86A4A" stroke={INK} strokeWidth={3} />
        {Array.from({ length: 7 }).map((_, k) => <ellipse key={k} cx={Math.cos(k) * 30} cy={-80 - k * 12} rx={30} ry={14} fill={k % 2 ? '#3E6A3A' : '#4E7A44'} stroke={INK} strokeWidth={2} transform={`rotate(${k * 26 - 70 + Math.sin(f / 30 + k) * 3} ${Math.cos(k) * 30} ${-80 - k * 12})`} />)}
      </g>
    ))}
  </g>
);

/** Raindrops that fall up (screen space). k 0..1 blends from falling down to rising. */
export const UpRain: React.FC<{ f: number; k: number; n?: number }> = ({ f, k, n = 160 }) => (
  <g>
    {Array.from({ length: n }).map((_, i) => {
      const dirY = 1 - 2 * k; // 1 = down, -1 = up
      const speed = 26 * Math.abs(dirY) + 2;
      const y = ((h1(i + 40) * 1200 + f * speed * Math.sign(dirY || 0.0001)) % 1200 + 1200) % 1200 - 60;
      const x = (h1(i) * 2000 + f * 2) % 2000 - 40;
      const len = 8 + 34 * Math.abs(dirY);
      return <line key={i} x1={x} y1={y} x2={x - 4} y2={y + len * Math.sign(dirY || 1)} stroke="#C8DAF5" strokeWidth={2.5} strokeLinecap="round" opacity={0.6} />;
    })}
    {k > 0.3 && k < 0.7 ? Array.from({ length: 60 }).map((_, i) => <circle key={'h' + i} cx={h1(i + 5) * 1920} cy={h1(i + 9) * 1000} r={3} fill="#DDEBFF" opacity={0.7} />) : null}
  </g>
);

/** Walt's old gauge: dim, cracked, amber. */
export const OldGauge: React.FC<{ x: number; y: number; v: number; f: number; s?: number; o?: number }> = ({ x, y, v, f, s = 1, o = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
    <rect x={-92} y={-34} width={184} height={68} rx={18} fill="#1A140E" opacity={0.85} stroke="#E8A84A" strokeWidth={5} style={{ filter: 'drop-shadow(0 0 10px #E8A84A)' }} />
    <text x={0} y={18} textAnchor="middle" fontFamily={LABEL_FONT} fontWeight={800} fontSize={48} fill="#E8A84A" opacity={0.8 + 0.2 * Math.sin(f / 5)}>
      {v.toFixed(2)} g
    </text>
    <path d="M-60 -34 L-40 -6 L-52 10 L-30 34" fill="none" stroke="#E8A84A" strokeWidth={3} opacity={0.8} />
    <path d="M50 -34 L40 -14 L58 2" fill="none" stroke="#E8A84A" strokeWidth={2} opacity={0.6} />
    <path d="M-10 34 L0 46 L10 34 Z" fill="#1A140E" stroke="#E8A84A" strokeWidth={4} />
  </g>
);

/** A floating tree, roots trailing (world space). */
export const FloatTree: React.FC<{ x: number; y: number; f: number; rot?: number; s?: number }> = ({ x, y, f, rot = 0, s = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    {Array.from({ length: 7 }).map((_, i) => <path key={i} d={`M${-10 + i * 3} 0 Q${-40 + i * 14} ${40 + Math.sin(f / 10 + i) * 6} ${-30 + i * 12} ${80 + (i % 3) * 14}`} fill="none" stroke="#6E4E36" strokeWidth={5} strokeLinecap="round" />)}
    <path d="M-12 0 L-9 -230 L9 -230 L12 0 Z" fill="#6E4E36" stroke={INK} strokeWidth={4} />
    {Array.from({ length: 11 }).map((_, i) => {
      const a = (i / 11) * Math.PI * 2;
      return <circle key={i} cx={Math.cos(a) * 80} cy={-300 + Math.sin(a) * 50} r={60 + h1(i) * 20} fill={i % 3 ? '#5E8A4A' : '#7AA65A'} stroke={INK} strokeWidth={4} />;
    })}
    <circle cx={0} cy={-300} r={90} fill="#5E8A4A" />
  </g>
);
