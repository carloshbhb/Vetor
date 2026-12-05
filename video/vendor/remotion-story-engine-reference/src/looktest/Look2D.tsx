import React from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame } from 'remotion';
import { pop } from '../kit/anim';
import { PowerBadge } from '../three/StoryShot';
import { K } from '../three/look';
import { loadFonts3D } from '../three/fonts';

/**
 * Look test, 2D version: the same three shots drawn as flat 2D cartoon (SVG) over painted,
 * blurred backgrounds. Vee keeps his locked head: round face, rust spiky fringe, cowlick,
 * dot eyes, yellow collar. Not an episode.
 */

const LEN = 120;
const W = 1920;
const H = 1080;
const INK = '#1E1626';
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const h1 = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

/* ---------- character ---------- */


/** Hair cap: the top arc of the head, closed by a zigzag fringe across the forehead. */
const hairPath = (shift = 0) => {
  const R = 214;
  const pts: string[] = [];
  const n = 11;
  for (let i = 0; i <= n; i++) {
    const x = R - (i / n) * 2 * R;
    const edge = Math.sqrt(Math.max(0, R * R - x * x));
    const yUp = -Math.min(edge, 150) + 40;
    const y = i % 2 ? yUp + 66 : yUp;
    pts.push(`${(x + shift * (1 - Math.abs(x) / R)).toFixed(1)} ${(i === 0 || i === n ? -10 : y).toFixed(1)}`);
  }
  return `M${-R} -10 A${R} ${R} 0 0 1 ${R} -10 L${pts.join(' L')} Z`;
};

type Expr = 'neutral' | 'shocked' | 'scared' | 'thinking' | 'happy';

