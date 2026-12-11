import React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  OffthreadVideo,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { SceneBeat, SceneMotionPreset } from '../utils/visual-storyboard';
import { fonts } from '../styles/fonts';
import { resolveMediaSource } from '../utils/media-source';
import { getBrollStageLayout, SHORTS_STAGE } from '../utils/shorts-safe-zone';
import { SceneProductStage3D, type ProductModelProfile, type ProductShot } from '../motion-graphics/SceneProductStage3D';
import type { SceneCreativeDirection } from '../compositions/SceneCreativeTreatment';

export const STAGE = SHORTS_STAGE;

type BeatStageProps = {
  beat: SceneBeat;
  images: string[];
  brollUrl?: string;
  metric: string | null;
  metricLabel: string;
  accent: string;
  motion: SceneMotionPreset;
  creativeDirection?: SceneCreativeDirection;
  productModelUrl?: string;
  productModelLabel?: string;
  brollLabel?: string;
};

// Cinematic deceleration curves (no linear robotic camera moves).
const EXPO_OUT = Easing.bezier(0.16, 1, 0.3, 1);
const CINEMATIC_IN_OUT = Easing.bezier(0.37, 0, 0.63, 1);

const StageBackdropHalo: React.FC<{ accent: string; opacity?: number }> = ({ accent, opacity = 0.22 }) => (
  <div
    style={{
      position: 'absolute',
      left: STAGE.left - 40,
      top: STAGE.top + 40,
      width: STAGE.width + 80,
      height: STAGE.height - 80,
      borderRadius: '50%',
      background: `radial-gradient(circle, ${accent} 0%, transparent 68%)`,
      opacity,
      filter: 'blur(42px)',
      pointerEvents: 'none',
    }}
  />
);

const ProductBox: React.FC<{
  src: string;
  scale?: number;
  x?: number;
  y?: number;
  rotate?: number;
  originX?: number;
  originY?: number;
  opacity?: number;
  box?: { left: number; top: number; width: number; height: number };
}> = ({ src, scale = 1, x = 0, y = 0, rotate = 0, originX = 0.5, originY = 0.5, opacity = 1, box = STAGE }) => (
  <Img
    src={resolveMediaSource(src)}
    style={{
      position: 'absolute',
      left: box.left,
      top: box.top,
      width: box.width,
      height: box.height,
      objectFit: 'contain',
      opacity,
      transformOrigin: `${originX * 100}% ${originY * 100}%`,
      transform: `translate3d(${x}px, ${y}px, 0) scale(${scale}) rotate(${rotate}deg)`,
      filter: 'drop-shadow(0 36px 56px rgba(0, 0, 0, 0.62))',
    }}
  />
);

