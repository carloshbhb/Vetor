import React from 'react';
import { AbsoluteFill, Sequence, useCurrentFrame } from 'remotion';
import { pop, tw } from '../kit/anim';
import { StoryShot, PowerBadge, project } from '../three/StoryShot';
import { Vee3D } from '../three/Vee3D';
import { B, Cyl, Mat, Person3D } from '../three/env';
import { K } from '../three/look';
import { Glow, Particles } from '../three/fx';
import { City } from '../ep04/bits';
import { loadFonts3D } from '../three/fonts';
import { Rain } from './Look2D';

/**
 * Look test, 3D version: three shots in the "story channel" look (full frame, blurred world,
 * outlined + glowing characters, warm grade, premise UI badge). Not an episode.
 */

type V3 = [number, number, number];
const LEN = 120;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/* ---------- sets ---------- */

/** Cozy living room at night: walls, window with city lights, couch, floor lamp, shelves, frames, rug, plant, clock. */
const LivingRoom: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <group>
      {/* floor + rug */}
      <B p={[0, -0.05, 0]} s={[14, 0.1, 12]} c="#5A3E30" />
      <B p={[0.4, 0.01, 0.6]} s={[4.6, 0.02, 3.2]} c="#8A4A44" cast={false} />
      <B p={[0.4, 0.02, 0.6]} s={[4.0, 0.02, 2.6]} c="#A86A56" cast={false} />
      {/* back wall with wainscot */}
      <B p={[0, 3, -3]} s={[14, 6, 0.2]} c="#6E5A7A" />
      <B p={[0, 0.6, -2.88]} s={[14, 1.2, 0.06]} c="#5A4766" />
      <B p={[0, 1.22, -2.86]} s={[14, 0.06, 0.08]} c="#7E6A8C" />
      {/* side wall */}
      <B p={[-6, 3, 1]} s={[0.2, 6, 10]} c="#625070" />
      {/* window with night city */}
      <group position={[2.6, 2.6, -2.85]}>
        <B p={[0, 0, -0.06]} s={[2.6, 2.2, 0.04]} c="#1A2140" e="#26305A" ei={0.6} cast={false} />
        {Array.from({ length: 26 }).map((_, i) => {
          const x = ((i * 37) % 23) / 23 - 0.5;
          const y = ((i * 53) % 17) / 17 - 0.5;
          return <Glow key={i} p={[x * 2.3, y * 1.8, 0.02]} s={0.12 + (i % 3) * 0.05} c={i % 4 ? '#FFD08A' : '#9AC4FF'} o={0.8} />;
        })}
        <B p={[0, 1.15, 0]} s={[2.9, 0.14, 0.14]} c="#E8E0D0" />
        <B p={[0, -1.15, 0.05]} s={[3.0, 0.14, 0.3]} c="#E8E0D0" />
        <B p={[-1.38, 0, 0]} s={[0.14, 2.4, 0.14]} c="#E8E0D0" />
        <B p={[1.38, 0, 0]} s={[0.14, 2.4, 0.14]} c="#E8E0D0" />
        <B p={[0, 0, 0]} s={[0.08, 2.2, 0.08]} c="#E8E0D0" />
        {/* curtains */}
        <B p={[-1.75, -0.2, 0.15]} s={[0.6, 3.0, 0.1]} c="#B8604E" />
        <B p={[1.75, -0.2, 0.15]} s={[0.6, 3.0, 0.1]} c="#B8604E" />
      </group>
      {/* couch */}
      <group position={[-0.6, 0, -1.6]}>
        <B p={[0, 0.35, 0]} s={[3.2, 0.5, 1.1]} c="#3E5A6E" />
        <B p={[0, 0.95, -0.42]} s={[3.2, 0.9, 0.3]} c="#3A5468" />
        <B p={[-1.7, 0.6, 0]} s={[0.3, 0.8, 1.1]} c="#36506A" />
        <B p={[1.7, 0.6, 0]} s={[0.3, 0.8, 1.1]} c="#36506A" />
        <B p={[-0.78, 0.66, 0.05]} s={[1.5, 0.14, 0.95]} c="#4A6A80" />
        <B p={[0.78, 0.66, 0.05]} s={[1.5, 0.14, 0.95]} c="#4A6A80" />
        <B p={[-1.1, 0.95, -0.15]} s={[0.55, 0.5, 0.18]} rot={[0.2, 0.2, 0.1]} c="#E2B54A" />
        <B p={[1.15, 0.95, -0.15]} s={[0.5, 0.45, 0.18]} rot={[0.2, -0.2, -0.1]} c="#D9785A" />
      </group>
      {/* floor lamp with warm shade */}
      <group position={[-2.9, 0, -2.1]}>
        <Cyl p={[0, 0.03, 0]} r={0.28} h={0.06} c="#2A2420" />
        <Cyl p={[0, 1.2, 0]} r={0.03} h={2.4} c="#2A2420" />
        <mesh position={[0, 2.5, 0]}>
          <cylinderGeometry args={[0.32, 0.5, 0.55, 24, 1, true]} />
          <meshStandardMaterial color="#F6D4A0" emissive="#FFB060" emissiveIntensity={1.4} side={2} />
        </mesh>
        <pointLight position={[0, 2.3, 0]} intensity={18} distance={9} color="#FFB868" />
        <Glow p={[0, 2.45, 0.2]} s={3.2} c="#FFB868" o={0.55} />
      </group>
      {/* side table, mug, book */}
      <group position={[1.6, 0, -1.6]}>
        <Cyl p={[0, 0.3, 0]} r={0.3} h={0.04} c="#7A5236" />
        <Cyl p={[0, 0.15, 0]} r={0.04} h={0.3} c="#5A3A26" />
        <Cyl p={[0.08, 0.38, 0]} r={0.07} h={0.13} c="#E8E0D0" />
        <B p={[-0.1, 0.34, 0.05]} s={[0.3, 0.05, 0.22]} rot={[0, 0.3, 0]} c="#3A6A9A" />
      </group>
      {/* shelf with books + plant */}
      <group position={[-4.5, 0, -2.6]}>
        <B p={[0, 1.3, 0]} s={[1.6, 2.6, 0.5]} c="#4A3428" />
        {[0.5, 1.3, 2.1].map((y, r) =>
          Array.from({ length: 6 }).map((_, i) => (
            <B key={r * 10 + i} p={[-0.6 + i * 0.24, y + 0.2, 0.08]} s={[0.18, 0.36 + ((i + r) % 3) * 0.06, 0.32]} c={['#C8553D', '#E2B54A', '#4A7A9A', '#7A9A5A', '#E8E0D0', '#8A5A9A'][(i + r) % 6]} />
          )),
        )}
      </group>
      <group position={[3.9, 0, -2.3]}>
        <Cyl p={[0, 0.3, 0]} r={0.3} h={0.6} c="#C86A4A" r2={0.36} />
        {Array.from({ length: 9 }).map((_, i) => (
          <mesh key={i} position={[Math.cos(i * 0.7) * 0.25, 1.0 + (i % 3) * 0.25, Math.sin(i * 0.7) * 0.25]} rotation={[0.4 * Math.sin(f / 40 + i), i, 0.6]} castShadow>
            <sphereGeometry args={[0.32, 12, 8]} />
            <Mat c={i % 2 ? '#4E8A4A' : '#3E7A3E'} />
          </mesh>
        ))}
      </group>
      {/* frames + clock */}
      {[
        [-2.2, 3.4, 0.9, 0.7, '#E2B54A'],
        [-1.0, 3.6, 0.7, 0.9, '#7AB0D0'],
        [0.1, 3.3, 0.8, 0.6, '#D9785A'],
      ].map(([x, y, w, h, c], i) => (
        <group key={i} position={[x as number, y as number, -2.86]}>
          <B s={[(w as number) + 0.1, (h as number) + 0.1, 0.05]} c="#2A2020" cast={false} />
          <B p={[0, 0, 0.03]} s={[w as number, h as number, 0.02]} c={c as string} cast={false} />
        </group>
      ))}
      <group position={[4.6, 4.2, -2.86]}>
        <Cyl rot={[Math.PI / 2, 0, 0]} r={0.36} h={0.06} c="#F0E8DA" />
        <B p={[0, 0.1, 0.05]} s={[0.03, 0.22, 0.02]} rot={[0, 0, -f / 200]} c="#222" cast={false} />
        <B p={[0.08, 0, 0.05]} s={[0.18, 0.03, 0.02]} rot={[0, 0, -f / 20]} c="#C8402F" cast={false} />
      </group>
      <Particles kind="dust" n={120} p={[-1, 2, -0.5]} box={[8, 4, 5]} c="#FFE0B0" speed={0.25} o={0.35} />
    </group>
  );
};

