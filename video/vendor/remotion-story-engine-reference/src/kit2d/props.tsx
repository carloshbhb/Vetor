import React from 'react';
import { INK } from './rig';

/**
 * 2D props for the detailed flat style (Ep 5 on). Everything is drawn in SVG with an ink outline,
 * soft gradient shading and small details. f = frame for any motion.
 */

export const h1 = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const SW = 4; // default outline

/** Soft radial glow (light bloom). Needs <GlowDefs/> once in the svg. */
export const GlowDefs: React.FC = () => (
  <defs>
    {[
      ['warm', '#FFD58A'],
      ['amber', '#FFB45A'],
      ['white', '#FFF6E0'],
      ['pink', '#FF7AB0'],
      ['red', '#FF5A4A'],
      ['blue', '#9AC8FF'],
      ['green', '#7AF0A0'],
    ].map(([id, c]) => (
      <radialGradient key={id} id={`gl-${id}`}>
        <stop offset="0" stopColor={c} stopOpacity={0.95} />
        <stop offset="0.35" stopColor={c} stopOpacity={0.45} />
        <stop offset="1" stopColor={c} stopOpacity={0} />
      </radialGradient>
    ))}
    <linearGradient id="shade-v" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.12} />
      <stop offset="1" stopColor="#000000" stopOpacity={0.18} />
    </linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.22} />
      <stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0.04} />
      <stop offset="0.52" stopColor="#FFFFFF" stopOpacity={0.14} />
      <stop offset="1" stopColor="#FFFFFF" stopOpacity={0.02} />
    </linearGradient>
  </defs>
);
export const Glow2: React.FC<{ x: number; y: number; r: number; c?: 'warm' | 'amber' | 'white' | 'pink' | 'red' | 'blue' | 'green'; o?: number }> = ({ x, y, r, c = 'warm', o = 1 }) => (
  <circle cx={x} cy={y} r={r} fill={`url(#gl-${c})`} opacity={o} style={{ mixBlendMode: 'screen' }} />
);

/** Striped scalloped awning. */
export const Awning: React.FC<{ x: number; y: number; w: number; h?: number; a?: string; b?: string; n?: number; f?: number }> = ({ x, y, w, h = 120, a = '#E8643C', b = '#F7EBDA', n = 14, f = 0 }) => {
  const sw = w / n;
  const flap = Math.sin(f / 23) * 2;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-6} y={-10} width={w + 12} height={14} rx={3} fill="#5A3A2A" stroke={INK} strokeWidth={SW} />
      {Array.from({ length: n }).map((_, i) => (
        <path
          key={i}
          d={`M${i * sw} 0 L${(i + 1) * sw} 0 L${(i + 1) * sw + 4} ${h} Q${(i + 0.5) * sw + 2} ${h + 26 + flap} ${i * sw + 4 - 0} ${h} Z`}
          fill={i % 2 ? b : a}
          stroke={INK}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
      ))}
      <rect x={0} y={0} width={w + 4} height={h} fill="url(#shade-v)" opacity={0.6} />
      <path d={`M0 ${h * 0.25} L${w + 4} ${h * 0.25}`} stroke="#000" strokeWidth={6} opacity={0.08} />
    </g>
  );
};

/** String of bulbs hanging between two points, twinkling. */
export const StringLights: React.FC<{ x1: number; y1: number; x2: number; y2: number; n?: number; sag?: number; f: number; c?: string; glow?: number }> = ({ x1, y1, x2, y2, n = 18, sag = 30, f, c = '#FFE2A0', glow = 1 }) => {
  const pts = Array.from({ length: n }).map((_, i) => {
    const t = i / (n - 1);
    return [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * sag];
  });
  const d = `M${x1} ${y1} Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + sag * 2} ${x2} ${y2}`;
  return (
    <g>
      <path d={d} fill="none" stroke="#2A2420" strokeWidth={2} />
      {pts.map(([x, y], i) => {
        const tw = 0.75 + 0.25 * Math.sin(f / 9 + i * 1.7);
        return (
          <g key={i}>
            {glow ? <Glow2 x={x} y={y + 6} r={22 * glow} c="warm" o={0.55 * tw} /> : null}
            <circle cx={x} cy={y + 6} r={4.5} fill={c} opacity={tw} />
          </g>
        );
      })}
    </g>
  );
};

/** Street lamp (curved head). */
export const Lamp2D: React.FC<{ x: number; y: number; h?: number; on?: boolean; dir?: 1 | -1 }> = ({ x, y, h = 460, on = false, dir = 1 }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx={0} cy={4} rx={34} ry={7} fill="#000" opacity={0.16} />
    <rect x={-16} y={-34} width={32} height={34} rx={5} fill="#4A4C58" stroke={INK} strokeWidth={SW} />
    <path d={`M-7 -34 L-6 ${-h + 60} Q-4 ${-h} ${dir * 60} ${-h + 4}`} fill="none" stroke={INK} strokeWidth={18} strokeLinecap="round" />
    <path d={`M-7 -34 L-6 ${-h + 60} Q-4 ${-h} ${dir * 60} ${-h + 4}`} fill="none" stroke="#5A5C68" strokeWidth={10} strokeLinecap="round" />
    <path d={`M${dir * 40} ${-h + 4} L${dir * 96} ${-h + 4} L${dir * 86} ${-h + 22} L${dir * 50} ${-h + 22} Z`} fill="#3A3C48" stroke={INK} strokeWidth={SW} />
    <rect x={dir > 0 ? 52 : -84} y={-h + 20} width={32} height={6} rx={3} fill={on ? '#FFF2C0' : '#D8D2C4'} />
    {on ? <Glow2 x={dir * 68} y={-h + 40} r={170} c="warm" o={0.8} /> : null}
  </g>
);

