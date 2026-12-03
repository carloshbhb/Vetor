import React from 'react';
import { useCurrentFrame } from 'remotion';
import { K } from './look';
import { decal, font, useTex } from './tex';

type V3 = [number, number, number];

/* ---------- primitives ---------- */

export const Mat: React.FC<{ c: string; r?: number; m?: number; e?: string; ei?: number; t?: number; flat?: boolean }> = ({ c, r = 0.85, m = 0, e, ei = 0, t, flat }) => (
  <meshStandardMaterial
    color={c}
    roughness={r}
    metalness={m}
    emissive={e ?? '#000000'}
    emissiveIntensity={ei}
    transparent={t !== undefined}
    opacity={t ?? 1}
    flatShading={flat}
  />
);

export const B: React.FC<{ p?: V3; s: V3; c: string; rot?: V3; r?: number; m?: number; e?: string; ei?: number; t?: number; cast?: boolean }> = ({
  p = [0, 0, 0],
  s,
  c,
  rot = [0, 0, 0],
  r,
  m,
  e,
  ei,
  t,
  cast = true,
}) => (
  <mesh position={p} rotation={rot} castShadow={cast} receiveShadow>
    <boxGeometry args={s} />
    <Mat c={c} r={r} m={m} e={e} ei={ei} t={t} />
  </mesh>
);

export const Cyl: React.FC<{ p?: V3; r: number; h: number; c: string; rot?: V3; seg?: number; r2?: number; rough?: number; m?: number }> = ({
  p = [0, 0, 0],
  r,
  h,
  c,
  rot = [0, 0, 0],
  seg = 24,
  r2,
  rough,
  m,
}) => (
  <mesh position={p} rotation={rot} castShadow receiveShadow>
    <cylinderGeometry args={[r2 ?? r, r, h, seg]} />
    <Mat c={c} r={rough} m={m} />
  </mesh>
);

/** Flat sign with canvas text. */
export const Sign: React.FC<{
  p: V3;
  w: number;
  h: number;
  text: string;
  bg?: string;
  fg?: string;
  rotY?: number;
  rotX?: number;
  glow?: number;
  size?: number;
}> = ({ p, w, h, text, bg = K.white, fg = K.ink, rotY = 0, rotX = 0, glow = 0, size = 0.62 }) => {
  const px = 512;
  const ph = Math.round((px * h) / w);
  const tex = useTex(
    px,
    ph,
    (ctx, W, H) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      let fs = H * size;
      ctx.font = font(fs);
      while (ctx.measureText(text).width > W * 0.9 && fs > 8) {
        fs -= 2;
        ctx.font = font(fs);
      }
      ctx.fillText(text, W / 2, H / 2 + fs * 0.04);
    },
    [text, bg, fg, size],
  );
  return (
    <mesh position={p} rotation={[rotX, rotY, 0]}>
      <planeGeometry args={[w, h]} />
      <meshStandardMaterial map={tex} roughness={0.6} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={glow} {...decal} />
    </mesh>
  );
};

export const Floor: React.FC<{ c?: string; size?: number; y?: number }> = ({ c = K.concrete, size = 120, y = 0 }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow>
    <planeGeometry args={[size, size]} />
    <Mat c={c} r={0.95} />
  </mesh>
);

/* ---------- people ---------- */