/** Flat 2D Vee, head-and-body, drawn at a 400 px head width (scale with s). Origin = feet center. */
export const Vee2D: React.FC<{ x: number; y: number; s?: number; expr?: Expr; look?: [number, number]; f: number; turn?: number; arm?: number; body?: 'hoodie' | 'none'; dark?: boolean }> = ({ x, y, s = 1, expr = 'neutral', look = [0, 0], f, turn = 0, arm = 0, body = 'hoodie', dark = false }) => {
  const FACE = dark ? '#18141E' : K.skin;
  const FEAT = dark ? '#FFFFFF' : INK;
  const EAR = dark ? '#221C2A' : '#EFC3A8';
  const blink = f % 97 < 4 && expr !== 'shocked';
  const breathe = Math.sin(f / 16) * 4;
  const bob = Math.sin(f / 24) * 3;
  const ex = look[0] * 14 + turn * 30;
  const ey = look[1] * 10;
  const eyeH = expr === 'shocked' ? 34 : expr === 'scared' ? 30 : 26;
  const eyeW = expr === 'shocked' ? 26 : 22;
  const browY = expr === 'shocked' || expr === 'scared' ? -86 : expr === 'thinking' ? -70 : -74;
  const browTilt = expr === 'scared' ? 10 : expr === 'thinking' ? -8 : 0;
  const mouth =
    expr === 'shocked' ? <ellipse cx={ex * 0.6} cy={48} rx={22} ry={28} fill={dark ? '#FFFFFF' : '#5A1E28'} stroke={FEAT} strokeWidth={7} /> :
    expr === 'scared' ? <path d={`M${-30 + ex * 0.6} 52 Q${ex * 0.6} 30 ${30 + ex * 0.6} 52`} fill="none" stroke={FEAT} strokeWidth={8} strokeLinecap="round" /> :
    expr === 'happy' ? <path d={`M${-32 + ex * 0.6} 36 Q${ex * 0.6} 70 ${32 + ex * 0.6} 36`} fill={dark ? '#FFFFFF' : '#5A1E28'} stroke={FEAT} strokeWidth={7} strokeLinejoin="round" /> :
    expr === 'thinking' ? <path d={`M${-18 + ex * 0.6} 48 L${22 + ex * 0.6} 42`} stroke={FEAT} strokeWidth={8} strokeLinecap="round" /> :
    <path d={`M${-20 + ex * 0.6} 46 L${20 + ex * 0.6} 46`} stroke={FEAT} strokeWidth={8} strokeLinecap="round" />;
  return (
    <g transform={`translate(${x} ${y + bob}) scale(${s})`}>
      {body === 'hoodie' ? (
        <g>
          {/* stick legs */}
          <path d="M-40 0 L-34 -150 M40 0 L34 -150" stroke={INK} strokeWidth={22} strokeLinecap="round" />
          {/* hoodie torso */}
          <path d={`M-120 -150 Q-135 -330 -70 -380 L70 -380 Q135 -330 120 -150 Z`} fill={K.hoodie} stroke={INK} strokeWidth={9} strokeLinejoin="round" transform={`translate(0 ${-breathe * 0.4})`} />
          <path d="M-50 -250 Q0 -230 50 -250 L44 -190 Q0 -176 -44 -190 Z" fill="#33343E" stroke={INK} strokeWidth={6} />
          <path d="M-14 -372 L-18 -300 M14 -372 L18 -300" stroke="#C9A24A" strokeWidth={6} strokeLinecap="round" />
          {/* arms */}
          <path d="M112 -340 Q170 -260 150 -180" fill="none" stroke={INK} strokeWidth={56} strokeLinecap="round" />
          <path d="M112 -340 Q170 -260 150 -180" fill="none" stroke={K.hoodie} strokeWidth={42} strokeLinecap="round" />
          <path d={`M-112 -340 Q-170 ${-260 - arm * 80} -150 ${-180 - arm * 140}`} fill="none" stroke={INK} strokeWidth={56} strokeLinecap="round" />
          <path d={`M-112 -340 Q-170 ${-260 - arm * 80} -150 ${-180 - arm * 140}`} fill="none" stroke={K.hoodie} strokeWidth={42} strokeLinecap="round" />
          <circle cx={-150} cy={-180 - arm * 140} r={30} fill={K.white} stroke={INK} strokeWidth={7} />
          <circle cx={150} cy={-180} r={30} fill={K.white} stroke={INK} strokeWidth={7} />
        </g>
      ) : null}
      {/* head group sits on the collar */}
      <g transform={`translate(${turn * 10} ${-600 - breathe * 0.5}) rotate(${Math.sin(f / 50) * 2 + turn * 4})`}>
        {/* yellow hood collar */}
        <ellipse cx={0} cy={200} rx={150} ry={48} fill={K.accent} stroke={INK} strokeWidth={9} />
        <ellipse cx={0} cy={190} rx={110} ry={22} fill="#D99A22" />
        {/* ears */}
        <circle cx={-198} cy={20} r={30} fill={EAR} stroke={INK} strokeWidth={8} />
        <circle cx={198} cy={20} r={30} fill={EAR} stroke={INK} strokeWidth={8} />
        {/* face */}
        <circle cx={0} cy={0} r={205} fill={FACE} stroke={INK} strokeWidth={10} />
        {/* soft shading: lower right shade, upper left highlight */}
        <path d="M120 -150 A205 205 0 0 1 60 196 A240 240 0 0 0 120 -150" fill={dark ? '#000000' : '#E3B597'} opacity={dark ? 0.35 : 0.6} />
        <ellipse cx={-80} cy={-90} rx={60} ry={34} fill="#FFFFFF" opacity={0.18} />
        {/* cheeks */}
        {dark ? null : <ellipse cx={-110 + ex * 0.4} cy={50} rx={30} ry={16} fill="#F0A090" opacity={0.45} />}
        {dark ? null : <ellipse cx={110 + ex * 0.4} cy={50} rx={30} ry={16} fill="#F0A090" opacity={0.45} />}
        {/* hair: one cap over the top of the head with a spiky fringe edge, plus side tufts */}
        <path d={hairPath(ex * 0.15)} fill={K.hair} stroke={INK} strokeWidth={10} strokeLinejoin="round" />
        <path d="M-150 -150 Q-60 -200 40 -190" fill="none" stroke="#C8603A" strokeWidth={14} strokeLinecap="round" opacity={0.7} />
        <polygon points="-200,-40 -248,10 -206,40" fill={K.hair} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
        <polygon points="200,-40 248,10 206,40" fill={K.hair} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
        {/* cowlick curl */}
        <path d={`M-6 -214 C-10 -300 70 -320 78 -262 C82 -228 40 -226 42 -250`} fill="none" stroke={INK} strokeWidth={30} strokeLinecap="round" />
        <path d={`M-6 -214 C-10 -300 70 -320 78 -262 C82 -228 40 -226 42 -250`} fill="none" stroke={K.hair} strokeWidth={18} strokeLinecap="round" />
        {/* brows */}
        <path d={`M${-90 + ex} ${browY + browTilt} L${-40 + ex} ${browY - browTilt}`} stroke={FEAT} strokeWidth={12} strokeLinecap="round" />
        <path d={`M${40 + ex} ${browY - browTilt} L${90 + ex} ${browY + browTilt}`} stroke={FEAT} strokeWidth={12} strokeLinecap="round" />
        {/* eyes */}
        {blink ? (
          <>
            <path d={`M${-80 + ex} ${-20 + ey} L${-40 + ex} ${-20 + ey}`} stroke={FEAT} strokeWidth={9} strokeLinecap="round" />
            <path d={`M${40 + ex} ${-20 + ey} L${80 + ex} ${-20 + ey}`} stroke={FEAT} strokeWidth={9} strokeLinecap="round" />
          </>
        ) : (
          [-60, 60].map((cx) => (
            <g key={cx}>
              {dark ? (
                <>
                  <ellipse cx={cx + ex} cy={-20 + ey} rx={eyeW + 10} ry={eyeH + 8} fill="#FFFFFF" />
                  <circle cx={cx + ex * 1.4} cy={-16 + ey} r={eyeW * 0.6} fill={INK} />
                  <circle cx={cx + ex * 1.4 + 6} cy={-24 + ey} r={5} fill="#FFFFFF" />
                </>
              ) : (
                <>
                  <ellipse cx={cx + ex} cy={-20 + ey} rx={eyeW} ry={eyeH} fill={INK} />
                  <circle cx={cx + ex + 8} cy={-30 + ey} r={7} fill="#FFFFFF" />
                </>
              )}
            </g>
          ))
        )}
        {mouth}
      </g>
    </g>
  );
};