/** Cafe table seen from above, string lights and a window behind. */
const Cafe: React.FC = () => (
  <group>
    <B p={[0, -0.05, 0]} s={[20, 0.1, 20]} c="#4A3A34" />
    {/* table top */}
    <B p={[0, 0.98, 1.0]} s={[3.6, 0.08, 3.0]} c="#8A5A3A" />
    {Array.from({ length: 9 }).map((_, i) => (
      <B key={i} p={[-1.6 + i * 0.4, 1.025, 1.0]} s={[0.01, 0.01, 3.0]} c="#6E4630" cast={false} />
    ))}
    {/* other tables, chairs, people */}
    <Cyl p={[-3.4, 0.95, -3.5]} r={0.7} h={0.06} c="#7A4E34" />
    <Cyl p={[3.2, 0.95, -4.2]} r={0.7} h={0.06} c="#7A4E34" />
    <Person3D p={[-3.9, 0, -4.4]} rotY={0.6} c="#C8553D" />
    <Person3D p={[3.6, 0, -5.2]} rotY={-0.5} c="#4A7A9A" mood="flat" />
    <Person3D p={[0.6, 0, -7]} rotY={0.2} c="#7A9A5A" />
    {/* back wall + windows */}
    <B p={[0, 3, -9]} s={[20, 6, 0.2]} c="#5A4060" />
    {[-5, 0, 5].map((x) => (
      <B key={x} p={[x, 2.6, -8.85]} s={[3.2, 2.4, 0.05]} c="#2A3460" e="#3A4A80" ei={0.5} cast={false} />
    ))}
    {/* string lights */}
    {Array.from({ length: 28 }).map((_, i) => {
      const x = -7 + i * 0.52;
      const y = 4.6 - Math.sin((i / 27) * Math.PI) * 0.6;
      return <Glow key={i} p={[x, y, -6]} s={0.7} c={i % 3 ? '#FFC870' : '#FF9A70'} o={0.9} />;
    })}
    <pointLight position={[0, 4, -4]} intensity={20} distance={14} color="#FFB870" />
  </group>
);