/** Background human, IFOLOGY-style ball head with a dark face screen. */
export const Person3D: React.FC<{ p?: V3; rotY?: number; c?: string; reach?: number; walk?: number; hat?: string; mood?: 'smile' | 'flat' }> = ({
  p = [0, 0, 0],
  rotY = 0,
  c = '#5F7A99',
  reach = 0,
  walk = 0,
  hat,
  mood = 'smile',
}) => {
  const f = useCurrentFrame();
  const cyc = Math.sin(f / 4.5) * walk;
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      {[-0.13, 0.13].map((x, i) => (
        <group key={x} position={[x, 0.85, 0]} rotation={[(i ? -1 : 1) * cyc * 0.5, 0, 0]}>
          <mesh position={[0, -0.42, 0]} castShadow>
            <capsuleGeometry args={[0.08, 0.7, 6, 10]} />
            <Mat c="#34363F" />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 1.25, 0]} castShadow>
        <capsuleGeometry args={[0.26, 0.5, 6, 16]} />
        <Mat c={c} />
      </mesh>
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * 0.3, 1.5, 0]} rotation={[-(sx > 0 ? reach : 0) - sx * cyc * 0.4, 0, sx * 0.15]}>
          <mesh position={[0, -0.32, 0]} castShadow>
            <capsuleGeometry args={[0.07, 0.55, 6, 10]} />
            <Mat c={c} />
          </mesh>
          <mesh position={[0, -0.7, 0]} castShadow>
            <sphereGeometry args={[0.08, 12, 10]} />
            <Mat c={K.skin} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 2.02, 0]} castShadow>
        <sphereGeometry args={[0.32, 28, 20]} />
        <Mat c={K.skin} r={0.6} />
      </mesh>
      <mesh position={[0, 2.03, 0.2]} scale={[1, 0.8, 0.5]}>
        <sphereGeometry args={[0.22, 24, 16]} />
        <Mat c="#111111" r={0.3} />
      </mesh>
      {[-0.07, 0.07].map((x) => (
        <mesh key={x} position={[x, 2.07, 0.315]} scale={[1, 1.3, 0.4]}>
          <sphereGeometry args={[0.022, 10, 8]} />
          <Mat c="#FFFFFF" e="#FFFFFF" ei={0.6} />
        </mesh>
      ))}
      {mood === 'smile' ? (
        <mesh position={[0, 1.99, 0.315]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.04, 0.009, 6, 12, Math.PI]} />
          <Mat c="#FFFFFF" e="#FFFFFF" ei={0.6} />
        </mesh>
      ) : (
        <B p={[0, 1.98, 0.315]} s={[0.07, 0.012, 0.01]} c="#FFFFFF" e="#FFFFFF" ei={0.6} cast={false} />
      )}
      {hat ? <Cyl p={[0, 2.3, 0]} r={0.3} h={0.12} c={hat} /> : null}
    </group>
  );
};

/* ---------- warehouse ---------- */

const ITEM_COLORS = ['#D9534F', '#5B8DEF', '#7CC36E', '#F2F2F2', '#B57EDC', '#F29D52', '#3D3D3D', '#F4D35E'];

/** Robot-carried storage pod, 1.6 wide x 2.6 tall, random items. emptySlot leaves a bin free. */
export const Pod3D: React.FC<{ p?: V3; rotY?: number; seed?: number; emptySlot?: number }> = ({ p = [0, 0, 0], rotY = 0, seed = 1, emptySlot = -1 }) => {
  const items = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      const i = r * 3 + c;
      if (i === emptySlot) continue;
      const k = (i * 7 + seed * 13) % 8;
      const col = ITEM_COLORS[(i * 5 + seed * 3) % ITEM_COLORS.length];
      const x = -0.5 + c * 0.5;
      const y = 0.45 + r * 0.6;
      items.push(
        k % 3 === 0 ? (
          <Cyl key={i} p={[x, y + 0.14, 0.15]} r={0.12} h={0.3} c={col} />
        ) : (
          <B key={i} p={[x + (k % 2 ? 0.04 : -0.04), y + 0.12, 0.15]} s={[0.3 - (k % 2) * 0.08, 0.24 + (k % 3) * 0.06, 0.26]} c={col} />
        ),
      );
    }
  }
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <B p={[0, 1.4, -0.35]} s={[1.6, 2.6, 0.05]} c={K.pod} />
      {[0, 1, 2, 3, 4].map((r) => (
        <B key={r} p={[0, 0.15 + r * 0.6, 0]} s={[1.6, 0.05, 0.75]} c={K.pod} />
      ))}
      {[-0.78, -0.26, 0.26, 0.78].map((x) => (
        <B key={x} p={[x, 1.4, 0]} s={[0.04, 2.6, 0.75]} c={K.pod} />
      ))}
      {items}
    </group>
  );
};