/** Flat background person (2D), simple round head, for blurred plates. */
const Person2D: React.FC<{ x: number; y: number; s?: number; c?: string; hair?: string; mood?: 'smile' | 'flat' }> = ({ x, y, s = 1, c = '#6A5A8A', hair = '#3A2A20', mood = 'smile' }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-30 0 L-26 -120 M30 0 L26 -120" stroke={INK} strokeWidth={16} strokeLinecap="round" />
    <path d="M-80 -120 Q-90 -260 -40 -290 L40 -290 Q90 -260 80 -120 Z" fill={c} stroke={INK} strokeWidth={7} />
    <circle cx={0} cy={-390} r={110} fill="#F0D8C8" stroke={INK} strokeWidth={8} />
    <path d="M-112 -400 Q-100 -520 0 -505 Q100 -520 112 -400 Q60 -460 -112 -400 Z" fill={hair} stroke={INK} strokeWidth={6} />
    <circle cx={-36} cy={-390} r={11} fill={INK} />
    <circle cx={36} cy={-390} r={11} fill={INK} />
    {mood === 'smile' ? <path d="M-30 -345 Q0 -320 30 -345" fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" /> : <path d="M-22 -340 L22 -340" stroke={INK} strokeWidth={7} strokeLinecap="round" />}
  </g>
);

/* ---------- painted plates (drawn, then blurred) ---------- */

const Plate: React.FC<{ blur?: number; children: React.ReactNode; zoom?: number }> = ({ blur = 7, children, zoom = 1 }) => (
  <AbsoluteFill style={{ filter: `blur(${blur}px) saturate(1.1)`, transform: `scale(${1.04 * zoom})` }}>
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>{children}</svg>
  </AbsoluteFill>
);

const Bokeh: React.FC<{ x: number; y: number; r: number; c: string; o?: number }> = ({ x, y, r, c, o = 0.8 }) => (
  <circle cx={x} cy={y} r={r} fill={`url(#bk-${c.slice(1)})`} opacity={o} />
);
const BokehDefs: React.FC<{ cs: string[] }> = ({ cs }) => (
  <defs>
    {cs.map((c) => (
      <radialGradient key={c} id={`bk-${c.slice(1)}`}>
        <stop offset="0" stopColor={c} stopOpacity={1} />
        <stop offset="0.55" stopColor={c} stopOpacity={0.5} />
        <stop offset="1" stopColor={c} stopOpacity={0} />
      </radialGradient>
    ))}
  </defs>
);

/** Rainy night street plate: buildings with windows, lamps, wet road reflections, a stranger. */
const RainStreet: React.FC<{ f: number }> = ({ f }) => (
  <Plate blur={8} zoom={1 + f / 3000}>
    <defs>
      <linearGradient id="rsky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1B2440" />
        <stop offset="1" stopColor="#3A4A70" />
      </linearGradient>
      <linearGradient id="rroad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#2A3448" />
        <stop offset="1" stopColor="#141A26" />
      </linearGradient>
    </defs>
    <BokehDefs cs={['#FFB060', '#FF5A4A', '#9AC4FF', '#FFD890']} />
    <rect width={W} height={H} fill="url(#rsky)" />
    {/* far skyline */}
    {Array.from({ length: 18 }).map((_, i) => (
      <rect key={i} x={i * 112 - 20} y={360 - h1(i) * 180} width={100} height={400} fill="#2A3352" />
    ))}
    {/* near buildings left and right with lit windows */}
    {[0, 1].map((side) => (
      <g key={side}>
        <path d={side ? 'M1920 0 L1380 120 L1380 820 L1920 1080 Z' : 'M0 0 L560 120 L560 820 L0 1080 Z'} fill={side ? '#3A2E44' : '#44304A'} />
        {Array.from({ length: 24 }).map((_, i) => {
          const col = i % 4;
          const row = Math.floor(i / 4);
          const t = col / 4;
          const x0 = side ? 1400 + t * 470 : 30 + t * 470;
          const y0 = 160 + row * 105 - (side ? -t : t) * 20;
          const lit = h1(i + side * 31) > 0.45;
          return <rect key={i} x={x0} y={y0} width={70} height={70} rx={4} fill={lit ? '#FFC878' : '#232A40'} opacity={lit ? 0.85 : 1} />;
        })}
      </g>
    ))}
    {/* road + sidewalk + reflections */}
    <path d="M0 820 L1920 820 L1920 1080 L0 1080 Z" fill="url(#rroad)" />
    <path d="M0 820 L1920 820 L1920 850 L0 850 Z" fill="#4A5068" />
    {[300, 820, 1420].map((x, i) => (
      <rect key={i} x={x - 18} y={850} width={36} height={230} fill="#FFB060" opacity={0.25} />
    ))}
    {/* lamps */}
    {[300, 820, 1420].map((x, i) => (
      <g key={x}>
        <rect x={x - 6} y={330} width={12} height={490} fill="#1A1A24" />
        <Bokeh x={x} y={330} r={130 - i * 20} c="#FFB060" o={0.9} />
      </g>
    ))}
    <Bokeh x={1650} y={600} r={60} c="#FF5A4A" o={0.8} />
    <Bokeh x={1100} y={520} r={40} c="#9AC4FF" o={0.7} />
    <Bokeh x={680} y={480} r={36} c="#FFD890" o={0.7} />
    {/* stranger at the bus stop */}
    <rect x={430} y={560} width={260} height={10} fill="#5A6A88" />
    <rect x={436} y={570} width={8} height={250} fill="#5A6A88" />
    <rect x={676} y={570} width={8} height={250} fill="#5A6A88" />
    <Person2D x={560} y={835} s={0.62} c="#6A5A8A" mood="flat" />
  </Plate>
);

/** Rain streaks in front (sharp), slanted. */
export const Rain: React.FC<{ f: number; n?: number; o?: number }> = ({ f, n = 140, o = 0.35 }) => (
  <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
    {Array.from({ length: n }).map((_, i) => {
      const x = (h1(i) * W + f * 6) % W;
      const y = (h1(i + 99) * H + f * (30 + h1(i + 7) * 20)) % H;
      return <line key={i} x1={x} y1={y} x2={x - 8} y2={y + 46} stroke="#C8DAF5" strokeWidth={2} opacity={o * (0.5 + h1(i + 3) * 0.5)} />;
    })}
  </svg>
);

/** Living room plate: wall, window, couch, lamp, frames, plant, partner on the couch. */
const LivingPlate: React.FC<{ f: number }> = ({ f }) => (
  <Plate blur={7} zoom={1 + f / 3000}>
    <defs>
      <linearGradient id="lwall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#5A4870" />
        <stop offset="1" stopColor="#7A5A78" />
      </linearGradient>
    </defs>
    <BokehDefs cs={['#FFB868', '#FFD890', '#9AC4FF']} />
    <rect width={W} height={H} fill="url(#lwall)" />
    <rect y={860} width={W} height={220} fill="#4A3228" />
    <rect y={850} width={W} height={14} fill="#3A261E" />
    {/* window */}
    <rect x={1180} y={180} width={520} height={440} fill="#1A2244" stroke="#E8E0D0" strokeWidth={22} />
    <line x1={1440} y1={180} x2={1440} y2={620} stroke="#E8E0D0" strokeWidth={14} />
    {Array.from({ length: 20 }).map((_, i) => (
      <Bokeh key={i} x={1200 + h1(i) * 480} y={260 + h1(i + 5) * 330} r={10 + h1(i + 2) * 12} c={i % 4 ? '#FFD890' : '#9AC4FF'} />
    ))}
    <rect x={1120} y={150} width={90} height={560} fill="#B8604E" />
    <rect x={1670} y={150} width={90} height={560} fill="#B8604E" />
    {/* frames */}
    <rect x={380} y={220} width={160} height={120} fill="#E2B54A" stroke="#2A2020" strokeWidth={12} />
    <rect x={580} y={190} width={120} height={160} fill="#7AB0D0" stroke="#2A2020" strokeWidth={12} />
    <rect x={740} y={240} width={140} height={100} fill="#D9785A" stroke="#2A2020" strokeWidth={12} />
    {/* clock */}
    <circle cx={1000} cy={200} r={50} fill="#F0E8DA" stroke="#2A2020" strokeWidth={8} />
    <line x1={1000} y1={200} x2={1000 + Math.sin(f / 30) * 34} y2={200 - Math.cos(f / 30) * 34} stroke="#C8402F" strokeWidth={4} />
    <line x1={1000} y1={200} x2={1020} y2={180} stroke="#222" strokeWidth={6} />
    {/* lamp */}
    <rect x={186} y={400} width={10} height={460} fill="#2A2420" />
    <path d="M120 300 L260 300 L230 400 L150 400 Z" fill="#F6D4A0" />
    <Bokeh x={190} y={360} r={260} c="#FFB868" o={0.75} />
    {/* couch + partner */}
    <rect x={300} y={560} width={760} height={300} rx={40} fill="#3E5A6E" />
    <rect x={260} y={620} width={100} height={240} rx={30} fill="#36506A" />
    <rect x={1000} y={620} width={100} height={240} rx={30} fill="#36506A" />
    <rect x={380} y={590} width={120} height={110} rx={20} fill="#E2B54A" transform="rotate(-8 440 645)" />
    <Person2D x={700} y={800} s={0.7} c="#3E8A7A" hair="#6A3A22" />
    {/* plant */}
    <rect x={1760} y={760} width={90} height={100} fill="#C86A4A" />
    {Array.from({ length: 7 }).map((_, i) => (
      <ellipse key={i} cx={1805 + Math.cos(i) * 60} cy={700 - i * 18} rx={50} ry={22} fill={i % 2 ? '#4E8A4A' : '#3E7A3E'} transform={`rotate(${i * 25 - 60} ${1805 + Math.cos(i) * 60} ${700 - i * 18})`} />
    ))}
  </Plate>
);

/** Cafe plate from above: wood table edge, other tables, string lights. */
const CafePlate: React.FC<{ f: number }> = ({ f }) => (
  <Plate blur={10} zoom={1 + f / 3000}>
    <BokehDefs cs={['#FFC870', '#FF9A70', '#9AC4FF']} />
    <rect width={W} height={H} fill="#4A3450" />
    <rect y={0} width={W} height={380} fill="#3A2A44" />
    {[260, 960, 1660].map((x) => (
      <rect key={x} x={x - 220} y={60} width={440} height={260} fill="#2A3460" />
    ))}
    {Array.from({ length: 30 }).map((_, i) => (
      <Bokeh key={i} x={i * 68} y={110 + Math.sin((i / 29) * Math.PI) * 80} r={34} c={i % 3 ? '#FFC870' : '#FF9A70'} o={0.95} />
    ))}
    <Person2D x={300} y={640} s={0.5} c="#C8553D" />
    <Person2D x={1620} y={640} s={0.5} c="#4A7A9A" mood="flat" />
    <Person2D x={1040} y={560} s={0.38} c="#7A9A5A" />
    <ellipse cx={520} cy={600} rx={200} ry={40} fill="#7A4E34" />
    <ellipse cx={1420} cy={610} rx={200} ry={40} fill="#7A4E34" />
  </Plate>
);

/** The sharp foreground layer: thin dark outline is in the art; this adds the warm halo. */
const Sharp: React.FC<{ glow?: string; g?: number; children: React.ReactNode }> = ({ glow = '#FFB066', g = 1, children }) => (
  <AbsoluteFill style={{ filter: `drop-shadow(0 0 ${5 * g}px ${glow}) drop-shadow(0 0 ${18 * g}px ${glow}88)` }}>
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>{children}</svg>
  </AbsoluteFill>
);

const Grade: React.FC<{ g: string; haze: string }> = ({ g, haze }) => {
  const f = useCurrentFrame();
  return (
    <>
      <AbsoluteFill style={{ background: haze }} />
      <AbsoluteFill style={{ background: g, mixBlendMode: 'soft-light' }} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 50%, rgba(10,5,20,0.42) 100%)' }} />
      <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, opacity: 0.06, mixBlendMode: 'overlay' }}>
        <filter id="g2">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={f % 9} />
        </filter>
        <rect width="100%" height="100%" filter="url(#g2)" />
      </svg>
    </>
  );
};

