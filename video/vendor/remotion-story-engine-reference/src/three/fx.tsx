import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useCurrentFrame } from 'remotion';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/*
 * Pocket Lifetimes HD kit (from Ep 3's revision on). Shared, additive: nothing here changes older episodes.
 * Sky, ground, instanced plant cover with wind, particles, mist, god rays, cloud banks, splashes.
 * Everything is deterministic per frame (no Math.random), so renders are repeatable.
 */

type V3 = [number, number, number];

/** Deterministic 0..1 hash. */
export const h1 = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Smooth value noise, 2D, roughly 0..1. */
export const noise2 = (x: number, y: number) => {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const r = (a: number, b: number) => h1(a * 57 + b * 131);
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = r(xi, yi);
  const b = r(xi + 1, yi);
  const c = r(xi, yi + 1);
  const d = r(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};

/** Wind sway angle for a thing at x,z (radians). */
export const sway = (f: number, x: number, z: number, amt = 0.06, speed = 1) =>
  (Math.sin(f * 0.05 * speed + x * 0.35 + z * 0.21) * 0.7 + Math.sin(f * 0.11 * speed + x * 0.9) * 0.3) * amt;

/* ---------- textures made once (static, never redrawn) ---------- */

const softTexCache: Record<string, THREE.Texture> = {};
/** Soft round radial gradient (white center to clear), for mist, glows, rays. */
export const softTex = (kind: 'dot' | 'ray' = 'dot') => {
  if (softTexCache[kind]) return softTexCache[kind];
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d')!;
  if (kind === 'dot') {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.4, 'rgba(255,255,255,0.45)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  } else {
    const gr = g.createLinearGradient(0, 0, 128, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)');
    gr.addColorStop(0.5, 'rgba(255,255,255,1)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    const fade = g.createLinearGradient(0, 0, 0, 128);
    fade.addColorStop(0, 'rgba(0,0,0,0)');
    fade.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = fade;
    g.fillRect(0, 0, 128, 128);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  softTexCache[kind] = t;
  return t;
};

/* ---------- sky ---------- */

/** Gradient sky dome with a sun glow. Ignores fog so the horizon blends into the fog color you pass as `horizon`. */
export const SkyDome: React.FC<{ top?: string; horizon?: string; sun?: V3; sunColor?: string; glow?: number; r?: number }> = ({
  top = '#7FA9CF',
  horizon = '#E9D7B8',
  sun = [0.4, 0.25, -1],
  sunColor = '#FFE2A8',
  glow = 1,
  r = 200,
}) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          top: { value: new THREE.Color(top) },
          hor: { value: new THREE.Color(horizon) },
          sunDir: { value: new THREE.Vector3(...sun).normalize() },
          sunC: { value: new THREE.Color(sunColor) },
          glow: { value: glow },
        },
        vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: `uniform vec3 top; uniform vec3 hor; uniform vec3 sunDir; uniform vec3 sunC; uniform float glow; varying vec3 vP;
          void main(){ float h = clamp(vP.y, 0.0, 1.0); vec3 c = mix(hor, top, pow(h, 0.55));
          float s = max(dot(vP, sunDir), 0.0); c += sunC * (pow(s, 64.0) * 1.2 + pow(s, 6.0) * 0.35) * glow;
          if (vP.y < 0.0) c = hor; gl_FragColor = vec4(c, 1.0); }`,
      }),
    [top, horizon, sun[0], sun[1], sun[2], sunColor, glow],
  );
  return (
    <mesh material={mat} renderOrder={-10}>
      <sphereGeometry args={[r, 32, 16]} />
    </mesh>
  );
};

/* ---------- ground ---------- */

/** Big ground with color patches (two colors mixed by noise) and gentle hills far away. Receives shadows. */
export const Ground: React.FC<{ a?: string; b?: string; size?: number; hills?: number; y?: number; seed?: number; flatR?: number }> = ({
  a = '#4E4330',
  b = '#5E5A34',
  size = 260,
  hills = 3,
  y = 0,
  seed = 1,
  flatR = 14,
}) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(size, size, 128, 128);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const cols = new Float32Array(pos.count * 3);
    const ca = new THREE.Color(a);
    const cb = new THREE.Color(b);
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const d = Math.sqrt(x * x + z * z);
      const far = Math.max(0, d - flatR) / (size / 2);
      pos.setY(i, (noise2(x * 0.04 + seed, z * 0.04) - 0.3) * hills * Math.min(1, far * 3));
      const n = noise2(x * 0.18 + seed * 7, z * 0.18) * 0.7 + noise2(x * 0.9, z * 0.9) * 0.3;
      tmp.copy(ca).lerp(cb, n);
      cols[i * 3] = tmp.r;
      cols[i * 3 + 1] = tmp.g;
      cols[i * 3 + 2] = tmp.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
  }, [a, b, size, hills, seed, flatR]);
  return (
    <mesh geometry={geo} position={[0, y, 0]} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.95} />
    </mesh>
  );
};

