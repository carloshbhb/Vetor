import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useCurrentFrame } from 'remotion';
import * as THREE from 'three';
import { K } from '../three/look';
import { B, Cyl, Floor, Mat, Sign } from '../three/env';
import { hash, V3 } from '../ep02/bits';
import { CloudBank, Glow, Ground, h1, noise2, Particles, Scatter, sway, Water } from '../three/fx';

/*
 * Ep 3 sets and props (HD revision): Devonian swamp, the fungus spire, the first trees, Gus the millipede,
 * the flood, rock layers, deep-time montage pieces, Gilboa village, dam, roadside display, NYC.
 * Big crowds are instanced (one draw call for all trunks, one for all twigs) and sway in the wind.
 * Every sign uses `Sign` (decal props) 0.05+ off its backing; no two solid faces share a plane.
 */

/* ---------- swamp ---------- */

/**
 * Devonian mud flat: noisy mud and moss ground, glassy pools, clumps of early plants and horsetails swaying,
 * rocks, pebbles and fallen twigs. fuzz = density (old scale, 0..160), spread = area size, keep = empty circles.
 */
export const SwampFloor: React.FC<{ fuzz?: number; spread?: number; c?: string; keep?: [number, number, number][]; seed?: number; pools?: boolean }> = ({
  fuzz = 120,
  spread = 26,
  c = '#4E4330',
  keep = [[0, 0, 0.7]],
  seed = 1,
  pools = true,
}) => {
  const dens = fuzz / 120;
  const half = spread * 0.75;
  const area: [number, number, number, number] = [-half, half, -spread * 1.1, spread * 0.4];
  const moss = c === '#4E4330' ? '#5E5A30' : c;
  return (
    <group>
      <Ground a={c} b={moss} seed={seed} hills={2.5} flatR={spread * 0.6} />
      {pools
        ? Array.from({ length: 9 }).map((_, i) => {
            const x = (hash(i + 300) - 0.5) * spread;
            const z = (hash(i + 301) - 0.7) * spread;
            if (keep.some(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) < kr + 1.6)) return null;
            return (
              <mesh key={i} rotation={[-Math.PI / 2, 0, hash(i + 304) * 3]} position={[x, 0.025, z]} scale={[1.6 + hash(i + 302) * 2, 1, 1]}>
                <circleGeometry args={[1 + hash(i + 303) * 1.4, 28]} />
                <meshStandardMaterial color="#3A565C" roughness={0.06} metalness={0.25} />
              </mesh>
            );
          })
        : null}
      {fuzz > 0 ? (
        <>
          <Scatter kind="blade" n={Math.round(1400 * dens)} area={area} seed={seed} keepOut={keep} colors={['#5E8A3A', '#6F9A44', '#4E7A34', '#7AA04A']} scale={[0.5, 1.3]} />
          <Scatter kind="horsetail" n={Math.round(500 * dens)} area={area} seed={seed + 1} keepOut={keep} colors={['#5E8A3A', '#6E8E3E', '#4E7034']} scale={[0.6, 1.5]} />
          <Scatter kind="fern" n={Math.round(160 * dens)} area={area} seed={seed + 2} keepOut={keep} colors={['#4E7A34', '#5E8A3A']} scale={[0.6, 1.2]} />
        </>
      ) : null}
      <Scatter kind="rock" n={Math.round(40 + 30 * dens)} area={area} seed={seed + 3} keepOut={keep} colors={['#6E6658', '#5E574A', '#7A7262']} scale={[0.4, 1.8]} cast />
      <Scatter kind="pebble" n={260} area={area} seed={seed + 4} keepOut={keep} colors={['#6E6658', '#857B6A', '#4E4840']} scale={[0.6, 1.4]} />
      <Scatter kind="twig" n={Math.round(120 * Math.max(0.3, dens))} area={area} seed={seed + 5} keepOut={keep} colors={['#6A5A3A', '#5A4A30', '#7A6A44']} scale={[0.6, 1.6]} />
    </group>
  );
};

/** Jagged mountain silhouette (flat shape facing the camera), base at y = 0, width w. */
const ridgeGeo = (w: number, h: number, seed: number) => {
  const sh = new THREE.Shape();
  sh.moveTo(-w / 2, -2);
  const steps = 60;
  for (let i = 0; i <= steps; i++) {
    const x = -w / 2 + (i / steps) * w;
    const t = i / steps;
    const y = h * (0.35 + noise2(t * 6 + seed, seed) * 0.5 + noise2(t * 18 + seed * 3, 1) * 0.15) * (0.6 + 0.4 * Math.sin(t * Math.PI));
    sh.lineTo(x, y);
  }
  sh.lineTo(w / 2, -2);
  sh.lineTo(-w / 2, -2);
  return new THREE.ShapeGeometry(sh);
};

/** Distant mountains (east): three layered silhouettes, each one hazier than the one in front. */
export const Ridge: React.FC<{ p?: V3; c?: string; s?: number; haze?: string }> = ({ p = [0, 0, -40], c = '#6E6A72', s = 1, haze = '#C9B8A0' }) => {
  const geos = useMemo(() => [0, 1, 2].map((k) => ridgeGeo(170, 16 + k * 5, 3 + k * 7)), []);
  const ca = new THREE.Color(c);
  const hz = new THREE.Color(haze);
  return (
    <group position={p} scale={s}>
      {[2, 1, 0].map((k) => (
        <mesh key={k} geometry={geos[k]} position={[k * 6, 0, -k * 14]} renderOrder={-5 + (2 - k)}>
          <meshBasicMaterial color={ca.clone().lerp(hz, 0.15 + k * 0.28).getStyle()} fog={false} />
        </mesh>
      ))}
    </group>
  );
};