/** Leafy street tree, canopy sways. */
export const Tree2D: React.FC<{ x: number; y: number; s?: number; f: number; c1?: string; c2?: string; seed?: number }> = ({ x, y, s = 1, f, c1 = '#5E8A4A', c2 = '#7AA65A', seed = 1 }) => {
  const sway = Math.sin(f / 37 + seed) * 1.6;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={0} cy={4} rx={70} ry={10} fill="#000" opacity={0.15} />
      <rect x={-46} y={-14} width={92} height={18} rx={4} fill="#6A5A4A" stroke={INK} strokeWidth={SW} />
      <path d="M-12 0 L-9 -230 L9 -230 L12 0 Z" fill="#6E4E36" stroke={INK} strokeWidth={SW} />
      <path d="M-4 -150 L-50 -230 M4 -170 L44 -250" stroke="#6E4E36" strokeWidth={10} strokeLinecap="round" />
      <g transform={`rotate(${sway} 0 -230)`}>
        {Array.from({ length: 13 }).map((_, i) => {
          const a = (i / 13) * Math.PI * 2 + seed;
          const rr = 70 + h1(i + seed * 10) * 40;
          const cx = Math.cos(a) * rr * 0.9;
          const cy = -300 + Math.sin(a) * rr * 0.6;
          return <circle key={i} cx={cx} cy={cy} r={62 + h1(i * 3 + seed) * 22} fill={i % 3 ? c1 : c2} stroke={INK} strokeWidth={SW} />;
        })}
        <circle cx={0} cy={-300} r={96} fill={c1} />
        {Array.from({ length: 9 }).map((_, i) => (
          <circle key={i} cx={-60 + h1(i + 40) * 120} cy={-360 + h1(i + 50) * 110} r={20 + h1(i + 60) * 14} fill={c2} opacity={0.8} />
        ))}
        <path d="M-90 -340 Q-40 -400 30 -390" fill="none" stroke="#FFFFFF" strokeWidth={8} opacity={0.12} strokeLinecap="round" />
      </g>
    </g>
  );
};

/** Pot with a spiky agave-like plant (like a cafe front). */
export const Planter: React.FC<{ x: number; y: number; s?: number; f: number; pot?: string; seed?: number }> = ({ x, y, s = 1, f, pot = '#B8784A', seed = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={4} rx={70} ry={10} fill="#000" opacity={0.18} />
    {Array.from({ length: 11 }).map((_, i) => {
      const a = -160 + i * 14 + Math.sin(f / 30 + i + seed) * 2;
      const l = 120 + (i % 3) * 22;
      const tx = Math.cos((a * Math.PI) / 180) * l;
      const ty = Math.sin((a * Math.PI) / 180) * l - 110;
      return <path key={i} d={`M-8 -110 Q${tx * 0.5} ${ty * 0.6 - 40} ${tx} ${ty} Q${tx * 0.5 + 6} ${ty * 0.6 - 20} 8 -110 Z`} fill={i % 2 ? '#7FA27A' : '#94B48A'} stroke={INK} strokeWidth={3} strokeLinejoin="round" />;
    })}
    <path d="M-58 -116 L58 -116 L46 0 L-46 0 Z" fill={pot} stroke={INK} strokeWidth={SW} />
    <rect x={-64} y={-122} width={128} height={16} rx={4} fill={pot} stroke={INK} strokeWidth={SW} />
    <path d="M-50 -100 L-40 -4" stroke="#FFF" strokeWidth={8} opacity={0.15} />
  </g>
);

/** Small flower box under a window. */
export const FlowerBox: React.FC<{ x: number; y: number; w: number; f: number; seed?: number }> = ({ x, y, w, f, seed = 1 }) => (
  <g transform={`translate(${x} ${y})`}>
    {Array.from({ length: Math.floor(w / 18) }).map((_, i) => (
      <g key={i} transform={`rotate(${Math.sin(f / 25 + i) * 3} ${10 + i * 18} 0)`}>
        <path d={`M${10 + i * 18} 0 L${10 + i * 18 + 2} -24`} stroke="#4E7A3E" strokeWidth={3} />
        <circle cx={10 + i * 18 + 2} cy={-28} r={7} fill={['#E8643C', '#F2C84A', '#E86AA0', '#F7F0E0'][(i + seed) % 4]} stroke={INK} strokeWidth={2} />
      </g>
    ))}
    <rect x={0} y={-4} width={w} height={26} rx={3} fill="#7A5236" stroke={INK} strokeWidth={SW} />
  </g>
);

export const Bench2D: React.FC<{ x: number; y: number; c?: string }> = ({ x, y, c = '#3E6A5A' }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx={0} cy={4} rx={130} ry={10} fill="#000" opacity={0.16} />
    {[-100, 100].map((lx) => <path key={lx} d={`M${lx} 0 L${lx} -60 M${lx} -60 L${lx + (lx > 0 ? -6 : 6)} -130`} stroke={INK} strokeWidth={10} strokeLinecap="round" />)}
    {[0, 1, 2].map((i) => <rect key={i} x={-120} y={-66 + i * -24} width={240} height={14} rx={4} fill={c} stroke={INK} strokeWidth={3} transform={i ? `translate(0 ${-10})` : ''} />)}
    <rect x={-124} y={-72} width={248} height={16} rx={4} fill={c} stroke={INK} strokeWidth={3} />
  </g>
);

export const Mailbox2D: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx={0} cy={4} rx={70} ry={10} fill="#000" opacity={0.18} />
    <rect x={-58} y={-30} width={116} height={30} rx={4} fill="#A8322A" stroke={INK} strokeWidth={SW} />
    <path d="M-46 -30 L-46 -230 Q-46 -300 0 -300 Q46 -300 46 -230 L46 -30 Z" fill="#D4463A" stroke={INK} strokeWidth={SW} />
    <path d="M-54 -236 Q-54 -312 0 -312 Q54 -312 54 -236 Z" fill="#C23E32" stroke={INK} strokeWidth={SW} />
    <rect x={-30} y={-200} width={60} height={10} rx={4} fill={INK} />
    <rect x={-24} y={-150} width={48} height={34} rx={3} fill="#F2EEE4" stroke={INK} strokeWidth={3} />
    <path d="M-36 -280 L-36 -40" stroke="#FFFFFF" strokeWidth={8} opacity={0.15} />
  </g>
);