/* ---------- shots ---------- */

/** A: rainy night street, close on Vee, a stranger's badge behind. */
const ShotA: React.FC = () => {
  const f = useCurrentFrame();
  const cam = { pos: [lerp(1.9, 1.5, f / LEN), 1.72, lerp(6.6, 6.0, f / LEN)] as V3, target: [0.6, 1.62, 1] as V3, fov: 30 };
  const stranger: V3 = [-3.0, 0, -4.5];
  const [bx, by] = project(cam, [stranger[0], 2.55, stranger[2]]);
  const s = pop(f, 30);
  return (
    <StoryShot
      mood="rain"
      cam={cam}
      blur={10}
      glow="#FF9A62"
      fogNear={8}
      fogFar={55}
      keyPos={[4, 7, 5]}
      world={
        <>
          <City night lamps smoke={false} zMin={-60} zMax={20} />
          <Person3D p={stranger} rotY={0.4} c="#6A5A8A" />
          <Person3D p={[2.6, 0, -9]} rotY={-0.6} c="#3E6A5A" walk={1} />
          <Glow p={[-3.5, 4.6, -6]} s={3.6} c="#FFB060" o={0.6} />
          <Glow p={[3.8, 4.6, -14]} s={3.0} c="#FFB060" o={0.5} />
          <Glow p={[-4.6, 2.2, -20]} s={2.0} c="#FF6A5A" o={0.6} />
          <Particles kind="rain" n={500} p={[0, 3, -4]} box={[14, 7, 18]} c="#B8CCE8" speed={1.2} o={0.35} />
        </>
      }
      overlay={
        <>
          <PowerBadge x={bx} y={by} text="1,204" s={s * 0.8} c="#4BE38A" />
          <Rain f={f} />
        </>
      }
    >
      <Vee3D alive position={[0.6, 0, 1.2]} rotY={-0.25} scale={1.2} expr={f > 30 ? 'shocked' : 'neutral'} react={f - 30} look={[-0.6, 0.05]} />
    </StoryShot>
  );
};