/** The pale fungus spire (Prototaxites): lumpy banded column with lichen patches. h = height. */
export const Spire: React.FC<{ p: V3; h?: number }> = ({ p, h = 6 }) => {
  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.32, 0.44, 1, 20, 24);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const cols = new Float32Array(pos.count * 3);
    const c1 = new THREE.Color('#DCCFB0');
    const c2 = new THREE.Color('#BFAF8C');
    const t = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const a = Math.atan2(z, x);
      const bump = 1 + (noise2(a * 2 + 3, y * 6) - 0.5) * 0.22;
      pos.setX(i, x * bump);
      pos.setZ(i, z * bump);
      const band = 0.5 + 0.5 * Math.sin(y * 40 + noise2(a, y * 3) * 3);
      t.copy(c1).lerp(c2, band * 0.6 + noise2(a * 3, y * 10) * 0.4);
      cols.set([t.r, t.g, t.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <group position={p}>
      <mesh geometry={geo} position={[0, h / 2, 0]} scale={[1, h, 1]} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.95} />
      </mesh>
      <mesh position={[0, h, 0]} castShadow>
        <sphereGeometry args={[0.33, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <Mat c="#E3D8BD" r={0.95} />
      </mesh>
      {/* lichen and moss patches on the shady side */}
      {Array.from({ length: 14 }).map((_, i) => {
        const a = h1(i + 9) * Math.PI * 2;
        const y = 0.3 + h1(i + 30) * h * 0.85;
        const r = 0.4 - (y / h) * 0.08;
        return (
          <mesh key={i} position={[Math.cos(a) * r, y, Math.sin(a) * r]} rotation={[0, -a + Math.PI / 2, 0]} scale={[1, 0.6 + h1(i) * 0.8, 1]}>
            <sphereGeometry args={[0.07 + h1(i + 4) * 0.08, 8, 6]} />
            <Mat c={i % 3 ? '#8E9A5A' : '#A8A26A'} r={1} />
          </mesh>
        );
      })}
      {/* a flared foot sunk in the mud */}
      <mesh position={[0, 0.08, 0]} castShadow>
        <cylinderGeometry args={[0.46, 0.62, 0.16, 20]} />
        <Mat c="#C9BC9A" r={1} />
      </mesh>
    </group>
  );
};

/** One detailed neighbour tree like you (cladoxylopsid): ring of strands, flared foot, swaying twig crown. Not Vee. */
export const TwigTree: React.FC<{ p: V3; h?: number; rotY?: number; lean?: number; c?: string; crown?: boolean; wind?: number }> = ({
  p,
  h = 3.4,
  rotY = 0,
  lean = 0,
  c = '#6F6A3C',
  crown = true,
  wind = 1,
}) => {
  const f = useCurrentFrame();
  const strands = 10;
  return (
    <group position={p} rotation={[0, rotY, lean]}>
      <mesh position={[0, 0.08, 0]} castShadow>
        <cylinderGeometry args={[0.36, 0.52, 0.16, 16]} />
        <Mat c={c} />
      </mesh>
      <mesh position={[0, h / 2, 0]}>
        <cylinderGeometry args={[0.13, 0.24, h, 10]} />
        <Mat c="#3A3424" />
      </mesh>
      {Array.from({ length: strands }).map((_, i) => {
        const a = (i / strands) * Math.PI * 2;
        return (
          <group key={i} rotation={[0, a, 0]}>
            <mesh position={[0, h / 2, 0.2]} rotation={[0.035, 0, 0]} castShadow>
              <capsuleGeometry args={[0.055, h - 0.1, 3, 6]} />
              <Mat c={i % 3 === 1 ? '#5E5A32' : c} />
            </mesh>
          </group>
        );
      })}
      {crown
        ? Array.from({ length: 16 }).map((_, i) => {
            const a = (i / 16) * Math.PI * 2;
            const sw = sway(f, p[0] + i, p[2], 0.12 * wind);
            return (
              <group key={i} position={[0, h, 0]} rotation={[0, a, 0]}>
                <group rotation={[0.45 + (i % 3) * 0.2 + sw, 0, sw * 0.5]}>
                  <mesh position={[0, 0.48, 0]} castShadow>
                    <capsuleGeometry args={[0.03, 0.9, 4, 6]} />
                    <Mat c={i % 2 ? '#5E8F3E' : '#6FA048'} />
                  </mesh>
                  {[0.35, 0.65].map((y) => (
                    <mesh key={y} position={[0.07, y, 0]} rotation={[0, 0, -0.7]}>
                      <capsuleGeometry args={[0.018, 0.22, 3, 4]} />
                      <Mat c="#7DB050" />
                    </mesh>
                  ))}
                </group>
              </group>
            );
          })
        : null}
    </group>
  );
};

/* ribbed trunk geometry for the instanced forest (height 1, base at 0) */
const trunkGeo = () => {
  const g = new THREE.CylinderGeometry(0.15, 0.28, 1, 24, 4);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const a = Math.atan2(z, x);
    const k = 1 + Math.cos(a * 12) * 0.08;
    pos.setX(i, x * k);
    pos.setZ(i, z * k);
  }
  g.translate(0, 0.5, 0);
  g.computeVertexNormals();
  return g;
};
const twigGeo = () => {
  const g = new THREE.CapsuleGeometry(0.03, 0.9, 3, 5);
  g.translate(0, 0.48, 0);
  return g;
};
const footGeo = () => {
  const g = new THREE.CylinderGeometry(0.34, 0.5, 0.16, 14);
  g.translate(0, 0.08, 0);
  return g;
};

/**
 * A crowd of trees like you, instanced (fast even at 200), every crown swaying in the wind.
 * n = how many are up (for growing forests), grow scales heights, keep = empty circles [x, z, r].
 */
