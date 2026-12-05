import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useCurrentFrame } from 'remotion';
import * as THREE from 'three';
import { h1, noise2, softTex, Glow } from '../three/fx';
import { decal, font, useTex } from '../three/tex';
import { B, Cyl, Mat } from '../three/env';
import { K } from '../three/look';
import { tw } from '../kit/anim';

/*
 * EPISODE 4 sets and props: What If You Were a Zombie in a Zombie Apocalypse?
 * A ruined city block (textured facades, storefronts, lamps, cars, trash, smoke), an instanced zombie horde
 * (one draw call per body part for the whole crowd), Kevin the crow, the zombie-ant rainforest, a stairwell,
 * and the 4B rooftop with the water tank. Everything is deterministic per frame.
 */

export type V3 = [number, number, number];

/** Eased 0..1 ramp from frame a over len frames. */
export const ramp = (f: number, a: number, len = 12) => tw(f, a, a + len, 0, 1);

/* ======================================================================
 * CITY
 * ==================================================================== */

/** Floor height of every building, in units. */
export const FH = 3;
/** The street: road from x -3.5 to 3.5, sidewalks to |x| = 6, facades at |x| = 6. */
export const FACADE_X = 6;

type WinState = 'glass' | 'lit' | 'broken' | 'boarded';

const winState = (seed: number, fl: number, col: number, night: boolean): WinState => {
  const r = h1(seed * 31 + fl * 7 + col * 13);
  if (r < 0.14) return 'broken';
  if (r < 0.26) return 'boarded';
  if (night && r > 0.93) return 'lit';
  return 'glass';
};

/** Facade texture: brick, cornices, windows (some broken, some boarded), a storefront with a painted sign. */
const useFacade = (o: { cols: number; floors: number; seed: number; brick: string; night: boolean; shop?: string; shopC?: string; special?: [number, number]; specialLit?: boolean; emissive?: boolean }) => {
  const { cols, floors, seed, brick, night, shop = '', shopC = '#2E5E4E', special, specialLit = false, emissive = false } = o;
  const CW = 96;
  const RH = 112;
  return useTex(
    cols * CW,
    floors * RH,
    (ctx, W, H) => {
      const rnd = (n: number) => {
        const x = Math.sin(n * 127.1 + seed * 17.3) * 43758.5453;
        return x - Math.floor(x);
      };
      ctx.fillStyle = emissive ? '#000000' : brick;
      ctx.fillRect(0, 0, W, H);
      if (!emissive) {
        // brick rows and grime
        for (let y = 0; y < H; y += 7) {
          ctx.fillStyle = `rgba(0,0,0,${0.05 + rnd(y) * 0.06})`;
          ctx.fillRect(0, y, W, 1);
        }
        for (let i = 0; i < 260; i++) {
          ctx.fillStyle = rnd(i + 3) > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)';
          ctx.fillRect(rnd(i) * W, rnd(i + 1) * H, 6 + rnd(i + 2) * 14, 3);
        }
        // soot streaks dripping down from windows
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, 'rgba(0,0,0,0.25)');
        g.addColorStop(0.3, 'rgba(0,0,0,0)');
        g.addColorStop(1, 'rgba(0,0,0,0.18)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
      for (let fl = 0; fl < floors; fl++) {
        const y0 = H - (fl + 1) * RH;
        if (!emissive) {
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.fillRect(0, y0, W, 6);
          ctx.fillStyle = 'rgba(255,255,255,0.12)';
          ctx.fillRect(0, y0 + 6, W, 3);
        }
        if (fl === 0) {
          // storefront: sign band, big window, door
          if (!emissive) {
            ctx.fillStyle = shopC;
            ctx.fillRect(4, y0 + 10, W - 8, 26);
            ctx.fillStyle = '#F3E9D2';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.font = font(18);
            ctx.fillText(shop, W / 2, y0 + 24);
            ctx.fillStyle = '#1A1E24';
            ctx.fillRect(10, y0 + 44, W - 60, RH - 50);
            ctx.fillStyle = 'rgba(160,190,210,0.18)';
            ctx.beginPath();
            ctx.moveTo(14, y0 + RH - 8);
            ctx.lineTo(40, y0 + 48);
            ctx.lineTo(70, y0 + 48);
            ctx.lineTo(30, y0 + RH - 8);
            ctx.fill();
            // shattered corner
            ctx.fillStyle = '#07080A';
            ctx.beginPath();
            ctx.moveTo(W - 120, y0 + RH - 6);
            ctx.lineTo(W - 96, y0 + 70);
            ctx.lineTo(W - 80, y0 + 84);
            ctx.lineTo(W - 70, y0 + RH - 6);
            ctx.fill();
            ctx.fillStyle = '#3A2A20';
            ctx.fillRect(W - 44, y0 + 44, 34, RH - 46);
          }
          continue;
        }
        for (let c = 0; c < cols; c++) {
          const x0 = c * CW + 18;
          const wy = y0 + 22;
          const ww = CW - 36;
          const wh = RH - 40;
          const isSpecial = special && special[0] === fl && special[1] === c;
          const st: WinState = isSpecial ? (specialLit ? 'lit' : 'glass') : winState(seed, fl, c, night);
          if (emissive) {
            if (st === 'lit') {
              ctx.fillStyle = '#FFC46E';
              ctx.fillRect(x0 + 3, wy + 3, ww - 6, wh - 6);
            }
            continue;
          }
          ctx.fillStyle = '#D8CFC0';
          ctx.fillRect(x0 - 4, wy - 4, ww + 8, wh + 8);
          ctx.fillStyle = 'rgba(0,0,0,0.4)';
          ctx.fillRect(x0 - 6, wy + wh + 3, ww + 12, 6);
          if (st === 'lit') {
            ctx.fillStyle = '#FFC46E';
            ctx.fillRect(x0, wy, ww, wh);
            ctx.fillStyle = 'rgba(120,60,20,0.45)';
            ctx.fillRect(x0, wy, ww * 0.35, wh);
          } else if (st === 'broken') {
            ctx.fillStyle = '#07080A';
            ctx.fillRect(x0, wy, ww, wh);
            ctx.fillStyle = 'rgba(170,200,220,0.35)';
            ctx.beginPath();
            ctx.moveTo(x0, wy);
            ctx.lineTo(x0 + ww * 0.6, wy);
            ctx.lineTo(x0 + ww * 0.2, wy + wh * 0.35);
            ctx.lineTo(x0, wy + wh * 0.5);
            ctx.fill();
          } else if (st === 'boarded') {
            ctx.fillStyle = '#1A1C20';
            ctx.fillRect(x0, wy, ww, wh);
            for (let k = 0; k < 4; k++) {
              ctx.fillStyle = k % 2 ? '#8A6A44' : '#9C7A50';
              ctx.fillRect(x0 - 4, wy + 6 + k * (wh / 4), ww + 8, wh / 4 - 4);
            }
            ctx.strokeStyle = '#6A4E30';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(x0, wy);
            ctx.lineTo(x0 + ww, wy + wh);
            ctx.stroke();
          } else {
            const gg = ctx.createLinearGradient(x0, wy, x0 + ww, wy + wh);
            gg.addColorStop(0, night ? '#1C2430' : '#5E7690');
            gg.addColorStop(0.55, night ? '#10141A' : '#2E3A48');
            gg.addColorStop(1, night ? '#1A2028' : '#46586C');
            ctx.fillStyle = gg;
            ctx.fillRect(x0, wy, ww, wh);
            ctx.fillStyle = '#D8CFC0';
            ctx.fillRect(x0 + ww / 2 - 2, wy, 4, wh);
            ctx.fillRect(x0, wy + wh / 2 - 2, ww, 4);
          }
        }
      }
    },
    [cols, floors, seed, brick, night, shop, shopC, special?.[0], special?.[1], specialLit, emissive],
  );
};

export type BuildingProps = {
  p: V3;
  rotY: number;
  w: number;
  floors: number;
  depth?: number;
  brick?: string;
  seed?: number;
  night?: boolean;
  shop?: string;
  shopC?: string;
  /** [floor, col] of a special window (4B), lit or not. */
  special?: [number, number];
  specialLit?: boolean;
  tank?: boolean;
  snow?: number;
};

/** A brick walk-up. Built facing local +z, the facade plane sits 0.06 in front of the box. */
export const Building: React.FC<BuildingProps> = ({ p, rotY, w, floors, depth = 10, brick = '#8A4E3A', seed = 1, night = false, shop = 'DELI', shopC, special, specialLit, tank, snow = 0 }) => {
  const cols = Math.max(2, Math.round(w / 2.4));
  const H = floors * FH;
  const map = useFacade({ cols, floors, seed, brick, night, shop, shopC, special, specialLit });
  const em = useFacade({ cols, floors, seed, brick, night, shop, shopC, special, specialLit, emissive: true });
  const awning = ['#2E5E4E', '#7A2E2A', '#2A4A6E', '#6E5A2A'][seed % 4];
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <mesh position={[0, H / 2, -depth / 2]} castShadow receiveShadow>
        <boxGeometry args={[w, H, depth]} />
        <Mat c={brick} r={0.95} />
      </mesh>
      <mesh position={[0, H / 2, 0.06]}>
        <planeGeometry args={[w, H]} />
        <meshStandardMaterial map={map} emissive="#FFFFFF" emissiveMap={em} emissiveIntensity={night ? 1.3 : 0} roughness={0.85} {...decal} />
      </mesh>
      {/* cornice on top and a parapet */}
      <B p={[0, H + 0.15, -0.1]} s={[w + 0.3, 0.3, 0.5]} c="#C9BFAE" />
      <B p={[0, H + 0.45, -depth / 2]} s={[w, 0.3, depth]} c={brick} cast={false} />
      {snow > 0.01 ? <B p={[0, H + 0.62, -depth / 2]} s={[w * 0.98, 0.04 + snow * 0.12, depth * 0.98]} c="#EEF2F5" r={1} cast={false} /> : null}
      {/* storefront awning, torn */}
      <mesh position={[0, 3.35, 0.65]} rotation={[0.45, 0, 0]} castShadow>
        <boxGeometry args={[w * 0.72, 0.06, 1.3]} />
        <Mat c={awning} r={0.9} />
      </mesh>
      {/* fire escape on the right half */}
      {floors > 2
        ? Array.from({ length: floors - 1 }).map((_, i) => (
            <group key={i} position={[w * 0.22, (i + 1) * FH + 0.2, 0.55]}>
              <B s={[1.8, 0.06, 0.9]} c="#2A2C30" m={0.4} r={0.5} />
              <B p={[0, 0.5, 0.43]} s={[1.8, 0.04, 0.04]} c="#2A2C30" m={0.4} r={0.5} />
              {[-0.85, 0, 0.85].map((x) => (
                <B key={x} p={[x, 0.25, 0.43]} s={[0.04, 0.5, 0.04]} c="#2A2C30" m={0.4} r={0.5} cast={false} />
              ))}
              <mesh position={[0.2, -FH / 2, 0.15]} rotation={[0, 0, 0.9]}>
                <boxGeometry args={[0.5, FH * 1.25, 0.04]} />
                <Mat c="#2A2C30" m={0.4} r={0.5} />
              </mesh>
            </group>
          ))
        : null}
      {/* rooftop clutter */}
      <B p={[-w * 0.25, H + 0.9, -depth * 0.4]} s={[1.2, 0.7, 0.9]} c="#9A9A96" r={0.6} />
      <Cyl p={[w * 0.3, H + 1.0, -depth * 0.7]} r={0.12} h={1.2} c="#5A5A5A" />
      {tank ? <WaterTank p={[w * 0.15, H + 0.6, -depth * 0.55]} s={0.9} snow={snow} /> : null}
    </group>
  );
};