/* ---------- instanced scatter with wind ---------- */

type ScatterKind = 'blade' | 'horsetail' | 'fern' | 'rock' | 'pebble' | 'twig';

const geoFor = (k: ScatterKind) => {
  switch (k) {
    case 'blade': {
      const g = new THREE.ConeGeometry(0.02, 0.3, 3);
      g.translate(0, 0.15, 0);
      return g;
    }
    case 'horsetail': {
      const g = new THREE.CylinderGeometry(0.008, 0.016, 0.5, 5);
      g.translate(0, 0.25, 0);
      return g;
    }
    case 'fern': {
      // early leafless plant (Psilophyton-like): a stem that forks twice
      const parts: THREE.BufferGeometry[] = [];
      const stem = (len: number, r: number, x: number, y: number, rz: number, rx = 0) => {
        const c = new THREE.CylinderGeometry(r * 0.7, r, len, 4);
        c.translate(0, len / 2, 0);
        c.rotateZ(rz);
        c.rotateX(rx);
        c.translate(x, y, 0);
        parts.push(c);
      };
      stem(0.18, 0.012, 0, 0, 0);
      stem(0.14, 0.009, 0, 0.17, 0.45);
      stem(0.14, 0.009, 0, 0.17, -0.45);
      stem(0.1, 0.006, -0.06, 0.29, 0.9, 0.3);
      stem(0.1, 0.006, -0.06, 0.29, 0.1, -0.3);
      stem(0.1, 0.006, 0.06, 0.29, -0.9, 0.3);
      stem(0.1, 0.006, 0.06, 0.29, -0.1, -0.3);
      const g = mergeGeometries(parts.map((q) => q.toNonIndexed()));
      g.computeVertexNormals();
      return g;
    }
    case 'rock': {
      const g = new THREE.DodecahedronGeometry(0.18, 0);
      g.scale(1, 0.6, 1);
      return g;
    }
    case 'pebble': {
      const g = new THREE.IcosahedronGeometry(0.05, 0);
      g.scale(1, 0.5, 1);
      return g;
    }
    case 'twig': {
      const g = new THREE.CylinderGeometry(0.01, 0.012, 0.35, 4);
      g.rotateZ(Math.PI / 2);
      g.translate(0, 0.012, 0);
      return g;
    }
  }
};

/**
 * Instanced cover: hundreds to thousands of plants/rocks in an area, with wind sway and per-instance color.
 * area = [xMin, xMax, zMin, zMax]. keepOut = circles [x, z, r] left empty (around Vee, paths).
 */
export const Scatter: React.FC<{
  kind: ScatterKind;
  n: number;
  area: [number, number, number, number];
  colors?: string[];
  scale?: [number, number];
  seed?: number;
  wind?: number;
  keepOut?: [number, number, number][];
  y?: number;
  cast?: boolean;
  grow?: number;
}> = ({ kind, n, area, colors = ['#5E8A3A', '#6F9A44', '#4E7A34'], scale = [0.7, 1.4], seed = 1, wind = 1, keepOut = [], y = 0, cast = false, grow = 1 }) => {
  const f = useCurrentFrame();
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => geoFor(kind), [kind]);
  const pts = useMemo(() => {
    const out: { x: number; z: number; s: number; r: number; c: number }[] = [];
    let i = 0;
    let tries = 0;
    while (out.length < n && tries < n * 4) {
      tries++;
      const x = area[0] + h1(seed * 1000 + i * 3) * (area[1] - area[0]);
      const z = area[2] + h1(seed * 1000 + i * 3 + 1) * (area[3] - area[2]);
      i++;
      if (keepOut.some(([kx, kz, kr]) => (x - kx) ** 2 + (z - kz) ** 2 < kr * kr)) continue;
      // clump: denser where noise is high
      if (noise2(x * 0.5 + seed, z * 0.5) < 0.28 && kind !== 'rock' && kind !== 'pebble') continue;
      out.push({ x, z, s: scale[0] + h1(i * 7 + seed) * (scale[1] - scale[0]), r: h1(i * 11 + seed) * Math.PI * 2, c: Math.floor(h1(i * 13 + seed) * colors.length) });
    }
    return out;
  }, [n, area[0], area[1], area[2], area[3], seed, kind, scale[0], scale[1], JSON.stringify(keepOut), colors.length]);
  const swaying = kind !== 'rock' && kind !== 'pebble' && kind !== 'twig';
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    const col = new THREE.Color();
    pts.forEach((p, i) => {
      o.position.set(p.x, y, p.z);
      const sw = swaying ? sway(f, p.x, p.z, 0.12 * wind) : 0;
      o.rotation.set(sw, p.r, sw * 0.6);
      const g = Math.max(0.001, grow);
      o.scale.set(p.s, p.s * g, p.s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      col.set(colors[p.c]);
      m.setColorAt(i, col);
    });
    m.count = pts.length;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[geo, undefined, Math.max(1, pts.length)]} castShadow={cast} receiveShadow frustumCulled={false}>
      <meshStandardMaterial roughness={0.85} flatShading={kind === 'rock' || kind === 'pebble'} side={kind === 'fern' ? THREE.DoubleSide : THREE.FrontSide} />
    </instancedMesh>
  );
};