export const Forest: React.FC<{ n?: number; spread?: number; z0?: number; grow?: number; c?: string; keep?: [number, number, number][]; seed?: number; wind?: number; crown?: boolean }> = ({
  n = 30,
  spread = 18,
  z0 = -3,
  grow = 1,
  c = '#6F6A3C',
  keep = [],
  seed = 0,
  wind = 1,
  crown = true,
}) => {
  const f = useCurrentFrame();
  const tRef = useRef<THREE.InstancedMesh>(null);
  const fRef = useRef<THREE.InstancedMesh>(null);
  const cRef = useRef<THREE.InstancedMesh>(null);
  const geos = useMemo(() => ({ t: trunkGeo(), tw: twigGeo(), ft: footGeo() }), []);
  const MAX = 220;
  const trees = useMemo(() => {
    const out: { x: number; z: number; h: number; r: number; s: number }[] = [];
    for (let i = 0; i < MAX; i++) {
      const x = (hash(i + 400 + seed * 31) - 0.5) * spread;
      const z = z0 - hash(i + 401 + seed * 31) * spread * 0.7;
      if (Math.abs(x) < 1.6 && z > -3.5 && z0 > -4) continue;
      if (keep.some(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) < kr)) continue;
      out.push({ x, z, h: 2.6 + hash(i + 402 + seed * 31) * 1.8, r: hash(i + 403) * 6, s: 0.85 + hash(i + 404) * 0.35 });
    }
    return out;
  }, [spread, z0, seed, JSON.stringify(keep)]);
  const count = Math.min(n, trees.length);
  const TW = 14;
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    const col = new THREE.Color();
    const tm = tRef.current;
    const fm = fRef.current;
    const cm = cRef.current;
    if (!tm || !fm || !cm) return;
    for (let i = 0; i < count; i++) {
      const t = trees[i];
      const hh = t.h * grow;
      o.position.set(t.x, 0, t.z);
      o.rotation.set(0, t.r, 0);
      o.scale.set(t.s, Math.max(0.001, hh), t.s);
      o.updateMatrix();
      tm.setMatrixAt(i, o.matrix);
      col.set(c).offsetHSL(0, 0, (hash(i + 77) - 0.5) * 0.08);
      tm.setColorAt(i, col);
      o.scale.set(t.s, t.s, t.s);
      o.updateMatrix();
      fm.setMatrixAt(i, o.matrix);
      fm.setColorAt(i, col);
      for (let k = 0; k < TW; k++) {
        const a = (k / TW) * Math.PI * 2 + t.r;
        const sw = sway(f, t.x + k * 0.3, t.z, 0.13 * wind);
        o.position.set(t.x, hh, t.z);
        o.rotation.set(0.45 + (k % 3) * 0.2 + sw, a, sw * 0.5, 'YXZ');
        const cs = crown ? t.s * Math.min(1, grow) : 0.001;
        o.scale.set(cs, cs, cs);
        o.updateMatrix();
        cm.setMatrixAt(i * TW + k, o.matrix);
        col.set(k % 2 ? '#5E8F3E' : '#6FA048').offsetHSL(0, 0, (hash(i * 3 + k) - 0.5) * 0.06);
        cm.setColorAt(i * TW + k, col);
      }
    }
    tm.count = count;
    fm.count = count;
    cm.count = count * TW;
    [tm, fm, cm].forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    });
  });
  return (
    <group>
      <instancedMesh ref={tRef} args={[geos.t, undefined, MAX]} castShadow receiveShadow frustumCulled={false}>
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={fRef} args={[geos.ft, undefined, MAX]} castShadow receiveShadow frustumCulled={false}>
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={cRef} args={[geos.tw, undefined, MAX * TW]} castShadow frustumCulled={false}>
        <meshStandardMaterial roughness={0.8} />
      </instancedMesh>
    </group>
  );
};