/* ---------- shots ---------- */

const ShotA: React.FC = () => {
  const f = useCurrentFrame();
  const z = 1 + f / 1400;
  return (
    <AbsoluteFill>
      <RainStreet f={f} />
      <Grade g="linear-gradient(180deg, rgba(90,130,200,0.16), rgba(0,0,0,0) 55%, rgba(10,20,40,0.30))" haze="rgba(140,170,220,0.08)" />
      <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: '62% 60%' }}>
        <Sharp glow="#FF9A62">
          <Vee2D dark x={lerp(1240, 1210, f / LEN)} y={1160} s={1.0} f={f} expr={f > 30 ? 'shocked' : 'neutral'} look={[-0.9, 0]} turn={-0.4} />
        </Sharp>
      </AbsoluteFill>
      <PowerBadge x={560} y={395} text="1,204" s={pop(f, 30) * 0.75} c="#4BE38A" />
      <Rain f={f} />
    </AbsoluteFill>
  );
};

const ShotB: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <LivingPlate f={f} />
      <Grade g="linear-gradient(180deg, rgba(255,170,90,0.14), rgba(255,140,70,0.06) 60%, rgba(40,20,20,0.28))" haze="rgba(255,190,130,0.08)" />
      <AbsoluteFill style={{ transform: `scale(${1 + f / 1600})`, transformOrigin: '70% 55%' }}>
        <Sharp glow="#FFB466">
          <Vee2D dark x={1420} y={1130} s={0.92} f={f} expr={f > 60 ? 'scared' : 'thinking'} look={[-1, 0.2]} turn={-0.5} arm={f > 60 ? 0.6 : 0} />
        </Sharp>
      </AbsoluteFill>
      <PowerBadge x={700} y={400} text="88" s={pop(f, 24) * 0.8} c="#FF5A5A" />
    </AbsoluteFill>
  );
};