/** Classic NYC wooden water tank on steel legs, with a cone roof. Kevin's spring home. */
export const WaterTank: React.FC<{ p: V3; s?: number; snow?: number }> = ({ p, s = 1, snow = 0 }) => (
  <group position={p} scale={s}>
    {[
      [-0.9, -0.9],
      [0.9, -0.9],
      [-0.9, 0.9],
      [0.9, 0.9],
    ].map(([x, z]) => (
      <B key={`${x}${z}`} p={[x, 1.1, z]} s={[0.12, 2.2, 0.12]} c="#33302C" m={0.3} r={0.6} />
    ))}
    <B p={[0, 2.25, 0]} s={[2.3, 0.12, 2.3]} c="#3A3632" />
    <mesh position={[0, 3.45, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[1.15, 1.25, 2.3, 24]} />
      <Mat c="#7A5A3A" r={0.95} />
    </mesh>
    {[2.7, 3.45, 4.2].map((y) => (
      <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.21 - (y - 2.7) * 0.04, 0.035, 6, 32]} />
        <Mat c="#2A2622" m={0.5} r={0.5} />
      </mesh>
    ))}
    <mesh position={[0, 4.95, 0]} castShadow>
      <coneGeometry args={[1.3, 0.75, 24]} />
      <Mat c="#4A3A2A" r={0.9} />
    </mesh>
    {snow > 0.01 ? (
      <mesh position={[0, 5.0 + snow * 0.04, 0]}>
        <coneGeometry args={[1.32, 0.66 + snow * 0.06, 24]} />
        <Mat c="#EEF2F5" r={1} />
      </mesh>
    ) : null}
  </group>
);

/** Street lamp. On at night with a warm glow and a real light; `flick` makes it stutter. */
export const Lamp: React.FC<{ p: V3; side?: 1 | -1; on?: boolean; flick?: boolean; seed?: number }> = ({ p, side = 1, on = false, flick = false, seed = 1 }) => {
  const f = useCurrentFrame();
  const fl = flick ? (h1(Math.floor(f / 3) + seed * 11) > 0.72 ? 0.15 : 1) : 1;
  const lit = on ? fl : 0;
  return (
    <group position={p}>
      <Cyl p={[0, 2.6, 0]} r={0.07} r2={0.05} h={5.2} c="#2C2E33" m={0.5} rough={0.5} />
      <B p={[-side * 0.7, 5.15, 0]} s={[1.4, 0.07, 0.07]} c="#2C2E33" m={0.5} r={0.5} />
      <mesh position={[-side * 1.35, 5.05, 0]} castShadow>
        <boxGeometry args={[0.55, 0.16, 0.32]} />
        <meshStandardMaterial color="#3A3C40" emissive="#FFD9A0" emissiveIntensity={lit * 0.9} />
      </mesh>
      {lit > 0.2 ? (
        <>
          <Glow p={[-side * 1.35, 4.9, 0]} s={2.6} c="#FFC98A" o={0.45 * lit} />
          <pointLight position={[-side * 1.35, 4.6, 0]} intensity={14 * lit} distance={11} decay={2} color="#FFC890" />
        </>
      ) : null}
    </group>
  );
};

/** Paper scraps and litter on the street, fluttering. */
export const Litter: React.FC<{ n?: number; area?: [number, number, number, number]; seed?: number; wind?: number }> = ({ n = 160, area = [-6, 6, -60, 14], seed = 3, wind = 1 }) => {
  const f = useCurrentFrame();
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.PlaneGeometry(0.28, 0.2), []);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    const col = new THREE.Color();
    const cs = ['#E9E3D6', '#D9D2C2', '#C9C0AE', '#B8C6CF', '#E4C9A8'];
    for (let i = 0; i < n; i++) {
      const x = area[0] + h1(seed * 77 + i) * (area[1] - area[0]);
      const z = area[2] + h1(seed * 77 + i + 400) * (area[3] - area[2]);
      const lift = h1(i + seed) > 0.9 ? Math.max(0, Math.sin(f * 0.05 * wind + i)) * 0.4 : 0;
      o.position.set(x + Math.sin(f * 0.02 * wind + i) * 0.06 * wind, 0.2 + lift + (Math.abs(x) > 3.5 ? 0.0 : -0.17), z);
      o.rotation.set(-Math.PI / 2 + Math.sin(f * 0.08 + i) * 0.2 * wind * (lift > 0 ? 3 : 0.3), 0, h1(i * 3) * 6);
      o.scale.setScalar(0.6 + h1(i * 5) * 0.9);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, col.set(cs[i % cs.length]));
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[geo, undefined, n]} receiveShadow frustumCulled={false}>
      <meshStandardMaterial side={THREE.DoubleSide} roughness={0.9} />
    </instancedMesh>
  );
};

/** Trash bags, rubble and bricks piled along the curbs (instanced). */
export const Rubble: React.FC<{ n?: number; seed?: number; zRange?: [number, number] }> = ({ n = 90, seed = 5, zRange = [-60, 14] }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(0.32, 1);
    g.scale(1, 0.75, 1);
    return g;
  }, []);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    const col = new THREE.Color();
    const cs = ['#1E2023', '#2A2C30', '#3B3D41', '#6E5A48', '#26282B'];
    for (let i = 0; i < n; i++) {
      const side = h1(seed + i * 9) > 0.5 ? 1 : -1;
      const x = side * (3.3 + h1(i * 3 + seed) * 2.5);
      const z = zRange[0] + h1(i * 5 + seed) * (zRange[1] - zRange[0]);
      const s = 0.6 + h1(i * 7 + seed) * 1.1;
      o.position.set(x, (Math.abs(x) > 3.5 ? 0.16 : 0) + 0.18 * s, z);
      o.rotation.set(h1(i) * 0.6, h1(i * 2) * 6, h1(i * 4) * 0.4);
      o.scale.setScalar(s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, col.set(cs[i % cs.length]));
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [n, seed]);
  return (
    <instancedMesh ref={ref} args={[geo, undefined, n]} castShadow receiveShadow>
      <meshStandardMaterial roughness={0.45} flatShading />
    </instancedMesh>
  );
};

/** Smoke column rising from a burned-out car or a fire. Soft sprites, expanding and fading. */
export const Smoke: React.FC<{ p: V3; n?: number; h?: number; c?: string; o?: number; s?: number; lean?: number }> = ({ p, n = 16, h = 16, c = '#3A3A3E', o = 0.5, s = 1, lean = 0.25 }) => {
  const f = useCurrentFrame();
  const tex = softTex('dot');
  return (
    <group position={p}>
      {Array.from({ length: n }).map((_, i) => {
        const t = ((f * 0.004 + i / n) % 1 + 1) % 1;
        const y = t * h;
        const sc = (0.8 + t * 4.5) * s;
        return (
          <sprite key={i} position={[y * lean + Math.sin(i * 2.3 + f * 0.01) * 0.4, y, Math.cos(i * 1.7) * 0.3]} scale={[sc, sc, 1]}>
            <spriteMaterial map={tex} color={c} transparent opacity={o * Math.sin(t * Math.PI) * 0.9} depthWrite={false} />
          </sprite>
        );
      })}
    </group>
  );
};

/** Wrecked car: tilted, windows dark, door hanging open, optionally burned black. */
export const Wreck: React.FC<{ p: V3; rotY?: number; c?: string; burned?: boolean; tilt?: number }> = ({ p, rotY = 0, c = '#6E7A82', burned = false, tilt = 0 }) => {
  const body = burned ? '#26221F' : c;
  return (
    <group position={p} rotation={[0, rotY, tilt]}>
      <B p={[0, 0.58, 0]} s={[3.6, 0.62, 1.7]} c={body} r={burned ? 1 : 0.35} m={burned ? 0 : 0.25} />
      <B p={[-0.25, 1.12, 0]} s={[1.9, 0.52, 1.5]} c={burned ? '#121212' : '#1C232B'} r={0.15} m={0.3} />
      <B p={[-0.25, 1.41, 0]} s={[2.0, 0.07, 1.56]} c={body} r={0.4} />
      <B p={[1.82, 0.5, 0]} s={[0.08, 0.38, 1.4]} c="#8E8E8E" m={0.7} r={0.3} />
      {/* hanging door */}
      <group position={[0.3, 0.62, 0.86]} rotation={[0, 0.7, 0]}>
        <B p={[-0.55, 0, 0.0]} s={[1.1, 0.6, 0.06]} c={body} r={0.4} />
      </group>
      {[-1.15, 1.15].map((x) =>
        [-0.82, 0.82].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 0.32, z]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.32, 0.32, 0.22, 16]} />
            <Mat c="#151517" />
          </mesh>
        )),
      )}
    </group>
  );
};

/** Overturned trash can + spilled bag. */
export const TrashCan: React.FC<{ p: V3; rotY?: number; down?: boolean }> = ({ p, rotY = 0, down = true }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <group rotation={[0, 0, down ? Math.PI / 2 : 0]} position={[0, down ? 0.36 : 0.5, 0]}>
      <Cyl r={0.34} r2={0.38} h={1} c="#5A6066" m={0.5} rough={0.45} />
    </group>
    <mesh position={[0.9, 0.22, 0.1]} scale={[1, 0.7, 0.9]} castShadow>
      <icosahedronGeometry args={[0.32, 1]} />
      <meshStandardMaterial color="#1E2023" roughness={0.35} flatShading />
    </mesh>
  </group>
);

