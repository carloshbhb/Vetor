import React, { useLayoutEffect } from 'react';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';
import { K, LABEL_FONT } from './look';
import { SkyDome } from './fx';

type V3 = [number, number, number];

export type Mood = 'warm' | 'day' | 'night' | 'cool';

const MOODS: Record<Mood, { bg: string; fog: string; key: string; keyI: number; rim: string; rimI: number; sky: string; ground: string; hemiI: number; fillI: number; exp: number }> = {
  warm: { bg: '#D2AE85', fog: '#D2AE85', key: '#FFDCB0', keyI: 2.6, rim: '#FFE7C2', rimI: 1.4, sky: '#FFE8C8', ground: '#8A6E55', hemiI: 1.05, fillI: 0.9, exp: 1.2 },
  day: { bg: '#B9D3E4', fog: '#C9DCE6', key: '#FFF1DA', keyI: 2.8, rim: '#FFFFFF', rimI: 1.1, sky: '#D6E8F5', ground: '#8C8070', hemiI: 1.15, fillI: 0.75, exp: 1.15 },
  night: { bg: '#121419', fog: '#121419', key: '#F0E0CC', keyI: 2.3, rim: '#F5D9A8', rimI: 2.2, sky: '#4A5163', ground: '#1E1E22', hemiI: 0.6, fillI: 0.75, exp: 1.25 },
  cool: { bg: '#9AA6B2', fog: '#9AA6B2', key: '#F3F6FA', keyI: 2.4, rim: '#CFE2F5', rimI: 1.4, sky: '#E2EBF3', ground: '#6E6A64', hemiI: 1.05, fillI: 0.9, exp: 1.2 },
};

/** HD mode sky tops (the horizon is the mood's fog color so the sky melts into the haze). */
const SKY_TOP: Record<Mood, string> = { warm: '#B98A5E', day: '#6E9CC8', night: '#05070C', cool: '#6A7684' };

/** Sets exposure on the renderer (brighter overall without blowing out highlights). */
const Exposure: React.FC<{ v: number }> = ({ v }) => {
  const { gl } = useThree();
  useLayoutEffect(() => {
    gl.toneMappingExposure = v;
  });
  return null;
};

/** Moves the camera every frame. */
const Rig: React.FC<{ pos: V3; target: V3; fov: number }> = ({ pos, target, fov }) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.set(...pos);
    cam.fov = fov;
    cam.lookAt(new THREE.Vector3(...target));
    cam.updateProjectionMatrix();
  });
  return null;
};

const Lights: React.FC<{ mood: Mood; keyPos?: V3; camPos: V3; hd?: boolean }> = ({ mood, keyPos = [5, 8, 6], camPos, hd }) => {
  const m = MOODS[mood];
  return (
    <>
      <hemisphereLight args={[m.sky, m.ground, m.hemiI]} />
      <directionalLight
        position={keyPos}
        intensity={m.keyI}
        color={m.key}
        castShadow
        shadow-mapSize-width={hd ? 2048 : 1024}
        shadow-mapSize-height={hd ? 2048 : 1024}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-camera-far={60}
        shadow-bias={-0.0004}
        shadow-radius={6}
      />
      <directionalLight position={[-6, 5, -8]} intensity={m.rimI} color={m.rim} />
      {/* soft fill from the camera so faces never fall into black */}
      <directionalLight position={[camPos[0], camPos[1] + 1.5, camPos[2]]} intensity={m.fillI} color="#FFF4E8" />
    </>
  );
};

export type ShotProps = {
  cam: { pos: V3; target: V3; fov?: number };
  mood?: Mood;
  keyPos?: V3;
  fogNear?: number;
  fogFar?: number;
  /** Big cream label, IFOLOGY style ("1954"). */
  label?: string;
  labelPos?: 'left' | 'right' | 'center' | 'top';
  labelOpacity?: number;
  labelSize?: number;
  sub?: string;
  /** 0..1 camera shake amount. */
  shake?: number;
  /** White flash 0..1 */
  flash?: number;
  /** Letterbox bars (off for thumbnails). */
  bars?: boolean;
  /**
   * HD look (Ep 3 revision on): sky dome matched to the fog, handheld camera drift, 2048 shadows,
   * color grade and a deeper vignette. Off by default so older episodes render exactly as before.
   */
  hd?: boolean;
  /** HD: handheld drift amount (0 = locked, 1 = default, 2 = tense). */
  drift?: number;
  /** HD: draw the auto sky dome (turn off for indoor / void / underground shots). */
  sky?: boolean;
  /** HD: extra color tint over the frame, e.g. 'rgba(255,170,90,0.12)'. */
  tint?: string;
  /** HTML drawn over the 3D, under the bars. */
  overlay?: React.ReactNode;
  children: React.ReactNode;
};

const Grain: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, opacity: 0.07, mixBlendMode: 'overlay' }}>
      <filter id="grain">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={f % 7} />
      </filter>
      <rect width="100%" height="100%" filter="url(#grain)" />
    </svg>
  );
};