export const BeatStage: React.FC<BeatStageProps> = ({
  beat,
  images,
  brollUrl,
  metric,
  metricLabel,
  accent,
  motion,
  creativeDirection,
  productModelUrl,
  productModelLabel,
  brollLabel,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const length = Math.max(1, beat.endFrame - beat.startFrame);
  const progress = Math.min(1, Math.max(0, frame / length));
  const main = images[0];
  const renderPlan = creativeDirection?.renderPlan;

  if (renderPlan?.renderer === 'three-product' && beat.kind !== 'callout' && beat.kind !== 'broll') {
    const shot: ProductShot = renderPlan.shotType.includes('exploded')
      ? 'exploded'
      : beat.kind === 'detail' || renderPlan.shotType.includes('macro')
        ? 'macro'
        : 'hero';
    return (
      <SceneProductStage3D
        profile={(renderPlan.productProfile || 'unresolved') as ProductModelProfile}
        shot={shot}
        cameraMove={renderPlan.cameraMove}
        accent={accent}
        modelUrl={productModelUrl}
        modelLabel={productModelLabel}
        durationFrames={length}
      />
    );
  }

  // Smooth spring entrance + eased cinematic camera drift.
  const enter = spring({
    frame,
    fps,
    durationInFrames: 20,
    config: { damping: 18, stiffness: 150, mass: 0.8 },
  });
  const easedCamera = interpolate(progress, [0, 1], [0, 1], { easing: CINEMATIC_IN_OUT });

  const cameraX = motion === 'pan-left'
    ? interpolate(easedCamera, [0, 1], [22, -22])
    : motion === 'pan-right'
      ? interpolate(easedCamera, [0, 1], [-22, 22])
      : 0;
  const cameraY = motion === 'float'
    ? Math.sin(easedCamera * Math.PI * 2) * 10
    : 0;
  const cameraRotate = motion === 'tilt-left'
    ? interpolate(easedCamera, [0, 1], [1.4, -1.4])
    : motion === 'tilt-right'
      ? interpolate(easedCamera, [0, 1], [-1.4, 1.4])
      : 0;
  const cameraScale = motion === 'push-in'
    ? interpolate(easedCamera, [0, 1], [0.98, 1.075])
    : interpolate(easedCamera, [0, 1], [1.03, 0.99]);

  if (beat.kind === 'detail') {
    const zoom = interpolate(progress, [0, 1], [1.36, 1.56], { easing: EXPO_OUT });
    const fadeIn = interpolate(frame, [0, 8], [0, 1], { easing: EXPO_OUT, extrapolateRight: 'clamp' });
    return (
      <>
        <StageBackdropHalo accent={accent} opacity={0.18} />
        <div
          style={{
            position: 'absolute',
            left: STAGE.left,
            top: STAGE.top,
            width: STAGE.width,
            height: STAGE.height,
            overflow: 'hidden',
            borderRadius: 40,
            background: 'rgba(15, 22, 35, 0.35)',
            boxShadow: '0 28px 80px rgba(0, 0, 0, 0.45)',
            opacity: fadeIn,
          }}
        >
          <ProductBox
            src={main}
            box={{ left: 0, top: 0, width: STAGE.width, height: STAGE.height }}
            scale={zoom * cameraScale}
            x={cameraX}
            y={cameraY}
            rotate={cameraRotate}
            originX={beat.focusX}
            originY={beat.focusY}
          />
          <AbsoluteFill
            style={{
              pointerEvents: 'none',
              background: 'radial-gradient(ellipse at center, transparent 58%, rgba(8,12,20,0.45) 100%)',
            }}
          />
        </div>
      </>
    );
  }

  if (beat.kind === 'gallery') {
    const src = images[beat.imageIndex % images.length] || main;
    const enterScale = interpolate(enter, [0, 1], [0.91, 1]);
    const enterY = interpolate(enter, [0, 1], [24, 0]);
    const enterRotate = interpolate(enter, [0, 1], [-1.2, 0]);
    return (
      <>
        <StageBackdropHalo accent={accent} opacity={0.2} />
        <ProductBox
          src={src}
          scale={enterScale * cameraScale}
          x={cameraX}
          y={enterY + cameraY}
          rotate={enterRotate + cameraRotate}
          opacity={interpolate(frame, [0, 8], [0, 1], { easing: EXPO_OUT, extrapolateRight: 'clamp' })}
        />
      </>
    );
  }

  if (beat.kind === 'callout' && metric) {
    const cardReveal = spring({
      frame: Math.max(0, frame - 3),
      fps,
      durationInFrames: 18,
      config: { damping: 16, stiffness: 175, mass: 0.75 },
    });
    const cardScale = interpolate(cardReveal, [0, 1], [0.88, 1]);
    const cardY = interpolate(cardReveal, [0, 1], [22, 0]);
    const small = metric.length > 9;

    return (
      <>
        <StageBackdropHalo accent={accent} opacity={0.24} />
        <ProductBox
          src={main}
          scale={interpolate(easedCamera, [0, 1], [0.76, 0.82]) * cameraScale}
          x={cameraX}
          y={58 + cameraY}
          rotate={cameraRotate}
          opacity={interpolate(frame, [0, 8], [0, 0.94], { easing: EXPO_OUT, extrapolateRight: 'clamp' })}
        />
        <div
          style={{
            position: 'absolute',
            left: 76,
            top: 560,
            padding: '24px 36px',
            borderRadius: 28,
            background: 'rgba(10, 15, 26, 0.72)',
            backdropFilter: 'blur(16px)',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            boxShadow: '0 24px 64px rgba(0, 0, 0, 0.45)',
            transformOrigin: 'left center',
            transform: `translate3d(0, ${cardY}px, 0) scale(${cardScale})`,
            opacity: interpolate(cardReveal, [0, 0.6], [0, 1], { extrapolateRight: 'clamp' }),
          }}
        >
          <div
            style={{
              fontSize: 20,
              fontWeight: 750,
              letterSpacing: 3,
              color: accent,
              textTransform: 'uppercase',
            }}
          >
            {metricLabel}
          </div>
          <div
            style={{
              marginTop: 8,
              fontFamily: fonts.heading,
              fontSize: small ? 88 : 112,
              fontWeight: 800,
              lineHeight: 0.96,
              letterSpacing: -3.5,
              color: '#F7FAFF',
              fontVariantNumeric: 'tabular-nums',
              whiteSpace: 'nowrap',
            }}
          >
            {metric}
          </div>
        </div>
      </>
    );
  }

  if (beat.kind === 'broll' && brollUrl) {
    const footageScale = interpolate(easedCamera, [0, 1], [1.03, 1.14]);
    const footageDrift = motion === 'pan-left'
      ? interpolate(easedCamera, [0, 1], [20, -20])
      : motion === 'pan-right'
        ? interpolate(easedCamera, [0, 1], [-20, 20])
        : Math.sin(easedCamera * Math.PI * 2) * 8;
    const stage = getBrollStageLayout(width, height);
    const portrait = height > width;
    return (
      <AbsoluteFill style={{ overflow: 'hidden', background: '#080C14' }}>
        <div
          data-testid="broll-safe-stage"
          style={{
            position: 'absolute',
            left: stage.left,
            top: stage.top,
            width: stage.width,
            height: stage.height,
            overflow: 'hidden',
            borderRadius: stage.borderRadius,
            background: '#080C14',
            border: portrait ? '2px solid rgba(112,196,255,.24)' : 'none',
            boxShadow: portrait ? '0 28px 80px rgba(0, 0, 0, 0.45)' : 'none',
          }}
        >
          <OffthreadVideo
            src={resolveMediaSource(brollUrl)}
            muted
            delayRenderTimeoutInMilliseconds={90000}
            delayRenderRetries={1}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `translate3d(${footageDrift}px, 0, 0) scale(${footageScale})`,
              filter: 'saturate(1.06) contrast(1.04)',
            }}
          />
          <AbsoluteFill
            style={{
              background: 'linear-gradient(180deg, rgba(4,9,17,0.18) 0%, transparent 32%, rgba(4,9,17,0.52) 100%)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 24,
              bottom: 24,
              maxWidth: 'calc(100% - 48px)',
              padding: '8px 14px',
              borderRadius: 999,
              background: 'rgba(8, 12, 20, 0.65)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.14)',
              color: '#F7FAFF',
              fontSize: portrait ? 16 : 18,
              fontWeight: 700,
              letterSpacing: 1.5,
            }}
          >
            {brollLabel || 'CENA DE USO REAL'}
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  // hero: clean studio entrance with subtle float.
  const heroScale = interpolate(enter, [0, 1], [0.92, 1]) * cameraScale;
  const heroFloatY = Math.sin(easedCamera * Math.PI) * -10;
  return (
    <>
      <StageBackdropHalo accent={accent} opacity={0.22} />
      <ProductBox
        src={main}
        scale={heroScale}
        x={cameraX}
        y={heroFloatY + cameraY}
        rotate={cameraRotate}
        opacity={interpolate(frame, [0, 8], [0, 1], { easing: EXPO_OUT, extrapolateRight: 'clamp' })}
      />
    </>
  );
};

/**
 * Subtle editorial light-wash cut between beats inside a scene.
 */
export const BeatWipe: React.FC<{ strength?: number; frames?: number }> = ({ strength = 0.35, frames = 10 }) => {
  const frame = useCurrentFrame();
  if (frame >= frames) return null;
  const t = interpolate(frame, [0, frames], [0, 1], { easing: EXPO_OUT, extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(circle at 50% 45%, rgba(255,255,255,0.16), transparent 65%)',
          opacity: interpolate(t, [0, 1], [strength, 0]),
        }}
      />
    </AbsoluteFill>
  );
};