/** Hydrant, the city's one cheerful color. */
export const Hydrant: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <Cyl p={[0, 0.35, 0]} r={0.16} h={0.7} c="#C8402E" rough={0.5} />
    <mesh position={[0, 0.74, 0]}>
      <sphereGeometry args={[0.17, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <Mat c="#C8402E" r={0.5} />
    </mesh>
    {[-1, 1].map((s) => (
      <Cyl key={s} p={[s * 0.2, 0.5, 0]} r={0.06} h={0.14} c="#D8B23A" rot={[0, 0, Math.PI / 2]} />
    ))}
  </group>
);

/** Far skyline: instanced towers fading into the fog (one draw call). */
export const FarSkyline: React.FC<{ z?: number; n?: number; c?: string; night?: boolean; seed?: number }> = ({ z = -110, n = 46, c = '#3A3E48', night = false, seed = 2 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      // spaced so no two towers overlap (overlapping far boxes z-fight into stripes)
      const step = 220 / n;
      const x = (i / n - 0.5) * 220;
      const hh = 14 + h1(i * 3 + seed) * 40 + (Math.abs(x) < 30 ? 18 : 0);
      const ww = step * (0.55 + h1(i * 5 + seed) * 0.3);
      o.position.set(x, hh / 2, z - (i % 3) * 14 - h1(i * 7 + seed) * 3);
      o.scale.set(ww, hh, ww);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, [n, z, seed]);
  return (
    <instancedMesh ref={ref} args={[geo, undefined, n]}>
      <meshStandardMaterial color={c} roughness={1} emissive={night ? '#0A0C12' : '#000000'} />
    </instancedMesh>
  );
};

export type CityProps = {
  night?: boolean;
  /** 4B's window lit. */
  lit4B?: boolean;
  snow?: number;
  /** Lamps on (only a few still work). */
  lamps?: boolean;
  smoke?: boolean;
  /** Draw only buildings with z in this range (cheaper shots). */
  zMin?: number;
  zMax?: number;
  wind?: number;
};

/** 4B is the 4th floor (index 3), 2nd window (col 1) of the laundromat building on the left. */
export const B4 = { x: -FACADE_X, floor: 3, col: 1, zc: -5, w: 10 };
/** World position of 4B's window (on the facade). cols = 4 for w 10, col center = -w/2 + (col + 0.5) * w/cols along local x, local x maps to world -z. */
export const B4_WIN: V3 = [-FACADE_X + 0.08, B4.floor * FH + FH * 0.55, B4.zc - (-B4.w / 2 + (B4.col + 0.5) * (B4.w / 4))];

const LEFT: { z: number; w: number; floors: number; brick: string; shop: string; seed: number; tank?: boolean }[] = [
  { z: 7, w: 9, floors: 4, brick: '#7E4A38', shop: 'PIZZA', seed: 3 },
  { z: -5, w: 10, floors: 6, brick: '#8C5A3E', shop: 'LAUNDROMAT', seed: 4, tank: true },
  { z: -16, w: 11, floors: 5, brick: '#6E5A4E', shop: 'PHARMACY', seed: 5 },
  { z: -28, w: 12, floors: 3, brick: '#9A6A4A', shop: 'HARDWARE', seed: 6 },
  { z: -40, w: 11, floors: 5, brick: '#7A4436', shop: 'DELI', seed: 7, tank: true },
  { z: -52, w: 12, floors: 4, brick: '#5E5248', shop: 'BOOKS', seed: 8 },
  { z: -65, w: 13, floors: 5, brick: '#83503C', shop: 'BAKERY', seed: 9 },
];
const RIGHT: typeof LEFT = [
  { z: 8, w: 10, floors: 5, brick: '#6A4C40', shop: 'NAILS', seed: 13 },
  { z: -3, w: 11, floors: 4, brick: '#8E6248', shop: 'BODEGA', seed: 14, tank: true },
  { z: -15, w: 12, floors: 5, brick: '#74483A', shop: 'DINER', seed: 15 },
  { z: -27, w: 11, floors: 4, brick: '#5C5048', shop: 'CELL REPAIR', seed: 16 },
  { z: -39, w: 12, floors: 5, brick: '#8A5A40', shop: 'TACOS', seed: 17 },
  { z: -51, w: 12, floors: 3, brick: '#6E4E3E', shop: 'BARBER', seed: 18, tank: true },
  { z: -64, w: 14, floors: 5, brick: '#7C5644', shop: 'MARKET', seed: 19 },
];

/** Asphalt with patches and cracks (vertex colors), sidewalks with curbs. */
const Road: React.FC<{ snow?: number }> = ({ snow = 0 }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(7, 180, 14, 240);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const cols = new Float32Array(pos.count * 3);
    const a = new THREE.Color('#2F3034');
    const b = new THREE.Color('#3E3F43');
    const t = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const n = noise2(pos.getX(i) * 0.8, pos.getZ(i) * 0.25) * 0.7 + noise2(pos.getX(i) * 4, pos.getZ(i) * 4) * 0.3;
      t.copy(a).lerp(b, n);
      cols[i * 3] = t.r;
      cols[i * 3 + 1] = t.g;
      cols[i * 3 + 2] = t.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    return g;
  }, []);
  const snowC = new THREE.Color('#2F3034').lerp(new THREE.Color('#E8EDF1'), snow).getStyle();
  return (
    <group position={[0, 0, -30]}>
      <mesh geometry={geo} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.92} color={snow > 0.01 ? snowC : '#FFFFFF'} />
      </mesh>
      {/* faded center dashes */}
      {Array.from({ length: 30 }).map((_, i) => (
        <mesh key={i} position={[0, 0.012, -88 + i * 6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[0.14, 2.6]} />
          <meshStandardMaterial color="#C9B26A" roughness={0.9} transparent opacity={0.55 * (1 - snow)} {...decal} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 4.75, 0.08, 0]} receiveShadow castShadow>
            <boxGeometry args={[2.5, 0.2, 180]} />
            <Mat c={snow > 0.01 ? new THREE.Color('#8E8A84').lerp(new THREE.Color('#F0F3F6'), snow).getStyle() : '#8E8A84'} r={0.95} />
          </mesh>
          <mesh position={[s * 3.52, 0.09, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.14, 0.22, 180]} />
            <Mat c="#A39E96" r={0.9} />
          </mesh>
        </group>
      ))}
      {/* far ground beyond the block */}
      <mesh position={[0, -0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[400, 400]} />
        <Mat c={snow > 0.01 ? '#D8DEE3' : '#2A2B2E'} r={1} />
      </mesh>
    </group>
  );
};

/** The whole street: both rows of buildings, road, lamps, wrecks, litter, smoke, skyline. */
export const City: React.FC<CityProps> = ({ night = false, lit4B = false, snow = 0, lamps = true, smoke = true, zMin = -80, zMax = 30, wind = 1 }) => (
  <group>
    <Road snow={snow} />
    {LEFT.filter((b) => b.z > zMin && b.z < zMax).map((b) => (
      <Building
        key={`L${b.z}`}
        p={[-FACADE_X, 0, b.z]}
        rotY={Math.PI / 2}
        w={b.w}
        floors={b.floors}
        brick={b.brick}
        seed={b.seed}
        night={night}
        shop={b.shop}
        tank={b.tank}
        snow={snow}
        special={b.shop === 'LAUNDROMAT' ? [B4.floor, B4.col] : undefined}
        specialLit={b.shop === 'LAUNDROMAT' ? lit4B : undefined}
      />
    ))}
    {RIGHT.filter((b) => b.z > zMin && b.z < zMax).map((b) => (
      <Building key={`R${b.z}`} p={[FACADE_X, 0, b.z]} rotY={-Math.PI / 2} w={b.w} floors={b.floors} brick={b.brick} seed={b.seed} night={night} shop={b.shop} tank={b.tank} snow={snow} />
    ))}
    {lit4B ? (
      <>
        <Glow p={[B4_WIN[0] + 0.4, B4_WIN[1], B4_WIN[2]]} s={4.2} c="#FFC46E" o={0.55} />
        <pointLight position={[B4_WIN[0] + 1.6, B4_WIN[1] - 0.4, B4_WIN[2]]} intensity={18} distance={14} decay={2} color="#FFB868" />
      </>
    ) : null}
    {[10, -6, -22, -38, -54].map((z, i) => (
      <Lamp key={`a${z}`} p={[-4.4, 0.18, z]} side={-1} on={night && lamps && i % 2 === 0} flick={i === 2} seed={i} />
    ))}
    {[2, -14, -30, -46, -62].map((z, i) => (
      <Lamp key={`b${z}`} p={[4.4, 0.18, z]} side={1} on={night && lamps && i === 1} flick seed={i + 7} />
    ))}
    <Wreck p={[2.0, 0, -9]} rotY={0.35} c="#7A8C96" />
    <Wreck p={[-1.6, 0, -24]} rotY={-0.5} burned tilt={0.05} />
    <Wreck p={[1.4, 0, -42]} rotY={2.8} c="#9A3A30" />
    <Wreck p={[-2.2, 0, 16]} rotY={-0.2} c="#C9B06A" />
    <TrashCan p={[-4.0, 0.18, -2]} rotY={0.6} />
    <TrashCan p={[4.2, 0.18, -20]} rotY={2.2} />
    <Hydrant p={[3.9, 0.18, 4]} />
    <Rubble n={snow > 0.5 ? 40 : 110} />
    <Litter n={snow > 0.5 ? 40 : 170} wind={wind} />
    {smoke ? <Smoke p={[-1.6, 1, -24]} c={night ? '#202024' : '#4A4A50'} o={night ? 0.35 : 0.45} /> : null}
    {smoke ? <Smoke p={[18, 8, -90]} c={night ? '#1A1A1E' : '#55555C'} s={2.4} h={34} o={0.35} lean={0.4} /> : null}
    <FarSkyline night={night} c={night ? '#1A1C22' : snow > 0.5 ? '#9AA2AA' : '#5A606A'} />
  </group>
);

/* ======================================================================
 * THE HORDE (instanced)
 * ==================================================================== */

export type HordeProps = {
  n: number;
  /** [xMin, xMax, zMin, zMax] where they start. */
  area: [number, number, number, number];
  seed?: number;
  /** World point they all shuffle toward (and face). */
  target?: V3;
  /** Units per second walked toward the target (0 = standing). */
  speed?: number;
  /** Stop this far from the target. */
  stopR?: number;
  /** 0..1 arms raised forward (1 = classic zombie reach, 1.6 = straight up at a window). */
  arms?: number;
  /** Fraction lying still on the ground. */
  down?: number;
  /** 0..1 decay: grayer heads, darker clothes. */
  rot?: number;
  /** Turn everyone toward the target even when standing. */
  face?: boolean;
  /** Circles left empty [x, z, r]. */
  keepOut?: [number, number, number][];
  /** 0..1 stand-up (h3: they rise from the ground). */
  rise?: number;
  /** Frame offset (f - start) for walking. */
  start?: number;
  s?: number;
};

const ZB_CLOTH = ['#4A5560', '#5C4B44', '#3E4A3E', '#6A5E4E', '#44404E', '#5E6266', '#7A4E3E', '#3A4A5A', '#6E6A5A', '#4E3E3A'];

