import React from 'react';
import * as THREE from 'three';
import { pop, tw } from '../kit/anim';
import { Shot as BaseShot, ShotProps } from '../three/Shot';
import { Vee3D as BaseVee } from '../three/Vee3D';
import { Scene } from '../engine/types';
import { EndScreenShot, endScreenVO } from '../three/EndScreen';
import { B, House3D, Person3D, Street3D, VoidFloor } from '../three/env';
import { dolly, River3D, Stars, Sun3D, V3 } from '../ep02/bits';
import { Bolt, CloudBank, Glow, GodRays, Ground, Layers, lightningFlash, Mist, Particles, Ripple, Scatter, Splash, Water } from '../three/fx';
import {
  Aqueduct, Asteroid, Car3D, Dam, Dino, Fish, Flag, FloodWater, Flower3D, Flyer, Forest, FossilSlab, Millipede, Oak, Pine,
  Quarry, Ridge, RivalTree, RoadsideDisplay, RockLayers, Skyline, Spire, Spore, StoneStump, StumpBank, SwampFloor,
  TwigTree,
} from './bits';

/** Ep 3 runs on the HD look: sky dome, handheld drift, grade (Shot) and idle acting (Vee). */
const Shot: React.FC<ShotProps> = (p) => <BaseShot hd {...p} />;
const Vee3D: React.FC<React.ComponentProps<typeof BaseVee>> = (p) => <BaseVee alive {...p} />;

/** true once the cue frame is reached */
const on = (f: number, cue: number) => f >= cue;
/** 0..1 ramp starting at a cue */
const ramp = (f: number, cue: number, len = 12) => tw(f, cue, cue + len, 0, 1);
/** scale that pops in at a cue (0.001 before it) */
const popAt = (f: number, cue: number) => (on(f, cue) ? pop(f, cue) : 0.001);
/** frames since a cue (negative before it), for Vee's react beats */
const since = (f: number, cue: number) => f - cue;
const STONE = '#8E8A80';
/** Mountain haze per mood (matches the Shot fog so ranges melt into the sky). */
const HAZE = { warm: '#D2AE85', day: '#C9DCE6', night: '#2A2E38', cool: '#9AA6B2' };

/* ---------- shared atmosphere ---------- */

/** Floating dust motes catching the light. */
const Air: React.FC<{ n?: number; p?: V3; box?: V3; c?: string; size?: number }> = ({ n = 160, p = [0, 1.5, 0], box = [10, 3, 8], c, size = 1 }) => (
  <Particles kind="dust" n={n} p={p} box={box} speed={0.6} dir={[0.004, 0]} c={c} size={size} />
);
/** Heavy rain streaks blown slightly sideways. */
const Rain: React.FC<{ n?: number; p?: V3; box?: V3; o?: number }> = ({ n = 700, p = [0, 5, -4], box = [28, 12, 26], o }) => (
  <Particles kind="rain" n={n} p={p} box={box} speed={1} dir={[0.03, 0]} o={o} />
);
/** Spores drifting on the breeze. */
const Drift: React.FC<{ n?: number; p?: V3; box?: V3; dir?: [number, number]; speed?: number }> = ({ n = 60, p = [0, 2, 0], box = [12, 4, 10], dir = [0.01, 0], speed = 1 }) => (
  <Particles kind="spores" n={n} p={p} box={box} dir={dir} speed={speed} />
);

/** Cross-section of your trunk: a ring of strands around a hollow middle, each strand with its own growth rings. */
const CrossSection: React.FC<{ p: V3; s?: number; rings?: number; open?: number }> = ({ p, s = 1, rings = 0, open = 1 }) => (
  <group position={p} scale={s * open} rotation={[Math.PI / 2 - 0.35, 0, 0]}>
    <mesh>
      <cylinderGeometry args={[1, 1, 0.08, 40]} />
      <meshStandardMaterial color="#C9B48A" roughness={0.9} />
    </mesh>
    <mesh position={[0, 0.045, 0]}>
      <cylinderGeometry args={[0.55, 0.55, 0.01, 32]} />
      <meshStandardMaterial color="#3A3224" roughness={1} />
    </mesh>
    {Array.from({ length: 12 }).map((_, i) => {
      const a = (i / 12) * Math.PI * 2;
      return (
        <group key={i} position={[Math.cos(a) * 0.76, 0.05, Math.sin(a) * 0.76]}>
          <mesh>
            <cylinderGeometry args={[0.17, 0.17, 0.02, 20]} />
            <meshStandardMaterial color="#8A7A4A" roughness={0.8} />
          </mesh>
          {Array.from({ length: Math.round(rings * 4) }).map((__, k) => (
            <mesh key={k} position={[0, 0.012, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.04 + k * 0.032, 0.006, 4, 20]} />
              <meshStandardMaterial color="#5E4E2E" />
            </mesh>
          ))}
        </group>
      );
    })}
  </group>
);

/** Height pole with tick marks, for "eight meters tall". */
const Ruler: React.FC<{ p: V3; h: number; show: number }> = ({ p, h, show }) => (
  <group position={p}>
    <mesh position={[0, (h * show) / 2, 0]}>
      <boxGeometry args={[0.06, Math.max(0.001, h * show), 0.06]} />
      <meshStandardMaterial color="#F2E6C8" emissive="#F2E6C8" emissiveIntensity={0.25} />
    </mesh>
    {Array.from({ length: 9 }).map((_, i) =>
      i / 8 <= show ? (
        <mesh key={i} position={[0.12, (i / 8) * h, 0]}>
          <boxGeometry args={[i % 4 === 0 ? 0.32 : 0.18, 0.04, 0.04]} />
          <meshStandardMaterial color="#F2E6C8" emissive="#F2E6C8" emissiveIntensity={0.25} />
        </mesh>
      ) : null,
    )}
  </group>
);

/*
 * EPISODE 3: What If You Were the First Tree?
 * Story-led (master instructions 3b): one life told forward with time markers, threads (the spire,
 * Gus the millipede, the rival tree, water) and a callback ending. Sound on every scene.
 * HD revision: instanced swaying forests, sky, mist, god rays, particles, staged big beats, transitions.
 * Sources for every fact are in docs/ep03-fact-sheet.md.
 */
