import React from 'react';
import { AbsoluteFill } from 'remotion';
import { INK } from './rig';
import { Bench2D, Bike2D, Brownstone, Car2D, Chalkboard, Glow2, GlowDefs, h1, Hydrant2D, Lamp2D, Mailbox2D, Pigeon, Planter, Shop2D, TrashCan2D, Tree2D } from './props';

/**
 * The detailed morning street set (Ep 5 look). World units are px; the sidewalk top is GROUND.
 * Draw it through <Cam2D>, which places the world under a camera (center x/y + zoom) with parallax.
 */

export const GROUND2 = 880;
export const CURB = 960;
export const WORLD_W = 3800;

export type Cam = { x: number; y: number; z: number };

/** World point to screen px for a camera (for HTML overlays like PowerBadge). */
export const toScreen = (cam: Cam, wx: number, wy: number, par = 1): [number, number] => [960 + (wx - cam.x * par) * cam.z, 540 + (wy - cam.y) * cam.z];

/** A world layer with parallax `par` (1 = moves with the street, < 1 = farther away). */
export const Layer: React.FC<{ cam: Cam; par?: number; children: React.ReactNode }> = ({ cam, par = 1, children }) => (
  <g transform={`translate(960 540) scale(${cam.z}) translate(${-cam.x * par} ${-cam.y})`}>{children}</g>
);

/** Full-frame svg. */
export const Svg: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: 'absolute', inset: 0, ...style }}>
    <GlowDefs />
    {children}
  </svg>
);