/** The rival: Archaeopteris. Solid woody trunk with bark grooves, layered swaying frond branches, optional long roots. */
export const RivalTree: React.FC<{ p: V3; s?: number; roots?: number }> = ({ p, s = 1, roots = 0 }) => {
  const f = useCurrentFrame();
  return (
    <group position={p} scale={s}>
      <mesh position={[0, 2.4, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.42, 4.8, 14]} />
        <Mat c="#5B4130" />
      </mesh>
      {Array.from({ length: 8 }).map((_, i) => (
        <group key={i} rotation={[0, (i / 8) * Math.PI * 2, 0]}>
          <mesh position={[0, 1.6, 0.3]} rotation={[0.04, 0, 0]}>
            <boxGeometry args={[0.05, 3.2, 0.06]} />
            <Mat c="#4A3426" />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.12, 0]} castShadow>
        <cylinderGeometry args={[0.45, 0.7, 0.24, 14]} />
        <Mat c="#4E3828" />
      </mesh>
      {[1.8, 2.5, 3.2, 3.9, 4.5, 5.1].map((y, k) => (
        <group key={y} position={[0, y, 0]} rotation={[0, k * 0.9, 0]}>
          {[0, 1, 2, 3].map((i) => {
            const sw = sway(f, i + k, y, 0.05);
            const len = 1.8 - k * 0.24;
            return (
              <group key={i} rotation={[0, (i * Math.PI) / 2, 0]}>
                <group rotation={[-0.22 + sw, 0, 0]}>
                  <mesh position={[0, 0, len / 2]} castShadow>
                    <boxGeometry args={[0.05, 0.05, len]} />
                    <Mat c="#4A3426" />
                  </mesh>
                  {Array.from({ length: 6 }).map((_, j) => (
                    <mesh key={j} position={[0, 0.02, 0.25 + (j / 6) * len]} rotation={[0, 0, 0]} castShadow>
                      <boxGeometry args={[(0.75 - k * 0.07) * (1 - j * 0.08), 0.025, len / 6.5]} />
                      <Mat c={(k + j) % 2 ? '#3F7A3A' : '#4C8A40'} flat />
                    </mesh>
                  ))}
                </group>
              </group>
            );
          })}
        </group>
      ))}
      <mesh position={[0, 5.5, 0]} castShadow>
        <coneGeometry args={[0.4, 0.8, 8]} />
        <Mat c="#4C8A40" flat />
      </mesh>
      {roots > 0.01
        ? Array.from({ length: 10 }).map((_, i) => {
            const a = (i / 10) * Math.PI * 2 + 0.2;
            const len = (2.5 + hash(i + 420) * 2.5) * roots;
            return (
              <group key={i} rotation={[0, a, 0]}>
                <mesh position={[0, 0.05, len / 2 + 0.3]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                  <capsuleGeometry args={[0.07, len, 4, 6]} />
                  <Mat c="#4A3426" />
                </mesh>
                <group position={[0, 0.04, len * 0.55]} rotation={[0, 0.6, 0]}>
                  <mesh position={[0, 0, len * 0.2]} rotation={[Math.PI / 2, 0, 0]}>
                    <capsuleGeometry args={[0.035, len * 0.4, 3, 5]} />
                    <Mat c="#4A3426" />
                  </mesh>
                </group>
              </group>
            );
          })
        : null}
    </group>
  );
};

/** Gus the millipede: banded glossy segments, legs rippling in waves, twitching antennae. */
export const Millipede: React.FC<{ p: V3; s?: number; rotY?: number; walk?: number; c?: string }> = ({ p, s = 1, rotY = 0, walk = 1, c = '#6B3A26' }) => {
  const f = useCurrentFrame();
  const segs = 16;
  return (
    <group position={p} scale={s} rotation={[0, rotY, 0]}>
      {Array.from({ length: segs }).map((_, i) => {
        const wig = Math.sin(f / 5 - i * 0.55) * 0.035 * walk;
        const bob = Math.abs(Math.sin(f / 4 - i * 0.8)) * 0.008 * walk;
        const r = i === 0 ? 0.078 : 0.068 - Math.max(0, i - 11) * 0.007;
        return (
          <group key={i} position={[-i * 0.1, 0.08 + bob, wig]}>
            <mesh castShadow>
              <sphereGeometry args={[r, 14, 10]} />
              <meshStandardMaterial color={i === 0 ? '#4E2A1C' : i % 2 ? c : '#5A3020'} roughness={0.25} metalness={0.1} />
            </mesh>
            <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <torusGeometry args={[r * 0.98, 0.006, 4, 16]} />
              <Mat c="#C9A26A" r={0.5} />
            </mesh>
            {[-1, 1].map((sd) =>
              [-0.025, 0.025].map((dx) => (
                <mesh key={`${sd}${dx}`} position={[dx, -0.05, sd * 0.07]} rotation={[sd * (0.6 + Math.sin(f / 2.5 + i * 0.9 + dx * 40) * 0.35 * walk), 0, 0]}>
                  <capsuleGeometry args={[0.007, 0.065, 2, 4]} />
                  <Mat c="#2A1A12" />
                </mesh>
              )),
            )}
            {i === 0 ? (
              <>
                {[-0.03, 0.03].map((z) => (
                  <mesh key={z} position={[0.06, 0.03, z]}>
                    <sphereGeometry args={[0.013, 8, 6]} />
                    <Mat c="#FFFFFF" e="#FFFFFF" ei={0.4} />
                  </mesh>
                ))}
                {[-1, 1].map((sd) => (
                  <mesh key={sd} position={[0.11, 0.05, sd * 0.03]} rotation={[sd * 0.4, 0, -0.9 + Math.sin(f / 6 + sd) * 0.25]}>
                    <capsuleGeometry args={[0.005, 0.09, 2, 4]} />
                    <Mat c="#2A1A12" />
                  </mesh>
                ))}
              </>
            ) : null}
          </group>
        );
      })}
    </group>
  );
};

/** A spore drifting down: tiny glowing ball with a soft halo. */
export const Spore: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <mesh>
      <icosahedronGeometry args={[0.08, 2]} />
      <meshStandardMaterial color="#D9B95A" emissive="#C9A23A" emissiveIntensity={0.9} roughness={0.6} />
    </mesh>
    <Glow p={[0, 0, 0]} s={0.4} c="#F2D27A" o={0.35} />
  </group>
);

/* ---------- flood and stone ---------- */

/** Muddy floodwater: animated waves, drifting foam and floating twigs. */
export const FloodWater: React.FC<{ h: number; size?: number; o?: number; rough?: number }> = ({ h, size = 120, o = 0.86, rough = 1 }) => {
  const f = useCurrentFrame();
  if (h <= 0.03) return null;
  return (
    <group>
      <Water y={h} size={Math.min(size, 90)} c="#5E7068" o={o} amp={0.05 * rough} speed={1.4} />
      {Array.from({ length: 40 }).map((_, i) => (
        <mesh key={i} position={[((hash(i + 500) * 24 + f * 0.04 * (0.5 + hash(i))) % 24) - 12, h + 0.06, (hash(i + 501) - 0.6) * 16]} rotation={[-Math.PI / 2, 0, hash(i) * 3]}>
          <circleGeometry args={[0.08 + hash(i + 502) * 0.22, 20]} />
          <meshBasicMaterial color="#C9D0C4" transparent opacity={0.22} depthWrite={false} />
        </mesh>
      ))}
      {Array.from({ length: 14 }).map((_, i) => (
        <mesh key={`t${i}`} position={[((hash(i + 520) * 24 + f * 0.05) % 24) - 12, h + 0.05 + Math.sin(f / 10 + i) * 0.02, (hash(i + 521) - 0.6) * 14]} rotation={[0, hash(i + 522) * 6 + f * 0.003, Math.PI / 2]}>
          <cylinderGeometry args={[0.03, 0.03, 0.6 + hash(i) * 0.8, 5]} />
          <Mat c="#5E5030" />
        </mesh>
      ))}
    </group>
  );
};

/** Rock cross-section: stacked strata with wavy seams, embedded pebbles and shell flecks. */
export const RockLayers: React.FC<{ p?: V3; w?: number; top?: number }> = ({ p = [0, 0, -1.6], w = 14, top = 0 }) => {
  const layers: [string, number][] = [
    ['#C9B48A', 0.8],
    ['#5A5650', 0.5],
    ['#BFA67A', 1.1],
    ['#4A4744', 0.4],
    ['#C4AE84', 1.2],
    ['#5E5A54', 0.6],
    ['#B49C72', 1.4],
  ];
  let y = 0;
  return (
    <group position={p}>
      {layers.map(([c, th], i) => {
        const cy = top - y - th / 2;
        y += th;
        return (
          <group key={i}>
            <B p={[0, cy, 0]} s={[w, th, 2.4]} c={c} />
            {/* seam: a slightly darker wavy strip on the face */}
            {Array.from({ length: 10 }).map((_, j) => (
              <B key={j} p={[(j - 4.5) * (w / 10), cy + th / 2 - 0.03 + Math.sin(j * 1.3 + i) * 0.04, 1.215]} s={[w / 10 + 0.02, 0.05, 0.02]} c={new THREE.Color(c).multiplyScalar(0.8).getStyle()} cast={false} />
            ))}
            {Array.from({ length: 12 }).map((_, j) => (
              <mesh key={`p${j}`} position={[(h1(i * 40 + j) - 0.5) * w * 0.95, cy + (h1(i * 40 + j + 9) - 0.5) * th * 0.7, 1.22]} rotation={[h1(j) * 3, h1(j + 1) * 3, 0]}>
                <dodecahedronGeometry args={[0.03 + h1(i + j * 7) * 0.06, 0]} />
                <Mat c={j % 3 ? '#8E8676' : '#E6DCC6'} flat />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
};

/** Fossil stump block (stone, flared base, ribbed strands, a crust of mineral). */
export const StoneStump: React.FC<{ p: V3; s?: number; rotY?: number }> = ({ p, s = 1, rotY = 0 }) => (
  <group position={p} scale={s} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.42, 0.64, 0.36, 16]} />
      <Mat c="#8E8A80" flat />
    </mesh>
    <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.3, 0.42, 0.56, 16]} />
      <Mat c="#999488" flat />
    </mesh>
    <mesh position={[0, 0.905, 0]}>
      <cylinderGeometry args={[0.27, 0.3, 0.02, 16]} />
      <Mat c="#A8A294" flat />
    </mesh>
    {Array.from({ length: 12 }).map((_, i) => (
      <group key={i} rotation={[0, (i / 12) * Math.PI * 2, 0]}>
        <mesh position={[0, 0.6, 0.345]} rotation={[0.2, 0, 0]}>
          <boxGeometry args={[0.045, 0.56, 0.035]} />
          <Mat c={i % 2 ? '#7E7A70' : '#86817A'} />
        </mesh>
      </group>
    ))}
  </group>
);

/** A fish lying on the forest floor (the Cairo flood clue): armored body, tail fin, eye. */
export const Fish: React.FC<{ p: V3; rotY?: number; s?: number }> = ({ p, rotY = 0, s = 1 }) => (
  <group position={p} rotation={[0, rotY, Math.PI / 2]} scale={s}>
    <mesh scale={[0.55, 0.22, 0.09]}>
      <sphereGeometry args={[0.6, 16, 12]} />
      <meshStandardMaterial color="#7A8A8E" roughness={0.25} metalness={0.3} />
    </mesh>
    <mesh position={[0.2, 0.03, 0.05]}>
      <sphereGeometry args={[0.025, 8, 6]} />
      <Mat c="#111111" r={0.2} />
    </mesh>
    <mesh position={[-0.38, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.3]}>
      <coneGeometry args={[0.14, 0.24, 4]} />
      <Mat c="#6A7A7E" />
    </mesh>
  </group>
);

/* ---------- deep time ---------- */

/** First wings: a flying insect with blurred flapping wings. */
export const Flyer: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => {
  const f = useCurrentFrame();
  const flap = Math.sin(f * 1.6) * 0.7;
  return (
    <group position={p} scale={s}>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.05, 0.6, 4, 8]} />
        <meshStandardMaterial color="#3E5A3A" roughness={0.3} metalness={0.3} />
      </mesh>
      {[-1, 1].map((sd) =>
        [0.08, -0.08].map((x) => (
          <group key={`${sd}${x}`} position={[x, 0.02, sd * 0.02]} rotation={[sd * (0.2 + flap), 0, 0]}>
            <mesh position={[0, 0, sd * 0.32]}>
              <boxGeometry args={[0.14, 0.006, 0.6]} />
              <meshStandardMaterial color="#DDEFF5" transparent opacity={0.45} roughness={0.1} />
            </mesh>
          </group>
        )),
      )}
    </group>
  );
};

/** Long-necked dinosaur (generic, no specific character): smooth body, walking legs, swaying neck and tail. */
export const Dino: React.FC<{ p: V3; s?: number; rotY?: number; walk?: number }> = ({ p, s = 1, rotY = 0, walk = 0.5 }) => {
  const f = useCurrentFrame();
  const step = Math.sin(f / 9) * 0.25 * walk;
  const neck = Math.sin(f / 30) * 0.12;
  const col = '#6E7A5A';
  return (
    <group position={p} scale={s} rotation={[0, rotY, 0]}>
      <mesh position={[0, 1.7, 0]} scale={[1.7, 0.95, 0.85]} castShadow>
        <sphereGeometry args={[0.8, 24, 16]} />
        <meshStandardMaterial color={col} roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.55, 0]} scale={[1.5, 0.6, 0.86]}>
        <sphereGeometry args={[0.8, 24, 16]} />
        <meshStandardMaterial color="#9AA27A" roughness={0.8} />
      </mesh>
      <group position={[1.1, 2, 0]} rotation={[0, 0, -0.75 + neck]}>
        <mesh position={[0, 0.95, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.3, 2, 12]} />
          <meshStandardMaterial color={col} roughness={0.8} />
        </mesh>
        <mesh position={[0.08, 2, 0]} scale={[1.4, 0.8, 0.8]} castShadow>
          <sphereGeometry args={[0.22, 14, 10]} />
          <meshStandardMaterial color={col} roughness={0.8} />
        </mesh>
        <mesh position={[0.2, 2.05, 0.15]}>
          <sphereGeometry args={[0.035, 8, 6]} />
          <Mat c="#111111" r={0.2} />
        </mesh>
      </group>
      <group position={[-1.2, 1.6, 0]} rotation={[0, Math.sin(f / 25) * 0.2, -1.25]}>
        <mesh position={[0, 1, 0]} castShadow>
          <coneGeometry args={[0.32, 2.2, 12]} />
          <meshStandardMaterial color={col} roughness={0.8} />
        </mesh>
      </group>
      {[
        [0.6, 0.35, 1],
        [0.6, -0.35, -1],
        [-0.6, 0.35, -1],
        [-0.6, -0.35, 1],
      ].map(([x, z, ph]) => (
        <group key={`${x}${z}`} position={[x, 1.2, z]} rotation={[0, 0, step * ph]}>
          <mesh position={[0, -0.6, 0]} castShadow>
            <cylinderGeometry args={[0.17, 0.2, 1.2, 10]} />
            <meshStandardMaterial color="#5E6A4C" roughness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

export const Flower3D: React.FC<{ p: V3; s?: number; c?: string }> = ({ p, s = 1, c = '#E8A0B8' }) => {
  const f = useCurrentFrame();
  const sw = sway(f, p[0], p[2], 0.1);
  return (
    <group position={p} scale={s} rotation={[sw, 0, sw * 0.6]}>
      <Cyl p={[0, 0.3, 0]} r={0.025} h={0.6} c="#4E8A3C" seg={6} />
      <mesh position={[0.06, 0.25, 0]} rotation={[0, 0, -0.8]} scale={[1, 0.2, 0.5]}>
        <sphereGeometry args={[0.08, 8, 6]} />
        <Mat c="#5E9A44" />
      </mesh>
      {Array.from({ length: 6 }).map((_, i) => (
        <group key={i} position={[0, 0.62, 0]} rotation={[0, (i / 6) * Math.PI * 2, 0]}>
          <mesh position={[0, 0, 0.12]} rotation={[-0.5, 0, 0]} scale={[0.6, 0.15, 1]}>
            <sphereGeometry args={[0.12, 12, 8]} />
            <Mat c={c} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.64, 0]}>
        <sphereGeometry args={[0.06, 10, 8]} />
        <Mat c={K.accent} />
      </mesh>
    </group>
  );
};

/** Asteroid with a burning trail and glow. */
export const Asteroid: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s} rotation={[0, 0, 0.7]}>
    <mesh>
      <dodecahedronGeometry args={[0.8, 1]} />
      <Mat c="#4A4440" flat e="#FF6A2A" ei={0.5} />
    </mesh>
    <Glow p={[0, 0, 0]} s={4} c="#FF8A3A" o={0.8} />
    {[1.2, 2.2, 3.4, 4.8].map((y, i) => (
      <mesh key={y} position={[0, y, 0]}>
        <coneGeometry args={[0.8 - i * 0.14, 1.6, 12, 1, true]} />
        <meshBasicMaterial color={i < 2 ? '#FFD27A' : '#FF8A3A'} transparent opacity={0.6 - i * 0.12} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    ))}
    <Particles kind="embers" n={60} p={[0, 3, 0]} box={[1.6, 6, 1.6]} speed={2} size={1.6} />
  </group>
);

/** Seed-plant descendants: pine, oak and apple trees, all swaying. */
export const Pine: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => {
  const f = useCurrentFrame();
  const sw = sway(f, p[0], p[2], 0.025);
  return (
    <group position={p} scale={s} rotation={[sw, 0, sw]}>
      <Cyl p={[0, 0.6, 0]} r={0.13} h={1.2} c="#5B4130" seg={8} />
      {[1.1, 1.7, 2.3, 2.85, 3.3].map((y, i) => (
        <mesh key={y} position={[0, y, 0]} rotation={[0, i * 0.7, 0]} castShadow>
          <coneGeometry args={[1.15 - i * 0.2, 1.1, 9]} />
          <Mat c={i % 2 ? '#2F5E3A' : '#376A42'} flat />
        </mesh>
      ))}
    </group>
  );
};
export const Oak: React.FC<{ p: V3; s?: number; apples?: boolean }> = ({ p, s = 1, apples }) => {
  const f = useCurrentFrame();
  const sw = sway(f, p[0], p[2], 0.02);
  return (
    <group position={p} scale={s}>
      <Cyl p={[0, 1, 0]} r={0.2} h={2} c="#5B4130" seg={9} />
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[sd * 0.35, 1.85, 0]} rotation={[0, 0, -sd * 0.7]}>
          <cylinderGeometry args={[0.07, 0.11, 0.9, 6]} />
          <Mat c="#5B4130" />
        </mesh>
      ))}
      <group rotation={[sw, 0, sw]}>
        {[
          [0, 2.7, 0, 1.1],
          [0.8, 2.4, 0.2, 0.8],
          [-0.8, 2.45, -0.1, 0.85],
          [0.2, 3.3, -0.2, 0.8],
          [-0.3, 2.5, 0.7, 0.75],
          [0.3, 2.5, -0.7, 0.75],
        ].map(([x, y, z, r], i) => (
          <mesh key={i} position={[x, y, z]} castShadow>
            <icosahedronGeometry args={[r, 1]} />
            <Mat c={i % 2 ? '#4E8A3C' : '#5A9444'} flat />
          </mesh>
        ))}
        {apples
          ? Array.from({ length: 12 }).map((_, i) => (
              <mesh key={i} position={[Math.cos(i * 0.7) * 1.2, 2.4 + Math.sin(i * 1.3) * 0.7, Math.sin(i * 0.7) * 1.2]}>
                <sphereGeometry args={[0.13, 12, 10]} />
                <meshStandardMaterial color={K.red} roughness={0.3} />
              </mesh>
            ))
          : null}
      </group>
    </group>
  );
};

/* ---------- Gilboa, the dam, the display, NYC ---------- */

/** Rocky creek bank with stumps sticking out (uncovered in 1869). n = how many show. */
export const StumpBank: React.FC<{ n?: number }> = ({ n = 3 }) => (
  <group>
    <B p={[0, 0.6, -2.6]} s={[16, 1.2, 3]} c="#9A8E78" />
    <B p={[0, 1.3, -3.4]} s={[16, 0.3, 1.6]} c="#5E7A44" />
    {/* layered rock face on the bank */}
    {Array.from({ length: 4 }).map((_, i) => (
      <B key={i} p={[0, 0.15 + i * 0.28, -1.08]} s={[16, 0.05, 0.03]} c="#7E7462" cast={false} />
    ))}
    <Scatter kind="blade" n={500} area={[-8, 8, -4.1, -3.0]} y={1.45} seed={21} colors={['#5E8A3A', '#6F9A44', '#7AA04A']} scale={[0.8, 1.6]} />
    <Scatter kind="rock" n={30} area={[-8, 8, -1.0, 1.4]} seed={22} colors={['#8E8270', '#7E7462', '#9A8E78']} scale={[0.5, 1.6]} cast />
    {[
      [-2.2, -1.25],
      [0.2, -1.2],
      [2.5, -1.3],
      [-4.4, -1.25],
      [4.6, -1.2],
    ]
      .slice(0, n)
      .map(([x, z], i) => (
        <StoneStump key={i} p={[x, 0.5, z]} s={0.9} rotY={i} />
      ))}
  </group>
);

/** NYC-style dam: concrete wall with stepped spillway, railing posts and the reservoir behind. */
export const Dam: React.FC<{ p?: V3; water?: number }> = ({ p = [0, 0, -6], water = 1 }) => {
  const f = useCurrentFrame();
  return (
    <group position={p}>
      <B p={[0, 2, 0]} s={[22, 4, 2]} c="#B9B4AA" />
      <B p={[0, 4.1, 0]} s={[22.2, 0.2, 2.2]} c="#A8A39A" />
      {Array.from({ length: 22 }).map((_, i) => (
        <B key={i} p={[-10.5 + i, 4.45, 0.95]} s={[0.08, 0.5, 0.08]} c="#8E8A80" />
      ))}
      {Array.from({ length: 6 }).map((_, i) => (
        <B key={`b${i}`} p={[-10 + i * 4, 2, 1.06]} s={[0.4, 4, 0.1]} c="#A8A39A" />
      ))}
      {[0, 1, 2, 3].map((i) => (
        <B key={i} p={[0, 0.4 + i * 0.9, 1.2 + (3 - i) * 0.35]} s={[8, 0.9, 0.7]} c="#A8A39A" />
      ))}
      {water > 0.01 ? (
        <>
          {/* white water spilling down the steps */}
          {[0, 1, 2, 3].map((i) => (
            <mesh key={`w${i}`} position={[0, 0.88 + i * 0.9, 1.56 + (3 - i) * 0.35]} rotation={[-0.2, 0, 0]}>
              <planeGeometry args={[7.6, 0.4]} />
              <meshStandardMaterial color="#E8F2F5" transparent opacity={0.55 + 0.15 * Math.sin(f / 4 + i)} />
            </mesh>
          ))}
          <group position={[0, 3.6 * water, -30]}>
            <Water y={0} size={56} c="#3E7FA8" o={1} amp={0.04} speed={0.6} seg={40} />
          </group>
        </>
      ) : null}
    </group>
  );
};

/** Quarry pit floor: rock with stone stumps coming out of it, terraced walls. */
export const Quarry: React.FC<{ stumps?: number }> = ({ stumps = 12 }) => (
  <group>
    <Ground a="#A99C84" b="#9A8C74" hills={0} seed={9} />
    {[-9, 9].map((x) =>
      [0, 1, 2].map((k) => <B key={`${x}${k}`} p={[x + Math.sign(x) * k * 0.8, 0.5 + k, -4]} s={[0.8, 1, 18]} c={k % 2 ? '#8E8270' : '#9A8E7A'} />),
    )}
    {[0, 1, 2].map((k) => (
      <B key={k} p={[0, 0.5 + k, -12 - k * 0.8]} s={[20, 1, 0.8]} c={k % 2 ? '#8E8270' : '#9A8E7A'} />
    ))}
    <Scatter kind="rock" n={50} area={[-8, 8, -11, 2]} seed={31} colors={['#8E8270', '#7E7462', '#A89C86']} scale={[0.4, 1.4]} cast />
    {Array.from({ length: stumps }).map((_, i) => (
      <StoneStump key={i} p={[(hash(i + 600) - 0.5) * 14, 0, -1 - hash(i + 601) * 9]} s={0.6 + hash(i + 602) * 0.4} rotY={i} />
    ))}
  </group>
);

/** A 1920s-ish car for the roadside display. */
export const Car3D: React.FC<{ p: V3; rotY?: number; c?: string }> = ({ p, rotY = 0, c = '#B5483A' }) => {
  const f = useCurrentFrame();
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <B p={[0, 0.55, 0]} s={[3.4, 0.6, 1.6]} c={c} r={0.3} m={0.2} />
      <B p={[-0.2, 1.05, 0]} s={[1.8, 0.5, 1.4]} c="#9CC3DE" r={0.05} m={0.4} />
      <B p={[-0.2, 1.33, 0]} s={[1.9, 0.06, 1.46]} c={c} r={0.3} />
      <B p={[1.72, 0.55, 0]} s={[0.06, 0.4, 1.3]} c="#C9C9C9" m={0.8} r={0.2} />
      {[-0.5, 0.5].map((z) => (
        <mesh key={z} position={[1.74, 0.62, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.1, 0.1, 0.04, 12]} />
          <meshStandardMaterial color="#FFF4D0" emissive="#FFE6A0" emissiveIntensity={0.6} />
        </mesh>
      ))}
      {[-1.1, 1.1].map((x) =>
        [-0.8, 0.8].map((z) => (
          <group key={`${x}${z}`} position={[x, 0.3, z]} rotation={[Math.PI / 2, f * -0.3, 0]}>
            <mesh>
              <cylinderGeometry args={[0.3, 0.3, 0.2, 16]} />
              <Mat c="#1B1B1D" />
            </mesh>
            <mesh position={[0, z > 0 ? 0.11 : -0.11, 0]}>
              <cylinderGeometry args={[0.15, 0.15, 0.02, 10]} />
              <Mat c="#BDBDBD" m={0.7} r={0.3} />
            </mesh>
          </group>
        )),
      )}
    </group>
  );
};

