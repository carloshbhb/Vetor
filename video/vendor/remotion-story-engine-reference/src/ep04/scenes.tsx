import React from 'react';
import { AbsoluteFill } from 'remotion';
import { pop, tw } from '../kit/anim';
import { Shot as BaseShot, ShotProps } from '../three/Shot';
import { Vee3D as BaseVee } from '../three/Vee3D';
import { Scene } from '../engine/types';
import { EndScreenShot, endScreenVO } from '../three/EndScreen';
import { B, Cyl, Person3D, Sign } from '../three/env';
import { K } from '../three/look';
import { dolly, Bacterium3D } from '../ep02/bits';
import { Oak } from '../ep03/bits';
import { Glow, GodRays, Ground, h1, Layers, Mist, Particles, Ripple, Scatter, Splash } from '../three/fx';
import {
  Ant, B4_WIN, Calendar, Cat, City, Crow, FACADE_X, Flies, FH, Horde, Hyphae, Leaf, Nest, Notes, OgreMask, OutbreakBoard,
  Radio, ramp, Rat, Roof, Runner, Stairwell, Strings, Thermometer, V3,
} from './bits';

/** Ep 4 runs on the HD look (sky dome, handheld drift, grade) with living Vee. */
const Shot: React.FC<ShotProps> = (p) => <BaseShot hd {...p} />;
const Vee3D: React.FC<React.ComponentProps<typeof BaseVee>> = (p) => <BaseVee alive {...p} />;

const on = (f: number, cue: number) => f >= cue;
const popAt = (f: number, cue: number) => (on(f, cue) ? pop(f, cue) : 0.001);
const since = (f: number, cue: number) => f - cue;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Zombie Vee: body, decay, cloudy eyes, stiff gait. */
const Z = (rot: number, cloud = 1, shamble = 0.8) => ({ body: 'zombie' as const, rot, cloud, shamble });
/** Points where the fungus's strings attach to Vee (hands and head), for <Strings>. */
const veeStrings = (P: V3, s: number, up = false): V3[] => [
  [P[0] - 0.38 * s, P[1] + (up ? 1.45 : 0.5) * s, P[2] + (up ? 0.05 : 0.1) * s],
  [P[0] + 0.38 * s, P[1] + (up ? 1.45 : 0.5) * s, P[2] + (up ? 0.05 : 0.1) * s],
  [P[0], P[1] + 1.95 * s, P[2]],
];

/** Where the crowd gathers under 4B (on the road, facing the window). */
const UNDER: V3 = [B4_WIN[0] + 2.4, 0, B4_WIN[2]];
const WIN_T: V3 = [B4_WIN[0], B4_WIN[1], B4_WIN[2]];

/* ---------- shared sets ---------- */

/** Night street: the city at night, mist, floating dust in the lamp light. */
const NightStreet: React.FC<{ lit?: boolean; children?: React.ReactNode; zMin?: number; snow?: number }> = ({ lit = true, children, zMin, snow }) => (
  <>
    <City night lit4B={lit} zMin={zMin} snow={snow} />
    <Mist n={12} area={[-5, 5, -60, 10]} y={0.25} c="#7F8BA8" o={0.1} s={8} />
    <Particles kind="dust" n={200} p={[0, 3, -8]} box={[11, 6, 36]} c="#C8D4F0" speed={0.4} o={0.25} />
    {children}
  </>
);
/** Day street, hazy. */
const DayStreet: React.FC<{ children?: React.ReactNode; heat?: boolean; zMin?: number; snow?: number; smoke?: boolean }> = ({ children, heat, zMin, snow, smoke }) => (
  <>
    <City zMin={zMin} snow={snow} smoke={smoke} />
    <Particles kind="dust" n={heat ? 260 : 140} p={[0, 2.5, -8]} box={[11, 5, 36]} c={heat ? '#FFD2A0' : '#FFF2D8'} speed={0.5} o={heat ? 0.35 : 0.22} />
    {children}
  </>
);
const NIGHT_FOG = { fogNear: 10, fogFar: 62 };
const DAY_FOG = { fogNear: 18, fogFar: 95 };

/** A plain white sneaker (the one you lose). */
const Sneaker: React.FC<{ p: V3; rotY?: number; s?: number; tip?: number }> = ({ p, rotY = 0, s = 1, tip = 0 }) => (
  <group position={p} rotation={[0, rotY, tip]} scale={s}>
    <B p={[0, 0.06, 0]} s={[0.2, 0.12, 0.34]} c={K.shoe} r={0.6} />
    <B p={[0, 0.0, 0]} s={[0.21, 0.035, 0.35]} c="#2A2A2A" />
    <B p={[0, 0.13, -0.08]} s={[0.18, 0.06, 0.14]} c="#E6E2DA" r={0.6} />
    {[-0.02, 0.03, 0.08].map((z) => (
      <B key={z} p={[0, 0.125, z]} s={[0.14, 0.012, 0.02]} c={K.accent} cast={false} />
    ))}
  </group>
);

