import React from 'react';
import { INK, Figure2D, Hair2 } from './rig';
import { Glow2, h1, Pigeon, Car2D } from './props';
import { CURB, GROUND2 } from './street';

/**
 * Extra detail for the 2D street (Ep 5 revision): rooftops, facade clutter, street life, birds,
 * sunlight shadows and a near foreground layer. All additive: drop them in next to <Buildings/>.
 */

/** The building row in kit2d/street Buildings (x, width, height). */
export const ROW: { x: number; w: number; h: number; kind: 'brick' | 'shop' | 'alley' }[] = [
  { x: -500, w: 520, h: 1020, kind: 'brick' },
  { x: 20, w: 700, h: 980, kind: 'shop' },
  { x: 720, w: 640, h: 1060, kind: 'shop' },
  { x: 1360, w: 220, h: 900, kind: 'alley' },
  { x: 1580, w: 660, h: 1000, kind: 'shop' },
  { x: 2240, w: 680, h: 1080, kind: 'shop' },
  { x: 2920, w: 560, h: 1000, kind: 'brick' },
  { x: 3480, w: 620, h: 940, kind: 'shop' },
];

/* ---------------- rooftops ---------------- */

const Tank: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-40 0 L-34 -50 M40 0 L34 -50 M-40 0 L34 -50 M40 0 L-34 -50" stroke={INK} strokeWidth={5} />
    <rect x={-48} y={-150} width={96} height={100} rx={8} fill="#8A5A3A" stroke={INK} strokeWidth={4} />
    {[0, 1, 2].map((i) => <line key={i} x1={-48} y1={-125 + i * 30} x2={48} y2={-125 + i * 30} stroke="#5A3A2A" strokeWidth={4} />)}
    <path d="M-54 -150 L0 -190 L54 -150 Z" fill="#6A4A3A" stroke={INK} strokeWidth={4} />
  </g>
);
const Antenna: React.FC<{ x: number; y: number; f: number }> = ({ x, y, f }) => (
  <g transform={`translate(${x} ${y})`}>
    <line x1={0} y1={0} x2={0} y2={-120} stroke={INK} strokeWidth={4} />
    <line x1={-34} y1={-90} x2={34} y2={-90} stroke={INK} strokeWidth={3} />
    <line x1={-24} y1={-108} x2={24} y2={-108} stroke={INK} strokeWidth={3} />
    <circle cx={0} cy={-124} r={4} fill={f % 50 < 25 ? '#FF4A3A' : '#5A2020'} />
  </g>
);
const Chimney: React.FC<{ x: number; y: number; f: number; smoke?: boolean }> = ({ x, y, f, smoke }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-22} y={-70} width={44} height={70} fill="#A8604A" stroke={INK} strokeWidth={4} />
    <rect x={-28} y={-80} width={56} height={14} fill="#8A4A3A" stroke={INK} strokeWidth={3} />
    {smoke ? [0, 1, 2, 3].map((i) => {
      const t = ((f * 0.6 + i * 25) % 100) / 100;
      return <circle key={i} cx={Math.sin(t * 5 + i) * 10 + t * 30} cy={-90 - t * 120} r={10 + t * 22} fill="#E8E4DC" opacity={0.5 * (1 - t)} />;
    }) : null}
  </g>
);
const Dish: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <line x1={0} y1={0} x2={0} y2={-30} stroke={INK} strokeWidth={4} />
    <path d="M-30 -60 Q0 -10 30 -50 Z" fill="#E8E4DC" stroke={INK} strokeWidth={3} />
    <line x1={0} y1={-44} x2={14} y2={-62} stroke={INK} strokeWidth={2} />
  </g>
);
const Garden: React.FC<{ x: number; y: number; f: number }> = ({ x, y, f }) => (
  <g transform={`translate(${x} ${y})`}>
    {[0, 1, 2].map((i) => (
      <g key={i} transform={`translate(${i * 46} 0)`}>
        <rect x={-18} y={-26} width={36} height={26} fill="#C86A4A" stroke={INK} strokeWidth={3} />
        {[0, 1, 2, 3].map((j) => <ellipse key={j} cx={Math.cos(j * 1.6) * 10} cy={-36 - j * 8} rx={14} ry={7} fill={j % 2 ? '#4E8A4A' : '#6AA65A'} stroke={INK} strokeWidth={1.5} transform={`rotate(${j * 40 - 60 + Math.sin(f / 30 + i + j) * 4} ${Math.cos(j * 1.6) * 10} ${-36 - j * 8})`} />)}
      </g>
    ))}
  </g>
);

