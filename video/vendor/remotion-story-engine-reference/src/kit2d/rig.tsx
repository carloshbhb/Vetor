import React from 'react';

/**
 * 2D character rig (Ep 5 on). Every character is a black ball head with white features (story-channel
 * style) on a stick body with clothes. Vee is the same rig with his locked hair, cowlick and yellow collar.
 * Units are px at s = 1; (x, y) is the point between the feet on the ground.
 */

export const INK = '#17121C';
export const FACE = '#17121C';
export const WHITE = '#FFFFFF';

export type Expr2 = 'neutral' | 'happy' | 'shocked' | 'scared' | 'thinking' | 'smug' | 'sad' | 'sleepy';
export type Hair2 = 'none' | 'short' | 'bun' | 'cap' | 'long' | 'curly' | 'beanie' | 'vee';
export type Hold2 = 'none' | 'cup' | 'phone' | 'bag' | 'paper' | 'umbrella';

export type FigureProps = {
  x: number;
  y: number;
  s?: number;
  /** 1 faces right, -1 faces left, 0 faces camera. */
  face?: -1 | 0 | 1;
  /** Frame clock for the cycles. */
  f: number;
  /** Walk amount 0..1 (0 = standing). Phase comes from f * speed. */
  walk?: number;
  speed?: number;
  phase?: number;
  sit?: boolean;
  expr?: Expr2;
  /** Mouth flapping (talking) 0..1 */
  talk?: number;
  /** Eye direction -1..1 */
  look?: [number, number];
  /** Head tilt in degrees */
  tilt?: number;
  /** Lean of the whole body in degrees (anticipation, settle) */
  lean?: number;
  /** Vertical squash 0.8..1.2 (impacts, jumps) */
  squash?: number;
  top?: string;
  bottom?: string;
  shoe?: string;
  hair?: Hair2;
  hairC?: string;
  hold?: Hold2;
  holdC?: string;
  /** Raise an arm (wave/point) 0..1 */
  wave?: number;
  /** Hands up in shock 0..1 */
  handsUp?: number;
  seed?: number;
  /** Body height multiplier (kids < 1, tall > 1) */
  tall?: number;
  /** Head size multiplier (Vee is 1.35) */
  head?: number;
};

const rad = (d: number) => (d * Math.PI) / 180;
/** Endpoint of a limb segment from (x, y) at angle a (deg, 0 = straight down) and length l. */
const seg = (x: number, y: number, a: number, l: number): [number, number] => [x + Math.sin(rad(a)) * l, y + Math.cos(rad(a)) * l];

/** Outlined limb: ink stroke under a colored stroke. */
const Limb: React.FC<{ pts: [number, number][]; c: string; w: number }> = ({ pts, c, w }) => {
  const d = 'M' + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' L');
  return (
    <>
      <path d={d} fill="none" stroke={INK} strokeWidth={w + 6} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
};

/** Vee's hair cap: top arc of the head closed by a zigzag fringe. r = head radius. */
const veeHair = (r: number, shift = 0) => {
  const R = r * 1.045;
  const pts: string[] = [];
  const n = 11;
  for (let i = 0; i <= n; i++) {
    const x = R - (i / n) * 2 * R;
    const edge = Math.sqrt(Math.max(0, R * R - x * x));
    const yUp = -Math.min(edge, r * 0.73) + r * 0.2;
    const y = i % 2 ? yUp + r * 0.32 : yUp;
    pts.push(`${(x + shift * (1 - Math.abs(x) / R)).toFixed(1)} ${(i === 0 || i === n ? -r * 0.05 : y).toFixed(1)}`);
  }
  return `M${-R} ${-r * 0.05} A${R} ${R} 0 0 1 ${R} ${-r * 0.05} L${pts.join(' L')} Z`;
};