/** A crowd of ball-headed zombie extras, shuffling. One draw call per body part for the whole crowd. */
export const Horde: React.FC<HordeProps> = ({ n, area, seed = 1, target, speed = 0, stopR = 2, arms = 1, down = 0, rot = 0.2, face = true, keepOut = [], rise = 1, start = 0, s = 1 }) => {
  const f = useCurrentFrame() - start;
  const refs = {
    leg: useRef<THREE.InstancedMesh>(null),
    body: useRef<THREE.InstancedMesh>(null),
    arm: useRef<THREE.InstancedMesh>(null),
    hand: useRef<THREE.InstancedMesh>(null),
    head: useRef<THREE.InstancedMesh>(null),
    face: useRef<THREE.InstancedMesh>(null),
    eye: useRef<THREE.InstancedMesh>(null),
    mouth: useRef<THREE.InstancedMesh>(null),
  };
  const geos = useMemo(
    () => ({
      leg: new THREE.CapsuleGeometry(0.085, 0.68, 4, 8).translate(0, -0.42, 0),
      body: new THREE.CapsuleGeometry(0.27, 0.48, 4, 12),
      arm: new THREE.CapsuleGeometry(0.07, 0.52, 4, 8).translate(0, -0.3, 0),
      hand: new THREE.SphereGeometry(0.085, 10, 8),
      head: new THREE.SphereGeometry(0.32, 20, 14),
      face: new THREE.SphereGeometry(0.22, 16, 12).scale(1, 0.8, 0.5),
      eye: new THREE.SphereGeometry(0.03, 8, 6).scale(1, 1, 0.4),
      mouth: new THREE.SphereGeometry(0.035, 8, 6).scale(1.4, 1, 0.4),
    }),
    [],
  );
  const pts = useMemo(() => {
    const out: { x: number; z: number; ph: number; c: number; dn: boolean; sp: number; lean: number }[] = [];
    let i = 0;
    let tries = 0;
    while (out.length < n && tries < n * 6) {
      tries++;
      const x = area[0] + h1(seed * 911 + i * 3) * (area[1] - area[0]);
      const z = area[2] + h1(seed * 911 + i * 3 + 1) * (area[3] - area[2]);
      i++;
      if (keepOut.some(([kx, kz, kr]) => (x - kx) ** 2 + (z - kz) ** 2 < kr * kr)) continue;
      if (out.some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < 0.55)) continue;
      out.push({ x, z, ph: h1(i * 7 + seed) * 100, c: Math.floor(h1(i * 13 + seed) * ZB_CLOTH.length), dn: h1(i * 17 + seed) < down, sp: 0.7 + h1(i * 19 + seed) * 0.6, lean: (h1(i * 23 + seed) - 0.5) * 0.3 });
    }
    return out;
  }, [n, area[0], area[1], area[2], area[3], seed, down, JSON.stringify(keepOut)]);
  useLayoutEffect(() => {
    const N = pts.length;
    const root = new THREE.Object3D();
    const loc = new THREE.Object3D();
    const M = new THREE.Matrix4();
    const col = new THREE.Color();
    const headBase = new THREE.Color('#C9D4A6');
    const headRot = new THREE.Color('#8E9C7A');
    const set = (r: React.RefObject<THREE.InstancedMesh>, k: number, px: number, py: number, pz: number, rx = 0, ry = 0, rz = 0, sc = 1) => {
      const m = r.current;
      if (!m) return;
      loc.position.set(px, py, pz);
      loc.rotation.set(rx, ry, rz);
      loc.scale.setScalar(sc);
      loc.updateMatrix();
      M.multiplyMatrices(root.matrix, loc.matrix);
      m.setMatrixAt(k, M);
    };
    pts.forEach((p, i) => {
      const t = Math.max(0, f) / 30;
      let x = p.x;
      let z = p.z;
      const walking = !p.dn && speed > 0;
      if (target && walking) {
        const dx = target[0] - p.x;
        const dz = target[2] - p.z;
        const d = Math.hypot(dx, dz);
        const go = Math.min(Math.max(0, d - stopR - h1(i) * 2), speed * p.sp * t);
        x += (dx / (d || 1)) * go;
        z += (dz / (d || 1)) * go;
      }
      const ry = target && face ? Math.atan2(target[0] - x, target[2] - z) + p.lean : h1(i * 29 + seed) * 6.28;
      const gait = (f + p.ph * 10) / (7 + p.sp * 2);
      const step = walking ? Math.sin(gait) : 0;
      const rockZ = (walking ? Math.sin(gait) * 0.08 : Math.sin(f / 23 + p.ph) * 0.04) + p.lean * 0.2;
      const r = Math.max(0, Math.min(1, rise + (h1(i * 31 + seed) - 0.5) * 0.6 * (1 - rise)));
      if (p.dn) {
        root.position.set(x, 0.3, z);
        root.rotation.set(-Math.PI / 2, 0, ry);
      } else {
        // rising: from lying on the back (r=0) to standing (r=1)
        const lie = 1 - r;
        root.position.set(x + Math.sin(f * 0.02 + p.ph) * 0.05, 0.3 * lie, z);
        root.rotation.set(-Math.PI / 2 * lie, ry, rockZ * r);
      }
      root.scale.setScalar(s * (0.92 + h1(i * 37 + seed) * 0.16));
      root.updateMatrix();
      const reach = p.dn ? 0 : arms;
      const armX = -reach * 1.35 + Math.sin(f / 11 + p.ph) * 0.08 * reach - Math.abs(step) * 0.05;
      const loll = Math.sin(f / 31 + p.ph) * 0.18;
      set(refs.leg, i * 2, -0.13, 0.85, 0, step * 0.35, 0, 0);
      set(refs.leg, i * 2 + 1, 0.13, 0.85, 0, -step * 0.35, 0, 0);
      set(refs.body, i, 0, 1.28, 0, 0.12 * reach, 0, 0);
      set(refs.arm, i * 2, -0.33, 1.52, 0.04, armX + step * 0.1, 0, 0.12);
      set(refs.arm, i * 2 + 1, 0.33, 1.52, 0.04, armX * (0.85 + h1(i) * 0.3) - step * 0.1, 0, -0.12);
      const hy = (ax: number) => [-0.62 * Math.sin(ax), 1.52 - Math.cos(ax) * 0.62] as const;
      const [lz, ly] = hy(armX + step * 0.1);
      const [rz, ry2] = hy(armX * (0.85 + h1(i) * 0.3) - step * 0.1);
      set(refs.hand, i * 2, -0.37, ly, 0.04 + lz);
      set(refs.hand, i * 2 + 1, 0.37, ry2, 0.04 + rz);
      const hx = 0.12 + loll * 0.4;
      set(refs.head, i, 0, 2.02, 0.04, hx, loll * 0.3, loll);
      // face parts ride on the head: build them from the head's frame
      const headM = new THREE.Matrix4().compose(new THREE.Vector3(0, 2.02, 0.04), new THREE.Quaternion().setFromEuler(new THREE.Euler(hx, loll * 0.3, loll)), new THREE.Vector3(1, 1, 1));
      const put = (r: React.RefObject<THREE.InstancedMesh>, k: number, px: number, py: number, pz: number) => {
        const m = r.current;
        if (!m) return;
        loc.position.set(px, py, pz);
        loc.rotation.set(0, 0, 0);
        loc.scale.setScalar(1);
        loc.updateMatrix();
        M.multiplyMatrices(root.matrix, headM).multiply(loc.matrix);
        m.setMatrixAt(k, M);
      };
      put(refs.face, i, 0, 0.0, 0.2);
      put(refs.eye, i * 2, -0.07, 0.05, 0.31);
      put(refs.eye, i * 2 + 1, 0.07, 0.05, 0.31);
      put(refs.mouth, i, 0, -0.07, 0.31);
      refs.body.current?.setColorAt(i, col.set(ZB_CLOTH[p.c]).multiplyScalar(1 - rot * 0.25));
      refs.arm.current?.setColorAt(i * 2, col.set(ZB_CLOTH[p.c]).multiplyScalar(1 - rot * 0.25));
      refs.arm.current?.setColorAt(i * 2 + 1, col.set(ZB_CLOTH[p.c]).multiplyScalar(1 - rot * 0.25));
      const hc = headBase.clone().lerp(headRot, Math.min(1, rot + h1(i * 41) * 0.3));
      refs.head.current?.setColorAt(i, hc);
      refs.hand.current?.setColorAt(i * 2, hc);
      refs.hand.current?.setColorAt(i * 2 + 1, hc);
    });
    for (const r of Object.values(refs)) {
      const m = r.current;
      if (!m) continue;
      const per = m === refs.leg.current || m === refs.arm.current || m === refs.hand.current || m === refs.eye.current ? 2 : 1;
      m.count = N * per;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  });
  const N = Math.max(1, pts.length);
  return (
    <group>
      <instancedMesh ref={refs.leg} args={[geos.leg, undefined, N * 2]} castShadow frustumCulled={false}>
        <meshStandardMaterial color="#2E3036" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={refs.body} args={[geos.body, undefined, N]} castShadow receiveShadow frustumCulled={false}>
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={refs.arm} args={[geos.arm, undefined, N * 2]} castShadow frustumCulled={false}>
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={refs.hand} args={[geos.hand, undefined, N * 2]} castShadow frustumCulled={false}>
        <meshStandardMaterial roughness={0.7} />
      </instancedMesh>
      <instancedMesh ref={refs.head} args={[geos.head, undefined, N]} castShadow receiveShadow frustumCulled={false}>
        <meshStandardMaterial roughness={0.6} />
      </instancedMesh>
      <instancedMesh ref={refs.face} args={[geos.face, undefined, N]} frustumCulled={false}>
        <meshStandardMaterial color="#141414" roughness={0.3} />
      </instancedMesh>
      <instancedMesh ref={refs.eye} args={[geos.eye, undefined, N * 2]} frustumCulled={false}>
        <meshStandardMaterial color="#DDE8D8" emissive="#CFE3C8" emissiveIntensity={0.7} />
      </instancedMesh>
      <instancedMesh ref={refs.mouth} args={[geos.mouth, undefined, N]} frustumCulled={false}>
        <meshStandardMaterial color="#CFE3C8" emissive="#CFE3C8" emissiveIntensity={0.4} />
      </instancedMesh>
    </group>
  );
};