export const Hydrant2D: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx={0} cy={4} rx={36} ry={7} fill="#000" opacity={0.18} />
    <rect x={-30} y={-14} width={60} height={14} rx={3} fill="#C8402F" stroke={INK} strokeWidth={SW} />
    <rect x={-20} y={-90} width={40} height={78} rx={6} fill="#E04A36" stroke={INK} strokeWidth={SW} />
    <rect x={-36} y={-70} width={72} height={18} rx={8} fill="#C8402F" stroke={INK} strokeWidth={SW} />
    <path d="M-20 -90 Q0 -118 20 -90 Z" fill="#C8402F" stroke={INK} strokeWidth={SW} />
  </g>
);

export const TrashCan2D: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx={0} cy={4} rx={44} ry={8} fill="#000" opacity={0.18} />
    <path d="M-36 -110 L36 -110 L30 0 L-30 0 Z" fill="#4E5A5E" stroke={INK} strokeWidth={SW} />
    {[-18, 0, 18].map((lx) => <line key={lx} x1={lx} y1={-100} x2={lx * 0.85} y2={-8} stroke="#3A4448" strokeWidth={4} />)}
    <rect x={-42} y={-122} width={84} height={16} rx={6} fill="#5E6A6E" stroke={INK} strokeWidth={SW} />
    <path d="M-20 -122 Q-10 -150 8 -128" fill="#E8E0D0" stroke={INK} strokeWidth={3} />
  </g>
);

/** Parked bicycle (side view). */
export const Bike2D: React.FC<{ x: number; y: number; c?: string; spin?: number }> = ({ x, y, c = '#3E8AA8', spin = 0 }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx={0} cy={4} rx={110} ry={8} fill="#000" opacity={0.15} />
    {[-70, 70].map((wx) => (
      <g key={wx} transform={`translate(${wx} -46) rotate(${spin})`}>
        <circle r={44} fill="none" stroke={INK} strokeWidth={8} />
        <circle r={40} fill="none" stroke="#5A5A64" strokeWidth={3} />
        {[0, 45, 90, 135].map((a) => <line key={a} x1={-40} y1={0} x2={40} y2={0} stroke="#8A8A94" strokeWidth={1.5} transform={`rotate(${a})`} />)}
      </g>
    ))}
    <path d="M-70 -46 L-20 -46 L30 -110 L-34 -110 Z M-20 -46 L-40 -126 M30 -110 L70 -46 M30 -110 L24 -134" fill="none" stroke={c} strokeWidth={9} strokeLinejoin="round" strokeLinecap="round" />
    <path d="M-56 -128 L-24 -128" stroke={INK} strokeWidth={10} strokeLinecap="round" />
    <path d="M10 -138 L40 -134" stroke={INK} strokeWidth={8} strokeLinecap="round" />
    <path d="M-86 -96 Q-70 -110 -50 -100 L-50 -86 L-86 -86 Z" fill="#C8955A" stroke={INK} strokeWidth={3} />
  </g>
);

