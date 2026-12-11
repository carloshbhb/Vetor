import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Shot } from '../three/Shot';
import { Vee3D } from '../three/Vee3D';
import { Bar3D, Conveyor3D, DestroyBin3D, Floor, VoidFloor, WarehouseShell } from '../three/env';
import { K, LABEL_FONT } from '../three/look';

/*
 * Thumbnails, 1280x720. Rules: Vee's face big, one dramatic idea, 1 to 2 huge words,
 * yellow #F2B53A accent, readable at phone size. Render with:
 *   npx remotion still src/index.ts Thumb-A out/thumb-a.png --gl=angle
 */

export const Word: React.FC<{ children: React.ReactNode; size: number; color?: string; style?: React.CSSProperties }> = ({ children, size, color = '#FFFFFF', style }) => (
  <div
    style={{
      fontFamily: LABEL_FONT,
      fontWeight: 800,
      fontSize: size,
      lineHeight: 0.92,
      letterSpacing: -2,
      color,
      WebkitTextStroke: `${Math.round(size / 18)}px #111111`,
      paintOrder: 'stroke fill',
      textShadow: '0 10px 30px rgba(0,0,0,0.55)',
      ...style,
    }}
  >
    {children}
  </div>
);

/** A: "NEVER OPENED." Vee as the sealed box, shocked, the DESTROY bin looming behind. */
export const ThumbA: React.FC = () => (
  <AbsoluteFill>
    <Shot bars={false} mood="cool" cam={{ pos: [-0.6, 1.2, 3.3], target: [0.55, 1.1, 0], fov: 38 }} keyPos={[-3, 6, 5]} fogNear={6} fogFar={22}
      overlay={
        <div style={{ position: 'absolute', right: 50, top: 70, textAlign: 'right' }}>
          <Word size={150} color={K.accent}>NEVER</Word>
          <Word size={150}>OPENED.</Word>
        </div>
      }
    >
      <WarehouseShell />
      <DestroyBin3D p={[2.1, 0, -2.2]} rotY={-0.35} />
      <pointLight position={[2.3, 1.6, -1.2]} color={K.red} intensity={5} distance={5} />
      <Vee3D position={[-0.45, 0, 0]} rotY={0.35} body="box" expr="shocked" look={[0.6, 0]} />
    </Shot>
  </AbsoluteFill>
);

/** B: "DESTROYED?" Vee on the belt sliding toward the bin. */
export const ThumbB: React.FC = () => (
  <AbsoluteFill>
    <Shot bars={false} mood="cool" cam={{ pos: [2.6, 2.0, 5.0], target: [3.6, 1.1, 0], fov: 42 }} fogNear={8} fogFar={24}
      overlay={
        <div style={{ position: 'absolute', left: 40, bottom: 40 }}>
          <Word size={150} color={K.accent}>DESTROYED?</Word>
        </div>
      }
    >
      <WarehouseShell />
      <Conveyor3D len={10} speed={0} />
      <DestroyBin3D p={[5.6, 0, 0.3]} rotY={-0.45} />
      <pointLight position={[5.4, 1.8, 1.2]} color={K.red} intensity={6} distance={6} />
      <Vee3D position={[2.0, 0.88, 0.1]} rotY={0.7} scale={0.95} body="box" expr="scared" look={[1, 0]} />
    </Shot>
  </AbsoluteFill>
);

/** C: "124,000" Vee in front of a huge red bar, the destroy-a-week stat. */
export const ThumbC: React.FC = () => (
  <AbsoluteFill>
    <Shot bars={false} mood="night" cam={{ pos: [-0.8, 1.5, 4.6], target: [0.6, 1.25, 0], fov: 40 }} keyPos={[-2, 6, 5]} fogNear={8} fogFar={24}
      overlay={
        <div style={{ position: 'absolute', right: 40, top: 60, textAlign: 'right' }}>
          <Word size={170} color={K.accent}>124,000</Word>
          <Word size={70}>DESTROYED. ONE WEEK.</Word>
        </div>
      }
    >
      <VoidFloor />
      <Bar3D p={[1.9, 0, -2]} h={3.6} c={K.red} w={1.6} />
      <Vee3D position={[-0.7, 0, 0.6]} rotY={0.45} body="box" expr="scared" look={[0.8, 0.6]} />
    </Shot>
  </AbsoluteFill>
);