/** First-person hands around a mug, drawn flat. */
const HandsPOV: React.FC<{ f: number }> = ({ f }) => {
  const b = Math.sin(f / 14) * 4;
  return (
    <g transform={`translate(0 ${b})`}>
      {/* table */}
      <path d="M-100 700 L2020 700 L2020 1180 L-100 1180 Z" fill="#8A5A3A" stroke={INK} strokeWidth={8} />
      {Array.from({ length: 10 }).map((_, i) => (
        <path key={i} d={`M${i * 210} 700 L${i * 210 - 60} 1080`} stroke="#6E4630" strokeWidth={4} />
      ))}
      {/* mug */}
      <path d="M840 520 L1080 520 L1060 800 Q960 840 860 800 Z" fill="#E8604A" stroke={INK} strokeWidth={9} strokeLinejoin="round" />
      <ellipse cx={960} cy={520} rx={120} ry={30} fill="#5A3020" stroke={INK} strokeWidth={9} />
      <path d="M1076 580 Q1160 600 1140 680 Q1120 740 1066 720" fill="none" stroke={INK} strokeWidth={34} strokeLinecap="round" />
      <path d="M1076 580 Q1160 600 1140 680 Q1120 740 1066 720" fill="none" stroke="#E8604A" strokeWidth={20} strokeLinecap="round" />
      {/* steam */}
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M${920 + i * 40} 480 q-20 -50 0 -100 q20 -50 0 -100`} fill="none" stroke="#FFFFFF" strokeWidth={8} strokeLinecap="round" opacity={0.25 + 0.15 * Math.sin(f / 10 + i)} transform={`translate(0 ${-((f * 1.5 + i * 30) % 60)})`} />
      ))}
      {/* sleeves + hands */}
      {[-1, 1].map((sx) => (
        <g key={sx} transform={`translate(${960 + sx * 300} 0)`}>
          <path d={`M${sx * 40} 1120 L${sx * 220} 1120 L${sx * 130} 760 L${sx * -60} 790 Z`} fill={K.hoodie} stroke={INK} strokeWidth={9} strokeLinejoin="round" />
          <ellipse cx={sx * 30} cy={780} rx={96} ry={30} fill={K.accent} stroke={INK} strokeWidth={8} transform={`rotate(${sx * -14} ${sx * 30} 780)`} />
          <ellipse cx={sx * -30} cy={700} rx={88} ry={74} fill={K.white} stroke={INK} strokeWidth={9} />
          <ellipse cx={sx * -110} cy={680} rx={36} ry={26} fill={K.white} stroke={INK} strokeWidth={8} />
        </g>
      ))}
    </g>
  );
};

const ShotC: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <CafePlate f={f} />
      <Grade g="linear-gradient(180deg, rgba(255,170,90,0.14), rgba(255,140,70,0.06) 60%, rgba(40,20,20,0.28))" haze="rgba(255,190,130,0.06)" />
      <Sharp glow="#FFB466" g={0.6}>
        <HandsPOV f={f} />
      </Sharp>
      <PowerBadge x={1040} y={250} text="0" s={pop(f, 40) * 0.7} c="#FFC24A" />
    </AbsoluteFill>
  );
};

export const Look2D: React.FC = () => {
  loadFonts3D();
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Sequence durationInFrames={LEN}>
        <ShotA />
      </Sequence>
      <Sequence from={LEN} durationInFrames={LEN}>
        <ShotB />
      </Sequence>
      <Sequence from={LEN * 2} durationInFrames={LEN}>
        <ShotC />
      </Sequence>
    </AbsoluteFill>
  );
};
