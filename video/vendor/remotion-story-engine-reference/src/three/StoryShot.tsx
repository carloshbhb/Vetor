import React, { useLayoutEffect } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';
import { LABEL_FONT } from './look';

/**
 * StoryShot (Ep 5 look test on): the "story channel" look.
 * - Full frame, no letterbox bars.
 * - Two layers rendered with the same camera: the world (background) is blurred like a shallow
 *   depth of field; the characters (foreground) stay sharp and get a thin dark outline plus a warm halo.
 * - Warm filmic grade, haze, vignette, grain.
 * Add-only: nothing in the older episodes uses this.
 */

type V3 = [number, number, number];

export type StoryMood = 'dusk' | 'lamp' | 'rain' | 'morning';

const M: Record<StoryMood, { bg: string; fog: string; sky: string; ground: string; hemi: number; key: string; keyI: number; rim: string; rimI: number; exp: number; grade: string; haze: string }> = {
  dusk: { bg: '#2A2440', fog: '#3A3156', sky: '#7C6AA8', ground: '#2A2030', hemi: 0.9, key: '#FFC98A', keyI: 2.2, rim: '#FFB070', rimI: 2.4, exp: 1.25, grade: 'linear-gradient(180deg, rgba(120,90,200,0.16), rgba(255,150,90,0.10) 70%, rgba(20,10,40,0.25))', haze: 'rgba(150,120,210,0.10)' },
  lamp: { bg: '#3A2A26', fog: '#4A3530', sky: '#C89670', ground: '#3A2A24', hemi: 0.8, key: '#FFC580', keyI: 2.6, rim: '#FFD39A', rimI: 1.8, exp: 1.2, grade: 'linear-gradient(180deg, rgba(255,170,90,0.14), rgba(255,140,70,0.06) 60%, rgba(40,20,20,0.28))', haze: 'rgba(255,190,130,0.10)' },
  rain: { bg: '#1E2A3A', fog: '#2C3A4E', sky: '#6A80A0', ground: '#1A2230', hemi: 0.95, key: '#CFE0FF', keyI: 1.8, rim: '#FF8A5C', rimI: 2.2, exp: 1.3, grade: 'linear-gradient(180deg, rgba(90,130,200,0.16), rgba(0,0,0,0) 55%, rgba(10,20,40,0.30))', haze: 'rgba(140,170,220,0.10)' },
  morning: { bg: '#E8D8B8', fog: '#EADCC0', sky: '#FFF0D0', ground: '#9A8A6A', hemi: 1.2, key: '#FFF0D0', keyI: 2.6, rim: '#FFFFFF', rimI: 1.2, exp: 1.15, grade: 'linear-gradient(180deg, rgba(255,230,170,0.16), rgba(0,0,0,0) 60%, rgba(60,50,40,0.18))', haze: 'rgba(255,240,210,0.16)' },
};

const Rig: React.FC<{ pos: V3; target: V3; fov: number }> = ({ pos, target, fov }) => {
  const { camera, gl } = useThree();
  useLayoutEffect(() => {
    const c = camera as THREE.PerspectiveCamera;
    c.position.set(...pos);
    c.fov = fov;
    c.lookAt(new THREE.Vector3(...target));
    c.updateProjectionMatrix();
    gl.setClearColor(0x000000, 0);
  });
  return null;
};

const Exposure: React.FC<{ v: number }> = ({ v }) => {
  const { gl } = useThree();
  useLayoutEffect(() => {
    gl.toneMappingExposure = v;
  });
  return null;
};

const Lights: React.FC<{ mood: StoryMood; keyPos: V3; camPos: V3; shadows?: boolean }> = ({ mood, keyPos, camPos, shadows }) => {
  const m = M[mood];
  return (
    <>
      <hemisphereLight args={[m.sky, m.ground, m.hemi]} />
      <directionalLight position={keyPos} intensity={m.keyI} color={m.key} castShadow={shadows} shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12} shadow-bias={-0.0004} />
      {/* strong colored rim from behind, the "glow" side of the character */}
      <directionalLight position={[-camPos[0] * 0.6 - 3, 4, -8]} intensity={m.rimI} color={m.rim} />
      <directionalLight position={[camPos[0], camPos[1] + 1.2, camPos[2]]} intensity={0.8} color="#FFF2E6" />
    </>
  );
};

/** Projects a world point to pixel coordinates for the given camera (for HTML power UI over heads). */
export const project = (cam: { pos: V3; target: V3; fov?: number }, p: V3, w = 1920, h = 1080): [number, number] => {
  const c = new THREE.PerspectiveCamera(cam.fov ?? 35, w / h, 0.3, 220);
  c.position.set(...cam.pos);
  c.lookAt(new THREE.Vector3(...cam.target));
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
  const v = new THREE.Vector3(...p).project(c);
  return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h];
};

const Grain: React.FC<{ o?: number }> = ({ o = 0.06 }) => {
  const f = useCurrentFrame();
  return (
    <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, opacity: o, mixBlendMode: 'overlay' }}>
      <filter id="sgrain">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={f % 9} />
      </filter>
      <rect width="100%" height="100%" filter="url(#sgrain)" />
    </svg>
  );
};