/* ---------- particles ---------- */

type PKind = 'dust' | 'spores' | 'rain' | 'sand' | 'embers' | 'fireflies' | 'bubbles' | 'debris' | 'leaves' | 'ash';

const P_DEF: Record<PKind, { c: string; r: number; glow: boolean; fall: number; drift: number; streak?: number; o: number }> = {
  dust: { c: '#FFE2B0', r: 0.011, glow: true, fall: -0.002, drift: 0.01, o: 0.32 },
  spores: { c: '#F2D27A', r: 0.022, glow: true, fall: 0.004, drift: 0.02, o: 0.6 },
  rain: { c: '#CFE3F0', r: 0.012, glow: false, fall: 0.35, drift: 0.02, streak: 14, o: 0.55 },
  sand: { c: '#C9A56A', r: 0.03, glow: false, fall: 0.06, drift: 0.03, o: 0.9 },
  embers: { c: '#FF8A3A', r: 0.03, glow: true, fall: -0.03, drift: 0.03, o: 1 },
  fireflies: { c: '#E8F27A', r: 0.03, glow: true, fall: 0, drift: 0.02, o: 1 },
  bubbles: { c: '#CFEAF5', r: 0.04, glow: false, fall: -0.03, drift: 0.01, o: 0.5 },
  debris: { c: '#5B4A34', r: 0.06, glow: false, fall: 0.02, drift: 0.05, o: 1 },
  leaves: { c: '#6F9A44', r: 0.05, glow: false, fall: 0.015, drift: 0.04, o: 1 },
  ash: { c: '#8E8A84', r: 0.03, glow: false, fall: 0.01, drift: 0.02, o: 0.8 },
};

/**
 * Deterministic particle field in a box (center p, size box). Particles loop through the box over time.
 * speed scales motion; dir pushes them sideways (wind). Glowing kinds use additive blending.
 */