/** Rooftop clutter on every building of the row. */
export const Rooftops: React.FC<{ f: number; night?: boolean }> = ({ f, night }) => (
  <g>
    {ROW.map((b, i) => {
      const top = GROUND2 - b.h - 16;
      if (b.kind === 'alley') return null;
      return (
        <g key={i}>
          {i % 3 === 0 ? <Tank x={b.x + b.w * 0.72} y={top} s={0.9} /> : null}
          {i % 2 === 1 ? <Antenna x={b.x + b.w * 0.2} y={top} f={f + i * 7} /> : null}
          <Chimney x={b.x + b.w * (i % 2 ? 0.55 : 0.3)} y={top} f={f + i * 13} smoke={i === 2 || i === 6} />
          {i % 3 === 1 ? <Dish x={b.x + b.w * 0.85} y={top} /> : null}
          {i % 3 === 2 ? <Garden x={b.x + b.w * 0.7} y={top} f={f} /> : null}
          {/* roof edge railing */}
          {Array.from({ length: Math.floor(b.w / 40) }).map((_, k) => <line key={k} x1={b.x + 10 + k * 40} y1={top} x2={b.x + 10 + k * 40} y2={top - 22} stroke={INK} strokeWidth={2} opacity={0.6} />)}
          <line x1={b.x + 6} y1={top - 22} x2={b.x + b.w - 6} y2={top - 22} stroke={INK} strokeWidth={3} opacity={0.6} />
          {/* pigeons on the cornice */}
          {i % 2 === 0 ? <Pigeon x={b.x + b.w * 0.45} y={top + 2} f={f} seed={i * 3} s={0.7} dir={i % 4 ? 1 : -1} /> : null}
          {night && i % 2 ? <Glow2 x={b.x + b.w * 0.2} y={top - 124} r={30} c="red" o={f % 50 < 25 ? 0.8 : 0.2} /> : null}
        </g>
      );
    })}
    {/* laundry line across the alley */}
    <g>
      <path d={`M1360 ${GROUND2 - 760} Q1470 ${GROUND2 - 720} 1580 ${GROUND2 - 760}`} fill="none" stroke={INK} strokeWidth={2} />
      {[0, 1, 2, 3, 4].map((i) => {
        const x = 1385 + i * 40;
        const y = GROUND2 - 752 + Math.sin(((x - 1360) / 220) * Math.PI) * 26;
        return <rect key={i} x={x} y={y} width={28} height={36 + (i % 2) * 14} fill={['#E8643C', '#F2EEE4', '#4A7A9A', '#F2C84A', '#8A5A9A'][i]} stroke={INK} strokeWidth={2} transform={`rotate(${Math.sin(f / 18 + i) * 6} ${x + 14} ${y})`} />;
      })}
    </g>
  </g>
);

/* ---------------- facade clutter ---------------- */

