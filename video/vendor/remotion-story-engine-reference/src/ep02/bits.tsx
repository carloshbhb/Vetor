import React from 'react';
import { useCurrentFrame } from 'remotion';
import { tw } from '../kit/anim';
import { K } from '../three/look';
import { WATER } from '../three/Vee3D';
import { B, Cloud3D, Cyl, Floor, Mat, Sign } from '../three/env';
import { decal, font, useTex } from '../three/tex';

/*
 * Ep 2 sets and props: sky, ocean, cloud insides, ice, bacteria, soil, space.
 * Every sign uses `Sign` (decal props) and sits 0.05+ units off whatever is behind it.
 */

export type V3 = [number, number, number];

/* ---------- helpers (same as Ep 1) ---------- */

export const lerp3 = (f: number, a: number, b: number, from: V3, to: V3): V3 => [
  tw(f, a, b, from[0], to[0]),
  tw(f, a, b, from[1], to[1]),
  tw(f, a, b, from[2], to[2]),
];

/** Camera dolly over the whole scene length. */
export const dolly = (f: number, d: number, from: V3, to: V3, target: V3, fov = 32, target2?: V3) => ({
  pos: lerp3(f, 0, d, from, to),
  target: target2 ? lerp3(f, 0, d, target, target2) : target,
  fov,
});

/** Deterministic 0..1 hash, so particles never jump between renders. */
export const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/* ---------- water ---------- */

export const Ball: React.FC<{ p: V3; r: number; c?: string; o?: number; e?: number }> = ({ p, r, c = WATER, o = 0.85, e = 0.15 }) => (
  <mesh position={p}>
    <sphereGeometry args={[r, 18, 14]} />
    <meshStandardMaterial color={c} roughness={0.08} transparent opacity={o} emissive={c} emissiveIntensity={e} />
  </mesh>
);

/** One water molecule: oxygen + two hydrogens. heavy = one hydrogen is deuterium (bigger, glowing). */
export const H2O: React.FC<{ p: V3; s?: number; rot?: number; heavy?: boolean }> = ({ p, s = 1, rot = 0, heavy }) => (
  <group position={p} scale={s} rotation={[0, 0, rot]}>
    <mesh castShadow>
      <sphereGeometry args={[0.22, 20, 14]} />
      <Mat c="#D8402F" r={0.4} />
    </mesh>
    {[-1, 1].map((sx, i) => (
      <mesh key={sx} position={[sx * 0.2, -0.16, 0.05]} castShadow>
        <sphereGeometry args={[heavy && i === 1 ? 0.17 : 0.13, 16, 12]} />
        <Mat c="#F3F1EC" r={0.4} e={heavy && i === 1 ? K.accent : undefined} ei={heavy && i === 1 ? 0.9 : 0} />
      </mesh>
    ))}
  </group>
);

/** CO2: carbon + two oxygens in a line. */
export const CO2: React.FC<{ p: V3; s?: number; rot?: number }> = ({ p, s = 1, rot = 0 }) => (
  <group position={p} scale={s} rotation={[0, 0, rot]}>
    <mesh>
      <sphereGeometry args={[0.16, 16, 12]} />
      <Mat c="#2B2C30" r={0.5} />
    </mesh>
    {[-0.27, 0.27].map((x) => (
      <mesh key={x} position={[x, 0, 0]}>
        <sphereGeometry args={[0.14, 16, 12]} />
        <Mat c="#D8402F" r={0.4} />
      </mesh>
    ))}
  </group>
);

/** Low-poly ocean with drifting swells. */
export const Ocean3D: React.FC<{ y?: number; c?: string }> = ({ y = 0, c = '#2F6F93' }) => {
  const f = useCurrentFrame();
  return (
    <group position={[0, y, 0]}>
      <Floor c={c} size={240} />
      {Array.from({ length: 26 }).map((_, i) => {
        const x = (hash(i) - 0.5) * 40;
        const z = -hash(i + 9) * 30 + 6;
        const bob = Math.sin(f / 18 + i) * 0.06;
        return (
          <mesh key={i} position={[x + Math.sin(f / 60 + i) * 0.4, 0.02 + bob, z]} scale={[2.2, 0.18, 0.7]}>
            <icosahedronGeometry args={[0.8, 0]} />
            <Mat c="#3C82A8" r={0.35} flat />
          </mesh>
        );
      })}
    </group>
  );
};

/** Sun: emissive sphere with a soft halo. */
export const Sun3D: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <mesh>
      <sphereGeometry args={[1, 32, 24]} />
      <meshStandardMaterial color="#FFE6A6" emissive="#FFC24A" emissiveIntensity={2.2} />
    </mesh>
    <mesh>
      <sphereGeometry args={[1.25, 32, 24]} />
      <meshBasicMaterial color="#FFB43A" transparent opacity={0.22} depthWrite={false} blending={2} />
    </mesh>
    <pointLight color="#FFD9A0" intensity={20} distance={30} />
  </group>
);