export const Particles: React.FC<{ kind: PKind; n?: number; p?: V3; box?: V3; speed?: number; dir?: [number, number]; c?: string; size?: number; seed?: number; o?: number; start?: number }> = ({
  kind,
  n = 200,
  p = [0, 2, 0],
  box = [12, 5, 10],
  speed = 1,
  dir = [0, 0],
  c,
  size = 1,
  seed = 1,
  o,
  start = 0,
}) => {
  const f = useCurrentFrame() - start;
  const def = P_DEF[kind];
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => {
    if (def.streak) {
      const g = new THREE.CylinderGeometry(def.r, def.r, def.r * def.streak, 3);
      return g;
    }
    if (kind === 'leaves' || kind === 'debris') return new THREE.BoxGeometry(def.r * 2, def.r * 0.3, def.r * 1.4);
    return new THREE.SphereGeometry(def.r, 6, 5);
  }, [kind]);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o3 = new THREE.Object3D();
    const [bx, by, bz] = box;
    const wrap = (v: number, s: number) => ((((v / s + 0.5) % 1) + 1) % 1 - 0.5) * s;
    for (let i = 0; i < n; i++) {
      const sx = h1(seed * 97 + i * 5) * bx;
      const sy = h1(seed * 97 + i * 5 + 1) * by;
      const sz = h1(seed * 97 + i * 5 + 2) * bz;
      const ph = h1(seed * 97 + i * 5 + 3) * 100;
      const t = f * speed;
      let x = sx + dir[0] * t + Math.sin(t * 0.03 + ph) * def.drift * 30;
      let yy = sy - def.fall * t * (0.7 + h1(i + seed) * 0.6) + Math.sin(t * 0.05 + ph * 2) * def.drift * 10;
      let z = sz + dir[1] * t + Math.cos(t * 0.027 + ph) * def.drift * 30;
      x = wrap(x, bx);
      yy = wrap(yy, by);
      z = wrap(z, bz);
      o3.position.set(p[0] + x, p[1] + yy, p[2] + z);
      const flick = kind === 'fireflies' ? 0.4 + 0.6 * Math.max(0, Math.sin(f * 0.15 + ph)) : 1;
      const s = size * (0.6 + h1(i * 3 + seed) * 0.8) * flick;
      o3.scale.set(s, s, s);
      if (def.streak) o3.rotation.set(dir[1] * 0.5, 0, -dir[0] * 0.5);
      else o3.rotation.set(t * 0.05 + ph, t * 0.07 + ph, 0);
      o3.updateMatrix();
      m.setMatrixAt(i, o3.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[geo, undefined, n]} frustumCulled={false}>
      {def.glow ? (
        <meshBasicMaterial color={c ?? def.c} transparent opacity={o ?? def.o} blending={THREE.AdditiveBlending} depthWrite={false} />
      ) : (
        <meshStandardMaterial color={c ?? def.c} transparent={(o ?? def.o) < 1} opacity={o ?? def.o} roughness={0.6} depthWrite={(o ?? def.o) >= 1} />
      )}
    </instancedMesh>
  );
};

/* ---------- atmosphere ---------- */

/** Low drifting mist sheets (soft billboards lying flat-ish). */
export const Mist: React.FC<{ n?: number; area?: [number, number, number, number]; y?: number; c?: string; o?: number; s?: number; seed?: number }> = ({
  n = 14,
  area = [-14, 14, -20, 4],
  y = 0.4,
  c = '#FFFFFF',
  o = 0.22,
  s = 6,
  seed = 3,
}) => {
  const f = useCurrentFrame();
  const tex = softTex('dot');
  return (
    <group>
      {Array.from({ length: n }).map((_, i) => {
        const x = area[0] + h1(seed * 31 + i) * (area[1] - area[0]) + Math.sin(f * 0.004 + i) * 1.5;
        const z = area[2] + h1(seed * 31 + i + 50) * (area[3] - area[2]);
        const sc = s * (0.6 + h1(i + seed * 9) * 0.8);
        return (
          <sprite key={i} position={[x, y + h1(i + 7) * 0.6, z]} scale={[sc * 2, sc * 0.5, 1]}>
            <spriteMaterial map={tex} color={c} transparent opacity={o} depthWrite={false} fog={false} />
          </sprite>
        );
      })}
    </group>
  );
};

/** Soft glow billboard (sun disc halo, lamp, fire glow, spore glow). Additive. */
export const Glow: React.FC<{ p: V3; s?: number; c?: string; o?: number }> = ({ p, s = 1, c = '#FFD27A', o = 0.6 }) => (
  <sprite position={p} scale={[s, s, 1]}>
    <spriteMaterial map={softTex('dot')} color={c} transparent opacity={o} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
  </sprite>
);