/** Pigeon: pecks, bobs, walks, or flies off at `fly` frame. */
export const Pigeon: React.FC<{ x: number; y: number; f: number; s?: number; dir?: 1 | -1; seed?: number; fly?: number; walk?: number }> = ({ x, y, f, s = 1, dir = 1, seed = 1, fly, walk = 0 }) => {
  const flying = fly !== undefined && f >= fly;
  const t = flying ? f - (fly as number) : 0;
  const px = x + (flying ? dir * t * 9 : dir * walk * f * 0.6) ;
  const py = y - (flying ? t * 6 + Math.sin(t * 0.8) * 4 : 0);
  const peckPh = (f + seed * 23) % 70;
  const peck = !flying && peckPh < 14 ? Math.sin((peckPh / 14) * Math.PI) : 0;
  const bob = !flying ? Math.sin(f * 0.45 + seed) * (walk ? 3 : 1) : 0;
  const flap = flying ? Math.sin(t * 1.6) : 0;
  return (
    <g transform={`translate(${px} ${py}) scale(${dir * s} ${s})`}>
      {!flying ? <ellipse cx={0} cy={2} rx={22} ry={4} fill="#000" opacity={0.16} /> : null}
      {!flying ? <path d={`M-4 -12 L-6 0 M6 -12 L8 0`} stroke="#C86A4A" strokeWidth={3} strokeLinecap="round" /> : null}
      <path d="M-30 -24 L-46 -30 L-40 -18 Z" fill="#5A5E6E" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
      <ellipse cx={-4} cy={-22} rx={28} ry={16} fill="#8A90A0" stroke={INK} strokeWidth={3} />
      {flying ? (
        <path d={`M-8 -26 Q-20 ${-60 - flap * 30} -40 ${-50 - flap * 40} Q-14 -40 8 -26 Z`} fill="#9EA4B2" stroke={INK} strokeWidth={2.5} />
      ) : (
        <path d="M-20 -26 Q-4 -34 12 -24 Q-2 -14 -20 -20 Z" fill="#7A8090" stroke={INK} strokeWidth={2} />
      )}
      <g transform={`translate(${18 + peck * 8} ${-34 + bob + peck * 22}) rotate(${peck * 50})`}>
        <path d="M-6 6 Q-2 -2 4 4" fill="#5A8A7A" opacity={0.8} />
        <circle cx={0} cy={0} r={11} fill="#7A8090" stroke={INK} strokeWidth={3} />
        <circle cx={4} cy={-2} r={2.6} fill={INK} />
        <path d="M10 0 L18 3 L10 5 Z" fill="#D8A060" stroke={INK} strokeWidth={1.5} />
      </g>
    </g>
  );
};

/** Side-view car, drives across: x moves with the caller. Wheels spin. */
export const Car2D: React.FC<{ x: number; y: number; c?: string; dir?: 1 | -1; f: number; speed?: number; kind?: 'sedan' | 'van' | 'cab'; glass?: string }> = ({ x, y, c = '#3E6AA8', dir = 1, f, speed = 1, kind = 'sedan', glass = '#BFD8E8' }) => {
  const spin = f * speed * 14 * dir;
  const tall = kind === 'van' ? 60 : 0;
  const cc = kind === 'cab' ? '#F2C23A' : c;
  return (
    <g transform={`translate(${x} ${y}) scale(${dir} 1)`}>
      <ellipse cx={0} cy={6} rx={200} ry={12} fill="#000" opacity={0.22} />
      <path d={`M-190 -30 Q-196 -70 -170 -80 L-110 ${-90 - tall} Q-70 ${-150 - tall} 0 ${-150 - tall} L${kind === 'van' ? 150 : 80} ${-150 - tall} Q${kind === 'van' ? 175 : 130} ${-150 - tall} ${kind === 'van' ? 180 : 150} -90 L190 -78 Q204 -60 196 -30 Z`} fill={cc} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <path d={`M-96 ${-94 - tall} Q-60 ${-138 - tall} -6 ${-138 - tall} L-6 ${-94 - tall} Z`} fill={glass} stroke={INK} strokeWidth={4} />
      <path d={`M8 ${-138 - tall} L${kind === 'van' ? 140 : 76} ${-138 - tall} Q${kind === 'van' ? 160 : 116} ${-130 - tall} ${kind === 'van' ? 164 : 128} ${-94 - tall} L8 ${-94 - tall} Z`} fill={glass} stroke={INK} strokeWidth={4} />
      <path d={`M-90 ${-100 - tall} L-40 ${-132 - tall}`} stroke="#FFF" strokeWidth={6} opacity={0.4} />
      {kind === 'cab' ? <rect x={-40} y={-176} width={60} height={22} rx={4} fill="#F7F0E0" stroke={INK} strokeWidth={3} /> : null}
      <line x1={-180} y1={-60} x2={190} y2={-60} stroke="#000" strokeWidth={3} opacity={0.18} />
      <rect x={184} y={-72} width={14} height={12} rx={3} fill="#FFF2C0" />
      <rect x={-196} y={-72} width={10} height={12} rx={3} fill="#E84A3A" />
      <path d="M-30 -60 L-10 -60" stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <path d="M60 -60 L80 -60" stroke={INK} strokeWidth={4} strokeLinecap="round" />
      {[-120, 120].map((wx) => (
        <g key={wx} transform={`translate(${wx} -22) rotate(${spin})`}>
          <circle r={36} fill="#22222A" stroke={INK} strokeWidth={4} />
          <circle r={18} fill="#B8BCC4" stroke={INK} strokeWidth={3} />
          <line x1={-14} y1={0} x2={14} y2={0} stroke={INK} strokeWidth={3} />
          <line x1={0} y1={-14} x2={0} y2={14} stroke={INK} strokeWidth={3} />
        </g>
      ))}
    </g>
  );
};