export const Robot3D: React.FC<{ p?: V3; rotY?: number }> = ({ p = [0, 0, 0], rotY = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <B p={[0, 0.17, 0]} s={[1.3, 0.24, 1.3]} c={K.robot} r={0.5} />
    <B p={[0, 0.3, 0]} s={[0.9, 0.04, 0.9]} c="#333333" />
    {[-0.5, 0.5].map((x) => (
      <Cyl key={x} p={[x, 0.08, 0]} r={0.08} h={0.12} c="#222222" rot={[0, 0, Math.PI / 2]} />
    ))}
    {[-0.18, 0.18].map((x) => (
      <mesh key={x} position={[x, 0.2, 0.66]}>
        <sphereGeometry args={[0.045, 12, 10]} />
        <Mat c="#BFF3FF" e="#7FE7FF" ei={1.4} />
      </mesh>
    ))}
  </group>
);

/** Ceiling, floor lane lines, and light strips. */
export const WarehouseShell: React.FC<{ len?: number }> = ({ len = 60 }) => (
  <group>
    <Floor c="#8A867F" />
    {[-3, 3].map((x) => (
      <B key={x} p={[x, 0.005, 0]} s={[0.12, 0.01, len]} c="#E5B92E" cast={false} />
    ))}
    {Array.from({ length: 8 }).map((_, i) => (
      <B key={i} p={[0, 9, -30 + i * 8]} s={[14, 0.08, 0.5]} c="#FFF6E0" e="#FFF2D6" ei={1.6} cast={false} />
    ))}
    <B p={[0, 9.3, 0]} s={[60, 0.2, 60]} c="#3A3836" cast={false} />
  </group>
);

/** Rows of pods for the "random stow" floor. */
export const PodField: React.FC<{ rows?: number; cols?: number; z0?: number; gap?: number; emptyAt?: [number, number] }> = ({
  rows = 3,
  cols = 7,
  z0 = -4,
  gap = 2.4,
  emptyAt,
}) => (
  <group>
    {Array.from({ length: rows }).map((_, r) =>
      Array.from({ length: cols }).map((__, c) => (
        <Pod3D
          key={`${r}-${c}`}
          p={[(c - (cols - 1) / 2) * gap, 0.32, z0 - r * 3.4]}
          seed={r * 11 + c * 3 + 1}
          emptySlot={emptyAt && emptyAt[0] === r && emptyAt[1] === c ? 4 : -1}
        />
      )),
    )}
  </group>
);

export const Conveyor3D: React.FC<{ p?: V3; len?: number; speed?: number; rotY?: number }> = ({ p = [0, 0, 0], len = 12, speed = 0.05, rotY = 0 }) => {
  const f = useCurrentFrame();
  const n = Math.floor(len / 0.4);
  const off = ((f * speed) % 0.4) - 0.2;
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <B p={[0, 0.82, 0]} s={[len, 0.06, 1.1]} c="#2E2F33" r={0.6} />
      {[-0.6, 0.6].map((z) => (
        <B key={z} p={[0, 0.88, z]} s={[len, 0.14, 0.08]} c="#9AA3AD" r={0.4} />
      ))}
      {Array.from({ length: n }).map((_, i) => (
        <B key={i} p={[-len / 2 + 0.2 + i * 0.4 + off, 0.86, 0]} s={[0.05, 0.01, 1.0]} c="#4A4B50" cast={false} />
      ))}
      {Array.from({ length: Math.floor(len / 2.5) + 1 }).map((_, i) => (
        <B key={i} p={[-len / 2 + 0.4 + i * 2.5, 0.4, 0]} s={[0.1, 0.8, 1.0]} c="#6B737C" />
      ))}
    </group>
  );
};

export const SlamArch: React.FC<{ p?: V3; stamp?: number; lit?: number }> = ({ p = [0, 0, 0], stamp = 0, lit = 4 }) => (
  <group position={p}>
    {[-0.8, 0.8].map((z) => (
      <B key={z} p={[0, 1.4, z]} s={[0.5, 2.8, 0.2]} c="#7F8A96" r={0.5} />
    ))}
    <B p={[0, 2.9, 0]} s={[1.3, 0.7, 1.9]} c="#7F8A96" r={0.5} />
    <Sign p={[0, 2.9, 0.985]} w={1.6} h={0.5} text={'SLAM'.slice(0, Math.max(0, lit))} bg="#2B2F36" fg="#FFD36B" glow={0.8} />
    <B p={[0, 2.5 - stamp * 1.05, 0]} s={[0.12, 0.6 + stamp * 0.1, 0.12]} c="#C9CED4" r={0.3} />
    <B p={[0, 2.2 - stamp * 1.05, 0]} s={[0.36, 0.05, 0.28]} c={K.white} />
  </group>
);

export const DestroyBin3D: React.FC<{ p?: V3; rotY?: number }> = ({ p = [0, 0, 0], rotY = 0 }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <B p={[0, 0.7, 0.9]} s={[2.2, 1.4, 0.06]} c={K.kraft} />
    <B p={[0, 0.7, -0.9]} s={[2.2, 1.4, 0.06]} c={K.kraft} />
    <B p={[1.1, 0.7, 0]} s={[0.06, 1.4, 1.8]} c={K.kraft} />
    <B p={[-1.1, 0.7, 0]} s={[0.06, 1.4, 1.8]} c={K.kraft} />
    <B p={[0, 0.03, 0]} s={[2.2, 0.06, 1.8]} c="#9C7446" />
    <Sign p={[0, 0.85, 0.965]} w={1.9} h={0.55} text="DESTROY" bg={K.kraft} fg={K.red} />
  </group>
);