/** A living survivor running (Person3D-like, quick), for a2/a3. */
export const Runner: React.FC<{ p: V3; rotY?: number; c?: string; run?: number }> = ({ p, rotY = 0, c = '#B5483A', run = 1 }) => {
  const f = useCurrentFrame();
  const cyc = Math.sin(f / 2.6) * run;
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <group rotation={[0.25 * run, 0, 0]}>
        {[-0.13, 0.13].map((x, i) => (
          <group key={x} position={[x, 0.85, 0]} rotation={[(i ? -1 : 1) * cyc * 0.9, 0, 0]}>
            <mesh position={[0, -0.42, 0]} castShadow>
              <capsuleGeometry args={[0.08, 0.7, 6, 10]} />
              <Mat c="#2A3A55" />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 1.25, 0]} castShadow>
          <capsuleGeometry args={[0.26, 0.5, 6, 16]} />
          <Mat c={c} />
        </mesh>
        {[-1, 1].map((sx) => (
          <group key={sx} position={[sx * 0.3, 1.5, 0]} rotation={[sx * cyc * 0.9, 0, sx * 0.15]}>
            <mesh position={[0, -0.3, 0]} castShadow>
              <capsuleGeometry args={[0.07, 0.5, 6, 10]} />
              <Mat c={c} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 2.02, 0]} castShadow>
          <sphereGeometry args={[0.32, 24, 16]} />
          <Mat c={K.skin} r={0.6} />
        </mesh>
        <mesh position={[0, 2.03, 0.2]} scale={[1, 0.8, 0.5]}>
          <sphereGeometry args={[0.22, 20, 14]} />
          <Mat c="#111111" r={0.3} />
        </mesh>
        {[-0.07, 0.07].map((x) => (
          <mesh key={x} position={[x, 2.07, 0.315]} scale={[1.2, 1.5, 0.4]}>
            <sphereGeometry args={[0.024, 10, 8]} />
            <Mat c="#FFFFFF" e="#FFFFFF" ei={0.6} />
          </mesh>
        ))}
        <mesh position={[0, 1.97, 0.315]}>
          <sphereGeometry args={[0.03, 10, 8]} />
          <Mat c="#FFFFFF" e="#FFFFFF" ei={0.6} />
        </mesh>
      </group>
    </group>
  );
};

/* ======================================================================
 * KEVIN THE CROW
 * ==================================================================== */

export type CrowProps = {
  p: V3;
  rotY?: number;
  s?: number;
  /** 0 = folded, 1 = flapping hard. */
  flap?: number;
  /** Head tilt (radians, the curious side-eye). */
  tilt?: number;
  /** Head turn (radians). */
  turn?: number;
  /** 0..1 peck down. */
  peck?: number;
  /** Little hop height. */
  hop?: number;
  /** Open beak (caw). */
  caw?: number;
};

/** Kevin: glossy black crow with a blue sheen, a cartoon eye glint and big feet. About 0.5 units long at s = 1. */
export const Crow: React.FC<CrowProps> = ({ p, rotY = 0, s = 1, flap = 0, tilt = 0, turn = 0, peck = 0, hop = 0, caw = 0 }) => {
  const f = useCurrentFrame();
  const beat = flap > 0 ? Math.sin(f * 0.9) * (0.4 + flap * 0.9) : 0;
  const fold = flap > 0 ? 0 : 1;
  const ink = '#16171D';
  const sheen = '#2A3550';
  const bob = Math.sin(f / 9) * 0.006;
  return (
    <group position={[p[0], p[1] + hop + bob, p[2]]} rotation={[0, rotY, 0]} scale={s}>
      {/* body */}
      <mesh position={[0, 0.2, 0]} rotation={[0.35, 0, 0]} scale={[0.85, 0.85, 1.35]} castShadow>
        <sphereGeometry args={[0.13, 20, 16]} />
        <meshStandardMaterial color={ink} roughness={0.32} metalness={0.15} emissive={sheen} emissiveIntensity={0.18} />
      </mesh>
      {/* tail fan */}
      {[-0.035, 0, 0.035].map((x, i) => (
        <mesh key={x} position={[x, 0.15, -0.17]} rotation={[0.45, x * 3, 0]} castShadow>
          <boxGeometry args={[0.045, 0.012, 0.18]} />
          <meshStandardMaterial color={i === 1 ? '#1E2028' : ink} roughness={0.4} />
        </mesh>
      ))}
      {/* wings: folded along the sides, or flapping from the shoulders */}
      {[-1, 1].map((sd) => (
        <group key={sd} position={[sd * 0.09, 0.26, 0.02]} rotation={[fold * 0.3, 0, sd * (fold ? 0.15 : -0.2 + beat)]}>
          <mesh position={[sd * (fold ? 0.0 : 0.17), fold ? -0.04 : 0, fold ? -0.06 : 0]} rotation={[0, fold ? sd * 0.1 : 0, 0]} scale={fold ? [0.35, 0.6, 1.3] : [1.6, 0.12, 0.75]} castShadow>
            <sphereGeometry args={[0.12, 14, 10]} />
            <meshStandardMaterial color={ink} roughness={0.35} metalness={0.12} emissive={sheen} emissiveIntensity={0.14} />
          </mesh>
          {fold
            ? null
            : [0, 1, 2, 3].map((k) => (
                <mesh key={k} position={[sd * (0.3 + k * 0.025), -0.005, 0.03 - k * 0.04]} rotation={[0, sd * (0.2 + k * 0.15), 0]}>
                  <boxGeometry args={[0.12, 0.01, 0.03]} />
                  <meshStandardMaterial color={ink} roughness={0.4} />
                </mesh>
              ))}
        </group>
      ))}
      {/* legs + feet */}
      {[-0.045, 0.045].map((x) => (
        <group key={x} position={[x, 0.07, 0.02]}>
          <mesh position={[0, -0.03, 0]}>
            <cylinderGeometry args={[0.009, 0.009, 0.1, 6]} />
            <Mat c="#2A2A2E" />
          </mesh>
          {[-0.4, 0, 0.4].map((a) => (
            <mesh key={a} position={[Math.sin(a) * 0.03, -0.075, Math.cos(a) * 0.03]} rotation={[Math.PI / 2, 0, -a]}>
              <capsuleGeometry args={[0.007, 0.05, 3, 5]} />
              <Mat c="#2A2A2E" />
            </mesh>
          ))}
        </group>
      ))}
      {/* head */}
      <group position={[0, 0.33, 0.13]} rotation={[peck * 0.9, turn, tilt]}>
        <mesh castShadow>
          <sphereGeometry args={[0.085, 18, 14]} />
          <meshStandardMaterial color={ink} roughness={0.3} metalness={0.15} emissive={sheen} emissiveIntensity={0.18} />
        </mesh>
        {/* beak: upper and lower, opens to caw */}
        <mesh position={[0, 0.0, 0.11]} rotation={[Math.PI / 2 - 0.05 - caw * 0.25, 0, 0]} scale={[1, 1, 0.7]}>
          <coneGeometry args={[0.032, 0.1, 10]} />
          <Mat c="#2B2C30" r={0.35} />
        </mesh>
        <mesh position={[0, -0.018, 0.1]} rotation={[Math.PI / 2 + 0.1 + caw * 0.3, 0, 0]} scale={[0.9, 0.9, 0.5]}>
          <coneGeometry args={[0.026, 0.085, 10]} />
          <Mat c="#2B2C30" r={0.35} />
        </mesh>
        {[-1, 1].map((sd) => (
          <group key={sd}>
            <mesh position={[sd * 0.058, 0.022, 0.05]} scale={[0.5, 1, 1]}>
              <sphereGeometry args={[0.022, 10, 8]} />
              <meshStandardMaterial color="#0A0A0C" roughness={0.1} />
            </mesh>
            <mesh position={[sd * 0.066, 0.03, 0.058]}>
              <sphereGeometry args={[0.007, 6, 5]} />
              <meshStandardMaterial color="#FFFFFF" emissive="#FFFFFF" emissiveIntensity={0.8} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

/* ======================================================================
 * FLIES, BACTERIA GLOW, STRINGS
 * ==================================================================== */

/** A buzzing swarm of blowflies around a point (instanced dots with tiny wing glints). */
export const Flies: React.FC<{ p: V3; n?: number; r?: number; seed?: number; s?: number; c?: string }> = ({ p, n = 40, r = 0.8, seed = 1, s = 1, c = '#1A2A22' }) => {
  const f = useCurrentFrame();
  const ref = useRef<THREE.InstancedMesh>(null);
  const wref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.SphereGeometry(0.03, 8, 6).scale(1, 0.8, 1.5), []);
  const wgeo = useMemo(() => new THREE.PlaneGeometry(0.05, 0.03), []);
  useLayoutEffect(() => {
    const m = ref.current;
    const w = wref.current;
    if (!m || !w) return;
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const ph = h1(i * 3 + seed) * 6.28;
      const sp = 0.06 + h1(i * 5 + seed) * 0.08;
      const rr = r * (0.4 + h1(i * 7 + seed) * 0.6);
      const a = f * sp + ph;
      const x = Math.cos(a) * rr + Math.sin(f * 0.31 + i) * 0.06;
      const y = Math.sin(a * 1.7 + ph) * rr * 0.5 + Math.sin(f * 0.5 + i * 2) * 0.04;
      const z = Math.sin(a) * rr;
      o.position.set(p[0] + x, p[1] + y, p[2] + z);
      o.rotation.set(0, -a, 0);
      o.scale.setScalar(s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      o.position.y += 0.03 * s;
      o.rotation.set(Math.sin(f * 2.5 + i) * 0.8, -a, 0);
      o.updateMatrix();
      w.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
    w.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      <instancedMesh ref={ref} args={[geo, undefined, n]} frustumCulled={false}>
        <meshStandardMaterial color={c} roughness={0.25} metalness={0.5} emissive="#0E3A26" emissiveIntensity={0.3} />
      </instancedMesh>
      <instancedMesh ref={wref} args={[wgeo, undefined, n]} frustumCulled={false}>
        <meshBasicMaterial color="#DDEAF2" transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} />
      </instancedMesh>
    </group>
  );
};

/** Puppet strings: thin glowing threads from points up into the dark (the fungus pulling you). */
export const Strings: React.FC<{ pts: V3[]; top?: number; o?: number; c?: string; sway?: number }> = ({ pts, top = 14, o = 0.8, c = '#E8E2A0', sway: sw = 1 }) => {
  const f = useCurrentFrame();
  return (
    <group>
      {pts.map((pt, i) => {
        const tx = pt[0] + Math.sin(f * 0.03 + i) * 0.4 * sw;
        const len = top - pt[1];
        const dx = tx - pt[0];
        const ang = Math.atan2(dx, len);
        return (
          <group key={i} position={pt} rotation={[0, 0, -ang]}>
            <mesh position={[0, len / 2, 0]}>
              <cylinderGeometry args={[0.008, 0.008, Math.hypot(len, dx), 4]} />
              <meshBasicMaterial color={c} transparent opacity={o} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.035, 8, 6]} />
              <meshBasicMaterial color={c} transparent opacity={o} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

/** Fungal threads: pale glowing hyphae wrapping a body part (a group of wavy tubes along a segment). */
export const Hyphae: React.FC<{ from: V3; to: V3; n?: number; r?: number; grow?: number; seed?: number; c?: string }> = ({ from, to, n = 5, r = 0.05, grow = 1, seed = 1, c = '#F2E6A8' }) => {
  const curves = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const dir = b.clone().sub(a);
    const side = new THREE.Vector3(0, 1, 0).cross(dir).normalize();
    if (side.lengthSq() < 0.01) side.set(1, 0, 0);
    const up = dir.clone().cross(side).normalize();
    return Array.from({ length: n }).map((_, k) => {
      const ph = (k / n) * Math.PI * 2 + seed;
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        const ang = ph + t * 6 + Math.sin(t * 9 + k) * 0.4;
        pts.push(a.clone().lerp(b, t).add(side.clone().multiplyScalar(Math.cos(ang) * r)).add(up.clone().multiplyScalar(Math.sin(ang) * r)));
      }
      return new THREE.CatmullRomCurve3(pts);
    });
  }, [from[0], from[1], from[2], to[0], to[1], to[2], n, r, seed]);
  const g = Math.max(0.001, Math.min(1, grow));
  return (
    <group>
      {curves.map((cv, k) => (
        <mesh key={k}>
          <tubeGeometry args={[new THREE.CatmullRomCurve3(cv.getPoints(30).slice(0, Math.max(2, Math.round(31 * g)))), 24, 0.006 + r * 0.06, 4, false]} />
          <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.9} roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
};

/* ======================================================================
 * RAINFOREST + ZOMBIE ANT
 * ==================================================================== */

/** A big tropical leaf with a midrib and side veins. Built lying along +z from the stem at the origin. */
export const Leaf: React.FC<{ p: V3; rot?: V3; s?: number; c?: string }> = ({ p, rot = [0, 0, 0], s = 1, c = '#3E7A3A' }) => (
  <group position={p} rotation={rot} scale={s}>
    <mesh position={[0, 0, 0.6]} scale={[0.42, 0.025, 0.62]} castShadow receiveShadow>
      <sphereGeometry args={[1, 24, 12]} />
      <meshStandardMaterial color={c} roughness={0.55} />
    </mesh>
    <mesh position={[0, 0.026, 0.6]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.012, 0.02, 1.22, 6]} />
      <meshStandardMaterial color="#A9C878" roughness={0.6} />
    </mesh>
  </group>
);

/** The zombie ant. Glossy carpenter ant, legs walking, x-ray mode shows the fungus wrapping its muscles. stalk grows from its head. */
export const Ant: React.FC<{ p: V3; rotY?: number; s?: number; walk?: number; xray?: number; stalk?: number; bite?: number; climb?: number }> = ({ p, rotY = 0, s = 1, walk = 0, xray = 0, stalk = 0, bite = 0, climb = 0 }) => {
  const f = useCurrentFrame();
  const shell = '#24160F';
  const op = 1 - xray * 0.55;
  const m = <meshStandardMaterial color={shell} roughness={0.25} metalness={0.2} transparent={xray > 0} opacity={op} depthWrite={xray < 0.3} />;
  const cyc = (k: number) => Math.sin(f * 0.45 + k * 2.1) * walk;
  return (
    <group position={p} rotation={[-climb, rotY, 0]} scale={s}>
      {/* abdomen, thorax, head */}
      <mesh position={[0, 0.12, -0.22]} scale={[1, 0.85, 1.3]} castShadow>
        <sphereGeometry args={[0.1, 18, 14]} />
        {m}
      </mesh>
      <mesh position={[0, 0.12, -0.06]} scale={[0.8, 0.7, 1.4]} castShadow>
        <sphereGeometry args={[0.055, 14, 10]} />
        {m}
      </mesh>
      <group position={[0, 0.14, 0.07]} rotation={[bite * 0.5, 0, 0]}>
        <mesh scale={[1, 0.9, 1]} castShadow>
          <sphereGeometry args={[0.065, 16, 12]} />
          {m}
        </mesh>
        {[-1, 1].map((sd) => (
          <group key={sd}>
            {/* eyes */}
            <mesh position={[sd * 0.05, 0.02, 0.03]}>
              <sphereGeometry args={[0.014, 8, 6]} />
              <meshStandardMaterial color="#0A0A0A" roughness={0.1} />
            </mesh>
            {/* antennae */}
            <mesh position={[sd * 0.03, 0.06, 0.04]} rotation={[0.8 + Math.sin(f * 0.2 + sd) * 0.15, 0, sd * -0.5]}>
              <cylinderGeometry args={[0.004, 0.006, 0.13, 4]} />
              <meshStandardMaterial color={shell} />
            </mesh>
            {/* mandibles: close on bite */}
            <mesh position={[sd * (0.025 - bite * 0.012), -0.02, 0.07]} rotation={[0, sd * (0.5 - bite * 0.5), 0]}>
              <coneGeometry args={[0.012, 0.05, 5]} />
              <meshStandardMaterial color="#3A2416" roughness={0.3} />
            </mesh>
          </group>
        ))}
        {/* the stalk bursting from the head */}
        {stalk > 0.01 ? (
          <group position={[0, 0.04, -0.01]} rotation={[-0.3, 0, 0]}>
            <mesh position={[0, 0.22 * stalk, 0]}>
              <cylinderGeometry args={[0.006, 0.014, 0.44 * stalk, 6]} />
              <meshStandardMaterial color="#CDB98A" roughness={0.7} />
            </mesh>
            {stalk > 0.7 ? (
              <mesh position={[0, 0.44 * stalk - 0.08, 0]} scale={[1, 1.6, 1]}>
                <sphereGeometry args={[0.022 * (stalk - 0.6) * 2.5, 10, 8]} />
                <meshStandardMaterial color="#B89A62" roughness={0.6} emissive="#F2D27A" emissiveIntensity={0.2} />
              </mesh>
            ) : null}
          </group>
        ) : null}
      </group>
      {/* legs: three pairs from the thorax */}
      {[-0.1, -0.06, -0.02].map((z, k) =>
        [-1, 1].map((sd) => (
          <group key={`${k}${sd}`} position={[sd * 0.03, 0.11, z]} rotation={[cyc(k + (sd > 0 ? 1 : 0)) * 0.4, sd * (0.5 - k * 0.5), sd * -1.0]}>
            <mesh position={[0, -0.07, 0]}>
              <cylinderGeometry args={[0.006, 0.008, 0.14, 4]} />
              <meshStandardMaterial color={shell} transparent={xray > 0} opacity={op} />
            </mesh>
            <group position={[0, -0.14, 0]} rotation={[0, 0, sd * 1.4]}>
              <mesh position={[0, -0.06, 0]}>
                <cylinderGeometry args={[0.004, 0.006, 0.12, 4]} />
                <meshStandardMaterial color={shell} transparent={xray > 0} opacity={op} />
              </mesh>
            </group>
            {xray > 0.05 ? <Hyphae from={[0, 0, 0]} to={[0, -0.14, 0]} n={3} r={0.008} grow={xray} seed={k * 3 + sd} /> : null}
          </group>
        )),
      )}
      {xray > 0.05 ? (
        <>
          <Hyphae from={[0, 0.12, -0.32]} to={[0, 0.12, -0.12]} n={6} r={0.05} grow={xray} seed={2} />
          <Hyphae from={[0, 0.12, -0.11]} to={[0, 0.13, 0.0]} n={5} r={0.03} grow={xray} seed={5} />
        </>
      ) : null}
    </group>
  );
};

/* ======================================================================
 * LAB PRECEDENTS: rat + cat smell, the ogre mask, the outbreak graph, thermometer, calendar
 * ==================================================================== */

export const Rat: React.FC<{ p: V3; rotY?: number; s?: number; walk?: number; sniff?: number }> = ({ p, rotY = 0, s = 1, walk = 0, sniff = 0 }) => {
  const f = useCurrentFrame();
  const fur = '#8E8A86';
  const bob = Math.abs(Math.sin(f * 0.5)) * 0.02 * walk;
  const tail = useMemo(() => new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.08, -0.22), new THREE.Vector3(0.05, 0.05, -0.4), new THREE.Vector3(-0.04, 0.03, -0.58), new THREE.Vector3(0.06, 0.02, -0.75)]), []);
  return (
    <group position={[p[0], p[1] + bob, p[2]]} rotation={[0, rotY, 0]} scale={s}>
      <mesh position={[0, 0.12, -0.05]} scale={[0.75, 0.7, 1.3]} castShadow>
        <sphereGeometry args={[0.15, 18, 14]} />
        <Mat c={fur} r={0.9} />
      </mesh>
      <group position={[0, 0.14, 0.15]} rotation={[Math.sin(f * 0.6) * 0.08 * sniff, 0, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <coneGeometry args={[0.08, 0.2, 14]} />
          <Mat c={fur} r={0.9} />
        </mesh>
        <mesh position={[0, 0, 0.1]}>
          <sphereGeometry args={[0.018, 8, 6]} />
          <Mat c="#E8A0A8" />
        </mesh>
        {[-1, 1].map((sd) => (
          <group key={sd}>
            <mesh position={[sd * 0.06, 0.07, -0.03]} rotation={[0, 0, sd * 0.3]} scale={[1, 1, 0.3]}>
              <sphereGeometry args={[0.045, 12, 8]} />
              <Mat c="#D8A8A8" />
            </mesh>
            <mesh position={[sd * 0.04, 0.03, 0.03]}>
              <sphereGeometry args={[0.012, 8, 6]} />
              <meshStandardMaterial color="#0A0A0A" roughness={0.1} />
            </mesh>
          </group>
        ))}
      </group>
      <mesh>
        <tubeGeometry args={[tail, 20, 0.012, 5, false]} />
        <Mat c="#D8A8A8" />
      </mesh>
      {[-0.07, 0.07].map((x) =>
        [-0.12, 0.05].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 0.03, z]}>
            <sphereGeometry args={[0.025, 8, 6]} />
            <Mat c="#D8A8A8" />
          </mesh>
        )),
      )}
    </group>
  );
};

/** A sleeping orange cat (for the toxoplasma beat). */
export const Cat: React.FC<{ p: V3; rotY?: number; s?: number }> = ({ p, rotY = 0, s = 1 }) => {
  const f = useCurrentFrame();
  const fur = '#D98A3A';
  const breathe = 1 + Math.sin(f / 20) * 0.03;
  return (
    <group position={p} rotation={[0, rotY, 0]} scale={s}>
      <mesh position={[0, 0.28, 0]} scale={[1.2, 0.75 * breathe, 0.9]} castShadow>
        <sphereGeometry args={[0.35, 22, 16]} />
        <Mat c={fur} r={0.9} />
      </mesh>
      <mesh position={[0.36, 0.42, 0.1]} castShadow>
        <sphereGeometry args={[0.2, 18, 14]} />
        <Mat c={fur} r={0.9} />
      </mesh>
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[0.38 + sd * 0.0, 0.6, 0.1 + sd * 0.11]} rotation={[sd * 0.3, 0, -0.1]} castShadow>
          <coneGeometry args={[0.07, 0.14, 4]} />
          <Mat c={fur} r={0.9} />
        </mesh>
      ))}
      {[-1, 1].map((sd) => (
        <mesh key={`e${sd}`} position={[0.54, 0.45, 0.1 + sd * 0.07]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.025, 0.006, 4, 10, Math.PI]} />
          <Mat c="#2A1A10" />
        </mesh>
      ))}
      <mesh position={[-0.35, 0.12, 0.2]} rotation={[0, 0.6, Math.PI / 2]}>
        <capsuleGeometry args={[0.05, 0.5, 4, 8]} />
        <Mat c={fur} r={0.9} />
      </mesh>
      {/* stripes */}
      {[-0.15, 0, 0.15].map((x) => (
        <mesh key={x} position={[x, 0.52, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.35]}>
          <torusGeometry args={[0.07, 0.02, 4, 10, Math.PI]} />
          <Mat c="#B86A26" />
        </mesh>
      ))}
    </group>
  );
};