/** A-frame chalkboard with handwritten lines. */
export const Chalkboard: React.FC<{ x: number; y: number; lines: string[] }> = ({ x, y, lines }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx={0} cy={4} rx={60} ry={8} fill="#000" opacity={0.18} />
    <path d="M-56 0 L-40 -220 L40 -220 L56 0" fill="none" stroke="#6E4A30" strokeWidth={12} strokeLinejoin="round" />
    <path d="M-46 -12 L-34 -206 L34 -206 L46 -12 Z" fill="#2A3430" stroke={INK} strokeWidth={4} />
    {lines.map((l, i) => (
      <text key={i} x={0} y={-160 + i * 44} textAnchor="middle" fontFamily="Patrick Hand, cursive" fontSize={i === 0 ? 34 : 26} fill="#F2EEE4" opacity={0.9}>
        {l}
      </text>
    ))}
  </g>
);

/** Window display contents. */
export const Display: React.FC<{ kind: 'bakery' | 'books' | 'plants' | 'laundry' | 'noodles'; x: number; y: number; w: number; h: number; f: number }> = ({ kind, x, y, w, h, f }) => {
  const items: React.ReactNode[] = [];
  if (kind === 'books') {
    for (let r = 0; r < 3; r++) {
      items.push(<rect key={'s' + r} x={x + 8} y={y + 40 + r * (h / 3.2) + 70} width={w - 16} height={8} fill="#6E4A30" />);
      let bx = x + 14;
      let i = 0;
      while (bx < x + w - 30) {
        const bw = 14 + h1(r * 40 + i) * 14;
        const bh = 50 + h1(r * 40 + i + 7) * 24;
        items.push(<rect key={`b${r}-${i}`} x={bx} y={y + 40 + r * (h / 3.2) + 70 - bh} width={bw} height={bh} fill={['#C8553D', '#E2B54A', '#4A7A9A', '#7A9A5A', '#E8E0D0', '#8A5A9A', '#3A4A6A'][(r + i) % 7]} stroke={INK} strokeWidth={2} />);
        bx += bw + 2;
        i++;
      }
    }
  }
  if (kind === 'bakery') {
    for (let r = 0; r < 2; r++) {
      items.push(<rect key={'s' + r} x={x + 10} y={y + 120 + r * 120} width={w - 20} height={10} rx={3} fill="#E8D8C0" stroke={INK} strokeWidth={2} />);
      for (let i = 0; i < Math.floor((w - 40) / 64); i++) {
        const bx = x + 34 + i * 64;
        const by = y + 120 + r * 120;
        const t = (i + r) % 3;
        items.push(
          t === 0 ? <ellipse key={`p${r}${i}`} cx={bx} cy={by - 16} rx={28} ry={16} fill="#D8A060" stroke={INK} strokeWidth={2} /> :
          t === 1 ? <path key={`p${r}${i}`} d={`M${bx - 28} ${by} Q${bx} ${by - 50} ${bx + 28} ${by} Z`} fill="#C88A48" stroke={INK} strokeWidth={2} /> :
          <g key={`p${r}${i}`}><circle cx={bx} cy={by - 18} r={18} fill="#E8C080" stroke={INK} strokeWidth={2} /><circle cx={bx} cy={by - 24} r={8} fill="#C8403A" /></g>,
        );
      }
    }
    items.push(<rect key="ct" x={x} y={y + h - 70} width={w} height={70} fill="#8A5A3A" />);
  }
  if (kind === 'plants') {
    for (let i = 0; i < 7; i++) {
      const px = x + 40 + (i * (w - 80)) / 6;
      const py = y + h - 30 - (i % 2) * 100;
      items.push(
        <g key={i} transform={`rotate(${Math.sin(f / 40 + i) * 2} ${px} ${py})`}>
          {Array.from({ length: 6 }).map((_, j) => <ellipse key={j} cx={px + Math.cos(j) * 18} cy={py - 40 - j * 8} rx={20} ry={10} fill={j % 2 ? '#4E8A4A' : '#6AA65A'} stroke={INK} strokeWidth={1.5} transform={`rotate(${j * 30 - 60} ${px + Math.cos(j) * 18} ${py - 40 - j * 8})`} />)}
          <path d={`M${px - 22} ${py - 24} L${px + 22} ${py - 24} L${px + 16} ${py} L${px - 16} ${py} Z`} fill={['#C86A4A', '#E2B54A', '#F2EEE4'][i % 3]} stroke={INK} strokeWidth={2} />
        </g>,
      );
    }
  }
  if (kind === 'laundry') {
    for (let i = 0; i < Math.floor(w / 110); i++) {
      const mx = x + 20 + i * 110;
      const spin = f * 8 + i * 40;
      items.push(
        <g key={i}>
          <rect x={mx} y={y + h - 150} width={96} height={130} rx={8} fill="#E8E8E4" stroke={INK} strokeWidth={3} />
          <circle cx={mx + 48} cy={y + h - 76} r={34} fill="#9AC8E8" stroke={INK} strokeWidth={4} />
          <g transform={`rotate(${spin} ${mx + 48} ${y + h - 76})`}>
            <path d={`M${mx + 28} ${y + h - 80} Q${mx + 48} ${y + h - 100} ${mx + 66} ${y + h - 78}`} fill="none" stroke={['#E8643C', '#F2C84A', '#4A7A9A'][i % 3]} strokeWidth={9} strokeLinecap="round" />
          </g>
          <circle cx={mx + 16} cy={y + h - 136} r={4} fill="#3A3A3A" />
        </g>,
      );
    }
  }
  if (kind === 'noodles') {
    items.push(<rect key="ct" x={x} y={y + h - 80} width={w} height={80} fill="#5A2A2A" />);
    for (let i = 0; i < 4; i++) {
      const lx = x + 50 + (i * (w - 100)) / 3;
      items.push(
        <g key={'l' + i} transform={`rotate(${Math.sin(f / 30 + i) * 4} ${lx} ${y})`}>
          <line x1={lx} y1={y} x2={lx} y2={y + 60} stroke={INK} strokeWidth={2} />
          <ellipse cx={lx} cy={y + 80} rx={20} ry={26} fill="#E8403A" stroke={INK} strokeWidth={2} />
          <rect x={lx - 14} y={y + 56} width={28} height={6} fill="#2A2A2A" />
        </g>,
      );
    }
    for (let i = 0; i < 3; i++) {
      const bx = x + 80 + i * ((w - 160) / 2);
      items.push(
        <g key={'b' + i}>
          {[0, 1, 2].map((j) => <path key={j} d={`M${bx - 10 + j * 10} ${y + h - 110} q-8 -20 0 -40 q8 -20 0 -40`} fill="none" stroke="#FFFFFF" strokeWidth={4} opacity={0.3 + 0.2 * Math.sin(f / 8 + j + i)} transform={`translate(0 ${-((f + j * 15) % 30)})`} />)}
          <path d={`M${bx - 40} ${y + h - 100} Q${bx} ${y + h - 50} ${bx + 40} ${y + h - 100} Z`} fill="#F2EEE4" stroke={INK} strokeWidth={3} />
        </g>,
      );
    }
  }
  return <g>{items}</g>;
};