/** The 1927 roadside exhibit: cement base, stumps, evergreen semicircle, a big sign. */
export const RoadsideDisplay: React.FC<{ p?: V3; sign?: string; youAt?: number }> = ({ p = [0, 0, 0], sign = 'GILBOA FOSSIL TREES', youAt = -1 }) => (
  <group position={p}>
    <B p={[0, 0.12, 0]} s={[6, 0.24, 1.6]} c="#BDB8AE" />
    <B p={[0, 0.245, 0]} s={[5.8, 0.01, 1.4]} c="#B2ADA2" cast={false} />
    {[-2, -0.7, 0.6, 1.9].map((x, i) =>
      i === youAt ? null : <StoneStump key={x} p={[x, 0.25, 0]} s={0.75 + (i % 2) * 0.15} rotY={i} />,
    )}
    {Array.from({ length: 9 }).map((_, i) => {
      const a = Math.PI * (0.06 + (i / 8) * 0.88);
      return (
        <group key={i} position={[Math.cos(a) * 4.4, 0, -Math.sin(a) * 2.6 - 0.7]}>
          {[0, 1, 2].map((k) => (
            <mesh key={k} position={[0, 0.9 + k * 0.7, 0]} castShadow>
              <coneGeometry args={[0.8 - k * 0.2, 1.2, 9]} />
              <Mat c={k % 2 ? '#2F5E3A' : '#376A42'} flat />
            </mesh>
          ))}
          <Cyl p={[0, 0.25, 0]} r={0.1} h={0.5} c="#5B4130" seg={6} />
        </group>
      );
    })}
    <Scatter kind="blade" n={300} area={[-4, 4, -1.6, -0.9]} seed={41} colors={['#5E8A3A', '#6F9A44']} scale={[0.6, 1.2]} />
    <B p={[3.6, 0.8, 1]} s={[0.12, 1.6, 0.12]} c="#5B4130" />
    <B p={[3.6, 1.7, 0.94]} s={[2.4, 0.9, 0.08]} c="#3A4A3A" />
    <Sign p={[3.6, 1.7, 1.03]} w={2.2} h={0.75} text={sign} bg="#3A4A3A" fg={K.cream} size={0.38} />
  </group>
);

