import React, { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { ProductShot } from './SceneProductStage3D';

// Parametric exterior reconstruction. The chassis proportions are tied to Xiaomi's
// published 279.80 × 181.65 × 7.5 mm dimensions; small cosmetic details are approximations.
const BODY_W = 1.8165;
const BODY_H = 2.798;
const BODY_D = 0.075;
const SCREEN_W = 1.64;
const SCREEN_H = 2.624;

function makeScreenTexture() {
  const width = 256;
  const height = 410;
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const u = x / (width - 1);
      const v = y / (height - 1);
      const warm = Math.max(0, 1 - Math.hypot((u - 0.23) / 0.53, (v - 0.2) / 0.52));
      const blue = Math.max(0, 1 - Math.hypot((u - 0.78) / 0.38, (v - 0.78) / 0.34));
      const ribbon = Math.max(0, 1 - Math.abs(v - (0.39 + 0.15 * Math.sin((u - 0.08) * Math.PI * 1.35))) / 0.18);
      let r = 222 * (1 - 0.62 * warm - 0.55 * blue - 0.48 * ribbon) + 255 * warm * 0.62 + 24 * blue * 0.55 + 239 * ribbon * 0.48;
      let g = 216 * (1 - 0.62 * warm - 0.55 * blue - 0.48 * ribbon) + 161 * warm * 0.62 + 89 * blue * 0.55 + 64 * ribbon * 0.48;
      let b = 246 * (1 - 0.62 * warm - 0.55 * blue - 0.48 * ribbon) + 53 * warm * 0.62 + 215 * blue * 0.55 + 86 * ribbon * 0.48;
      const offset = (y * width + x) * 4;
      data[offset] = Math.max(0, Math.min(255, Math.round(r)));
      data[offset + 1] = Math.max(0, Math.min(255, Math.round(g)));
      data[offset + 2] = Math.max(0, Math.min(255, Math.round(b)));
      data[offset + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

const Lens: React.FC<{ x: number; y: number; z: number }> = ({ x, y, z }) => (
  <group position={[x, y, z]}>
    <mesh rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.087, 0.087, 0.018, 48]} />
      <meshPhysicalMaterial color="#B7BBC3" metalness={0.86} roughness={0.22} />
    </mesh>
    <mesh position={[0, 0, -0.012]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.064, 0.064, 0.016, 48]} />
      <meshPhysicalMaterial color="#111722" metalness={0.12} roughness={0.16} />
    </mesh>
    <mesh position={[0.008, 0.012, -0.022]}>
      <sphereGeometry args={[0.022, 16, 12]} />
      <meshBasicMaterial color="#5C83A8" />
    </mesh>
  </group>
);

export const RedmiPad2ProModel: React.FC<{ shot: ProductShot }> = ({ shot }) => {
  const frame = useMemo(() => makeScreenTexture(), []);
  const body = useMemo(() => new RoundedBoxGeometry(BODY_W, BODY_H, BODY_D, 8, 0.075), []);
  const bezel = useMemo(() => new RoundedBoxGeometry(BODY_W - 0.055, BODY_H - 0.055, 0.018, 8, 0.07), []);
  const screen = useMemo(() => new RoundedBoxGeometry(SCREEN_W, SCREEN_H, 0.008, 8, 0.085), []);
  const backPlate = useMemo(() => new RoundedBoxGeometry(BODY_W - 0.035, BODY_H - 0.035, 0.009, 8, 0.06), []);
  const detailScale = shot === 'macro' ? 1.07 : 1;
  return (
    <group rotation={[0.08, 0, -0.035]} scale={detailScale}>
      {/* Aluminum chassis and front glass */}
      <mesh geometry={body} castShadow receiveShadow>
        <meshPhysicalMaterial color="#414148" metalness={0.78} roughness={0.28} clearcoat={0.72} />
      </mesh>
      <mesh geometry={bezel} position={[0, 0, BODY_D / 2 + 0.004]}>
        <meshPhysicalMaterial color="#101217" metalness={0.25} roughness={0.17} clearcoat={1} />
      </mesh>
      <mesh geometry={screen} position={[0, 0, BODY_D / 2 + 0.017]}>
        <meshBasicMaterial map={frame} toneMapped={false} />
      </mesh>
      {/* Front camera, centered in the upper bezel */}
      <mesh position={[0, BODY_H / 2 - 0.035, BODY_D / 2 + 0.022]}>
        <circleGeometry args={[0.014, 24]} />
        <meshBasicMaterial color="#0A0F19" />
      </mesh>

      {/* Graphite back and the reference-matched rear camera island */}
      <mesh geometry={backPlate} position={[0, 0, -BODY_D / 2 - 0.004]} rotation={[0, Math.PI, 0]}>
        <meshPhysicalMaterial color="#414148" metalness={0.66} roughness={0.34} />
      </mesh>
      <mesh position={[-BODY_W / 2 + 0.22, BODY_H / 2 - 0.27, -BODY_D / 2 - 0.014]}>
        <boxGeometry args={[0.33, 0.49, 0.024]} />
        <meshPhysicalMaterial color="#5B5B63" metalness={0.72} roughness={0.28} />
      </mesh>
      <Lens x={-BODY_W / 2 + 0.22} y={BODY_H / 2 - 0.17} z={-BODY_D / 2 - 0.031} />
      <Lens x={-BODY_W / 2 + 0.22} y={BODY_H / 2 - 0.37} z={-BODY_D / 2 - 0.031} />
      <mesh position={[-BODY_W / 2 + 0.22, BODY_H / 2 - 0.55, -BODY_D / 2 - 0.032]}>
        <sphereGeometry args={[0.024, 18, 14]} />
        <meshBasicMaterial color="#E9D9A9" />
      </mesh>

      {/* Power / volume keys and speaker apertures: their exact placement is approximate. */}
      <mesh position={[BODY_W / 2 + 0.006, 0.82, 0]}>
        <boxGeometry args={[0.022, 0.23, 0.035]} />
        <meshPhysicalMaterial color="#989AA1" metalness={0.82} roughness={0.24} />
      </mesh>
      <mesh position={[BODY_W / 2 + 0.006, 0.47, 0]}>
        <boxGeometry args={[0.022, 0.12, 0.035]} />
        <meshPhysicalMaterial color="#989AA1" metalness={0.82} roughness={0.24} />
      </mesh>
      {Array.from({ length: 7 }, (_, index) => (
        <mesh key={index} position={[-0.43 + index * 0.143, -BODY_H / 2 - 0.002, 0]}>
          <cylinderGeometry args={[0.009, 0.009, 0.012, 10]} />
          <meshBasicMaterial color="#14171D" />
        </mesh>
      ))}
    </group>
  );
};

export const REDMI_PAD_2_PRO_REFERENCE_DIMENSIONS_MM = Object.freeze({
  height: 279.8,
  width: 181.65,
  thickness: 7.5,
});