/** Researcher in the scary "ogre" mask (a ball-head extra with a rubber mask), for the crow memory beat. */
export const OgreMask: React.FC<{ p: V3; rotY?: number }> = ({ p, rotY = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <mesh position={[0, 2.04, 0.04]} scale={[1.05, 1.1, 1.05]} castShadow>
      <sphereGeometry args={[0.33, 22, 16]} />
      <Mat c="#8C9A5A" r={0.5} />
    </mesh>
    {[-1, 1].map((sd) => (
      <group key={sd}>
        <mesh position={[sd * 0.2, 2.38, 0.05]} rotation={[0, 0, sd * -0.5]}>
          <coneGeometry args={[0.06, 0.2, 8]} />
          <Mat c="#E8E0C8" r={0.5} />
        </mesh>
        <mesh position={[sd * 0.12, 2.1, 0.33]} scale={[1.2, 0.6, 0.4]}>
          <sphereGeometry args={[0.06, 10, 8]} />
          <Mat c="#FFE27A" e="#FFC23A" ei={0.5} />
        </mesh>
        <mesh position={[sd * 0.12, 2.2, 0.32]} rotation={[0, 0, sd * 0.5]}>
          <boxGeometry args={[0.14, 0.035, 0.04]} />
          <Mat c="#2A2A1A" />
        </mesh>
      </group>
    ))}
    <mesh position={[0, 1.92, 0.31]} rotation={[0, 0, Math.PI]}>
      <torusGeometry args={[0.1, 0.022, 6, 14, Math.PI]} />
      <Mat c="#3A1A12" />
    </mesh>
    {[-0.06, 0.06].map((x) => (
      <mesh key={x} position={[x, 1.88, 0.34]}>
        <coneGeometry args={[0.022, 0.07, 5]} />
        <Mat c="#F2EEDC" />
      </mesh>
    ))}
  </group>
);

/** Chalkboard graph of an outbreak model: the living fall, the zombies rise, the lines cross. */
export const OutbreakBoard: React.FC<{ p: V3; draw: number; rotY?: number }> = ({ p, draw, rotY = 0 }) => {
  const curves = useMemo(() => {
    const mk = (fn: (t: number) => number) => new THREE.CatmullRomCurve3(Array.from({ length: 24 }).map((_, i) => new THREE.Vector3(-2.4 + (i / 23) * 4.8, fn(i / 23), 0)));
    return {
      living: mk((t) => -1.2 + 2.3 / (1 + Math.exp((t - 0.45) * 12))),
      dead: mk((t) => -1.2 + 2.3 / (1 + Math.exp(-(t - 0.45) * 12))),
    };
  }, []);
  const d = Math.max(0.02, Math.min(1, draw));
  const part = (c: THREE.CatmullRomCurve3) => new THREE.CatmullRomCurve3(c.getPoints(60).slice(0, Math.max(2, Math.round(61 * d))));
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <B p={[0, 0, -0.08]} s={[6, 3.6, 0.12]} c="#6A4A30" />
      <B p={[0, 0, 0]} s={[5.7, 3.3, 0.06]} c="#1E3A2E" r={0.95} cast={false} />
      <B p={[-2.5, 0, 0.05]} s={[0.03, 2.8, 0.02]} c="#DAD6C8" cast={false} />
      <B p={[0, -1.35, 0.05]} s={[5.2, 0.03, 0.02]} c="#DAD6C8" cast={false} />
      <mesh position={[0, 0, 0.07]}>
        <tubeGeometry args={[part(curves.living), 60, 0.035, 5, false]} />
        <meshStandardMaterial color="#F3E9D2" emissive="#F3E9D2" emissiveIntensity={0.3} />
      </mesh>
      <mesh position={[0, 0, 0.07]}>
        <tubeGeometry args={[part(curves.dead), 60, 0.035, 5, false]} />
        <meshStandardMaterial color="#9DD47E" emissive="#9DD47E" emissiveIntensity={0.4} />
      </mesh>
    </group>
  );
};