export const scenes: Scene[] = [
  /* ================= HOOK ================= */
  {
    id: 'h1',
    section: 'Hook',
    trans: 'fade',
    vo: "You land in the mud. <short pause> A single spore, smaller than a speck of dust, blown off a plant you'll never meet. <short pause> <short pause> It's three hundred and eighty five million years ago. And nothing on Earth is taller than you're about to be.",
    sfx: [{ at: 0, s: 'wind', v: 0.2 }, { at: 'land', s: 'squelch', v: 0.5 }, { at: 'three', s: 'sting', v: 0.4 }],
    shot: (f, d, w) => {
      const L = w('land');
      const y = tw(f, 0, L, 2.4, 0.02);
      return (
        <Shot
          mood="warm"
          keyPos={[-6, 7, -4]}
          cam={{ pos: [tw(f, 0, d, 0.9, 0.35), 0.45 + y * 0.75, tw(f, 0, d, 3.2, 2.1)], target: [0, 0.22 + y * 0.9, 0], fov: 30 }}
          label={on(f, w('three')) ? '385,000,000' : undefined}
          sub="years ago"
          labelPos="right"
          labelOpacity={ramp(f, w('three'))}
          fogNear={5}
          fogFar={34}
        >
          <SwampFloor fuzz={120} spread={14} keep={[[0, 0, 0.45]]} />
          <Ridge p={[10, 0, -60]} haze={HAZE.warm} />
          <Drift n={50} p={[0, 2, -1]} box={[6, 4, 5]} />
          <Air n={120} p={[0, 1, 0]} box={[5, 2.5, 4]} />
          <GodRays from={[-3, 7, -6]} n={6} len={12} spread={6} o={0.12} />
          {/* the spore cracks open as it lands and you come out */}
          {f < L + 14 ? <Spore p={[Math.sin(f / 14) * 0.15 * (1 - ramp(f, L, 1)), y + 0.1, 0]} s={1.2 * (1 - ramp(f, L, 14))} /> : null}
          <Splash p={[0, 0.1, 0]} at={L + 4} n={10} c="#D9B95A" power={0.25} r={0.015} gravity={0.5} />
          <Splash p={[0, 0.02, 0]} at={L} n={18} c="#4E4330" power={0.35} r={0.02} />
          <Ripple p={[0, 0.03, 0]} at={L} max={1.4} c="#2E2618" o={0.5} />
          <Vee3D position={[0, y, 0]} scale={0.14 * (on(f, L) ? 1 : 0.6)} body="tree" crown={0} react={since(f, L)} expr={on(f, w('taller')) ? 'smug' : on(f, L) ? 'shocked' : 'neutral'} />
        </Shot>
      );
    },
  },
  {
    id: 'h2',
    section: 'Hook',
    vo: "Day one. You're wet, which is lucky. Spores like you only wake up in wet ground. <short pause> So you wake up.",
    sfx: [{ at: 0, s: 'drip', v: 0.35 }, { at: 'wet', s: 'drip', v: 0.4 }, { at: 'wake@2', s: 'pop', v: 0.45 }],
    shot: (f, d, w) => {
      const W2 = w('wake@2');
      const dropY = tw(f, w('wet', -14), w('wet'), 1.4, 0.05);
      return (
        <Shot mood="warm" keyPos={[-5, 6, -3]} cam={dolly(f, d, [0.35, 0.42, 1.7], [0.18, 0.36, 1.25], [0, 0.18, 0], 30)} label="DAY 1" labelPos="left" labelOpacity={ramp(f, w('Day'))} fogNear={3} fogFar={22}>
          <SwampFloor fuzz={140} spread={9} keep={[[0, 0, 0.4]]} />
          <Air n={90} p={[0, 0.6, 0]} box={[3, 1.2, 3]} />
          <Mist n={8} area={[-4, 4, -8, -1]} y={0.15} o={0.18} s={3} />
          {!on(f, w('wet')) ? (
            <mesh position={[0.18, dropY, 0.12]}>
              <sphereGeometry args={[0.035, 14, 10]} />
              <meshStandardMaterial color="#BFD7E6" roughness={0.05} transparent opacity={0.85} />
            </mesh>
          ) : null}
          <Splash p={[0.18, 0.03, 0.12]} at={w('wet')} n={12} power={0.25} r={0.012} />
          <Ripple p={[0.18, 0.03, 0.12]} at={w('wet')} max={0.6} c="#BFD7E6" o={0.6} />
          <Vee3D
            position={[0, 0.02, 0]}
            scale={0.16}
            body="tree"
            crown={on(f, W2) ? pop(f, W2) * 0.3 : 0}
            react={since(f, W2)}
            expr={on(f, W2) ? 'happy' : on(f, w('wet')) ? 'thinking' : 'deadpan'}
          />
        </Shot>
      );
    },
  },
  {
    id: 'h3',
    section: 'Hook',
    trans: 'whip',
    vo: "You're on the edge of a river delta. Mountains to the east, a shallow sea to the west. <short pause> One day, this spot will be called New York. <short pause> Right now it's a swamp, and it's hot.",
    sfx: [{ at: 0, s: 'wind', v: 0.2 }, { at: 'sea', s: 'waves', v: 0.2 }, { at: 'York', s: 'pop', v: 0.4 }, { at: 'hot', s: 'drip', v: 0.35 }],
    shot: (f, d, w) => (
      <Shot
        mood="warm"
        keyPos={[-20, 18, -30]}
        cam={dolly(f, d, [-7, 7, 24], [-2.5, 3.2, 15], [0, 0.8, -6], 40, [-1.6, 0.6, 2])}
        label={on(f, w('York')) ? 'NEW YORK' : undefined}
        sub={on(f, w('York')) ? 'one day' : undefined}
        labelPos="left"
        labelOpacity={ramp(f, w('York'))}
        fogNear={30}
        fogFar={130}
        tint={on(f, w('hot')) ? 'rgba(255,140,60,0.18)' : undefined}
      >
        <SwampFloor fuzz={160} spread={40} keep={[[-2.4, 7, 0.8]]} />
        <Ridge p={[24, 0, -60]} haze={HAZE.warm} />
        <group position={[-52, 0.04, -20]}>
          <Water y={0} size={60} c="#3C7A8E" o={1} amp={0.08} speed={0.8} seg={30} />
        </group>
        <River3D p={[4, 0.03, -8]} len={40} />
        <Sun3D p={[-30, 40, -90]} s={4} />
        <CloudBank n={7} y={20} z={-70} w={160} />
        <Mist n={16} area={[-30, 30, -40, 0]} y={0.6} o={0.2} s={10} c="#FFE8C8" />
        <Air n={140} p={[-2, 2, 8]} box={[12, 4, 10]} />
        <Vee3D position={[-2.4, 0.02, 7]} scale={0.8} body="tree" crown={0.3} react={since(f, w('York'))} expr={on(f, w('hot')) ? 'deadpan' : 'neutral'} look={[0.6, 0]} turn={on(f, w('sea')) ? -0.5 : on(f, w('Mountains')) ? 0.5 : 0} />
      </Shot>
    ),
  },
  {
    id: 'h4',
    section: 'Hook',
    vo: "Look around. <short pause> No grass. No flowers. No birds. <short pause> Nothing has wings yet. Nothing has leaves like the ones you'd recognize.",
    sfx: [{ at: 'grass', s: 'swish', v: 0.35 }, { at: 'flowers', s: 'swish', v: 0.35 }, { at: 'birds', s: 'swish', v: 0.35 }, { at: 'wings', s: 'buzz', v: 0.25 }],
    shot: (f, d, w) => {
      const lab = on(f, w('leaves')) ? 'NO LEAVES' : on(f, w('wings')) ? 'NO WINGS' : on(f, w('birds')) ? 'NO BIRDS' : on(f, w('flowers')) ? 'NO FLOWERS' : on(f, w('grass')) ? 'NO GRASS' : undefined;
      const beat = [w('grass'), w('flowers'), w('birds'), w('wings'), w('leaves')].filter((c) => on(f, c)).pop() ?? -99;
      const a = f / 70;
      return (
        <Shot mood="warm" keyPos={[-8, 8, -6]} cam={{ pos: [Math.sin(a) * 4.2, 1.1, 1.5 + Math.cos(a) * 4.2], target: [0, 0.55, 1.5], fov: 38 }} label={lab} labelPos="top" labelSize={96} labelOpacity={ramp(f, beat, 6)} fogNear={8} fogFar={46}>
          <SwampFloor fuzz={170} spread={20} keep={[[0, 1.5, 0.6]]} />
          <Ridge p={[10, 0, -55]} haze={HAZE.warm} />
          <Mist n={12} area={[-14, 14, -24, -4]} y={0.4} o={0.2} s={7} />
          <Air n={160} p={[0, 1.2, 1.5]} box={[8, 2.5, 8]} />
          <Vee3D position={[0, 0.02, 1.5]} scale={0.35} body="tree" crown={0.35} rotY={a + Math.PI} react={since(f, beat)} expr={on(f, w('wings')) ? 'thinking' : 'neutral'} look={[Math.sin(f / 30), 0.2]} />
        </Shot>
      );
    },
  },
  {
    id: 'title',
    section: 'Hook',
    vo: "The ground is a green fuzz of little plants, most of them shorter than your knee would be, if you had knees. <short pause> <short pause> This is the story of how that changed. <short pause> What if you were the first tree?",
    tail: 0.8,
    sfx: [{ at: 'fuzz', s: 'swish', v: 0.3 }, { at: 'What', s: 'riser', v: 0.3, shift: -40 }, { at: 'What', s: 'boom', v: 0.6 }],
    shot: (f, d, w) => {
      const t = w('What');
      const hit = on(f, t);
      return (
        <Shot
          mood="night"
          sky={false}
          cam={hit ? dolly(f - t, Math.max(1, d - t), [0, 1.5, 6.8], [0, 1.65, 5.4], [0, 1.75, 0], 30) : dolly(f, t, [1.2, 0.7, 3.2], [0.6, 0.9, 4.2], [0, 0.4, 0], 32)}
          label={hit ? 'WHAT IF YOU WERE THE FIRST TREE?' : undefined}
          labelPos="top"
          labelSize={84}
          labelOpacity={pop(f, t)}
          sub="POVerse"
          keyPos={[3, 6, 5]}
          fogNear={5}
          fogFar={18}
          flash={hit && f - t < 5 ? 0.6 : 0}
          shake={hit && f - t < 12 ? 0.6 : 0}
        >
          <VoidFloor />
          {!hit ? <SwampFloor fuzz={160} spread={6} c="#17181C" keep={[[0, 0, 0.5], [0.8, 3, 1.6]]} pools={false} /> : null}
          <Particles kind="spores" n={hit ? 140 : 60} p={[0, 1.6, 0]} box={[7, 4, 5]} speed={hit ? 2 : 0.8} dir={[0.005, 0]} />
          {hit ? <GodRays from={[0, 9, -1]} n={5} len={10} spread={2.5} tilt={0} o={0.22} c="#FFE6B0" /> : null}
          {hit ? <Ripple p={[0, 0.02, 0]} at={t} max={6} c="#F2D27A" o={0.7} len={30} /> : null}
          {hit ? <Glow p={[0, 1.4, -0.8]} s={5} c="#F2D27A" o={0.25} /> : null}
          <Vee3D body="tree" crown={hit ? 1 : 0.4} react={since(f, t)} expr={hit ? 'shocked' : 'neutral'} scale={hit ? 0.9 : 0.4} squash={hit ? 1 + (1 - pop(f, t)) * 0.3 : 1} />
        </Shot>
      );
    },
  },

  /* ================= ORIGIN ================= */
  {
    id: 'o1',
    section: 'Origin',
    trans: 'fade',
    vo: "Week three. You have a shoot. <short pause> And you have neighbors. A millipede, about as long as your finger, moves into the leaf litter at your feet and stays.",
    sfx: [{ at: 0, s: 'drip', v: 0.25 }, { at: 'shoot', s: 'pop', v: 0.45 }, { at: 'millipede', s: 'crunch', v: 0.3 }, { at: 'stays', s: 'thud', v: 0.25 }],
    shot: (f, d, w) => {
      const x = tw(f, w('millipede'), w('stays'), 1.6, 0.25);
      const follow = on(f, w('millipede'));
      return (
        <Shot mood="warm" keyPos={[-5, 6, -2]} cam={follow ? { pos: [0.35 + x * 0.3, 0.32, 1.5], target: [x * 0.6, 0.12, 0.2], fov: 32 } : dolly(f, d, [0.4, 0.5, 2], [0.25, 0.42, 1.6], [0, 0.25, 0], 32)} label="WEEK 3" labelPos="left" labelOpacity={ramp(f, w('Week'))} fogNear={3} fogFar={20}>
          <SwampFloor fuzz={150} spread={8} keep={[[0, 0, 0.35], [0.9, 0.25, 0.25]]} />
          <Air n={100} p={[0.3, 0.5, 0]} box={[3, 1, 3]} />
          <Mist n={8} area={[-4, 4, -8, -2]} y={0.2} o={0.16} s={3} />
          <Vee3D position={[0, 0.02, 0]} scale={0.25} body="tree" crown={on(f, w('shoot')) ? 0.25 + pop(f, w('shoot')) * 0.1 : 0.25} react={since(f, w('shoot'))} expr={on(f, w('neighbors')) ? 'thinking' : 'happy'} look={[0.8, -0.6]} turn={follow ? -0.5 : 0} />
          {follow ? <Millipede p={[x, 0, 0.25]} s={0.5} rotY={Math.PI} walk={on(f, w('stays')) ? 0.2 : 1} /> : null}
        </Shot>
      );
    },
  },
  {
    id: 'o2',
    section: 'Origin',
    vo: "It doesn't know it's one of the first animals that ever lived on land. <short pause> It just likes the damp. <short pause> You call it Gus. Gus doesn't care.",
    sfx: [{ at: 'first', s: 'shimmer', v: 0.3 }, { at: 'Gus', s: 'pop', v: 0.4 }],
    shot: (f, d, w) => (
      <Shot mood="warm" keyPos={[-4, 5, -2]} drift={0.6} cam={dolly(f, d, [0.45, 0.2, 1.05], [0.32, 0.16, 0.82], [0.2, 0.08, 0.22], 30)} label={on(f, w('Gus')) ? 'GUS' : undefined} sub={on(f, w('care')) ? "doesn't care" : undefined} labelPos="right" fogNear={1.2} fogFar={9}>
        <SwampFloor fuzz={160} spread={5} keep={[[0.3, 0.25, 0.3], [-0.4, -0.2, 0.3]]} />
        <Air n={70} p={[0.2, 0.3, 0.3]} box={[1.5, 0.6, 1.2]} size={0.6} />
        <Millipede p={[0.3, 0, 0.25]} s={0.5} rotY={Math.PI + Math.sin(f / 40) * 0.3} walk={0.3} />
        <Vee3D position={[-0.4, 0.02, -0.2]} scale={0.25} body="tree" crown={0.35} react={since(f, w('Gus'))} expr={on(f, w('care')) ? 'deadpan' : on(f, w('Gus')) ? 'happy' : 'neutral'} look={[0.8, -0.8]} />
      </Shot>
    ),
  },
  {
    id: 'o3',
    section: 'Origin',
    vo: "Then there's the spire. <short pause> Across the mud stands a pale column, taller than a house, with no leaves and no branches. <short pause> It's not a tree. It's probably a fungus.",
    sfx: [{ at: 'spire', s: 'sting', v: 0.35 }, { at: 'house', s: 'thud', v: 0.25 }, { at: 'fungus', s: 'squelch', v: 0.4 }],
    shot: (f, d, w) => (
      <Shot
        mood="warm"
        keyPos={[-10, 9, -14]}
        cam={dolly(f, d, [2.8, 0.9, 7], [2.2, 1.6, 6.2], [0.6, 0.9, 1.2], 42, [-0.8, 3.4, -4])}
        label={on(f, w('fungus')) ? 'A FUNGUS?' : undefined}
        labelPos="right"
        fogNear={8}
        fogFar={46}
      >
        <SwampFloor fuzz={150} spread={14} keep={[[0.9, 1.6, 0.6], [-1.6, -5, 0.9]]} />
        <Ridge p={[10, 0, -60]} haze={HAZE.warm} />
        <Spire p={[-1.6, 0, -5]} h={6} />
        <GodRays from={[-4, 10, -9]} n={6} len={14} spread={6} tilt={0.35} o={0.14} />
        <Mist n={12} area={[-12, 12, -20, -2]} y={0.4} o={0.2} s={6} />
        <Air n={140} p={[0, 1.5, 0]} box={[10, 3, 10]} />
        <Vee3D position={[0.9, 0.02, 1.6]} scale={0.5} body="tree" crown={0.35} react={since(f, w('spire'))} expr={on(f, w('fungus')) ? 'thinking' : 'shocked'} look={[-0.8, 1]} turn={-0.4} />
      </Shot>
    ),
  },
  {
    id: 'o4',
    section: 'Origin',
    vo: "Scientists have argued about it for more than a hundred and fifty years. <short pause> For now, it's the tallest thing you can see. <short pause> <short pause> You decide that's going to change.",
    sfx: [{ at: 'argued', s: 'paper', v: 0.35 }, { at: 'tallest', s: 'riser', v: 0.25 }, { at: 'change', s: 'stamp', v: 0.4 }],
    shot: (f, d, w) => (
      <Shot
        mood="warm"
        keyPos={[-10, 9, -14]}
        cam={on(f, w('change')) ? dolly(f - w('change'), Math.max(1, d - w('change')), [0.4, 0.5, 2.4], [0.5, 0.45, 1.8], [0.9, 0.4, 0], 30) : dolly(f, d, [0, 0.6, 9], [0, 0.9, 7.5], [-0.8, 2.6, -4], 38)}
        label={on(f, w('tallest')) ? 'TALLEST THING' : '150+ YEARS'}
        sub={on(f, w('tallest')) ? undefined : 'of arguing'}
        labelPos="left"
        labelOpacity={(on(f, w('tallest')) ? ramp(f, w('tallest')) : ramp(f, w('hundred'))) * (on(f, w('change')) ? 0 : 1)}
        fogNear={10}
        fogFar={46}
      >
        <SwampFloor fuzz={150} spread={14} keep={[[0.9, 0, 0.5], [-1.6, -5, 0.9]]} />
        <Ridge p={[10, 0, -60]} haze={HAZE.warm} />
        <Spire p={[-1.6, 0, -5]} h={6} />
        <GodRays from={[-4, 10, -9]} n={6} len={14} spread={6} tilt={0.35} o={0.14} />
        <Air n={140} p={[0, 1.5, 0]} box={[10, 3, 10]} />
        <Vee3D position={[0.9, 0.02, 0]} scale={0.25} body="tree" crown={0.35} react={since(f, w('change'))} expr={on(f, w('change')) ? 'smug' : 'deadpan'} look={on(f, w('change')) ? [0.3, 0.2] : [-0.6, 1]} />
      </Shot>
    ),
  },
  {
    id: 'o5',
    section: 'Origin',
    trans: 'whip',
    vo: "Year one. You grow the only way your kind knows. <short pause> Straight up, with a crown of stiff green twigs instead of leaves.",
    sfx: [{ at: 0, s: 'wind', v: 0.2 }, { at: 'grow', s: 'creak', v: 0.35 }, { at: 'crown', s: 'swish', v: 0.4 }],
    shot: (f, d, w) => {
      const sunA = tw(f, 0, d, -0.9, 0.9);
      return (
        <Shot mood="day" keyPos={[Math.sin(sunA) * 10, 6 + Math.cos(sunA) * 4, -4]} cam={dolly(f, d, [0, 0.7, 4.2], [0.3, 1.2, 3.4], [0, 0.7, 0], 32, [0, 1, 0])} label="YEAR 1" labelPos="left" labelOpacity={ramp(f, w('Year'))} fogNear={8} fogFar={50}>
          <SwampFloor fuzz={150} spread={12} keep={[[0, 0, 0.6], [-2.4, -6, 0.8]]} />
          <Ridge p={[10, 0, -60]} haze={HAZE.day} />
          <Spire p={[-2.4, 0, -6]} h={6} />
          <CloudBank n={6} y={14} z={-50} w={120} drift={14} />
          <Air n={120} p={[0, 1.2, 0]} box={[6, 2.5, 6]} />
          <Vee3D position={[0, 0.02, 0]} scale={tw(f, w('grow'), w('Straight'), 0.3, 0.55)} body="tree" crown={tw(f, w('crown'), w('crown', 15), 0.35, 1)} react={since(f, w('crown'))} expr="happy" />
        </Shot>
      );
    },
  },
  {
    id: 'o6',
    section: 'Origin',
    vo: "Your trunk is strange. It isn't solid wood. It's a ring of hundreds of separate strands, like the legs of the Eiffel Tower, and the middle is mostly hollow. <short pause> Every strand grows its own rings, like a tiny tree inside a tree.",
    sfx: [{ at: 'strange', s: 'creak', v: 0.3 }, { at: 'strands', s: 'swish', v: 0.35 }, { at: 'hollow', s: 'clunk', v: 0.35 }, { at: 'rings', s: 'shimmer', v: 0.3 }],
    shot: (f, d, w) => {
      const a = tw(f, 0, d, -0.5, 0.5);
      return (
        <Shot mood="day" keyPos={[6, 8, 4]} cam={{ pos: [Math.sin(a) * 3.2 + 0.6, 1, Math.cos(a) * 3.2], target: [0.6, 0.85, 0], fov: 30 }} label={on(f, w('hollow')) ? 'HOLLOW' : on(f, w('strands')) ? 'STRANDS' : undefined} sub={on(f, w('rings')) ? 'a tree inside a tree' : undefined} labelPos="right">
          <SwampFloor fuzz={140} spread={8} keep={[[0, 0, 0.6]]} />
          <Ridge p={[10, 0, -60]} haze={HAZE.day} />
          <Air n={100} p={[0, 1.2, 0]} box={[5, 2, 5]} />
          <CrossSection p={[1.25, 1.05, 0.35]} s={0.42} open={popAt(f, w('strands'))} rings={tw(f, w('rings'), w('rings', 30), 0, 1)} />
          <Glow p={[1.25, 1.05, 0.2]} s={1.6} c="#FFF1D0" o={on(f, w('strands')) ? 0.25 : 0} />
          <Vee3D position={[0, 0.02, 0]} scale={0.7} body="tree" react={since(f, w('hollow'))} expr={on(f, w('hollow')) ? 'shocked' : 'thinking'} look={on(f, w('strands')) ? [0.9, 0.2] : [0, -1]} turn={on(f, w('strands')) ? 0.5 : 0} />
        </Shot>
      );
    },
  },
  {
    id: 'o7',
    section: 'Origin',
    vo: "And as you get wider, the soft parts between the strands push them apart. <short pause> You literally tear yourself open to grow, and then patch yourself back up. <groan> <short pause> Every single year.",
    sfx: [{ at: 'push', s: 'creak', v: 0.4 }, { at: 'tear', s: 'crack', v: 0.55 }, { at: 'patch', s: 'tape', v: 0.4 }, { at: 'year', s: 'tick', v: 0.4 }],
    shot: (f, d, w) => {
      const rip = on(f, w('tear')) && !on(f, w('patch'));
      const strain = on(f, w('push')) && !on(f, w('tear')) ? Math.sin(f * 0.9) * 0.02 : 0;
      return (
        <Shot mood="day" keyPos={[6, 8, 4]} drift={rip ? 2 : 1} cam={dolly(f, d, [0, 0.9, 2.8], [0, 0.85, 2.2], [0, 0.8, 0], 30)} label={on(f, w('year')) ? 'EVERY YEAR.' : rip ? 'RRRIP.' : undefined} labelPos="right" shake={rip ? 0.6 : 0}>
          <SwampFloor fuzz={140} spread={8} keep={[[0, 0, 0.6]]} />
          <Ridge p={[10, 0, -60]} haze={HAZE.day} />
          <Air n={90} p={[0, 1.2, 0]} box={[4, 2, 4]} />
          <Splash p={[0, 0.9, 0.2]} at={w('tear')} n={22} c="#C9B48A" power={0.5} r={0.025} gravity={0.6} />
          {on(f, w('patch')) && !on(f, w('year')) ? <Glow p={[0, 0.85, 0.35]} s={1.2} c="#F2B53A" o={0.35 * (0.6 + 0.4 * Math.sin(f / 4))} /> : null}
          <Vee3D position={[strain, 0.02, 0]} scale={on(f, w('wider')) ? 0.72 : 0.7} body="tree" react={since(f, w('tear'))} expr={rip ? 'scared' : on(f, w('year')) ? 'deadpan' : 'neutral'} squash={rip ? 0.9 : 1} armL={rip ? 1.2 : 0.18} armR={rip ? 1.2 : 0.18} />
        </Shot>
      );
    },
  },

  /* ================= ACT 1 ================= */
  {
    id: 'a1',
    section: 'Act 1',
    trans: 'fade',
    vo: "Year three. You pass the spire. <short pause> <short pause> It doesn't notice. You notice.",
    sfx: [{ at: 'pass', s: 'riser', v: 0.3 }, { at: 'notice@2', s: 'ding', v: 0.35 }],
    shot: (f, d, w) => (
      <Shot mood="day" keyPos={[8, 10, 6]} cam={dolly(f, d, [3.4, 0.8, 10], [2.4, 1.2, 8.5], [-0.4, 4, -1.5], 42)} label="YEAR 3" labelPos="left" labelOpacity={ramp(f, w('Year'))} fogNear={10} fogFar={60}>
        <SwampFloor fuzz={150} spread={16} keep={[[0.8, -1, 1], [-2.2, -2, 0.9]]} />
        <Ridge p={[10, 0, -60]} haze={HAZE.day} />
        <Spire p={[-2.2, 0, -2]} h={6} />
        <CloudBank n={6} y={16} z={-55} w={140} />
        <Air n={140} p={[0, 3, 0]} box={[10, 6, 8]} />
        <Vee3D position={[0.8, 0.02, -1]} scale={tw(f, w('pass'), w('pass', 30), 2.2, 2.9)} body="tree" react={since(f, w('notice@2'))} expr={on(f, w('notice@2')) ? 'smug' : 'happy'} look={[-0.8, -0.4]} turn={on(f, w('notice@2')) ? -0.35 : 0} />
      </Shot>
    ),
  },
  {
    id: 'a2',
    section: 'Act 1',
    vo: "You're not alone up here either. Around you, more trees like you are coming up out of the swamp. <short pause> A few at first. Then dozens. Then a crowd, packed shoulder to shoulder in the mud.",
    sfx: [{ at: 0, s: 'wind', v: 0.2 }, { at: 'few', s: 'pop', v: 0.35 }, { at: 'dozens', s: 'pop', v: 0.4 }, { at: 'crowd', s: 'swish', v: 0.4 }],
    shot: (f, d, w) => {
      const n = on(f, w('crowd')) ? Math.round(tw(f, w('crowd'), w('crowd', 20), 24, 60)) : on(f, w('dozens')) ? Math.round(tw(f, w('dozens'), w('dozens', 15), 6, 24)) : on(f, w('few')) ? 6 : 2;
      return (
        <Shot mood="day" keyPos={[8, 10, 6]} cam={dolly(f, d, [0, 4, 12], [0, 9, 15], [0, 1.5, -2], 42, [0, 1, -4])} fogNear={14} fogFar={60}>
          <SwampFloor fuzz={120} spread={24} keep={[[0, 0, 1.2]]} />
          <Ridge p={[10, 0, -60]} haze={HAZE.day} />
          <Forest n={n} spread={20} z0={-1} />
          <Mist n={14} area={[-16, 16, -22, 0]} y={0.5} o={0.18} s={8} />
          <Air n={160} p={[0, 2.5, 0]} box={[14, 5, 12]} />
          <Vee3D position={[0, 0.02, 0]} scale={1.6} body="tree" react={since(f, w('crowd'))} expr={on(f, w('crowd')) ? 'shocked' : 'happy'} />
        </Shot>
      );
    },
  },
  {
    id: 'a3',
    section: 'Act 1',
    vo: "This is a forest. <short pause> Nobody has ever seen one, because there has never been one. <short pause> You're in one of the first forests on Earth.",
    sfx: [{ at: 'forest', s: 'shimmer', v: 0.4 }, { at: 'first', s: 'sting', v: 0.4 }],
    shot: (f, d, w) => (
      <Shot mood="day" keyPos={[-14, 12, -10]} cam={dolly(f, d, [-14, 9, 26], [-5, 15, 32], [0, 2, -6], 44)} label={on(f, w('first')) ? 'ONE OF THE FIRST FORESTS' : undefined} labelPos="top" labelSize={80} fogNear={22} fogFar={110}>
        <SwampFloor fuzz={90} spread={34} keep={[[0, 4, 1.2]]} />
        <Forest n={200} spread={40} z0={6} keep={[[0, 4, 1.4]]} />
        <Layers kind="trees" n={2} z={-34} c="#5E6A3C" haze={HAZE.day} h={9} w={200} />
        <Ridge p={[10, 0, -80]} haze={HAZE.day} />
        <CloudBank n={8} y={22} z={-70} w={180} />
        <Mist n={20} area={[-30, 30, -30, 6]} y={1.5} o={0.22} s={12} />
        <GodRays from={[-6, 18, -10]} n={8} len={22} spread={14} tilt={0.4} o={0.1} />
        <Vee3D position={[0, 0.02, 4]} scale={1.6} body="tree" react={since(f, w('first'))} expr="happy" />
      </Shot>
    ),
  },
  {
    id: 'a4',
    section: 'Act 1',
    vo: "The air tastes different under a canopy. It's shady. It's cooler. <short pause> Your dead twigs pile up below and rot into a dark, spongy soil.",
    sfx: [{ at: 0, s: 'wind', v: 0.18 }, { at: 'shady', s: 'swish', v: 0.3 }, { at: 'twigs', s: 'crunch', v: 0.4 }, { at: 'soil', s: 'squelch', v: 0.4 }],
    shot: (f, d, w) => (
      <Shot mood="warm" keyPos={[2, 9, -4]} cam={dolly(f, d, [1.6, 0.7, 5], [0.9, 0.45, 3.8], [0, 0.6, 0], 34, [0, 0.2, 0.4])} fogNear={4} fogFar={26} tint="rgba(80,120,60,0.18)">
        <SwampFloor fuzz={60} spread={10} c="#3E3324" keep={[[0, -0.6, 0.7]]} />
        <Forest n={60} spread={14} z0={0.5} keep={[[0, -0.6, 1.3], [1.2, 4.4, 1.2]]} />
        <GodRays from={[1, 8, -3]} n={9} len={10} spread={8} tilt={0.25} o={0.18} />
        <Air n={260} p={[0, 1.6, 0]} box={[8, 3.5, 7]} />
        {on(f, w('twigs')) ? <Particles kind="leaves" n={30} p={[0, 2.5, 0]} box={[5, 5, 4]} speed={1} start={w('twigs')} /> : null}
        <Scatter kind="twig" n={on(f, w('twigs')) ? 220 : 60} area={[-1.6, 1.6, -0.2, 1.4]} seed={77} colors={['#6E8A3E', '#7A6A44', '#5E7A34']} scale={[0.8, 1.6]} />
        <Vee3D position={[0, 0.02, -0.6]} scale={0.8} body="tree" react={since(f, w('soil'))} expr={on(f, w('soil')) ? 'smug' : 'happy'} look={on(f, w('twigs')) ? [0, -0.8] : [0, 1]} />
      </Shot>
    ),
  },
  {
    id: 'a5',
    section: 'Act 1',
    vo: "Gus approves. <short pause> Gus has grandchildren now. <short pause> Millipedes don't live very long. You're starting to realize trees do.",
    sfx: [{ at: 'Gus', s: 'crunch', v: 0.35 }, { at: 'grandchildren', s: 'pop', v: 0.4 }, { at: 'realize', s: 'ding', v: 0.3 }],
    shot: (f, d, w) => (
      <Shot mood="warm" keyPos={[2, 9, -4]} drift={0.6} cam={dolly(f, d, [0.4, 0.24, 1.3], [0.25, 0.22, 1.0], [0.1, 0.1, 0.2], 32)} label={on(f, w('grandchildren')) ? 'GUS + FAMILY' : undefined} labelPos="right" fogNear={1.5} fogFar={10} tint="rgba(80,120,60,0.14)">
        <SwampFloor fuzz={80} spread={4} c="#3E3324" keep={[[0.3, 0.3, 0.5], [-0.5, -0.4, 0.3]]} />
        <Scatter kind="twig" n={160} area={[-1.5, 1.5, -1, 1]} seed={78} colors={['#6E8A3E', '#7A6A44']} scale={[0.6, 1.2]} />
        <Air n={80} p={[0, 0.4, 0.2]} box={[2, 0.8, 1.5]} size={0.6} />
        <Millipede p={[0.3, 0, 0.2]} s={0.45} rotY={Math.PI} walk={0.4} />
        {on(f, w('grandchildren'))
          ? [0, 1, 2].map((i) => (
              <group key={i} scale={popAt(f, w('grandchildren') + i * 4)}>
                <Millipede p={[0.1 + i * 0.25 - (f - w('grandchildren')) * 0.002, 0, 0.45 + i * 0.1]} s={0.25} rotY={Math.PI + i * 0.4} walk={1} />
              </group>
            ))
          : null}
        <Vee3D position={[-0.5, 0.02, -0.4]} scale={0.25} body="tree" react={since(f, w('realize'))} expr={on(f, w('realize')) ? 'thinking' : 'happy'} look={[0.8, -0.8]} />
      </Shot>
    ),
  },
  {
    id: 'a6',
    section: 'Act 1',
    vo: "Your days are shorter than they should be. A day here is about twenty two hours. <short pause> And a year lasts about four hundred of them. The Moon is closer, and Earth spins faster.",
    sfx: [{ at: 'twenty', s: 'tick', v: 0.45 }, { at: 'four', s: 'tick', v: 0.45 }, { at: 'Moon', s: 'shimmer', v: 0.35 }],
    shot: (f, d, w) => (
      <Shot mood="night" keyPos={[6, 9, -20]} cam={dolly(f, d, [0, 1.6, 12], [0, 2.4, 9.5], [0, 3, -8], 40)} label={on(f, w('four')) ? '~400 DAYS' : on(f, w('twenty')) ? '~22 HOURS' : undefined} sub={on(f, w('four')) ? 'in a year' : on(f, w('twenty')) ? 'in a day' : undefined} labelPos="left" fogNear={20} fogFar={90}>
        <group rotation={[0, 0, f * 0.0025]}>
          <Stars />
        </group>
        <SwampFloor fuzz={80} spread={20} c="#2A2A26" keep={[[0, 2, 1.2]]} />
        <Forest n={50} spread={22} z0={-1} c="#4E4A30" keep={[[0, 2, 1.6]]} />
        <Ridge p={[10, 0, -60]} c="#1E2028" haze={HAZE.night} />
        <group position={[6, 9 + Math.sin(f / 40) * 0.3, -20]}>
          <mesh>
            <sphereGeometry args={[on(f, w('Moon')) ? 2.4 + pop(f, w('Moon')) * 0.2 : 1.8, 40, 28]} />
            <meshStandardMaterial color="#E8E4D8" emissive="#CFCBC0" emissiveIntensity={0.7} />
          </mesh>
          <Glow p={[0, 0, 0]} s={10} c="#CFE0FF" o={0.35} />
        </group>
        <Mist n={14} area={[-18, 18, -20, 2]} y={0.5} o={0.12} s={8} c="#AFC0E0" />
        <Vee3D position={[0, 0.02, 2]} scale={1.2} body="tree" react={since(f, w('Moon'))} expr={on(f, w('Moon')) ? 'shocked' : 'thinking'} look={[0.6, 1]} turn={0.3} />
      </Shot>
    ),
  },
  {
    id: 'a7',
    section: 'Act 1',
    trans: 'whip',
    vo: "Year eight. You're about eight meters tall. <short pause> Twenty six feet of hollow, self repairing, slightly ridiculous trunk. <short pause> That's as big as your kind gets.",
    sfx: [{ at: 'eight', s: 'riser', v: 0.3 }, { at: 'Twenty', s: 'stamp', v: 0.4 }, { at: 'ridiculous', s: 'creak', v: 0.35 }],
    shot: (f, d, w) => {
      const sc = tw(f, 0, w('Twenty'), 2.9, 3.4);
      return (
        <Shot mood="day" keyPos={[8, 10, 6]} cam={dolly(f, d, [2, 0.6, 12], [1.6, 3.4, 11], [0, 1, 0], 38, [0, 4.4, 0])} label={on(f, w('Twenty')) ? '26 FT' : 'YEAR 8'} sub={on(f, w('Twenty')) ? 'about 8 meters' : undefined} labelPos="left" labelOpacity={ramp(f, w('Year'))} fogNear={10} fogFar={60}>
          <SwampFloor fuzz={120} spread={16} keep={[[0, 0, 1.2], [-3.5, -1, 0.9]]} />
          <Ridge p={[10, 0, -60]} haze={HAZE.day} />
          <Forest n={40} spread={22} z0={-3} />
          <Spire p={[-3.5, 0, -1]} h={6} />
          <Ruler p={[1.6, 0, 0.6]} h={sc * 2.3} show={tw(f, w('eight'), w('Twenty'), 0, 1)} />
          <Air n={140} p={[0, 3, 0]} box={[10, 6, 8]} />
          <Vee3D position={[0, 0.02, 0]} scale={sc} body="tree" react={since(f, w('Twenty'))} expr={on(f, w('gets')) ? 'deadpan' : 'smug'} />
        </Shot>
      );
    },
  },
  {
    id: 'a8',
    section: 'Act 1',
    vo: "Your roots are a different story. They're thin and shallow, and every year or two they die and you grow new ones. <short pause> You were never built to dig deep. You were built for the mud.",
    sfx: [{ at: 'roots', s: 'squelch', v: 0.4 }, { at: 'die', s: 'crunch', v: 0.35 }, { at: 'new', s: 'pop', v: 0.35 }, { at: 'mud', s: 'squelch', v: 0.4 }],
    shot: (f, d, w) => {
      const dead = on(f, w('die')) && !on(f, w('new'));
      const grow = on(f, w('new')) ? tw(f, w('new'), w('new', 18), 0.2, 1) : 1;
      return (
        <Shot mood="warm" keyPos={[4, 8, 6]} cam={dolly(f, d, [0.2, 0.5, 4.6], [0.5, 0.15, 3.8], [0, -0.25, 0], 34)} label={on(f, w('mud')) ? 'BUILT FOR MUD' : on(f, w('shallow')) ? 'SHALLOW ROOTS' : undefined} labelPos="right">
          <Ground a="#4E4330" b="#5E5A30" seed={3} flatR={20} />
          <Scatter kind="blade" n={500} area={[-6, 6, -9, -2.1]} seed={81} colors={['#5E8A3A', '#6F9A44']} />
          <Scatter kind="horsetail" n={160} area={[-6, 6, -9, -2.1]} seed={82} colors={['#5E8A3A', '#4E7034']} />
          {/* soil cut-away (top 0.03 above the ground so faces never share a plane) */}
          <B p={[0, -0.6, -0.5]} s={[8, 1.23, 3]} c="#3E3324" />
          {Array.from({ length: 30 }).map((_, i) => (
            <mesh key={i} position={[((i * 0.53) % 8) - 4, -0.15 - ((i * 37) % 11) * 0.09, 1.01]} rotation={[i, i * 2, 0]}>
              <dodecahedronGeometry args={[0.03 + (i % 4) * 0.015, 0]} />
              <meshStandardMaterial color="#6E6658" flatShading />
            </mesh>
          ))}
          {Array.from({ length: 12 }).map((_, i) => (
            <group key={i} position={[0, 0.03, 0.3]} rotation={[0, (i / 12) * Math.PI * 2, 0]}>
              <mesh position={[0, -0.1, 0.45 * grow]} rotation={[Math.PI / 2 + 0.25, 0, 0]} scale={[1, grow, 1]}>
                <capsuleGeometry args={[0.022, 0.8, 3, 5]} />
                <meshStandardMaterial color={dead ? '#6A5A44' : '#C9B48A'} />
              </mesh>
            </group>
          ))}
          <Air n={80} p={[0, 1, 0.5]} box={[5, 2, 3]} />
          <Vee3D position={[0, 0.02, 0.3]} scale={0.8} body="tree" react={since(f, w('die'))} expr={on(f, w('mud')) ? 'smug' : on(f, w('die')) ? 'scared' : 'thinking'} look={[0, -1]} />
        </Shot>
      );
    },
  },
  {
    id: 'a9',
    section: 'Act 1',
    trans: 'whip',
    vo: "Year twelve. News travels slowly in a world where nothing on land can run. <short pause> But your spores ride the wind, and the wind comes back from the east with something new.",
    sfx: [{ at: 0, s: 'wind', v: 0.25 }, { at: 'spores', s: 'swish', v: 0.4 }, { at: 'east', s: 'whoosh', v: 0.4 }],
    shot: (f, d, w) => (
      <Shot mood="day" keyPos={[10, 12, -6]} cam={dolly(f, d, [-3, 6, 10], [1, 7.5, 8], [2, 5, -6], 40, [8, 5, -10])} label="YEAR 12" labelPos="left" labelOpacity={ramp(f, w('Year'))} fogNear={14} fogFar={70}>
        <SwampFloor fuzz={100} spread={22} keep={[[-1, 0, 1.4]]} />
        <Forest n={80} spread={30} z0={0} keep={[[-1, 0, 1.8]]} wind={2} />
        <Ridge p={[20, 0, -60]} haze={HAZE.day} />
        <CloudBank n={8} y={14} z={-40} w={140} drift={10} />
        {on(f, w('spores')) ? <Drift n={240} p={[4, 5, -3]} box={[18, 5, 8]} dir={[0.06, -0.01]} speed={1.4} /> : null}
        <Vee3D position={[-1, 0.02, 0]} scale={2.4} body="tree" react={since(f, w('east'))} expr={on(f, w('new')) ? 'thinking' : 'neutral'} look={[1, 0.4]} turn={0.4} />
      </Shot>
    ),
  },
  {
    id: 'a10',
    section: 'Act 1',
    vo: "About twenty five miles away, on drier ground, a different kind of tree is standing. <short pause> It has real wood all the way through. Flat green leaves. <short pause> And roots that dig down deep and run out longer than a bus.",
    sfx: [{ at: 0, s: 'wind', v: 0.2 }, { at: 'tree', s: 'sting', v: 0.35 }, { at: 'wood', s: 'clunk', v: 0.35 }, { at: 'leaves', s: 'swish', v: 0.35 }, { at: 'bus', s: 'thud', v: 0.4 }],
    shot: (f, d, w) => (
      <Shot
        mood="day"
        keyPos={[-8, 12, 6]}
        cam={on(f, w('roots')) ? dolly(f - w('roots'), Math.max(1, d - w('roots')), [6, 5, 10], [4, 7, 9], [0, 0, 0], 40) : dolly(f, d, [4, 1.5, 13], [2, 2.6, 10], [0, 2.8, 0], 38)}
        label={on(f, w('bus')) ? 'LONGER THAN A BUS' : on(f, w('twenty')) ? '25 MILES EAST' : undefined}
        labelPos="left"
        fogNear={14}
        fogFar={70}
      >
        <Ground a="#7A6A44" b="#6E6A40" seed={6} hills={4} flatR={12} />
        <Scatter kind="blade" n={900} area={[-14, 14, -16, 6]} seed={91} keepOut={[[0, 0, 1.2]]} colors={['#6F9A44', '#7AA04A', '#5E8A3A']} scale={[0.6, 1.3]} />
        <Scatter kind="fern" n={140} area={[-14, 14, -16, 6]} seed={92} keepOut={[[0, 0, 1.4]]} colors={['#4E7A34', '#5E8A3A']} />
        <Scatter kind="rock" n={50} area={[-14, 14, -16, 6]} seed={93} keepOut={[[0, 0, 2]]} colors={['#8E8270', '#7E7462']} cast />
        <RivalTree p={[0, 0, 0]} s={1.1} roots={on(f, w('roots')) ? tw(f, w('roots'), w('bus'), 0, 1) : 0} />
        <RivalTree p={[-8, 0, -10]} s={0.9} />
        <RivalTree p={[9, 0, -12]} s={1} />
        <Layers kind="trees" n={2} z={-30} c="#3E5A34" haze={HAZE.day} h={10} w={180} />
        <Ridge p={[0, 0, -70]} haze={HAZE.day} />
        <GodRays from={[-5, 14, -2]} n={7} len={16} spread={8} tilt={0.35} o={0.12} />
        <Air n={160} p={[0, 2.5, 0]} box={[12, 5, 10]} />
      </Shot>
    ),
  },
  {
    id: 'a11',
    section: 'Act 1',
    vo: "Its name, when somebody finally gives it one, will be Archaeopteris. <short pause> You've never met it. <short pause> <short pause> You're already a little jealous.",
    sfx: [{ at: 'Archaeopteris', s: 'stamp', v: 0.45 }, { at: 'jealous', s: 'buzz', v: 0.2 }],
    shot: (f, d, w) => (
      <Shot
        mood="day"
        keyPos={[8, 10, 6]}
        drift={0.7}
        cam={dolly(f, d, [0, 2.2, 6.2], [0, 2.15, 4.4], [0, 1.85, 0], 32)}
        label={on(f, w('Archaeopteris')) ? 'ARCHAEOPTERIS' : undefined}
        sub={on(f, w('jealous')) ? 'the rival' : undefined}
        labelPos="top"
        labelSize={90}
        labelOpacity={ramp(f, w('Archaeopteris'))}
        tint={on(f, w('jealous')) ? 'rgba(120,200,80,0.22)' : undefined}
      >
        <SwampFloor fuzz={140} spread={10} keep={[[0, 0, 0.9]]} />
        <Forest n={40} spread={16} z0={-2} keep={[[0, 0, 2]]} />
        <Ridge p={[10, 0, -60]} haze={HAZE.day} />
        <Mist n={10} area={[-10, 10, -18, -4]} y={0.6} o={0.18} s={7} />
        <Air n={120} p={[0, 2, 0]} box={[6, 3, 5]} />
        <Vee3D position={[0, 0.02, 0]} scale={1.1} body="tree" react={since(f, w('jealous'))} expr={on(f, w('jealous')) ? 'deadpan' : on(f, w('met')) ? 'thinking' : 'neutral'} look={[1, 0.3]} turn={on(f, w('jealous')) ? 0.5 : 0.2} />
      </Shot>
    ),
  },
  {
    id: 'a12',
    section: 'Act 1',
    trans: 'whip',
    vo: "Year twenty. You've made more spores than you could ever count. Most land on dry ground and never wake up. <short pause> The lucky ones land in the mud, like you did. <short pause> Your grandchildren are all around you now.",
    sfx: [{ at: 'spores', s: 'swish', v: 0.4 }, { at: 'dry', s: 'thud', v: 0.25 }, { at: 'lucky', s: 'squelch', v: 0.4 }, { at: 'grandchildren', s: 'shimmer', v: 0.35 }],
    shot: (f, d, w) => {
      const kids: V3[] = [[-3, 0.02, 1.5], [-1.8, 0.02, 2.5], [2.2, 0.02, 1.5], [3.4, 0.02, 2.5], [-4.2, 0.02, 3], [4.4, 0.02, 3.2]];
      return (
        <Shot mood="day" keyPos={[8, 10, 6]} cam={dolly(f, d, [0, 4, 11], [0, 4.6, 9.2], [0, 2.4, 0], 40, [0, 1, 1.5])} label="YEAR 20" labelPos="left" labelOpacity={ramp(f, w('Year'))} fogNear={10} fogFar={60}>
          <SwampFloor fuzz={130} spread={16} keep={[[0, -1, 1.2], ...kids.map((k) => [k[0], k[2], 0.4] as [number, number, number])]} />
          <Ridge p={[10, 0, -60]} haze={HAZE.day} />
          <Forest n={40} spread={24} z0={-4} />
          {on(f, w('spores')) ? <Drift n={260} p={[0, 4, 0.5]} box={[12, 6, 7]} dir={[0, 0]} speed={1.6} /> : null}
          {on(f, w('lucky')) ? kids.map((k, i) => <Ripple key={i} p={[k[0], 0.04, k[2]]} at={w('lucky') + i * 4} max={0.9} c="#2E2618" o={0.5} />) : null}
          {on(f, w('grandchildren')) ? kids.map((k, i) => <Vee3D key={i} position={k} scale={0.25 * popAt(f, w('grandchildren') + i * 3)} body="tree" crown={0.4} expr="happy" />) : null}
          <Vee3D position={[0, 0.02, -1]} scale={2.4} body="tree" react={since(f, w('grandchildren'))} expr={on(f, w('grandchildren')) ? 'happy' : 'neutral'} look={[0, -0.6]} />
        </Shot>
      );
    },
  },
  {
    id: 'a13',
    section: 'Act 1',
    vo: "Every day the same. Sun. Rain. Gus's great great great grandchildren in the leaves. <short pause> <short pause> For a tree, this is a good life.",
    sfx: [{ at: 'Sun', s: 'shimmer', v: 0.3 }, { at: 'Rain', s: 'rain', v: 0.15 }, { at: "Gus's", s: 'crunch', v: 0.3 }, { at: 'good', s: 'ding', v: 0.3 }],
    shot: (f, d, w) => {
      const rain = on(f, w('Rain')) && !on(f, w("Gus's"));
      const gus = on(f, w("Gus's")) && !on(f, w('good'));
      return (
        <Shot
          mood={rain ? 'cool' : 'warm'}
          keyPos={on(f, w('good')) ? [-12, 4, -6] : [6, 10, 4]}
          cam={gus ? dolly(f - w("Gus's"), 60, [1.6, 0.35, 2.2], [1.3, 0.3, 1.9], [0.9, 0.1, 1.2], 32) : dolly(f, d, [0, 2, 7], [0, 2.2, 5.6], [0, 1.8, 0], 34)}
          label={on(f, w('good')) ? 'A GOOD LIFE.' : undefined}
          labelPos="right"
          tint={on(f, w('good')) ? 'rgba(255,170,80,0.2)' : undefined}
        >
          <SwampFloor fuzz={140} spread={12} keep={[[0, 0, 0.8]]} />
          <Forest n={40} spread={16} z0={-2} wind={rain ? 2.5 : 1} />
          <Ridge p={[10, 0, -60]} haze={rain ? HAZE.cool : HAZE.warm} />
          {!rain && !gus ? <GodRays from={[-3, 10, -6]} n={7} len={14} spread={8} tilt={0.35} o={0.15} /> : null}
          {rain ? <Rain n={600} p={[0, 4, -2]} box={[16, 9, 14]} /> : <Air n={140} p={[0, 2, 0]} box={[8, 3, 6]} />}
          {on(f, w("Gus's")) ? (
            <>
              <Millipede p={[0.9 - (f - w("Gus's")) * 0.004, 0, 1.2]} s={0.4} rotY={Math.PI} />
              <Millipede p={[1.3 - (f - w("Gus's")) * 0.004, 0, 1.45]} s={0.22} rotY={Math.PI + 0.3} />
            </>
          ) : null}
          <Vee3D position={[0, 0.02, 0]} scale={1.2} body="tree" react={since(f, w('good'))} expr={rain ? 'deadpan' : 'happy'} />
        </Shot>
      );
    },
  },

  /* ================= COMPLICATION ================= */
  {
    id: 'c1',
    section: 'Complication',
    trans: 'fade',
    vo: "Then, year thirty one. <short pause> It starts raining in the mountains and doesn't stop.",
    sfx: [{ at: 0, s: 'rain', v: 0.2 }, { at: 'raining', s: 'thunder', v: 0.45 }],
    shot: (f, d, w) => (
      <Shot mood="cool" keyPos={[-6, 10, -10]} cam={dolly(f, d, [0, 3, 18], [0, 4.5, 14], [0, 3, -20], 40)} label="YEAR 31" labelPos="left" labelOpacity={ramp(f, w('year'))} fogNear={8} fogFar={70} flash={on(f, w('raining')) ? lightningFlash(f - w('raining'), 70, 3) : 0}>
        <SwampFloor fuzz={100} spread={22} />
        <Forest n={80} spread={28} z0={-2} wind={3} />
        <Ridge p={[0, 0, -55]} c="#3E4048" haze={HAZE.cool} />
        <CloudBank dark n={14} y={10} z={-30} w={120} drift={6} />
        {on(f, w('raining')) ? <Bolt f={f - w('raining')} every={70} seed={3} z={-50} top={24} /> : null}
        {on(f, w('raining')) ? <Rain n={900} p={[0, 6, -4]} box={[30, 13, 30]} /> : <Rain n={200} p={[0, 8, -30]} box={[30, 12, 20]} o={0.35} />}
        <Mist n={14} area={[-20, 20, -40, -10]} y={3} o={0.25} s={14} c="#B8C2CC" />
      </Shot>
    ),
  },
  {
    id: 'c2',
    section: 'Complication',
    vo: "The rivers swell. The delta can't drain fast enough. <short pause> And this coast has a problem. The sea is creeping in. <short pause> <short pause> Water comes in from both sides.",
    sfx: [{ at: 0, s: 'rain', v: 0.2 }, { at: 'swell', s: 'waves', v: 0.25 }, { at: 'sea', s: 'rumble', v: 0.3 }, { at: 'both', s: 'heartbeat', v: 0.45 }],
    shot: (f, d, w) => (
      <Shot mood="cool" keyPos={[-6, 10, -10]} drift={on(f, w('both')) ? 2 : 1} cam={on(f, w('both')) ? dolly(f - w('both'), Math.max(1, d - w('both')), [-6, 8, 16], [-3, 5, 11], [0, 0, -2], 42) : dolly(f, d, [-10, 10, 20], [-6, 9, 17], [0, 0, -4], 42)} label={on(f, w('both')) ? 'BOTH SIDES.' : undefined} labelPos="right" fogNear={12} fogFar={80} flash={lightningFlash(f, 95, 5)}>
        <SwampFloor fuzz={60} spread={24} />
        <Forest n={90} spread={26} z0={0} wind={3} />
        <FloodWater h={tw(f, 0, d, 0.04, 0.4)} rough={2} />
        {/* the sea sliding in from the west */}
        <group position={[tw(f, w('sea'), d, -70, -38), 0, 0]}>
          <Water y={0.3} size={50} c="#3C6A7E" o={0.95} amp={0.12} speed={1.6} seg={30} />
        </group>
        <CloudBank dark n={14} y={12} z={-30} w={120} drift={6} />
        <Bolt f={f} every={95} seed={5} z={-45} top={24} />
        <Rain n={900} p={[0, 6, 0]} box={[34, 14, 34]} />
      </Shot>
    ),
  },
  {
    id: 'c3',
    section: 'Complication',
    vo: "The first night, it's up to your roots. <short pause> By morning, it's at your waist. <gasp> Thick with sand, washed down from the mountains.",
    sfx: [{ at: 0, s: 'rain', v: 0.2 }, { at: 'roots', s: 'squelch', v: 0.4 }, { at: 'waist', s: 'splash', v: 0.55 }, { at: 'sand', s: 'slide', v: 0.4 }],
    shot: (f, d, w) => {
      const night = !on(f, w('morning'));
      const h = night ? 0.25 : tw(f, w('morning'), w('waist'), 0.25, 1.3);
      return (
        <Shot
          mood={night ? 'night' : 'cool'}
          keyPos={night ? [4, 8, -6] : [-6, 10, -6]}
          drift={1.6}
          cam={dolly(f, d, [0, 1.6, 7], [0, 1.4, 5.6], [0, 1.3, 0], 34)}
          label={night ? 'NIGHT 1' : 'MORNING'}
          labelPos="left"
          fogNear={5}
          fogFar={30}
          shake={on(f, w('waist')) && f - w('waist') < 15 ? 0.5 : 0}
          flash={night ? lightningFlash(f, 60, 7) : 0}
        >
          <SwampFloor fuzz={60} spread={10} keep={[[0, 0, 0.8]]} />
          <Forest n={40} spread={16} z0={-2} wind={3.5} keep={[[0, 0, 1.6]]} />
          <FloodWater h={h} rough={2.5} />
          {on(f, w('sand')) ? <Particles kind="sand" n={180} p={[0, h - 0.3, 0]} box={[8, 0.6, 6]} speed={0.6} dir={[0.04, 0]} o={0.8} /> : null}
          <Splash p={[0, 1.3, 0.4]} at={w('waist')} n={30} power={0.8} r={0.04} />
          <Ripple p={[0, 1.33, 0]} at={w('waist')} max={3} c="#DCE6E2" o={0.6} />
          <Rain n={800} p={[0, 4, 0]} box={[14, 9, 12]} />
          <Vee3D position={[0, 0.02, 0]} scale={1.2} body="tree" react={since(f, w('waist'))} expr={on(f, w('waist')) ? 'scared' : 'shocked'} look={[0, -1]} />
        </Shot>
      );
    },
  },
  {
    id: 'c4',
    section: 'Complication',
    vo: "You can't run. Trees never can. <short pause> And your roots, the shallow ones, built for the mud, have nothing to hold onto.",
    sfx: [{ at: 0, s: 'rain', v: 0.18 }, { at: 'run', s: 'heartbeat', v: 0.45 }, { at: 'nothing', s: 'creak', v: 0.45 }],
    shot: (f, d, w) => (
      <Shot mood="cool" keyPos={[-6, 10, -6]} drift={2} cam={dolly(f, d, [0, 1.6, 4], [0, 1.5, 3.1], [0, 1.4, 0], 30)} label={on(f, w('run')) && !on(f, w('roots')) ? "CAN'T RUN." : undefined} labelPos="right" shake={on(f, w('nothing')) ? 0.4 : 0}>
        <SwampFloor fuzz={20} spread={8} keep={[[0, 0, 0.8]]} />
        <Forest n={20} spread={14} z0={-3} wind={3.5} />
        <FloodWater h={1.35} rough={2.5} />
        <Rain n={600} p={[0, 3, 0]} box={[10, 7, 8]} />
        <Mist n={10} area={[-8, 8, -14, -2]} y={1.6} o={0.25} s={6} c="#B8C2CC" />
        <Vee3D position={[0, 0.02, 0]} scale={1.2} body="tree" react={since(f, w('run'))} expr="scared" tilt={on(f, w('nothing')) ? Math.sin(f / 6) * 0.08 : 0} />
      </Shot>
    ),
  },
  {
    id: 'c5',
    section: 'Complication',
    vo: "The trees around you start to lean. <short pause> Then fall. <short pause> <short pause> Gus is gone. You hope he climbed.",
    sfx: [{ at: 'lean', s: 'creak', v: 0.5 }, { at: 'fall', s: 'crack', v: 0.6 }, { at: 'fall', s: 'splash', v: 0.5, shift: 10 }, { at: 'gone', s: 'sting', v: 0.3 }],
    shot: (f, d, w) => {
      const F = w('fall');
      const lean = tw(f, w('lean'), F, 0, 0.25) + tw(f, F, F + 20, 0, 1.2);
      const trees: [number, number][] = [[-4, -1.5], [-2.4, -2.5], [2.6, -1.5], [4.2, -2.5]];
      return (
        <Shot mood="cool" keyPos={[-6, 10, -6]} drift={1.6} cam={dolly(f, d, [0, 3, 10], [0, 2.6, 8.4], [0, 2, -2], 38)} label={on(f, w('Gus')) ? 'GUS?' : undefined} labelPos="left" fogNear={8} fogFar={40} shake={on(f, F + 18) && f < F + 34 ? 0.8 : 0}>
          <SwampFloor fuzz={20} spread={16} keep={[[0, 0, 0.8]]} />
          <Forest n={30} spread={22} z0={-6} wind={4} />
          {trees.map(([x, z]) => (
            <TwigTree key={x} p={[x, 0, z]} h={3.4} lean={(x < 0 ? 1 : -1) * lean} wind={3} />
          ))}
          {trees.map(([x, z], i) => (
            <Splash key={`s${i}`} p={[x + (x < 0 ? -2.6 : 2.6), 1.35, z]} at={F + 18 + i * 2} n={40} power={1.1} r={0.05} />
          ))}
          <FloodWater h={1.35} rough={2.5} />
          <Rain n={700} p={[0, 3, 0]} box={[16, 8, 12]} />
          <Vee3D position={[0, 0.02, 0]} scale={1.2} body="tree" react={since(f, F + 18)} expr={on(f, w('hope')) ? 'deadpan' : 'scared'} look={[on(f, w('Gus')) ? -0.6 : 0, -1]} turn={on(f, w('Gus')) ? -0.4 : 0} />
        </Shot>
      );
    },
  },
  {
    id: 'c6',
    section: 'Complication',
    vo: "When the water finally drops, you're still standing. Mostly. <short pause> Your crown is gone. Your trunk snapped a little above your knees.",
    sfx: [{ at: 'drops', s: 'slide', v: 0.4 }, { at: 'crown', s: 'crack', v: 0.45 }, { at: 'snapped', s: 'thud', v: 0.4 }],
    shot: (f, d, w) => (
      <Shot mood="cool" keyPos={[-6, 10, -6]} cam={dolly(f, d, [0, 1.2, 4.2], [0, 1.1, 3.4], [0, 0.9, 0], 30)} label={on(f, w('Mostly')) ? 'MOSTLY.' : undefined} labelPos="right" tint="rgba(120,130,150,0.25)">
        <SwampFloor fuzz={0} spread={8} c="#7A6A4A" keep={[[0, 0, 0.8]]} />
        <Scatter kind="twig" n={260} area={[-5, 5, -6, 2]} seed={61} keepOut={[[0, 0, 0.6]]} colors={['#6A5A3A', '#5E8F3E', '#7A6A44']} scale={[1, 2.4]} />
        {[[-2.6, -2.2, 1.1], [2.8, -2.8, -1.2], [-3.6, -4, 1.3]].map(([x, z, r], i) => (
          <TwigTree key={i} p={[x, 0.15, z]} h={3} lean={r} crown={false} wind={0} />
        ))}
        <FloodWater h={tw(f, 0, w('drops', 20), 1.3, 0.04)} />
        {on(f, w('crown')) ? <Particles kind="leaves" n={24} p={[0, 2, 0]} box={[3, 2, 2]} speed={1.5} start={w('crown')} c="#5E8F3E" /> : null}
        <Mist n={10} area={[-8, 8, -14, -2]} y={0.4} o={0.25} s={6} c="#B8C2CC" />
        <Vee3D position={[0, 0.02, 0]} scale={1.2} body="tree" crown={on(f, w('crown')) ? 0 : 0.4} tint="#5E5A3A" react={since(f, w('crown'))} expr={on(f, w('snapped')) ? 'deadpan' : 'scared'} />
      </Shot>
    ),
  },
  {
    id: 'c7',
    section: 'Complication',
    vo: "And the sand keeps coming. <short pause> It fills the hollow middle of your trunk. It buries what's left of you, standing up, right where you grew. <short pause> <short pause> And then it's quiet.",
    sfx: [{ at: 'sand', s: 'slide', v: 0.45 }, { at: 'fills', s: 'slide', v: 0.4 }, { at: 'buries', s: 'rumble', v: 0.35 }, { at: 'quiet', s: 'drone', v: 0.3 }],
    shot: (f, d, w) => {
      const h = tw(f, w('sand'), w('standing'), 0, 2.2);
      const quiet = on(f, w('quiet'));
      return (
        <Shot mood={quiet ? 'night' : 'cool'} keyPos={[-6, 10, -6]} cam={{ pos: [tw(f, 0, d, 0.6, -0.4), 1.7 + h * 0.9 + (quiet ? tw(f, w('quiet'), d, 0, 1.2) : 0), 5.6 - h * 0.4], target: [0, 1.1 + h * 0.55, 0], fov: 32 }} label={quiet ? 'QUIET.' : undefined} labelPos="right" fogNear={6} fogFar={26}>
          <Ground a="#7A6A4A" b="#8A7A56" seed={11} hills={1} />
          <Vee3D position={[0, 0.02, 0]} scale={1.2} body="tree" crown={0} tint="#5E5A3A" react={since(f, w('buries'))} expr={on(f, w('buries')) ? 'deadpan' : 'scared'} />
          {h > 0.01 ? <B p={[0, h / 2, -1]} s={[14, h, 8]} c="#B59A6A" cast={false} /> : null}
          {h > 0.01 ? <Ground a="#B59A6A" b="#C9AE7A" size={40} hills={0} y={h + 0.01} seed={12} flatR={40} /> : null}
          {!quiet && on(f, w('sand')) ? <Particles kind="sand" n={500} p={[0, h + 2.5, 0]} box={[10, 5, 5]} speed={1.4} dir={[0.01, 0]} /> : null}
          {quiet ? <Air n={90} p={[0, 3, 0]} box={[6, 3, 4]} c="#C9D3E6" size={0.8} /> : null}
        </Shot>
      );
    },
  },
  {
    id: 'c8',
    section: 'Complication',
    trans: 'dip',
    vo: "It's not just you. Where you stood, this happens again and again. <short pause> The sea rises, the forest drowns, the mud comes back, and a new forest grows on top. <short pause> Three forests, stacked like floors in a building.",
    sfx: [{ at: 'again', s: 'whoosh', v: 0.35 }, { at: 'drowns', s: 'splash', v: 0.4 }, { at: 'grows', s: 'pop', v: 0.35 }, { at: 'Three', s: 'stamp', v: 0.45 }],
    shot: (f, d, w) => {
      const floors = on(f, w('Three')) ? 3 : on(f, w('grows')) ? 2 : 1;
      const drown = on(f, w('drowns')) && !on(f, w('grows'));
      const a = tw(f, 0, d, -0.35, 0.35);
      return (
        <Shot mood="warm" sky={false} keyPos={[5, 9, 6]} cam={{ pos: [Math.sin(a) * 12, 2.2 + floors * 0.5, Math.cos(a) * 12], target: [0, 1.4 + floors * 0.4, 0], fov: 38 }} label={on(f, w('Three')) ? '3 FORESTS' : undefined} sub={on(f, w('Three')) ? 'stacked' : undefined} labelPos="left">
          <VoidFloor />
          <Air n={120} p={[0, 2.5, 0]} box={[10, 5, 5]} />
          {Array.from({ length: floors }).map((_, k) => {
            const top = k === floors - 1;
            const g = top ? popAt(f, k === 0 ? 0 : k === 1 ? w('grows') : w('Three')) : 1;
            return (
              <group key={k} position={[0, k * 1.6, 0]}>
                <B p={[0, -0.3, 0]} s={[9, 0.6, 3]} c={k % 2 ? '#BFA67A' : '#C9B48A'} />
                <B p={[0, 0.03, 0]} s={[9, 0.06, 3]} c="#3E3324" cast={false} />
                {top ? (
                  <group scale={[1, g, 1]}>
                    <Forest n={14} spread={8} z0={1.2} grow={0.35} keep={[]} seed={k + 5} />
                  </group>
                ) : (
                  [-3, -1.5, 0, 1.5, 3].map((x) => <StoneStump key={x} p={[x, 0.06, 0]} s={0.5} rotY={x} />)
                )}
                {top && drown ? (
                  <mesh position={[0, 0.6, 0]}>
                    <boxGeometry args={[9.02, 1.2, 3.02]} />
                    <meshStandardMaterial color="#3C6A7E" transparent opacity={0.6} />
                  </mesh>
                ) : null}
              </group>
            );
          })}
        </Shot>
      );
    },
  },
  {
    id: 'c9',
    section: 'Complication',
    vo: "Even your rival doesn't escape. Twenty five miles east, a flood wipes out the forest of deep roots too. <short pause> It leaves fish behind on the forest floor. <sigh>",
    sfx: [{ at: 'flood', s: 'splash', v: 0.45 }, { at: 'wipes', s: 'crack', v: 0.4 }, { at: 'fish', s: 'squelch', v: 0.35 }],
    shot: (f, d, w) => {
      const fish = on(f, w('fish'));
      return (
        <Shot mood="cool" keyPos={[-6, 10, -6]} cam={dolly(f, d, [3, 2.4, 9], [2, 1.5, 7], [0, 0.8, 0], 36, [1.4, 0.2, 1.2])} label={fish ? 'FISH.' : undefined} labelPos="right" fogNear={10} fogFar={45} shake={on(f, w('wipes')) && !on(f, w('wipes', 20)) ? 0.6 : 0}>
          <Ground a="#7A6A44" b="#6A5E3E" seed={6} hills={3} />
          <Scatter kind="rock" n={40} area={[-10, 10, -10, 4]} seed={95} colors={['#8E8270', '#7E7462']} cast />
          <RivalTree p={[-1.5, 0, -2]} s={0.9} roots={1} />
          <group rotation={[0, 0, on(f, w('wipes')) ? -tw(f, w('wipes'), w('wipes', 20), 0, 1.3) : 0]} position={[5, 0, -5]}>
            <RivalTree p={[0, 0, 0]} s={0.8} />
          </group>
          <FloodWater h={fish ? 0.04 : tw(f, w('flood'), w('wipes'), 0.04, 1.6)} rough={2.5} />
          <Splash p={[0, 1.5, 0]} at={w('flood')} n={40} power={1.2} />
          {fish
            ? [[1, 1], [2.4, 0.4], [0.2, 2], [3, 1.8]].map(([x, z], i) => (
                <group key={i} rotation={[0, 0, Math.sin(f / 3 + i) * 0.15 * Math.max(0, 1 - (f - w('fish')) / 60)]}>
                  <Fish p={[x, 0.1, z]} rotY={i * 1.3} />
                </group>
              ))
            : null}
          <Mist n={10} area={[-10, 10, -14, -2]} y={0.5} o={0.25} s={6} c="#B8C2CC" />
        </Shot>
      );
    },
  },

  /* ================= ACT 2 ================= */
  {
    id: 'r1',
    section: 'Act 2',
    trans: 'fade',
    vo: "Year one thousand. The sand in your trunk has hardened. <short pause> You're not a tree anymore. You're the shape of one, in stone.",
    sfx: [{ at: 0, s: 'drone', v: 0.3 }, { at: 'hardened', s: 'stamp', v: 0.4 }, { at: 'stone', s: 'clunk', v: 0.45 }],
    shot: (f, d, w) => (
      <Shot mood="night" sky={false} keyPos={[4, 6, 8]} cam={dolly(f, d, [0, 0.6, 7], [0, 0.2, 5.4], [0, -0.7, 0], 34)} label={on(f, w('stone')) ? 'STONE.' : 'YEAR 1,000'} labelPos="left" labelOpacity={ramp(f, w('Year'))} fogNear={8} fogFar={30}>
        <RockLayers top={0} />
        <Glow p={[0, -1.8, -0.2]} s={4} c="#8FA8D0" o={on(f, w('hardened')) ? 0.25 : 0.1} />
        <Particles kind="dust" n={120} p={[0, -1.5, 0.6]} box={[6, 3, 1.5]} speed={0.3} c="#C9D3E6" size={0.7} />
        <Vee3D position={[0, -2.2, 0]} scale={1.1} body="tree" crown={0} tint={on(f, w('hardened')) ? STONE : '#5E5A3A'} react={since(f, w('hardened'))} expr="deadpan" />
      </Shot>
    ),
  },
  {
    id: 'r2',
    section: 'Act 2',
    trans: 'whip',
    vo: "Year ten thousand. Above you, forests are spreading across every continent. <short pause> Trees like you changed the ground, the rivers, the air. As one scientist put it, trees probably changed everything.",
    sfx: [{ at: 0, s: 'wind', v: 0.2 }, { at: 'spreading', s: 'swish', v: 0.4 }, { at: 'everything', s: 'sting', v: 0.4 }],
    shot: (f, d, w) => (
      <Shot mood="day" keyPos={[-10, 14, -8]} cam={dolly(f, d, [-10, 12, 26], [-3, 20, 34], [0, 2, -8], 46)} label={on(f, w('everything')) ? 'CHANGED EVERYTHING' : 'YEAR 10,000'} labelPos="top" labelSize={on(f, w('everything')) ? 80 : 110} labelOpacity={ramp(f, w('Year'))} fogNear={22} fogFar={120}>
        <Ground a="#4E6A3A" b="#5E7A44" seed={14} hills={5} />
        <Forest n={Math.round(tw(f, w('spreading'), w('ground'), 30, 220))} spread={60} z0={10} />
        <Layers kind="trees" n={3} z={-40} c="#3E5A34" haze={HAZE.day} h={10} w={240} />
        <River3D p={[0, 0.03, -2]} len={60} />
        <Ridge p={[10, 0, -90]} haze={HAZE.day} />
        <CloudBank n={10} y={24} z={-60} w={200} drift={8} />
        <Mist n={18} area={[-40, 40, -40, 6]} y={2} o={0.2} s={14} />
      </Shot>
    ),
  },
  {
    id: 'r3',
    section: 'Act 2',
    vo: "Some of it wasn't kind. <short pause> Some researchers think the deep roots of your rival's kind pulled so many nutrients out of the rock that they washed into the seas. <short pause> Algae bloomed, the water lost its oxygen, and huge numbers of sea creatures died.",
    sfx: [{ at: 'kind', s: 'drone', v: 0.3 }, { at: 'washed', s: 'slide', v: 0.4 }, { at: 'Algae', s: 'bubble', v: 0.45 }, { at: 'died', s: 'sting', v: 0.4 }],
    shot: (f, d, w) => {
      const green = tw(f, w('Algae'), w('oxygen'), 0, 1);
      const sea = new THREE.Color('#2F6F93').lerp(new THREE.Color('#4E7A3A'), green).getStyle();
      return (
        <Shot mood={on(f, w('died')) ? 'night' : 'day'} keyPos={[-8, 12, -6]} cam={dolly(f, d, [0, 6, 16], [0, 4, 12], [0, 0, -4], 40)} label={on(f, w('oxygen')) ? 'NO OXYGEN' : undefined} labelPos="left" fogNear={12} fogFar={70}>
          <Water y={0} size={120} c={sea} o={1} amp={0.1} speed={0.8} seg={60} />
          <group position={[-6, 0, 6]}>
            <Ground a="#7A6A44" b="#6E6A40" size={16} hills={0} y={0.05} seed={4} flatR={20} />
            <RivalTree p={[0, 0.05, 0]} s={0.7} roots={1} />
            <RivalTree p={[2.5, 0.05, -2]} s={0.55} roots={0.6} />
          </group>
          {on(f, w('washed')) ? <Particles kind="sand" n={160} p={[-2, 0.3, 3]} box={[6, 0.5, 4]} speed={0.6} dir={[0.04, -0.02]} c="#8A6A3A" o={0.7} /> : null}
          {on(f, w('Algae')) ? <Particles kind="bubbles" n={120} p={[2, 0.4, -2]} box={[16, 0.8, 12]} speed={0.6} /> : null}
          {on(f, w('died'))
            ? [[1, 2], [3, -1], [-2, 0], [4, 3], [0, -3], [6, 1], [-4, -3]].map(([x, z], i) => (
                <group key={i} position={[0, Math.sin(f / 20 + i) * 0.03, 0]}>
                  <Fish p={[x, 0.12, z]} rotY={i} />
                </group>
              ))
            : null}
          <CloudBank n={6} y={18} z={-60} w={160} dark={on(f, w('died'))} />
        </Shot>
      );
    },
  },
  {
    id: 'r4',
    section: 'Act 2',
    vo: "It's still debated. <short pause> But if it's true, your family helped cause one of the biggest extinctions ever. <gasp> <short pause> Nobody asked the trees.",
    sfx: [{ at: 'debated', s: 'paper', v: 0.35 }, { at: 'extinctions', s: 'boom', v: 0.5 }],
    shot: (f, d, w) => (
      <Shot mood="night" sky={false} keyPos={[4, 6, 8]} cam={dolly(f, d, [0, 0.6, 6], [0, 0.4, 4.8], [0, -0.8, 0], 34)} label={on(f, w('Nobody')) ? 'NOBODY ASKED.' : on(f, w('debated')) ? 'STILL DEBATED' : undefined} labelPos="right" fogNear={8} fogFar={30} shake={on(f, w('extinctions')) && !on(f, w('extinctions', 18)) ? 0.7 : 0} flash={on(f, w('extinctions')) && !on(f, w('extinctions', 4)) ? 0.3 : 0}>
        <RockLayers top={0} />
        {on(f, w('extinctions')) ? <Particles kind="ash" n={120} p={[0, -0.8, 0.8]} box={[6, 3, 1]} speed={1.5} start={w('extinctions')} c="#A89C86" /> : null}
        <Particles kind="dust" n={80} p={[0, -1.5, 0.6]} box={[6, 3, 1.5]} speed={0.3} c="#C9D3E6" size={0.7} />
        <Vee3D position={[0, -2.2, 0]} scale={1.1} body="tree" crown={0} tint={STONE} react={since(f, w('extinctions'))} expr={on(f, w('Nobody')) ? 'deadpan' : on(f, w('extinctions')) ? 'shocked' : 'thinking'} />
      </Shot>
    ),
  },
  {
    id: 'r5',
    section: 'Act 2',
    trans: 'whip',
    vo: "Year sixty million. Somewhere, an insect flies for the first time. <short pause> The first wings on Earth. You miss it. You're underground.",
    sfx: [{ at: 'insect', s: 'buzz', v: 0.35 }, { at: 'wings', s: 'swish', v: 0.4 }, { at: 'underground', s: 'thud', v: 0.35 }],
    shot: (f, d, w) => {
      const under = on(f, w('miss'));
      const ix = Math.sin(f / 30) * 2;
      const iy = 2.2 + Math.sin(f / 15) * 0.3;
      return (
        <Shot
          mood={under ? 'night' : 'day'}
          sky={!under}
          keyPos={under ? [4, 6, 8] : [-8, 12, -4]}
          cam={under ? dolly(f, d, [0, 0.6, 6], [0, 0.4, 5], [0, -0.8, 0], 34) : { pos: [ix * 0.6, iy + 0.3, 4.6], target: [ix, iy, 1], fov: 34 }}
          label={under ? 'UNDERGROUND.' : on(f, w('wings')) ? 'FIRST WINGS' : 'YEAR 60,000,000'}
          labelPos="left"
          labelSize={on(f, w('wings')) || under ? 110 : 90}
          labelOpacity={ramp(f, w('Year'))}
          fogNear={10}
          fogFar={46}
        >
          {under ? (
            <>
              <RockLayers top={0} />
              <Particles kind="dust" n={80} p={[0, -1.5, 0.6]} box={[6, 3, 1.5]} speed={0.3} c="#C9D3E6" size={0.7} />
              <Vee3D position={[0, -2.2, 0]} scale={1.1} body="tree" crown={0} tint={STONE} react={since(f, w('underground'))} expr="deadpan" look={[0, 1]} />
            </>
          ) : (
            <>
              <Ground a="#4E6A3A" b="#5E7A44" seed={15} hills={3} />
              <Scatter kind="fern" n={300} area={[-10, 10, -14, 4]} seed={51} colors={['#4E7A34', '#5E8A3A', '#3E6A2E']} scale={[1, 2.2]} />
              <Forest n={60} spread={26} z0={-3} keep={[[0, 1, 3]]} />
              <GodRays from={[-3, 10, -4]} n={7} len={12} spread={8} tilt={0.3} o={0.14} />
              <Air n={140} p={[0, 2, 1]} box={[8, 3, 6]} />
              <Flyer p={[ix, iy, 1]} s={1.4} />
            </>
          )}
        </Shot>
      );
    },
  },
  {
    id: 'r6',
    section: 'Act 2',
    vo: "Year one hundred and fifty million. Dinosaurs. <short pause> Year two hundred and fifty five million. Flowers. <short pause> Year three hundred and nineteen million. An asteroid. <short pause> No more dinosaurs.",
    sfx: [{ at: 'Dinosaurs', s: 'thud', v: 0.5 }, { at: 'Flowers', s: 'pop', v: 0.45 }, { at: 'asteroid', s: 'riser', v: 0.35, shift: -20 }, { at: 'asteroid', s: 'boom', v: 0.6, shift: 20 }],
    shot: (f, d, w) => {
      const stage = on(f, w('asteroid')) ? 3 : on(f, w('Flowers')) ? 2 : 1;
      const lab = stage === 3 ? (on(f, w('No')) ? 'NO MORE DINOSAURS.' : 'YEAR 319,000,000') : stage === 2 ? 'YEAR 255,000,000' : 'YEAR 150,000,000';
      const hit = w('asteroid', 20);
      const after = stage === 3 && on(f, hit);
      return (
        <Shot
          mood={after ? 'night' : 'day'}
          keyPos={after ? [0, 6, -10] : [-8, 12, -4]}
          cam={stage === 1 ? dolly(f, w('Flowers'), [6, 1.5, 12], [3, 2.6, 11], [0, 2, 0], 40) : stage === 2 ? { pos: [0, 0.9, 4.6], target: [0, 0.6, 1.4], fov: 36 } : dolly(f - w('asteroid'), Math.max(1, d - w('asteroid')), [0, 3, 16], [0, 4, 18], [0, 4, -8], 44)}
          label={lab}
          labelPos="top"
          labelSize={80}
          shake={after && !on(f, hit + 30) ? 1.2 : 0}
          flash={after && !on(f, hit + 6) ? 0.9 : 0}
          tint={after ? 'rgba(255,90,40,0.3)' : undefined}
          fogNear={14}
          fogFar={70}
        >
          <Ground a={after ? '#3E3A34' : '#5E7A44'} b={after ? '#4E3E30' : '#6E7A4A'} seed={16} hills={4} />
          <Scatter kind="fern" n={after ? 1 : 400} area={[-14, 14, -16, 6]} seed={52} keepOut={[[0, -2, 3]]} colors={['#4E7A34', '#5E8A3A']} scale={[1, 2.2]} />
          {[[-6, -4, 1.4], [7, -6, 1.6], [-10, -10, 1.8], [11, -12, 1.5], [-3, -14, 1.7]].map(([x, z, s], i) => (
            <group key={i} rotation={[0, 0, after ? (x < 0 ? 0.25 : -0.25) * tw(f, hit, hit + 20, 0, 1) : 0]} position={[x, 0, z]}>
              <Pine p={[0, 0, 0]} s={s} />
            </group>
          ))}
          {stage === 1 || (stage === 3 && !on(f, w('No'))) ? <Dino p={[stage === 1 ? tw(f, 0, w('Flowers'), 2, -1) : -1, 0, -2]} s={1.1} rotY={Math.PI} walk={stage === 1 ? 1 : 0.3} /> : null}
          {stage === 2
            ? [-2, -1.2, -0.4, 0.4, 1.2, 2, -1.6, 0, 1.6].map((x, i) => (
                <group key={i} scale={popAt(f, w('Flowers') + i * 2)}>
                  <Flower3D p={[x, 0, 1 + (i % 3) * 0.5]} s={1.4} c={i % 2 ? '#E8A0B8' : '#F2C94C'} />
                </group>
              ))
            : null}
          {stage === 2 ? <Air n={120} p={[0, 1, 1.5]} box={[5, 1.5, 3]} /> : null}
          {stage === 3 && !on(f, hit) ? <Asteroid p={[tw(f, w('asteroid', -20), hit, 14, 0), tw(f, w('asteroid', -20), hit, 22, 1), -18]} s={1.6} /> : null}
          {after ? (
            <>
              <Ripple p={[0, 0.1, -18]} at={hit} max={40} len={50} c="#FFB35A" o={0.8} />
              <Glow p={[0, 3, -20]} s={tw(f, hit, hit + 20, 4, 30)} c="#FF7A3A" o={0.6} />
              <Particles kind="embers" n={260} p={[0, 4, -10]} box={[30, 10, 20]} speed={1.5} start={hit} />
              <Particles kind="ash" n={300} p={[0, 5, -6]} box={[30, 10, 20]} speed={1} start={hit} />
            </>
          ) : null}
        </Shot>
      );
    },
  },
  {
    id: 'r7',
    section: 'Act 2',
    vo: "And your rival's family wins. Its close relatives become the trees with seeds. <short pause> Every pine, every oak, every apple tree is from its side of the family. <short pause> Your kind, the hollow ones, die out completely.",
    sfx: [{ at: 0, s: 'birds', v: 0.18 }, { at: 'pine', s: 'pop', v: 0.4 }, { at: 'oak', s: 'pop', v: 0.4 }, { at: 'apple', s: 'pop', v: 0.4 }, { at: 'die', s: 'sting', v: 0.35 }],
    shot: (f, d, w) => {
      const die = on(f, w('die'));
      return (
        <Shot mood={die ? 'night' : 'day'} keyPos={[-8, 12, 6]} cam={dolly(f, d, [0, 2.4, 11], [0, 2.8, 9.2], [0, 2, 0], 38)} label={die ? 'GONE.' : on(f, w('wins')) ? 'THE RIVAL WINS' : undefined} labelPos="top" labelSize={90} fogNear={12} fogFar={60}>
          <Ground a="#5E8A4A" b="#4E7A3A" seed={17} hills={4} />
          <Scatter kind="blade" n={1200} area={[-12, 12, -10, 6]} seed={53} keepOut={[[-4, 0, 1.2], [0, -1, 1.4], [4, 0, 1.4], [7, -3, 0.8]]} colors={['#5E8A3A', '#6F9A44', '#7AA04A']} />
          <Layers kind="trees" n={2} z={-26} c="#2F5E3A" haze={die ? HAZE.night : HAZE.day} h={9} w={180} />
          <CloudBank n={7} y={16} z={-50} w={140} dark={die} />
          <group scale={popAt(f, w('pine'))}>
            <Pine p={[-4, 0, 0]} s={1.3} />
          </group>
          <group scale={popAt(f, w('oak'))}>
            <Oak p={[0, 0, -1]} s={1.2} />
          </group>
          <group scale={popAt(f, w('apple'))}>
            <Oak p={[4, 0, 0]} s={1.1} apples />
          </group>
          <group position={[7, -tw(f, w('die'), w('die', 30), 0, 3.6), -3]}>
            <TwigTree p={[0, 0, 0]} h={2.6} c="#6F6A3C" />
          </group>
          {die ? <Particles kind="ash" n={60} p={[7, 1.5, -3]} box={[2, 3, 2]} speed={1} start={w('die')} /> : <Air n={140} p={[0, 2, 0]} box={[12, 4, 6]} />}
        </Shot>
      );
    },
  },

  /* ================= TWIST ================= */
  {
    id: 't1',
    section: 'Twist',
    trans: 'fade',
    vo: "Year three hundred and eighty five million. <short pause> Autumn, eighteen sixty nine. <short pause> <short pause> It starts raining in the mountains and doesn't stop.",
    sfx: [{ at: 0, s: 'rain', v: 0.2 }, { at: 'eighteen', s: 'stamp', v: 0.45 }, { at: 'raining', s: 'thunder', v: 0.45 }],
    shot: (f, d, w) => (
      <Shot mood="cool" keyPos={[-6, 10, -8]} cam={dolly(f, d, [0, 4, 16], [0, 3, 12], [0, 2, -6], 40)} label={on(f, w('eighteen')) ? '1869' : 'YEAR 385,000,000'} labelPos="left" labelSize={on(f, w('eighteen')) ? 140 : 90} labelOpacity={ramp(f, w('Year'))} fogNear={10} fogFar={70} flash={on(f, w('raining')) ? lightningFlash(f - w('raining'), 80, 9) : 0}>
        <Ground a="#5E7A44" b="#7A6A3A" seed={18} hills={4} />
        <Scatter kind="blade" n={900} area={[-16, 16, -14, 8]} seed={54} colors={['#6E7A3A', '#8A7A3A', '#5E7A44']} />
        <Ridge p={[0, 0, -60]} c="#3E4048" haze={HAZE.cool} />
        <House3D p={[-6, 0, -6]} c="#D9CFBC" lit />
        <House3D p={[2, 0, -9]} c="#E2D6C0" roof="#5A3A2E" lit />
        <House3D p={[8, 0, -14]} c="#CFC4B0" lit />
        {[-10, 7, 10, -3].map((x, i) => (
          <Oak key={x} p={[x, 0, -4 - i * 2]} s={1.1} />
        ))}
        <Particles kind="leaves" n={60} p={[0, 3, -4]} box={[24, 6, 12]} speed={1.2} dir={[0.04, 0]} c="#C9822E" />
        <CloudBank dark n={12} y={12} z={-30} w={120} drift={5} />
        {on(f, w('raining')) ? <Bolt f={f - w('raining')} every={80} seed={9} z={-50} top={24} /> : null}
        <Rain n={on(f, w('raining')) ? 900 : 300} p={[0, 5, -4]} box={[30, 12, 26]} o={on(f, w('raining')) ? undefined : 0.35} />
      </Shot>
    ),
  },
  {
    id: 't2',
    section: 'Twist',
    vo: "A creek called Schoharie floods. It tears into its own banks near a little village called Gilboa. <short pause> And when the water drops, three stumps are sticking out of the rock. <gasp>",
    sfx: [{ at: 'floods', s: 'waves', v: 0.3 }, { at: 'tears', s: 'rumble', v: 0.4 }, { at: 'drops', s: 'slide', v: 0.35 }, { at: 'three', s: 'boom', v: 0.5 }],
    shot: (f, d, w) => {
      const water = on(f, w('drops')) ? tw(f, w('drops'), w('three'), 1.05, 0.04) : 1.05;
      const reveal = on(f, w('three'));
      return (
        <Shot mood={reveal ? 'day' : 'cool'} keyPos={[-6, 10, 4]} cam={reveal ? dolly(f - w('three'), Math.max(1, d - w('three')), [0, 1.6, 6], [0, 1.4, 4.8], [0, 0.9, -1.3], 34) : dolly(f, d, [-3, 2.2, 8], [-1, 1.8, 6.5], [0, 1.2, -2.5], 38)} label={reveal ? '3 STUMPS' : on(f, w('Gilboa')) ? 'GILBOA, NY' : undefined} labelPos="left" fogNear={10} fogFar={45} shake={on(f, w('tears')) && !on(f, w('drops')) ? 0.4 : 0}>
          <Ground a="#8E8270" b="#7E7462" seed={19} hills={2} />
          <StumpBank n={reveal ? 3 : 0} />
          {[-7, -3.5, 1.5, 5.5, 8].map((x, i) => (
            <Oak key={x} p={[x, 1.45, -4.4 - (i % 2) * 0.6]} s={1 + (i % 3) * 0.15} />
          ))}
          <Layers kind="trees" n={2} z={-24} c="#3E5A3A" haze={HAZE.cool} h={9} w={160} />
          <FloodWater h={water} rough={reveal ? 1 : 3} />
          {!reveal ? <Particles kind="debris" n={40} p={[0, water + 0.05, 0]} box={[16, 0.1, 6]} speed={1.4} dir={[0.08, 0]} /> : null}
          {!reveal ? <Rain n={600} p={[0, 3, 0]} box={[16, 8, 12]} /> : <GodRays from={[-2, 9, -3]} n={6} len={10} spread={5} tilt={0.25} o={0.2} />}
          {reveal ? <Air n={120} p={[0, 1.2, -1]} box={[8, 2, 3]} /> : null}
          {reveal ? <Vee3D position={[0.2, 0.5, -1.2]} scale={0.6} body="tree" crown={0} tint={STONE} react={since(f, w('three'))} expr="shocked" /> : null}
        </Shot>
      );
    },
  },
  {
    id: 't3',
    section: 'Twist',
    vo: "Nobody knows what they are. Only the bottoms survived. <short pause> No crown. No twigs. Just stumps from the oldest forest anyone had ever found.",
    sfx: [{ at: 'knows', s: 'paper', v: 0.3 }, { at: 'crown', s: 'swish', v: 0.3 }, { at: 'twigs', s: 'swish', v: 0.3 }, { at: 'oldest', s: 'sting', v: 0.4 }],
    shot: (f, d, w) => (
      <Shot mood="day" keyPos={[-6, 10, 4]} cam={dolly(f, d, [1.4, 1.5, 5], [0.4, 1.3, 4], [0, 0.9, -1.2], 32)} label={on(f, w('oldest')) ? 'OLDEST FOREST' : on(f, w('crown')) ? '???' : undefined} sub={on(f, w('oldest')) ? 'anyone had ever found' : undefined} labelPos="right">
        <Ground a="#8E8270" b="#7E7462" seed={19} hills={2} />
        <StumpBank n={3} />
        <Oak p={[-6, 1.4, -5]} s={1.2} />
        <Oak p={[6, 1.4, -6]} s={1.3} />
        <Person3D p={[2.2, 0, 0.6]} rotY={-2.4} c="#5A4A3A" hat="#2A2A2A" reach={on(f, w('knows')) ? 0.6 : 0} />
        <Person3D p={[-2.6, 0, 0.9]} rotY={2.3} c="#3E4A5A" hat="#4A3A2A" />
        <Air n={120} p={[0, 1.2, -0.5]} box={[8, 2, 4]} />
        <Vee3D position={[0.2, 0.5, -1.2]} scale={0.6} body="tree" crown={0} tint={STONE} react={since(f, w('oldest'))} expr={on(f, w('oldest')) ? 'smug' : 'thinking'} />
      </Shot>
    ),
  },
  {
    id: 't4',
    section: 'Twist',
    trans: 'whip',
    vo: "In the nineteen twenties, New York City needs water. It builds a dam right on top of you. <short pause> The workers quarry the rock, and around two hundred more stumps come out of the ground. Your whole neighborhood.",
    sfx: [{ at: 'water', s: 'waves', v: 0.2 }, { at: 'dam', s: 'clunk', v: 0.45 }, { at: 'quarry', s: 'thud', v: 0.4 }, { at: 'two', s: 'boom', v: 0.4 }, { at: 'neighborhood', s: 'ding', v: 0.3 }],
    shot: (f, d, w) => {
      const q = on(f, w('quarry'));
      return (
        <Shot
          mood="day"
          keyPos={[-8, 12, 6]}
          cam={q ? dolly(f - w('quarry'), Math.max(1, d - w('quarry')), [0, 5, 12], [0, 6.5, 10], [0, 0, -5], 40) : dolly(f, d, [0, 3, 18], [0, 4.5, 15], [0, 2, -6], 40)}
          label={on(f, w('two')) ? '~200 STUMPS' : on(f, w('nineteen')) ? '1920s' : undefined}
          labelPos="left"
          fogNear={14}
          fogFar={70}
        >
          {q ? (
            <>
              <Quarry stumps={Math.round(tw(f, w('quarry'), w('neighborhood'), 3, 24))} />
              {[-3, 2, 5, -6].map((x, i) => (
                <Person3D key={x} p={[x + Math.sin(f / 40 + i) * 0.8, 0, 1 + i * 0.3]} rotY={i} c="#4E5A6A" hat="#C9A23A" walk={0.6} />
              ))}
              <Particles kind="dust" n={200} p={[0, 1, -4]} box={[16, 2.5, 12]} speed={0.8} dir={[0.01, 0]} c="#E6D8B8" size={1.4} />
            </>
          ) : (
            <>
              <Ground a="#5E7A44" b="#6E7A4A" seed={20} hills={6} />
              <Scatter kind="blade" n={800} area={[-16, 16, -6, 8]} seed={55} colors={['#5E8A3A', '#6F9A44']} />
              <group scale={popAt(f, w('dam'))}>
                <Dam p={[0, 0, -8]} />
              </group>
              <Ridge p={[0, 0, -70]} haze={HAZE.day} />
              <CloudBank n={7} y={18} z={-50} w={140} />
            </>
          )}
        </Shot>
      );
    },
  },
  {
    id: 't5',
    section: 'Twist',
    vo: "A scientist named Winifred Goldring studies you. She works out you're a tree. <short pause> And she talks the city into keeping you in Gilboa, instead of shipping you off to museums.",
    sfx: [{ at: 'Goldring', s: 'paper', v: 0.4 }, { at: 'tree', s: 'ding', v: 0.35 }, { at: 'keeping', s: 'stamp', v: 0.4 }],
    shot: (f, d, w) => (
      <Shot mood="warm" sky={false} keyPos={[4, 7, 6]} cam={dolly(f, d, [0.2, 1.8, 7.2], [0.6, 1.65, 6], [0.3, 1.15, -0.2], 34)} label={on(f, w('Winifred')) ? 'WINIFRED GOLDRING' : undefined} sub={on(f, w('keeping')) ? 'kept the stumps in Gilboa' : on(f, w('tree')) ? "it's a tree" : undefined} labelPos="top" labelSize={80}>
        <B p={[0, -0.05, 0]} s={[20, 0.1, 14]} c="#8A6A4E" />
        <B p={[0, 2.5, -2.4]} s={[14, 5, 0.2]} c="#E6D8C0" />
        {/* shelves of specimens and a window of light */}
        {[0, 1, 2].map((k) => (
          <B key={k} p={[-3.5, 1 + k * 0.9, -2.15]} s={[3, 0.06, 0.4]} c="#6E4E36" />
        ))}
        {Array.from({ length: 9 }).map((_, i) => (
          <B key={`r${i}`} p={[-4.6 + (i % 3) * 1, 1.15 + Math.floor(i / 3) * 0.9, -2.15]} s={[0.3, 0.24, 0.25]} c={i % 2 ? '#9A9488' : '#B4A890'} />
        ))}
        <B p={[3.2, 2.8, -2.24]} s={[2, 1.6, 0.05]} c="#FFF4D8" e="#FFF4D8" ei={0.6} cast={false} />
        <GodRays from={[3.2, 2.8, -2]} n={4} len={4} spread={1.4} tilt={-0.9} o={0.16} />
        <B p={[1.6, 0.75, 0.6]} s={[1.6, 0.06, 0.9]} c="#6E4E36" />
        <B p={[1.4, 0.8, 0.5]} s={[0.4, 0.01, 0.3]} c="#F2EAD8" cast={false} />
        <Glow p={[2.2, 1.1, 0.6]} s={1.2} c="#FFD27A" o={0.4} />
        <Air n={120} p={[0, 1.6, 0]} box={[6, 3, 3]} />
        <StoneStump p={[-0.6, 0, -0.4]} s={0.9} />
        <Person3D p={[1.5, 0, -0.1]} rotY={-1.2} c="#6E4A6A" reach={on(f, w('studies')) ? 0.8 : 0} />
        <Vee3D position={[-0.6, 0, -0.4]} scale={0.62} body="tree" crown={0} tint={STONE} react={since(f, w('tree'))} expr={on(f, w('keeping')) ? 'happy' : on(f, w('tree')) ? 'smug' : 'neutral'} look={[0.8, 0.2]} />
      </Shot>
    ),
  },
  {
    id: 't6',
    section: 'Twist',
    vo: "In nineteen twenty seven, they stand you up by the side of the road, in a cement base, with a sign big enough to read from a parked car. <short pause> <short pause> Everything is taller than you again. <chuckle>",
    sfx: [{ at: 0, s: 'street', v: 0.18 }, { at: 'cement', s: 'thud', v: 0.4 }, { at: 'car', s: 'brake', v: 0.35 }],
    shot: (f, d, w) => (
      <Shot mood="day" keyPos={[-8, 12, 8]} cam={on(f, w('taller')) ? dolly(f - w('taller'), Math.max(1, d - w('taller')), [-0.4, 0.6, 3.6], [-0.5, 0.5, 2.8], [-0.7, 1.4, 0.6], 34) : dolly(f, d, [-3, 2.4, 13], [-1, 2, 10.5], [0, 1, 1.5], 38)} label={on(f, w('taller')) ? 'SHORTEST THING HERE.' : '1927'} labelPos="top" labelSize={on(f, w('taller')) ? 80 : 120} labelOpacity={ramp(f, w('nineteen'))}>
        <Street3D />
        <Scatter kind="blade" n={900} area={[-20, 20, -10, 2.4]} seed={56} keepOut={[[0, 0.6, 3.4]]} colors={['#5E8A3A', '#6F9A44', '#7AA04A']} />
        <Oak p={[-9, 0, -5]} s={1.4} />
        <Oak p={[10, 0, -6]} s={1.5} />
        <Pine p={[-14, 0, -9]} s={1.6} />
        <Ridge p={[0, 0, -70]} haze={HAZE.day} />
        <CloudBank n={6} y={18} z={-50} w={140} />
        <RoadsideDisplay p={[0, 0.12, 0.6]} youAt={1} />
        <Air n={100} p={[0, 1.5, 1]} box={[8, 2.5, 4]} />
        <Vee3D position={[-0.7, 0.37, 0.6]} scale={0.48} body="tree" crown={0} tint={STONE} react={since(f, w('cement'))} expr={on(f, w('taller')) ? 'deadpan' : 'happy'} look={on(f, w('taller')) ? [0, 1] : [0, 0]} />
        {on(f, w('car', -30)) ? <Car3D p={[tw(f, w('car', -30), w('car'), -18, -8), 0, 7]} /> : null}
      </Shot>
    ),
  },
  {
    id: 't7',
    section: 'Twist',
    trans: 'whip',
    vo: "Then, for decades, nobody knows what you looked like on top. <short pause> Until two thousand five, eight miles away, when a fossil turns up with the whole tree in one piece. Crown and all.",
    sfx: [{ at: 'decades', s: 'tick', v: 0.35 }, { at: 'two', s: 'stamp', v: 0.4 }, { at: 'fossil', s: 'sting', v: 0.45 }, { at: 'Crown', s: 'shimmer', v: 0.4 }],
    shot: (f, d, w) => {
      const found = on(f, w('fossil'));
      return (
        <Shot mood="day" keyPos={[-8, 12, 6]} cam={found ? dolly(f - w('fossil'), Math.max(1, d - w('fossil')), [2, 5, 8], [1, 3.4, 6], [0, 0.3, 0], 38) : dolly(f, d, [0, 6, 10], [0, 5, 8], [0, 0, -2], 38)} label={on(f, w('two')) ? '2005' : 'DECADES'} sub={on(f, w('eight')) ? '8 miles away' : undefined} labelPos="left" labelOpacity={ramp(f, w('decades'))}>
          <Quarry stumps={0} />
          {found ? <FossilSlab /> : null}
          {found ? <Person3D p={[3, 0, 2]} rotY={-2.3} c="#4E6A5A" hat="#C9A23A" reach={0.5} /> : null}
          {found ? <Person3D p={[-4, 0, 1.6]} rotY={2.2} c="#6A5A4E" /> : null}
          {on(f, w('Crown')) ? <Glow p={[1.6, 0.6, 0]} s={3} c="#B8F07A" o={0.35} /> : null}
          <Particles kind="dust" n={160} p={[0, 1, 0]} box={[10, 2, 6]} speed={0.6} c="#E6D8B8" />
        </Shot>
      );
    },
  },
  {
    id: 't8',
    section: 'Twist',
    vo: "It's you. <short pause> Twenty six feet of hollow trunk and stiff green twigs. <gasp> One hundred and thirty six years after the flood dug you up.",
    sfx: [{ at: 'you', s: 'boom', v: 0.5 }, { at: 'twigs', s: 'shimmer', v: 0.4 }, { at: 'hundred', s: 'stamp', v: 0.4 }],
    shot: (f, d, w) => (
      <Shot mood="day" keyPos={[-8, 12, 6]} cam={dolly(f, d, [1, 1.2, 16], [0.4, 4.4, 13.5], [0.6, 2.4, 0], 36, [0.8, 4.2, 0])} label={on(f, w('hundred')) ? '136 YEARS' : "IT'S YOU."} sub={on(f, w('hundred')) ? 'after the flood' : undefined} labelPos="left" labelOpacity={ramp(f, w('you'))}>
        <SwampFloor fuzz={140} spread={14} keep={[[1.2, 0, 1.4]]} />
        <Forest n={60} spread={24} z0={-3} keep={[[1.2, 0, 2.4]]} />
        <Ridge p={[10, 0, -60]} haze={HAZE.day} />
        <GodRays from={[-2, 16, -4]} n={8} len={18} spread={8} tilt={0.3} o={0.16} />
        <Drift n={80} p={[1, 5, 0]} box={[10, 6, 6]} />
        <Air n={160} p={[1, 3, 1]} box={[10, 5, 6]} />
        <Vee3D position={[1.2, 0.02, 0]} scale={3.2} body="tree" react={since(f, w('you'))} expr={on(f, w('hundred')) ? 'happy' : 'shocked'} squash={1 + (1 - pop(f, 0)) * 0.2} />
      </Shot>
    ),
  },
  {
    id: 't9',
    section: 'Twist',
    trans: 'whip',
    vo: "In two thousand nine, they finally find your rival too. In a quarry near Cairo, New York. The oldest forest ever found, with roots longer than a bus.",
    sfx: [{ at: 'nine', s: 'stamp', v: 0.4 }, { at: 'quarry', s: 'thud', v: 0.35 }, { at: 'oldest', s: 'sting', v: 0.4 }, { at: 'bus', s: 'thud', v: 0.35 }],
    shot: (f, d, w) => (
      <Shot mood="day" keyPos={[-8, 12, 6]} cam={dolly(f, d, [0, 7, 9], [1, 9, 6.5], [0, 0, -1], 42)} label={on(f, w('oldest')) ? 'OLDEST FOREST' : on(f, w('Cairo')) ? 'CAIRO, NY' : '2009'} labelPos="left" labelOpacity={ramp(f, w('two'))}>
        <Quarry stumps={0} />
        {[[0, 0], [-6, -5], [5, -6]].map(([cx, cz], t) => (
          <group key={t} position={[cx, 0, cz]} scale={t ? 0.7 : 1}>
            {Array.from({ length: 7 }).map((_, i) => {
              const a = (i / 7) * Math.PI * 2 + t;
              const len = on(f, w('bus')) || t ? 5 : tw(f, w('oldest'), w('bus'), 2, 5);
              return (
                <group key={i} rotation={[0, a, 0]}>
                  <mesh position={[0, 0.04, len / 2 + 0.3]} rotation={[Math.PI / 2, 0, 0]}>
                    <capsuleGeometry args={[0.08, len, 4, 6]} />
                    <meshStandardMaterial color="#5A4E3E" />
                  </mesh>
                </group>
              );
            })}
            <mesh position={[0, 0.07, 0]}>
              <cylinderGeometry args={[0.45, 0.6, 0.14, 16]} />
              <meshStandardMaterial color="#5A4E3E" />
            </mesh>
          </group>
        ))}
        <Person3D p={[3.6, 0, 1.5]} rotY={-2} c="#4E6A5A" hat="#C9A23A" />
        <Person3D p={[-3, 0, 2]} rotY={2.4} c="#6A5A4E" />
        <Particles kind="dust" n={140} p={[0, 1, 0]} box={[12, 2, 8]} speed={0.6} c="#E6D8B8" />
      </Shot>
    ),
  },
  {
    id: 't10',
    section: 'Twist',
    trans: 'whip',
    vo: "And in two thousand ten, while the city repairs its dam, the forest floor where you grew is opened up again. <short pause> Scientists walk across it and map where every one of you stood.",
    sfx: [{ at: 'dam', s: 'clunk', v: 0.35 }, { at: 'opened', s: 'slide', v: 0.4 }, { at: 'walk', s: 'steps', v: 0.35 }, { at: 'map', s: 'paper', v: 0.35 }],
    shot: (f, d, w) => {
      const n = on(f, w('map')) ? Math.min(30, Math.floor((f - w('map')) / 3) + 1) : 0;
      return (
        <Shot mood="day" keyPos={[-8, 12, 6]} cam={dolly(f, d, [0, 8, 10], [1, 9, 7.5], [0, 0, -2], 44)} label="2010" sub={on(f, w('map')) ? 'every tree, mapped' : undefined} labelPos="left" labelOpacity={ramp(f, w('two'))}>
          <Ground a="#6E6250" b="#5E5444" seed={22} hills={3} />
          <Scatter kind="pebble" n={500} area={[-10, 10, -10, 4]} seed={57} colors={['#8E8270', '#6E6658', '#A89C86']} />
          <Scatter kind="rock" n={40} area={[-10, 10, -10, 4]} seed={58} colors={['#8E8270', '#7E7462']} cast />
          {Array.from({ length: 30 }).map((_, i) => (
            <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[((i * 37) % 13) - 6.5, 0.03, -((i * 53) % 9) + 1]}>
              <ringGeometry args={[0.25, 0.42, 20]} />
              <meshStandardMaterial color="#3E3324" />
            </mesh>
          ))}
          {Array.from({ length: n }).map((_, i) => (
            <group key={i} scale={popAt(f, w('map') + i * 3)}>
              <Flag p={[((i * 37) % 13) - 6.5, 0.02, -((i * 53) % 9) + 1]} />
            </group>
          ))}
          {on(f, w('walk'))
            ? [0, 1, 2].map((k) => <Person3D key={k} p={[tw(f, w('walk'), d, -5, 3) + k * 1.4, 0, -1 - k * 2]} rotY={Math.PI / 2} c={k === 1 ? '#4E6A5A' : k ? '#5A5A6E' : '#6E4A6A'} hat={k === 2 ? '#C9A23A' : undefined} walk={1} />)
            : null}
          <Particles kind="dust" n={140} p={[0, 1, -2]} box={[14, 2, 10]} speed={0.6} c="#E6D8B8" />
        </Shot>
      );
    },
  },

  /* ================= ENDING ================= */
  {
    id: 'e1',
    section: 'Ending',
    trans: 'fade',
    vo: "So think about it. <short pause> You started as a spore in the mud. You tore yourself open to grow, every single year. <short pause> You outgrew a fungus, made a forest, and watched the sea take it.",
    sfx: [{ at: 0, s: 'drone', v: 0.2 }, { at: 'spore', s: 'squelch', v: 0.35 }, { at: 'tore', s: 'crack', v: 0.35 }, { at: 'fungus', s: 'pop', v: 0.35 }, { at: 'sea', s: 'waves', v: 0.2 }],
    shot: (f, d) => {
      const x = tw(f, 0, d, -6, 6);
      return (
        <Shot mood="night" sky={false} cam={{ pos: [x, 2.4, 10], target: [x, 1.2, 0], fov: 38 }} fogNear={10} fogFar={26}>
          <VoidFloor />
          <Particles kind="spores" n={120} p={[0, 2, 0]} box={[18, 4, 6]} speed={0.6} />
          {[-7, -3.5, 0, 3.5].map((px) => (
            <GodRays key={px} from={[px, 7, 0]} n={3} len={7} spread={1.2} tilt={0} o={0.16} c="#FFE6B0" />
          ))}
          <Spore p={[-7, 1, 0]} s={2} />
          <Vee3D position={[-3.5, 0, 0]} scale={0.6} body="tree" expr="scared" squash={0.9} />
          <Spire p={[0, 0, -0.5]} h={3} />
          <TwigTree p={[3.5, 0, 0]} h={2.4} />
          <mesh position={[3.5, 0.04, 0.4]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.4, 40]} />
            <meshStandardMaterial color="#4E6A72" roughness={0.08} metalness={0.2} />
          </mesh>
          <Ripple p={[3.5, 0.06, 0.4]} at={Math.floor(f / 40) * 40} len={40} max={1.3} c="#CFE3F0" o={0.5} />
          <Vee3D position={[x + 0.5, 0, 3.2]} rotY={Math.PI / 2} scale={0.5} body="tree" expr="neutral" walk={1} />
        </Shot>
      );
    },
  },
  {
    id: 'e2',
    section: 'Ending',
    vo: "Water woke you up. <short pause> Water knocked you down. <short pause> Water buried you. <short pause> <short pause> And water dug you back up, three hundred and eighty five million years later.",
    sfx: [{ at: 'woke', s: 'drip', v: 0.45 }, { at: 'knocked', s: 'splash', v: 0.45 }, { at: 'buried', s: 'slide', v: 0.4 }, { at: 'dug', s: 'waves', v: 0.25 }],
    shot: (f, d, w) => {
      const stage = on(f, w('dug')) ? 3 : on(f, w('buried')) ? 2 : on(f, w('knocked')) ? 1 : 0;
      const cue = [w('woke'), w('knocked'), w('buried'), w('dug')][stage];
      return (
        <Shot mood={stage === 2 ? 'night' : stage === 3 ? 'day' : 'cool'} keyPos={[-6, 10, 4]} cam={dolly(f, d, [0, 1.6, 5.5], [0, 1.6, 4.4], [0, 1.1, 0], 32)} label={['WOKE YOU.', 'KNOCKED YOU DOWN.', 'BURIED YOU.', 'DUG YOU UP.'][stage]} labelPos="top" labelSize={86} labelOpacity={ramp(f, cue, 6)} shake={stage === 1 && f - cue < 12 ? 0.6 : 0}>
          <Ground a={stage === 3 ? '#8E8270' : '#4E4330'} b={stage === 3 ? '#7E7462' : '#5E5A30'} seed={23} hills={2} />
          {stage < 2 ? <Scatter kind="blade" n={500} area={[-6, 6, -8, 3]} seed={59} keepOut={[[0, 0, 0.6]]} colors={['#5E8A3A', '#6F9A44']} /> : null}
          {stage === 1 ? <FloodWater h={1.3} rough={2.5} /> : null}
          {stage === 1 ? <Splash p={[0, 1.3, 0.3]} at={w('knocked')} n={36} power={1} /> : null}
          {stage === 2 ? <B p={[0, 1, 0]} s={[10, 2, 4]} c="#B59A6A" cast={false} /> : null}
          {stage === 2 ? <Particles kind="sand" n={300} p={[0, 3.5, 0]} box={[8, 3, 4]} speed={1.2} start={w('buried')} /> : null}
          {stage === 3 ? <GodRays from={[-2, 8, -3]} n={6} len={10} spread={5} tilt={0.25} o={0.18} /> : null}
          {stage === 0 ? <Splash p={[0.4, 0.05, 0.4]} at={w('woke')} n={14} power={0.3} r={0.02} /> : null}
          {stage === 0 ? <Ripple p={[0.4, 0.04, 0.4]} at={w('woke')} max={1} c="#BFD7E6" o={0.6} /> : null}
          <Vee3D position={[0, 0.02, 0]} scale={stage === 0 ? 0.3 : 1.1} body="tree" crown={stage >= 1 ? 0 : 0.4} tint={stage >= 2 ? STONE : undefined} react={since(f, cue)} expr={stage === 3 ? 'happy' : stage === 1 ? 'scared' : 'neutral'} />
        </Shot>
      );
    },
  },
  {
    id: 'e3',
    section: 'Ending',
    trans: 'whip',
    vo: "The water still isn't done with you. <short pause> Today, the reservoir built on top of your forest is part of the water supply for about nine million people in New York City.",
    sfx: [{ at: 0, s: 'waves', v: 0.18 }, { at: 'reservoir', s: 'waves', v: 0.2 }, { at: 'nine', s: 'boom', v: 0.4 }, { at: 'City', s: 'street', v: 0.18 }],
    shot: (f, d, w) => (
      <Shot mood="day" keyPos={[-10, 14, -6]} cam={dolly(f, d, [-10, 9, 24], [-5, 15, 32], [0, 2, -10], 44, [6, 2, -40])} label={on(f, w('nine')) ? '~9,000,000 PEOPLE' : undefined} labelPos="top" labelSize={80} fogNear={30} fogFar={140}>
        <Ground a="#4E6A3A" b="#5E7A44" seed={24} hills={8} />
        <Layers kind="trees" n={2} z={-20} c="#2F5E3A" haze={HAZE.day} h={8} w={220} />
        <Dam p={[0, 0, 4]} />
        <Aqueduct p={[6, 0, 6]} len={40} />
        {on(f, w('City')) ? <Skyline p={[10, 0, -60]} s={1.4} /> : null}
        <CloudBank n={9} y={22} z={-70} w={200} />
        <Mist n={14} area={[-30, 30, -50, -10]} y={2} o={0.18} s={14} />
      </Shot>
    ),
  },
  {
    id: 'e4',
    section: 'Ending',
    vo: "And somewhere by the side of a road in Gilboa, a stump that used to be the tallest thing on Earth is sitting in the grass. <short pause> <short pause> A millipede is crawling over it. <short pause> It doesn't care.",
    tail: 1,
    sfx: [{ at: 0, s: 'birds', v: 0.18 }, { at: 'tallest', s: 'shimmer', v: 0.3 }, { at: 'millipede', s: 'crunch', v: 0.35 }, { at: 'care', s: 'pop', v: 0.3 }],
    shot: (f, d, w) => {
      const close = on(f, w('millipede'));
      return (
        <Shot mood="warm" keyPos={[-12, 5, -4]} cam={close ? dolly(f, d, [0.5, 1.2, 3.8], [0.3, 1.1, 3.1], [-0.7, 0.9, 0.8], 30) : dolly(f, d, [-2, 2.2, 10], [-1, 1.7, 7.6], [0, 0.8, 0.6], 36)} label={on(f, w('care')) ? "IT DOESN'T CARE." : undefined} labelPos="right" tint="rgba(255,160,70,0.2)">
          <Street3D />
          <Scatter kind="blade" n={900} area={[-20, 20, -10, 2.4]} seed={56} keepOut={[[0, 0.6, 3.4]]} colors={['#5E8A3A', '#6F9A44', '#7AA04A']} />
          <Oak p={[-9, 0, -5]} s={1.4} />
          <Oak p={[10, 0, -6]} s={1.5} />
          <Ridge p={[0, 0, -70]} haze={HAZE.warm} />
          <RoadsideDisplay p={[0, 0.12, 0.6]} youAt={1} />
          <GodRays from={[-6, 6, -3]} n={7} len={9} spread={6} tilt={0.9} o={0.16} c="#FFD9A0" />
          <Air n={160} p={[-0.5, 1.4, 1]} box={[6, 2, 4]} />
          <Vee3D position={[-0.7, 0.37, 0.6]} scale={0.48} body="tree" crown={0} tint={STONE} react={since(f, w('care'))} expr={on(f, w('care')) ? 'happy' : 'neutral'} look={[0.6, -0.4]} />
          {close ? <Millipede p={[tw(f, w('millipede'), d, -0.1, -1.3), 0.37, 1.2]} s={0.3} rotY={Math.PI} /> : null}
        </Shot>
      );
    },
  },
  {
    id: 'end',
    section: 'Ending',
    vo: endScreenVO('a tree'),
    tail: 5, // 5 s hold after the last word (was 20; user feedback)
    sfx: [{ at: 0, s: 'shimmer', v: 0.25 }],
    shot: (f, d) => <EndScreenShot f={f} d={d} />,
  },
];