/** The head: black ball, white features, hair. Centered at 0,0, radius r. */
export const Head2D: React.FC<{ r: number; f: number; expr?: Expr2; talk?: number; look?: [number, number]; facing?: number; hair?: Hair2; hairC?: string; seed?: number }> = ({
  r,
  f,
  expr = 'neutral',
  talk = 0,
  look = [0, 0],
  facing = 0,
  hair = 'none',
  hairC = '#3A2A22',
  seed = 0,
}) => {
  const blink = (f + seed * 37) % 113 < 4 && expr !== 'shocked';
  const fx = facing * r * 0.28 + look[0] * r * 0.12;
  const fy = look[1] * r * 0.08;
  const ew = r * (expr === 'shocked' ? 0.2 : 0.16);
  const eh = r * (expr === 'shocked' ? 0.26 : expr === 'sleepy' ? 0.08 : 0.21);
  const gap = r * 0.36 * (1 - Math.abs(facing) * 0.25);
  const pupil = ew * 0.55;
  const browY = -r * (expr === 'shocked' || expr === 'scared' ? 0.5 : expr === 'sad' ? 0.4 : 0.42);
  const browT = expr === 'scared' || expr === 'sad' ? r * 0.08 : expr === 'smug' ? -r * 0.06 : 0;
  const browRaise = expr === 'thinking' ? r * 0.12 : 0;
  const lw = Math.max(3, r * 0.07);
  // mouth
  const mo = talk > 0 ? Math.abs(Math.sin(f * 0.9 + seed)) * talk : 0;
  const mx = fx * 0.9;
  const my = r * 0.36 + fy;
  let mouth: React.ReactNode;
  if (expr === 'shocked') mouth = <ellipse cx={mx} cy={my} rx={r * 0.11} ry={r * 0.15} fill={WHITE} />;
  else if (mo > 0.15) mouth = <ellipse cx={mx} cy={my} rx={r * 0.13} ry={r * (0.04 + mo * 0.1)} fill={WHITE} />;
  else if (expr === 'happy') mouth = <path d={`M${mx - r * 0.2} ${my - r * 0.04} Q${mx} ${my + r * 0.2} ${mx + r * 0.2} ${my - r * 0.04}`} fill="none" stroke={WHITE} strokeWidth={lw} strokeLinecap="round" />;
  else if (expr === 'scared' || expr === 'sad') mouth = <path d={`M${mx - r * 0.16} ${my + r * 0.06} Q${mx} ${my - r * 0.08} ${mx + r * 0.16} ${my + r * 0.06}`} fill="none" stroke={WHITE} strokeWidth={lw} strokeLinecap="round" />;
  else if (expr === 'smug') mouth = <path d={`M${mx - r * 0.14} ${my} Q${mx + r * 0.05} ${my + r * 0.1} ${mx + r * 0.2} ${my - r * 0.06}`} fill="none" stroke={WHITE} strokeWidth={lw} strokeLinecap="round" />;
  else mouth = <path d={`M${mx - r * 0.12} ${my} L${mx + r * 0.12} ${my}`} stroke={WHITE} strokeWidth={lw} strokeLinecap="round" />;
  const eye = (cx: number, side: number) => {
    if (blink || expr === 'sleepy') return <path key={side} d={`M${cx - ew} ${fy - r * 0.05} Q${cx} ${fy + r * 0.04} ${cx + ew} ${fy - r * 0.05}`} fill="none" stroke={WHITE} strokeWidth={lw} strokeLinecap="round" />;
    if (expr === 'happy') return <path key={side} d={`M${cx - ew} ${fy} Q${cx} ${fy - eh * 1.1} ${cx + ew} ${fy}`} fill="none" stroke={WHITE} strokeWidth={lw} strokeLinecap="round" />;
    return (
      <g key={side}>
        <ellipse cx={cx} cy={fy - r * 0.04} rx={ew} ry={eh} fill={WHITE} />
        <circle cx={cx + look[0] * ew * 0.45 + facing * ew * 0.3} cy={fy - r * 0.02 + look[1] * eh * 0.4} r={pupil} fill={INK} />
        <circle cx={cx + look[0] * ew * 0.45 + facing * ew * 0.3 + pupil * 0.35} cy={fy - r * 0.02 + look[1] * eh * 0.4 - pupil * 0.4} r={pupil * 0.3} fill={WHITE} />
      </g>
    );
  };
  const brow = (cx: number, side: number) => (
    <path key={'b' + side} d={`M${cx - ew * 1.1} ${browY + fy + browT * side * -1 - (side > 0 ? browRaise : 0)} L${cx + ew * 1.1} ${browY + fy - browT * side * -1 - (side > 0 ? browRaise * 1.4 : 0)}`} stroke={WHITE} strokeWidth={lw} strokeLinecap="round" />
  );
  const back = hair === 'long' ? <path d={`M${-r * 1.02} ${-r * 0.2} Q${-r * 1.15} ${r * 0.9} ${-r * 0.7} ${r * 1.05} L${r * 0.7} ${r * 1.05} Q${r * 1.15} ${r * 0.9} ${r * 1.02} ${-r * 0.2} Z`} fill={hairC} stroke={INK} strokeWidth={lw} /> : null;
  return (
    <g>
      {back}
      {hair === 'bun' ? <circle cx={-facing * r * 0.5} cy={-r * 0.95} r={r * 0.36} fill={hairC} stroke={INK} strokeWidth={lw} /> : null}
      {hair === 'vee' ? (
        <>
          <polygon points={`${-r * 0.96},${-r * 0.2} ${-r * 1.2},${r * 0.12} ${-r * 0.96},${r * 0.26}`} fill={hairC} stroke={INK} strokeWidth={lw * 0.8} strokeLinejoin="round" />
          <polygon points={`${r * 0.96},${-r * 0.2} ${r * 1.2},${r * 0.12} ${r * 0.96},${r * 0.26}`} fill={hairC} stroke={INK} strokeWidth={lw * 0.8} strokeLinejoin="round" />
        </>
      ) : null}
      {/* the ball */}
      <circle cx={0} cy={0} r={r} fill={FACE} stroke={INK} strokeWidth={lw} />
      <path d={`M${r * 0.55} ${-r * 0.75} A${r} ${r} 0 0 1 ${r * 0.3} ${r * 0.95} A${r * 1.2} ${r * 1.2} 0 0 0 ${r * 0.55} ${-r * 0.75}`} fill="#000000" opacity={0.35} />
      <ellipse cx={-r * 0.4} cy={-r * 0.5} rx={r * 0.28} ry={r * 0.16} fill="#FFFFFF" opacity={0.08} transform={`rotate(-30 ${-r * 0.4} ${-r * 0.5})`} />
      {/* hair on top */}
      {hair === 'short' ? <path d={`M${-r * 0.98} ${-r * 0.1} A${r} ${r} 0 0 1 ${r * 0.98} ${-r * 0.1} Q${r * 0.4} ${-r * 0.5} ${-r * 0.2} ${-r * 0.38} Q${-r * 0.7} ${-r * 0.3} ${-r * 0.98} ${-r * 0.1} Z`} fill={hairC} stroke={INK} strokeWidth={lw} strokeLinejoin="round" /> : null}
      {hair === 'curly' ? Array.from({ length: 9 }).map((_, i) => <circle key={i} cx={Math.cos(Math.PI + (i / 8) * Math.PI) * r * 0.85} cy={Math.sin(Math.PI + (i / 8) * Math.PI) * r * 0.85} r={r * 0.28} fill={hairC} stroke={INK} strokeWidth={lw * 0.8} />) : null}
      {hair === 'long' || hair === 'bun' ? <path d={`M${-r * 0.99} ${0} A${r} ${r} 0 0 1 ${r * 0.99} 0 Q${r * 0.2} ${-r * 0.55} ${-r * 0.99} 0 Z`} fill={hairC} stroke={INK} strokeWidth={lw} strokeLinejoin="round" /> : null}
      {hair === 'cap' ? (
        <>
          <path d={`M${-r * 1.0} ${-r * 0.15} A${r} ${r} 0 0 1 ${r * 1.0} ${-r * 0.15} Z`} fill={hairC} stroke={INK} strokeWidth={lw} />
          <path d={`M${facing >= 0 ? 0 : -r * 1.5} ${-r * 0.2} L${facing >= 0 ? r * 1.5 : 0} ${-r * 0.2} L${facing >= 0 ? r * 1.4 : -r * 0.1} ${-r * 0.05} L${facing >= 0 ? r * 0.1 : -r * 1.4} ${-r * 0.05} Z`} fill={hairC} stroke={INK} strokeWidth={lw * 0.8} />
        </>
      ) : null}
      {hair === 'beanie' ? (
        <>
          <path d={`M${-r * 1.0} ${-r * 0.2} A${r} ${r} 0 0 1 ${r * 1.0} ${-r * 0.2} Z`} fill={hairC} stroke={INK} strokeWidth={lw} />
          <rect x={-r * 1.02} y={-r * 0.32} width={r * 2.04} height={r * 0.24} rx={r * 0.1} fill={hairC} stroke={INK} strokeWidth={lw * 0.8} />
          <circle cx={0} cy={-r * 1.08} r={r * 0.18} fill={hairC} stroke={INK} strokeWidth={lw * 0.8} />
        </>
      ) : null}
      {hair === 'vee' ? (
        <>
          <path d={veeHair(r, fx * 0.4)} fill={hairC} stroke={INK} strokeWidth={lw} strokeLinejoin="round" />
          <path d={`M${-r * 0.7} ${-r * 0.72} Q${-r * 0.3} ${-r * 0.95} ${r * 0.2} ${-r * 0.9}`} fill="none" stroke="#D0683F" strokeWidth={lw * 1.3} strokeLinecap="round" opacity={0.75} />
          {/* cowlick */}
          <path d={`M${-r * 0.03} ${-r * 1.03} C${-r * 0.05} ${-r * 1.45} ${r * 0.36} ${-r * 1.55} ${r * 0.38} ${-r * 1.26} C${r * 0.4} ${-r * 1.1} ${r * 0.2} ${-r * 1.1} ${r * 0.2} ${-r * 1.22}`} fill="none" stroke={INK} strokeWidth={r * 0.16} strokeLinecap="round" />
          <path d={`M${-r * 0.03} ${-r * 1.03} C${-r * 0.05} ${-r * 1.45} ${r * 0.36} ${-r * 1.55} ${r * 0.38} ${-r * 1.26} C${r * 0.4} ${-r * 1.1} ${r * 0.2} ${-r * 1.1} ${r * 0.2} ${-r * 1.22}`} fill="none" stroke={hairC} strokeWidth={r * 0.09} strokeLinecap="round" />
        </>
      ) : null}
      {/* features */}
      {[-1, 1].map((side) => brow(fx + side * gap, side))}
      {[-1, 1].map((side) => eye(fx + side * gap, side))}
      {mouth}
    </g>
  );
};

