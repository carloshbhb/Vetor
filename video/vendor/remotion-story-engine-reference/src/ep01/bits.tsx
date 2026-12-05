import React from 'react';
import { tw } from '../kit/anim';
import { K, LABEL_FONT } from '../three/look';
import * as THREE from 'three';
import { decal, font, useTex } from '../three/tex';

type V3 = [number, number, number];

/* ---------- helpers ---------- */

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

export const Finger3D: React.FC<{ p: V3; rot?: V3 }> = ({ p, rot = [0.5, 0, 0] }) => (
  <group position={p} rotation={rot}>
    <mesh position={[0, -1.2, 0]} castShadow>
      <capsuleGeometry args={[0.09, 2.4, 6, 12]} />
      <meshStandardMaterial color={K.skin} roughness={0.7} />
    </mesh>
  </group>
);

/** Red marker ring drawn as real geometry (no per-frame texture). progress 0..1 */
const MarkerRing: React.FC<{ c: V3; rx: number; ry: number; progress: number }> = ({ c, rx, ry, progress }) => {
  const steps = Math.max(2, Math.round(96 * progress));
  const geo = React.useMemo(() => {
    if (progress < 0.02) return null;
    const pts = Array.from({ length: steps + 1 }).map((_, i) => {
      const a = Math.PI / 2 + (i / steps) * Math.PI * 2 * progress;
      return new THREE.Vector3(Math.cos(a) * rx, Math.sin(a) * ry, 0);
    });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), steps * 2, 0.045, 8, false);
  }, [steps, progress < 0.02, rx, ry]);
  if (!geo) return null;
  return (
    <mesh position={c} geometry={geo}>
      <meshStandardMaterial color="#D8402F" roughness={0.6} />
    </mesh>
  );
};

export const ShippingLabel: React.FC<{ p: V3; circle: number }> = ({ p, circle }) => {
  const tex = useTex(
    2048,
    1366,
    (ctx, W, H) => {
      ctx.fillStyle = '#F7F5F0';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#141414';
      for (let i = 0; i < 46; i++) ctx.fillRect(100 + i * 32, 100, i % 3 ? 14 : 24, 380);
      ctx.fillRect(100, 570, 1200, 44);
      ctx.fillRect(100, 670, 960, 44);
      ctx.fillRect(100, 770, 1090, 44);
      ctx.font = font(205);
      ctx.textAlign = 'center';
      ctx.fillText('XYZ1', 1640, 1180);
    },
    ['shipping-label-v2'],
  );
  return (
    <group position={p}>
      <mesh castShadow>
        <planeGeometry args={[4.8, 3.2]} />
        <meshStandardMaterial map={tex} roughness={0.7} {...decal} />
      </mesh>
      {/* "XYZ1" sits around (1640, 1110) on the 2048 x 1366 canvas */}
      <MarkerRing c={[(1640 / 2048 - 0.5) * 4.8, (0.5 - 1110 / 1366) * 3.2, 0.06]} rx={0.82} ry={0.42} progress={circle} />
    </group>
  );
};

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
      ctx.font = font(56);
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

export const Calendar3D: React.FC<{ p: V3; day: string }> = ({ p, day }) => {
  const tex = useTex(
    400,
    440,
    (ctx, W, H) => {
      ctx.fillStyle = '#F7F5F0';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = K.red;
      ctx.fillRect(0, 0, W, 110);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = font(54);
      ctx.textAlign = 'center';
      ctx.fillText('DAY', W / 2, 78);
      ctx.fillStyle = K.ink;
      ctx.font = font(220);
      ctx.fillText(day, W / 2, 360);
    },
    [day],
  );
  return (
    <mesh position={p} castShadow>
      <planeGeometry args={[1, 1.1]} />
      <meshStandardMaterial map={tex} roughness={0.8} {...decal} />
    </mesh>
  );
};

/** HTML stamp overlay (grades, REFUNDED). */
export const Stamp: React.FC<{ x: number; y: number; text: string; color: string; sc: number; rot?: number }> = ({ x, y, text, color, sc, rot = -8 }) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${sc})`,
      border: `8px solid ${color}`,
      borderRadius: 14,
      padding: '6px 28px',
      fontFamily: LABEL_FONT,
      fontWeight: 800,
      fontSize: 64,
      color,
      background: 'rgba(243,233,210,0.9)',
      opacity: sc > 0.05 ? 1 : 0,
    }}
  >
    {text}
  </div>
);

export const Bubble: React.FC<{ x: number; y: number; text: string; o: number }> = ({ x, y, text, o }) => (
  <div style={{ position: 'absolute', left: x, top: y, opacity: o, transform: `scale(${0.8 + o * 0.2})` }}>
    <div
      style={{
        background: K.cream,
        borderRadius: 60,
        padding: '34px 56px',
        fontFamily: LABEL_FONT,
        fontWeight: 800,
        fontSize: 64,
        color: K.ink,
        boxShadow: '0 14px 40px rgba(0,0,0,0.35)',
      }}
    >
      {text}
    </div>
    <div style={{ width: 0, height: 0, marginLeft: 80, borderLeft: '30px solid transparent', borderRight: '30px solid transparent', borderTop: `46px solid ${K.cream}` }} />
  </div>
);

export const Glyph: React.FC<{ x: number; y: number; t: string; o: number; size?: number }> = ({ x, y, t, o, size = 160 }) => (
  <div style={{ position: 'absolute', left: x, top: y, fontFamily: LABEL_FONT, fontWeight: 800, fontSize: size, color: K.cream, opacity: o, textShadow: '0 6px 24px rgba(0,0,0,0.4)' }}>
    {t}
  </div>
);