/** Big glass thermometer; level 0..1. */
export const Thermometer: React.FC<{ p: V3; level: number; s?: number; c?: string }> = ({ p, level, s = 1, c = '#D8402F' }) => (
  <group position={p} scale={s}>
    <mesh position={[0, 1.2, 0]}>
      <cylinderGeometry args={[0.16, 0.16, 2.4, 20, 1, true]} />
      <meshStandardMaterial color="#E8F2F8" transparent opacity={0.35} roughness={0.05} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
    <mesh position={[0, 2.4, 0]}>
      <sphereGeometry args={[0.16, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial color="#E8F2F8" transparent opacity={0.35} roughness={0.05} depthWrite={false} />
    </mesh>
    <mesh position={[0, 0, 0]}>
      <sphereGeometry args={[0.3, 20, 14]} />
      <meshStandardMaterial color={c} roughness={0.25} emissive={c} emissiveIntensity={0.25} />
    </mesh>
    <mesh position={[0, (2.2 * level) / 2 + 0.1, 0]}>
      <cylinderGeometry args={[0.08, 0.08, Math.max(0.01, 2.2 * level), 12]} />
      <meshStandardMaterial color={c} roughness={0.25} emissive={c} emissiveIntensity={0.25} />
    </mesh>
    {Array.from({ length: 9 }).map((_, i) => (
      <mesh key={i} position={[0.2, 0.3 + i * 0.24, 0]}>
        <boxGeometry args={[i % 2 ? 0.08 : 0.16, 0.02, 0.02]} />
        <meshStandardMaterial color="#F3E9D2" />
      </mesh>
    ))}
  </group>
);

/** Tear-off wall calendar; pages flip off the top as `flip` grows (number of pages gone). */
export const Calendar: React.FC<{ p: V3; flip: number; rotY?: number }> = ({ p, flip, rotY = 0 }) => {
  const k = Math.floor(flip);
  const fr = flip - k;
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <B p={[0, 0, -0.04]} s={[1.6, 2.0, 0.08]} c="#3A3632" />
      <B p={[0, 0.82, 0.02]} s={[1.5, 0.3, 0.04]} c="#C8402E" />
      <B p={[0, -0.1, 0.01]} s={[1.44, 1.5, 0.03]} c="#F2EEE4" cast={false} />
      {/* flying page */}
      <group position={[0, 0.65, 0.05]} rotation={[-fr * 2.4, 0, fr * 0.6]}>
        <mesh position={[0, -0.75, 0]}>
          <planeGeometry args={[1.44, 1.5]} />
          <meshStandardMaterial color={k % 2 ? '#EDE7D8' : '#F6F2E8'} side={THREE.DoubleSide} />
        </mesh>
        {[0.25, 0.0, -0.25].map((y) => (
          <mesh key={y} position={[0, -0.75 + y, 0.005]}>
            <planeGeometry args={[1.1, 0.06]} />
            <meshStandardMaterial color="#9A948A" />
          </mesh>
        ))}
      </group>
    </group>
  );
};

/* ======================================================================
 * STAIRWELL + ROOFTOP
 * ==================================================================== */

/** A tenement stairwell: switchback flights, landings, railings, a flickering emergency light, a door marked on each floor. */
export const Stairwell: React.FC<{ floors?: number; doorLabel?: (fl: number) => string | null; flick?: boolean; cut?: boolean; flights?: number }> = ({ floors = 6, doorLabel, flick = true, cut = false, flights }) => {
  const f = useCurrentFrame();
  const steps = 10;
  const rise = FH / 2 / steps;
  const run = 0.32;
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.BoxGeometry(1.6, rise, run + 0.02), [rise]);
  // flights: only build this many flights (cutaway shots drop the ones above so nothing hides Vee)
  const nFlights = Math.min(floors * 2, flights ?? floors * 2);
  const total = nFlights * steps;
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    for (let i = 0; i < total; i++) {
      const flight = Math.floor(i / steps);
      const k = i % steps;
      const dir = flight % 2 === 0 ? 1 : -1;
      const x = flight % 2 === 0 ? -0.85 : 0.85;
      const z = dir > 0 ? -k * run : -(steps - 1 - k) * run;
      o.position.set(x, flight * (FH / 2) + (k + 0.5) * rise, z - 0.6);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, [total]);
  const lit = flick ? (h1(Math.floor(f / 4)) > 0.8 ? 0.25 : 1) : 1;
  return (
    <group>
      <instancedMesh ref={ref} args={[geo, undefined, total]} castShadow receiveShadow>
        <meshStandardMaterial color="#7A7670" roughness={0.9} />
      </instancedMesh>
      {Array.from({ length: nFlights + 1 }).map((_, i) => (
        <group key={i}>
          {/* landings: alternate front and back */}
          <B p={[0, i * (FH / 2) - 0.08, i % 2 === 0 ? 0.35 : -0.6 - steps * run - 0.55]} s={[3.6, 0.16, 1.3]} c="#6E6A64" />
          {/* railing post */}
          <Cyl p={[0, i * (FH / 2) + 0.5, i % 2 === 0 ? -0.1 : -0.6 - steps * run - 0.1]} r={0.03} h={1} c="#2E4A3A" m={0.4} />
        </group>
      ))}
      {/* walls */}
      <B p={[-1.85, floors * FH * 0.5, -2.2]} s={[0.1, floors * FH + 2, 6.4]} c="#B8B0A0" cast={false} />
      {cut ? null : <B p={[1.85, floors * FH * 0.5, -2.2]} s={[0.1, floors * FH + 2, 6.4]} c="#A8A090" cast={false} />}
      <B p={[0, floors * FH * 0.5, -5.4]} s={[3.8, floors * FH + 2, 0.1]} c="#B0A898" cast={false} />
      {/* doors on the front landings, with numbers */}
      {Array.from({ length: floors }).map((_, fl) => {
        const y = fl * FH;
        const lab = doorLabel ? doorLabel(fl) : null;
        return (
          <group key={fl} position={[-1.78, y, 0.35]}>
            <B p={[0.05, 1.05, 0]} s={[0.06, 2.1, 1.0]} c={fl === 3 ? '#5A2E2A' : '#3E4A56'} />
            <mesh position={[0.1, 1.1, 0.3]}>
              <sphereGeometry args={[0.04, 8, 6]} />
              <Mat c="#C9B06A" m={0.8} r={0.3} />
            </mesh>
            {lab ? <DoorPlate p={[0.12, 1.75, 0]} text={lab} /> : null}
            <mesh position={[0.15, 2.6, 0.9]}>
              <boxGeometry args={[0.1, 0.12, 0.3]} />
              <meshStandardMaterial color="#2A2A2A" emissive="#9AF0A0" emissiveIntensity={0.6 * lit} />
            </mesh>
            <pointLight position={[0.6, 2.4, 0.9]} intensity={4 * lit} distance={5} decay={2} color="#CFE8D0" />
          </group>
        );
      })}
    </group>
  );
};

const DoorPlate: React.FC<{ p: V3; text: string }> = ({ p, text }) => {
  const tex = useTex(
    256,
    128,
    (ctx, W, H) => {
      ctx.fillStyle = '#E8E0CC';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#1A1A1A';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = font(84);
      ctx.fillText(text, W / 2, H / 2 + 4);
    },
    [text],
  );
  return (
    <mesh position={p} rotation={[0, Math.PI / 2, 0]}>
      <planeGeometry args={[0.44, 0.22]} />
      <meshStandardMaterial map={tex} roughness={0.6} {...decal} />
    </mesh>
  );
};