/* ---------- street ---------- */

export const House3D: React.FC<{ p?: V3; rotY?: number; c?: string; roof?: string; lit?: boolean }> = ({ p = [0, 0, 0], rotY = 0, c = '#E8DCC6', roof = '#9C4A3A', lit }) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <B p={[0, 1.5, 0]} s={[5, 3, 4]} c={c} />
    <mesh position={[0, 3.6, 0]} rotation={[0, 0, 0]} castShadow>
      <cylinderGeometry args={[0, 3.6, 1.4, 4, 1]} />
      <Mat c={roof} flat />
    </mesh>
    <B p={[0, 1.05, 2.01]} s={[0.95, 2.1, 0.05]} c="#6B3F2A" />
    <mesh position={[0.32, 1.05, 2.05]}>
      <sphereGeometry args={[0.05, 10, 8]} />
      <Mat c={K.accent} m={0.6} r={0.3} />
    </mesh>
    {[-1.6, 1.6].map((x) => (
      <B key={x} p={[x, 1.7, 2.01]} s={[1, 0.9, 0.05]} c="#AFCBDD" e={lit ? '#FFD9A0' : undefined} ei={lit ? 1 : 0} r={0.2} />
    ))}
    <B p={[0, 0.08, 2.6]} s={[1.6, 0.16, 1.1]} c="#9A958D" />
  </group>
);

export const Tree3D: React.FC<{ p?: V3; s?: number }> = ({ p = [0, 0, 0], s = 1 }) => (
  <group position={p} scale={s}>
    <Cyl p={[0, 1, 0]} r={0.16} h={2} c="#6B4A32" seg={8} />
    <mesh position={[0, 2.6, 0]} castShadow>
      <icosahedronGeometry args={[1.2, 0]} />
      <Mat c="#557E45" flat />
    </mesh>
    <mesh position={[0.5, 2.2, 0.3]} castShadow>
      <icosahedronGeometry args={[0.8, 0]} />
      <Mat c="#4D7440" flat />
    </mesh>
  </group>
);

export const Street3D: React.FC = () => (
  <group>
    <Floor c={K.grass} />
    <B p={[0, 0.01, 7]} s={[120, 0.02, 6]} c={K.road} cast={false} />
    {Array.from({ length: 20 }).map((_, i) => (
      <B key={i} p={[-50 + i * 5, 0.025, 7]} s={[2, 0.01, 0.15]} c="#E8D27A" cast={false} />
    ))}
    <B p={[0, 0.06, 3.4]} s={[120, 0.12, 1.4]} c="#B9B4AA" />
  </group>
);

/* ---------- vehicles ---------- */

export const Wheel: React.FC<{ p: V3; r?: number; spin?: number }> = ({ p, r = 0.45, spin = 0 }) => (
  <group position={p} rotation={[Math.PI / 2, 0, 0]}>
    <mesh rotation={[0, spin, 0]} castShadow>
      <cylinderGeometry args={[r, r, 0.3, 20]} />
      <Mat c="#1B1B1D" r={0.9} />
    </mesh>
    <Cyl p={[0, 0.16, 0]} r={r * 0.45} h={0.02} c="#9AA0A8" m={0.5} rough={0.4} />
  </group>
);

export const Truck3D: React.FC<{ p?: V3; rotY?: number }> = ({ p = [0, 0, 0], rotY = 0 }) => {
  const f = useCurrentFrame();
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <B p={[0, 2.1, 0]} s={[8, 3, 2.5]} c="#EDEDED" r={0.5} />
      <B p={[5, 1.6, 0]} s={[2, 2.2, 2.4]} c="#4F6F96" r={0.4} />
      <B p={[5.8, 2.1, 0]} s={[0.4, 1.0, 2.0]} c="#9CC3DE" r={0.1} />
      {[-3, -2, 2.5, 5.2].map((x) => [-1.15, 1.15].map((z) => <Wheel key={`${x}${z}`} p={[x, 0.5, z]} spin={-f * 0.2} />))}
    </group>
  );
};