const WinAC: React.FC<{ x: number; y: number; f: number }> = ({ x, y, f }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-30} y={-20} width={60} height={40} rx={4} fill="#D8DCD8" stroke={INK} strokeWidth={3} />
    {[0, 1, 2, 3].map((i) => <line key={i} x1={-22} y1={-12 + i * 8} x2={10} y2={-12 + i * 8} stroke="#8A9090" strokeWidth={2} />)}
    <ellipse cx={-8} cy={30 + ((f * 2) % 40)} rx={2} ry={4} fill="#9AC8E8" opacity={0.6} />
  </g>
);
const BladeSign: React.FC<{ x: number; y: number; text: string; c: string; f: number }> = ({ x, y, text, c, f }) => (
  <g transform={`translate(${x} ${y}) rotate(${Math.sin(f / 40) * 1.5} 0 -10)`}>
    <line x1={-50} y1={-10} x2={40} y2={-10} stroke={INK} strokeWidth={5} />
    <line x1={-30} y1={-10} x2={-30} y2={0} stroke={INK} strokeWidth={3} />
    <line x1={20} y1={-10} x2={20} y2={0} stroke={INK} strokeWidth={3} />
    <rect x={-46} y={0} width={86} height={86} rx={10} fill={c} stroke={INK} strokeWidth={4} />
    <text x={-3} y={56} textAnchor="middle" fontFamily="Montserrat, sans-serif" fontWeight={800} fontSize={34} fill="#F7EBDA">
      {text}
    </text>
  </g>
);
const FireEscape: React.FC<{ x: number; top: number; floors: number; w?: number }> = ({ x, top, floors, w = 200 }) => (
  <g>
    {Array.from({ length: floors }).map((_, i) => {
      const y = top + 150 + i * 170;
      return (
        <g key={i}>
          <rect x={x} y={y} width={w} height={8} fill="#2A2A30" />
          {Array.from({ length: 9 }).map((__, k) => <line key={k} x1={x + k * (w / 8)} y1={y} x2={x + k * (w / 8)} y2={y - 40} stroke="#2A2A30" strokeWidth={3} />)}
          <line x1={x} y1={y - 40} x2={x + w} y2={y - 40} stroke="#2A2A30" strokeWidth={4} />
          {i < floors - 1 ? <line x1={x + 20} y1={y} x2={x + w - 30} y2={y + 170} stroke="#2A2A30" strokeWidth={5} /> : null}
          {i % 2 === 0 ? <g transform={`translate(${x + w - 40} ${y})`}><rect x={-14} y={-22} width={28} height={22} fill="#C86A4A" stroke={INK} strokeWidth={2} /><circle cx={0} cy={-30} r={14} fill="#6AA65A" stroke={INK} strokeWidth={2} /></g> : null}
        </g>
      );
    })}
  </g>
);
/** A silhouette pacing in a lit window (x, y = window top left, w, h). */
const Pacer: React.FC<{ x: number; y: number; w: number; h: number; f: number; seed: number }> = ({ x, y, w, h, f, seed }) => {
  const px = x + w * 0.5 + Math.sin(f / (60 + seed * 7) + seed) * w * 0.32;
  return (
    <g>
      <circle cx={px} cy={y + h * 0.42} r={h * 0.14} fill="#2A2028" opacity={0.55} />
      <rect x={px - h * 0.16} y={y + h * 0.56} width={h * 0.32} height={h * 0.5} rx={h * 0.08} fill="#2A2028" opacity={0.55} />
    </g>
  );
};

/** Facade clutter: window ACs, hanging blade signs, fire escapes on the brick buildings, people in windows. */
export const Facades: React.FC<{ f: number }> = ({ f }) => (
  <g>
    {ROW.map((b, i) => {
      const top = GROUND2 - b.h;
      if (b.kind === 'alley') return null;
      return (
        <g key={i}>
          {b.kind === 'brick' ? <FireEscape x={b.x + 30} top={top} floors={Math.floor((b.h - 420) / 170)} w={150} /> : null}
          {b.kind === 'shop' ? <WinAC x={b.x + 40 + ((b.w - 120) / 3) * (i % 3) + 50} y={top + 40 + ((b.h - 330 - 120 - 40) / 3) * 1 - 30} f={f + i * 9} /> : null}
          {b.kind === 'shop' && i % 2 === 0 ? <WinAC x={b.x + b.w - 120} y={top + 140} f={f + i * 5} /> : null}
          {b.kind === 'shop' ? (
            <Pacer x={b.x + 40 + ((b.w - 120) / 3 + 20) * ((i + 1) % 3)} y={top + 40} w={(b.w - 120) / 3} h={((b.h - 330 - 120) / 3) - 50} f={f} seed={i} />
          ) : null}
        </g>
      );
    })}
    <BladeSign x={706} y={GROUND2 - 470} text="☕" c="#2F5A4A" f={f} />
    <BladeSign x={1346} y={GROUND2 - 480} text="B" c="#5A3A5A" f={f + 30} />
    <BladeSign x={2226} y={GROUND2 - 470} text="24" c="#3E6AA8" f={f + 60} />
    <BladeSign x={2906} y={GROUND2 - 480} text="麺" c="#8A2A2A" f={f + 90} />
  </g>
);

/* ---------------- street life ---------------- */