/** A field slab with the complete fossil tree lying on it (2005 find), with tools and a tarp. */
export const FossilSlab: React.FC<{ p?: V3 }> = ({ p = [0, 0, 0] }) => (
  <group position={p}>
    <B p={[0, 0.2, 0]} s={[7, 0.4, 3]} c="#8A8478" />
    <B p={[0, 0.41, 0]} s={[6.8, 0.02, 2.8]} c="#948E82" cast={false} />
    <group position={[-2.6, 0.45, 0]} rotation={[0, 0, -Math.PI / 2]}>
      <TwigTree p={[0, 0, 0]} h={4.2} c="#6A665E" wind={0} />
    </group>
    <B p={[2.6, 0.02, 2.2]} s={[2, 0.04, 1.4]} c="#3E6A8E" cast={false} />
    <B p={[-3.8, 0.1, 1.9]} s={[0.6, 0.2, 0.3]} c="#C9A23A" />
  </group>
);

/** Small yellow survey flag, fluttering. */
export const Flag: React.FC<{ p: V3 }> = ({ p }) => {
  const f = useCurrentFrame();
  return (
    <group position={p}>
      <Cyl p={[0, 0.3, 0]} r={0.015} h={0.6} c="#DDDDDD" seg={5} />
      <group position={[0, 0.52, 0]} rotation={[0, Math.sin(f / 5 + p[0]) * 0.3, 0]}>
        <B p={[0.1, 0, 0]} s={[0.2, 0.12, 0.01]} c={K.accent} cast={false} />
      </group>
    </group>
  );
};

