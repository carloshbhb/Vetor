import React from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame } from 'remotion';
import { Easing, interpolate } from 'remotion';
import { pop } from '../kit/anim';
import { PowerBadge } from '../three/StoryShot';
import { loadFonts3D } from '../three/fonts';
import { Figure2D, FigureProps, Vee2 } from '../kit2d/rig';
import { Buildings, Cam, Car2D, Grade2, Ground2, GROUND2, CURB, Layer, Leaves, Pigeon, Sky, StreetProps, SunLight, Svg, toScreen } from '../kit2d/street';

/**
 * Ep 5 quality test: the detailed 2D street. Three shots: a wide pan full of life, Vee walks in and
 * reacts, and a close-up with the background out of focus and a premise badge over a stranger.
 */

const ease = (f: number, a: number, b: number, from: number, to: number) =>
  interpolate(f, [a, b], [from, to], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Walkers: start x, direction, speed, look. x(f) = x0 + dir * 4.7 * speed * s * f. */
type Walker = Omit<FigureProps, 'x' | 'y' | 'f' | 'face' | 'walk'> & { x0: number; dir: 1 | -1; v?: number; yo?: number };
const STEP = 4.7;
const walkerX = (w: Walker, f: number) => w.x0 + w.dir * STEP * (w.v ?? 1) * (w.s ?? 1) * f;

const WALKERS: Walker[] = [
  { x0: 600, dir: 1, v: 1, top: '#3E8A7A', hair: 'cap', hairC: '#7A4AC8', hold: 'phone', seed: 1 },
  { x0: 2900, dir: -1, v: 0.9, top: '#E2A93A', bottom: '#4A3A30', hair: 'bun', hairC: '#2A1A14', hold: 'bag', holdC: '#C8955A', seed: 2 },
  { x0: 1100, dir: 1, v: 1.15, top: '#C8553D', hair: 'long', hairC: '#8A4A2A', seed: 3, s: 0.98 },
  { x0: 3300, dir: -1, v: 1, top: '#4A6A9A', hair: 'beanie', hairC: '#C8403A', hold: 'cup', seed: 4 },
  { x0: 2100, dir: 1, v: 0.8, top: '#6A9A5A', hair: 'short', hairC: '#2A1A14', hold: 'paper', seed: 5, tall: 0.72, s: 0.95 },
  { x0: 3700, dir: -1, v: 1.1, top: '#F2EEE4', bottom: '#3A3A48', hair: 'curly', hairC: '#F2EEE4', seed: 6 },
];

/** People who stay put: bench sitters, a chat at the bakery, someone at the door. */
const Locals: React.FC<{ f: number }> = ({ f }) => (
  <>
    <Figure2D x={1700} y={GROUND2 + 40} f={f} face={1} sit top="#F2EEE4" bottom="#3A3A48" hair="curly" hairC="#F2EEE4" hold="cup" expr="happy" seed={11} talk={f % 160 < 70 ? 0.8 : 0} />
    <Figure2D x={1830} y={GROUND2 + 40} f={f} face={-1} sit top="#E2A93A" bottom="#2A2A36" hair="short" hairC="#3A2A22" expr={f % 160 >= 70 ? 'happy' : 'neutral'} seed={12} talk={f % 160 >= 80 && f % 160 < 140 ? 0.8 : 0} />
    <Figure2D x={340} y={GROUND2 + 30} f={f} face={1} top="#8A5A9A" hair="long" hairC="#2A1A14" hold="bag" holdC="#E8E0D0" seed={13} expr="happy" talk={f % 120 < 60 ? 0.7 : 0} />
    <Figure2D x={450} y={GROUND2 + 30} f={f} face={-1} top="#3E6AA8" hair="cap" hairC="#E2A93A" seed={14} expr="happy" talk={f % 120 >= 60 ? 0.7 : 0} />
    <Figure2D x={2620} y={GROUND2 + 26} f={f} face={-1} top="#2A2A36" hair="beanie" hairC="#4A7A9A" hold="phone" seed={15} tilt={-6} look={[0.2, 0.6]} />
  </>
);

const Pigeons: React.FC<{ f: number; flyAt?: number }> = ({ f, flyAt }) => (
  <>
    <Pigeon x={900} y={GROUND2 + 60} f={f} seed={1} fly={flyAt} dir={-1} />
    <Pigeon x={960} y={GROUND2 + 64} f={f} seed={2} fly={flyAt === undefined ? undefined : flyAt + 4} />
    <Pigeon x={1010} y={GROUND2 + 58} f={f} seed={3} dir={-1} fly={flyAt === undefined ? undefined : flyAt + 9} />
    {/* pigeons on the bakery sign */}
    <Pigeon x={200} y={GROUND2 - 440} f={f} seed={4} s={0.8} />
    <Pigeon x={250} y={GROUND2 - 440} f={f} seed={5} s={0.8} dir={-1} />
  </>
);

const Cars: React.FC<{ f: number }> = ({ f }) => (
  <>
    <Car2D x={-400 + f * 15} y={CURB + 160} f={f} c="#3E6AA8" />
    <Car2D x={4200 - (f - 40) * 13} y={CURB + 250} f={f} dir={-1} kind="cab" />
    <Car2D x={-900 + (f - 120) * 14} y={CURB + 160} f={f} kind="van" c="#E8E0D0" />
  </>
);

/** Everything in the street at frame f (world space). */
const StreetWorld: React.FC<{ f: number; flyAt?: number; walkers?: Walker[]; extra?: React.ReactNode }> = ({ f, flyAt, walkers = WALKERS, extra }) => (
  <>
    <Buildings f={f} />
    <Ground2 />
    <StreetProps f={f} />
    <Locals f={f} />
    <Pigeons f={f} flyAt={flyAt} />
    {walkers.map((w, i) => (
      <Figure2D key={i} {...w} x={walkerX(w, f)} y={GROUND2 + 34 + (w.yo ?? (i % 2) * 14)} f={f} face={w.dir} walk={1} speed={w.v ?? 1} />
    ))}
    {extra}
    <Cars f={f} />
  </>
);

/* ---------- Shot 1: wide pan ---------- */
const Wide: React.FC = () => {
  const f = useCurrentFrame();
  const cam: Cam = { x: ease(f, 0, 210, 1250, 2050), y: 520, z: 0.62 };
  return (
    <AbsoluteFill>
      <Svg>
        <Sky cam={cam} f={f} />
        <Layer cam={cam}>
          <StreetWorld f={f} flyAt={70} />
        </Layer>
        <SunLight f={f} />
        <Leaves f={f} />
      </Svg>
      <Grade2 f={f} />
    </AbsoluteFill>
  );
};

/* ---------- Shot 2: Vee walks in, stops, reacts ---------- */
const VEE_STOP = 980;
const WalkIn: React.FC = () => {
  const f = useCurrentFrame();
  const arrive = 84;
  const walking = f < arrive;
  const vx = walking ? VEE_STOP - STEP * (arrive - f) : VEE_STOP;
  // settle: lean forward past the stop, then back (overlap)
  const settle = f >= arrive && f < arrive + 22 ? Math.sin(((f - arrive) / 22) * Math.PI) * 6 * (1 - (f - arrive) / 30) : 0;
  const faceDir: -1 | 0 | 1 = f < arrive + 20 ? 1 : f < 150 ? -1 : 0;
  const shock = f >= 160;
  const sq = shock && f < 170 ? 0.9 : shock && f < 182 ? 1.06 : 1;
  const cam: Cam = { x: ease(f, 0, 110, VEE_STOP - 240, VEE_STOP + 40), y: 700, z: 1.25 };
  const stranger: Walker = { x0: 1800, dir: -1, v: 0.9, top: '#8A5A9A', hair: 'long', hairC: '#3A2418', hold: 'bag', holdC: '#E8E0D0', seed: 21, yo: -12, s: 0.92 };
  const sx = walkerX(stranger, f);
  return (
    <AbsoluteFill>
      <Svg>
        <Sky cam={cam} f={f + 210} />
        <Layer cam={cam}>
          <StreetWorld f={f + 210} walkers={[stranger]} flyAt={70} />
          <Vee2
            x={vx}
            y={GROUND2 + 52}
            f={f}
            s={1.05}
            face={faceDir}
            walk={walking ? 1 : 0}
            lean={settle}
            squash={sq}
            expr={shock ? 'shocked' : f > 110 ? 'thinking' : 'neutral'}
            look={shock ? [clamp((sx - vx) / 300, -1, 1), -0.2] : faceDir === -1 ? [-0.8, 0] : [0, 0]}
            handsUp={shock ? ease(f, 160, 172, 0, 0.45) : 0}
          />
        </Layer>
        <SunLight f={f} o={0.85} />
        <Leaves f={f + 200} n={8} />
      </Svg>
      <Grade2 f={f} />
    </AbsoluteFill>
  );
};

/* ---------- Shot 3: close-up, background out of focus, badge over a stranger ---------- */
const CloseUp: React.FC = () => {
  const f = useCurrentFrame();
  const cam: Cam = { x: VEE_STOP + 120 - f * 0.25, y: 610, z: ease(f, 0, 180, 2.35, 2.6) };
  // a stranger waiting on the sidewalk behind Vee, scrolling a phone
  const sx = 1330;
  const sy = GROUND2 + 14;
  const sS = 0.9;
  const headY = sy - (96 + 108) * sS - 46 * sS * 1.9;
  const [bx, by] = toScreen(cam, sx, headY);
  const vx = VEE_STOP;
  const lookX = f < 30 ? ease(f, 0, 30, 0, 0.9) : 0.9;
  return (
    <AbsoluteFill>
      {/* out of focus world */}
      <AbsoluteFill style={{ filter: 'blur(9px) saturate(1.1)', transform: 'scale(1.03)' }}>
        <Svg>
          <Sky cam={cam} f={f + 420} />
          <Layer cam={cam}>
            <StreetWorld f={f + 420} walkers={[]} flyAt={70} extra={<Figure2D x={sx} y={sy} s={sS} f={f} face={-1} top="#3E8A7A" hair="cap" hairC="#C8403A" hold="phone" seed={31} tilt={-8} look={[0.3, 0.7]} />} />
          </Layer>
        </Svg>
      </AbsoluteFill>
      <SunLightLayer f={f} />
      {/* Vee sharp, outline + warm halo */}
      <AbsoluteFill style={{ filter: 'drop-shadow(0 0 5px #FFB466) drop-shadow(0 0 18px #FFB46688)' }}>
        <Svg>
          <Layer cam={cam}>
            <Vee2 x={vx} y={GROUND2 + 52} f={f + 200} s={1.05} face={0} expr={f > 40 ? 'scared' : 'shocked'} look={[lookX, -0.25]} tilt={lookX * 4} />
          </Layer>
        </Svg>
      </AbsoluteFill>
      <PowerBadge x={bx} y={by} text="1,204" s={pop(f, 50) * 0.8} c="#4BE38A" />
      <AbsoluteFill>
        <Svg>
          <Leaves f={f + 300} n={6} />
        </Svg>
      </AbsoluteFill>
      <Grade2 f={f} />
    </AbsoluteFill>
  );
};
const SunLightLayer: React.FC<{ f: number }> = ({ f }) => (
  <AbsoluteFill>
    <Svg>
      <SunLight f={f} o={0.7} />
    </Svg>
  </AbsoluteFill>
);

export const STREET_LEN = 600;
export const Street2DTest: React.FC = () => {
  loadFonts3D();
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Sequence durationInFrames={210}>
        <Wide />
      </Sequence>
      <Sequence from={210} durationInFrames={210}>
        <WalkIn />
      </Sequence>
      <Sequence from={420} durationInFrames={180}>
        <CloseUp />
      </Sequence>
    </AbsoluteFill>
  );
};