/** Puddles, manholes, cracks, leaves on the sidewalk and road. */
export const GroundDetail: React.FC<{ f: number; wet?: boolean }> = ({ f, wet }) => (
  <g>
    {Array.from({ length: 14 }).map((_, i) => (
      <path key={'cr' + i} d={`M${-400 + i * 330} ${GROUND2 + 20} l20 12 l-8 14 l24 10`} fill="none" stroke="#B8A890" strokeWidth={2} />
    ))}
    {Array.from({ length: 30 }).map((_, i) => (
      <ellipse key={'lf' + i} cx={-400 + h1(i + 300) * 4400} cy={GROUND2 + 10 + h1(i + 301) * 70} rx={7} ry={4} fill={['#E2A93A', '#C8643C', '#8AB45A'][i % 3]} transform={`rotate(${h1(i) * 180} ${-400 + h1(i + 300) * 4400} ${GROUND2 + 10 + h1(i + 301) * 70})`} opacity={0.85} />
    ))}
    {[200, 1500, 2700].map((x, i) => (
      <g key={'mh' + i}>
        <ellipse cx={x} cy={CURB + 110} rx={70} ry={16} fill="#4A4A52" stroke={INK} strokeWidth={3} />
        <ellipse cx={x} cy={CURB + 110} rx={56} ry={11} fill="none" stroke="#3A3A42" strokeWidth={3} />
        {i === 1 ? [0, 1, 2].map((k) => { const t = ((f + k * 30) % 90) / 90; return <circle key={k} cx={x + Math.sin(t * 6 + k) * 14} cy={CURB + 100 - t * 160} r={12 + t * 26} fill="#F2F0EA" opacity={0.35 * (1 - t)} />; }) : null}
      </g>
    ))}
    {(wet ? [300, 900, 1700, 2400, 3100] : [1100, 2600]).map((x, i) => (
      <g key={'pd' + i}>
        <ellipse cx={x} cy={GROUND2 + 50} rx={90} ry={12} fill="#9AB8D0" opacity={0.55} />
        <ellipse cx={x - 20} cy={GROUND2 + 47} rx={40} ry={4} fill="#FFFFFF" opacity={0.35} />
      </g>
    ))}
    {/* curb drain + bollards */}
    {[600, 2100, 3300].map((x) => <rect key={'dr' + x} x={x} y={CURB + 2} width={70} height={12} rx={3} fill="#2A2A30" />)}
    {[1250, 2380].map((x) => (
      <g key={'bl' + x}>
        <rect x={x - 10} y={GROUND2 - 50} width={20} height={90} rx={8} fill="#3A3A44" stroke={INK} strokeWidth={3} />
        <rect x={x - 12} y={GROUND2 - 30} width={24} height={8} fill="#E2A93A" />
      </g>
    ))}
  </g>
);

type Walker = { x0: number; dir: 1 | -1; v: number; top: string; hair: Hair2; hairC: string; hold?: 'phone' | 'bag' | 'cup' | 'paper' | 'umbrella'; s: number; seed: number };
const WALKERS: Walker[] = Array.from({ length: 12 }).map((_, i) => ({
  x0: -400 + h1(i * 11 + 1) * 4400,
  dir: (i % 2 ? 1 : -1) as 1 | -1,
  v: 0.75 + h1(i * 11 + 2) * 0.5,
  top: ['#3E8A7A', '#E2A93A', '#C8553D', '#4A6A9A', '#6A9A5A', '#8A5A9A', '#F2EEE4', '#2A2A36', '#E8643C', '#5A7AB8', '#B8704F', '#7AA65A'][i],
  hair: (['cap', 'bun', 'long', 'beanie', 'short', 'curly', 'none', 'cap', 'long', 'short', 'bun', 'beanie'] as Hair2[])[i],
  hairC: ['#7A4AC8', '#2A1A14', '#8A4A2A', '#C8403A', '#2A1A14', '#F2EEE4', '#000', '#E2A93A', '#3A2418', '#5A3A2A', '#1A1A1A', '#4A7A9A'][i],
  hold: (['phone', 'bag', undefined, 'cup', 'paper', undefined, 'phone', undefined, 'bag', 'cup', undefined, 'umbrella'] as Walker['hold'][])[i],
  s: 0.88 + h1(i * 11 + 3) * 0.16,
  seed: 100 + i,
}));
/**
 * Background crowd: people walking both ways along the sidewalk, wrapping around the world [x0, x1].
 * n limits how many; skip removes people near a point (keep the hero clear).
 */
export const Crowd: React.FC<{ f: number; n?: number; x0?: number; x1?: number; keep?: [number, number]; umbrellas?: boolean; react?: number }> = ({ f, n = 8, x0 = -400, x1 = 4000, keep, umbrellas, react }) => (
  <g>
    {WALKERS.slice(0, n).map((w, i) => {
      const span = x1 - x0;
      const raw = w.x0 + w.dir * 4.7 * w.v * w.s * f;
      const x = (((raw - x0) % span) + span) % span + x0;
      if (keep && Math.abs(x - keep[0]) < keep[1]) return null;
      const stop = react !== undefined && f > react;
      return (
        <Figure2D
          key={i}
          x={x}
          y={GROUND2 + 30 + (i % 3) * 10}
          s={w.s}
          f={f}
          face={stop ? 0 : w.dir}
          walk={stop ? 0 : 1}
          speed={w.v}
          top={w.top}
          hair={w.hair}
          hairC={w.hairC}
          hold={umbrellas && i % 3 === 0 ? 'umbrella' : w.hold ?? 'none'}
          holdC={['#C8403A', '#3E6AA8', '#F2C84A'][i % 3]}
          seed={w.seed}
          expr={stop ? 'shocked' : 'neutral'}
          look={stop ? [0, -1] : [0, 0]}
        />
      );
    })}
  </g>
);

