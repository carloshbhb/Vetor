import React from 'react';
import { AbsoluteFill } from 'remotion';
import { Shot } from '../three/Shot';
import { Vee3D } from '../three/Vee3D';
import { K } from '../three/look';
import { MolecularCloud, Stars, Sun3D } from '../ep02/bits';
import { Word } from './Thumbnail';

/*
 * Ep 2 fallback thumbnails (Flow is the main pipeline). Render with:
 *   npx remotion still src/index.ts Ep02-Thumb-A out/ep02-thumb-a.png --gl=angle
 */

/** A: "OLDER THAN THE SUN." Shocked raindrop Vee, the Sun glowing behind him. */
export const Ep02ThumbA: React.FC = () => (
  <AbsoluteFill>
    <Shot bars={false} mood="night" cam={{ pos: [-0.5, 1.35, 3.4], target: [0.5, 1.15, 0], fov: 38 }} keyPos={[-3, 6, 5]} fogNear={30} fogFar={90}
      overlay={
        <div style={{ position: 'absolute', right: 50, top: 60, textAlign: 'right' }}>
          <Word size={120}>OLDER THAN</Word>
          <Word size={150} color={K.accent}>THE SUN.</Word>
        </div>
      }
    >
      <Stars />
      <Sun3D p={[3.4, 0.6, -6]} s={2.4} />
      <Vee3D position={[-0.45, 0, 0]} rotY={0.35} body="drop" expr="shocked" look={[0.6, 0]} />
    </Shot>
  </AbsoluteFill>
);

/** B: "OLDER THAN THE SUN?" Scared Vee in front of the cold cloud the Sun was born from. */
export const Ep02ThumbB: React.FC = () => (
  <AbsoluteFill>
    <Shot bars={false} mood="night" cam={{ pos: [-0.6, 1.3, 3.6], target: [0.6, 1.15, 0], fov: 40 }} keyPos={[-2, 6, 5]} fogNear={30} fogFar={90}
      overlay={
        <div style={{ position: 'absolute', right: 40, top: 70, textAlign: 'right' }}>
          <Word size={170} color={K.accent}>OLDER</Word>
          <Word size={90}>THAN THE SUN?</Word>
        </div>
      }
    >
      <Stars />
      <MolecularCloud p={[3, 1, -8]} s={1.2} />
      <Vee3D position={[-0.6, 0, 0.4]} rotY={0.45} body="drop" expr="scared" look={[0.8, 0.5]} />
    </Shot>
  </AbsoluteFill>
);
