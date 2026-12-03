import React from 'react';
import { useCurrentFrame } from 'remotion';
import { K } from './look';

export type Expr3 = 'neutral' | 'happy' | 'shocked' | 'deadpan' | 'smug' | 'scared' | 'thinking';
export type Body3 = 'hoodie' | 'retail' | 'box' | 'drop' | 'tree' | 'zombie';

type V3 = [number, number, number];

type Props = {
  position?: V3;
  rotY?: number;
  scale?: number;
  expr?: Expr3;
  body?: Body3;
  /** Pupils look direction, -1..1 */
  look?: [number, number];
  /** Arm poses in radians away from body (0 = hanging). */
  armL?: number;
  armR?: number;
  /** Forward arm raise (wave/point) in radians. */
  reachL?: number;
  reachR?: number;
  /** 0..1 walk cycle on. */
  walk?: number;
  /** Extra head tilt. */
  tilt?: number;
  /** Squash for jumps / impacts, 1 = none. */
  squash?: number;
  /** 'drop' body only: 0 = round, 1 = flattened hamburger bun. */
  bun?: number;
  /** 'drop' body: water tint (snow-white for ice, gray for virga). 'tree' body: trunk color (stone gray for fossils). */
  tint?: string;
  /** 'tree' body only: crown of green twigs above the hair, 0 = none (snapped / fossil), 1 = full. */
  crown?: number;
  /** HD acting (Ep 3 revision on): idle sway, head motion, weight shifts, arm drift. Off by default. */
  alive?: boolean;
  /** Frames since a reaction beat (f - w('word')). Gives an anticipation squash, then a stretch and a head pop for ~20 frames. */
  react?: number;
  /** Extra head turn in radians (look toward something). */
  turn?: number;
  /** Ep 4 'zombie' body: decay 0..1 (skin drifts to cartoon green, hoodie gets more ragged, body thins). */
  rot?: number;
  /** Ep 4 'zombie' body: 0..1 bloat (rounder torso). */
  bloat?: number;
  /** Ep 4: shoes left on (2 = both, 1 = right foot bare). */
  shoes?: number;
  /** Ep 4: 0..1 milky film over the eyes (dried, cloudy). Works over every expression. */
  cloud?: number;
  /** Ep 4: 0..1 stiff zombie gait: shorter steps, side-to-side rock, lolling head. */
  shamble?: number;
  /** Skin color override (head, ears, hands). Defaults to Vee's skin; the zombie body tints it by rot. */
  skin?: string;
  /** Ep 4: anything riding on top of the head (a crow), in head space: it moves with every head turn, tilt and bob. Head top is about y = 0.44. */
  onHead?: React.ReactNode;
};

const HEAD_Y = 1.4;
const HEAD_R = 0.42;
export const WATER = '#6FB8E8';

const Mat: React.FC<{ c: string; r?: number; e?: string; ei?: number }> = ({ c, r = 0.8, e, ei = 0 }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={0} emissive={e ?? '#000000'} emissiveIntensity={ei} />
);

/** Point on the front of the head sphere, for placing face parts. */
const onFace = (x: number, y: number, lift = 0.004): V3 => {
  const r = HEAD_R + lift;
  const z = Math.sqrt(Math.max(0.0001, r * r - x * x - y * y));
  return [x, y, z];
};

const faceRot = (x: number, y: number): V3 => [-Math.asin(y / HEAD_R), Math.asin(x / HEAD_R), 0];

const Dot: React.FC<{ x: number; y: number; r: number; sx?: number; sy?: number; c?: string; lift?: number }> = ({
  x,
  y,
  r,
  sx = 1,
  sy = 1,
  c = K.ink,
  lift = 0.004,
}) => (
  <mesh position={onFace(x, y, lift)} rotation={faceRot(x, y)} scale={[sx, sy, 0.35]}>
    <sphereGeometry args={[r, 20, 14]} />
    <Mat c={c} r={0.35} />
  </mesh>
);