/** B: living room, warm lamp, Vee in the doorway, partner on the couch with a badge. */
const ShotB: React.FC = () => {
  const f = useCurrentFrame();
  const cam = { pos: [lerp(3.6, 3.2, f / LEN), 1.75, lerp(6.8, 6.2, f / LEN)] as V3, target: [0.4, 1.45, -0.2] as V3, fov: 34 };
  const partner: V3 = [-1.0, 0.05, -1.45];
  const [bx, by] = project(cam, [partner[0], 2.45, partner[2]]);
  return (
    <StoryShot
      mood="lamp"
      cam={cam}
      blur={8}
      glow="#FFB466"
      fogNear={10}
      fogFar={40}
      keyPos={[-3, 5, 2]}
      world={
        <>
          <LivingRoom />
          <Person3D p={partner} rotY={0.5} c="#3E8A7A" />
        </>
      }
      overlay={<PowerBadge x={bx} y={by} text="88" s={pop(f, 24)} c="#FF5A5A" />}
    >
      <Vee3D alive position={[2.0, 0, 1.9]} rotY={-0.15} scale={1.2} expr={f > 60 ? 'scared' : 'thinking'} react={f - 60} turn={-0.35} look={[-0.8, 0]} armR={0.4} />
    </StoryShot>
  );
};

/** C: first-person, your own hands on a cafe table around a mug. */
const Hands: React.FC<{ f: number }> = ({ f }) => {
  const b = Math.sin(f / 14) * 0.015;
  return (
    <group>
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * 0.62, 1.12 + b, 1.75]} rotation={[-0.25, sx * -0.35, 0]}>
          {/* sleeve coming in from the bottom of the frame */}
          <mesh position={[sx * 0.18, -0.12, 0.9]} rotation={[Math.PI / 2 - 0.25, 0, sx * 0.3]}>
            <cylinderGeometry args={[0.16, 0.2, 1.4, 20]} />
            <Mat c={K.hoodie} />
          </mesh>
          <mesh position={[sx * 0.05, -0.05, 0.25]} rotation={[Math.PI / 2 - 0.25, 0, 0]}>
            <torusGeometry args={[0.16, 0.035, 10, 24]} />
            <Mat c={K.accent} />
          </mesh>
          <mesh scale={[1, 0.8, 1.1]}>
            <sphereGeometry args={[0.2, 28, 20]} />
            <Mat c={K.white} r={0.5} />
          </mesh>
          <mesh position={[-sx * 0.16, 0.02, -0.08]} scale={[0.9, 0.7, 1.2]}>
            <sphereGeometry args={[0.08, 16, 12]} />
            <Mat c={K.white} r={0.5} />
          </mesh>
        </group>
      ))}
      {/* mug */}
      <group position={[0, 1.02, 1.55]}>
        <Cyl p={[0, 0.16, 0]} r={0.2} h={0.32} c="#E8604A" />
        <Cyl p={[0, 0.325, 0]} r={0.17} h={0.01} c="#5A3020" />
        <mesh position={[0.24, 0.17, 0]} rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.08, 0.025, 8, 16]} />
          <Mat c="#E8604A" />
        </mesh>
      </group>
    </group>
  );
};

const ShotC: React.FC = () => {
  const f = useCurrentFrame();
  const cam = { pos: [0, lerp(2.75, 2.65, f / LEN), 3.6] as V3, target: [0, 0.9, 0.6] as V3, fov: 42 };
  const [bx, by] = project(cam, [0.6, 2.55, -7]);
  return (
    <StoryShot mood="lamp" cam={cam} blur={6} glow="#FFB466" glowI={0.9} fogNear={8} fogFar={30} keyPos={[2, 6, 3]} drift={1.4} world={<Cafe />} overlay={<PowerBadge x={bx} y={by} text="0" s={pop(f, 40) * 0.8} c="#FFC24A" />}>
      <Hands f={f} />
    </StoryShot>
  );
};

export const Look3D: React.FC = () => {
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
export const LOOK_LEN = LEN * 3;