/** Sky, sun, far skyline (screen-fixed + far parallax). */
export type SkyMood = 'day' | 'night' | 'winter' | 'dusk';
const SKY: Record<SkyMood, [string, string, string]> = {
  day: ['#BFD9E2', '#F2E3C8', '#F7D8A8'],
  night: ['#0E1028', '#23264A', '#3A3456'],
  winter: ['#AFC4D6', '#D8E2EA', '#E8ECEE'],
  dusk: ['#3A2E6A', '#B0628A', '#F2A070'],
};
export const Sky: React.FC<{ cam: Cam; f: number; mood?: SkyMood }> = ({ cam, f, mood = 'day' }) => (
  <>
    <defs>
      <linearGradient id={`sky2-${mood}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={SKY[mood][0]} />
        <stop offset="0.6" stopColor={SKY[mood][1]} />
        <stop offset="1" stopColor={SKY[mood][2]} />
      </linearGradient>
    </defs>
    <rect width={1920} height={1080} fill={`url(#sky2-${mood})`} />
    {mood === 'night' ? Array.from({ length: 70 }).map((_, i) => <circle key={'st' + i} cx={h1(i) * 1920} cy={h1(i + 70) * 600} r={1 + h1(i + 140) * 2} fill="#FFFFFF" opacity={0.3 + 0.5 * Math.abs(Math.sin(f / 20 + i))} />) : null}
    {/* clouds drifting */}
    {(mood === 'night' ? [] : [0, 1, 2, 3]).map((i) => {
      const cx = ((i * 640 + f * (0.3 + i * 0.1)) % 2600) - 300;
      return (
        <g key={i} opacity={0.85} transform={`translate(${cx} ${110 + i * 46})`}>
          <ellipse cx={0} cy={0} rx={120} ry={30} fill="#FFFFFF" opacity={0.7} />
          <ellipse cx={60} cy={-18} rx={70} ry={30} fill="#FFFFFF" opacity={0.7} />
          <ellipse cx={-50} cy={-10} rx={60} ry={22} fill="#FFFFFF" opacity={0.7} />
        </g>
      );
    })}
    <Layer cam={cam} par={0.35}>
      {Array.from({ length: 34 }).map((_, i) => {
        const w = 120 + h1(i) * 140;
        const h = 260 + h1(i + 9) * 380;
        const x = -1200 + i * 170;
        return (
          <g key={i}>
            <rect x={x} y={GROUND2 - h} width={w} height={h} fill={mood === 'night' ? '#2A2C50' : mood === 'dusk' ? '#6A4A7A' : '#D8C8B8'} opacity={0.9} />
            {Array.from({ length: Math.floor(h / 60) }).map((__, r) => (
              <rect key={r} x={x + 14} y={GROUND2 - h + 20 + r * 60} width={w - 28} height={14} fill={mood === 'night' || mood === 'dusk' ? (h1(i * 7 + r) > 0.5 ? '#F7D58A' : '#3A3C60') : '#E8DCCC'} opacity={0.8} />
            ))}
          </g>
        );
      })}
    </Layer>
    <Layer cam={cam} par={0.6}>
      {Array.from({ length: 30 }).map((_, i) => {
        const w = 160 + h1(i + 3) * 160;
        const h = 360 + h1(i + 19) * 300;
        const x = -1400 + i * 210;
        return <rect key={i} x={x} y={GROUND2 - h} width={w} height={h} fill={mood === 'night' ? '#1E2040' : mood === 'dusk' ? '#5A3A60' : '#C9B4A2'} stroke={mood === 'night' ? '#2A2C50' : '#B8A290'} strokeWidth={3} />;
      })}
    </Layer>
  </>
);

/** Ground: sidewalk with tiles, curb, road with markings. */
export const Ground2: React.FC = () => (
  <g>
    <rect x={-2000} y={GROUND2} width={WORLD_W + 4000} height={CURB - GROUND2} fill="#E4D6BE" />
    {Array.from({ length: 90 }).map((_, i) => (
      <line key={i} x1={-2000 + i * 90} y1={GROUND2} x2={-2000 + i * 90 - 30} y2={CURB} stroke="#CDBEA4" strokeWidth={3} />
    ))}
    <line x1={-2000} y1={GROUND2 + 40} x2={WORLD_W + 2000} y2={GROUND2 + 40} stroke="#CDBEA4" strokeWidth={2} />
    <rect x={-2000} y={CURB} width={WORLD_W + 4000} height={16} fill="#B8AA94" stroke={INK} strokeWidth={3} />
    <rect x={-2000} y={CURB + 16} width={WORLD_W + 4000} height={600} fill="#5A5A62" />
    <rect x={-2000} y={CURB + 16} width={WORLD_W + 4000} height={30} fill="#000" opacity={0.15} />
    {Array.from({ length: 40 }).map((_, i) => (
      <rect key={i} x={-2000 + i * 200} y={CURB + 190} width={110} height={10} fill="#E8E0C8" opacity={0.85} />
    ))}
  </g>
);

/** The row of buildings, with life (cat, steam, lights). */
export const Buildings: React.FC<{ f: number }> = ({ f }) => (
  <g>
    <Brownstone x={-500} w={520} h={1020} ground={GROUND2} f={f} num="12" />
    <Shop2D x={20} w={700} h={980} ground={GROUND2} wall="#E7D2B4" sign="SUNNY CRUMB BAKERY" signBg="#2F5A4A" awning={['#E8643C', '#F7EBDA']} kind="bakery" f={f} neon="FRESH" hours="OPEN 6-6" seed={1} catAt={1} floors={3} />
    <Shop2D x={720} w={640} h={1060} ground={GROUND2} wall="#9AB0B8" trim="#F2EEE4" sign="PAGE & PINE" signBg="#5A3A5A" awning={['#5A3A5A', '#F2E6CF']} kind="books" f={f} hours="BOOKS" seed={2} floors={4} />
    {/* alley gap with a back wall */}
    <rect x={1360} y={GROUND2 - 900} width={220} height={900} fill="#8A7A6A" stroke={INK} strokeWidth={4} />
    <rect x={1360} y={GROUND2 - 900} width={220} height={900} fill="#000" opacity={0.25} />
    <path d={`M1380 ${GROUND2 - 600} L1560 ${GROUND2 - 600} M1380 ${GROUND2 - 420} L1560 ${GROUND2 - 420}`} stroke="#4A4040" strokeWidth={8} />
    {Array.from({ length: 8 }).map((_, i) => (
      <path key={i} d={`M${1380 + i * 24} ${GROUND2 - 600} q12 ${20 + (i % 3) * 8} 24 0`} fill={['#E8643C', '#F2EEE4', '#4A7A9A', '#F2C84A'][i % 4]} stroke={INK} strokeWidth={2} transform={`rotate(${Math.sin(f / 20 + i) * 3} ${1392 + i * 24} ${GROUND2 - 600})`} />
    ))}
    <Shop2D x={1580} w={660} h={1000} ground={GROUND2} wall="#E8C4A8" sign="BUBBLE & SPIN" signBg="#3E6AA8" awning={['#3E6AA8', '#F2EEE4']} kind="laundry" f={f} lights={false} hours="24 HRS" seed={3} floors={3} />
    <Shop2D x={2240} w={680} h={1080} ground={GROUND2} wall="#C8B090" sign="LUCKY NOODLE" signBg="#8A2A2A" signC="#F2C84A" kind="noodles" f={f} neon="OPEN" seed={4} floors={4} />
    <Brownstone x={2920} w={560} h={1000} ground={GROUND2} f={f} num="48" brick="#A8604A" />
    <Shop2D x={3480} w={620} h={940} ground={GROUND2} wall="#DCCFB0" sign="GREEN THUMB" signBg="#3E6A4A" awning={['#6AA65A', '#F7EBDA']} kind="plants" f={f} seed={5} floors={3} />
  </g>
);

/** Sidewalk props in front of the buildings. */
export const StreetProps: React.FC<{ f: number; night?: boolean }> = ({ f, night = false }) => (
  <g>
    <Planter x={70} y={GROUND2 + 10} f={f} s={0.8} seed={1} />
    <Chalkboard x={560} y={GROUND2 + 14} lines={['TODAY', 'cinnamon', 'swirl  3.5']} />
    <Lamp2D x={800} y={GROUND2 + 40} dir={1} on={night} />
    <Bike2D x={1230} y={GROUND2 + 40} c="#E2A93A" />
    <Tree2D x={1470} y={GROUND2 + 40} f={f} seed={2} />
    <Bench2D x={1760} y={GROUND2 + 44} />
    <TrashCan2D x={1990} y={GROUND2 + 44} />
    <Mailbox2D x={2200} y={GROUND2 + 44} />
    <Lamp2D x={2440} y={GROUND2 + 40} dir={-1} on={night} />
    <Hydrant2D x={2760} y={GROUND2 + 46} />
    <Tree2D x={3060} y={GROUND2 + 40} f={f} seed={5} s={0.95} c1="#6A9A4A" c2="#8AB45A" />
    <Planter x={3440} y={GROUND2 + 10} f={f} s={0.8} seed={3} pot="#5A7A9A" />
  </g>
);

/** Sun bloom and soft rays over everything (screen-space). */
export const SunLight: React.FC<{ f: number; x?: number; y?: number; o?: number }> = ({ f, x = 1750, y = 120, o = 1 }) => (
  <>
    <defs>
      <radialGradient id="sunbloom">
        <stop offset="0" stopColor="#FFF6E0" stopOpacity={0.95} />
        <stop offset="0.25" stopColor="#FFE8B8" stopOpacity={0.55} />
        <stop offset="1" stopColor="#FFE0A0" stopOpacity={0} />
      </radialGradient>
      <linearGradient id="ray" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FFF4D8" stopOpacity={0.35} />
        <stop offset="1" stopColor="#FFF4D8" stopOpacity={0} />
      </linearGradient>
    </defs>
    <g style={{ mixBlendMode: 'screen' }} opacity={o}>
      <circle cx={x} cy={y} r={900} fill="url(#sunbloom)" />
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={`M${x} ${y} L${x - 700 - i * 240} 1200 L${x - 560 - i * 240} 1200 Z`} fill="url(#ray)" opacity={0.25 + 0.1 * Math.sin(f / 40 + i)} />
      ))}
    </g>
  </>
);