/** Arc (smile / frown / closed eye). */
const Arc: React.FC<{ x: number; y: number; r: number; flip?: boolean; tube?: number; spread?: number }> = ({
  x,
  y,
  r,
  flip,
  tube = 0.014,
  spread = Math.PI * 0.8,
}) => (
  <mesh position={onFace(x, y, 0.006)} rotation={[faceRot(x, y)[0], faceRot(x, y)[1], flip ? Math.PI / 2 - spread / 2 + Math.PI : -Math.PI / 2 - spread / 2 + Math.PI]}>
    <torusGeometry args={[r, tube, 8, 24, spread]} />
    <Mat c={K.ink} r={0.4} />
  </mesh>
);

const Bar: React.FC<{ x: number; y: number; w: number; rotZ?: number; t?: number }> = ({ x, y, w, rotZ = 0, t = 0.016 }) => (
  <mesh position={onFace(x, y, 0.006)} rotation={[faceRot(x, y)[0], faceRot(x, y)[1], rotZ]}>
    <capsuleGeometry args={[t, w, 4, 8]} />
    <Mat c={K.ink} r={0.4} />
  </mesh>
);

const Face: React.FC<{ expr: Expr3; blink: boolean; look: [number, number] }> = ({ expr, blink, look }) => {
  const ex = 0.14;
  const ey = 0.02;
  const lx = look[0] * 0.02;
  const ly = look[1] * 0.02;
  const pupils = (r: number, sy = 1.25) => (
    <>
      <Dot x={-ex + lx} y={ey + ly} r={r} sy={sy} />
      <Dot x={ex + lx} y={ey + ly} r={r} sy={sy} />
      <Dot x={-ex + lx + 0.02} y={ey + ly + 0.03} r={r * 0.32} c="#FFFFFF" lift={0.012} />
      <Dot x={ex + lx + 0.02} y={ey + ly + 0.03} r={r * 0.32} c="#FFFFFF" lift={0.012} />
    </>
  );
  const closed = (
    <>
      <Bar x={-ex} y={ey} w={0.07} rotZ={Math.PI / 2} />
      <Bar x={ex} y={ey} w={0.07} rotZ={Math.PI / 2} />
    </>
  );
  switch (expr) {
    case 'happy':
      return (
        <>
          <Arc x={-ex} y={ey - 0.02} r={0.05} />
          <Arc x={ex} y={ey - 0.02} r={0.05} />
          <mesh position={onFace(0, -0.15, 0.004)} rotation={[faceRot(0, -0.15)[0], 0, Math.PI]} scale={[1, 1, 0.3]}>
            <sphereGeometry args={[0.075, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <Mat c="#3A1512" r={0.5} />
          </mesh>
        </>
      );
    case 'shocked':
      return (
        <>
          <Dot x={-ex} y={ey + 0.02} r={0.085} sy={1.15} c="#FFFFFF" />
          <Dot x={ex} y={ey + 0.02} r={0.085} sy={1.15} c="#FFFFFF" />
          <Dot x={-ex} y={ey + 0.02} r={0.02} lift={0.03} />
          <Dot x={ex} y={ey + 0.02} r={0.02} lift={0.03} />
          <Dot x={0} y={-0.17} r={0.055} sy={1.35} c="#3A1512" />
          <Bar x={-ex} y={0.16} w={0.06} rotZ={Math.PI / 2 + 0.2} t={0.013} />
          <Bar x={ex} y={0.16} w={0.06} rotZ={Math.PI / 2 - 0.2} t={0.013} />
        </>
      );
    case 'deadpan':
      return (
        <>
          <Dot x={-ex + lx} y={ey - 0.01} r={0.045} sy={0.6} />
          <Dot x={ex + lx} y={ey - 0.01} r={0.045} sy={0.6} />
          <Bar x={-ex} y={ey + 0.04} w={0.08} rotZ={Math.PI / 2} t={0.014} />
          <Bar x={ex} y={ey + 0.04} w={0.08} rotZ={Math.PI / 2} t={0.014} />
          <Bar x={0} y={-0.16} w={0.07} rotZ={Math.PI / 2} />
        </>
      );
    case 'smug':
      return (
        <>
          <Dot x={-ex + 0.015} y={ey - 0.01} r={0.045} sy={0.7} />
          <Dot x={ex + 0.015} y={ey - 0.01} r={0.045} sy={0.7} />
          <Bar x={-ex} y={ey + 0.04} w={0.08} rotZ={Math.PI / 2} t={0.014} />
          <Bar x={ex} y={0.13} w={0.07} rotZ={Math.PI / 2 + 0.35} t={0.013} />
          <Arc x={0.03} y={-0.15} r={0.06} flip spread={Math.PI * 0.55} />
        </>
      );
    case 'scared':
      return (
        <>
          <Dot x={-ex} y={ey} r={0.07} sy={1.2} c="#FFFFFF" />
          <Dot x={ex} y={ey} r={0.07} sy={1.2} c="#FFFFFF" />
          <Dot x={-ex - 0.015} y={ey - 0.01} r={0.025} lift={0.025} />
          <Dot x={ex - 0.015} y={ey - 0.01} r={0.025} lift={0.025} />
          <Bar x={-ex} y={0.15} w={0.06} rotZ={Math.PI / 2 - 0.35} t={0.013} />
          <Bar x={ex} y={0.15} w={0.06} rotZ={Math.PI / 2 + 0.35} t={0.013} />
          <Arc x={0} y={-0.21} r={0.06} spread={Math.PI * 0.7} />
        </>
      );
    case 'thinking':
      return (
        <>
          {blink ? closed : (
            <>
              <Dot x={-ex + 0.02} y={ey + 0.03} r={0.045} sy={1.25} />
              <Dot x={ex + 0.02} y={ey + 0.03} r={0.045} sy={1.25} />
            </>
          )}
          <Bar x={0.04} y={-0.16} w={0.05} rotZ={Math.PI / 2 + 0.2} />
        </>
      );
    default:
      return (
        <>
          {blink ? closed : pupils(0.045)}
          <Arc x={0} y={-0.15} r={0.055} flip spread={Math.PI * 0.6} />
        </>
      );
  }
};

/** Ep 4: milky film over both eyes (sits just in front of any expression's eyes). */
const CloudyEyes: React.FC<{ o: number }> = ({ o }) => (
  <>
    {[-0.14, 0.14].map((x) => (
      <mesh key={x} position={onFace(x, 0.025, 0.022)} rotation={faceRot(x, 0.025)} scale={[1, 1.2, 1]}>
        <circleGeometry args={[0.056, 24]} />
        <meshStandardMaterial color="#E6EEEA" roughness={0.7} transparent opacity={0.6 * o} emissive="#DDE8E6" emissiveIntensity={0.15 * o} depthWrite={false} />
      </mesh>
    ))}
  </>
);

/** Ep 4: tired under-eye shadows and a stitched cheek scuff, cartoon only. */
const ZombieCheeks: React.FC<{ rot: number }> = ({ rot }) => (
  <>
    {[-0.14, 0.14].map((x) => (
      <mesh key={x} position={onFace(x, -0.06, 0.002)} rotation={faceRot(x, -0.06)} scale={[1.3, 0.45, 0.2]}>
        <sphereGeometry args={[0.06, 14, 10]} />
        <Mat c={mixHex('#7E8C68', '#5F6E52', rot)} r={0.8} />
      </mesh>
    ))}
    <mesh position={onFace(0.25, -0.12, 0.004)} rotation={[faceRot(0.25, -0.12)[0], faceRot(0.25, -0.12)[1], 0.5]}>
      <capsuleGeometry args={[0.008, 0.08, 3, 6]} />
      <Mat c="#6E5A4C" />
    </mesh>
    {[-0.025, 0.0, 0.025].map((d) => (
      <mesh key={d} position={onFace(0.25 + d * 0.9, -0.12 + d * 0.5, 0.006)} rotation={[faceRot(0.25, -0.12)[0], faceRot(0.25, -0.12)[1], -1.0]}>
        <capsuleGeometry args={[0.006, 0.035, 3, 6]} />
        <Mat c="#6E5A4C" />
      </mesh>
    ))}
  </>
);

const Hair: React.FC = () => {
  const spikes = [-0.32, -0.2, -0.07, 0.07, 0.2, 0.32];
  const sides = [-1, 1];
  return (
    <group>
      {/* cap, tipped back so it covers the back of the head lower than the front */}
      <mesh rotation={[-0.5, 0, 0]} castShadow>
        <sphereGeometry args={[HEAD_R + 0.03, 32, 20, 0, Math.PI * 2, 0, 1.62]} />
        <Mat c={K.hair} r={0.75} />
      </mesh>
      {/* front fringe: flat spikes hanging down over the forehead, three-spike rhythm */}
      {spikes.map((x, i) => {
        const y = 0.24 - Math.abs(x) * 0.28;
        const zr = Math.sqrt(Math.max(0.01, (HEAD_R + 0.02) ** 2 - y * y));
        const long = i === 1 || i === 3 || i === 5;
        return (
          <group key={i} rotation={[0, Math.asin(x / (HEAD_R + 0.02)), 0]}>
            <mesh position={[0, y - (long ? 0.06 : 0.03), zr - 0.02]} rotation={[Math.PI + 0.28, 0, (i - 2.5) * 0.14]} scale={[1, 1, 0.5]} castShadow>
              <coneGeometry args={[0.11, long ? 0.3 : 0.22, 10]} />
              <Mat c={K.hair} r={0.75} />
            </mesh>
          </group>
        );
      })}
      {/* side tufts over the ears */}
      {sides.map((sx) => (
        <mesh key={sx} position={[sx * 0.4, -0.02, 0.06]} rotation={[0, 0, sx * -0.25 + Math.PI]} scale={[0.6, 1, 0.8]} castShadow>
          <coneGeometry args={[0.1, 0.26, 10]} />
          <Mat c={K.hair} r={0.75} />
        </mesh>
      ))}
      {/* cowlick */}
      <mesh position={[0.06, HEAD_R + 0.07, -0.02]} rotation={[0, 0.3, 0.6]} castShadow>
        <torusGeometry args={[0.08, 0.028, 8, 16, Math.PI * 1.3]} />
        <Mat c={K.hair} r={0.75} />
      </mesh>
    </group>
  );
};

const Limb: React.FC<{ from: V3; angle: number; fwd: number; len: number; r: number; c: string; end?: React.ReactNode }> = ({
  from,
  angle,
  fwd,
  len,
  r,
  c,
  end,
}) => (
  <group position={from} rotation={[-fwd, 0, angle]}>
    <mesh position={[0, -len / 2, 0]} castShadow>
      <capsuleGeometry args={[r, len, 6, 12]} />
      <Mat c={c} />
    </mesh>
    <group position={[0, -len - r * 0.6, 0]}>{end}</group>
  </group>
);

const Hand: React.FC<{ c?: string }> = ({ c = K.skin }) => (
  <mesh castShadow>
    <sphereGeometry args={[0.085, 16, 12]} />
    <Mat c={c} r={0.7} />
  </mesh>
);

/** Ep 4: bare foot (the lost shoe). */
const BareFoot: React.FC<{ c: string }> = ({ c }) => (
  <mesh position={[0, -0.03, 0.04]} scale={[0.8, 0.55, 1.25]} castShadow>
    <sphereGeometry args={[0.09, 14, 10]} />
    <Mat c={c} r={0.75} />
  </mesh>
);

const Shoe: React.FC = () => (
  <group>
    <mesh position={[0, -0.02, 0.05]} castShadow>
      <boxGeometry args={[0.17, 0.1, 0.28]} />
      <Mat c={K.shoe} r={0.6} />
    </mesh>
    <mesh position={[0, -0.075, 0.05]}>
      <boxGeometry args={[0.18, 0.03, 0.29]} />
      <Mat c="#2A2A2A" />
    </mesh>
  </group>
);

/** Ep 2: a glassy water drop. Its top stays under the collar while `bun` flattens it. */
const DROP_R = 0.36;
const DropTorso: React.FC<{ bun: number; tint: string }> = ({ bun, tint }) => {
  const sy = 1 - 0.42 * bun;
  const sxz = 1 + 0.32 * bun;
  return (
    <group position={[0, 1.0 - DROP_R * sy, 0]} scale={[sxz, sy, sxz]}>
      <mesh castShadow receiveShadow>
        <sphereGeometry args={[DROP_R, 40, 28]} />
        <meshStandardMaterial color={tint} roughness={0.06} metalness={0.05} transparent opacity={0.88} emissive={tint} emissiveIntensity={0.12} />
      </mesh>
      {/* specular glints */}
      <mesh position={[-0.13, 0.15, 0.27]} scale={[1, 1.4, 0.5]}>
        <sphereGeometry args={[0.055, 14, 10]} />
        <meshStandardMaterial color="#FFFFFF" emissive="#FFFFFF" emissiveIntensity={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[-0.2, 0.04, 0.26]}>
        <sphereGeometry args={[0.022, 10, 8]} />
        <meshStandardMaterial color="#FFFFFF" emissive="#FFFFFF" emissiveIntensity={0.9} roughness={0.2} />
      </mesh>
    </group>
  );
};

/** Ep 3: a cladoxylopsid tree trunk. A ring of separate strands around a hollow core, flaring at the base. */
export const TREE_BARK = '#6F6A3C';
/** Lighten (+) or darken (-) a hex color by amt (0..1). */
const shade = (hex: string, amt: number) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(v + (amt > 0 ? (255 - v) * amt : v * amt))));
  return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => ch(v).toString(16).padStart(2, '0')).join('')}`;
};

const TreeTorso: React.FC<{ tint: string }> = ({ tint }) => {
  const n = 12;
  return (
    <group position={[0, 0.42, 0]}>
      {/* dark hollow core, set back inside the strands */}
      <mesh position={[0, 0.27, 0]}>
        <cylinderGeometry args={[0.2, 0.26, 0.54, 20]} />
        <Mat c="#2E2A1E" r={0.95} />
      </mesh>
      {Array.from({ length: n }).map((_, i) => {
        const a = (i / n) * Math.PI * 2;
        return (
          <group key={i} rotation={[0, a, 0]}>
            <mesh position={[0, 0.27, 0.25]} rotation={[0.1, 0, 0]} castShadow>
              <capsuleGeometry args={[0.045, 0.5, 4, 8]} />
              <Mat c={i % 3 === 1 ? shade(tint, -0.12) : i % 3 === 2 ? shade(tint, 0.06) : tint} r={0.85} />
            </mesh>
          </group>
        );
      })}
      {/* flared foot */}
      <mesh position={[0, 0.02, 0]} castShadow>
        <cylinderGeometry args={[0.3, 0.38, 0.1, 20]} />
        <Mat c={tint} r={0.9} />
      </mesh>
    </group>
  );
};

/** Ep 3: crown of stiff green twigs, sitting above the hair like a hat (never replacing it). */
const TreeCrown: React.FC<{ s: number; wind?: number; f?: number }> = ({ s, wind = 0, f = 0 }) => {
  if (s <= 0.01) return null;
  const twigs = 14;
  return (
    <group position={[0, HEAD_R + 0.12, -0.02]} scale={s}>
      {Array.from({ length: twigs }).map((_, i) => {
        const a = (i / twigs) * Math.PI * 2;
        const tilt = 0.55 + (i % 3) * 0.18;
        return (
          <group key={i} rotation={[0, a, 0]}>
            <group rotation={[tilt + Math.sin(f * 0.07 + i * 0.9) * 0.08 * wind, 0, Math.sin(f * 0.05 + i) * 0.05 * wind]}>
              <mesh position={[0, 0.32, 0]} castShadow>
                <capsuleGeometry args={[0.022, 0.6, 4, 6]} />
                <Mat c={i % 2 ? '#5E8F3E' : '#6FA048'} r={0.8} />
              </mesh>
              {[0.2, 0.4].map((y) => (
                <mesh key={y} position={[0.06, y + 0.1, 0]} rotation={[0, 0, -0.7]}>
                  <capsuleGeometry args={[0.014, 0.16, 3, 5]} />
                  <Mat c="#7DB050" r={0.8} />
                </mesh>
              ))}
            </group>
          </group>
        );
      })}
    </group>
  );
};

/** Ep 4: mix two hex colors. */
const mixHex = (a: string, b: string, t: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (sh: number) => Math.round(((pa >> sh) & 255) * (1 - t) + ((pb >> sh) & 255) * t);
  return `#${[16, 8, 0].map((sh) => ch(sh).toString(16).padStart(2, '0')).join('')}`;
};
/** Ep 4: zombie skin, a soft cartoon green that deepens with rot (never gross). */
export const zombieSkin = (rot: number) => mixHex(mixHex(K.skin, '#C9D4A6', 0.75), '#9DB47E', Math.max(0, Math.min(1, rot)));