/** Held props, drawn at the hand. */
const Held: React.FC<{ kind: Hold2; x: number; y: number; c?: string; dir: number }> = ({ kind, x, y, c, dir }) => {
  if (kind === 'cup')
    return (
      <g transform={`translate(${x} ${y})`}>
        <path d="M-9 -26 L9 -26 L7 0 L-7 0 Z" fill={c ?? '#F3E6CF'} stroke={INK} strokeWidth={3} />
        <rect x={-10} y={-31} width={20} height={6} rx={2} fill="#6A4A3A" stroke={INK} strokeWidth={3} />
        <rect x={-8} y={-17} width={16} height={7} fill="#C8643C" />
      </g>
    );
  if (kind === 'phone')
    return (
      <g transform={`translate(${x} ${y - 6}) rotate(${dir * -15})`}>
        <rect x={-8} y={-26} width={16} height={28} rx={3} fill="#2A2A34" stroke={INK} strokeWidth={3} />
        <rect x={-5} y={-22} width={10} height={20} rx={1} fill="#8FD0FF" opacity={0.9} />
      </g>
    );
  if (kind === 'bag')
    return (
      <g transform={`translate(${x} ${y})`}>
        <path d="M-8 0 Q0 -18 8 0" fill="none" stroke={INK} strokeWidth={3} />
        <rect x={-18} y={0} width={36} height={34} rx={4} fill={c ?? '#C8955A'} stroke={INK} strokeWidth={3} />
      </g>
    );
  if (kind === 'paper')
    return (
      <g transform={`translate(${x} ${y - 10}) rotate(${dir * 10})`}>
        <rect x={-14} y={-20} width={28} height={36} fill="#F2EEE4" stroke={INK} strokeWidth={3} />
        {[0, 1, 2, 3].map((i) => <line key={i} x1={-9} y1={-12 + i * 7} x2={9} y2={-12 + i * 7} stroke="#9A948A" strokeWidth={2} />)}
      </g>
    );
  if (kind === 'umbrella')
    return (
      <g transform={`translate(${x} ${y})`}>
        <line x1={0} y1={0} x2={0} y2={-150} stroke={INK} strokeWidth={4} />
        <path d="M-90 -140 Q0 -230 90 -140 Q67 -152 45 -140 Q22 -152 0 -140 Q-22 -152 -45 -140 Q-67 -152 -90 -140 Z" fill={c ?? '#C8403A'} stroke={INK} strokeWidth={4} />
      </g>
    );
  return null;
};