/** Bird's nest woven from twigs, lined with bright red hair (yours). */
export const Nest: React.FC<{ p: V3; s?: number; hair?: number }> = ({ p, s = 1, hair = 1 }) => {
  const twigs = useMemo(
    () =>
      Array.from({ length: 46 }).map((_, i) => ({
        a: (i / 46) * Math.PI * 2 + h1(i) * 0.3,
        y: h1(i * 3) * 0.12,
        r: 0.28 + h1(i * 5) * 0.08,
        tilt: (h1(i * 7) - 0.5) * 0.8,
      })),
    [],
  );
  return (
    <group position={p} scale={s}>
      {twigs.map((t, i) => (
        <mesh key={i} position={[Math.cos(t.a) * t.r, t.y, Math.sin(t.a) * t.r]} rotation={[t.tilt, -t.a, 0.3]} castShadow>
          <cylinderGeometry args={[0.012, 0.016, 0.38, 4]} />
          <Mat c={i % 3 ? '#5A4430' : '#6E5640'} r={1} />
        </mesh>
      ))}
      <mesh position={[0, 0.02, 0]} scale={[1, 0.35, 1]}>
        <sphereGeometry args={[0.27, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        <Mat c="#4A3828" r={1} />
      </mesh>
      {hair > 0.01
        ? Array.from({ length: 12 }).map((_, i) => (
            <mesh key={`h${i}`} position={[0, 0.07 + (i % 3) * 0.02, 0]} rotation={[Math.PI / 2 + (h1(i) - 0.5) * 0.3, 0, (i / 12) * Math.PI * 2]} scale={hair}>
              <torusGeometry args={[0.18 + (i % 4) * 0.02, 0.012, 5, 18, Math.PI * (0.6 + h1(i * 9) * 0.6)]} />
              <Mat c={K.hair} r={0.7} />
            </mesh>
          ))
        : null}
    </group>
  );
};

/** Portable radio with a handle, speaker grille and antenna. */
export const Radio: React.FC<{ p: V3; rotY?: number; s?: number; on?: boolean }> = ({ p, rotY = 0, s = 1, on = false }) => {
  const f = useCurrentFrame();
  const pulse = on ? 1 + Math.abs(Math.sin(f * 0.5)) * 0.04 : 1;
  return (
    <group position={p} rotation={[0, rotY, 0]} scale={s}>
      <B p={[0, 0.25, 0]} s={[0.8, 0.5, 0.26]} c="#B5483A" r={0.5} />
      <mesh position={[-0.18, 0.25, 0.135]} rotation={[Math.PI / 2, 0, 0]} scale={[pulse, 1, pulse]}>
        <cylinderGeometry args={[0.15, 0.15, 0.02, 24]} />
        <Mat c="#2A2A2E" r={0.8} />
      </mesh>
      <B p={[0.22, 0.32, 0.135]} s={[0.26, 0.1, 0.02]} c={on ? '#F2D27A' : '#5A5A40'} e={on ? '#F2C23A' : undefined} ei={on ? 0.6 : 0} />
      <mesh position={[0, 0.58, 0]} rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[0.1, 0.022, 6, 12, Math.PI]} />
        <Mat c="#2A2A2E" />
      </mesh>
      <Cyl p={[0.32, 0.8, 0]} r={0.008} h={0.7} c="#C9C9C9" rot={[0, 0, -0.35]} m={0.8} />
    </group>
  );
};

/** Music notes floating up out of a window or radio (geometry, not text). */
export const Notes: React.FC<{ p: V3; n?: number; o?: number; dir?: [number, number] }> = ({ p, n = 6, o = 1, dir = [0.3, 0] }) => {
  const f = useCurrentFrame();
  return (
    <group position={p}>
      {Array.from({ length: n }).map((_, i) => {
        const t = ((f * 0.012 + i / n) % 1 + 1) % 1;
        const a = Math.sin(t * Math.PI) * o;
        return (
          <group key={i} position={[t * 2.2 * dir[0] + Math.sin(t * 6 + i) * 0.25, t * 2.4, t * 2.2 * dir[1]]} scale={0.6 + 0.4 * Math.sin(t * Math.PI)}>
            <mesh rotation={[0, 0, 0.3]} scale={[1.2, 0.85, 0.5]}>
              <sphereGeometry args={[0.09, 12, 8]} />
              <meshBasicMaterial color="#FFE2A0" transparent opacity={a} depthWrite={false} />
            </mesh>
            <mesh position={[0.09, 0.22, 0]}>
              <boxGeometry args={[0.025, 0.45, 0.02]} />
              <meshBasicMaterial color="#FFE2A0" transparent opacity={a} depthWrite={false} />
            </mesh>
            {i % 2 ? (
              <mesh position={[0.17, 0.4, 0]} rotation={[0, 0, -0.4]}>
                <boxGeometry args={[0.16, 0.04, 0.02]} />
                <meshBasicMaterial color="#FFE2A0" transparent opacity={a} depthWrite={false} />
              </mesh>
            ) : null}
          </group>
        );
      })}
    </group>
  );
};

/** Tomato seedlings in a planter box (spring). */
export const Planter: React.FC<{ p: V3; grow?: number; rotY?: number }> = ({ p, grow = 1, rotY = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <B p={[0, 0.25, 0]} s={[1.8, 0.5, 0.6]} c="#8A6A44" />
    <B p={[0, 0.48, 0]} s={[1.7, 0.06, 0.5]} c="#3A2A1E" cast={false} />
    {[-0.6, -0.2, 0.2, 0.6].map((x, i) => (
      <group key={x} position={[x, 0.5, 0]} scale={Math.max(0.001, grow * (0.8 + h1(i) * 0.4))}>
        <Cyl p={[0, 0.15, 0]} r={0.015} h={0.3} c="#5E8A3A" />
        {[0, 1, 2].map((k) => (
          <mesh key={k} position={[Math.cos(k * 2.1) * 0.08, 0.22 + k * 0.04, Math.sin(k * 2.1) * 0.08]} rotation={[0.5, k * 2.1, 0]} scale={[1, 0.25, 0.6]}>
            <sphereGeometry args={[0.08, 10, 6]} />
            <Mat c="#6FA048" />
          </mesh>
        ))}
      </group>
    ))}
  </group>
);

/** The roof of 4B's building: tar and gravel, parapet, a front railing, the water tank, the stair bulkhead, neighbors' roofs around. */
export const Roof: React.FC<{ snow?: number; spring?: boolean; night?: boolean; doorOpen?: number; nest?: number; tank?: boolean }> = ({ snow = 0, spring = false, night = false, doorOpen = 0, nest = 0, tank = true }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(16, 14, 48, 48);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const cols = new Float32Array(pos.count * 3);
    const a = new THREE.Color('#3A3A3C');
    const b = new THREE.Color('#55524E');
    const t = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const n = noise2(pos.getX(i) * 1.3, pos.getZ(i) * 1.3) * 0.6 + noise2(pos.getX(i) * 6, pos.getZ(i) * 6) * 0.4;
      t.copy(a).lerp(b, n);
      cols[i * 3] = t.r;
      cols[i * 3 + 1] = t.g;
      cols[i * 3 + 2] = t.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    return g;
  }, []);
  const white = '#EEF2F5';
  return (
    <group>
      <mesh geometry={geo} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.95} color={snow > 0.01 ? new THREE.Color('#FFFFFF').lerp(new THREE.Color(white), snow).getStyle() : '#FFFFFF'} />
      </mesh>
      {snow > 0.01 ? (
        <mesh position={[0, 0.03 + snow * 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[15.6, 13.6]} />
          <meshStandardMaterial color={white} roughness={1} transparent opacity={Math.min(1, snow * 1.2)} />
        </mesh>
      ) : null}
      {/* parapet on three sides */}
      <B p={[-8, 0.45, 0]} s={[0.3, 0.9, 14]} c="#7A4A38" />
      <B p={[8, 0.45, 0]} s={[0.3, 0.9, 14]} c="#7A4A38" />
      <B p={[0, 0.45, -7]} s={[16, 0.9, 0.3]} c="#7A4A38" />
      {/* the front edge: low parapet + a steel railing (where you bite down) */}
      <B p={[0, 0.3, 7]} s={[16, 0.6, 0.3]} c="#7A4A38" />
      <mesh position={[0, 1.15, 7]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.045, 0.045, 16, 10]} />
        <Mat c="#3A4A3E" m={0.6} r={0.35} />
      </mesh>
      {Array.from({ length: 17 }).map((_, i) => (
        <Cyl key={i} p={[-8 + i, 0.88, 7]} r={0.03} h={0.55} c="#3A4A3E" m={0.6} rough={0.35} />
      ))}
      {snow > 0.2 ? <B p={[0, 1.22, 7]} s={[16, 0.06 * snow, 0.12]} c={white} cast={false} /> : null}
      {/* stair bulkhead with a door */}
      <group position={[-4.5, 0, -3.5]}>
        <B p={[0, 1.4, 0]} s={[2.6, 2.8, 2.4]} c="#8C5A3E" />
        <B p={[0, 2.88, 0]} s={[2.8, 0.16, 2.6]} c="#3A3632" />
        {snow > 0.01 ? <B p={[0, 3.0, 0]} s={[2.7, 0.08 + snow * 0.1, 2.5]} c={white} cast={false} /> : null}
        <group position={[-0.45, 0, 1.22]} rotation={[0, -doorOpen * 1.4, 0]}>
          <B p={[0.45, 1.05, 0]} s={[0.9, 2.1, 0.06]} c="#3E4A56" />
        </group>
        {/* the doorway: a dark opening on the wall face, revealed as the door swings */}
        <mesh position={[0, 1.05, 1.212]}>
          <planeGeometry args={[0.9, 2.1]} />
          <meshBasicMaterial color="#0B0C0F" {...decal} />
        </mesh>
        <B p={[0, 1.05 + 1.08, 1.24]} s={[1.05, 0.08, 0.06]} c="#3A3632" />
        {[-0.5, 0.5].map((x) => (
          <B key={x} p={[x, 1.05, 1.24]} s={[0.08, 2.2, 0.06]} c="#3A3632" />
        ))}
      </group>
      {tank ? <WaterTank p={[3.5, 0, -3.2]} s={1} snow={snow} /> : null}
      {nest > 0.01 ? <Nest p={[3.5, 5.22, -3.2]} s={0.9} hair={nest} /> : null}
      {/* vents, pipes, an AC unit, a dish */}
      <B p={[1.0, 0.45, 3.5]} s={[1.3, 0.9, 1.0]} c="#A8A8A2" r={0.5} />
      <Cyl p={[-1.5, 0.6, 2.0]} r={0.18} h={1.2} c="#6E6A64" />
      <Cyl p={[6.2, 0.9, 4.5]} r={0.1} h={1.8} c="#5A5A5A" />
      <group position={[6.2, 1.9, 4.5]} rotation={[0.5, 0.6, 0]}>
        <mesh>
          <sphereGeometry args={[0.45, 18, 10, 0, Math.PI * 2, 0, 1.0]} />
          <Mat c="#D8D6D0" r={0.5} />
        </mesh>
      </group>
      {spring ? (
        <>
          <Planter p={[4.2, 0, 5.4]} grow={1} />
          <Planter p={[-5.6, 0, 5.2]} grow={0.6} rotY={0.05} />
        </>
      ) : null}
      {/* neighbors' roofs, lower, all around */}
      {[
        [-14, -3, 8, 12],
        [14, -2.5, 10, 12],
        [-14, -6, 8, -8],
        [14, -4.5, 10, -10],
        [0, -5, 18, -18],
        [-26, 2, 9, 0],
        [24, 4, 10, -6],
      ].map(([x, y, w, z], i) => (
        <group key={i}>
          <B p={[x, y - 10, z]} s={[w * 1.6, 20, 12]} c={['#7E4A38', '#6E5A4E', '#8E6248', '#5C5048'][i % 4]} cast={false} />
          {snow > 0.01 ? <B p={[x, y + 0.06, z]} s={[w * 1.6, 0.1, 12]} c={white} cast={false} /> : null}
          {i % 2 === 0 ? <WaterTank p={[x + 2, y, z - 2]} s={0.8} snow={snow} /> : null}
        </group>
      ))}
      <FarSkyline z={-70} night={night} c={night ? '#1A1C22' : snow > 0.5 ? '#AEB6BE' : '#6A707A'} />
    </group>
  );
};