/** Falling leaves across the frame (screen-space, sharp). */
export const Leaves: React.FC<{ f: number; n?: number }> = ({ f, n = 14 }) => (
  <g>
    {Array.from({ length: n }).map((_, i) => {
      const t = (f * (0.8 + h1(i) * 0.6) + h1(i + 3) * 1200) % 1300;
      const x = 1920 - ((h1(i + 8) * 2200 + t * 1.1) % 2300) + 200;
      const y = -60 + t * 0.95 + Math.sin(t / 40 + i) * 30;
      return (
        <ellipse key={i} cx={x} cy={y} rx={10} ry={5} fill={['#E2A93A', '#C8643C', '#8AB45A'][i % 3]} stroke={INK} strokeWidth={1.5} transform={`rotate(${t * 2 + i * 40} ${x} ${y})`} opacity={0.9} />
      );
    })}
  </g>
);

/** Warm film grade, vignette and grain for 2D shots. */
export const Grade2: React.FC<{ f: number; warm?: number }> = ({ f, warm = 1 }) => (
  <>
    <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(255,226,170,${0.12 * warm}), rgba(255,255,255,0) 50%, rgba(60,40,60,${0.16 * warm}))`, mixBlendMode: 'soft-light' }} />
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 58%, rgba(30,15,20,0.30) 100%)' }} />
    <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, opacity: 0.05, mixBlendMode: 'overlay' }}>
      <filter id="g2s">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={f % 9} />
      </filter>
      <rect width="100%" height="100%" filter="url(#g2s)" />
    </svg>
  </>
);

export { Car2D, Pigeon, Glow2 };