export type StoryShotProps = {
  cam: { pos: V3; target: V3; fov?: number };
  mood?: StoryMood;
  keyPos?: V3;
  fogNear?: number;
  fogFar?: number;
  /** The world, drawn blurred. */
  world: React.ReactNode;
  /** Characters in focus, drawn sharp with outline + halo. */
  children?: React.ReactNode;
  /** Background blur in px (depth of field strength). */
  blur?: number;
  /** Halo color around in-focus characters. */
  glow?: string;
  /** Halo strength 0..1.5 */
  glowI?: number;
  /** Handheld drift 0..2 */
  drift?: number;
  /** HTML over the frame (power UI). */
  overlay?: React.ReactNode;
  flash?: number;
};

export const StoryShot: React.FC<StoryShotProps> = ({ cam, mood = 'dusk', keyPos = [5, 8, 6], fogNear = 12, fogFar = 60, world, children, blur = 9, glow = '#FFB066', glowI = 1, drift = 1, overlay, flash = 0 }) => {
  const { width, height } = useVideoConfig();
  const f = useCurrentFrame();
  const m = M[mood];
  const dist = Math.hypot(cam.pos[0] - cam.target[0], cam.pos[1] - cam.target[1], cam.pos[2] - cam.target[2]);
  const dk = drift * Math.min(1, 0.25 + dist * 0.04);
  const hx = (Math.sin(f * 0.031) * 0.6 + Math.sin(f * 0.073 + 1.3) * 0.4) * 0.04 * dk;
  const hy = (Math.sin(f * 0.027 + 2.1) * 0.6 + Math.sin(f * 0.061) * 0.4) * 0.028 * dk;
  const pos: V3 = [cam.pos[0] + hx, cam.pos[1] + hy, cam.pos[2]];
  const target: V3 = [cam.target[0] + hx * 0.4, cam.target[1] + hy * 0.4, cam.target[2]];
  const fov = cam.fov ?? 35;
  const gl = { antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping, outputColorSpace: THREE.SRGBColorSpace, premultipliedAlpha: false };
  const g = glowI;
  return (
    <AbsoluteFill style={{ background: m.bg }}>
      {/* world, out of focus (slightly oversized so the blur never shows the edge) */}
      <AbsoluteFill style={{ filter: `blur(${blur}px) saturate(1.15) contrast(1.05)`, transform: 'scale(1.04)' }}>
        <ThreeCanvas width={width} height={height} shadows gl={gl} camera={{ fov, near: 0.3, far: 220, position: pos }}>
          <color attach="background" args={[m.bg]} />
          <fog attach="fog" args={[m.fog, fogNear, fogFar]} />
          <Rig pos={pos} target={target} fov={fov} />
          <Exposure v={m.exp} />
          <Lights mood={mood} keyPos={keyPos} camPos={pos} shadows />
          {world}
        </ThreeCanvas>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: m.haze }} />
      {/* characters, in focus: dark outline + warm halo */}
      {children ? (
        <AbsoluteFill
          style={{
            filter: [
              'drop-shadow(0 0 1.2px rgba(20,12,28,0.95))',
              'drop-shadow(0 0 1.2px rgba(20,12,28,0.95))',
              `drop-shadow(0 0 ${4 * g}px ${glow})`,
              `drop-shadow(0 0 ${16 * g}px ${glow}88)`,
            ].join(' '),
          }}
        >
          <ThreeCanvas width={width} height={height} gl={gl} camera={{ fov, near: 0.3, far: 220, position: pos }} style={{ background: 'transparent' }}>
            <Rig pos={pos} target={target} fov={fov} />
            <Exposure v={m.exp} />
            <Lights mood={mood} keyPos={keyPos} camPos={pos} />
            {children}
          </ThreeCanvas>
        </AbsoluteFill>
      ) : null}
      {/* grade, bloom-ish lift, vignette, grain */}
      <AbsoluteFill style={{ background: m.grade, mixBlendMode: 'soft-light' }} />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 50%, rgba(10,5,20,0.42) 100%)' }} />
      <Grain />
      {overlay}
      {flash > 0 ? <AbsoluteFill style={{ background: '#FFFFFF', opacity: flash }} /> : null}
    </AbsoluteFill>
  );
};

/** Glowing badge over a head (premise UI: the power, not a caption). */
export const PowerBadge: React.FC<{ x: number; y: number; text: string; c?: string; s?: number; o?: number }> = ({ x, y, text, c = '#4BE38A', s = 1, o = 1 }) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      transform: `translate(-50%, -100%) scale(${s})`,
      transformOrigin: '50% 100%',
      opacity: o,
      padding: '10px 26px 12px',
      borderRadius: 18,
      background: 'rgba(16,22,30,0.82)',
      border: `4px solid ${c}`,
      boxShadow: `0 0 18px ${c}, 0 0 46px ${c}66, inset 0 0 12px ${c}44`,
      color: c,
      fontFamily: LABEL_FONT,
      fontWeight: 800,
      fontSize: 64,
      letterSpacing: 1,
      whiteSpace: 'nowrap',
      textShadow: `0 0 12px ${c}`,
    }}
  >
    {text}
    <div style={{ position: 'absolute', left: '50%', bottom: -16, width: 26, height: 26, background: 'rgba(16,22,30,0.82)', borderRight: `4px solid ${c}`, borderBottom: `4px solid ${c}`, transform: 'translateX(-50%) rotate(45deg)' }} />
  </div>
);