export type ShopProps = {
  x: number;
  w: number;
  h: number;
  ground: number;
  wall: string;
  trim?: string;
  sign: string;
  signC?: string;
  signBg?: string;
  awning?: [string, string];
  kind: 'bakery' | 'books' | 'plants' | 'laundry' | 'noodles';
  f: number;
  lights?: boolean;
  neon?: string;
  hours?: string;
  floors?: number;
  seed?: number;
  catAt?: number;
};

/** A full storefront: upper floors with windows, sign band, awning, display window, door, details. */
export const Shop2D: React.FC<ShopProps> = ({ x, w, h, ground, wall, trim = '#F2EEE4', sign, signC = '#F7EBDA', signBg = '#2F5A4A', awning, kind, f, lights = true, neon, hours, floors = 2, seed = 1, catAt }) => {
  const top = ground - h;
  const shopTop = ground - 330;
  const winW = w * 0.58;
  const doorW = 110;
  const upperH = shopTop - top - 120;
  return (
    <g>
      {/* building body */}
      <rect x={x} y={top} width={w} height={h} fill={wall} stroke={INK} strokeWidth={SW} />
      <rect x={x} y={top} width={w} height={h} fill="url(#shade-v)" />
      {/* cornice */}
      <rect x={x - 10} y={top - 16} width={w + 20} height={22} fill={trim} stroke={INK} strokeWidth={SW} />
      <rect x={x - 4} y={top + 6} width={w + 8} height={10} fill="#000" opacity={0.12} />
      {/* upper windows */}
      {Array.from({ length: floors }).map((_, fl) =>
        Array.from({ length: 3 }).map((__, c) => {
          const ww = (w - 120) / 3;
          const wx = x + 40 + c * (ww + 20);
          const wy = top + 40 + fl * (upperH / floors);
          const wh = upperH / floors - 50;
          const lit = h1(seed * 13 + fl * 3 + c) > 0.55;
          return (
            <g key={`${fl}-${c}`}>
              <rect x={wx - 6} y={wy - 6} width={ww + 12} height={wh + 12} fill={trim} stroke={INK} strokeWidth={3} />
              <rect x={wx} y={wy} width={ww} height={wh} fill={lit ? '#F7D9A0' : '#5A6A80'} />
              <rect x={wx} y={wy} width={ww} height={wh} fill="url(#glass)" />
              {lit ? <rect x={wx + ww * 0.1} y={wy + wh * 0.15} width={ww * 0.35} height={wh * 0.85} fill="#C88A5A" opacity={0.5} /> : null}
              <line x1={wx + ww / 2} y1={wy} x2={wx + ww / 2} y2={wy + wh} stroke={trim} strokeWidth={5} />
              <line x1={wx} y1={wy + wh / 2} x2={wx + ww} y2={wy + wh / 2} stroke={trim} strokeWidth={5} />
              <rect x={wx - 10} y={wy + wh + 4} width={ww + 20} height={10} fill={trim} stroke={INK} strokeWidth={3} />
              {(fl + c + seed) % 3 === 0 ? <FlowerBox x={wx - 4} y={wy + wh + 4} w={ww + 8} f={f} seed={c + fl} /> : null}
            </g>
          );
        }),
      )}
      {catAt !== undefined ? (
        <g transform={`translate(${x + 40 + ((w - 120) / 3) * 0.5} ${top + 40 + upperH / floors - 56})`}>
          <ellipse cx={0} cy={-14} rx={22} ry={16} fill="#2A2A30" />
          <circle cx={18} cy={-30} r={13} fill="#2A2A30" />
          <path d="M10 -40 L12 -50 L18 -42 Z M22 -42 L28 -50 L28 -38 Z" fill="#2A2A30" />
          <circle cx={21} cy={-31} r={2.5} fill="#E8D040" />
          <path d={`M-20 -10 Q${-40} ${-10 + Math.sin(f / 9) * 14} ${-34} ${-34 + Math.sin(f / 9) * 8}`} fill="none" stroke="#2A2A30" strokeWidth={6} strokeLinecap="round" />
        </g>
      ) : null}
      {/* shop level */}
      <rect x={x} y={shopTop - 110} width={w} height={110} fill={signBg} stroke={INK} strokeWidth={SW} />
      <text x={x + w / 2} y={shopTop - 36} textAnchor="middle" fontFamily="Montserrat, Arial Black, sans-serif" fontWeight={800} fontSize={Math.min(64, (w * 1.22) / sign.length)} fill={signC} letterSpacing={3}>
        {sign}
      </text>
      <rect x={x + 30} y={shopTop - 14} width={w - 60} height={4} fill="#C8A05A" />
      <rect x={x} y={shopTop} width={w} height={330} fill={signBg} stroke={INK} strokeWidth={SW} />
      {/* display window */}
      <g>
        <rect x={x + 30} y={shopTop + 40} width={winW} height={250} fill="#F2D8B0" stroke={INK} strokeWidth={SW} />
        <rect x={x + 30} y={shopTop + 40} width={winW} height={250} fill="#000" opacity={0.08} />
        {lights ? <Glow2 x={x + 30 + winW / 2} y={shopTop + 70} r={winW * 0.6} c="amber" o={0.4} /> : null}
        <Display kind={kind} x={x + 30} y={shopTop + 40} w={winW} h={250} f={f} />
        <rect x={x + 30} y={shopTop + 40} width={winW} height={250} fill="url(#glass)" />
        <line x1={x + 30 + winW / 2} y1={shopTop + 40} x2={x + 30 + winW / 2} y2={shopTop + 290} stroke={signBg} strokeWidth={8} />
        {neon ? (
          <g>
            <rect x={x + 30 + winW * 0.55} y={shopTop + 70} width={winW * 0.38} height={56} rx={28} fill="none" stroke="#FF7AB0" strokeWidth={6} opacity={0.85 + 0.15 * Math.sin(f / 3)} />
            <Glow2 x={x + 30 + winW * 0.74} y={shopTop + 98} r={90} c="pink" o={0.5} />
            <text x={x + 30 + winW * 0.74} y={shopTop + 110} textAnchor="middle" fontFamily="Montserrat, Arial Black, sans-serif" fontWeight={800} fontSize={32} fill="#FFC6E0">
              {neon}
            </text>
          </g>
        ) : null}
        <rect x={x + 22} y={shopTop + 288} width={winW + 16} height={14} fill="#1E3A30" stroke={INK} strokeWidth={3} />
      </g>
      {/* door */}
      <g>
        <rect x={x + w - doorW - 40} y={shopTop + 50} width={doorW} height={280} fill="#24443A" stroke={INK} strokeWidth={SW} />
        <rect x={x + w - doorW - 26} y={shopTop + 66} width={doorW - 28} height={150} fill="#F2D8B0" stroke={INK} strokeWidth={3} />
        <rect x={x + w - doorW - 26} y={shopTop + 66} width={doorW - 28} height={150} fill="url(#glass)" />
        {hours ? (
          <g>
            <rect x={x + w - doorW - 20} y={shopTop + 120} width={doorW - 40} height={30} rx={3} fill="#F7F3EA" stroke={INK} strokeWidth={2} />
            <text x={x + w - doorW / 2 - 40} y={shopTop + 142} textAnchor="middle" fontFamily="Montserrat, sans-serif" fontWeight={800} fontSize={15} fill="#2A2A2A">
              {hours}
            </text>
          </g>
        ) : null}
        <circle cx={x + w - 60} cy={shopTop + 240} r={6} fill="#D8B060" stroke={INK} strokeWidth={2} />
        <rect x={x + w - doorW - 50} y={ground - 8} width={doorW + 20} height={8} fill="#8A8478" />
      </g>
      {/* awning + lights */}
      {awning ? <Awning x={x + 10} y={shopTop + 4} w={w - 20} a={awning[0]} b={awning[1]} n={Math.round(w / 48)} f={f + seed * 10} /> : null}
      {lights ? <StringLights x1={x + 14} y1={shopTop + 128} x2={x + w - 14} y2={shopTop + 128} n={Math.round(w / 34)} sag={10} f={f + seed * 5} /> : null}
    </g>
  );
};