/** Ep 4: Vee's hoodie, worn through a zombie apocalypse. Ragged hem, a torn shoulder, a rip showing green skin. */
const ZombieTorso: React.FC<{ rot: number; bloat: number; skin: string }> = ({ rot, bloat, skin }) => {
  const cloth = mixHex('#33363C', '#4A4A44', rot * 0.6);
  const thin = 1 - rot * 0.12;
  const b = 1 + bloat * 0.28;
  const tatters = 9;
  return (
    <group position={[0, 0.66, 0]} scale={[thin * b, 1, thin * b]}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.25, 0.31, 0.56, 24]} />
        <Mat c={cloth} r={0.95} />
      </mesh>
      {/* belly pocket, hanging by one corner */}
      <mesh position={[0.02, -0.13, 0.275]} rotation={[-0.15, 0, 0.12]}>
        <boxGeometry args={[0.28, 0.12, 0.03]} />
        <Mat c={mixHex(cloth, '#000000', 0.2)} r={0.95} />
      </mesh>
      {/* drawstrings, one snapped short */}
      <mesh position={[-0.06, 0.12, 0.27]} rotation={[-0.12, 0, 0]}>
        <cylinderGeometry args={[0.011, 0.011, 0.2, 6]} />
        <Mat c={K.accent} />
      </mesh>
      <mesh position={[0.06, 0.18, 0.265]} rotation={[-0.12, 0, 0.3]}>
        <cylinderGeometry args={[0.011, 0.011, 0.09, 6]} />
        <Mat c={K.accent} />
      </mesh>
      {/* ragged hem: torn flaps hanging below */}
      {Array.from({ length: tatters }).map((_, i) => {
        const a = (i / tatters) * Math.PI * 2 + 0.2;
        const len = 0.06 + ((i * 37) % 5) * 0.018 + rot * 0.04;
        return (
          <mesh key={i} position={[Math.sin(a) * 0.29, -0.28 - len / 2, Math.cos(a) * 0.29]} rotation={[Math.cos(a) * 0.15, a, Math.PI]} castShadow>
            <coneGeometry args={[0.06, len, 3]} />
            <Mat c={cloth} r={0.95} />
          </mesh>
        );
      })}
      {/* rip on the side, skin showing through */}
      <mesh position={[0.235, 0.02, 0.12]} rotation={[0, 0.9, 0.3]} scale={[1, 1.6, 0.35]}>
        <sphereGeometry args={[0.06, 14, 10]} />
        <Mat c={skin} r={0.7} />
      </mesh>
      {/* torn patch on the back of the shoulder */}
      <mesh position={[-0.16, 0.2, -0.2]} rotation={[0.4, -0.6, 0]} scale={[1.3, 0.8, 0.3]}>
        <sphereGeometry args={[0.07, 12, 8]} />
        <Mat c={skin} r={0.7} />
      </mesh>
      {/* stitched-on bite mark bandage on the left forearm side (cartoon, tidy) */}
      <mesh position={[-0.27, -0.02, 0.1]} rotation={[0, -1.1, 0]}>
        <boxGeometry args={[0.1, 0.06, 0.02]} />
        <Mat c="#EDE6D6" r={0.8} />
      </mesh>
    </group>
  );
};