/** Sound rings spreading from a point (what the fungus steers you by). Faces +x (toward the street). */
const SoundRings: React.FC<{ p: V3; f: number; start: number; n?: number; c?: string }> = ({ p, f, start, n = 4, c = '#FFE2A0' }) => (
  <group position={p} rotation={[0, Math.PI / 2, 0]}>
    {Array.from({ length: n }).map((_, i) => {
      const t = (((f - start) / 40 + i / n) % 1 + 1) % 1;
      if (f < start) return null;
      return (
        <mesh key={i} scale={0.3 + t * 4}>
          <torusGeometry args={[1, 0.02, 6, 48]} />
          <meshBasicMaterial color={c} transparent opacity={(1 - t) * 0.7} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);

/** Muscle fibers (stylized): thick and thin rods sliding, yellow fuel between them; with fuel gone they lock. */
const Fibers: React.FC<{ f: number; fuel: number; lock: number }> = ({ f, fuel, lock }) => {
  const slide = Math.sin(f * 0.12) * 0.25 * (1 - lock);
  const shake = lock > 0.5 ? Math.sin(f * 1.7) * 0.01 : 0;
  return (
    <group rotation={[0, 0, 0.12]}>
      {[-0.9, -0.3, 0.3, 0.9].map((y, i) => (
        <group key={y} position={[shake, y, 0]}>
          {/* thick filaments */}
          <mesh position={[slide * (i % 2 ? 1 : -1), 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.11, 3.2, 6, 12]} />
            <meshStandardMaterial color="#B8484A" roughness={0.5} />
          </mesh>
          {/* thin filaments either side */}
          {[-0.17, 0.17].map((dy) => (
            <mesh key={dy} position={[-slide * (i % 2 ? 1 : -1) * 0.6, dy, 0.05]} rotation={[0, 0, Math.PI / 2]}>
              <capsuleGeometry args={[0.04, 3.8, 4, 8]} />
              <meshStandardMaterial color="#E8A0A0" roughness={0.5} />
            </mesh>
          ))}
          {/* cross-bridges: grip when locked */}
          {Array.from({ length: 9 }).map((_, k) => (
            <mesh key={k} position={[-1.4 + k * 0.35, 0.09 * (k % 2 ? 1 : -1), 0.04]} rotation={[0, 0, (k % 2 ? 1 : -1) * (0.6 - lock * 0.6)]}>
              <capsuleGeometry args={[0.022, 0.1 + lock * 0.05, 3, 6]} />
              <meshStandardMaterial color={lock > 0.5 ? '#6E1E22' : '#C86A6A'} roughness={0.5} />
            </mesh>
          ))}
        </group>
      ))}
      {/* fuel (ATP) drifting between fibers, running out */}
      {Array.from({ length: 22 }).map((_, i) => {
        const vis = h1(i * 3) < fuel;
        if (!vis) return null;
        const x = ((((f * 0.02 + h1(i)) % 1) + 1) % 1) * 4 - 2;
        return (
          <mesh key={i} position={[x, -1.2 + (i % 5) * 0.6, 0.25 + h1(i * 5) * 0.2]}>
            <sphereGeometry args={[0.07, 10, 8]} />
            <meshStandardMaterial color="#F2D27A" emissive="#F2C23A" emissiveIntensity={0.8} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Keratin: a coiled-coil of glowing beads (two strands wound together). */
const Keratin: React.FC<{ f: number; grow: number }> = ({ f, grow }) => (
  <group rotation={[0, f * 0.01, 0.4]}>
    {Array.from({ length: 64 }).map((_, i) => {
      if (i / 64 > grow) return null;
      const t = i / 64;
      return [0, Math.PI].map((ph) => (
        <mesh key={`${i}${ph}`} position={[Math.cos(t * 18 + ph) * 0.35, (t - 0.5) * 5, Math.sin(t * 18 + ph) * 0.35]}>
          <sphereGeometry args={[0.09, 10, 8]} />
          <meshStandardMaterial color={ph ? '#C85A3A' : '#E8885A'} emissive={ph ? '#A4432A' : '#C8603A'} emissiveIntensity={0.35} roughness={0.4} />
        </mesh>
      ));
    })}
  </group>
);

/** The rainforest floor for the zombie-ant scenes, built at macro scale (ants are s = 4). */
const Rainforest: React.FC<{ f: number; children?: React.ReactNode }> = ({ children }) => (
  <>
    <Ground a="#2E4A26" b="#4A6A30" hills={6} flatR={10} />
    <Scatter kind="fern" n={260} area={[-14, 14, -16, 6]} scale={[4, 8]} colors={['#3E7A3A', '#4E8A3E', '#2E6A30']} keepOut={[[0, 0, 3], [2.6, 3.6, 3.2], [2.6, -3.8, 2.6]]} wind={0.6} seed={4} />
    <Scatter kind="blade" n={500} area={[-12, 12, -14, 6]} scale={[3, 6]} colors={['#4E8A3E', '#5E9A44', '#3E6A30']} keepOut={[[0, 0, 2.2], [2.6, 3.6, 3.2], [2.6, -3.8, 2.6]]} seed={6} />
    <Scatter kind="pebble" n={60} area={[-6, 6, -6, 4]} scale={[3, 6]} colors={['#4A3A2A', '#5A4A36']} keepOut={[[0, 0, 1.5]]} seed={8} />
    <Leaf p={[-6, 0.5, -6]} rot={[-0.3, 0.6, 0.2]} s={6} />
    <Leaf p={[7, 1.5, -8]} rot={[-0.2, -2.2, -0.2]} s={7} c="#356E34" />
    <Leaf p={[-9, 3, -12]} rot={[-0.6, 1.2, 0]} s={8} c="#2E6030" />
    <Leaf p={[5, 4.5, -3]} rot={[-1.0, -1.6, 0.3]} s={5} c="#4A8A42" />
    <Layers kind="trees" n={3} z={-28} c="#1E3A22" haze="#9AB8A0" h={24} />
    <Mist n={14} area={[-16, 16, -30, 2]} y={1} c="#DDEEDD" o={0.2} s={9} />
    <GodRays from={[-4, 18, -10]} n={7} len={22} spread={10} c="#F2F2C8" o={0.14} />
    <Particles kind="spores" n={90} p={[0, 3, -4]} box={[16, 6, 12]} speed={0.6} c="#E8F2C0" />
    {children}
  </>
);

/** Seattle park for the crow-mask precedent. */
const Park: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <>
    <Ground a="#5E8A4A" b="#6E9A54" hills={4} flatR={14} seed={3} />
    <Scatter kind="blade" n={700} area={[-14, 14, -14, 8]} scale={[0.8, 1.6]} keepOut={[[0, 0, 1.5]]} seed={12} />
    <Oak p={[-6, 0, -6]} s={1.4} />
    <Oak p={[7, 0, -9]} s={1.7} />
    <Oak p={[-12, 0, -14]} s={1.9} />
    <Layers kind="trees" n={3} z={-36} c="#3A5A40" haze="#C9DCE6" h={20} />
    {children}
  </>
);

/*
 * EPISODE 4: What If You Were a Zombie in a Zombie Apocalypse?
 * Story-led (master instructions 3b): you die at lunch, a fungus stands your body up, and real decay,
 * flies, heat and a crow end the apocalypse in weeks. Threads: Kevin the crow, 4B and the song,
 * the heat wave, the zombie ant. Sources for every fact: docs/ep04-fact-sheet.md.
 */
export const scenes: Scene[] = [
  /* ================= HOOK ================= */
  {
    id: 'h1',
    section: 'Hook',
    vo: "You died at lunch. <short pause> It's now nine at night. <short pause> <short pause> And you just stood up.",
    sfx: [{ at: 0, s: 'wind', v: 0.2 }, { at: 0, s: 'drone', v: 0.25 }, { at: 'nine', s: 'tick', v: 0.4 }, { at: 'stood', s: 'crunch', v: 0.55, shift: -6 }, { at: 'stood', s: 'sting', v: 0.45 }],
    shot: (f, d, w) => {
      const S = w('stood');
      const up = on(f, S - 8) ? Math.min(1, pop(f, S - 8) * 1.02) : 0;
      const P: V3 = [0.6, 0, 1.6];
      return (
        <Shot
          mood="night"
          {...NIGHT_FOG}
          keyPos={[-4, 8, -6]}
          drift={1.4}
          cam={{
            pos: [lerp(1.3, 2.2, up), lerp(3.0, 2.0, up), lerp(1.6, 6.4, up)],
            target: [0.6, lerp(0.2, 1.6, up), lerp(0.4, 1.4, up)],
            fov: lerp(34, 30, up),
          }}
          label={on(f, w('nine')) && !on(f, S) ? '9:00 PM' : undefined}
          labelPos="left"
          labelOpacity={ramp(f, w('nine'), 8)}
          shake={on(f, S) && f < S + 12 ? 0.6 : 0}
        >
          <NightStreet zMin={-30} />
          {/* you, lying on the asphalt, then up in one stiff jerk */}
          <group position={P} rotation={[-(Math.PI / 2) * (1 - up), 0, 0]}>
            <Vee3D {...Z(0.05, 0.85, 0.6)} scale={1.2} expr={on(f, S) ? 'shocked' : 'neutral'} react={since(f, S)} armL={0.15 + (1 - up) * 0.3} armR={0.15 + (1 - up) * 0.3} />
          </group>
          <Splash p={[0.6, 0.05, 1.2]} at={S - 4} n={16} c="#4A4A50" power={0.3} r={0.03} />
          <Horde n={14} area={[-3.2, 3.2, -24, -4]} seed={3} rise={0} rot={0.05} />
        </Shot>
      );
    },
  },
  {
    id: 'h2',
    section: 'Hook',
    vo: "You didn't decide to. Your legs did. <short pause> Something inside you is pulling the strings, <short pause> and it isn't you.",
    sfx: [{ at: 0, s: 'wind', v: 0.18 }, { at: 'legs', s: 'creak', v: 0.4 }, { at: 'legs', s: 'step', v: 0.5, shift: 6 }, { at: 'strings', s: 'shimmer', v: 0.4 }, { at: "isn't", s: 'drone', v: 0.25 }],
    shot: (f, d, w) => {
      const P: V3 = [0.4, 0, 1.4 + tw(f, w('legs'), d, 0, 1.2)];
      const st = ramp(f, w('strings'), 20);
      return (
        <Shot mood="night" {...NIGHT_FOG} keyPos={[-4, 8, -6]} drift={1.2} cam={dolly(f, d, [1.6, 0.9, 5.6], [1.0, 1.2, 4.6], [0.4, 1.7, 1.6], 30, [0.4, 2.2, 2.2])}>
          <NightStreet zMin={-30} />
          <Vee3D {...Z(0.05, 0.9)} position={P} scale={1.2} walk={on(f, w('legs')) ? 0.7 : 0} expr={on(f, w('strings')) ? 'scared' : on(f, w('legs')) ? 'shocked' : 'deadpan'} look={[0.6 * Math.sin(f / 9), -0.6]} reachL={on(f, w('strings')) ? 0.4 : 0} reachR={on(f, w('strings')) ? 0.5 : 0} react={since(f, w('legs'))} />
          {st > 0.01 ? <Strings pts={veeStrings(P, 1.2)} top={14} o={0.75 * st} /> : null}
          <Glow p={[P[0], 8, P[2]]} s={6} c="#E8E2A0" o={0.18 * st} />
        </Shot>
      );
    },
  },
  {
    id: 'h3',
    section: 'Hook',
    vo: 'All down the street, other people are getting up too. <gasp> Slowly. Stiffly. <short pause> Like they all slept wrong.',
    sfx: [{ at: 0, s: 'rumble', v: 0.25 }, { at: 'getting', s: 'moan', v: 0.35 }, { at: 'slowly', s: 'crunch', v: 0.4 }, { at: 'stiffly', s: 'creak', v: 0.45 }, { at: 'wrong', s: 'thud', v: 0.35 }],
    shot: (f, d, w) => {
      const rise = tw(f, w('getting'), w('wrong', 20), 0, 1);
      return (
        <Shot mood="night" {...NIGHT_FOG} keyPos={[-4, 9, -8]} drift={1} cam={dolly(f, d, [2.2, 1.6, 6.5], [3.0, 5.2, 10.5], [-0.2, 1.4, -6], 34, [-0.4, 1.0, -12])}>
          <NightStreet />
          <Vee3D {...Z(0.05, 0.9)} position={[1.6, 0, 3.4]} rotY={Math.PI + 0.3} scale={1.2} turn={0.4} expr="scared" />
          <Horde n={70} area={[-3.2, 3.2, -40, 1]} seed={3} rise={rise} rot={0.05} arms={0.3} keepOut={[[1.6, 3.4, 1.4]]} />
        </Shot>
      );
    },
  },
  {
    id: 'title',
    section: 'Hook',
    trans: 'flash',
    vo: "Congratulations. <short pause> You're a zombie. <short pause> <short pause> What if you were a zombie, in a zombie apocalypse?",
    sfx: [{ at: 0, s: 'moan', v: 0.35 }, { at: 'zombie', s: 'pop', v: 0.4 }, { at: 'what', s: 'riser', v: 0.35, shift: -20 }, { at: 'what', s: 'boom', v: 0.55 }, { at: 'apocalypse', s: 'steps', v: 0.5 }],
    shot: (f, d, w) => {
      const T = w('what');
      const P: V3 = [0, 0, tw(f, 0, d, 3.0, 5.0)];
      return (
        <Shot
          mood="night"
          {...NIGHT_FOG}
          keyPos={[3, 9, -10]}
          cam={{ pos: [0.2, lerp(1.2, 1.7, ramp(f, T, 40)), tw(f, 0, d, 8.6, 11.5)], target: [0, 1.6, P[2] - 2], fov: 34 }}
          label={on(f, T) ? 'WHAT IF YOU WERE A ZOMBIE?' : undefined}
          labelPos="center"
          labelSize={92}
          sub="IN A ZOMBIE APOCALYPSE"
          labelOpacity={ramp(f, T, 8)}
          flash={on(f, T) && f < T + 6 ? 0.5 * (1 - (f - T) / 6) : 0}
          shake={on(f, T) && f < T + 14 ? 0.5 : 0}
        >
          <NightStreet />
          <Vee3D {...Z(0.08)} position={P} scale={1.2} walk={0.8} reachL={1.35} reachR={1.25} expr={on(f, w('zombie')) ? 'deadpan' : 'happy'} react={since(f, w('zombie'))} />
          <Horde n={90} area={[-3.3, 3.3, -30, 2]} seed={5} target={[0, 0, 30]} speed={0.6} arms={1} rot={0.08} keepOut={[[0, 3, 1.8]]} />
        </Shot>
      );
    },
  },

  /* ================= ORIGIN ================= */
  {
    id: 'o1',
    section: 'Origin',
    trans: 'whip',
    vo: "Here's how lunch went. <short pause> It's August, the hottest day of the summer. A stranger on the sidewalk grabs your arm, and bites it. <short pause> Two hours later, you're dead.",
    sfx: [{ at: 0, s: 'street', v: 0.2 }, { at: 0, s: 'whoosh', v: 0.4 }, { at: 'grabs', s: 'swish', v: 0.5 }, { at: 'bites', s: 'clack', v: 0.6 }, { at: 'dead', s: 'sting', v: 0.45 }],
    shot: (f, d, w) => {
      const G = w('grabs');
      const Bt = w('bites');
      const D = w('dead');
      const lunge = ramp(f, G - 6, 10);
      const fall = ramp(f, D - 4, 14);
      return (
        <Shot
          mood="warm"
          {...DAY_FOG}
          keyPos={[3, 14, 4]}
          tint="rgba(255,150,70,0.22)"
          cam={on(f, D) ? { pos: [1.8, 3.4, 4.2], target: [0.2, 0.3, 1.2], fov: 32 } : dolly(f, D, [3.6, 1.8, 7.2], [2.2, 1.7, 4.8], [0.2, 1.6, 1.2], 32)}
          label={on(f, D) ? '2:30 PM' : on(f, w('august')) ? 'AUGUST' : on(f, w('lunch')) ? '12:30 PM' : undefined}
          sub={on(f, w('august')) && !on(f, D) ? 'the hottest day of the summer' : undefined}
          labelPos="right"
          labelOpacity={on(f, D) ? ramp(f, D, 8) : ramp(f, w('lunch'), 8)}
          shake={on(f, Bt) && f < Bt + 10 ? 0.5 : 0}
        >
          <DayStreet heat smoke={false} />
          {/* alive, you, with a sandwich */}
          <group position={[0.2, 0, 1.2]} rotation={[-(Math.PI / 2) * fall, 0, 0]}>
            <Vee3D body="hoodie" scale={1.2} expr={on(f, D) ? 'deadpan' : on(f, Bt) ? 'shocked' : on(f, G) ? 'scared' : 'happy'} react={since(f, Bt)} armL={on(f, G) && !on(f, D) ? 0.9 : 0.2} rotY={on(f, G) ? -0.5 : 0.2} cloud={on(f, D) ? 0.6 : 0} />
          </group>
          {!on(f, D) ? <B p={[0.75, 1.25, 1.55]} s={[0.3, 0.12, 0.2]} c="#E8C890" /> : null}
          {/* the stranger */}
          {!on(f, D) ? <Horde n={1} area={[-1.6, -1.5, 0.6, 0.7]} seed={9} target={[0.2, 0, 1.2]} speed={0} face arms={0.6 + lunge * 0.8} rot={0.3} /> : null}
          {/* everyone else having a normal day */}
          <Person3D p={[2.6, 0, tw(f, 0, d, -6, 4)]} c="#4F7A9A" walk={1} />
          <Person3D p={[-2.4, 0, tw(f, 0, d, 2, -10)]} rotY={Math.PI} c="#9A6A4F" walk={1} />
          <Person3D p={[1.4, 0, tw(f, 0, d, -18, -8)]} c="#6A8A5A" walk={1} />
        </Shot>
      );
    },
  },
  {
    id: 'o2',
    section: 'Origin',
    vo: 'What got into you is a fungus. <short pause> Nothing like it exists in people. But in the rainforests of Thailand, something very close to it lives in ants.',
    sfx: [{ at: 0, s: 'drone', v: 0.25 }, { at: 'fungus', s: 'shimmer', v: 0.45 }, { at: 'rainforests', s: 'whoosh', v: 0.45, shift: -6 }, { at: 'rainforests', s: 'birds', v: 0.22 }, { at: 'ants', s: 'drip', v: 0.4 }],
    shot: (f, d, w) => {
      const R = w('rainforests');
      if (!on(f, R)) {
        const g = tw(f, w('fungus') - 10, R, 0.05, 1);
        return (
          <Shot mood="night" sky={false} fogNear={6} fogFar={30} cam={dolly(f, R, [0, 1.4, 4.6], [0.3, 1.3, 3.4], [0, 1.2, 0], 30)}>
            <B p={[0, -0.05, 0]} s={[30, 0.1, 30]} c="#0E0F14" cast={false} />
            <Vee3D {...Z(0.05, 0.6, 0)} scale={1} expr="scared" look={[-0.6, -0.4]} armL={0.35} />
            {/* the fungus spreading through you: glowing threads along arms, legs, body */}
            <Hyphae from={[-0.32, 0.88, 0.05]} to={[-0.42, 0.45, 0.1]} n={5} r={0.09} grow={g} seed={1} />
            <Hyphae from={[0.32, 0.88, 0.05]} to={[0.42, 0.45, 0.1]} n={5} r={0.09} grow={g * 0.9} seed={2} />
            <Hyphae from={[0, 0.95, 0]} to={[0, 0.4, 0]} n={8} r={0.3} grow={g} seed={3} />
            <Hyphae from={[-0.12, 0.42, 0]} to={[-0.12, 0.05, 0]} n={4} r={0.08} grow={g * 0.8} seed={4} />
            <Hyphae from={[0.12, 0.42, 0]} to={[0.12, 0.05, 0]} n={4} r={0.08} grow={g * 0.8} seed={5} />
            <Glow p={[0, 0.7, 0.2]} s={2.4 * g} c="#F2E6A8" o={0.35} />
            <Particles kind="spores" n={60} p={[0, 1.2, 0]} box={[3, 2.5, 2]} speed={0.5} />
          </Shot>
        );
      }
      const fr = f - R;
      return (
        <Shot mood="day" fogNear={8} fogFar={46} keyPos={[-4, 18, -8]} cam={dolly(fr, d - R, [4.5, 4.2, 9], [2.6, 2.4, 6.4], [0, 1.4, 0], 32)} label={on(f, w('thailand')) ? 'THAILAND' : undefined} labelOpacity={ramp(f, w('thailand'), 8)}>
          <Rainforest f={f}>
            <Leaf p={[0, 1.0, -1.6]} rot={[-0.15, 0, 0]} s={4} c="#4A8A42" />
            <Ant p={[tw(fr, 0, d - R, -0.6, 0.4), 1.18, 0.6]} rotY={Math.PI / 2} s={4} walk={1} />
            <Ant p={[2.6, 0.05, 2.4]} rotY={-2.2} s={4} walk={1} />
          </Rainforest>
        </Shot>
      );
    },
  },
  {
    id: 'o3',
    section: 'Origin',
    vo: "It spreads through the ant's body, and wraps around its muscles. <short pause> It leaves the brain alone. It just pulls the muscles, like strings on a puppet.",
    sfx: [{ at: 0, s: 'birds', v: 0.2 }, { at: 'spreads', s: 'fizz', v: 0.4 }, { at: 'wraps', s: 'shimmer', v: 0.35 }, { at: 'brain', s: 'ding', v: 0.3 }, { at: 'strings', s: 'creak', v: 0.4 }],
    shot: (f, d, w) => {
      const x = tw(f, w('spreads'), w('muscles', 10), 0, 1);
      const st = ramp(f, w('strings'), 18);
      const pull = Math.max(0, Math.sin(f * 0.12)) * st;
      const A: V3 = [0, 1.18, 0.4];
      return (
        <Shot mood="day" fogNear={6} fogFar={40} keyPos={[-4, 18, -8]} cam={dolly(f, d, [2.6, 2.6, 3.8], [-1.6, 2.2, 3.2], [0, 1.5, 0.2], 30)} label={on(f, w('brain')) && !on(f, w('pulls')) ? 'BRAIN: UNTOUCHED' : undefined} labelSize={78} labelOpacity={ramp(f, w('brain'), 8)}>
          <Rainforest f={f}>
            <Leaf p={[0, 1.0, -1.6]} rot={[-0.15, 0, 0]} s={4} c="#4A8A42" />
            <group position={[A[0], A[1] + pull * 0.08, A[2]]}>
              <Ant p={[0, 0, 0]} rotY={Math.PI / 2} s={4} xray={x} walk={0.4 + pull * 2} />
            </group>
            {on(f, w('brain')) ? <Glow p={[0.32, 1.75, 0.4]} s={0.9} c="#FFFFFF" o={0.45 * ramp(f, w('brain'), 10)} /> : null}
            {st > 0.01 ? <Strings pts={[[-0.3, 1.5, 0.75], [0.2, 1.5, 0.85], [-0.5, 1.6, 0.4]]} top={9} o={0.8 * st} /> : null}
          </Rainforest>
        </Shot>
      );
    },
  },
  {
    id: 'o4',
    section: 'Origin',
    vo: "Your fungus had one problem. You were too warm. <short pause> Most fungi can't grow at body temperature. That heat is a big part of why mammals don't get eaten alive by mold.",
    sfx: [{ at: 0, s: 'street', v: 0.18 }, { at: 'problem', s: 'tick', v: 0.4 }, { at: 'warm', s: 'fizz', v: 0.35 }, { at: 'grow', s: 'shimmer', v: 0.25 }, { at: 'mold', s: 'pop', v: 0.4 }],
    shot: (f, d, w) => {
      const tries = 0.15 + Math.abs(Math.sin(f * 0.07)) * 0.2;
      return (
        <Shot
          mood="warm"
          {...DAY_FOG}
          keyPos={[3, 14, 4]}
          tint="rgba(255,140,60,0.25)"
          cam={dolly(f, d, [-1.6, 3.6, 4.6], [-0.6, 2.8, 3.6], [0.4, 0.4, 0.6], 32)}
          label={on(f, w('warm')) ? '98.6°F' : undefined}
          sub={on(f, w('warm')) ? 'body temperature' : undefined}
          labelPos="right"
          labelOpacity={ramp(f, w('warm'), 8)}
        >
          <DayStreet heat zMin={-40} smoke />
          <group position={[0.2, 0, 1.6]} rotation={[-Math.PI / 2, 0, 0.15]}>
            <Vee3D {...Z(0.0, 0.5, 0)} scale={1.2} expr="deadpan" armL={0.5} armR={0.3} />
          </group>
          {/* the fungus tries to grow along your arm, and stalls in the heat */}
          <Hyphae from={[-0.3, 0.12, 1.2]} to={[-0.6, 0.12, 0.6]} n={5} r={0.07} grow={tries} seed={7} />
          <Thermometer p={[-1.6, 0.18, 0.4]} level={0.88} s={0.8} />
          <Glow p={[-1.6, 0.4, 0.4]} s={1.6} c="#FF6A3A" o={0.3} />
          {/* the apocalypse starting behind you */}
          <Runner p={[2.6, 0, tw(f, 0, d, -4, 8)]} c="#4F7A9A" />
          <Runner p={[-2.2, 0, tw(f, 0, d, -14, -2)]} c="#B5483A" />
          <Horde n={6} area={[-2.6, 2.6, -14, -6]} seed={11} target={[0, 0, 4]} speed={0.5} rot={0.1} />
          {on(f, w('mold')) ? <Bacterium3D p={[0.6, 1.4, 2.2]} s={0.25 * popAt(f, w('mold'))} c="#9DB47E" glow={0.4} /> : null}
        </Shot>
      );
    },
  },
  {
    id: 'o5',
    section: 'Origin',
    vo: 'So it waited. <short pause> All afternoon, you cooled down on the hot sidewalk. <short pause> By nine, you were cool enough.',
    sfx: [{ at: 0, s: 'street', v: 0.15 }, { at: 'afternoon', s: 'ff', v: 0.4 }, { at: 'cooled', s: 'tick', v: 0.35 }, { at: 'nine', s: 'crickets', v: 0.2 }, { at: 'enough', s: 'ding', v: 0.4 }],
    shot: (f, d, w) => {
      const t = tw(f, w('afternoon'), w('nine'), 0, 1);
      const hour = Math.round(lerp(14.5, 21, t));
      const lab = `${hour > 12 ? hour - 12 : hour}:00 PM`;
      const night = on(f, w('nine'));
      return (
        <Shot
          mood={night ? 'night' : 'warm'}
          {...(night ? NIGHT_FOG : DAY_FOG)}
          keyPos={[lerp(6, -8, t), lerp(14, 3, t), lerp(4, -2, t)]}
          tint={night ? undefined : `rgba(${Math.round(lerp(255, 90, t))},${Math.round(lerp(150, 90, t))},${Math.round(lerp(70, 160, t))},${lerp(0.22, 0.4, t)})`}
          cam={dolly(f, d, [0.6, 5.2, 3.2], [0.6, 4.0, 2.6], [0.4, 0.3, 0.9], 34)}
          label={on(f, w('afternoon')) ? lab : undefined}
          labelPos="right"
          labelOpacity={ramp(f, w('afternoon'), 8)}
        >
          {night ? <NightStreet zMin={-30} /> : <DayStreet heat zMin={-30} smoke={false} />}
          <group position={[0.2, 0, 1.6]} rotation={[-Math.PI / 2, 0, 0.15]}>
            <Vee3D {...Z(0.03, lerp(0.5, 0.9, t), 0)} scale={1.2} expr={on(f, w('enough')) ? 'shocked' : 'deadpan'} armL={0.5} armR={0.3} />
          </group>
          <Thermometer p={[-1.6, 0.18, 0.4]} level={lerp(0.88, 0.45, tw(f, w('afternoon'), w('enough'), 0, 1))} s={0.8} c={on(f, w('enough')) ? '#5EA8D8' : '#D8402F'} />
          <Hyphae from={[-0.3, 0.12, 1.2]} to={[-0.6, 0.12, 0.6]} n={5} r={0.07} grow={on(f, w('enough')) ? 1 : 0.2} seed={7} />
        </Shot>
      );
    },
  },
  {
    id: 'o6',
    section: 'Origin',
    vo: "One more thing. Your brain stopped at lunch. <short pause> You shouldn't be watching any of this. <short pause> That's the one thing in this story we're making up. Everything your body does from here is real.",
    sfx: [{ at: 0, s: 'hum', v: 0.2 }, { at: 'stopped', s: 'beep_lo', v: 0.35 }, { at: 'watching', s: 'swish', v: 0.35 }, { at: 'making', s: 'stamp', v: 0.5 }, { at: 'real', s: 'stamp', v: 0.55 }],
    shot: (f, d, w) => {
      const M = w('making');
      const R = w('real');
      return (
        <Shot
          mood="night"
          sky={false}
          fogNear={6}
          fogFar={22}
          keyPos={[0, 9, 2]}
          cam={dolly(f, d, [0, 1.8, 5.0], [0, 1.75, 3.6], [0, 1.6, 0], 30)}
          label={on(f, R) ? 'REAL' : on(f, M) ? 'MADE UP' : undefined}
          labelPos="left"
          labelOpacity={on(f, R) ? ramp(f, R, 6) : ramp(f, M, 6)}
        >
          <B p={[0, -0.05, 0]} s={[30, 0.1, 30]} c="#121318" cast={false} />
          <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[1.6, 40]} />
            <meshBasicMaterial color="#3A3A30" transparent opacity={0.6} />
          </mesh>
          <GodRays from={[0, 9, 0]} n={4} len={10} spread={1.2} c="#FFF2D0" o={0.12} tilt={0} />
          <Vee3D {...Z(0.05, 0.9, 0.2)} scale={1} expr={on(f, R) ? 'deadpan' : on(f, w('watching')) ? 'shocked' : 'thinking'} react={since(f, w('watching'))} look={[0, 0]} />
          <Particles kind="dust" n={80} p={[0, 2, 0]} box={[3, 4, 3]} speed={0.4} />
        </Shot>
      );
    },
  },
  {
    id: 'o7',
    section: 'Origin',
    trans: 'dip',
    vo: "Hour one. You take your first steps. <short pause> They're terrible. You walk like a folding chair.",
    sfx: [{ at: 0, s: 'crickets', v: 0.2 }, { at: 'first', s: 'step', v: 0.5 }, { at: 'steps', s: 'step', v: 0.5 }, { at: 'terrible', s: 'thud', v: 0.5 }, { at: 'terrible', s: 'creak', v: 0.35, shift: 6 }],
    shot: (f, d, w) => {
      const T = w('terrible');
      const trip = on(f, T) ? Math.sin(Math.min(1, (f - T) / 14) * Math.PI) * 0.5 : 0;
      const z = tw(f, w('first'), d, 0.5, 2.4);
      return (
        <Shot mood="night" {...NIGHT_FOG} keyPos={[-4, 8, -6]} drift={1.3} cam={dolly(f, d, [0.6, 1.0, 6.4], [0.4, 1.2, 5.6], [0.2, 1.4, 1], 32)} label="HOUR 1" labelOpacity={ramp(f, 4, 10)} shake={on(f, T) && f < T + 10 ? 0.4 : 0}>
          <NightStreet zMin={-40} />
          <group position={[0.2, 0, z]} rotation={[trip * 0.4, 0, trip]}>
            <Vee3D {...Z(0.05, 0.9, 1)} scale={1.2} walk={on(f, w('first')) ? 0.9 : 0} reachL={0.9 + trip} reachR={0.6} expr={on(f, T) ? 'scared' : 'deadpan'} react={since(f, T)} />
          </group>
          <Horde n={30} area={[-3.2, 3.2, -26, -3]} seed={7} target={[0, 0, 10]} speed={0.25} arms={0.8} rot={0.06} />
        </Shot>
      );
    },
  },
  {
    id: 'o8',
    section: 'Origin',
    vo: "You're stiff, and getting stiffer. <short pause> When you die, your muscles run out of the fuel they need to relax. So they lock. Doctors call it rigor mortis.",
    sfx: [{ at: 0, s: 'hum', v: 0.18 }, { at: 'stiff', s: 'creak', v: 0.4 }, { at: 'fuel', s: 'bubble', v: 0.4 }, { at: 'lock', s: 'clunk', v: 0.5 }, { at: 'rigor', s: 'freeze', v: 0.35 }],
    shot: (f, d, w) => {
      const L = w('lock');
      const fuel = tw(f, w('fuel'), L, 1, 0);
      const lock = ramp(f, L, 6);
      return (
        <Shot
          mood="cool"
          sky={false}
          fogNear={8}
          fogFar={30}
          keyPos={[3, 6, 6]}
          cam={on(f, w('die')) ? dolly(f, d, [0.8, 0.4, 5.4], [0, 0.1, 4.4], [0, 0, 0], 32) : dolly(f, d, [2.4, 1.4, 4.4], [2.0, 1.4, 3.8], [0, 1.4, 0], 30)}
          label={on(f, w('rigor')) ? 'RIGOR MORTIS' : undefined}
          labelPos="top"
          labelOpacity={ramp(f, w('rigor'), 8)}
          shake={on(f, L) && f < L + 8 ? 0.5 : 0}
        >
          <B p={[0, -2.1, 0]} s={[30, 0.1, 30]} c="#2A2E36" cast={false} />
          {on(f, w('die')) ? (
            <>
              <Fibers f={f} fuel={fuel} lock={lock} />
              <Particles kind="dust" n={60} p={[0, 0, 0]} box={[5, 3, 3]} speed={0.3} c="#F2D27A" o={0.2} />
            </>
          ) : (
            <Vee3D {...Z(0.05, 0.9, 0.5)} scale={1} expr="scared" reachR={Math.min(0.5, f * 0.01)} armR={0.2} react={since(f, w('stiff'))} />
          )}
        </Shot>
      );
    },
  },
  {
    id: 'o9',
    section: 'Origin',
    vo: "It starts in your face, and spreads. By morning, it'll be everywhere. <short pause> That's why zombies shamble. <short pause> Not hunger. <short pause> Cramp.",
    sfx: [{ at: 0, s: 'crickets', v: 0.2 }, { at: 'face', s: 'creak', v: 0.35 }, { at: 'everywhere', s: 'freeze', v: 0.3 }, { at: 'shamble', s: 'steps', v: 0.5 }, { at: 'cramp', s: 'thud', v: 0.5 }],
    shot: (f, d, w) => {
      const S = w('shamble');
      if (!on(f, S)) {
        return (
          <Shot mood="night" {...NIGHT_FOG} keyPos={[-4, 8, -6]} cam={dolly(f, S, [0.4, 2.0, 3.0], [0.3, 2.0, 2.3], [0.2, 1.85, 0.6], 26)}>
            <NightStreet zMin={-30} />
            <Vee3D {...Z(0.06, 0.9, 0.3)} position={[0.2, 0, 0.6]} scale={1.2} expr={on(f, w('face')) ? 'deadpan' : 'scared'} react={since(f, w('face'))} tilt={on(f, w('everywhere')) ? 0.18 : 0} />
          </Shot>
        );
      }
      const fr = f - S;
      return (
        <Shot mood="night" {...NIGHT_FOG} keyPos={[-4, 8, -6]} cam={dolly(fr, d - S, [4.4, 1.3, 7], [3.2, 1.5, 5.5], [0, 1.4, 0], 32)} label={on(f, w('cramp')) ? 'CRAMP.' : undefined} labelOpacity={ramp(f, w('cramp'), 6)}>
          <NightStreet />
          <Vee3D {...Z(0.06, 0.9, 1)} position={[0.4, 0, tw(fr, 0, d - S, 0, 1.6)]} scale={1.2} walk={1} reachL={1.3} reachR={1.2} expr={on(f, w('cramp')) ? 'deadpan' : 'neutral'} react={since(f, w('cramp'))} />
          <Horde n={60} area={[-3.3, 3.3, -30, 1]} seed={13} target={[0, 0, 20]} speed={0.35} arms={1} rot={0.08} keepOut={[[0.4, 0.5, 1.6]]} />
        </Shot>
      );
    },
  },
  {
    id: 'o10',
    section: 'Origin',
    vo: 'Your eyes stayed open all afternoon, and dried out. Everything is a milky blur. <short pause> So the fungus steers you by sound.',
    sfx: [{ at: 0, s: 'crickets', v: 0.2 }, { at: 'dried', s: 'fizz', v: 0.3 }, { at: 'blur', s: 'swish', v: 0.4 }, { at: 'sound', s: 'radio', v: 0.4 }],
    shot: (f, d, w) => {
      const Bl = w('milky');
      if (!on(f, Bl)) {
        return (
          <Shot mood="night" {...NIGHT_FOG} keyPos={[-2, 6, 6]} drift={0.6} cam={dolly(f, Bl, [0.25, 1.95, 2.0], [0.22, 1.93, 1.6], [0.2, 1.9, 0], 24)}>
            <NightStreet zMin={-30} />
            <Vee3D {...Z(0.06, tw(f, 0, w('dried', 10), 0.3, 1), 0)} scale={1.2} expr="neutral" />
          </Shot>
        );
      }
      const blur = tw(f, Bl, Bl + 12, 0, 7);
      const bar = 108;
      return (
        <AbsoluteFill style={{ background: '#000' }}>
          <AbsoluteFill style={{ filter: `blur(${blur}px) brightness(1.15)` }}>
            <Shot mood="night" {...NIGHT_FOG} bars={false} keyPos={[-4, 8, -6]} drift={2} cam={{ pos: [0.3, 2.0, 4.0 + Math.sin(f / 20) * 0.1], target: [-2, 6, -4], fov: 50 }}>
              <NightStreet />
              <Horde n={30} area={[-3, 3, -18, 1]} seed={17} target={[0, 0, 6]} speed={0.2} arms={1} rot={0.08} />
              <SoundRings p={WIN_T} f={f} start={w('sound')} />
            </Shot>
          </AbsoluteFill>
          <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(230,240,235,0.18), rgba(230,240,235,0.38))' }} />
          <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: bar, background: '#000' }} />
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: bar, background: '#000' }} />
        </AbsoluteFill>
      );
    },
  },
  {
    id: 'o11',
    section: 'Origin',
    vo: "And at ten o'clock, there's a sound. <short pause> Music, from a fourth floor window over a laundromat. The same song, on repeat. <short pause> Someone in apartment four B is alive, and very bored.",
    sfx: [{ at: 0, s: 'crickets', v: 0.2 }, { at: 'sound', s: 'click', v: 0.4 }, { at: 'music', s: 'song', v: 0.35 }, { at: 'repeat', s: 'song', v: 0.3 }, { at: 'bored', s: 'pop', v: 0.3 }],
    shot: (f, d, w) => {
      const lit = on(f, w('sound'));
      const c = tw(f, 0, d, 0, 1);
      return (
        <Shot
          mood="night"
          {...NIGHT_FOG}
          keyPos={[4, 10, 2]}
          cam={{ pos: [lerp(3.0, 1.6, c), lerp(1.6, 9.4, c), lerp(4, -0.6, c)], target: [WIN_T[0], lerp(4, WIN_T[1], c), WIN_T[2]], fov: lerp(46, 30, c) }}
          label={on(f, w('four')) ? '4B' : on(f, w('ten')) ? '10:00 PM' : undefined}
          labelPos="right"
          labelOpacity={on(f, w('four')) ? ramp(f, w('four'), 8) : ramp(f, w('ten'), 8)}
        >
          <NightStreet lit={lit} />
          {lit ? <Notes p={[WIN_T[0] + 0.5, WIN_T[1] + 0.3, WIN_T[2]]} n={7} o={ramp(f, w('music'), 15)} /> : null}
          <Horde n={24} area={[-3, 3, -20, 2]} seed={19} target={UNDER} speed={on(f, w('music')) ? 0.5 : 0} start={w('music')} arms={0.9} rot={0.08} />
        </Shot>
      );
    },
  },
  {
    id: 'o12',
    section: 'Origin',
    vo: "You walk toward it. So do a hundred other people. <short pause> You stand under the window all night with your arms up, like the world's worst concert.",
    sfx: [{ at: 0, s: 'song', v: 0.25 }, { at: 'walk', s: 'steps', v: 0.5 }, { at: 'hundred', s: 'moan', v: 0.4 }, { at: 'arms', s: 'swish', v: 0.4 }, { at: 'concert', s: 'song', v: 0.25 }],
    shot: (f, d, w) => {
      const up = ramp(f, w('arms'), 14);
      const P: V3 = [UNDER[0] + 0.6, 0, UNDER[2] + 1.6];
      const c = tw(f, 0, d, 0, 1);
      return (
        <Shot
          mood="night"
          {...NIGHT_FOG}
          keyPos={[4, 10, 2]}
          cam={{ pos: [WIN_T[0] + 1.2 + c * 0.8, WIN_T[1] - 1.5 - c * 2, WIN_T[2] + 3.5 - c * 5], target: [P[0] + 1.5, 0.6, P[2] - 1], fov: 40 }}
        >
          <NightStreet />
          <Notes p={[WIN_T[0] + 0.5, WIN_T[1] + 0.3, WIN_T[2]]} n={7} />
          <Vee3D {...Z(0.08)} position={P} rotY={-Math.PI / 2 - 0.2} scale={1.2} reachL={lerp(1.3, 2.7, up)} reachR={lerp(1.2, 2.6, up)} turn={0.2} expr={on(f, w('concert')) ? 'deadpan' : 'neutral'} react={since(f, w('arms'))} />
          <Horde n={110} area={[-3.3, 3.3, -14, 6]} seed={21} target={UNDER} speed={0} face arms={lerp(1, 1.7, up)} rot={0.08} keepOut={[[P[0], P[2], 1.2]]} />
        </Shot>
      );
    },
  },

  /* ================= ACT 1 ================= */

  {
    id: 'o12b',
    section: 'Origin',
    vo: "Around four in the morning, the song stops. <short pause> The window goes dark. <short pause> A hundred zombies lower their arms, and stand there, waiting for an encore that won't come until tomorrow.",
    sfx: [{ at: 0, s: 'song', v: 0.2 }, { at: 'stops', s: 'click', v: 0.45 }, { at: 'dark', s: 'swish', v: 0.25 }, { at: 'lower', s: 'moan', v: 0.3 }, { at: 'tomorrow', s: 'crickets', v: 0.18 }],
    shot: (f, d, w) => {
      const lit = !on(f, w('stops'));
      const down = ramp(f, w('lower'), 24);
      const P: V3 = [UNDER[0] + 0.6, 0, UNDER[2] + 1.6];
      return (
        <Shot mood="night" {...NIGHT_FOG} keyPos={[6, 6, 8]} tint="rgba(120,90,160,0.18)" cam={dolly(f, d, [4.4, 2.6, 7.4], [3.4, 2.2, 6.0], [-2.6, 3.4, -3.6], 38)} label={on(f, w('four')) && lit ? '4:00 AM' : undefined} labelPos="right" labelOpacity={ramp(f, w('four'), 8)}>
          <NightStreet lit={lit} />
          {lit ? <Notes p={[WIN_T[0] + 0.5, WIN_T[1] + 0.3, WIN_T[2]]} n={5} /> : null}
          <Vee3D {...Z(0.1)} position={P} rotY={-Math.PI / 2 - 0.2} scale={1.2} reachL={lerp(2.6, 0.5, down)} reachR={lerp(2.5, 0.6, down)} turn={0.2} expr={on(f, w('encore')) ? 'deadpan' : lit ? 'happy' : 'neutral'} />
          <Horde n={110} area={[-3.3, 3.3, -14, 6]} seed={21} target={UNDER} face arms={lerp(1.7, 0.4, down)} rot={0.1} keepOut={[[P[0], P[2], 1.2]]} />
        </Shot>
      );
    },
  },
  {
    id: 'a1',
    section: 'Act 1',
    trans: 'whip',
    vo: 'Day two. You loosen up. <short pause> Rigor mortis doesn\'t last. After about a day, the locked muscles start to break down, and let go. <short pause> You can bend your knees again. It\'s the best news you\'ve had since lunch.',
    sfx: [{ at: 0, s: 'birds', v: 0.2 }, { at: 0, s: 'whoosh', v: 0.35 }, { at: 'loosen', s: 'pop', v: 0.45 }, { at: 'break', s: 'creak', v: 0.35 }, { at: 'go', s: 'slide', v: 0.4 }],
    shot: (f, d, w) => {
      const loose = ramp(f, w('loosen'), 10);
      const wig = Math.sin(f * 0.25) * loose;
      return (
        <Shot mood="day" {...DAY_FOG} keyPos={[6, 12, 6]} cam={dolly(f, d, [3.6, 1.6, 6.4], [2.4, 1.8, 4.8], [0.3, 1.5, 1], 32)} label="DAY 2" labelOpacity={ramp(f, 4, 10)}>
          <DayStreet zMin={-50} />
          <Vee3D {...Z(0.15, 1, 0.3)} position={[0.3, 0, 1]} scale={1.2} armL={0.3 + wig * 0.6} armR={0.3 - wig * 0.6} reachL={on(f, w('go')) ? 0 : 0.5 + wig * 0.4} reachR={0.5 - wig * 0.4} expr={on(f, w('loosen')) ? 'happy' : 'deadpan'} react={since(f, w('loosen'))} tilt={wig * 0.15} />
          <Horde n={40} area={[-3.3, 3.3, -30, -2]} seed={23} arms={0.5} rot={0.15} face={false} />
        </Shot>
      );
    },
  },
  {
    id: 'a2',
    section: 'Act 1',
    vo: 'Which means today, you can almost jog. <short pause> The whole crowd gets faster at once. <short pause> The living notice.',
    sfx: [{ at: 0, s: 'birds', v: 0.15 }, { at: 'jog', s: 'steps', v: 0.5 }, { at: 'faster', s: 'whoosh', v: 0.4 }, { at: 'faster', s: 'moan', v: 0.35 }, { at: 'notice', s: 'sting', v: 0.4 }],
    shot: (f, d, w) => {
      const N = w('notice');
      const z = tw(f, 0, d, -2, 6);
      return (
        <Shot mood="day" {...DAY_FOG} keyPos={[6, 12, 6]} drift={1.6} cam={{ pos: [1.4, 1.6, z + 5.4], target: [0.2, 1.4, z - 2], fov: 34 }}>
          <DayStreet zMin={-60} />
          <Vee3D {...Z(0.16, 1, 0.45)} position={[0.2, 0, z]} scale={1.2} walk={1} reachL={1.2} reachR={1.1} expr={on(f, w('jog')) ? 'happy' : 'neutral'} react={since(f, w('jog'))} />
          <Horde n={80} area={[-3.3, 3.3, -36, -4]} seed={25} target={[0, 0, 40]} speed={on(f, w('faster')) ? 1.4 : 0.6} arms={1} rot={0.15} keepOut={[[0.2, -2, 1.5]]} />
          {on(f, N) ? (
            <>
              <Runner p={[1.6, 0, z + 14 + (f - N) * 0.18]} rotY={0} c="#4F7A9A" />
              <Runner p={[-1.8, 0, z + 16 + (f - N) * 0.2]} rotY={0.1} c="#C9A04A" />
            </>
          ) : (
            <>
              <Person3D p={[1.6, 0, z + 14]} rotY={Math.PI} c="#4F7A9A" />
              <Person3D p={[-1.8, 0, z + 16]} rotY={Math.PI} c="#C9A04A" />
            </>
          )}
        </Shot>
      );
    },
  },
  {
    id: 'a3',
    section: 'Act 1',
    vo: "A woman runs past, and your jaw snaps at her before you even see her. <short pause> That's the fungus doing what rabies does. Rabies lives in saliva, and it makes animals aggressive, so they bite. <short pause> Spread by mouth. Attack with the mouth.",
    sfx: [{ at: 0, s: 'street', v: 0.12 }, { at: 'runs', s: 'steps', v: 0.45 }, { at: 'snaps', s: 'clack', v: 0.6 }, { at: 'rabies', s: 'sting', v: 0.35 }, { at: 'bite', s: 'clack', v: 0.5 }, { at: 'attack', s: 'clack', v: 0.45 }],
    shot: (f, d, w) => {
      const Sn = w('snaps');
      const Rb = w('rabies');
      const snap = on(f, Sn) && f < Sn + 10 ? 1 : 0;
      const rx = tw(f, w('runs') - 20, Sn + 25, -6, 6);
      return (
        <Shot
          mood="day"
          {...DAY_FOG}
          keyPos={[6, 12, 6]}
          cam={on(f, Rb) ? dolly(f, d, [0.5, 1.95, 2.9], [0.4, 1.85, 2.3], [0.2, 1.7, 0.6], 26) : dolly(f, Rb, [2.8, 1.7, 5.4], [2.2, 1.7, 4.6], [0.4, 1.5, 0.8], 32)}
          label={on(f, Rb) && !on(f, w('spread')) ? 'RABIES' : on(f, w('spread')) ? 'BY MOUTH.' : undefined}
          labelPos="right"
          labelOpacity={on(f, w('spread')) ? ramp(f, w('spread'), 6) : ramp(f, Rb, 6)}
          shake={snap * 0.6}
        >
          <DayStreet zMin={-40} />
          <Vee3D {...Z(0.2, 1, 0.4)} position={[0.2, 0, 0.6]} rotY={snap ? 0.9 : 0.3} scale={1.2} reachL={1.2} reachR={1.2} expr={on(f, w('bite')) ? 'deadpan' : on(f, Sn) ? 'shocked' : 'neutral'} react={since(f, Sn)} squash={snap ? 1.08 : 1} />
          {f < Sn + 40 ? <Runner p={[rx, 0, 2.1]} rotY={Math.PI / 2} c="#C9604A" /> : null}
          <Splash p={[0.9, 1.8, 1.1]} at={Sn} n={8} c="#E8E8E0" power={0.25} r={0.02} />
        </Shot>
      );
    },
  },
  {
    id: 'a4',
    section: 'Act 1',
    vo: "And you're not scared of anything. <short pause> Not cars. Not fire. Not the man with the baseball bat. <short pause> Parasites are good at that. Rats infected with toxoplasma lose their fear of cat smell. Some even walk toward it.",
    sfx: [{ at: 0, s: 'street', v: 0.12 }, { at: 'cars', s: 'brake', v: 0.35 }, { at: 'fire', s: 'fire', v: 0.35 }, { at: 'bat', s: 'swish', v: 0.5 }, { at: 'rats', s: 'whoosh', v: 0.35 }, { at: 'walk', s: 'pop', v: 0.35 }],
    shot: (f, d, w) => {
      const Rt = w('rats');
      if (!on(f, Rt)) {
        const z = tw(f, 0, Rt, -10, -2);
        return (
          <Shot mood="day" {...DAY_FOG} keyPos={[6, 12, 6]} cam={{ pos: [3.0, 1.8, z + 6], target: [0, 1.4, z - 1], fov: 34 }}>
            <DayStreet zMin={-60} />
            <Vee3D {...Z(0.2, 1, 0.5)} position={[0.4, 0, z]} scale={1.2} walk={0.8} reachL={1.1} reachR={1.0} expr="neutral" />
            {/* a burning car you stroll past */}
            <group position={[-1.8, 0, -8]}>
              <Particles kind="embers" n={70} p={[0, 1.6, 0]} box={[2.6, 3, 1.4]} speed={1.2} />
              <Glow p={[0, 1.2, 0]} s={4} c="#FF8A3A" o={0.5} />
              <pointLight position={[0, 1.6, 0.6]} intensity={10} distance={8} color="#FF8A3A" />
            </group>
            {/* the man with the bat, who decides against it */}
            <group position={[2.4, 0, z - 3]} rotation={[0, -0.6, 0]}>
              <Person3D c="#4E5E8A" reach={on(f, w('bat')) ? 2.4 : 0.3} />
              <group position={[0.3, 1.5, 0]} rotation={[on(f, w('bat')) ? -2.4 : -0.3, 0, 0]}>
                <mesh position={[0, -0.9, 0.05]}>
                  <cylinderGeometry args={[0.06, 0.035, 0.9, 10]} />
                  <meshStandardMaterial color="#C8A060" roughness={0.6} />
                </mesh>
              </group>
            </group>
          </Shot>
        );
      }
      const fr = f - Rt;
      return (
        <Shot mood="cool" sky={false} fogNear={6} fogFar={24} keyPos={[3, 8, 5]} cam={dolly(fr, d - Rt, [0.9, 0.8, 2.4], [0.4, 0.6, 1.8], [0.3, 0.25, -0.2], 32)} label={on(f, w('toxoplasma')) ? 'TOXOPLASMA' : undefined} labelPos="top" labelOpacity={ramp(f, w('toxoplasma'), 8)}>
          <B p={[0, -0.05, 0]} s={[20, 0.1, 20]} c="#B8A890" cast={false} />
          <B p={[0, 1.5, -2.5]} s={[12, 3.2, 0.1]} c="#7E9AA8" cast={false} />
          <Cat p={[1.2, 0.0, -0.6]} rotY={2.6} s={1} />
          <Particles kind="spores" n={50} p={[0.4, 0.4, -0.2]} box={[2.2, 0.8, 1.4]} speed={0.6} c="#B8E07A" dir={[-0.008, 0.004]} />
          <Rat p={[tw(fr, 0, d - Rt, -1.6, 0.1), 0, tw(fr, 0, d - Rt, 0.6, 0.0)]} rotY={Math.PI / 2 - 0.3} s={1.3} walk={1} sniff={1} />
        </Shot>
      );
    },
  },
  {
    id: 'a5',
    section: 'Act 1',
    vo: 'Day two, afternoon. Something lands on your shoulder. <short pause> A crow. It looks at you with one eye, then the other. <short pause> Crows eat dead things. It knows exactly what you are.',
    sfx: [{ at: 0, s: 'birds', v: 0.18 }, { at: 'lands', s: 'flap', v: 0.5, shift: -10 }, { at: 'crow', s: 'crow', v: 0.45 }, { at: 'one', s: 'swish', v: 0.3 }, { at: 'other', s: 'swish', v: 0.3 }, { at: 'knows', s: 'sting', v: 0.3 }],
    shot: (f, d, w) => {
      const L = w('lands');
      const land = tw(f, L - 20, L, 0, 1);
      const S: V3 = [0.2, 2.25, 0.58];
      const cp: V3 = [lerp(4, S[0], land), lerp(5, S[1], land), lerp(-3, S[2], land)];
      const tilt = on(f, w('other')) ? -0.5 : on(f, w('one')) ? 0.5 : 0;
      return (
        <Shot mood="day" {...DAY_FOG} keyPos={[6, 12, 6]} label={on(f, w('day')) && !on(f, L) ? 'DAY 2' : undefined} sub="afternoon" labelOpacity={ramp(f, 2, 10)} cam={on(f, w('crow')) ? dolly(f, d, [2.9, 2.6, 4.6], [2.5, 2.5, 3.9], [0.3, 2.1, 0.5], 32) : dolly(f, d, [2.8, 1.8, 5.4], [2.4, 1.9, 4.6], [0.4, 1.6, 0.6], 32)}>
          <DayStreet zMin={-40} />
          <Vee3D {...Z(0.22, 1, 0.2)} position={[0.2, 0, 0.6]} scale={1.2} expr={on(f, w('knows')) ? 'deadpan' : on(f, L) ? 'scared' : 'neutral'} look={on(f, L) ? [0.9, -0.2] : [0, 0]} turn={on(f, L) ? 0.35 : 0} react={since(f, L)} onHead={land >= 1 ? <Crow p={[0.02, 0.35, -0.04]} rotY={0.3} s={1.05} tilt={tilt} turn={on(f, w('crow')) ? -0.5 : 0} caw={on(f, w('crow')) && f < w('crow') + 10 ? 1 : 0} /> : null} />
          {land < 1 ? <Crow p={cp} rotY={-1.3} s={1.25} flap={1} /> : null}
        </Shot>
      );
    },
  },
  {
    id: 'a6',
    section: 'Act 1',
    vo: 'Crows also remember faces. Researchers in Seattle who trapped crows while wearing a scary mask were still getting scolded by crows two years later. <short pause> This one is remembering yours. <short pause> Call him Kevin.',
    sfx: [{ at: 0, s: 'birds', v: 0.2 }, { at: 'seattle', s: 'whoosh', v: 0.3 }, { at: 'scolded', s: 'crow', v: 0.45 }, { at: 'years', s: 'crow', v: 0.4 }, { at: 'this', s: 'swish', v: 0.35 }, { at: 'kevin', s: 'pop', v: 0.4 }],
    shot: (f, d, w) => {
      const Th = w('this');
      if (!on(f, w('seattle')) || on(f, Th)) {
        const close = on(f, Th);
        return (
          <Shot mood="day" {...DAY_FOG} keyPos={[6, 12, 6]} cam={close ? dolly(f, d, [2.6, 2.6, 4.4], [2.3, 2.5, 3.8], [0.3, 2.1, 0.5], 30) : dolly(f, d, [2.6, 2.1, 4.4], [2.2, 2.1, 3.8], [0.3, 1.9, 0.5], 30)} label={on(f, w('kevin')) ? 'KEVIN' : undefined} labelPos="right" labelOpacity={ramp(f, w('kevin'), 6)}>
            <DayStreet zMin={-40} />
            <Vee3D {...Z(0.22, 1, 0.2)} position={[0.2, 0, 0.6]} scale={1.2} expr={on(f, w('kevin')) ? 'deadpan' : 'scared'} look={[0.9, -0.2]} turn={0.35} onHead={<Crow p={[0.02, 0.35, -0.04]} rotY={0.3} s={1.05} turn={Math.sin(f / 20) * 0.3} tilt={Math.sin(f / 14) * 0.4} caw={on(f, w('kevin')) && f < w('kevin') + 8 ? 1 : 0} />} />
          </Shot>
        );
      }
      const fr = f - w('seattle');
      const crows = [0, 1, 2, 3, 4];
      return (
        <Shot mood="day" fogNear={14} fogFar={70} keyPos={[6, 12, 6]} cam={dolly(fr, Th - w('seattle'), [4.6, 2.2, 7.4], [3.0, 2.4, 5.6], [0, 1.9, 0], 32)} label={on(f, w('two')) ? 'TWO YEARS LATER' : 'SEATTLE'} labelPos="right" labelOpacity={on(f, w('two')) ? ramp(f, w('two'), 6) : ramp(fr, 4, 8)}>
          <Park>
            <Person3D p={[0, 0, 0]} c="#6E7A8A" reach={Math.abs(Math.sin(f * 0.15)) * 1.6} />
            <OgreMask p={[0, 0, 0]} />
            {crows.map((i) => {
              const a = f * 0.06 + i * 1.3;
              const r = 1.6 + (i % 2) * 0.6;
              return <Crow key={i} p={[Math.cos(a) * r, 2.6 + Math.sin(f * 0.1 + i) * 0.5, Math.sin(a) * r]} rotY={-a} s={1.4} flap={1} caw={Math.sin(f * 0.2 + i) > 0.7 ? 1 : 0} />;
            })}
          </Park>
        </Shot>
      );
    },
  },
  {
    id: 'a7',
    section: 'Act 1',
    trans: 'whip',
    vo: 'Day three. The flies found you on day one. <short pause> Blowflies can smell a body from miles away, and get there in ten minutes. <short pause> Now their eggs are hatching. <groan>',
    sfx: [{ at: 0, s: 'flies', v: 0.25 }, { at: 0, s: 'whoosh', v: 0.35 }, { at: 'miles', s: 'whoosh', v: 0.4 }, { at: 'minutes', s: 'tick', v: 0.4 }, { at: 'hatching', s: 'flies', v: 0.3 }],
    shot: (f, d, w) => {
      const M = w('miles');
      const arrive = tw(f, M, w('minutes', 10), 0, 1);
      const sw: V3 = [lerp(-30, 0.2, arrive), lerp(14, 1.6, arrive), lerp(-60, 0.6, arrive)];
      const wide = on(f, M) && !on(f, w('now'));
      return (
        <Shot
          mood="warm"
          {...DAY_FOG}
          keyPos={[6, 14, 4]}
          tint="rgba(255,160,80,0.18)"
          cam={wide ? dolly(f, d, [5, 4.6, 12], [4, 4.0, 10], [-4, 3, -10], 40) : dolly(f, d, [2.4, 2.0, 4.6], [2.0, 1.9, 3.8], [0.3, 1.75, 0.6], 30)}
          label={on(f, w('minutes')) && !on(f, w('now')) ? '10 MIN' : on(f, w('now')) ? undefined : 'DAY 3'}
          labelPos="right"
          labelOpacity={on(f, w('minutes')) ? ramp(f, w('minutes'), 6) : ramp(f, 4, 10)}
        >
          <DayStreet heat zMin={-60} />
          <Vee3D {...Z(0.3, 1, 0.3)} position={[0.2, 0, 0.6]} scale={1.2} expr={on(f, w('hatching')) ? 'deadpan' : 'scared'} look={[Math.sin(f / 6), 0.4]} onHead={<Crow p={[0.02, 0.35, -0.04]} rotY={0.3} s={1.05} tilt={Math.sin(f / 10) * 0.5} turn={Math.sin(f / 13) * 0.6} />} />
          <Flies p={[0.2, 1.6, 0.6]} n={30} r={1.0} />
          {on(f, M) ? <Flies p={sw} n={60} r={1.6} seed={4} s={1.3} /> : null}
          {on(f, w('hatching')) ? <Flies p={[0.2, 1.2, 0.6]} n={30} r={0.7} seed={9} s={0.8} /> : null}
        </Shot>
      );
    },
  },
  {
    id: 'a8',
    section: 'Act 1',
    vo: "Your skin is turning green, starting on your belly. <short pause> That's the bacteria from your own gut, spreading out, now that nothing is fighting back. <short pause> So that's why zombies are green.",
    sfx: [{ at: 0, s: 'flies', v: 0.18 }, { at: 'green', s: 'fizz', v: 0.4 }, { at: 'bacteria', s: 'bubble', v: 0.45 }, { at: 'fighting', s: 'bubble', v: 0.35 }, { at: 'why', s: 'ding', v: 0.35 }],
    shot: (f, d, w) => {
      const rot = tw(f, w('green'), w('why'), 0.3, 0.65);
      const bact = ramp(f, w('bacteria'), 20);
      return (
        <Shot mood="warm" {...DAY_FOG} keyPos={[6, 14, 4]} tint="rgba(255,160,80,0.15)" cam={on(f, w('why')) ? dolly(f, d, [1.4, 1.9, 3.6], [1.0, 1.9, 3.0], [0.2, 1.7, 0.6], 30) : dolly(f, d, [0.9, 1.15, 2.4], [0.7, 1.05, 2.0], [0.2, 0.95, 0.6], 30)} label={on(f, w('why')) ? "SO THAT'S WHY." : undefined} labelPos="right" labelSize={96} labelOpacity={ramp(f, w('why'), 6)}>
          <DayStreet heat zMin={-40} smoke={false} />
          <Vee3D {...Z(rot, 1, 0.2)} position={[0.2, 0, 0.6]} scale={1.2} expr={on(f, w('why')) ? 'deadpan' : 'shocked'} look={[0, -0.9]} react={since(f, w('green'))} />
          <Glow p={[0.2, 0.75, 1.05]} s={1.4 * bact} c="#9DD47E" o={0.4} />
          {Array.from({ length: 7 }).map((_, i) => {
            const a = f * 0.03 + i * 0.9;
            return <Bacterium3D key={i} p={[0.2 + Math.cos(a) * 0.55, 0.75 + Math.sin(a * 1.3) * 0.25, 1.05 + Math.sin(a) * 0.2]} s={0.1 * bact} rot={a} c="#8CC56B" glow={0.5} />;
          })}
          <Flies p={[0.2, 1.6, 0.6]} n={24} r={1.0} />
        </Shot>
      );
    },
  },
  {
    id: 'a9',
    section: 'Act 1',
    vo: "Then you start to swell. <short pause> Gas, from all those bacteria. By the end of the week, you're rounder than you've ever been. <short pause> Kevin is very interested.",
    sfx: [{ at: 0, s: 'flies', v: 0.18 }, { at: 'swell', s: 'riser', v: 0.25 }, { at: 'gas', s: 'squelch', v: 0.35 }, { at: 'rounder', s: 'pop', v: 0.4 }, { at: 'kevin', s: 'crow', v: 0.4 }],
    shot: (f, d, w) => {
      const bl = tw(f, w('swell'), w('rounder', 10), 0, 1);
      const K_ = w('kevin');
      return (
        <Shot mood="warm" {...DAY_FOG} keyPos={[6, 14, 4]} tint="rgba(255,160,80,0.15)" cam={dolly(f, d, [2.6, 1.5, 4.6], [2.0, 1.4, 3.8], [0.2, 1.2, 0.6], 32)}>
          <DayStreet heat zMin={-40} smoke={false} />
          <Vee3D {...Z(0.65, 1, 0.2)} bloat={bl} position={[0.2, 0, 0.6]} scale={1.2} expr={on(f, w('rounder')) ? 'deadpan' : 'shocked'} look={[0.4, -0.8]} squash={1 + Math.sin(f * 0.3) * 0.015 * bl} />
          <Crow p={[1.6 - ramp(f, K_ - 10, 14) * 0.4, 0, 1.5]} rotY={-1.9} s={1.6} hop={on(f, K_ - 10) && f < K_ + 6 ? Math.abs(Math.sin((f - K_) * 0.4)) * 0.15 : 0} tilt={on(f, K_) ? 0.6 : Math.sin(f / 18) * 0.2} turn={on(f, K_) ? 0.4 : 0} caw={on(f, K_) && f < K_ + 8 ? 1 : 0} />
          <Flies p={[0.2, 1.6, 0.6]} n={24} r={1.0} />
        </Shot>
      );
    },
  },
  {
    id: 'a10',
    section: 'Act 1',
    trans: 'whip',
    vo: 'Day five. Mathematicians who model zombie outbreaks agree on one thing. <short pause> The living have to strike back fast and hard, or they lose. <short pause> <short pause> They didn\'t. They lost.',
    sfx: [{ at: 0, s: 'hum', v: 0.15 }, { at: 0, s: 'whoosh', v: 0.35 }, { at: 'model', s: 'paper', v: 0.4 }, { at: 'strike', s: 'tick', v: 0.4 }, { at: 'lose', s: 'tick', v: 0.4 }, { at: 'lost', s: 'sting', v: 0.45 }],
    shot: (f, d, w) => {
      const draw = tw(f, w('model'), w('lost'), 0.05, 1);
      return (
        <Shot mood="cool" sky={false} fogNear={8} fogFar={30} keyPos={[2, 7, 6]} cam={on(f, w('lost')) ? dolly(f, d, [1.6, 1.8, 4.0], [1.4, 1.8, 3.2], [1.2, 1.8, 0], 32) : dolly(f, d, [-1.2, 1.9, 6.6], [-0.4, 1.9, 5.6], [0.2, 1.8, 0], 34)} label={on(f, w('lost')) ? undefined : 'DAY 5'} labelOpacity={ramp(f, 4, 10)}>
          <B p={[0, -0.05, 0]} s={[30, 0.1, 30]} c="#4A4440" cast={false} />
          <B p={[0, 2.5, -0.4]} s={[14, 5, 0.1]} c="#8A8070" cast={false} />
          <OutbreakBoard p={[0.6, 2.0, -0.2]} draw={draw} />
          <Vee3D {...Z(0.6, 1, 0.2)} bloat={0.5} position={[-3.0, 0, 0.8]} rotY={0.5} scale={1.1} expr={on(f, w('lost')) ? 'deadpan' : 'thinking'} reachR={on(f, w('model')) ? 1.4 : 0.2} onHead={<Crow p={[0.02, 0.35, -0.04]} rotY={0.3} s={1.1} tilt={Math.sin(f / 16) * 0.4} />} />
        </Shot>
      );
    },
  },
  {
    id: 'a11',
    section: 'Act 1',
    vo: 'No more traffic. No more sirens. <short pause> Just the hum of flies, and every night at ten, the song from four B. <short pause> You never miss it.',
    sfx: [{ at: 0, s: 'wind', v: 0.2 }, { at: 'flies', s: 'flies', v: 0.25 }, { at: 'night', s: 'crickets', v: 0.2 }, { at: 'song', s: 'song', v: 0.35 }, { at: 'miss', s: 'moan', v: 0.25 }],
    shot: (f, d, w) => {
      const N = w('night');
      if (!on(f, N)) {
        return (
          <Shot mood="day" {...DAY_FOG} keyPos={[6, 12, 6]} cam={dolly(f, N, [0, 9, 16], [0, 7, 12], [0, 2, -20], 36)}>
            <DayStreet zMin={-80} />
            <Horde n={40} area={[-3.3, 3.3, -50, 6]} seed={27} arms={0.3} rot={0.3} face={false} down={0.1} />
            <Flies p={[0, 3, -6]} n={40} r={3} s={1.4} />
          </Shot>
        );
      }
      const P: V3 = [UNDER[0] + 0.6, 0, UNDER[2] + 1.6];
      return (
        <Shot mood="night" {...NIGHT_FOG} keyPos={[4, 10, 2]} cam={dolly(f - N, d - N, [3.4, 2.0, 6.4], [2.6, 3.2, 4.4], [-3, 4.6, -3.5], 38)}>
          <NightStreet />
          {on(f, w('song')) ? <Notes p={[WIN_T[0] + 0.5, WIN_T[1] + 0.3, WIN_T[2]]} n={7} o={ramp(f, w('song'), 12)} /> : null}
          <Vee3D {...Z(0.6, 1, 0.5)} bloat={0.6} position={P} rotY={-Math.PI / 2 - 0.2} scale={1.2} reachL={2.6} reachR={2.5} expr="happy" />
          <Horde n={90} area={[-3.3, 3.3, -14, 6]} seed={29} target={UNDER} face arms={1.7} rot={0.35} keepOut={[[P[0], P[2], 1.2]]} />
        </Shot>
      );
    },
  },

  /* ================= COMPLICATION ================= */

  {
    id: 'a12',
    section: 'Act 1',
    vo: 'Kevin goes everywhere you go now. <short pause> When you shuffle, he hops. When you stop, he waits. <short pause> And at ten every night, he sits on the lamp post above the crowd, and listens to the song with you.',
    sfx: [{ at: 0, s: 'crickets', v: 0.18 }, { at: 'shuffle', s: 'step', v: 0.35 }, { at: 'hops', s: 'flap', v: 0.3 }, { at: 'ten', s: 'song', v: 0.3 }, { at: 'listens', s: 'crow', v: 0.2 }],
    shot: (f, d, w) => {
      const T = w('ten');
      if (!on(f, T)) {
        const z = tw(f, 0, T, -4, 0);
        const hop = Math.abs(Math.sin(f * 0.2)) * 0.18;
        return (
          <Shot mood="day" {...DAY_FOG} keyPos={[6, 12, 6]} cam={{ pos: [2.6, 0.9, z + 4.4], target: [0.6, 0.7, z], fov: 32 }}>
            <DayStreet zMin={-40} smoke={false} />
            <Vee3D {...Z(0.62, 1, 0.6)} bloat={0.55} position={[0.2, 0, z]} scale={1.2} walk={on(f, w('stop')) ? 0 : 0.7} reachL={1.0} reachR={0.9} expr="deadpan" />
            <Crow p={[1.1, on(f, w('stop')) ? 0 : hop, z - 0.3]} rotY={0.1} s={1.6} flap={on(f, w('hops')) && !on(f, w('stop')) && hop > 0.12 ? 0.6 : 0} tilt={on(f, w('waits')) ? 0.5 : 0} />
          </Shot>
        );
      }
      const L: V3 = [-3.05 - 0.55, 5.36, -6];
      return (
        <Shot mood="night" {...NIGHT_FOG} keyPos={[4, 10, 2]} cam={dolly(f - T, d - T, [0.8, 6.6, -1.0], [-0.6, 6.2, -2.6], [L[0], L[1] + 0.2, L[2]], 34, [L[0] - 1, L[1] + 2, L[2] + 1])}>
          <NightStreet />
          <Notes p={[WIN_T[0] + 0.5, WIN_T[1] + 0.3, WIN_T[2]]} n={7} />
          <Crow p={L} rotY={-0.6} s={1.6} tilt={Math.sin(f / 18) * 0.4 + 0.2} turn={-0.4} />
          <Horde n={90} area={[-3.3, 3.3, -14, 6]} seed={29} target={UNDER} face arms={1.7} rot={0.35} />
        </Shot>
      );
    },
  },
  {
    id: 'c1',
    section: 'Complication',
    trans: 'fade',
    vo: "Week two. The heat wave won't break. The bank sign on the corner says one hundred and one degrees. It's been saying that for six days. <short pause> For the living, hiding indoors, it's miserable. <short pause> For you, it's a disaster.",
    sfx: [{ at: 0, s: 'drone', v: 0.22 }, { at: 0, s: 'flies', v: 0.2 }, { at: 'heat', s: 'fizz', v: 0.3 }, { at: 'indoors', s: 'creak', v: 0.3 }, { at: 'disaster', s: 'sting', v: 0.4 }],
    shot: (f, d, w) => (
      <Shot mood="warm" {...DAY_FOG} keyPos={[2, 16, 2]} tint="rgba(255,120,40,0.32)" cam={dolly(f, d, [3.6, 0.8, 8], [2.6, 1.1, 6.4], [0, 3.0, -6], 36)} label="WEEK 2" labelOpacity={ramp(f, 4, 10)}>
        <DayStreet heat zMin={-70} />
        <Glow p={[-6, 26, -60]} s={22} c="#FFE2A0" o={0.6} />
        <Sign p={[4.5, 4.6, -2.0]} w={2.2} h={1} text="101°F" bg="#141414" fg="#FF7A3A" rotY={-Math.PI / 2 + 0.4} glow={0.9} />
        <Cyl p={[4.6, 2.2, -1.6]} r={0.06} h={4.4} c="#2C2E33" />
        <Vee3D {...Z(0.7, 1, 0.7)} bloat={0.7} position={[0.4, 0, 1.8]} scale={1.2} walk={0.4} reachL={0.9} reachR={0.8} expr={on(f, w('disaster')) ? 'scared' : 'deadpan'} react={since(f, w('disaster'))} />
        <Horde n={40} area={[-3.3, 3.3, -40, -2]} seed={31} arms={0.6} rot={0.5} face={false} />
        <Flies p={[0.4, 1.8, 1.8]} n={30} r={1.1} />
      </Shot>
    ),
  },
  {
    id: 'c2',
    section: 'Complication',
    vo: "Heat speeds up everything that's eating you. The warmer it gets, the faster bacteria work, and the faster maggots grow. <short pause> You're rotting on fast forward.",
    sfx: [{ at: 0, s: 'flies', v: 0.25 }, { at: 'warmer', s: 'tick', v: 0.35 }, { at: 'bacteria', s: 'bubble', v: 0.35 }, { at: 'maggots', s: 'flies', v: 0.25 }, { at: 'forward', s: 'ff', v: 0.5 }],
    shot: (f, d, w) => {
      const F = w('forward');
      const ff = on(f, F) ? 1 : 0;
      const t = (f + (on(f, F) ? (f - F) * 6 : 0)) / 90;
      const rot = tw(f, 0, d, 0.7, 0.85);
      return (
        <Shot mood="warm" {...DAY_FOG} keyPos={[Math.cos(t) * 10, 12 + Math.sin(t) * 4, Math.sin(t) * 10]} tint="rgba(255,130,50,0.28)" cam={dolly(f, d, [2.2, 1.5, 4.2], [1.6, 1.5, 3.4], [0.3, 1.3, 0.6], 30)} label={ff ? 'FAST FORWARD' : undefined} labelPos="right" labelSize={90} labelOpacity={ramp(f, F, 6)}>
          <DayStreet heat zMin={-40} smoke={false} />
          <Vee3D {...Z(rot, 1, 0.3)} bloat={tw(f, 0, d, 0.7, 0.3)} position={[0.2, 0, 0.6]} scale={1.2} expr={ff ? 'shocked' : 'deadpan'} react={since(f, F)} look={[Math.sin(f / 5) * ff, 0]} />
          <Flies p={[0.2, 1.4, 0.6]} n={50} r={1.0} s={1 + ff * 0.2} />
          <Thermometer p={[-1.4, 0.0, -0.2]} level={0.95} s={0.7} />
        </Shot>
      );
    },
  },

  {
    id: 'c2b',
    section: 'Complication',
    vo: 'By the end of week two, the flies are a cloud that follows the horde down the street. <short pause> You can hear it coming from a block away. <short pause> So can the living. They stay very quiet.',
    sfx: [{ at: 0, s: 'flies', v: 0.35 }, { at: 'cloud', s: 'flies', v: 0.3 }, { at: 'hear', s: 'moan', v: 0.25 }, { at: 'quiet', s: 'creak', v: 0.3 }],
    shot: (f, d, w) => {
      const z = tw(f, 0, d, -14, -4);
      const Q = w('living');
      return (
        <Shot mood="warm" {...DAY_FOG} keyPos={[2, 16, 2]} tint="rgba(255,130,50,0.25)" cam={on(f, Q) ? dolly(f, d, [3.4, 9.5, 2], [3.2, 9.8, 0.8], [6, 9.5, -14], 34) : dolly(f, d, [3.0, 1.0, 6], [2.4, 1.3, 4], [0, 3.2, -10], 40)}>
          <DayStreet heat zMin={-60} />
          <Horde n={70} area={[-3.3, 3.3, -30, -8]} seed={55} target={[0, 0, 20]} speed={0.4} arms={0.8} rot={0.6} down={0.1} />
          <Flies p={[0, 3.2, z - 6]} n={160} r={5} s={1.8} seed={3} />
          <Flies p={[0, 2.2, z - 10]} n={100} r={4} s={1.6} seed={8} />
          {/* a survivor at a window across the street, behind the curtain */}
          {on(f, Q) ? (
            <group position={[FACADE_X - 0.6, 3 * FH, -15]} rotation={[0, -Math.PI / 2, 0]}>
              <Person3D p={[0, 0, 0]} c="#6E7A8A" mood="flat" />
            </group>
          ) : null}
        </Shot>
      );
    },
  },
  {
    id: 'c3',
    section: 'Complication',
    vo: 'Your grip goes first. <short pause> You reach for a door handle, and your hand just, <short pause> doesn\'t.',
    sfx: [{ at: 0, s: 'flies', v: 0.15 }, { at: 'reach', s: 'swish', v: 0.35 }, { at: 'handle', s: 'clink', v: 0.45 }, { at: 'doesn\'t', s: 'slide', v: 0.45 }],
    shot: (f, d, w) => {
      const reach = tw(f, w('reach'), w('handle'), 0.2, 1.45);
      const slip = on(f, w("doesn't")) ? ramp(f, w("doesn't"), 10) : 0;
      return (
        <Shot mood="warm" {...DAY_FOG} keyPos={[6, 14, 4]} tint="rgba(255,150,60,0.2)" cam={dolly(f, d, [-3.4, 1.7, 2.6], [-3.4, 1.6, 1.8], [-5.5, 1.4, -0.2], 32)}>
          <DayStreet zMin={-30} smoke={false} />
          {/* a shop door with a brass handle, on the left facade */}
          <B p={[-FACADE_X + 0.12, 1.25, -0.4]} s={[0.1, 2.5, 1.2]} c="#2E3A44" />
          <Cyl p={[-FACADE_X + 0.24, 1.2, -0.1]} r={0.03} h={0.36} c="#C9A04A" m={0.8} rough={0.25} />
          <Vee3D {...Z(0.8, 1, 0.2)} bloat={0.3} position={[-5.15, 0.18, -0.15]} rotY={-Math.PI / 2 + 0.1} scale={1.2} reachR={reach - slip * 0.35} armR={0.1} expr={on(f, w("doesn't")) ? 'deadpan' : 'thinking'} look={[0.6, -0.2]} />
        </Shot>
      );
    },
  },
  {
    id: 'c4',
    section: 'Complication',
    trans: 'whip',
    vo: 'Week three. The horde is thinning out. <short pause> Nobody is fighting it. Zombies are just lying down in the street, and not getting back up.',
    sfx: [{ at: 0, s: 'wind', v: 0.22 }, { at: 0, s: 'whoosh', v: 0.35 }, { at: 'thinning', s: 'flies', v: 0.2 }, { at: 'lying', s: 'thud', v: 0.45 }, { at: 'getting', s: 'thud', v: 0.35 }],
    shot: (f, d, w) => {
      const dn = tw(f, w('lying') - 10, w('back'), 0.35, 0.6);
      return (
        <Shot mood="day" {...DAY_FOG} keyPos={[6, 12, 6]} tint="rgba(200,180,140,0.15)" cam={dolly(f, d, [3.0, 9, 10], [1.6, 12, 4], [0, 0.5, -10], 40)} label="WEEK 3" labelOpacity={ramp(f, 4, 10)}>
          <DayStreet zMin={-70} />
          <Horde n={70} area={[-3.3, 3.3, -40, 4]} seed={33} down={dn} arms={0.5} rot={0.7} face={false} keepOut={[[0.6, 2.4, 1.2]]} />
          <Vee3D {...Z(0.85, 1, 0.8)} bloat={0.2} position={[0.6, 0, 2.4]} scale={1.2} walk={0.5} reachL={0.8} reachR={0.6} expr="scared" onHead={<Crow p={[0.02, 0.35, -0.04]} rotY={0.3} s={1.05} />} />
        </Shot>
      );
    },
  },
  {
    id: 'c5',
    section: 'Complication',
    vo: "There's nothing left for the strings to pull. <short pause> The fungus can steer a muscle. It can't steer a muscle the maggots already ate.",
    sfx: [{ at: 0, s: 'wind', v: 0.18 }, { at: 'strings', s: 'shimmer', v: 0.35 }, { at: 'pull', s: 'creak', v: 0.3 }, { at: 'ate', s: 'thud', v: 0.35 }],
    shot: (f, d, w) => {
      const tug = Math.max(0, Math.sin(f * 0.14));
      const pts: V3[] = [[-1.0, 0.32, -0.2], [-0.2, 0.34, 0.1], [-0.6, 0.38, -0.6]];
      return (
        <Shot mood="day" {...DAY_FOG} keyPos={[6, 12, 6]} tint="rgba(200,180,140,0.15)" cam={dolly(f, d, [1.6, 2.6, 3.6], [1.2, 2.3, 2.8], [-0.4, 0.6, -0.2], 32)}>
          <DayStreet zMin={-40} smoke={false} />
          <Horde n={1} area={[-0.7, -0.6, -0.3, -0.2]} seed={41} down={1} rot={0.9} />
          <Strings pts={pts.map((p) => [p[0], p[1] + tug * 0.05, p[2]] as V3)} top={12} o={0.6} sway={2} />
          <Vee3D {...Z(0.88, 1, 0.3)} position={[1.0, 0, 0.7]} rotY={-0.9} scale={1.2} expr="deadpan" look={[-0.6, -0.9]} />
          <Strings pts={veeStrings([1.0, 0, 0.7], 1.2)} top={12} o={0.35} />
          <Flies p={[-0.6, 0.6, -0.2]} n={26} r={0.8} />
        </Shot>
      );
    },
  },
  {
    id: 'c6',
    section: 'Complication',
    vo: 'Kevin has brought friends. <short pause> They follow the horde from roof to roof, like a buffet that walks.',
    sfx: [{ at: 0, s: 'wind', v: 0.18 }, { at: 'friends', s: 'crow', v: 0.45 }, { at: 'roof', s: 'flap', v: 0.45 }, { at: 'buffet', s: 'crow', v: 0.35 }],
    shot: (f, d, w) => {
      const H = 4 * FH + 0.3;
      return (
        <Shot mood="day" {...DAY_FOG} keyPos={[6, 14, 6]} cam={dolly(f, d, [-3.0, H + 2.4, 11.5], [-3.4, H + 1.6, 9.0], [-6.2, H - 0.2, 5], 34, [-6.2, H + 1.0, -4])}>
          <DayStreet zMin={-60} />
          {/* a row of crows on the cornice of the left buildings, looking down */}
          {([[8.5, 4], [6.6, 4], [4.4, 4], [-1.5, 6], [-3.2, 6], [-5.0, 6], [-6.8, 6], [-8.6, 6]] as [number, number][]).map(([z, fl], i) => (
            <Crow key={i} p={[-FACADE_X - 0.25, fl * FH + 0.6, z]} rotY={Math.PI / 2 + Math.sin(i) * 0.4} s={1.6} tilt={Math.sin(f / 15 + i) * 0.4} peck={Math.max(0, Math.sin(f / 9 + i * 2)) * 0.3} />
          ))}
          {/* the flock moving to the next roof */}
          {on(f, w('roof'))
            ? [0, 1, 2, 3].map((i) => <Crow key={`fl${i}`} p={[-4 + (f - w('roof')) * 0.12 + i * 0.6, H + 2 + i * 0.4, -6 - (f - w('roof')) * 0.1 - i]} rotY={2.4} s={1.6} flap={1} />)
            : null}
          <Horde n={60} area={[-3.3, 3.3, -40, -4]} seed={35} target={[0, 0, -60]} speed={0.4} arms={0.7} rot={0.75} down={0.3} />
        </Shot>
      );
    },
  },
  {
    id: 'c7',
    section: 'Complication',
    trans: 'dip',
    vo: "And one night, at ten o'clock, there's no song. <short pause> <short pause> The window in four B is dark.",
    sfx: [{ at: 0, s: 'crickets', v: 0.22 }, { at: 'ten', s: 'tick', v: 0.35 }, { at: 'song', s: 'click', v: 0.4 }, { at: 'dark', s: 'sting', v: 0.4 }],
    shot: (f, d, w) => {
      const P: V3 = [UNDER[0] + 0.6, 0, UNDER[2] + 1.6];
      return (
        <Shot mood="night" {...NIGHT_FOG} keyPos={[4, 10, 2]} drift={0.6} cam={dolly(f, d, [2.6, 1.0, 1.4], [1.8, 1.4, 0.2], [WIN_T[0], WIN_T[1] - 1, WIN_T[2]], 38)} label={on(f, w('dark')) ? undefined : '10:00 PM'} labelPos="right" labelOpacity={ramp(f, w('ten'), 8)}>
          <NightStreet lit={false} />
          <Vee3D {...Z(0.88, 1, 0.3)} position={P} rotY={-Math.PI / 2 - 0.2} scale={1.2} reachL={2.5} reachR={2.4} expr={on(f, w('dark')) ? 'scared' : 'neutral'} turn={0.2} react={since(f, w('dark'))} />
          <Horde n={40} area={[-3.3, 3.3, -14, 6]} seed={37} target={UNDER} face arms={1.4} rot={0.8} down={0.3} keepOut={[[P[0], P[2], 1.2]]} />
        </Shot>
      );
    },
  },
  {
    id: 'c8',
    section: 'Complication',
    vo: "The next night, too. <short pause> And the next. <short pause> You stand under it anyway, arms up, because that's where the strings take you.",
    sfx: [{ at: 0, s: 'crickets', v: 0.2 }, { at: 'next', s: 'whoosh', v: 0.35 }, { at: 'next@2', s: 'whoosh', v: 0.35 }, { at: 'strings', s: 'shimmer', v: 0.4 }],
    shot: (f, d, w) => {
      const P: V3 = [UNDER[0] + 0.6, 0, UNDER[2] + 1.6];
      const n = on(f, w('next@2')) ? 3 : 2;
      return (
        <Shot mood="night" {...NIGHT_FOG} keyPos={[4, 10, 2]} cam={on(f, w('strings')) ? dolly(f, d, [P[0] + 3.4, 1.6, P[2] + 3.6], [P[0] + 2.6, 1.9, P[2] + 2.6], [P[0], 2.0, P[2]], 34) : dolly(f, d, [3.6, 1.2, 5.8], [3.2, 1.4, 5.0], [P[0], 2.4, P[2] - 1], 36)} label={on(f, w('strings')) ? undefined : `NIGHT ${n}`} labelPos="right" labelOpacity={ramp(f, w('next'), 6)}>
          <NightStreet lit={false} />
          <Vee3D {...Z(0.9, 1, 0.3)} position={P} rotY={-Math.PI / 2 - 0.2} scale={1.2} reachL={2.6} reachR={2.5} expr="deadpan" turn={0.2} />
          {on(f, w('strings')) ? <Strings pts={veeStrings(P, 1.2, true)} top={14} o={0.8 * ramp(f, w('strings'), 14)} /> : null}
          <Horde n={30} area={[-3.3, 3.3, -14, 6]} seed={39} target={UNDER} face arms={1.3} rot={0.85} down={0.45} keepOut={[[P[0], P[2], 1.2]]} />
        </Shot>
      );
    },
  },
  {
    id: 'c9',
    section: 'Complication',
    vo: "You can't see. You can't feel. You're lighter every day. <short pause> And the only one who visits is a crow, waiting for you to finish. <heavy sigh>",
    sfx: [{ at: 0, s: 'rain', v: 0.16 }, { at: 'see', s: 'drip', v: 0.3 }, { at: 'feel', s: 'drip', v: 0.25 }, { at: 'lighter', s: 'wind', v: 0.18 }, { at: 'crow', s: 'flap', v: 0.3 }],
    shot: (f, d, w) => {
      const P: V3 = [2.7, 0.18, -1.2];
      return (
        <Shot mood="night" {...NIGHT_FOG} keyPos={[-3, 7, 4]} drift={0.5} cam={dolly(f, d, [1.0, 1.4, 3.4], [1.5, 1.35, 2.2], [2.9, 1.3, -0.8], 32)}>
          <NightStreet lit={false} zMin={-40} />
          <Particles kind="rain" n={500} p={[2, 5, -2]} box={[14, 10, 14]} o={0.3} />
          {/* you, slumped by the curb */}
          <Vee3D {...Z(0.95, 1, 0.1)} position={[P[0], 0, P[2]]} rotY={-Math.PI / 2 + 0.3} scale={1.2} expr="deadpan" armL={0.08} armR={0.08} look={[0, -0.8]} tilt={0.22} />
          <B p={[3.25, 0.63, -0.1]} s={[0.25, 0.9, 0.25]} c="#3A3C40" />
          <Crow p={[3.25, 1.09, -0.1]} rotY={-2.2} s={1.6} tilt={Math.sin(f / 22) * 0.3} />
        </Shot>
      );
    },
  },
  {
    id: 'c10',
    section: 'Complication',
    vo: "On the fourth night, the song comes back. <short pause> Quieter. Saving batteries, probably. <short pause> <short pause> You'd cry, if you still could.",
    sfx: [{ at: 0, s: 'crickets', v: 0.18 }, { at: 'song', s: 'click', v: 0.35 }, { at: 'back', s: 'song', v: 0.18 }, { at: 'cry', s: 'shimmer', v: 0.25 }],
    shot: (f, d, w) => {
      const lit = on(f, w('song'));
      const P: V3 = [UNDER[0] + 0.6, 0, UNDER[2] + 1.6];
      return (
        <Shot mood="night" {...NIGHT_FOG} keyPos={[4, 10, 2]} cam={on(f, w('cry')) ? dolly(f, d, [P[0] + 1.6, 2.4, P[2] + 1.8], [P[0] + 1.2, 2.3, P[2] + 1.3], [P[0], 2.1, P[2]], 28) : dolly(f, d, [3, 1.3, 2.6], [2.4, 1.8, 1.4], [WIN_T[0], WIN_T[1] - 0.6, WIN_T[2]], 36)} label={on(f, w('fourth')) && !on(f, w('quieter')) ? 'NIGHT 4' : undefined} labelPos="right" labelOpacity={ramp(f, w('fourth'), 6)}>
          <NightStreet lit={lit} />
          {lit ? <Notes p={[WIN_T[0] + 0.5, WIN_T[1] + 0.3, WIN_T[2]]} n={3} o={0.6} /> : null}
          <Vee3D {...Z(0.92, 1, 0.3)} position={P} rotY={-Math.PI / 2 - 0.2} scale={1.2} reachL={2.6} reachR={2.5} expr={lit ? 'happy' : 'deadpan'} turn={0.2} react={since(f, w('song'))} />
          <Horde n={20} area={[-3.3, 3.3, -14, 6]} seed={43} target={UNDER} face arms={1.2} rot={0.9} down={0.6} keepOut={[[P[0], P[2], 1.2]]} />
        </Shot>
      );
    },
  },

  /* ================= ACT 2 ================= */
  {
    id: 'r1',
    section: 'Act 2',
    trans: 'fade',
    vo: 'Week four. Something changes. <short pause> You stop following the music. <short pause> The fungus has a new plan.',
    sfx: [{ at: 0, s: 'crickets', v: 0.18 }, { at: 'changes', s: 'riser', v: 0.3 }, { at: 'stop', s: 'swish', v: 0.4 }, { at: 'plan', s: 'sting', v: 0.45 }],
    shot: (f, d, w) => {
      const P: V3 = [UNDER[0] + 0.6, 0, UNDER[2] + 1.6];
      const turn = tw(f, w('stop'), w('stop', 24), 0, 1);
      const glow = ramp(f, w('plan'), 14);
      return (
        <Shot mood="night" {...NIGHT_FOG} keyPos={[4, 10, 2]} cam={dolly(f, d, [P[0] + 3.4, 1.7, P[2] + 3.4], [P[0] + 2.4, 1.9, P[2] + 2.4], [P[0], 1.8, P[2]], 32)} label="WEEK 4" labelOpacity={ramp(f, 4, 10)}>
          <NightStreet lit />
          <Notes p={[WIN_T[0] + 0.5, WIN_T[1] + 0.3, WIN_T[2]]} n={3} o={0.5} />
          <Vee3D {...Z(0.93, 1, 0.3)} position={P} rotY={lerp(-Math.PI / 2 - 0.2, -Math.PI + 0.1, turn)} scale={1.2} reachL={lerp(2.6, 0.8, turn)} reachR={lerp(2.5, 0.7, turn)} expr={on(f, w('plan')) ? 'scared' : on(f, w('stop')) ? 'shocked' : 'happy'} react={since(f, w('stop'))} />
          <Strings pts={veeStrings(P, 1.2)} top={14} o={0.3 + glow * 0.6} c={glow > 0.5 ? '#F2C86A' : '#E8E2A0'} />
          <Horde n={16} area={[-3.3, 3.3, -14, 6]} seed={45} target={UNDER} face arms={1.0} rot={0.9} down={0.7} keepOut={[[P[0], P[2], 1.2]]} />
        </Shot>
      );
    },
  },
  {
    id: 'r2',
    section: 'Act 2',
    vo: "Back in the rainforest, when the ant fungus is ready, it makes the ant climb. <short pause> Up a plant, about a ruler's length off the ground. Right around noon.",
    sfx: [{ at: 0, s: 'birds', v: 0.22 }, { at: 0, s: 'whoosh', v: 0.35 }, { at: 'climb', s: 'shimmer', v: 0.3 }, { at: 'ruler\'s', s: 'tick', v: 0.4 }, { at: 'noon', s: 'ding', v: 0.35 }],
    shot: (f, d, w) => {
      const c = tw(f, w('climb'), w('noon'), 0, 1);
      const stemX = 0.2;
      return (
        <Shot mood="day" fogNear={8} fogFar={46} keyPos={[0, 20, 2]} cam={dolly(f, d, [3.0, 1.6, -4.6], [2.2, 2.4, -3.6], [stemX, 1.4 + c * 0.8, 0], 32)} label={on(f, w('noon')) ? 'NOON' : on(f, w("ruler's")) ? '25 CM' : undefined} labelPos="right" labelOpacity={on(f, w('noon')) ? ramp(f, w('noon'), 6) : ramp(f, w("ruler's"), 6)}>
          <Rainforest f={f}>
            {/* the plant stem */}
            <Cyl p={[stemX, 1.6, 0]} r={0.06} r2={0.04} h={3.2} c="#4E8A3A" />
            <Leaf p={[stemX, 2.9, 0]} rot={[-0.4, 0.2, 0]} s={2.6} c="#4A8A42" />
            {/* a ruler (25 cm at ant scale) */}
            <group position={[stemX + 0.6, 0, -0.45]} rotation={[0, Math.PI, 0]}>
              <B p={[0, 1.0, 0]} s={[0.25, 2.0, 0.04]} c="#E8D8A0" />
              {Array.from({ length: 11 }).map((_, i) => (
                <B key={i} p={[0.06, 0.05 + i * 0.19, 0.03]} s={[i % 5 === 0 ? 0.14 : 0.08, 0.02, 0.01]} c="#2A2A2A" cast={false} />
              ))}
            </group>
            <group position={[stemX, 0.2 + c * 1.9, -0.11]}>
              <Ant p={[0, 0, 0]} rotY={0} s={4} walk={c < 1 ? 1 : 0} climb={Math.PI / 2} xray={0.3} />
            </group>
            <Glow p={[0, 16, -6]} s={on(f, w('noon')) ? 10 : 6} c="#FFF2C8" o={0.5} />
            <Ant p={[-1.4, 0.05, 1.6]} rotY={1.2} s={4} walk={1} />
          </Rainforest>
        </Shot>
      );
    },
  },
  {
    id: 'r3',
    section: 'Act 2',
    vo: 'The ant bites down on a leaf, and its jaws lock. <short pause> It dies there. And out of its head grows a stalk, to drop spores on the ants below.',
    sfx: [{ at: 0, s: 'birds', v: 0.2 }, { at: 'bites', s: 'clack', v: 0.55 }, { at: 'lock', s: 'click', v: 0.45 }, { at: 'stalk', s: 'crack', v: 0.25 }, { at: 'spores', s: 'shimmer', v: 0.4 }],
    shot: (f, d, w) => {
      const bite = ramp(f, w('bites'), 6);
      const stalk = tw(f, w('grows'), w('spores', 10), 0, 1);
      const sp = on(f, w('spores'));
      return (
        <Shot mood="day" fogNear={6} fogFar={40} keyPos={[0, 20, 2]} cam={on(f, w('grows')) ? dolly(f, d, [3.2, 1.3, 4.4], [2.6, 1.2, 3.8], [0.2, 1.9, 0.7], 34, [0.2, 1.4, 0.7]) : dolly(f, d, [3.0, 1.6, 4.2], [2.4, 1.5, 3.6], [0.3, 2.2, 0.7], 32)} shake={on(f, w('lock')) && f < w('lock') + 6 ? 0.3 : 0}>
          <Rainforest f={f}>
            <Cyl p={[0.2, 1.3, 0]} r={0.06} r2={0.04} h={2.6} c="#4E8A3A" />
            <Leaf p={[0.2, 2.5, 0]} rot={[0.15, 0, 0]} s={2.6} c="#4A8A42" />
            <group position={[0.24, 2.52 - 0.12, 0.85]} rotation={[Math.PI, 0, 0]}>
              <Ant p={[0, 0, 0]} rotY={0} s={4} bite={bite} stalk={stalk} />
            </group>
            {sp ? <Particles kind="spores" n={80} p={[0.3, 1.4, 0.9]} box={[1.6, 2.4, 1.6]} speed={1.2} c="#F2E6A8" o={0.9} /> : null}
            <Ant p={[tw(f, 0, d, -1.6, 1.2), 0.05, 1.1]} rotY={Math.PI / 2} s={4} walk={1} />
            <Ant p={[tw(f, 0, d, 1.8, -0.6), 0.05, 0.3]} rotY={-Math.PI / 2} s={4} walk={1} />
          </Rainforest>
        </Shot>
      );
    },
  },
  {
    id: 'r4',
    section: 'Act 2',
    vo: 'Your body turns around. <short pause> <short pause> And starts to climb.',
    sfx: [{ at: 0, s: 'crickets', v: 0.2 }, { at: 'turns', s: 'swish', v: 0.4 }, { at: 'climb', s: 'door', v: 0.45 }, { at: 'climb', s: 'sting', v: 0.4, shift: 8 }],
    shot: (f, d, w) => {
      const P0: V3 = [UNDER[0] + 0.6, 0, UNDER[2] + 1.6];
      const turn = ramp(f, w('turns'), 14);
      const go = tw(f, w('climb'), d, 0, 1);
      const P: V3 = [lerp(P0[0], -3.6, go), 0, lerp(P0[2], -5.2, go)];
      return (
        <Shot mood="night" {...NIGHT_FOG} keyPos={[4, 10, 2]} drift={1.2} cam={dolly(f, d, [2.6, 0.6, 3.2], [1.6, 0.5, 1.8], [-5, 6, -5], 44)}>
          <NightStreet lit />
          <Vee3D {...Z(0.94, 1, 0.6)} position={P} rotY={lerp(-Math.PI / 2 - 0.2, -Math.PI / 2 - 0.9, turn)} scale={1.2} walk={on(f, w('climb')) ? 0.8 : 0} reachL={0.9} reachR={0.8} expr={on(f, w('climb')) ? 'scared' : 'shocked'} react={since(f, w('turns'))} />
          <Strings pts={veeStrings(P, 1.2)} top={16} o={0.6} c="#F2C86A" />
          <Horde n={14} area={[-3.3, 3.3, -14, 6]} seed={47} down={0.8} rot={0.95} keepOut={[[P0[0], P0[2], 1.6]]} />
        </Shot>
      );
    },
  },
  {
    id: 'r5',
    section: 'Act 2',
    vo: "Not a plant. A building. <short pause> The tallest one on the block. <short pause> Four B's building. <gasp>",
    sfx: [{ at: 0, s: 'wind', v: 0.2 }, { at: 'building', s: 'riser', v: 0.35 }, { at: 'tallest', s: 'boom', v: 0.35 }, { at: 'four', s: 'sting', v: 0.45 }],
    shot: (f, d, w) => {
      const c = tw(f, 0, d, 0, 1);
      return (
        <Shot
          mood="night"
          {...NIGHT_FOG}
          fogFar={90}
          keyPos={[6, 14, 4]}
          cam={{ pos: [lerp(4.2, 9, c), lerp(1.0, 24, c), lerp(2, 12, c)], target: [-6, lerp(8, 14, c), -5], fov: lerp(52, 44, c) }}
          label={on(f, w('four')) ? '4B' : undefined}
          labelPos="right"
          labelOpacity={ramp(f, w('four'), 6)}
        >
          <NightStreet lit />
          <Notes p={[WIN_T[0] + 0.5, WIN_T[1] + 0.3, WIN_T[2]]} n={3} o={0.5} />
          {on(f, w('four')) ? <Glow p={[-6, 6 * FH + 1, -5]} s={14} c="#F2C86A" o={0.25 * ramp(f, w('four'), 10)} /> : null}
        </Shot>
      );
    },
  },
  {
    id: 'r6',
    section: 'Act 2',
    trans: 'dip',
    vo: 'Six flights of stairs take you two days. <short pause> You lose a shoe on the second floor. <short pause> Kevin rides on your head the whole way.',
    sfx: [{ at: 0, s: 'hum', v: 0.18 }, { at: 'stairs', s: 'step', v: 0.45 }, { at: 'days', s: 'step', v: 0.45 }, { at: 'shoe', s: 'thud', v: 0.4 }, { at: 'kevin', s: 'crow', v: 0.3 }, { at: 'way', s: 'step', v: 0.4 }],
    shot: (f, d, w) => {
      // climb from the second-floor landing upward along the first flight geometry (z goes back as y rises)
      const t = tw(f, 0, d, 0, 1);
      const steps = 10;
      const run = 0.32;
      const k = t * steps;
      const y = FH + (k / steps) * (FH / 2);
      const z = -0.6 - k * run;
      const lost = on(f, w('shoe'));
      return (
        <Shot mood="cool" sky={false} fogNear={8} fogFar={30} keyPos={[4, 14, 3]} cam={{ pos: [5.2, y + 1.1, z + 1.2], target: [-0.6, y + 1.3, z - 0.4], fov: 40 }} label={on(f, w('days')) && !on(f, w('shoe')) ? '2 DAYS' : undefined} labelPos="right" labelOpacity={ramp(f, w('days'), 6)}>
          <Stairwell floors={4} cut flights={3} doorLabel={(fl) => (fl === 3 ? '4B' : fl === 1 ? '2A' : null)} />
          <Particles kind="dust" n={120} p={[0, FH * 1.5, -2]} box={[3.4, 6, 5]} speed={0.4} />
          <Vee3D {...Z(0.95, 1, 0.7)} position={[-0.85, y, z]} rotY={Math.PI} scale={1.05} walk={0.9} shoes={lost ? 1 : 2} reachL={0.6} reachR={0.5} expr="deadpan" onHead={<Crow p={[0.02, 0.35, -0.04]} rotY={0.3} s={1.25} tilt={Math.sin(f / 12) * 0.4} />} />
          {lost ? <Sneaker p={[-0.5, FH + 0.005, 0.25]} rotY={0.6} tip={0.15} s={1.2} /> : null}
        </Shot>
      );
    },
  },

  {
    id: 'r6b',
    section: 'Act 2',
    vo: "Halfway up, the fungus stops you on a landing, and just stands you there for an hour. <short pause> You don't get tired anymore. Neither does it. <short pause> Kevin uses the break to clean his feathers.",
    sfx: [{ at: 0, s: 'hum', v: 0.18 }, { at: 'stops', s: 'step', v: 0.4 }, { at: 'hour', s: 'tick', v: 0.35 }, { at: 'kevin', s: 'swish', v: 0.3 }, { at: 'feathers', s: 'flap', v: 0.25 }],
    shot: (f, d, w) => {
      const y = 2 * FH;
      const preen = on(f, w('kevin')) ? Math.max(0, Math.sin(f * 0.25)) : 0;
      return (
        <Shot mood="cool" sky={false} fogNear={5} fogFar={20} keyPos={[1, 20, 3]} cam={dolly(f, d, [1.4, y + 1.8, 3.0], [1.0, y + 1.9, 2.3], [-0.6, y + 1.6, 0.3], 32)} label={on(f, w('hour')) && !on(f, w('kevin')) ? '1 HOUR' : undefined} labelPos="right" labelOpacity={ramp(f, w('hour'), 6)}>
          <Stairwell floors={4} doorLabel={(fl) => (fl === 2 ? '3A' : fl === 3 ? '4B' : null)} />
          <Particles kind="dust" n={120} p={[0, y + 1.5, -1]} box={[3.4, 4, 4]} speed={0.25} />
          <GodRays from={[1.6, y + 3, 0.4]} n={3} len={4} spread={1} c="#E8F0FF" o={0.12} tilt={0.6} />
          <Vee3D {...Z(0.95, 1, 0.1)} position={[-0.6, y, 0.3]} rotY={0.5} scale={1.05} shoes={1} reachL={0.4} reachR={0.3} expr="deadpan" look={[0.8, 0.8]} onHead={<Crow p={[0.02, 0.35, -0.04]} rotY={0.3} s={1.25} peck={preen * 0.6} turn={preen * 1.6} tilt={preen * 0.4} />} />
        </Shot>
      );
    },
  },
  {
    id: 'r7',
    section: 'Act 2',
    vo: 'You pass the fourth floor. <short pause> Behind the door of four B, someone is holding their breath. <short pause> You keep climbing.',
    sfx: [{ at: 0, s: 'hum', v: 0.15 }, { at: 'pass', s: 'step', v: 0.45 }, { at: 'breath', s: 'heartbeat', v: 0.45 }, { at: 'breath', s: 'heartbeat', v: 0.4, shift: 26 }, { at: 'climbing', s: 'creak', v: 0.35 }],
    shot: (f, d, w) => {
      const y0 = 3 * FH;
      const t = tw(f, 0, d, 0, 1);
      const pz = lerp(0.5, -1.9, t);
      const P: V3 = [lerp(-0.4, -0.85, Math.min(1, t * 3)), y0 + Math.max(0, (-pz - 0.6) / 0.32) * (FH / 20), pz];
      return (
        <Shot mood="cool" sky={false} fogNear={5} fogFar={20} keyPos={[1, 20, 3]} drift={0.8} cam={on(f, w('behind')) && !on(f, w('keep')) ? dolly(f, d, [0.4, y0 + 1.6, 2.4], [-0.4, y0 + 1.5, 1.8], [-1.75, y0 + 1.5, 0.35], 32) : dolly(f, d, [1.2, y0 + 2.2, 3.2], [1.0, y0 + 2.6, 2.4], [0.2, y0 + 1.6, -0.5], 40)} label={on(f, w('behind')) && !on(f, w('keep')) ? '4B' : undefined} labelPos="right" labelOpacity={ramp(f, w('behind'), 6)}>
          <Stairwell floors={6} doorLabel={(fl) => (fl === 3 ? '4B' : null)} />
          <Particles kind="dust" n={100} p={[0, y0 + 1.5, -1]} box={[3.4, 4, 4]} speed={0.3} />
          {on(f, w('breath')) ? <Glow p={[-1.6, y0 + 0.05, 0.35]} s={1.2} c="#FFC46E" o={0.35} /> : null}
          <Vee3D {...Z(0.95, 1, 0.7)} position={P} rotY={Math.PI} scale={1.05} walk={0.9} shoes={1} reachL={0.6} reachR={0.5} expr={on(f, w('breath')) ? 'thinking' : 'deadpan'} turn={on(f, w('breath')) && !on(f, w('keep')) ? 0.8 : 0} onHead={<Crow p={[0.02, 0.35, -0.04]} rotY={0.3} s={1.25} turn={on(f, w('breath')) ? 0.9 : 0} tilt={0.3} />} />
        </Shot>
      );
    },
  },
  {
    id: 'r8',
    section: 'Act 2',
    trans: 'flash',
    vo: 'The roof. It\'s noon. <short pause> You shuffle to the edge, bite down on the railing, <short pause> and your jaw locks. <short pause> <short pause> Just like the ant.',
    sfx: [{ at: 0, s: 'wind', v: 0.25 }, { at: 'roof', s: 'door', v: 0.45 }, { at: 'shuffle', s: 'step', v: 0.4 }, { at: 'bite', s: 'clack', v: 0.6 }, { at: 'locks', s: 'clunk', v: 0.5 }, { at: 'ant', s: 'sting', v: 0.45 }],
    shot: (f, d, w) => {
      const go = tw(f, w('shuffle'), w('bite'), 0, 1);
      const bite = ramp(f, w('bite'), 8);
      const P: V3 = [lerp(-4.5, 0.4, go), 0, lerp(-1.8, 6.2, go)];
      const ant = on(f, w('just'));
      return (
        <Shot
          mood="day"
          fogNear={20}
          fogFar={110}
          keyPos={[0, 20, 3]}
          cam={ant ? dolly(f - w('just'), d - w('just'), [3.2, 2.6, 10.4], [7, 6, 16], [0.4, 1.4, 6.6], 34) : on(f, w('bite')) ? { pos: [1.9, 1.7, 9.0], target: [0.4, 1.3, 6.8], fov: 28 } : dolly(f, d, [3.6, 3.2, 10], [3.0, 2.6, 9.4], [-1, 1.2, 2], 38)}
          label={on(f, w('noon')) && !on(f, w('shuffle')) ? 'NOON' : undefined}
          labelPos="right"
          labelOpacity={ramp(f, w('noon'), 6)}
          shake={on(f, w('locks')) && f < w('locks') + 8 ? 0.5 : 0}
        >
          <Roof doorOpen={ramp(f, w('roof') - 6, 10)} />
          <Glow p={[0, 40, -10]} s={18} c="#FFF2D0" o={0.4} />
          <group position={P} rotation={[0.22 * bite, 0, 0]}>
          <Vee3D
            {...Z(0.96, 1, 0.8)}
            rotY={go < 1 ? Math.atan2(4.9, 7.9) : 0}
            scale={1.2}
            walk={go > 0 && go < 1 ? 0.9 : 0}
            shoes={1}
            reachL={go >= 1 ? 1.2 : 0.8}
            reachR={go >= 1 ? 1.2 : 0.7}
            squash={1 - bite * 0.04}
            expr={on(f, w('locks')) ? 'deadpan' : on(f, w('bite')) ? 'shocked' : 'scared'}
            tilt={0}
            react={since(f, w('bite'))}
          />
          </group>
          <Crow p={[P[0] + 0.9, 0.0, P[2] - 0.8]} rotY={-0.6} s={1.6} tilt={Math.sin(f / 15) * 0.4} hop={on(f, w('shuffle')) && go < 1 ? Math.abs(Math.sin(f / 5)) * 0.12 : 0} />
        </Shot>
      );
    },
  },

  /* ================= TWIST ================= */
  {
    id: 't1',
    section: 'Twist',
    trans: 'fade',
    vo: 'This is where the real science runs out. <short pause> No fungus has ever done this to a person. So what grows out of you up here, nobody can tell you.',
    sfx: [{ at: 0, s: 'wind', v: 0.22 }, { at: 0, s: 'drone', v: 0.2 }, { at: 'runs', s: 'swish', v: 0.3 }, { at: 'grows', s: 'shimmer', v: 0.35 }, { at: 'nobody', s: 'sting', v: 0.35 }],
    shot: (f, d, w) => (
      <Shot mood="warm" fogNear={35} fogFar={180} keyPos={[-10, 4, -6]} tint="rgba(255,120,80,0.22)" cam={dolly(f, d, [-6, 4.5, 2], [-7.5, 3.0, -0.5], [0.4, 1.4, 6.6], 30)} label={on(f, w('nobody')) ? '?' : undefined} labelPos="center" labelSize={220} labelOpacity={ramp(f, w('nobody'), 10) * 0.9}>
        <Roof />
        <group position={[0.4, 0, 6.2]} rotation={[0.22, 0, 0]}>
          <Vee3D {...Z(0.97, 1, 0.1)} scale={1.2} shoes={1} reachL={1.2} reachR={1.2} expr="deadpan" />
        </group>
        {on(f, w('grows')) ? <Glow p={[0.4, 2.6, 6.15]} s={2.6} c="#F2E6A8" o={0.3 * ramp(f, w('grows'), 14)} /> : null}
        <Particles kind="spores" n={60} p={[0.4, 3, 6]} box={[4, 3, 4]} speed={0.5} c="#F2E6A8" />
      </Shot>
    ),
  },
  {
    id: 't2',
    section: 'Twist',
    vo: 'What happens down in the street, everyone can. <short pause> Week six. The last zombies are lying still.',
    sfx: [{ at: 0, s: 'wind', v: 0.22 }, { at: 'week', s: 'whoosh', v: 0.4 }, { at: 'still', s: 'flies', v: 0.18 }],
    shot: (f, d, w) => (
      <Shot mood="day" {...DAY_FOG} keyPos={[6, 14, 6]} tint="rgba(200,180,140,0.15)" cam={dolly(f, d, [-4.6, 19, -0.5], [-3.8, 19.5, 0.8], [0, 0, -10], 40, [0.5, 0, -6])} label={on(f, w('week')) ? 'WEEK 6' : undefined} labelOpacity={ramp(f, w('week'), 8)}>
        <DayStreet zMin={-70} />
        <Horde n={80} area={[-3.3, 3.3, -50, 6]} seed={51} down={1} rot={1} />
        <Flies p={[0, 1, -6]} n={50} r={4} s={1.6} />
      </Shot>
    ),
  },
  {
    id: 't3',
    section: 'Twist',
    vo: 'One forensic scientist worked it out. Even at a mild fifty degrees, a body left outside is down to bones in about a hundred and twenty eight days. <short pause> In a heat wave, with flies, it\'s much faster.',
    sfx: [{ at: 0, s: 'hum', v: 0.15 }, { at: 'fifty', s: 'tick', v: 0.4 }, { at: 'hundred', s: 'paper', v: 0.4 }, { at: 'days', s: 'paper', v: 0.4 }, { at: 'faster', s: 'ff', v: 0.45 }],
    shot: (f, d, w) => {
      const H = w('hundred');
      const Fs = w('heat');
      const flip = on(f, Fs) ? (f - Fs) * 0.6 + (Fs - H) * 0.08 : on(f, H) ? (f - H) * 0.08 : 0;
      return (
        <Shot
          mood="cool"
          sky={false}
          fogNear={6}
          fogFar={26}
          keyPos={[2, 7, 6]}
          cam={dolly(f, d, [0.6, 1.8, 5.2], [0.2, 1.7, 4.0], [0, 1.6, 0], 32)}
          label={on(f, Fs) ? 'MUCH FASTER' : on(f, H) ? '128 DAYS' : on(f, w('fifty')) ? '50°F' : undefined}
          labelPos="right"
          labelOpacity={on(f, Fs) ? ramp(f, Fs, 6) : on(f, H) ? ramp(f, H, 6) : ramp(f, w('fifty'), 6)}
        >
          <B p={[0, -0.05, 0]} s={[30, 0.1, 30]} c="#4A4440" cast={false} />
          <B p={[0, 2.5, -0.4]} s={[14, 5, 0.1]} c="#8E8676" cast={false} />
          <Calendar p={[-0.6, 1.8, -0.25]} flip={flip} />
          <Thermometer p={[1.2, 0.4, -0.1]} level={on(f, Fs) ? 0.95 : 0.5} s={0.75} c={on(f, Fs) ? '#D8402F' : '#E8A04A'} />
          {on(f, Fs) ? <Flies p={[0.2, 1.8, 0.4]} n={40} r={1.4} /> : null}
          <Particles kind="dust" n={60} p={[0, 2, 0]} box={[4, 3, 3]} speed={0.3} />
        </Shot>
      );
    },
  },
  {
    id: 't4',
    section: 'Twist',
    vo: "The zombie apocalypse didn't end with a war. <short pause> <short pause> It rotted.",
    sfx: [{ at: 0, s: 'wind', v: 0.25 }, { at: 'rotted', s: 'sting', v: 0.45 }],
    shot: (f, d, w) => (
      <Shot mood="day" {...DAY_FOG} keyPos={[6, 14, 6]} tint="rgba(200,190,150,0.2)" cam={dolly(f, d, [1.2, 0.5, 9], [0.8, 1.6, 5], [0, 0.6, -20], 34)} label={on(f, w('rotted')) ? 'IT ROTTED.' : undefined} labelPos="center" labelOpacity={ramp(f, w('rotted'), 8)}>
        <DayStreet zMin={-80} />
        <Horde n={60} area={[-3.3, 3.3, -50, 4]} seed={53} down={1} rot={1} s={0.95} />
        <Particles kind="leaves" n={60} p={[0, 0.6, -6]} box={[8, 1.2, 24]} speed={0.8} dir={[0.02, 0.01]} c="#9A8A5A" />
      </Shot>
    ),
  },

  {
    id: 't4b',
    section: 'Twist',
    vo: 'Up in their apartments, the living did their own math. <short pause> They never needed an army. <short pause> They needed canned food, closed windows, and a couple of months of patience.',
    sfx: [{ at: 0, s: 'hum', v: 0.15 }, { at: 'math', s: 'paper', v: 0.3 }, { at: 'army', s: 'swish', v: 0.25 }, { at: 'canned', s: 'clink', v: 0.45 }, { at: 'patience', s: 'tick', v: 0.35 }],
    shot: (f, d, w) => (
      <Shot mood="warm" sky={false} fogNear={8} fogFar={30} keyPos={[6, 5, 1]} cam={dolly(f, d, [-1.6, 1.9, 3.6], [-0.8, 1.7, 2.6], [1.2, 1.3, -1], 34)}>
        {/* a small apartment: floor, two walls, the window with daylight pouring in */}
        <B p={[0, -0.05, 0]} s={[10, 0.1, 10]} c="#8A6E54" cast={false} />
        <B p={[0, 1.6, -2.5]} s={[8, 3.2, 0.1]} c="#C9B89A" cast={false} />
        <B p={[3.0, 1.6, 0]} s={[0.1, 3.2, 6]} c="#BBA88A" cast={false} />
        <B p={[2.92, 1.7, -0.6]} s={[0.06, 1.4, 1.4]} c="#F2EEDC" e="#FFF2D0" ei={0.9} cast={false} />
        <GodRays from={[2.9, 2.4, -0.6]} n={4} len={4} spread={1.2} c="#FFE6B0" o={0.16} tilt={1.1} />
        <Person3D p={[1.8, 0, -0.6]} rotY={Math.PI / 2} c="#3E8C8A" />
        {/* the stash */}
        {Array.from({ length: 14 }).map((_, i) => (
          <Cyl key={i} p={[-1.2 + (i % 5) * 0.26, 0.15 + Math.floor(i / 5) * 0.3, -2.0]} r={0.11} h={0.28} c={i % 3 ? '#C8402E' : '#D8D6D0'} m={0.5} rough={0.35} />
        ))}
        <Calendar p={[0.6, 1.8, -2.4]} flip={on(f, w('patience')) ? (f - w('patience')) * 0.15 : 0} />
        <Particles kind="dust" n={90} p={[2, 1.8, -0.6]} box={[2, 2, 2]} speed={0.4} />
      </Shot>
    ),
  },
  {
    id: 't5',
    section: 'Twist',
    trans: 'whip',
    vo: 'Week ten. The first frost. <short pause> The flies disappear. The bacteria slow to a crawl. <short pause> Whatever was growing out of you goes still.',
    sfx: [{ at: 0, s: 'wind', v: 0.25 }, { at: 0, s: 'whoosh', v: 0.35 }, { at: 'frost', s: 'freeze', v: 0.45 }, { at: 'disappear', s: 'swish', v: 0.3 }, { at: 'still', s: 'shimmer', v: 0.3 }],
    shot: (f, d, w) => (
      <Shot mood="cool" fogNear={18} fogFar={100} keyPos={[-6, 10, 4]} cam={dolly(f, d, [2.6, 2.2, 10.4], [2.0, 2.0, 9.4], [0.4, 1.4, 6.4], 30)} label="WEEK 10" labelOpacity={ramp(f, 4, 10)}>
        <Roof snow={tw(f, w('frost'), d, 0.05, 0.25)} />
        <group position={[0.4, 0, 6.2]} rotation={[0.22, 0, 0]}>
          <Vee3D {...Z(1, 1, 0)} scale={1.2} shoes={1} reachL={1.2} reachR={1.2} expr="deadpan" skin="#A9B8A0" />
        </group>
        {!on(f, w('disappear')) ? <Flies p={[0.4, 1.8, 6.2]} n={20} r={0.9} /> : null}
        <Particles kind="ash" n={160} p={[0, 4, 4]} box={[16, 8, 12]} speed={0.4} c="#F2F6FA" />
      </Shot>
    ),
  },
  {
    id: 't6',
    section: 'Twist',
    vo: "Month four. Snow on the roof. <short pause> Month five. More snow. <short pause> Month six. Kevin stops by to check on you. <short pause> There isn't much left to check.",
    sfx: [{ at: 0, s: 'wind', v: 0.28 }, { at: 'four', s: 'whoosh', v: 0.35 }, { at: 'five', s: 'whoosh', v: 0.35 }, { at: 'six', s: 'whoosh', v: 0.35 }, { at: 'kevin', s: 'flap', v: 0.4 }, { at: 'check@2', s: 'crow', v: 0.3 }],
    shot: (f, d, w) => {
      const snow = on(f, w('five')) ? 1 : on(f, w('four')) ? 0.6 : 0.3;
      const lab = on(f, w('six')) ? 'MONTH 6' : on(f, w('five')) ? 'MONTH 5' : 'MONTH 4';
      const K_ = w('kevin');
      const land = tw(f, K_ - 18, K_ + 6, 0, 1);
      return (
        <Shot mood="cool" fogNear={14} fogFar={80} keyPos={[-6, 10, 4]} cam={on(f, w('six')) ? dolly(f, d, [2.4, 2.0, 3.4], [1.8, 1.6, 4.2], [0.4, 0.4, 6.1], 32) : dolly(f, d, [4, 5, 0], [3.4, 4.4, 1], [0, 0.6, 6], 34)} label={on(f, w('kevin')) ? undefined : lab} labelOpacity={ramp(f, w('four'), 6)}>
          <Roof snow={snow} />
          <Particles kind="ash" n={420} p={[0, 4, 4]} box={[18, 9, 14]} speed={0.7} c="#F6F9FC" dir={[0.004, 0]} />
          {/* what's left of you: a snow drift by the railing, red hair and one sneaker poking out */}
          <mesh position={[0.4, 0, 6.0]} scale={[1.2, 0.55, 0.8]}>
            <sphereGeometry args={[0.9, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#EEF2F5" roughness={1} />
          </mesh>
          {[-0.2, -0.05, 0.1, 0.25].map((x, i) => (
            <mesh key={x} position={[0.4 + x, 0.5, 6.25]} rotation={[0.9, 0, (i - 1.5) * 0.25]} castShadow>
              <coneGeometry args={[0.08, 0.26, 8]} />
              <meshStandardMaterial color={K.hair} roughness={0.75} />
            </mesh>
          ))}
          <Sneaker p={[1.2, 0.04, 6.3]} rotY={0.4} tip={-0.3} s={1.2} />
          {on(f, K_ - 18) ? <Crow p={[lerp(6, 1.0, land), lerp(5, 1.26, land), lerp(2, 6.6, land)]} rotY={-2.6} s={1.6} flap={land < 1 ? 1 : 0} tilt={on(f, w('check@2')) ? 0.6 : 0} peck={on(f, w('check@2')) ? Math.max(0, Math.sin((f - w('check@2')) * 0.3)) * 0.4 : 0} /> : null}
        </Shot>
      );
    },
  },
  {
    id: 't7',
    section: 'Twist',
    vo: "What's left is your hair. <short pause> Hair is made of keratin, a protein so tough that most of what eats a body can't break it down. In dry places, hair can last for thousands of years.",
    sfx: [{ at: 0, s: 'wind', v: 0.2 }, { at: 'hair', s: 'shimmer', v: 0.3 }, { at: 'keratin', s: 'pop', v: 0.4 }, { at: 'tough', s: 'clunk', v: 0.35 }, { at: 'thousands', s: 'whoosh', v: 0.35 }],
    shot: (f, d, w) => {
      const K_ = w('keratin');
      if (!on(f, K_)) {
        return (
          <Shot mood="cool" fogNear={8} fogFar={60} keyPos={[-6, 10, 4]} cam={dolly(f, K_, [1.4, 1.2, 4.4], [1.0, 1.0, 5.0], [0.45, 0.45, 6.1], 28)}>
            <Roof snow={1} />
            <Particles kind="ash" n={160} p={[0.4, 2, 6]} box={[6, 4, 4]} speed={0.5} c="#F6F9FC" />
            <mesh position={[0.4, 0, 6.0]} scale={[1.2, 0.55, 0.8]}>
              <sphereGeometry args={[0.9, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color="#EEF2F5" roughness={1} />
            </mesh>
            {[-0.2, -0.05, 0.1, 0.25].map((x, i) => (
              <mesh key={x} position={[0.4 + x, 0.5, 6.25]} rotation={[0.9, 0, (i - 1.5) * 0.25]} castShadow>
                <coneGeometry args={[0.08, 0.26, 8]} />
                <meshStandardMaterial color={K.hair} roughness={0.75} />
              </mesh>
            ))}
            <Glow p={[0.45, 0.55, 6.3]} s={0.9} c="#FF9A6A" o={0.3} />
          </Shot>
        );
      }
      return (
        <Shot mood="night" sky={false} fogNear={6} fogFar={24} keyPos={[2, 6, 5]} cam={dolly(f - K_, d - K_, [0, 0.4, 6.4], [0, 0.2, 5.2], [0, 0, 0], 34)} label={on(f, w('thousands')) ? '1,000s OF YEARS' : 'KERATIN'} labelPos="right" labelOpacity={on(f, w('thousands')) ? ramp(f, w('thousands'), 6) : ramp(f, K_, 6)}>
          <Keratin f={f} grow={tw(f, K_, K_ + 40, 0.1, 1)} />
          <Particles kind="dust" n={80} p={[0, 0, 0]} box={[6, 6, 4]} speed={0.3} c="#FFB890" o={0.3} />
        </Shot>
      );
    },
  },
  {
    id: 't8',
    section: 'Twist',
    vo: 'Down in the street, doors start to open. <short pause> The living come out, blinking, in coats. <short pause> Nothing chases them. Someone laughs, and then looks around, embarrassed.',
    sfx: [{ at: 0, s: 'wind', v: 0.2 }, { at: 'doors', s: 'door', v: 0.4 }, { at: 'open', s: 'creak', v: 0.35 }, { at: 'come', s: 'steps', v: 0.4 }, { at: 'chases', s: 'birds', v: 0.15 }, { at: 'laughs', s: 'pop', v: 0.25 }],
    shot: (f, d, w) => {
      const out = tw(f, w('come'), d, 0, 1);
      return (
        <Shot mood="cool" fogNear={16} fogFar={90} keyPos={[-6, 12, 6]} cam={dolly(f, d, [3.4, 2.2, 9], [2.6, 2.0, 7.4], [-1, 1.4, -4], 36)}>
          <DayStreet snow={0.7} zMin={-60} smoke={false} />
          <Particles kind="ash" n={80} p={[0, 4, -4]} box={[12, 8, 20]} speed={0.3} c="#F6F9FC" />
          <Person3D p={[-3.0 + out * 1.6, 0, -3.2 + out * 1.4]} rotY={0.9} c="#3E8C8A" walk={out > 0 && out < 1 ? 1 : 0} />
          <Person3D p={[2.6 - out * 1.0, 0, -4.6 + out * 1.4]} rotY={-0.6} c="#B5483A" walk={out > 0 && out < 1 ? 1 : 0} />
          <Person3D p={[-2.6 + out * 0.8, 0, -16 + out]} rotY={0.4} c="#C9A04A" walk={out > 0 && out < 1 ? 1 : 0} hat="#2A2A2E" />
          <Person3D p={[2.2, 0, -22 + out * 2]} rotY={Math.PI * 0.9} c="#5E6E8A" walk={out > 0 && out < 1 ? 1 : 0} />
        </Shot>
      );
    },
  },

  /* ================= ENDING ================= */
  {
    id: 'e1',
    section: 'Ending',
    trans: 'fade',
    vo: 'Spring. Crows build their nests in March. <short pause> Sticks on the outside, and something soft on the inside. Grass, or bark. <short pause> Or animal hair.',
    sfx: [{ at: 0, s: 'birds', v: 0.25 }, { at: 'nests', s: 'flap', v: 0.4 }, { at: 'sticks', s: 'crunch', v: 0.35 }, { at: 'soft', s: 'paper', v: 0.25 }, { at: 'hair', s: 'pop', v: 0.4 }],
    shot: (f, d, w) => {
      const carry = Math.max(0, Math.sin(f * 0.05));
      return (
        <Shot mood="day" fogNear={35} fogFar={180} keyPos={[6, 14, 8]} cam={dolly(f, d, [8, 6.4, 3], [6.8, 5.8, 1.2], [3.5, 5.0, -3.2], 34)} label="SPRING" labelOpacity={ramp(f, 4, 10)}>
          <Roof spring />
          <Nest p={[3.5, 5.22, -3.2]} s={0.9} hair={on(f, w('hair')) ? 0.35 * ramp(f, w('hair'), 10) : 0} />
          <Particles kind="leaves" n={30} p={[3, 5, -2]} box={[10, 4, 8]} speed={0.5} c="#9AC870" />
          <Crow p={[3.5 + Math.cos(f * 0.04) * 0.4, 5.35 + carry * 0.3, -3.2 + Math.sin(f * 0.04) * 0.4]} rotY={f * 0.04} s={1.6} flap={carry > 0.3 ? 1 : 0} peck={carry < 0.2 ? 0.5 : 0} />
        </Shot>
      );
    },
  },
  {
    id: 'e2',
    section: 'Ending',
    vo: 'Kevin knows exactly where to find some. <chuckle>',
    sfx: [{ at: 0, s: 'birds', v: 0.22 }, { at: 'kevin', s: 'crow', v: 0.4 }, { at: 'find', s: 'swish', v: 0.35 }],
    shot: (f, d, w) => {
      const pick = ramp(f, w('find'), 10);
      return (
        <Shot mood="day" fogNear={10} fogFar={80} keyPos={[6, 14, 8]} cam={dolly(f, d, [2.2, 1.2, 4.0], [1.6, 1.0, 4.6], [0.5, 0.3, 6.1], 28)}>
          <Roof spring />
          {/* the last red tufts, by the railing */}
          {[-0.2, -0.05, 0.1].map((x, i) => (
            <mesh key={x} position={[0.4 + x, 0.06, 6.2]} rotation={[1.4, 0, (i - 1) * 0.4]} castShadow>
              <coneGeometry args={[0.07, 0.24, 8]} />
              <meshStandardMaterial color={K.hair} roughness={0.75} />
            </mesh>
          ))}
          <Crow p={[0.8, 0, 5.9]} rotY={-1.2} s={1.6} peck={pick} tilt={on(f, w('kevin')) && !on(f, w('find')) ? 0.6 : 0} caw={on(f, w('kevin')) && f < w('kevin') + 8 ? 1 : 0} />
          {pick > 0.5 ? (
            <mesh position={[0.58, 0.32 - pick * 0.1, 6.05]} rotation={[0, 0.6, 1.2]}>
              <torusGeometry args={[0.08, 0.01, 4, 12, Math.PI]} />
              <meshStandardMaterial color={K.hair} />
            </mesh>
          ) : null}
        </Shot>
      );
    },
  },
  {
    id: 'e3',
    section: 'Ending',
    vo: 'On the first warm day, the door to the roof opens. <short pause> Whoever lives in four B steps out, with a radio and a bag of tomato seeds.',
    sfx: [{ at: 0, s: 'birds', v: 0.25 }, { at: 'door', s: 'door', v: 0.45 }, { at: 'opens', s: 'creak', v: 0.35 }, { at: 'steps', s: 'step', v: 0.4 }, { at: 'seeds', s: 'paper', v: 0.3 }],
    shot: (f, d, w) => {
      const open = ramp(f, w('opens') - 4, 14);
      const out = tw(f, w('steps'), d, 0, 1);
      const P: V3 = [-4.5 + 0.3, 0, -2.2 + out * 2.0];
      return (
        <Shot mood="day" fogNear={35} fogFar={180} keyPos={[6, 14, 8]} cam={dolly(f, d, [0.4, 2.0, 4.4], [-0.6, 1.9, 3.6], [-4.4, 1.4, -2.2], 32)} label={on(f, w('four')) ? '4B' : undefined} labelPos="right" labelOpacity={ramp(f, w('four'), 6)}>
          <Roof spring doorOpen={open} />
          {on(f, w('steps')) ? (
            <>
              <Person3D p={P} rotY={0.1} c="#3E8C8A" walk={out < 1 ? 1 : 0} />
              <Radio p={[P[0] + 0.42, 0.85, P[2] + 0.1]} s={0.6} />
              <B p={[P[0] - 0.42, 0.95, P[2] + 0.1]} s={[0.22, 0.3, 0.08]} c="#D8B06A" />
            </>
          ) : null}
        </Shot>
      );
    },
  },
  {
    id: 'e4',
    section: 'Ending',
    vo: 'By the railing, they find one sneaker. <short pause> And up on the water tank, a crow, sitting on a nest lined with bright red hair.',
    sfx: [{ at: 0, s: 'birds', v: 0.22 }, { at: 'sneaker', s: 'thud', v: 0.3 }, { at: 'tank', s: 'riser', v: 0.3 }, { at: 'crow', s: 'crow', v: 0.35 }, { at: 'hair', s: 'shimmer', v: 0.4 }],
    shot: (f, d, w) => {
      const up = on(f, w('water'));
      return (
        <Shot
          mood="day"
          fogNear={20}
          fogFar={110}
          keyPos={[6, 14, 8]}
          cam={up ? dolly(f - w('water'), d - w('water'), [1.8, 4.0, 2.6], [2.8, 6.0, 0.6], [3.5, 5.4, -3.2], 30) : dolly(f, d, [2.6, 1.4, 3.6], [2.0, 1.2, 4.4], [1.2, 0.3, 6.2], 30)}
        >
          <Roof spring nest={1} />
          <Sneaker p={[1.2, 0.04, 6.3]} rotY={0.4} s={1.2} />
          <Person3D p={[-0.4, 0, 5.2]} rotY={0.8} c="#3E8C8A" reach={0.6} />
          <Crow p={[3.5, 5.5, -3.2]} rotY={0.9} s={1.6} tilt={Math.sin(f / 20) * 0.3} caw={on(f, w('crow')) && f < w('crow') + 8 ? 1 : 0} />
          {up ? <Glow p={[3.5, 5.4, -3.2]} s={2.2} c="#FFD0A0" o={0.25 * ramp(f, w('hair'), 10)} /> : null}
        </Shot>
      );
    },
  },
  {
    id: 'e5',
    section: 'Ending',
    vo: 'They switch on the radio. <short pause> The same song. <short pause> <short pause> This time, nobody comes. <short pause> Up on his nest, Kevin tilts his head. <short pause> He knows this one.',
    sfx: [{ at: 0, s: 'birds', v: 0.22 }, { at: 'switch', s: 'click', v: 0.45 }, { at: 'song', s: 'song', v: 0.35 }, { at: 'comes', s: 'song', v: 0.3 }, { at: 'tilts', s: 'swish', v: 0.25 }, { at: 'knows', s: 'song', v: 0.3 }],
    shot: (f, d, w) => {
      const C = w('comes');
      const T = w('tilts');
      const radio = on(f, w('switch'));
      if (on(f, T)) {
        return (
          <Shot mood="day" fogNear={35} fogFar={180} keyPos={[6, 14, 8]} cam={dolly(f - T, d - T, [2.4, 6.1, -1.2], [2.6, 6.0, -1.8], [3.5, 5.75, -3.2], 26)}>
            <Roof spring nest={1} />
            <Notes p={[2.6, 4.6, -1.6]} n={5} o={0.8} />
            <Crow p={[3.5, 5.5, -3.2]} rotY={0.7} s={1.6} tilt={ramp(f, T, 10) * 0.65} turn={0.2} />
          </Shot>
        );
      }
      if (on(f, C)) {
        return (
          <Shot mood="day" {...DAY_FOG} keyPos={[6, 14, 8]} cam={dolly(f - C, T - C, [WIN_T[0] + 1.0, WIN_T[1] + 3, WIN_T[2] + 2], [WIN_T[0] + 1.6, WIN_T[1] + 2, WIN_T[2] - 1], [0, 0, -10], 40)}>
            <DayStreet zMin={-70} smoke={false} />
            <Notes p={[WIN_T[0] + 0.6, WIN_T[1] + 7, WIN_T[2]]} n={5} o={0.7} dir={[0.4, 0]} />
            <Particles kind="leaves" n={30} p={[0, 2, -6]} box={[8, 3, 20]} speed={0.4} c="#9AC870" />
          </Shot>
        );
      }
      return (
        <Shot mood="day" fogNear={35} fogFar={180} keyPos={[6, 14, 8]} cam={dolly(f, d, [0.6, 1.4, 7.8], [0.2, 1.3, 7.2], [-0.6, 0.9, 5.0], 30)}>
          <Roof spring nest={1} />
          <Person3D p={[-1.0, 0, 5.0]} rotY={0.4} c="#3E8C8A" />
          <Radio p={[-0.4, 0.6, 5.6]} rotY={0.5} s={0.7} on={radio} />
          <B p={[-0.4, 0.3, 5.6]} s={[0.8, 0.6, 0.6]} c="#8A8A84" />
          {radio ? <Notes p={[-0.3, 1.2, 5.6]} n={6} o={ramp(f, w('switch'), 10)} dir={[0.2, -0.2]} /> : null}
        </Shot>
      );
    },
  },
  { id: 'end', section: 'Ending', vo: endScreenVO('a zombie'), tail: 5, shot: (f, d) => <EndScreenShot f={f} d={d} /> },
];