export const Van3D: React.FC<{ p?: V3; rotY?: number }> = ({ p = [0, 0, 0], rotY = 0 }) => {
  const f = useCurrentFrame();
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <B p={[-0.4, 1.4, 0]} s={[4, 2.2, 2.1]} c="#2D5F9A" r={0.45} />
      <B p={[1.9, 1.05, 0]} s={[1.2, 1.5, 2.0]} c="#2D5F9A" r={0.45} />
      <B p={[2.2, 1.55, 0]} s={[0.7, 0.6, 1.8]} c="#9CC3DE" r={0.1} rot={[0, 0, -0.3]} />
      {[-1.4, 1.8].map((x) => [-1.0, 1.0].map((z) => <Wheel key={`${x}${z}`} p={[x, 0.42, z]} r={0.4} spin={-f * 0.25} />))}
    </group>
  );
};

/** Cargo jet, nose toward +x. */
export const Plane3D: React.FC<{ p?: V3; rotY?: number; bank?: number }> = ({ p = [0, 0, 0], rotY = 0, bank = 0 }) => {
  const body = '#F1F1EE';
  const trim = '#D3D7DD';
  const wing = (side: 1 | -1) => (
    <group position={[0.4, -0.35, side * 0.7]} rotation={[0, side * 0.5, 0]}>
      <mesh position={[0, 0, side * 2.9]} castShadow>
        <boxGeometry args={[1.9, 0.14, 5.8]} />
        <Mat c={trim} r={0.4} />
      </mesh>
      <Cyl p={[0.5, -0.45, side * 2.2]} r={0.32} h={1.6} c="#C9CDD3" rot={[0, 0, Math.PI / 2]} m={0.3} rough={0.4} />
      <Cyl p={[1.32, -0.45, side * 2.2]} r={0.24} h={0.05} c="#2A2D33" rot={[0, 0, Math.PI / 2]} />
    </group>
  );
  return (
    <group position={p} rotation={[bank, rotY, 0]}>
      {/* fuselage */}
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.85, 0.85, 7.4, 28]} />
        <Mat c={body} r={0.35} />
      </mesh>
      {/* nose */}
      <mesh position={[3.7, 0, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[1, 1.6, 1]} castShadow>
        <sphereGeometry args={[0.85, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <Mat c={body} r={0.35} />
      </mesh>
      {/* tail cone, swept up */}
      <mesh position={[-4.9, 0.25, 0]} rotation={[0, 0, Math.PI / 2 + 0.12]} castShadow>
        <cylinderGeometry args={[0.85, 0.25, 3, 28]} />
        <Mat c={body} r={0.35} />
      </mesh>
      {/* cockpit windows */}
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[4.35, 0.32, sd * 0.42]} rotation={[0, sd * 0.6, 0]}>
          <boxGeometry args={[0.5, 0.2, 0.05]} />
          <Mat c="#1F2A36" r={0.15} />
        </mesh>
      ))}
      {/* signature stripe */}
      <mesh rotation={[0, 0, Math.PI / 2]} position={[0, -0.05, 0]}>
        <cylinderGeometry args={[0.86, 0.86, 7.4, 28, 1, true, Math.PI * 0.42, Math.PI * 0.16]} />
        <Mat c={K.accent} r={0.4} />
      </mesh>
      {wing(1)}
      {wing(-1)}
      {/* vertical fin, swept */}
      <mesh position={[-5.6, 1.7, 0]} rotation={[0, 0, -0.55]} castShadow>
        <boxGeometry args={[1.5, 2.4, 0.14]} />
        <Mat c={trim} r={0.4} />
      </mesh>
      {/* horizontal stabilizers */}
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[-5.7, 0.45, sd * 1.3]} rotation={[0, sd * 0.55, 0]} castShadow>
          <boxGeometry args={[0.9, 0.1, 2.2]} />
          <Mat c={trim} r={0.4} />
        </mesh>
      ))}
      {/* cargo jets have few windows: a short row */}
      {Array.from({ length: 4 }).map((_, i) => (
        <mesh key={i} position={[2.4 - i * 0.55, 0.3, 0.84]}>
          <boxGeometry args={[0.2, 0.22, 0.04]} />
          <Mat c="#2B3A4A" r={0.2} />
        </mesh>
      ))}
    </group>
  );
};

export const Cloud3D: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    {[
      [0, 0, 0, 1.2],
      [1.2, -0.2, 0.2, 0.9],
      [-1.2, -0.25, 0, 0.85],
      [0.4, 0.5, -0.2, 0.8],
    ].map(([x, y, z, r], i) => (
      <mesh key={i} position={[x, y, z]}>
        <icosahedronGeometry args={[r, 1]} />
        <Mat c="#FFFFFF" r={1} flat />
      </mesh>
    ))}
  </group>
);

/* ---------- objects ---------- */