const Torso: React.FC<{ body: Body3; bun: number; tint: string; zRot?: number; zBloat?: number; zSkin?: string }> = ({ body, bun, tint, zRot = 0, zBloat = 0, zSkin = K.skin }) => {
  if (body === 'drop') return <DropTorso bun={bun} tint={tint} />;
  if (body === 'tree') return <TreeTorso tint={tint} />;
  if (body === 'zombie') return <ZombieTorso rot={zRot} bloat={zBloat} skin={zSkin} />;
  if (body === 'box') {
    return (
      <group position={[0, 0.68, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.66, 0.6, 0.52]} />
          <Mat c={K.kraft} r={0.9} />
        </mesh>
        <mesh position={[0, 0, 0.262]}>
          <boxGeometry args={[0.12, 0.6, 0.005]} />
          <Mat c={K.tape} r={0.4} />
        </mesh>
        <mesh position={[0, 0.301, 0]}>
          <boxGeometry args={[0.12, 0.005, 0.52]} />
          <Mat c={K.tape} r={0.4} />
        </mesh>
        <mesh position={[-0.17, -0.12, 0.263]}>
          <boxGeometry args={[0.2, 0.15, 0.004]} />
          <Mat c={K.white} r={0.6} />
        </mesh>
        {[-0.24, -0.22, -0.2, -0.185, -0.165, -0.15, -0.13, -0.11].map((bx, i) => (
          <mesh key={i} position={[bx, -0.12, 0.266]}>
            <boxGeometry args={[i % 3 ? 0.006 : 0.011, 0.09, 0.002]} />
            <Mat c={K.ink} />
          </mesh>
        ))}
      </group>
    );
  }
  if (body === 'retail') {
    return (
      <group position={[0, 0.68, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.56, 0.62, 0.34]} />
          <Mat c={K.white} r={0.5} />
        </mesh>
        <mesh position={[0, 0.02, 0.175]} rotation={[0, 0, 0]}>
          <torusGeometry args={[0.13, 0.022, 8, 20, Math.PI]} />
          <Mat c={K.ink} />
        </mesh>
        {[-0.13, 0.13].map((x) => (
          <mesh key={x} position={[x, -0.03, 0.18]} castShadow>
            <capsuleGeometry args={[0.04, 0.06, 4, 10]} />
            <Mat c={K.accent} />
          </mesh>
        ))}
        <mesh position={[0, -0.24, 0.172]}>
          <boxGeometry args={[0.36, 0.03, 0.002]} />
          <Mat c={K.accent} />
        </mesh>
      </group>
    );
  }
  return (
    <group position={[0, 0.66, 0]}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.25, 0.31, 0.56, 24]} />
        <Mat c={K.hoodie} r={0.9} />
      </mesh>
      <mesh position={[0, -0.12, 0.27]} rotation={[-0.15, 0, 0]}>
        <boxGeometry args={[0.3, 0.13, 0.03]} />
        <Mat c="#23242B" r={0.9} />
      </mesh>
      {[-0.06, 0.06].map((x) => (
        <mesh key={x} position={[x, 0.12, 0.27]} rotation={[-0.12, 0, 0]}>
          <cylinderGeometry args={[0.011, 0.011, 0.2, 6]} />
          <Mat c={K.accent} />
        </mesh>
      ))}
    </group>
  );
};

