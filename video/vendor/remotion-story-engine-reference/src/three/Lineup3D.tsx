import React from 'react';
import { Shot } from './Shot';
import { Vee3D, Expr3 } from './Vee3D';
import { K } from './look';
import { loadFonts3D } from './fonts';

loadFonts3D();

const Floor: React.FC = () => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
    <planeGeometry args={[60, 60]} />
    <meshStandardMaterial color={K.concrete} roughness={0.95} />
  </mesh>
);

export const Lineup3D: React.FC = () => {
  const ex: Expr3[] = ['neutral', 'happy', 'shocked', 'deadpan', 'smug', 'scared', 'thinking'];
  return (
    <Shot cam={{ pos: [0, 1.6, 9.5], target: [0, 1.0, 0], fov: 32 }} mood="warm" label="VEE" sub="3D base" labelPos="left">
      <Floor />
      {ex.map((e, i) => (
        <Vee3D key={e} position={[-3.6 + i * 1.2, 0, i % 2 ? -0.6 : 0]} expr={e} body={i === 5 ? 'box' : i === 6 ? 'retail' : 'hoodie'} rotY={-0.15 + i * 0.05} />
      ))}
      {/* one extra Vee per new episode body (Ep 2: raindrop) */}
      <Vee3D position={[4.8, 0, 0]} expr="happy" body="drop" rotY={0.2} />
      {/* Ep 3: tree */}
      <Vee3D position={[6.0, 0, -0.6]} expr="smug" body="tree" rotY={0.25} />
    </Shot>
  );
};