/** God rays: a fan of soft additive light shafts coming down from `from` toward the ground. */
export const GodRays: React.FC<{ from: V3; n?: number; len?: number; spread?: number; c?: string; o?: number; tilt?: number; seed?: number }> = ({
  from,
  n = 7,
  len = 18,
  spread = 8,
  c = '#FFE6B0',
  o = 0.16,
  tilt = 0.5,
  seed = 2,
}) => {
  const f = useCurrentFrame();
  const tex = softTex('ray');
  return (
    <group position={from} rotation={[0, 0, tilt]}>
      {Array.from({ length: n }).map((_, i) => {
        const x = (i / Math.max(1, n - 1) - 0.5) * spread;
        const w = 0.8 + h1(i + seed) * 1.6;
        const flick = 0.75 + 0.25 * Math.sin(f * 0.03 + i * 1.7);
        return (
          <group key={i} position={[x, -len / 2, h1(i + seed * 5) * 3 - 1.5]} rotation={[0, h1(i) * 0.6 - 0.3, 0]}>
            {[0, Math.PI / 2].map((ry) => (
              <mesh key={ry} rotation={[0, ry, Math.PI]}>
                <planeGeometry args={[w, len]} />
                <meshBasicMaterial map={tex} color={c} transparent opacity={o * flick} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} fog={false} />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
};

/** Puffy cloud bank: clusters of smooth spheres, drifting slowly. dark for storms. */
export const CloudBank: React.FC<{ n?: number; y?: number; z?: number; w?: number; dark?: boolean; s?: number; seed?: number; drift?: number }> = ({
  n = 8,
  y = 16,
  z = -60,
  w = 120,
  dark,
  s = 1,
  seed = 4,
  drift = 1,
}) => {
  const f = useCurrentFrame();
  const c1 = dark ? '#565B66' : '#FFFFFF';
  const c2 = dark ? '#474B55' : '#F3EEE6';
  return (
    <group>
      {Array.from({ length: n }).map((_, i) => {
        const x = (h1(seed * 13 + i) - 0.5) * w + f * 0.01 * drift;
        const cz = z - h1(seed * 13 + i + 40) * 30;
        const cy = y + h1(i + seed) * 6;
        const k = (3 + h1(i * 3 + seed) * 3) * s;
        return (
          <group key={i} position={[x, cy, cz]}>
            {Array.from({ length: 5 }).map((__, j) => (
              <mesh key={j} position={[(j - 2) * k * 0.55, Math.sin(j * 1.7 + i) * k * 0.15 - (j === 0 || j === 4 ? k * 0.15 : 0), h1(j + i) * k * 0.4]}>
                <sphereGeometry args={[k * (j === 2 ? 0.75 : 0.5 + h1(j * 5 + i) * 0.2), 16, 12]} />
                <meshStandardMaterial color={j % 2 ? c1 : c2} roughness={1} />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
};

/** Burst of droplets/debris flying out from p, starting at frame `at` (scene frame). */
export const Splash: React.FC<{ p: V3; at: number; n?: number; c?: string; power?: number; r?: number; seed?: number; gravity?: number }> = ({
  p,
  at,
  n = 24,
  c = '#CFE3F0',
  power = 1,
  r = 0.05,
  seed = 1,
  gravity = 1,
}) => {
  const f = useCurrentFrame() - at;
  if (f < 0 || f > 45) return null;
  const t = f / 30;
  return (
    <group position={p}>
      {Array.from({ length: n }).map((_, i) => {
        const a = h1(i + seed) * Math.PI * 2;
        const v = (1.5 + h1(i * 3 + seed) * 2.5) * power;
        const up = (2 + h1(i * 5 + seed) * 3) * power;
        const x = Math.cos(a) * v * t;
        const z = Math.sin(a) * v * t;
        const y = up * t - 4.9 * gravity * t * t;
        if (y < -0.05) return null;
        return (
          <mesh key={i} position={[x, y, z]} scale={1 - t * 0.6}>
            <sphereGeometry args={[r, 6, 5]} />
            <meshStandardMaterial color={c} roughness={0.2} transparent opacity={0.85} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Expanding flat ring (impact shockwave / ripple) from frame `at`. */
export const Ripple: React.FC<{ p: V3; at: number; len?: number; max?: number; c?: string; o?: number }> = ({ p, at, len = 40, max = 4, c = '#FFFFFF', o = 0.6 }) => {
  const f = useCurrentFrame() - at;
  if (f < 0 || f > len) return null;
  const t = f / len;
  return (
    <mesh position={p} rotation={[-Math.PI / 2, 0, 0]} scale={0.01 + t * max}>
      <ringGeometry args={[0.85, 1, 48]} />
      <meshBasicMaterial color={c} transparent opacity={o * (1 - t)} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  );
};

/** Animated water surface with small waves (vertex displacement on the CPU, cheap at this size). */
export const Water: React.FC<{ y: number; size?: number; c?: string; o?: number; amp?: number; speed?: number; seg?: number }> = ({
  y,
  size = 80,
  c = '#5E7068',
  o = 0.85,
  amp = 0.06,
  speed = 1,
  seg = 64,
}) => {
  const f = useCurrentFrame();
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(size, size, seg, seg);
    g.rotateX(-Math.PI / 2);
    return g;
  }, [size, seg]);
  useLayoutEffect(() => {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, Math.sin(x * 0.8 + f * 0.08 * speed) * amp + Math.sin(z * 1.1 - f * 0.06 * speed + x * 0.3) * amp * 0.7);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  });
  return (
    <mesh geometry={geo} position={[0, y, 0]} receiveShadow>
      <meshStandardMaterial color={c} roughness={0.12} metalness={0.15} transparent opacity={o} />
    </mesh>
  );
};

/** Layered distant silhouettes (mountain ranges or tree lines) fading into the haze color. */
export const Layers: React.FC<{ kind?: 'mountains' | 'trees'; n?: number; z?: number; c?: string; haze?: string; seed?: number; h?: number; w?: number }> = ({
  kind = 'mountains',
  n = 3,
  z = -50,
  c = '#5E6470',
  haze = '#C9D3DC',
  seed = 5,
  h = 14,
  w = 160,
}) => {
  const ca = new THREE.Color(c);
  const cb = new THREE.Color(haze);
  return (
    <group>
      {Array.from({ length: n }).map((_, k) => {
        const col = ca.clone().lerp(cb, (k / Math.max(1, n)) * 0.45 + (kind === 'trees' ? 0.12 : 0.1)).getStyle();
        const zz = z - k * 18;
        const count = kind === 'trees' ? 70 : 9;
        return (
          <group key={k} position={[0, 0, zz]}>
            {Array.from({ length: count }).map((_, i) => {
              const x = (i / count - 0.5) * w + (h1(seed + k * 50 + i) - 0.5) * (w / count);
              const hh = (kind === 'trees' ? 0.35 : 0.6) * h * (0.6 + h1(seed * 3 + k * 50 + i) * 0.8) * (1 + k * 0.25);
              return kind === 'trees' ? (
                <group key={i} position={[x, 0, (h1(i + k) - 0.5) * 4]}>
                  <mesh position={[0, hh * 0.35, 0]}>
                    <cylinderGeometry args={[0.15 * hh * 0.1, 0.25 * hh * 0.1, hh * 0.7, 5]} />
                    <meshBasicMaterial color={col} fog={false} />
                  </mesh>
                  <mesh position={[0, hh * 0.78, 0]}>
                    <coneGeometry args={[hh * 0.22, hh * 0.35, 6]} />
                    <meshBasicMaterial color={col} fog={false} />
                  </mesh>
                </group>
              ) : (
                <mesh key={i} position={[x, hh / 2 - 0.5, (h1(i + k * 9) - 0.5) * 8]} rotation={[0, h1(i) * 3, 0]}>
                  <coneGeometry args={[hh * (0.9 + h1(i * 2) * 0.6), hh, 7]} />
                  <meshBasicMaterial color={col} fog={false} />
                </mesh>
              );
            })}
          </group>
        );
      })}
    </group>
  );
};

/** Lightning bolt + flash amount for the Shot (returns a 0..1 flash you can pass to Shot.flash). */
export const lightningFlash = (f: number, every = 90, seed = 1) => {
  const k = Math.floor(f / every);
  const local = f - k * every - Math.floor(h1(k + seed) * (every * 0.6));
  return local >= 0 && local < 4 ? (local < 2 ? 0.45 : 0.18) : 0;
};

export const Bolt: React.FC<{ f: number; every?: number; seed?: number; x?: number; z?: number; top?: number }> = ({ f, every = 90, seed = 1, x = 0, z = -30, top = 20 }) => {
  if (lightningFlash(f, every, seed) <= 0) return null;
  const k = Math.floor(f / every);
  const pts: V3[] = [];
  let px = x + (h1(k * 7 + seed) - 0.5) * 30;
  for (let i = 0; i <= 8; i++) {
    pts.push([px, top - (i / 8) * top, z]);
    px += (h1(k * 31 + i + seed) - 0.5) * 3;
  }
  return (
    <group>
      {pts.slice(1).map((pt, i) => {
        const a = pts[i];
        const dx = pt[0] - a[0];
        const dy = pt[1] - a[1];
        const len = Math.sqrt(dx * dx + dy * dy);
        return (
          <mesh key={i} position={[(a[0] + pt[0]) / 2, (a[1] + pt[1]) / 2, z]} rotation={[0, 0, Math.atan2(dy, dx) - Math.PI / 2]}>
            <cylinderGeometry args={[0.12, 0.12, len, 4]} />
            <meshBasicMaterial color="#F2F6FF" fog={false} />
          </mesh>
        );
      })}
    </group>
  );
};