export const Counter3D: React.FC<{ p?: V3; w?: number; label?: string }> = ({ p = [0, 0, 0], w = 6, label }) => (
  <group position={p}>
    <B p={[0, 0.5, 0]} s={[w, 1, 1.4]} c="#A9774E" />
    <B p={[0, 1.03, 0]} s={[w + 0.2, 0.06, 1.6]} c="#D8C3A5" r={0.5} />
    {label ? <Sign p={[0, 0.55, 0.735]} w={2.4} h={0.5} text={label} bg="#A9774E" fg={K.cream} /> : null}
  </group>
);

export const Phone3D: React.FC<{ p?: V3; rot?: V3; s?: number; screen?: 'buy' | 'qr' | 'refund'; pressed?: boolean; time?: string }> = ({
  p = [0, 0, 0],
  rot = [0, 0, 0],
  s = 1,
  screen = 'buy',
  pressed,
  time = '2:07 AM',
}) => {
  const tex = useTex(
    360,
    760,
    (ctx, W, H) => {
      ctx.fillStyle = '#F7F5F0';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#141414';
      ctx.textAlign = 'center';
      ctx.font = font(34);
      ctx.fillText(time, W / 2, 70);
      if (screen === 'buy') {
        ctx.fillStyle = '#E9E4DA';
        ctx.fillRect(40, 130, W - 80, 300);
        ctx.strokeStyle = '#141414';
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.arc(W / 2, 300, 80, Math.PI, 0);
        ctx.stroke();
        ctx.fillStyle = '#F2B53A';
        ctx.fillRect(W / 2 - 104, 290, 40, 70);
        ctx.fillRect(W / 2 + 64, 290, 40, 70);
        ctx.fillStyle = '#141414';
        ctx.font = font(26);
        ctx.fillText('Wireless Headphones', W / 2, 480);
        ctx.fillStyle = pressed ? '#C98A12' : '#F2B53A';
        ctx.beginPath();
        ctx.roundRect(50, 560, W - 100, 100, 50);
        ctx.fill();
        ctx.fillStyle = '#141414';
        ctx.font = font(38);
        ctx.fillText('Buy Now', W / 2, 624);
      } else if (screen === 'qr') {
        ctx.fillStyle = '#141414';
        for (let i = 0; i < 81; i++) {
          if ((i * 37) % 7 < 3 || [0, 8, 72].includes(i)) ctx.fillRect(60 + (i % 9) * 27, 180 + Math.floor(i / 9) * 27, 26, 26);
        }
        ctx.font = font(30);
        ctx.fillText('Return code', W / 2, 560);
      } else {
        ctx.fillStyle = '#4E9A54';
        ctx.beginPath();
        ctx.arc(W / 2, 320, 110, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 22;
        ctx.beginPath();
        ctx.moveTo(W / 2 - 50, 320);
        ctx.lineTo(W / 2 - 10, 365);
        ctx.lineTo(W / 2 + 60, 275);
        ctx.stroke();
        ctx.fillStyle = '#141414';
        ctx.font = font(38);
        ctx.fillText('Refund issued', W / 2, 520);
      }
    },
    [screen, pressed, time],
  );
  return (
    <group position={p} rotation={rot} scale={s}>
      <B s={[0.8, 1.6, 0.08]} c="#1A1A1C" r={0.3} />
      <mesh position={[0, 0, 0.055]}>
        <planeGeometry args={[0.72, 1.5]} />
        <meshStandardMaterial map={tex} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.9} roughness={0.3} {...decal} />
      </mesh>
    </group>
  );
};

export const Monitor3D: React.FC<{ p?: V3; rotY?: number; hi?: number; on?: boolean }> = ({ p = [0, 0, 0], rotY = 0, hi = 13, on = true }) => {
  const tex = useTex(
    512,
    320,
    (ctx, W, H) => {
      ctx.fillStyle = '#0F1B2D';
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = i === hi && on ? '#F2B53A' : '#25426B';
        ctx.fillRect(16 + (i % 8) * 61, 16 + Math.floor(i / 8) * 60, 54, 52);
      }
    },
    [hi, on],
  );
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      <B p={[0, 1.2, 0]} s={[2.2, 1.4, 0.12]} c="#26272B" />
      <mesh position={[0, 1.2, 0.08]}>
        <planeGeometry args={[2, 1.25]} />
        <meshStandardMaterial map={tex} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={1} {...decal} />
      </mesh>
      <B p={[0, 0.3, 0]} s={[0.2, 0.6, 0.2]} c="#26272B" />
      <B p={[0, 0.02, 0]} s={[1, 0.05, 0.6]} c="#26272B" />
    </group>
  );
};