/** Rising vapor wisps (deterministic particles). n = how many, h = column height. */
export const Vapor3D: React.FC<{ p?: V3; n?: number; w?: number; h?: number; speed?: number; c?: string }> = ({ p = [0, 0, 0], n = 40, w = 6, h = 6, speed = 0.02, c = '#E6F2FA' }) => {
  const f = useCurrentFrame();
  return (
    <group position={p}>
      {Array.from({ length: n }).map((_, i) => {
        const u = (hash(i) + f * speed * (0.6 + hash(i + 3))) % 1;
        const x = (hash(i + 1) - 0.5) * w + Math.sin(f / 20 + i) * 0.15;
        const z = (hash(i + 2) - 0.5) * w * 0.6;
        return (
          <mesh key={i} position={[x, u * h, z]}>
            <sphereGeometry args={[0.05 + hash(i + 4) * 0.06, 8, 6]} />
            <meshStandardMaterial color={c} transparent opacity={0.65 * Math.sin(u * Math.PI)} emissive={c} emissiveIntensity={0.3} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Speed lines streaming upward past a falling drop. */
export const SpeedLines: React.FC<{ p?: V3; n?: number; speed?: number; spread?: number; o?: number }> = ({ p = [0, 0, 0], n = 30, speed = 0.4, spread = 5, o = 0.6 }) => {
  const f = useCurrentFrame();
  return (
    <group position={p}>
      {Array.from({ length: n }).map((_, i) => {
        const u = ((hash(i) * 12 + f * speed * (0.7 + hash(i + 5) * 0.6)) % 12) - 6;
        return (
          <mesh key={i} position={[(hash(i + 1) - 0.5) * spread, u, (hash(i + 2) - 0.5) * spread * 0.6 - 1]}>
            <boxGeometry args={[0.02, 0.9 + hash(i + 3), 0.02]} />
            <meshStandardMaterial color="#FFFFFF" transparent opacity={o} emissive="#FFFFFF" emissiveIntensity={0.5} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Other raindrops falling around Vee. */
export const RainField: React.FC<{ p?: V3; n?: number; speed?: number; spread?: number; size?: number }> = ({ p = [0, 0, 0], n = 40, speed = 0.18, spread = 12, size = 0.06 }) => {
  const f = useCurrentFrame();
  return (
    <group position={p}>
      {Array.from({ length: n }).map((_, i) => {
        const u = 8 - ((hash(i) * 16 + f * speed * (0.8 + hash(i + 7) * 0.4)) % 16);
        return <Ball key={i} p={[(hash(i + 1) - 0.5) * spread, u, (hash(i + 2) - 0.5) * spread * 0.6 - 2]} r={size * (0.7 + hash(i + 4) * 0.6)} />;
      })}
    </group>
  );
};

/** Big fluffy cumulus made of several Cloud3D puffs. */
export const BigCloud: React.FC<{ p?: V3; s?: number; dark?: boolean }> = ({ p = [0, 0, 0], s = 1, dark }) => (
  <group position={p} scale={s}>
    {[
      [0, 0, 0, 2.2],
      [2.6, -0.4, 0.6, 1.7],
      [-2.7, -0.5, 0.2, 1.8],
      [0.8, 1.4, -0.4, 1.7],
      [-1.4, 1.0, 0.4, 1.4],
      [1.6, 0.4, 1.4, 1.3],
    ].map(([x, y, z, r], i) => (
      <mesh key={i} position={[x, y, z]}>
        <icosahedronGeometry args={[r, 1]} />
        <Mat c={dark ? '#9AA2AD' : '#FFFFFF'} r={1} flat />
      </mesh>
    ))}
    <mesh position={[0, -1.2, 0.4]} scale={[1, 0.25, 0.7]}>
      <icosahedronGeometry args={[3.6, 1]} />
      <Mat c={dark ? '#8D95A0' : '#F1F3F6'} r={1} flat />
    </mesh>
  </group>
);

/** Inside-a-cloud droplet haze around the camera. */
export const DropletHaze: React.FC<{ n?: number; spread?: number; r?: number; shrink?: number }> = ({ n = 120, spread = 10, r = 0.05, shrink = 0 }) => {
  const f = useCurrentFrame();
  return (
    <group>
      {Array.from({ length: n }).map((_, i) => (
        <Ball
          key={i}
          p={[(hash(i) - 0.5) * spread, (hash(i + 1) - 0.2) * spread * 0.5 + Math.sin(f / 40 + i) * 0.05, (hash(i + 2) - 0.7) * spread]}
          r={Math.max(0.005, r * (0.6 + hash(i + 3) * 0.8) * (1 - shrink))}
          c="#DCEBF5"
          o={0.75}
          e={0.3}
        />
      ))}
    </group>
  );
};

/* ---------- specks and seeds ---------- */

export const SaltCrystal: React.FC<{ p: V3; s?: number; rot?: number }> = ({ p, s = 1, rot = 0.5 }) => (
  <group position={p} scale={s} rotation={[0.4, rot, 0.2]}>
    <B s={[0.5, 0.5, 0.5]} c="#F4F6F7" r={0.25} />
    <B p={[0.18, 0.16, 0.18]} s={[0.22, 0.22, 0.22]} c="#FFFFFF" r={0.2} />
  </group>
);

export const DustSpeck: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <mesh position={p} scale={s}>
    <dodecahedronGeometry args={[0.25, 0]} />
    <Mat c="#8A6E55" flat />
  </mesh>
);

export const SmokePuff: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    {[
      [0, 0, 0, 0.3],
      [0.25, 0.1, 0, 0.22],
      [-0.2, 0.15, 0.05, 0.2],
    ].map(([x, y, z, r], i) => (
      <mesh key={i} position={[x, y, z]}>
        <icosahedronGeometry args={[r, 1]} />
        <Mat c="#55585E" r={1} flat />
      </mesh>
    ))}
  </group>
);

/** Rod-shaped bacterium with a little tail. glow for "alive" moments. */
export const Bacterium3D: React.FC<{ p: V3; s?: number; rot?: number; c?: string; glow?: number }> = ({ p, s = 1, rot = 0.3, c = '#8CC56B', glow = 0 }) => {
  const f = useCurrentFrame();
  return (
    <group position={p} scale={s} rotation={[0, 0, rot]}>
      <mesh castShadow>
        <capsuleGeometry args={[0.18, 0.5, 8, 16]} />
        <Mat c={c} r={0.5} e={c} ei={glow} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[Math.sin(f / 5 + i) * 0.05, -0.48 - i * 0.12, 0]}>
          <sphereGeometry args={[0.035, 8, 6]} />
          <Mat c={c} />
        </mesh>
      ))}
      {[-0.07, 0.07].map((x) => (
        <mesh key={x} position={[x, 0.15, 0.17]}>
          <sphereGeometry args={[0.025, 8, 6]} />
          <Mat c={K.ink} />
        </mesh>
      ))}
    </group>
  );
};

export const Tomato3D: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <mesh castShadow scale={[1, 0.85, 1]}>
      <sphereGeometry args={[0.5, 24, 16]} />
      <Mat c="#D8402F" r={0.35} />
    </mesh>
    {[0, 1, 2, 3, 4].map((i) => (
      <B key={i} p={[Math.cos((i / 5) * Math.PI * 2) * 0.12, 0.43, Math.sin((i / 5) * Math.PI * 2) * 0.12]} s={[0.2, 0.03, 0.06]} rot={[0, -(i / 5) * Math.PI * 2, 0]} c="#4E9A54" />
    ))}
  </group>
);

export const Bean3D: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s} rotation={[0, 0, 0.9]}>
    <mesh castShadow>
      <capsuleGeometry args={[0.13, 0.7, 8, 14]} />
      <Mat c="#6FAF4F" r={0.5} />
    </mesh>
  </group>
);

/* ---------- ice ---------- */

/** Hexagonal ice crystal (a plate). */
export const IceCrystal: React.FC<{ p: V3; s?: number; spin?: number }> = ({ p, s = 1, spin = 0 }) => (
  <group position={p} scale={s} rotation={[Math.PI / 2 - 0.3, 0, spin]}>
    <mesh castShadow>
      <cylinderGeometry args={[0.5, 0.5, 0.12, 6]} />
      <meshStandardMaterial color="#DDF3FF" roughness={0.05} transparent opacity={0.85} emissive="#BFE6FF" emissiveIntensity={0.35} flatShading />
    </mesh>
  </group>
);

/** Six-armed snowflake in the XY plane. grow 0..1 extends the arms. */
export const Snowflake3D: React.FC<{ p: V3; s?: number; spin?: number; grow?: number }> = ({ p, s = 1, spin = 0, grow = 1 }) => {
  const g = Math.max(0.02, grow);
  return (
    <group position={p} scale={s} rotation={[0, 0, spin]}>
      {Array.from({ length: 6 }).map((_, i) => (
        <group key={i} rotation={[0, 0, (i / 6) * Math.PI * 2]}>
          <mesh position={[0, 0.6 * g, 0]}>
            <boxGeometry args={[0.07, 1.2 * g, 0.04]} />
            <meshStandardMaterial color="#F4FBFF" emissive="#CFEFFF" emissiveIntensity={0.5} roughness={0.2} />
          </mesh>
          {[0.45, 0.8].map((y, k) => (
            <group key={y} position={[0, y * g, 0]}>
              {[-1, 1].map((sd) => (
                <mesh key={sd} position={[sd * 0.1 * g, 0.08 * g, 0]} rotation={[0, 0, -sd * 0.8]}>
                  <boxGeometry args={[0.05, (k ? 0.22 : 0.32) * g, 0.03]} />
                  <meshStandardMaterial color="#F4FBFF" emissive="#CFEFFF" emissiveIntensity={0.5} roughness={0.2} />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      ))}
      <mesh>
        <cylinderGeometry args={[0.16, 0.16, 0.05, 6]} />
        <meshStandardMaterial color="#F4FBFF" emissive="#CFEFFF" emissiveIntensity={0.5} />
      </mesh>
    </group>
  );
};

/** Horizontal see-through layer marking the freezing level. */
export const FreezeLine: React.FC<{ y: number; w?: number; label?: string }> = ({ y, w = 30, label = '0°C' }) => (
  <group position={[0, y, 0]}>
    <mesh rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[w, w * 0.6]} />
      <meshStandardMaterial color="#BFE6FF" transparent opacity={0.16} depthWrite={false} side={2} />
    </mesh>
    <Sign p={[-3.2, 0.32, 1.2]} w={1.3} h={0.5} text={label} bg="#1E3A52" fg="#DDF3FF" glow={0.6} />
  </group>
);

/* ---------- drop shapes ---------- */

/** The cartoon teardrop everyone draws (for crossing out). */
export const Teardrop3D: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <mesh castShadow>
      <sphereGeometry args={[0.5, 32, 24]} />
      <meshStandardMaterial color={WATER} roughness={0.08} transparent opacity={0.85} />
    </mesh>
    <mesh position={[0, 0.58, 0]} castShadow>
      <coneGeometry args={[0.47, 0.8, 32]} />
      <meshStandardMaterial color={WATER} roughness={0.08} transparent opacity={0.85} />
    </mesh>
  </group>
);

/** Red X made of two bars. */
export const RedX: React.FC<{ p: V3; s?: number; o?: number }> = ({ p, s = 1, o = 1 }) => (
  <group position={p} scale={s * o + 0.001}>
    {[0.78, -0.78].map((r) => (
      <B key={r} s={[0.18, 1.6, 0.1]} rot={[0, 0, r]} c={K.red} e={K.red} ei={0.4} cast={false} />
    ))}
  </group>
);

/** The thin water "bag" a big drop balloons into right before it pops. grow 0..1. */
export const WaterBag: React.FC<{ p: V3; grow: number }> = ({ p, grow }) =>
  grow > 0.01 ? (
    <mesh position={p} scale={[0.9 + grow * 0.9, 0.35 + grow * 0.35, 0.9 + grow * 0.9]}>
      <sphereGeometry args={[0.6, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
      <meshStandardMaterial color={WATER} roughness={0.05} transparent opacity={0.45} side={2} depthWrite={false} />
    </mesh>
  ) : null;

/** Burst of small drops flying out from a point. t 0..1. */
export const Burst: React.FC<{ p: V3; t: number; n?: number; dist?: number; r?: number; c?: string }> = ({ p, t, n = 9, dist = 1.6, r = 0.12, c = WATER }) =>
  t > 0 && t < 1 ? (
    <group position={p}>
      {Array.from({ length: n }).map((_, i) => {
        const a = (i / n) * Math.PI * 2 + hash(i) * 0.5;
        const up = (hash(i + 3) - 0.3) * 1.2;
        return <Ball key={i} p={[Math.cos(a) * dist * t, up * t - t * t * 0.6, Math.sin(a) * dist * t * 0.6]} r={r * (0.6 + hash(i + 1) * 0.6)} c={c} />;
      })}
    </group>
  ) : null;

/** Gray virga streaks hanging under a cloud and fading out. */
export const Virga: React.FC<{ p: V3; n?: number; len?: number }> = ({ p, n = 14, len = 5 }) => {
  const f = useCurrentFrame();
  return (
    <group position={p}>
      {Array.from({ length: n }).map((_, i) => (
        <group key={i} position={[(i - n / 2) * 0.55 + hash(i) * 0.3, 0, (hash(i + 2) - 0.5) * 1.5]} rotation={[0, 0, 0.12]}>
          {Array.from({ length: 6 }).map((__, k) => (
            <mesh key={k} position={[0, -k * (len / 6) - Math.sin(f / 30 + i) * 0.1, 0]}>
              <boxGeometry args={[0.12 - k * 0.012, len / 6, 0.05]} />
              <meshStandardMaterial color="#8C95A3" transparent opacity={0.55 * (1 - k / 6)} depthWrite={false} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
};

/** Up and down arrows (air drag vs gravity). */
export const Arrow3D: React.FC<{ p: V3; dir?: 1 | -1; len?: number; c?: string; s?: number }> = ({ p, dir = 1, len = 1.6, c = K.accent, s = 1 }) => (
  <group position={p} scale={s} rotation={[0, 0, dir > 0 ? 0 : Math.PI]}>
    <Cyl p={[0, len / 2, 0]} r={0.07} h={len} c={c} />
    <mesh position={[0, len + 0.18, 0]} castShadow>
      <coneGeometry args={[0.2, 0.4, 16]} />
      <Mat c={c} />
    </mesh>
  </group>
);

/* ---------- ground ---------- */

/** Dry cracked field. dark = after rain soaks in. */
export const DryField: React.FC<{ wet?: number }> = ({ wet = 0 }) => (
  <group>
    <Floor c={wet > 0.5 ? '#6E5440' : '#B08D63'} size={200} />
    {Array.from({ length: 34 }).map((_, i) => (
      <B
        key={i}
        p={[(hash(i) - 0.5) * 24, 0.012, (hash(i + 1) - 0.6) * 18]}
        s={[1.2 + hash(i + 2) * 2.4, 0.01, 0.05]}
        rot={[0, hash(i + 3) * Math.PI, 0]}
        c="#6D5338"
        cast={false}
      />
    ))}
    {Array.from({ length: 10 }).map((_, i) => (
      <group key={i} position={[(hash(i + 20) - 0.5) * 22, 0, -3 - hash(i + 21) * 12]}>
        <mesh position={[0, 0.25, 0]} rotation={[0, 0, 0.2]}>
          <coneGeometry args={[0.06, 0.5, 5]} />
          <Mat c="#9C8A4E" />
        </mesh>
        <mesh position={[0.1, 0.2, 0]} rotation={[0, 0, -0.3]}>
          <coneGeometry args={[0.05, 0.4, 5]} />
          <Mat c="#A8955A" />
        </mesh>
      </group>
    ))}
  </group>
);

/** Soil cross-section block: topsoil, subsoil, groundwater band. */
/** Soil cross-section block. Its top sits 0.03 above y = 0 so it never z-fights with a floor at 0. */
export const SoilSlice: React.FC<{ p?: V3; w?: number; water?: number }> = ({ p = [0, 0, 0], w = 10, water = 1 }) => (
  <group position={p}>
    <B p={[0, -0.585, 0]} s={[w, 1.23, 3]} c="#6E5440" />
    <B p={[0, -2.2, 0]} s={[w, 2, 3]} c="#5A4535" />
    <B p={[0, -4.2, 0]} s={[w, 2, 3]} c="#3F4A57" />
    {water > 0.01 ? <B p={[0, -4.2, 0]} s={[w * water, 1.6, 3.08]} c="#3E7FA8" t={0.75} cast={false} /> : null}
    {Array.from({ length: 16 }).map((_, i) => (
      <mesh key={i} position={[(hash(i) - 0.5) * w * 0.9, -0.3 - hash(i + 1) * 2.8, 1.52]}>
        <dodecahedronGeometry args={[0.08 + hash(i + 2) * 0.12, 0]} />
        <Mat c="#8A7660" flat />
      </mesh>
    ))}
  </group>
);

/**
 * Ground for soil cut-away shots: the floor only starts behind the soil slice (back edge at z = backZ),
 * so the camera can see the slice's front face and everything underground. Dressed so it isn't barren.
 */
export const CutawayYard: React.FC<{ backZ?: number; c?: string; dry?: boolean }> = ({ backZ = -2.5, c = '#C79A6A', dry = true }) => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, backZ - 60]} receiveShadow>
      <planeGeometry args={[240, 120]} />
      <Mat c={c} r={0.95} />
    </mesh>
    {/* grass tufts and small rocks along the top of the slice and behind it */}
    {Array.from({ length: 26 }).map((_, i) => {
      const x = (hash(i + 40) - 0.5) * 18;
      const z = i < 10 ? backZ + 0.3 + hash(i + 41) * 2.6 : backZ - 0.5 - hash(i + 41) * 10;
      return (
        <group key={i} position={[x, 0.03, z]} rotation={[0, hash(i + 42) * 6, 0]}>
          {[0, 1, 2].map((k) => (
            <mesh key={k} position={[(k - 1) * 0.07, 0.16, 0]} rotation={[0, 0, (k - 1) * 0.35]}>
              <coneGeometry args={[0.04, 0.34 + hash(i + k) * 0.2, 5]} />
              <Mat c={dry ? (k % 2 ? '#A8955A' : '#9C8A4E') : '#5FA048'} />
            </mesh>
          ))}
        </group>
      );
    })}
    {Array.from({ length: 9 }).map((_, i) => (
      <mesh key={i} position={[(hash(i + 60) - 0.5) * 16, 0.12, backZ - 1 - hash(i + 61) * 8]} scale={[1, 0.6, 1]} castShadow>
        <dodecahedronGeometry args={[0.22 + hash(i + 62) * 0.25, 0]} />
        <Mat c="#8A7660" flat />
      </mesh>
    ))}
    {/* bushes, trees, a fence and far hills so the horizon has depth */}
    {[[-6.5, -6], [7, -8], [-2, -14], [10, -16]].map(([x, z], i) => (
      <group key={i} position={[x, 0, backZ + z]} scale={1.1 + hash(i + 70) * 0.6}>
        <mesh position={[0, 1, 0]} castShadow>
          <cylinderGeometry args={[0.12, 0.16, 2, 8]} />
          <Mat c="#6B4A32" />
        </mesh>
        <mesh position={[0, 2.5, 0]} castShadow>
          <icosahedronGeometry args={[1.1, 0]} />
          <Mat c={dry ? '#7C8A4A' : '#557E45'} flat />
        </mesh>
      </group>
    ))}
    {[[-3.5, -3], [4.2, -4], [1.2, -7]].map(([x, z], i) => (
      <mesh key={i} position={[x, 0.35, backZ + z]} scale={[1.3, 0.8, 1]} castShadow>
        <icosahedronGeometry args={[0.55, 0]} />
        <Mat c={dry ? '#8D9150' : '#5E8F4A'} flat />
      </mesh>
    ))}
    {Array.from({ length: 12 }).map((_, i) => (
      <group key={i} position={[-8 + i * 1.5, 0, backZ - 4.5]}>
        <B p={[0, 0.45, 0]} s={[0.1, 0.9, 0.1]} c="#7A5A3E" />
        {i < 11 ? <B p={[0.75, 0.6, 0]} s={[1.5, 0.08, 0.05]} c="#8A6A4A" /> : null}
      </group>
    ))}
    {[[-30, -45, 9], [-8, -55, 12], [18, -48, 10], [40, -60, 14]].map(([x, z, r], i) => (
      <mesh key={i} position={[x, 0, backZ + z]} scale={[1.6, 0.45, 1]}>
        <sphereGeometry args={[r, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <Mat c={i % 2 ? '#B58E62' : '#A9845A'} flat />
      </mesh>
    ))}
  </group>
);

export const Plant3D: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <Cyl p={[0, 0.6, 0]} r={0.05} h={1.2} c="#4E8A3C" seg={8} />
    {[0.4, 0.7, 1.0].map((y, i) => (
      <mesh key={y} position={[(i % 2 ? 1 : -1) * 0.22, y, 0]} rotation={[0, 0, (i % 2 ? -1 : 1) * 0.9]} scale={[1, 0.35, 0.6]}>
        <sphereGeometry args={[0.28, 12, 8]} />
        <Mat c="#5FA048" />
      </mesh>
    ))}
  </group>
);

export const River3D: React.FC<{ p?: V3; len?: number }> = ({ p = [0, 0, 0], len = 30 }) => {
  const f = useCurrentFrame();
  return (
    <group position={p}>
      <B p={[0, 0.02, 0]} s={[len, 0.02, 2.4]} c="#3E7FA8" cast={false} r={0.2} />
      {Array.from({ length: 12 }).map((_, i) => (
        <B key={i} p={[((i * 2.6 + f * 0.04) % len) - len / 2, 0.04, (hash(i) - 0.5) * 1.6]} s={[0.8, 0.01, 0.06]} c="#9CCBE6" cast={false} />
      ))}
    </group>
  );
};

/** Picnic blanket with two people under the big cloud. */
export const Picnic: React.FC<{ p?: V3 }> = ({ p = [0, 0, 0] }) => {
  const tex = useTex(
    256,
    256,
    (ctx, W, H) => {
      for (let y = 0; y < 8; y++)
        for (let x = 0; x < 8; x++) {
          ctx.fillStyle = (x + y) % 2 ? '#F7F5F0' : '#D8402F';
          ctx.fillRect((x * W) / 8, (y * H) / 8, W / 8, H / 8);
        }
    },
    ['picnic'],
  );
  return (
    <group position={p}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} receiveShadow>
        <planeGeometry args={[2.4, 2.4]} />
        <meshStandardMaterial map={tex} roughness={0.9} {...decal} />
      </mesh>
      <B p={[0.4, 0.2, 0.2]} s={[0.6, 0.4, 0.4]} c="#A9774E" />
    </group>
  );
};

/** Teacup with optional steam. */
export const Teacup3D: React.FC<{ p: V3; steam: number }> = ({ p, steam }) => (
  <group position={p}>
    <Cyl p={[0, 0.25, 0]} r={0.32} r2={0.4} h={0.5} c="#F3F1EC" />
    <Cyl p={[0, 0.49, 0]} r={0.36} h={0.02} c="#8A4E2A" />
    <mesh position={[0.45, 0.28, 0]} rotation={[0, 0, Math.PI / 2]}>
      <torusGeometry args={[0.12, 0.035, 8, 16]} />
      <Mat c="#F3F1EC" />
    </mesh>
    <Cyl p={[0, 0.02, 0]} r={0.6} h={0.04} c="#F3F1EC" />
    {steam > 0.01 ? <Vapor3D p={[0, 0.55, 0]} n={Math.round(24 * steam)} w={0.7} h={1.6} speed={0.012} c="#FFFFFF" /> : null}
  </group>
);

export const Lighter3D: React.FC<{ p: V3; lit: boolean }> = ({ p, lit }) => (
  <group position={p}>
    <B p={[0, 0.3, 0]} s={[0.22, 0.6, 0.12]} c="#C94A3A" />
    <B p={[0, 0.64, 0]} s={[0.2, 0.08, 0.1]} c="#B8BEC6" m={0.6} r={0.3} />
    {lit ? (
      <mesh position={[0, 0.82, 0]}>
        <coneGeometry args={[0.06, 0.24, 12]} />
        <meshStandardMaterial color="#FFC24A" emissive="#FF9A2A" emissiveIntensity={2} />
      </mesh>
    ) : null}
  </group>
);

/** Clock face with a spinning hand. speed in rad/frame. */
export const Clock3D: React.FC<{ p: V3; s?: number; speed?: number; c?: string }> = ({ p, s = 1, speed = 0.05, c = K.cream }) => {
  const f = useCurrentFrame();
  return (
    <group position={p} scale={s}>
      <Cyl r={0.6} h={0.1} c={c} rot={[Math.PI / 2, 0, 0]} />
      <mesh position={[0, 0, 0.07]} rotation={[0, 0, -f * speed]}>
        <boxGeometry args={[0.05, 0.9, 0.02]} />
        <Mat c={K.ink} />
      </mesh>
      <mesh position={[0, 0, 0.08]} rotation={[0, 0, -f * speed * 0.08]}>
        <boxGeometry args={[0.07, 0.55, 0.02]} />
        <Mat c={K.ink} />
      </mesh>
    </group>
  );
};

/** Jar candle with a label. */
export const Candle3D: React.FC<{ p: V3; label?: string }> = ({ p, label = 'RAIN' }) => {
  const f = useCurrentFrame();
  return (
    <group position={p}>
      <Cyl p={[0, 0.5, 0]} r={0.45} h={1} c="#C9D9E6" />
      <Cyl p={[0, 1.0, 0]} r={0.42} h={0.03} c="#F3F1EC" />
      <mesh position={[0, 1.18 + Math.sin(f / 3) * 0.01, 0]}>
        <coneGeometry args={[0.06, 0.26, 12]} />
        <meshStandardMaterial color="#FFC24A" emissive="#FF9A2A" emissiveIntensity={2} />
      </mesh>
      <pointLight position={[0, 1.4, 0.4]} color="#FFC27A" intensity={3} distance={4} />
      <Sign p={[0, 0.5, 0.51]} w={0.6} h={0.3} text={label} bg="#F3E9D2" fg="#141414" />
    </group>
  );
};

/** Drinking glass, see-through, with water inside. */
export const Glass3D: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <mesh position={[0, 0.6, 0]}>
      <cylinderGeometry args={[0.55, 0.45, 1.2, 32, 1, true]} />
      <meshStandardMaterial color="#E8F4FA" roughness={0.05} transparent opacity={0.3} side={2} depthWrite={false} />
    </mesh>
    <mesh position={[0, 0.42, 0]}>
      <cylinderGeometry args={[0.5, 0.44, 0.8, 32]} />
      <meshStandardMaterial color={WATER} roughness={0.05} transparent opacity={0.5} depthWrite={false} />
    </mesh>
  </group>
);

/** Low-poly mountains (for "mountains that wore away"). o fades them. */
export const Mountains: React.FC<{ p?: V3; o?: number }> = ({ p = [0, 0, 0], o = 1 }) => (
  <group position={p}>
    {[
      [-8, 0, -12, 5, 7],
      [-2, 0, -16, 7, 10],
      [5, 0, -13, 5.5, 8],
      [11, 0, -17, 6, 9],
    ].map(([x, y, z, r, h], i) => (
      <mesh key={i} position={[x, y + h / 2, z]}>
        <coneGeometry args={[r, h, 6]} />
        <meshStandardMaterial color={i % 2 ? '#6C7480' : '#7B828C'} flatShading transparent opacity={o} />
      </mesh>
    ))}
  </group>
);

/* ---------- space ---------- */

export const Stars: React.FC<{ n?: number; r?: number }> = ({ n = 220, r = 60 }) => (
  <group>
    {Array.from({ length: n }).map((_, i) => {
      const th = hash(i) * Math.PI * 2;
      const ph = Math.acos(2 * hash(i + 1) - 1);
      return (
        <mesh key={i} position={[r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) * 0.7 + 4, -Math.abs(r * Math.sin(ph) * Math.sin(th))]}>
          <sphereGeometry args={[0.08 + hash(i + 2) * 0.12, 6, 4]} />
          <meshStandardMaterial color="#FFFFFF" emissive="#FFFFFF" emissiveIntensity={1.5} />
        </mesh>
      );
    })}
  </group>
);

/** Cold interstellar cloud of gas and ice. collapse 0..1 shrinks it toward the center. */
export const MolecularCloud: React.FC<{ p?: V3; s?: number; collapse?: number }> = ({ p = [0, 0, 0], s = 1, collapse = 0 }) => {
  const f = useCurrentFrame();
  const k = 1 - collapse * 0.85;
  return (
    <group position={p} scale={s}>
      {Array.from({ length: 40 }).map((_, i) => {
        const a = hash(i) * Math.PI * 2 + f * 0.002 * (1 + collapse * 6);
        const d = (1.5 + hash(i + 1) * 4) * k;
        return (
          <mesh key={i} position={[Math.cos(a) * d, (hash(i + 2) - 0.5) * 2.5 * k, Math.sin(a) * d * 0.6]}>
            <icosahedronGeometry args={[0.7 + hash(i + 3) * 0.9, 1]} />
            <meshStandardMaterial color={i % 3 ? '#5B4E8C' : '#3E5C8C'} emissive="#4A3E7A" emissiveIntensity={0.35} transparent opacity={0.35} flatShading depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Planet-forming disk around a young star. */
export const Disk3D: React.FC<{ p?: V3; s?: number }> = ({ p = [0, 0, 0], s = 1 }) => {
  const f = useCurrentFrame();
  return (
    <group position={p} scale={s} rotation={[1.2, 0, 0.2]}>
      {[1.6, 2.4, 3.2, 4].map((r, i) => (
        <mesh key={r} rotation={[0, 0, f * 0.004 * (4 - i)]}>
          <torusGeometry args={[r, 0.18 + i * 0.05, 8, 64]} />
          <meshStandardMaterial color={i % 2 ? '#C79A5A' : '#9C6E45'} emissive="#7A4E2A" emissiveIntensity={0.3} transparent opacity={0.8} />
        </mesh>
      ))}
    </group>
  );
};

/** Continents: clusters of round caps of a slightly larger sphere, so land lies flat on the surface. */
const CONTINENTS: [number, number, number][][] = [
  // each blob: [theta (around), phi (down from north pole), angular radius]
  [[0.6, 0.9, 0.32], [0.9, 1.15, 0.26], [0.75, 1.45, 0.2], [0.45, 0.7, 0.22]],
  [[1.0, 1.85, 0.24], [1.15, 2.1, 0.2], [0.95, 2.3, 0.14]],
  [[2.6, 0.85, 0.3], [3.0, 0.95, 0.26], [3.4, 0.8, 0.22], [2.85, 1.25, 0.2]],
  [[2.9, 1.65, 0.26], [3.05, 1.95, 0.22], [2.75, 1.85, 0.18]],
  [[4.6, 1.0, 0.2], [4.85, 1.3, 0.16]],
  [[5.4, 2.1, 0.22], [5.65, 2.25, 0.16]],
];
export const Earth3D: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => {
  const f = useCurrentFrame();
  return (
    <group position={p} scale={s} rotation={[0.3, f * 0.005, 0]}>
      <mesh>
        <sphereGeometry args={[1, 48, 32]} />
        <Mat c="#2F6F93" r={0.5} />
      </mesh>
      {CONTINENTS.flatMap((blobs, ci) =>
        blobs.map(([th, ph, r], k) => (
          <group key={`${ci}-${k}`} rotation={[0, th, 0]}>
            <mesh rotation={[ph, 0, 0]}>
              <sphereGeometry args={[1.005 + k * 0.001, 32, 6, 0, Math.PI * 2, 0, r]} />
              <Mat c={ci % 2 ? '#6B9A52' : '#5E8A4A'} r={0.8} />
            </mesh>
          </group>
        )),
      )}
      {/* polar ice caps */}
      {[0, Math.PI].map((ph) => (
        <mesh key={ph} rotation={[ph, 0, 0]}>
          <sphereGeometry args={[1.005, 32, 6, 0, Math.PI * 2, 0, 0.32]} />
          <Mat c="#EEF3F6" r={0.7} />
        </mesh>
      ))}
    </group>
  );
};

/* ---------- flat bits ---------- */

/** Paper card with a title and a few lines (same look as Ep 1's response card). */
export const Card3D: React.FC<{ p: V3; title: string; lines: string[] }> = ({ p, title, lines }) => {
  const tex = useTex(
    1400,
    700,
    (ctx, W, H) => {
      ctx.fillStyle = K.cream;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = K.red;
      ctx.font = font(70);
      ctx.fillText(title, 70, 130);
      ctx.fillStyle = K.ink;
      ctx.font = font(52);
      lines.forEach((l, i) => ctx.fillText(l, 70, 270 + i * 120));
    },
    [title, lines.join('|')],
  );
  return (
    <mesh position={p} castShadow>
      <planeGeometry args={[5.6, 2.8]} />
      <meshStandardMaterial map={tex} roughness={0.8} {...decal} />
    </mesh>
  );
};

/** Sky backdrop: floor far below so shadows don't matter, plus scattered clouds. */
export const SkySet: React.FC<{ floorY?: number; clouds?: boolean; f?: number }> = ({ floorY = -40, clouds = true, f = 0 }) => (
  <group>
    <Floor c="#7FA3BF" y={floorY} size={400} />
    {clouds ? (
      <>
        <Cloud3D p={[-9 + f * 0.01, 2, -14]} s={2.4} />
        <Cloud3D p={[10 - f * 0.008, -3, -18]} s={3} />
        <Cloud3D p={[3, 6, -22]} s={2.2} />
        <Cloud3D p={[-14, -6, -20]} s={2.6} />
      </>
    ) : null}
  </group>
);