/** NYC skyline in the distance, with lit window rows. */
export const Skyline: React.FC<{ p?: V3; s?: number }> = ({ p = [0, 0, -40], s = 1 }) => (
  <group position={p} scale={s}>
    {Array.from({ length: 30 }).map((_, i) => {
      const h = 3 + hash(i + 700) * 12 + (i === 15 ? 9 : 0);
      const x = (i - 15) * 1.25;
      const z = (hash(i + 701) - 0.5) * 4;
      return (
        <group key={i} position={[x, 0, z]}>
          <B p={[0, h / 2, 0]} s={[1.1, h, 1.1]} c={i % 3 ? '#6E7480' : '#7E8490'} />
          {Array.from({ length: Math.floor(h / 1.2) }).map((_, k) => (
            <B key={k} p={[0, 0.8 + k * 1.2, 0.56]} s={[0.8, 0.18, 0.02]} c="#E8D9A8" e="#E8D9A8" ei={0.25} cast={false} />
          ))}
          {i === 15 ? <Cyl p={[0, h + 1, 0]} r={0.05} h={2} c="#9A9AA0" seg={5} /> : null}
        </group>
      );
    })}
  </group>
);

/** Water pipeline running toward the city, with glowing flow. */
export const Aqueduct: React.FC<{ p?: V3; len?: number; flow?: boolean }> = ({ p = [0, 0, 0], len = 30, flow = true }) => {
  const f = useCurrentFrame();
  return (
    <group position={p}>
      <mesh position={[0, 0.5, -len / 2]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.35, 0.35, len, 16]} />
        <Mat c="#8E949C" m={0.3} r={0.4} />
      </mesh>
      {Array.from({ length: Math.floor(len / 3) }).map((_, i) => (
        <B key={i} p={[0, 0.2, -i * 3 - 1]} s={[0.9, 0.4, 0.3]} c="#9A968C" />
      ))}
      {flow
        ? Array.from({ length: 14 }).map((_, i) => (
            <mesh key={i} position={[0, 0.9, -((i * 2.2 + f * 0.14) % len)]}>
              <sphereGeometry args={[0.1, 8, 6]} />
              <meshBasicMaterial color="#8FD0F5" transparent opacity={0.85} />
            </mesh>
          ))
        : null}
    </group>
  );
};

/** Low dark storm clouds, drifting. */
export const StormClouds: React.FC<{ y?: number }> = ({ y = 9 }) => <CloudBank dark n={12} y={y} z={-10} w={80} s={0.9} drift={3} />;