/** A full character. */
export const Figure2D: React.FC<FigureProps> = ({
  x,
  y,
  s = 1,
  face = 1,
  f,
  walk = 0,
  speed = 1,
  phase = 0,
  sit = false,
  expr = 'neutral',
  talk = 0,
  look = [0, 0],
  tilt = 0,
  lean = 0,
  squash = 1,
  top = '#3E8A7A',
  bottom = '#2A2A36',
  shoe = '#F2EEE4',
  hair = 'none',
  hairC = '#3A2A22',
  hold = 'none',
  holdC,
  wave = 0,
  handsUp = 0,
  seed = 0,
  tall = 1,
  head = 1,
}) => {
  const dir = face === 0 ? 1 : face;
  const ph = f * 0.21 * speed + phase + seed;
  const sw = Math.sin(ph) * walk;
  const breath = Math.sin(f / 19 + seed) * 1.6;
  const bob = walk ? -Math.abs(Math.cos(ph)) * 7 * walk : breath * 0.4;
  const leg = 96 * tall;
  const thigh = leg * 0.5;
  const shin = leg * 0.5;
  const torsoH = 108 * tall;
  const hipY = sit ? -58 : -leg + bob * -1;
  const hipX = 0;
  // legs: thigh swings, knee bends on the forward-passing leg
  const legs = [0, 1].map((i) => {
    const sgn = i ? -1 : 1;
    if (sit) {
      const k = seg(hipX + sgn * 10, hipY, -90 * dir, thigh);
      const a = seg(k[0], k[1], 0, shin * 0.95);
      return [[hipX + sgn * 10, hipY], k, a] as [number, number][];
    }
    const thA = (sw * sgn) * 30 * dir;
    const kneeBend = Math.max(0, Math.sin(ph + (i ? Math.PI : 0) + 0.9)) * 45 * walk;
    const k = seg(hipX + sgn * 6, hipY, thA, thigh);
    const a = seg(k[0], k[1], thA - kneeBend * dir, shin);
    return [[hipX + sgn * 6, hipY], k, a] as [number, number][];
  });
  const shY = hipY - torsoH + 8;
  const neckY = hipY - torsoH;
  const r = 46 * head;
  const headY = neckY - r * 0.92;
  const bodyRot = lean + (walk ? Math.sin(ph * 2) * 1.2 * walk + 2.5 * walk * dir : 0);
  // arms swing opposite to legs; wave / hands up override
  const arm = (i: number) => {
    const sgn = i ? -1 : 1;
    const ux = sgn * 26;
    let up = (-sw * sgn) * 28 * dir + (walk ? 0 : Math.sin(f / 31 + i) * 3);
    let fore = up - 18 * dir - (walk ? 10 : 6);
    if (handsUp > 0) {
      up = up + (sgn * 150 - up) * handsUp;
      fore = fore + (sgn * 175 - fore) * handsUp;
    }
    if (wave > 0 && i === (dir > 0 ? 0 : 1)) {
      up = up + (sgn * 140 - up) * wave;
      fore = fore + (sgn * (165 + Math.sin(f * 0.5) * 22) - fore) * wave;
    }
    if (hold !== 'none' && i === (dir > 0 ? 0 : 1) && handsUp === 0 && wave === 0) {
      up = 18 * dir;
      fore = 110 * dir;
    }
    if (sit) {
      up = 20 * dir;
      fore = 80 * dir;
    }
    const e = seg(ux, shY, up, 46 * tall);
    const h = seg(e[0], e[1], fore, 44 * tall);
    return [[ux, shY], e, h] as [number, number][];
  };
  const arms = [arm(0), arm(1)];
  const front = dir > 0 ? 0 : 1;
  const back = 1 - front;
  const holdHand = arms[dir > 0 ? 0 : 1][2];
  return (
    <g transform={`translate(${x} ${y}) scale(${s * (2 - squash) ** 0.5} ${s * squash})`}>
      {/* contact shadow */}
      <ellipse cx={0} cy={2} rx={58 * (sit ? 1.3 : 1)} ry={9} fill="#000000" opacity={0.18} />
      <g transform={`rotate(${bodyRot} 0 ${hipY})`}>
        {/* back arm + back leg */}
        <Limb pts={legs[back]} c={bottom} w={13} />
        <circle cx={legs[back][2][0] + dir * 9} cy={legs[back][2][1] - 3} r={11} fill={shoe} stroke={INK} strokeWidth={4} />
        <Limb pts={arms[back]} c={top} w={12} />
        <circle cx={arms[back][2][0]} cy={arms[back][2][1]} r={9} fill={INK} />
        {/* torso */}
        <path
          d={`M${-30} ${hipY + 6} Q${-36} ${neckY + 30} ${-24} ${neckY + 6} Q0 ${neckY - 4} ${24} ${neckY + 6} Q${36} ${neckY + 30} ${30} ${hipY + 6} Q0 ${hipY + 14} ${-30} ${hipY + 6} Z`}
          fill={top}
          stroke={INK}
          strokeWidth={5}
          strokeLinejoin="round"
          transform={`translate(0 ${-breath * 0.3})`}
        />
        <path d={`M${dir * 8} ${neckY + 14} L${dir * 6} ${hipY}`} stroke="#000" strokeWidth={3} opacity={0.12} />
        <path d={`M${-28} ${hipY - 2} Q0 ${hipY + 6} ${28} ${hipY - 2}`} fill="none" stroke="#000" strokeWidth={4} opacity={0.15} />
        {hair === 'vee' ? (
          <g>
            {/* hoodie pocket + drawstrings */}
            <path d={`M-22 ${hipY - 8} L-18 ${hipY - 40} L18 ${hipY - 40} L22 ${hipY - 8} Z`} fill="#000" opacity={0.18} stroke={INK} strokeWidth={2} />
            <path d={`M-8 ${neckY + 10} L-9 ${neckY + 44} M8 ${neckY + 10} L9 ${neckY + 44}`} stroke="#E8C060" strokeWidth={3} strokeLinecap="round" />
            <circle cx={-9} cy={neckY + 46} r={3} fill="#E8C060" />
            <circle cx={9} cy={neckY + 46} r={3} fill="#E8C060" />
          </g>
        ) : null}
        {/* front leg */}
        <Limb pts={legs[front]} c={bottom} w={13} />
        <circle cx={legs[front][2][0] + dir * 9} cy={legs[front][2][1] - 3} r={11} fill={shoe} stroke={INK} strokeWidth={4} />
        {/* head */}
        <g transform={`translate(${dir * 3} ${headY - breath * 0.5}) rotate(${tilt + (walk ? Math.sin(ph) * 2 * walk : Math.sin(f / 47 + seed) * 1.5)})`}>
          <Head2D r={r} f={f} expr={expr} talk={talk} look={look} facing={face} hair={hair} hairC={hairC} seed={seed} />
          {hair === 'vee' ? (
            <>
              <path d={`M${-r * 0.78} ${r * 0.82} Q0 ${r * 1.02} ${r * 0.78} ${r * 0.82} Q${r * 0.86} ${r * 1.12} 0 ${r * 1.2} Q${-r * 0.86} ${r * 1.12} ${-r * 0.78} ${r * 0.82} Z`} fill="#F2B53A" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
              <path d={`M${-r * 0.5} ${r * 0.98} Q0 ${r * 1.1} ${r * 0.5} ${r * 0.98}`} fill="none" stroke="#C98A1A" strokeWidth={4} strokeLinecap="round" />
            </>
          ) : null}
        </g>
        {/* front arm on top */}
        <Limb pts={arms[front]} c={top} w={12} />
        <circle cx={arms[front][2][0]} cy={arms[front][2][1]} r={9} fill={INK} />
        {hold !== 'none' ? <Held kind={hold} x={holdHand[0]} y={holdHand[1]} c={holdC} dir={dir} /> : null}
      </g>
    </g>
  );
};

/** Vee on the rig: hoodie, locked hair, cowlick, collar, bigger head. */
export const Vee2: React.FC<Omit<FigureProps, 'hair' | 'hairC' | 'top' | 'head'> & { top?: string }> = (p) => (
  <Figure2D top="#2A2B33" bottom="#3B4150" shoe="#F1EEE8" {...p} hair="vee" hairC="#A4432A" head={1.35} />
);