/** Cars parked along the curb (static). */
export const ParkedCars: React.FC<{ xs?: number[] }> = ({ xs = [-720, 1180, 2600, 3560] }) => (
  <g>
    {xs.map((x, i) => (
      <Car2D key={i} x={x} y={CURB + 92} f={0} c={['#C8553D', '#4A7A9A', '#E8E0D0', '#3E8A7A'][i % 4]} kind={i === 2 ? 'van' : 'sedan'} dir={i % 2 ? -1 : 1} />
    ))}
  </g>
);

/* ---------------- sky life + light ---------------- */

/** A flock of birds crossing the sky (screen space). */
export const Flock: React.FC<{ f: number; n?: number; y?: number; seed?: number; speed?: number }> = ({ f, n = 9, y = 160, seed = 1, speed = 2 }) => (
  <g>
    {Array.from({ length: n }).map((_, i) => {
      const x = ((f * speed + h1(i + seed) * 300 + i * 46) % 2400) - 240;
      const yy = y + h1(i + seed + 9) * 90 + Math.sin(f / 14 + i) * 6;
      const flap = Math.sin(f * 0.5 + i) * 7;
      return <path key={i} d={`M${x - 14} ${yy - flap} Q${x - 6} ${yy - 4} ${x} ${yy} Q${x + 6} ${yy - 4} ${x + 14} ${yy - flap}`} fill="none" stroke="#2A2A36" strokeWidth={3} strokeLinecap="round" />;
    })}
  </g>
);

/** Long soft shadows from the buildings across the street (world space, over the ground). */
export const StreetShadows: React.FC<{ o?: number }> = ({ o = 0.16 }) => (
  <g opacity={o}>
    {ROW.filter((b) => b.kind !== 'alley').map((b, i) => (
      <path key={i} d={`M${b.x + b.w * 0.2} ${GROUND2 + 2} L${b.x + b.w} ${GROUND2 + 2} L${b.x + b.w - 160} ${CURB + 200} L${b.x + b.w * 0.2 - 160} ${CURB + 200} Z`} fill="#1A1430" />
    ))}
  </g>
);

/**
 * Near foreground, in SCREEN space (draw it in a blurred layer): soft leafy branches hanging into
 * the top corners, a post drifting past, and sometimes a passer-by right by the lens.
 * Gives street shots depth. seed varies the layout per shot.
 */
export const Near: React.FC<{ f: number; seed?: number; people?: boolean }> = ({ f, seed = 1, people = true }) => {
  const left = seed % 2 === 0;
  const postX = ((seed * 733 - f * 2.2) % 2800 + 2800) % 2800 - 400;
  return (
    <g>
      {/* branch into a top corner */}
      <g transform={`translate(${left ? -60 : 1980} -40) scale(${left ? 1 : -1} 1) rotate(${Math.sin(f / 45 + seed) * 2.5})`}>
        <path d="M0 0 Q220 60 420 40" fill="none" stroke="#2E3A28" strokeWidth={26} strokeLinecap="round" />
        {Array.from({ length: 16 }).map((_, k) => {
          const x = 40 + k * 26 + Math.sin(k) * 10;
          const y = 30 + Math.sin(k * 1.7) * 40 + (k % 3) * 24;
          return <ellipse key={k} cx={x} cy={y} rx={70 - k * 2} ry={30} fill={k % 2 ? '#2F4A2A' : '#3E5E34'} transform={`rotate(${k * 23 + Math.sin(f / 30 + k) * 6} ${x} ${y})`} />;
        })}
      </g>
      {/* a post sliding past */}
      <rect x={postX} y={-40} width={70} height={1200} rx={10} fill="#22222C" opacity={0.9} />
      {people ? (() => {
        const x = ((f * 7 + seed * 1100) % 3400) - 700;
        return <Figure2D x={x} y={1460} s={2.4} f={f} face={1} walk={1} speed={1.1} top="#3A3A48" hair="short" hairC="#1A1A1A" seed={seed + 300} />;
      })() : null}
    </g>
  );
};