export const Chute3D: React.FC<{ p?: V3; label?: string }> = ({ p = [0, 0, 0], label }) => (
  <group position={p}>
    <B p={[0, 1.6, 0]} s={[1.4, 0.08, 3.4]} c="#A8B0B9" rot={[0.55, 0, 0]} r={0.4} />
    {[-0.72, 0.72].map((x) => (
      <B key={x} p={[x, 1.75, 0]} s={[0.06, 0.35, 3.4]} c="#7F8A96" rot={[0.55, 0, 0]} />
    ))}
    {label ? <Sign p={[0, 3.5, -1.2]} w={1.3} h={0.55} text={label} bg="#2B2F36" fg="#FFD36B" glow={0.7} /> : null}
  </group>
);

/** Trailer interior wall of stacked boxes. fill 0..1 */
export const BoxWall: React.FC<{ p?: V3; fill?: number; cols?: number; rows?: number }> = ({ p = [0, 0, 0], fill = 1, cols = 8, rows = 5 }) => {
  const n = Math.round(cols * rows * fill);
  return (
    <group position={p}>
      {Array.from({ length: n }).map((_, i) => {
        const c = i % cols;
        const r = Math.floor(i / cols);
        return <B key={i} p={[(c - cols / 2 + 0.5) * 0.62, 0.3 + r * 0.56, (i % 3) * 0.04]} s={[0.58, 0.52, 0.5]} c={i % 4 ? K.kraft : '#B5864F'} />;
      })}
    </group>
  );
};

export const Crate3D: React.FC<{ p?: V3 }> = ({ p = [0, 0, 0] }) => (
  <group position={p}>
    {[0.9, -0.9].map((z) => (
      <B key={z} p={[0, 0.5, z]} s={[2.6, 1, 0.08]} c="#6E8360" />
    ))}
    {[1.3, -1.3].map((x) => (
      <B key={x} p={[x, 0.5, 0]} s={[0.08, 1, 1.8]} c="#6E8360" />
    ))}
    {Array.from({ length: 8 }).map((_, i) => (
      <B key={i} p={[-0.9 + (i % 4) * 0.6, 0.85 + Math.floor(i / 4) * 0.25, -0.4 + Math.floor(i / 4) * 0.6]} s={[0.5, 0.4, 0.45]} c={i % 3 ? K.kraft : K.white} rot={[0, i * 0.3, 0]} />
    ))}
  </group>
);

export const Pallet3D: React.FC<{ p?: V3; wrap?: number }> = ({ p = [0, 0, 0], wrap = 1 }) => (
  <group position={p}>
    <B p={[0, 0.08, 0]} s={[2.4, 0.16, 2]} c="#B98B57" />
    {Array.from({ length: 18 }).map((_, i) => {
      const c = i % 3;
      const r = Math.floor(i / 3) % 3;
      const l = Math.floor(i / 9);
      return <B key={i} p={[-0.75 + c * 0.75, 0.42 + r * 0.55, -0.45 + l * 0.9]} s={[0.7, 0.5, 0.85]} c={i % 4 ? K.kraft : K.white} />;
    })}
    {wrap > 0.01 ? (
      <mesh position={[0, 0.2 + 0.8 * wrap, 0]}>
        <boxGeometry args={[2.5, 1.65 * wrap, 2.1]} />
        <meshStandardMaterial color="#DDEFFA" transparent opacity={0.35} roughness={0.1} />
      </mesh>
    ) : null}
  </group>
);

export const Door3D: React.FC<{ p?: V3; label: string; dark?: boolean; open?: number }> = ({ p = [0, 0, 0], label, dark, open = 0 }) => (
  <group position={p}>
    <B p={[0, 1.4, -0.1]} s={[1.7, 2.9, 0.12]} c={dark ? '#151515' : '#56483E'} />
    <group position={[-0.7, 0, 0]} rotation={[0, -open * 1.2, 0]}>
      <B p={[0.7, 1.35, 0]} s={[1.4, 2.7, 0.08]} c={dark ? '#2A1210' : '#8A6A4A'} />
    </group>
    <Sign p={[0, 3.1, 0]} w={1.6} h={0.42} text={label} bg={dark ? K.red : K.cream} fg={dark ? '#FFFFFF' : K.ink} glow={dark ? 0.8 : 0.15} />
  </group>
);