/** Brick apartment entrance with numbered door, intercom and steps. */
export const Brownstone: React.FC<{ x: number; w: number; h: number; ground: number; f: number; num?: string; brick?: string }> = ({ x, w, h, ground, f, num = '12', brick = '#B8704F' }) => {
  const top = ground - h;
  return (
    <g>
      <rect x={x} y={top} width={w} height={h} fill={brick} stroke={INK} strokeWidth={SW} />
      {Array.from({ length: Math.floor(h / 22) }).map((_, r) => (
        <g key={r}>
          <line x1={x} y1={top + r * 22} x2={x + w} y2={top + r * 22} stroke="#8A4E3A" strokeWidth={2} opacity={0.6} />
          {Array.from({ length: Math.floor(w / 56) }).map((__, c) => (
            <line key={c} x1={x + c * 56 + (r % 2) * 28} y1={top + r * 22} x2={x + c * 56 + (r % 2) * 28} y2={top + r * 22 + 22} stroke="#8A4E3A" strokeWidth={2} opacity={0.5} />
          ))}
        </g>
      ))}
      <rect x={x} y={top} width={w} height={h} fill="url(#shade-v)" />
      {/* windows */}
      {Array.from({ length: Math.max(1, Math.floor((h - 420) / 170)) }).map((_, fl) => (
        <g key={fl}>
          <rect x={x + w / 2 - 70} y={top + 50 + fl * 170} width={140} height={120} fill="#F2EEE4" stroke={INK} strokeWidth={3} />
          <rect x={x + w / 2 - 62} y={top + 58 + fl * 170} width={124} height={104} fill={fl === 1 ? '#F7D9A0' : '#5A6A80'} />
          <rect x={x + w / 2 - 62} y={top + 58 + fl * 170} width={124} height={104} fill="url(#glass)" />
          <line x1={x + w / 2} y1={top + 58 + fl * 170} x2={x + w / 2} y2={top + 162 + fl * 170} stroke="#F2EEE4" strokeWidth={5} />
        </g>
      ))}
      {/* arched doorway */}
      <path d={`M${x + w / 2 - 90} ${ground - 30} L${x + w / 2 - 90} ${ground - 300} A90 90 0 0 1 ${x + w / 2 + 90} ${ground - 300} L${x + w / 2 + 90} ${ground - 30} Z`} fill="#F2E6CF" stroke={INK} strokeWidth={SW} />
      <path d={`M${x + w / 2 - 70} ${ground - 300} A70 70 0 0 1 ${x + w / 2 + 70} ${ground - 300} Z`} fill="#F7D9A0" stroke={INK} strokeWidth={3} />
      {[0, 1, 2, 3, 4].map((i) => <line key={i} x1={x + w / 2} y1={ground - 300} x2={x + w / 2 + Math.cos(Math.PI + (i + 0.5) * (Math.PI / 5)) * 70} y2={ground - 300 + Math.sin(Math.PI + (i + 0.5) * (Math.PI / 5)) * 70} stroke="#E8C080" strokeWidth={3} />)}
      <rect x={x + w / 2 - 64} y={ground - 296} width={128} height={266} fill="#3A2220" stroke={INK} strokeWidth={SW} />
      <rect x={x + w / 2 - 52} y={ground - 280} width={46} height={110} rx={4} fill="#4A2E2A" stroke={INK} strokeWidth={2} />
      <rect x={x + w / 2 + 6} y={ground - 280} width={46} height={110} rx={4} fill="#4A2E2A" stroke={INK} strokeWidth={2} />
      <rect x={x + w / 2 - 40} y={ground - 150} width={50} height={10} rx={4} fill="#D8B060" />
      <circle cx={x + w / 2 + 44} cy={ground - 140} r={6} fill="#D8B060" stroke={INK} strokeWidth={2} />
      <text x={x + w / 2 - 80} y={ground - 360} fontFamily="Montserrat, sans-serif" fontWeight={800} fontSize={40} fill="#2A2020">
        {num}
      </text>
      <rect x={x + w / 2 + 110} y={ground - 220} width={30} height={60} rx={4} fill="#D8C8A0" stroke={INK} strokeWidth={2} />
      {[0, 1, 2].map((i) => <circle key={i} cx={x + w / 2 + 125} cy={ground - 206 + i * 16} r={4} fill="#5A4A3A" />)}
      {[0, 1, 2].map((i) => <rect key={i} x={x + w / 2 - 110 - i * 12} y={ground - 30 + i * 10} width={220 + i * 24} height={10} fill="#C8BCA8" stroke={INK} strokeWidth={2} />)}
      <Glow2 x={x + w / 2} y={ground - 330} r={60} c="warm" o={0.5 + 0.1 * Math.sin(f / 20)} />
    </g>
  );
};