export const Vee3D: React.FC<Props> = ({
  position = [0, 0, 0],
  rotY = 0,
  scale = 1,
  expr = 'neutral',
  body = 'hoodie',
  look = [0, 0],
  armL = 0.18,
  armR = 0.18,
  reachL = 0,
  reachR = 0,
  walk = 0,
  tilt = 0,
  squash = 1,
  bun = 0,
  tint,
  crown = 1,
  alive = false,
  react,
  turn = 0,
  rot = 0,
  bloat = 0,
  shoes = 2,
  cloud = 0,
  shamble = 0,
  skin,
  onHead,
}) => {
  const tint_ = tint ?? (body === 'tree' ? TREE_BARK : WATER);
  const f = useCurrentFrame();
  const blink = f % 101 < 4;
  const breathe = Math.sin(f / 18) * 0.012;
  const zomb = body === 'zombie';
  const skin_ = skin ?? (zomb ? zombieSkin(rot) : K.skin);
  // stiff gait: a slower, shorter step and a side-to-side rock
  const gaitT = shamble > 0 ? f / (4.5 + shamble * 3) : f / 4.5;
  const cyc = Math.sin(gaitT) * walk * (1 - shamble * 0.45);
  const rock = Math.sin(gaitT) * 0.09 * shamble * Math.max(walk, 0.35) + Math.sin(f / 23) * 0.03 * shamble;
  const loll = (Math.sin(f / 31) * 0.12 + 0.1) * shamble;
  const bob = Math.abs(Math.sin(gaitT)) * 0.04 * walk;
  // HD acting
  const idle = alive ? 1 : 0;
  const swayZ = (Math.sin(f / 37) * 0.025 + Math.sin(f / 13) * 0.006) * idle + rock;
  const headY = (Math.sin(f / 53 + 1) * 0.12 + Math.sin(f / 21) * 0.03) * idle + turn;
  const headX = Math.sin(f / 41 + 2) * 0.04 * idle;
  const armDrift = Math.sin(f / 29) * 0.06 * idle;
  const rk = react !== undefined && react >= 0 && react < 24 ? react / 24 : -1;
  const rSquash = rk < 0 ? 1 : rk < 0.2 ? 1 - Math.sin((rk / 0.2) * Math.PI) * 0.1 : 1 + Math.sin(((rk - 0.2) / 0.8) * Math.PI * 1.5) * 0.09 * (1 - rk);
  const rHead = rk < 0 ? 0 : Math.sin(rk * Math.PI * 2) * 0.12 * (1 - rk);
  const sq = squash * rSquash;
  const drop = body === 'drop';
  const tree = body === 'tree';
  const shoulderX = body === 'box' ? 0.36 : body === 'retail' ? 0.31 : drop ? 0.33 + 0.12 * bun : tree ? 0.3 : 0.29;
  const shoulderY = body === 'hoodie' || zomb ? 0.88 : drop ? 0.84 - 0.06 * bun : 0.86;
  const sleeve = body === 'hoodie' ? K.hoodie : zomb ? mixHex('#33363C', '#4A4A44', rot * 0.6) : K.ink;
  const armR_ = body === 'hoodie' || zomb ? 0.075 : 0.035;
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={[scale / Math.sqrt(sq), scale * sq, scale / Math.sqrt(sq)]}>
      <group position={[0, bob, 0]} rotation={[0, 0, swayZ]}>
        {/* legs */}
        <Limb from={[-0.12, 0.42, 0]} angle={0} fwd={cyc * 0.5} len={0.24} r={drop || tree ? 0.04 : 0.075} c={drop || tree ? K.ink : zomb ? mixHex(K.pants, '#55574E', rot * 0.5) : K.pants} end={<Shoe />} />
        <Limb from={[0.12, 0.42, 0]} angle={0} fwd={-cyc * 0.5} len={0.24} r={drop || tree ? 0.04 : 0.075} c={drop || tree ? K.ink : zomb ? mixHex(K.pants, '#55574E', rot * 0.5) : K.pants} end={zomb && shoes < 2 ? <BareFoot c={skin_} /> : <Shoe />} />
        <group position={[0, breathe, 0]}>
          <Torso body={body} bun={bun} tint={tint_} zRot={rot} zBloat={bloat} zSkin={skin_} />
          {/* arms */}
          <Limb from={[-shoulderX, shoulderY, 0]} angle={-armL} fwd={reachL - cyc * 0.4 + armDrift} len={0.32} r={armR_} c={sleeve} end={<Hand c={skin_} />} />
          <Limb from={[shoulderX, shoulderY, 0]} angle={armR} fwd={reachR + cyc * 0.4 - armDrift} len={0.32} r={armR_} c={sleeve} end={<Hand c={skin_} />} />
          {/* collar, the signature yellow */}
          <mesh position={[0, 0.97, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.2, 0.075, 12, 28]} />
            <Mat c={K.accent} r={0.6} />
          </mesh>
          {/* head */}
          <group position={[0, HEAD_Y + rHead * 0.3, 0]} rotation={[headX - rHead + loll * 0.6, headY, tilt - swayZ * 0.5 + loll * 0.5]}>
            <mesh castShadow receiveShadow>
              <sphereGeometry args={[HEAD_R, 40, 28]} />
              <Mat c={skin_} r={0.65} />
            </mesh>
            {[-1, 1].map((sx) => (
              <mesh key={sx} position={[sx * 0.41, -0.03, 0]} scale={[0.6, 1, 0.8]}>
                <sphereGeometry args={[0.085, 14, 10]} />
                <Mat c={skin_} r={0.65} />
              </mesh>
            ))}
            {zomb ? <ZombieCheeks rot={rot} /> : null}
            <Hair />
            {tree ? <TreeCrown s={crown} wind={idle} f={f} /> : null}
            <Face expr={expr} blink={blink && cloud < 0.5} look={look} />
            {cloud > 0.01 ? <CloudyEyes o={cloud} /> : null}
            {onHead}
          </group>
        </group>
      </group>
    </group>
  );
};