export const Coin3D: React.FC<{ p: V3; spin?: number }> = ({ p, spin = 0 }) => (
  <group position={p} rotation={[Math.PI / 2, 0, spin]}>
    <Cyl r={0.35} h={0.07} c="#E8B54A" m={0.7} rough={0.3} />
  </group>
);

export const Gadget3D: React.FC<{ p: V3; kind: 'tv' | 'laptop' | 'drone' | 'headphones'; s?: number; rotY?: number }> = ({ p, kind, s = 1, rotY = 0 }) => (
  <group position={p} scale={s} rotation={[0, rotY, 0]}>
    {kind === 'tv' ? (
      <>
        <B p={[0, 0.9, 0]} s={[1.6, 0.95, 0.08]} c="#1C1D21" r={0.3} />
        <B p={[0, 0.9, 0.045]} s={[1.5, 0.85, 0.01]} c="#2B3E57" e="#3B5A80" ei={0.4} r={0.2} cast={false} />
        <B p={[0, 0.25, 0]} s={[0.5, 0.05, 0.3]} c="#1C1D21" />
        <B p={[0, 0.35, 0]} s={[0.08, 0.2, 0.08]} c="#1C1D21" />
      </>
    ) : null}
    {kind === 'laptop' ? (
      <>
        <B p={[0, 0.05, 0.2]} s={[1.3, 0.06, 0.9]} c="#B8BEC6" m={0.5} r={0.35} />
        <group position={[0, 0.08, -0.25]} rotation={[-0.3, 0, 0]}>
          <B p={[0, 0.42, 0]} s={[1.3, 0.85, 0.05]} c="#B8BEC6" m={0.5} r={0.35} />
          <B p={[0, 0.42, 0.03]} s={[1.18, 0.73, 0.01]} c="#2B3E57" e="#3B5A80" ei={0.4} cast={false} />
        </group>
      </>
    ) : null}
    {kind === 'drone' ? (
      <>
        <B p={[0, 0.5, 0]} s={[0.5, 0.18, 0.5]} c="#2F3136" r={0.4} />
        {[
          [-0.55, -0.55],
          [0.55, -0.55],
          [-0.55, 0.55],
          [0.55, 0.55],
        ].map(([x, z]) => (
          <group key={`${x}${z}`}>
            <B p={[x / 2, 0.52, z / 2]} s={[0.08, 0.05, 0.8]} c="#2F3136" rot={[0, Math.atan2(x, z), 0]} />
            <Cyl p={[x, 0.6, z]} r={0.32} h={0.02} c="#C9CDD3" />
          </group>
        ))}
      </>
    ) : null}
    {kind === 'headphones' ? (
      <>
        <mesh position={[0, 0.7, 0]} castShadow>
          <torusGeometry args={[0.45, 0.06, 10, 24, Math.PI]} />
          <Mat c="#1C1D21" />
        </mesh>
        {[-0.45, 0.45].map((x) => (
          <mesh key={x} position={[x, 0.6, 0]} castShadow>
            <capsuleGeometry args={[0.15, 0.15, 6, 14]} />
            <Mat c={K.accent} r={0.5} />
          </mesh>
        ))}
      </>
    ) : null}
  </group>
);

/** Big exterior of a fulfillment center. */
export const FCBuilding: React.FC<{ p?: V3 }> = ({ p = [0, 0, 0] }) => (
  <group position={p}>
    <B p={[0, 4, 0]} s={[60, 8, 30]} c="#CFCBC4" r={0.7} />
    <B p={[0, 8.1, 0]} s={[60.4, 0.3, 30.4]} c="#8F8B85" />
    {Array.from({ length: 16 }).map((_, i) => (
      <B key={i} p={[-27 + i * 3.6, 1.6, 15.02]} s={[2.6, 3.2, 0.06]} c="#6E747C" r={0.5} />
    ))}
    <Sign p={[0, 6.2, 15.15]} w={20} h={1.6} text="FULFILLMENT CENTER" bg="#CFCBC4" fg="#3A3A3E" />
  </group>
);

/** Dark stat stage floor (IFOLOGY "rule" scenes). */
export const VoidFloor: React.FC = () => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
    <planeGeometry args={[80, 80]} />
    <Mat c="#17181C" r={0.9} />
  </mesh>
);

/** 3D bar that grows. */
export const Bar3D: React.FC<{ p: V3; h: number; c: string; w?: number }> = ({ p, h, c, w = 1.4 }) => (
  <B p={[p[0], p[1] + Math.max(0.01, h) / 2, p[2]]} s={[w, Math.max(0.01, h), w]} c={c} r={0.5} />
);