export const Shot: React.FC<ShotProps> = ({
  cam,
  mood = 'warm',
  keyPos,
  fogNear = 14,
  fogFar = 40,
  label,
  labelPos = 'left',
  labelOpacity = 1,
  labelSize = 120,
  sub,
  shake = 0,
  flash = 0,
  bars = true,
  overlay,
  hd = false,
  drift = 1,
  sky = true,
  tint,
  children,
}) => {
  const { width, height } = useVideoConfig();
  const fr = useCurrentFrame();
  const sh = shake ? [Math.sin(fr * 1.9) * 0.03 * shake, Math.cos(fr * 2.3) * 0.03 * shake, 0] : [0, 0, 0];
  // handheld drift: slow layered sines, scaled with distance so close-ups don't swim
  const dist = Math.hypot(cam.pos[0] - cam.target[0], cam.pos[1] - cam.target[1], cam.pos[2] - cam.target[2]);
  const dk = hd ? drift * Math.min(1, 0.25 + dist * 0.04) : 0;
  const hx = (Math.sin(fr * 0.031) * 0.6 + Math.sin(fr * 0.073 + 1.3) * 0.4) * 0.05 * dk;
  const hy = (Math.sin(fr * 0.027 + 2.1) * 0.6 + Math.sin(fr * 0.061) * 0.4) * 0.035 * dk;
  const camPos: V3 = [cam.pos[0] + sh[0] + hx, cam.pos[1] + sh[1] + hy, cam.pos[2]];
  const camTarget: V3 = [cam.target[0] + hx * 0.4, cam.target[1] + hy * 0.4, cam.target[2]];
  const m = MOODS[mood];
  const bar = bars ? Math.round(height * 0.1) : 0;
  const labelStyle: React.CSSProperties = {
    position: 'absolute',
    fontFamily: LABEL_FONT,
    fontWeight: 800,
    color: K.cream,
    fontSize: labelSize,
    letterSpacing: -2,
    textShadow: '0 6px 24px rgba(0,0,0,0.35)',
    opacity: labelOpacity,
    lineHeight: 1,
    ...(labelPos === 'left' ? { left: 170, top: '40%' } : {}),
    ...(labelPos === 'right' ? { right: 170, top: '22%' } : {}),
    ...(labelPos === 'top' ? { left: 0, right: 0, top: bar + 60, textAlign: 'center' } : {}),
    ...(labelPos === 'center' ? { left: 0, right: 0, top: '42%', textAlign: 'center' } : {}),
  };
  const canvas = (
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, outputColorSpace: THREE.SRGBColorSpace }}
        camera={{ fov: cam.fov ?? 35, near: 0.3, far: 220, position: cam.pos }}
      >
        <color attach="background" args={[m.bg]} />
        <fog attach="fog" args={[m.fog, fogNear, fogFar]} />
        <Rig pos={camPos} target={hd ? camTarget : cam.target} fov={cam.fov ?? 35} />
        <Exposure v={m.exp} />
        <Lights mood={mood} keyPos={keyPos} camPos={camPos} hd={hd} />
        {hd && sky ? <SkyDome top={SKY_TOP[mood]} horizon={m.fog} sun={keyPos ?? [5, 8, 6]} sunColor={mood === 'night' ? '#203048' : m.key} glow={mood === 'night' ? 0.3 : 1} /> : null}
        {children}
      </ThreeCanvas>
  );
  return (
    <AbsoluteFill style={{ background: '#000000' }}>
      {hd ? <AbsoluteFill style={{ filter: mood === 'night' ? 'contrast(1.1) saturate(1.05)' : 'contrast(1.08) saturate(1.15)' }}>{canvas}</AbsoluteFill> : canvas}
      {hd ? (
        <>
          {/* grade: warm light from above, cooler shadows below */}
          <AbsoluteFill style={{ background: mood === 'night' ? 'linear-gradient(180deg, rgba(60,90,140,0.10), rgba(0,0,0,0.18))' : 'linear-gradient(180deg, rgba(255,214,150,0.10), rgba(255,255,255,0) 45%, rgba(30,40,70,0.14))', mixBlendMode: 'soft-light' }} />
          {tint ? <AbsoluteFill style={{ background: tint, mixBlendMode: 'soft-light' }} /> : null}
          <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 48%, rgba(0,0,0,0.38) 100%)' }} />
        </>
      ) : (
        <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.24) 100%)' }} />
      )}
      <Grain />
      {flash > 0 ? <AbsoluteFill style={{ background: '#FFFFFF', opacity: flash }} /> : null}
      {overlay}
      {label ? (
        <div style={labelStyle}>
          {label}
          {sub ? <div style={{ fontSize: 46, letterSpacing: 0, marginTop: 14, opacity: 0.9 }}>{sub}</div> : null}
        </div>
      ) : null}
      {bars ? <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: bar, background: '#000000' }} /> : null}
      {bars ? <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: bar, background: '#000000' }} /> : null}
    </AbsoluteFill>
  );
};
