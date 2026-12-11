import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  Loop,
  OffthreadVideo,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { CalculateMetadataFunction } from 'remotion';
import { TransitionSeries, springTiming } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { slide } from '@remotion/transitions/slide';
import { theme } from '../styles/theme';
import { fonts } from '../styles/fonts';
import { AnimatedText } from '../components/AnimatedText';
import { ScoreBar } from '../components/ScoreBar';
import { KineticCaption, type CaptionWord } from '../components/KineticCaption';
import { COMPARISON_BROLL_STAGE } from '../utils/shorts-safe-zone';
import type { SceneCreativeDirection } from './SceneCreativeTreatment';
import { motionFromVisualIntent, type SceneMotionPreset } from '../utils/visual-storyboard';
import { resolveMediaSource } from '../utils/media-source';

export interface SubtitleEntry {
  start: number;
  end: number;
  text: string;
  words?: CaptionWord[];
}

export interface ComparisonSceneData {
  id: number;
  text: string;
  duration: number;
  visualCue: string;
  brollKeywords: string[];
  startFrame: number;
  endFrame: number;
  type: 'intro' | 'product1' | 'product2' | 'comparison' | 'verdict';
  visualIntent?: string;
  creativeDirection?: SceneCreativeDirection;
}

type ComparisonVideoProps = {
  title: string;
  product1: { name: string; imageUrl: string; score: number };
  product2: { name: string; imageUrl: string; score: number };
  categories: Array<{ label: string; score1: number; score2: number }>;
  winner: 0 | 1 | 2;
  comparisonUrl?: string;
  hook: string;
  scenes: ComparisonSceneData[];
  callToAction: string;
  audioUrl: string;
  subtitleEntries: SubtitleEntry[];
  productImages?: string[];
  brollVideos?: string[];
  totalDuration: number;
  fps: number;
  openingCreativeDirection?: SceneCreativeDirection;
  closingCreativeDirection?: SceneCreativeDirection;
};

const TRANSITION_FRAMES = 12;
const EXPO_OUT = Easing.bezier(0.16, 1, 0.3, 1);
const CINEMATIC_IN_OUT = Easing.bezier(0.37, 0, 0.63, 1);

const StudioBackground: React.FC<{ accent?: string; children: React.ReactNode }> = ({
  accent = theme.blue,
  children,
}) => (
  <AbsoluteFill
    style={{
      overflow: 'hidden',
      background: 'radial-gradient(ellipse at 50% 42%, #162238 0%, #0D131F 52%, #080C14 100%)',
      color: theme.text,
      fontFamily: fonts.body,
    }}
  >
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        background: `radial-gradient(circle at 22% 24%, ${accent}1E, transparent 36%), radial-gradient(circle at 80% 72%, rgba(34, 197, 94, 0.14), transparent 36%)`,
      }}
    />
    {children}
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        background: 'linear-gradient(180deg, rgba(4,8,16,0.18) 0%, transparent 24%, transparent 68%, rgba(4,8,16,0.62) 100%)',
      }}
    />
  </AbsoluteFill>
);

const ProductHalo: React.FC<{ color: string; size?: number }> = ({ color, size = 460 }) => (
  <div
    style={{
      position: 'absolute',
      width: size,
      height: size,
      borderRadius: '50%',
      background: `radial-gradient(circle, ${color}33 0%, transparent 68%)`,
      filter: 'blur(38px)',
      pointerEvents: 'none',
    }}
  />
);

const HookScene: React.FC<{
  hook: string;
  product1: { name: string; imageUrl: string };
  product2: { name: string; imageUrl: string };
}> = ({ hook, product1, product2 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enter = spring({
    frame,
    fps,
    durationInFrames: 22,
    config: { damping: 16, stiffness: 165, mass: 0.78 },
  });
  const vsPop = spring({
    frame: Math.max(0, frame - 5),
    fps,
    durationInFrames: 18,
    config: { damping: 14, stiffness: 210, mass: 0.65 },
  });

  const leftX = interpolate(enter, [0, 1], [-48, 0]);
  const rightX = interpolate(enter, [0, 1], [48, 0]);
  const cardScale = interpolate(enter, [0, 1], [0.9, 1]);
  const textOpacity = interpolate(frame, [0, 12], [0, 1], { easing: EXPO_OUT, extrapolateRight: 'clamp' });
  const textY = interpolate(frame, [0, 16], [24, 0], { easing: EXPO_OUT, extrapolateRight: 'clamp' });

  return (
    <StudioBackground>
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 44,
          padding: '0 70px',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 28,
            transform: `scale(${cardScale})`,
          }}
        >
          <div
            style={{
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 16,
              padding: '28px 24px',
              borderRadius: 28,
              background: 'rgba(15, 22, 35, 0.56)',
              backdropFilter: 'blur(14px)',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              boxShadow: '0 24px 64px rgba(0, 0, 0, 0.45)',
              transform: `translate3d(${leftX}px, 0, 0)`,
            }}
          >
            <Img
              src={resolveMediaSource(product1.imageUrl)}
              style={{
                width: 250,
                height: 250,
                objectFit: 'contain',
                filter: 'drop-shadow(0 22px 34px rgba(0, 0, 0, 0.55))',
              }}
            />
            <span style={{ fontSize: 24, fontWeight: 750, color: theme.text, fontFamily: fonts.heading }}>
              {product1.name}
            </span>
          </div>

          <div
            style={{
              transform: `scale(${interpolate(vsPop, [0, 1], [0.5, 1])})`,
              opacity: interpolate(vsPop, [0, 0.5], [0, 1], { extrapolateRight: 'clamp' }),
              fontSize: 44,
              fontWeight: 900,
              letterSpacing: -1,
              color: theme.text,
              fontFamily: fonts.heading,
              padding: '12px 20px',
              borderRadius: 999,
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.16)',
            }}
          >
            VS
          </div>

          <div
            style={{
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 16,
              padding: '28px 24px',
              borderRadius: 28,
              background: 'rgba(15, 22, 35, 0.56)',
              backdropFilter: 'blur(14px)',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              boxShadow: '0 24px 64px rgba(0, 0, 0, 0.45)',
              transform: `translate3d(${rightX}px, 0, 0)`,
            }}
          >
            <Img
              src={resolveMediaSource(product2.imageUrl)}
              style={{
                width: 250,
                height: 250,
                objectFit: 'contain',
                filter: 'drop-shadow(0 22px 34px rgba(0, 0, 0, 0.55))',
              }}
            />
            <span style={{ fontSize: 24, fontWeight: 750, color: theme.text, fontFamily: fonts.heading }}>
              {product2.name}
            </span>
          </div>
        </div>

        <div style={{ opacity: textOpacity, transform: `translate3d(0, ${textY}px, 0)` }}>
          <AnimatedText
            text={hook}
            fontSize={48}
            color={theme.text}
            delay={0}
            maxWidth={880}
            style={{ textShadow: '0 8px 28px rgba(0, 0, 0, 0.6)' }}
          />
        </div>
      </div>
    </StudioBackground>
  );
};

const ProductScene: React.FC<{
  product: { name: string; imageUrl: string; score: number };
  accentColor: string;
  label: string;
  durationInFrames: number;
  fps: number;
  brollVideos: string[];
  sceneIndex: number;
  motion?: SceneMotionPreset;
}> = ({ product, accentColor, label, durationInFrames, fps, brollVideos, sceneIndex, motion = 'push-in' }) => {
  const frame = useCurrentFrame();
  const progress = Math.min(1, Math.max(0, frame / Math.max(1, durationInFrames)));
  const easedCamera = interpolate(progress, [0, 1], [0, 1], { easing: CINEMATIC_IN_OUT });
  const hasScore = Number.isFinite(product.score) && product.score > 0;
  const displayedScoreColor = hasScore ? accentColor : theme.muted;

  const useBroll = brollVideos.length > 0 && progress > 0.32 && progress < 0.88;
  const brollIndex = brollVideos.length > 0 ? sceneIndex % brollVideos.length : 0;

  const brollOpacity = useBroll
    ? interpolate(progress, [0.28, 0.42, 0.8, 0.92], [0, 1, 1, 0], {
        easing: CINEMATIC_IN_OUT,
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 0;
  const productOpacity = 1 - brollOpacity * 0.72;

  const enter = spring({
    frame,
    fps,
    durationInFrames: 20,
    config: { damping: 18, stiffness: 155, mass: 0.8 },
  });
  const enterY = interpolate(enter, [0, 1], [34, 0]);
  const enterScale = interpolate(enter, [0, 1], [0.92, 1]);

  const cameraX = motion === 'pan-left'
    ? interpolate(easedCamera, [0, 1], [24, -24])
    : motion === 'pan-right'
      ? interpolate(easedCamera, [0, 1], [-24, 24])
      : 0;
  const cameraY = motion === 'float' ? Math.sin(easedCamera * Math.PI * 2) * 10 : 0;
  const cameraRotate = motion === 'tilt-left'
    ? interpolate(easedCamera, [0, 1], [1.4, -1.4])
    : motion === 'tilt-right'
      ? interpolate(easedCamera, [0, 1], [-1.4, 1.4])
      : 0;
  const cameraScale = motion === 'push-in'
    ? interpolate(easedCamera, [0, 1], [0.98, 1.06])
    : interpolate(easedCamera, [0, 1], [1.03, 0.99]);

  return (
    <StudioBackground accent={accentColor}>
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 28,
        }}
      >
        {useBroll && brollVideos.length > 0 ? (
          <div
            style={{
              position: 'absolute',
              left: COMPARISON_BROLL_STAGE.left + 60,
              top: COMPARISON_BROLL_STAGE.top + 60,
              width: COMPARISON_BROLL_STAGE.width,
              height: COMPARISON_BROLL_STAGE.height,
              zIndex: 0,
              overflow: 'hidden',
              borderRadius: 36,
              boxShadow: '0 28px 80px rgba(0, 0, 0, 0.45)',
            }}
          >
            <Loop durationInFrames={Math.max(1, Math.round(3 * fps))}>
              <OffthreadVideo
                src={resolveMediaSource(brollVideos[brollIndex])}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  opacity: brollOpacity,
                  filter: 'brightness(0.45) contrast(1.06)',
                }}
                muted
              />
            </Loop>
          </div>
        ) : null}

        <ProductHalo color={accentColor} size={520} />

        <div
          style={{
            opacity: productOpacity * interpolate(frame, [0, 8], [0, 1], { easing: EXPO_OUT, extrapolateRight: 'clamp' }),
            transform: `translate3d(${cameraX}px, ${enterY + cameraY}px, 0) scale(${enterScale * cameraScale}) rotate(${cameraRotate}deg)`,
            zIndex: 1,
            padding: '44px 48px',
            borderRadius: 36,
            background: 'rgba(15, 22, 35, 0.56)',
            backdropFilter: 'blur(16px)',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            boxShadow: '0 28px 72px rgba(0, 0, 0, 0.48)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 26,
          }}
        >
          <div
            style={{
              fontSize: 22,
              fontWeight: 750,
              letterSpacing: 4,
              textTransform: 'uppercase',
              color: accentColor,
            }}
          >
            {label}
          </div>
          <Img
            src={resolveMediaSource(product.imageUrl)}
            style={{
              width: 340,
              height: 340,
              objectFit: 'contain',
              filter: 'drop-shadow(0 28px 42px rgba(0, 0, 0, 0.58))',
            }}
          />
          <div style={{ fontSize: 38, fontWeight: 800, color: theme.text, fontFamily: fonts.heading, letterSpacing: -1 }}>
            {product.name}
          </div>
          <div
            style={{
              padding: '12px 32px',
              borderRadius: 999,
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.14)',
              display: 'flex',
              alignItems: 'baseline',
              gap: 8,
            }}
          >
            <span
              style={{
                fontSize: 60,
                fontWeight: 800,
                color: displayedScoreColor,
                fontFamily: fonts.heading,
                fontVariantNumeric: 'tabular-nums',
                lineHeight: 1,
              }}
            >
              {hasScore ? product.score.toFixed(1) : '—'}
            </span>
            {hasScore ? <span style={{ fontSize: 24, color: theme.muted, fontWeight: 700 }}>/ 10</span> : null}
          </div>
        </div>
      </div>
    </StudioBackground>
  );
};

const ComparisonScene: React.FC<{
  product1Name: string;
  product2Name: string;
  categories: Array<{ label: string; score1: number; score2: number }>;
  durationInFrames: number;
}> = ({ product1Name, product2Name, categories, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const progress = Math.min(1, Math.max(0, frame / Math.max(1, durationInFrames)));
  const headerEnter = spring({ frame, fps, durationInFrames: 18, config: { damping: 18, stiffness: 160 } });

  return (
    <StudioBackground>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 24,
          width: '100%',
          height: '100%',
          padding: '0 80px',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            opacity: interpolate(headerEnter, [0, 1], [0, 1]),
            transform: `translate3d(0, ${interpolate(headerEnter, [0, 1], [20, 0])}px, 0)`,
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 20, fontWeight: 750, letterSpacing: 4, color: theme.muted, textTransform: 'uppercase' }}>
            Frente a Frente
          </div>
          <div style={{ marginTop: 8, fontSize: 44, fontWeight: 800, fontFamily: fonts.heading, letterSpacing: -1.4 }}>
            Comparação Direta
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            width: '100%',
            maxWidth: 860,
            padding: '12px 20px',
            borderRadius: 16,
            background: 'rgba(15, 22, 35, 0.5)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
          }}
        >
          <span style={{ fontSize: 26, fontWeight: 800, color: theme.blue, fontFamily: fonts.heading }}>{product1Name}</span>
          <span style={{ fontSize: 26, fontWeight: 800, color: theme.green, fontFamily: fonts.heading }}>{product2Name}</span>
        </div>

        {categories.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, width: '100%', maxWidth: 860 }}>
            {['Recursos documentados', 'Compatibilidade com seu uso', 'Preço total e condições', 'Garantia e devolução'].map((criterion, idx) => {
              const rowEnter = spring({ frame: Math.max(0, frame - idx * 5), fps, config: { damping: 18, stiffness: 150 } });
              return (
                <div
                  key={criterion}
                  style={{
                    width: '100%',
                    padding: '20px 26px',
                    borderRadius: 18,
                    background: 'rgba(15, 22, 35, 0.55)',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    color: theme.text,
                    fontSize: 26,
                    fontFamily: fonts.body,
                    textAlign: 'center',
                    opacity: interpolate(rowEnter, [0, 1], [0, 1]),
                    transform: `translate3d(0, ${interpolate(rowEnter, [0, 1], [16, 0])}px, 0)`,
                  }}
                >
                  {criterion}
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18, width: '100%', maxWidth: 860 }}>
            {categories.map((cat, index) => {
              const stagger = Math.max(0, frame - index * 6);
              const rowReveal = spring({ frame: stagger, fps, config: { damping: 18, stiffness: 160 } });
              const barOpacity = interpolate(progress, [index * 0.08, index * 0.08 + 0.12], [0, 1], {
                easing: EXPO_OUT,
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              });
              return (
                <div
                  key={cat.label}
                  style={{
                    width: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    opacity: Math.max(barOpacity, interpolate(rowReveal, [0, 1], [0, 1])),
                    transform: `translate3d(0, ${interpolate(rowReveal, [0, 1], [18, 0])}px, 0)`,
                  }}
                >
                  <div style={{ fontSize: 22, color: theme.muted, fontFamily: fonts.body, textAlign: 'center', fontWeight: 600 }}>
                    {cat.label}
                  </div>
                  <div style={{ display: 'flex', gap: 22 }}>
                    <div style={{ flex: 1 }}>
                      <ScoreBar label="" score={cat.score1} delay={index * 6} color={theme.blue} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <ScoreBar label="" score={cat.score2} delay={index * 6} color={theme.green} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </StudioBackground>
  );
};

const VerdictScene: React.FC<{
  winnerName: string;
  winnerScore: number;
  loserName: string;
  hasWinner: boolean;
  callToAction: string;
  title: string;
  shortenedUrl: string;
}> = ({ winnerName, winnerScore, loserName, hasWinner, callToAction, title, shortenedUrl }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, durationInFrames: 22, config: { damping: 16, stiffness: 155 } });
  const ctaEnter = spring({ frame: Math.max(0, frame - 10), fps, durationInFrames: 20, config: { damping: 18, stiffness: 150 } });
  const accent = hasWinner ? theme.green : theme.blue;

  return (
    <StudioBackground accent={accent}>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 26,
          height: '100%',
          padding: '0 72px',
          textAlign: 'center',
        }}
      >
        <ProductHalo color={accent} size={500} />

        <div
          style={{
            fontSize: 22,
            fontWeight: 750,
            letterSpacing: 4,
            textTransform: 'uppercase',
            color: accent,
            opacity: interpolate(enter, [0, 1], [0, 1]),
          }}
        >
          {hasWinner ? 'VEREDITO EDITORIAL' : 'COMO ESCOLHER'}
        </div>

        <div
          style={{
            fontFamily: fonts.heading,
            fontSize: hasWinner ? 56 : 40,
            fontWeight: 800,
            letterSpacing: -1.8,
            lineHeight: 1.05,
            color: theme.text,
            maxWidth: 880,
            opacity: interpolate(enter, [0, 1], [0, 1]),
            transform: `translate3d(0, ${interpolate(enter, [0, 1], [24, 0])}px, 0)`,
          }}
        >
          {hasWinner ? winnerName : 'Compare os dois antes de decidir'}
        </div>

        {hasWinner ? (
          <div
            style={{
              padding: '18px 44px',
              borderRadius: 999,
              background: 'rgba(15, 22, 35, 0.62)',
              backdropFilter: 'blur(14px)',
              border: '1px solid rgba(255, 255, 255, 0.14)',
              boxShadow: '0 20px 56px rgba(0, 0, 0, 0.45)',
              display: 'flex',
              alignItems: 'baseline',
              gap: 10,
              transform: `scale(${interpolate(enter, [0, 1], [0.88, 1])})`,
            }}
          >
            <span style={{ fontSize: 64, fontWeight: 800, color: accent, fontFamily: fonts.heading, fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>
              {winnerScore.toFixed(1)}
            </span>
            <span style={{ fontSize: 24, color: theme.muted, fontWeight: 700 }}>/ 10</span>
          </div>
        ) : null}

        <div style={{ fontSize: 28, color: theme.muted, maxWidth: 820, lineHeight: 1.3 }}>
          {hasWinner ? `Supera ${loserName} na média dos critérios analisados` : 'Avalie ficha técnica, compatibilidade, preço total e garantia.'}
        </div>

        <div
          style={{
            marginTop: 12,
            padding: '20px 38px',
            borderRadius: 20,
            background: theme.blue,
            boxShadow: '0 14px 40px rgba(37, 99, 235, 0.35)',
            opacity: interpolate(ctaEnter, [0, 1], [0, 1]),
            transform: `translate3d(0, ${interpolate(ctaEnter, [0, 1], [18, 0])}px, 0)`,
          }}
        >
          <span style={{ fontSize: 28, fontWeight: 800, color: theme.text, fontFamily: fonts.heading }}>{callToAction}</span>
        </div>

        <div
          style={{
            fontFamily: fonts.mono,
            fontSize: 22,
            color: theme.muted,
            opacity: interpolate(ctaEnter, [0, 1], [0, 0.85]),
          }}
        >
          {shortenedUrl} • {title}
        </div>
      </div>
    </StudioBackground>
  );
};

const SubtitleOverlay: React.FC<{ subtitles: SubtitleEntry[]; currentFrame: number; fps: number }> = ({
  subtitles,
  currentFrame,
  fps,
}) => {
  const currentTime = currentFrame / fps;
  const activeSubtitle = subtitles.find((s) => currentTime >= s.start && currentTime < s.end);

  if (!activeSubtitle || activeSubtitle.end <= activeSubtitle.start) return null;

  const progress = (currentTime - activeSubtitle.start) / (activeSubtitle.end - activeSubtitle.start);
  const opacity = interpolate(progress, [0, 0.06, 0.92, 1], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <KineticCaption
      text={activeSubtitle.text}
      progress={progress}
      opacity={opacity}
      words={activeSubtitle.words}
      time={currentTime}
      fps={fps}
      maxVisibleWords={3}
    />
  );
};

export const ComparisonVideo: React.FC<ComparisonVideoProps> = ({
  title,
  product1,
  product2,
  categories,
  winner,
  comparisonUrl,
  hook,
  scenes,
  callToAction,
  audioUrl,
  subtitleEntries,
  brollVideos = [],
  totalDuration,
  fps,
}) => {
  const frame = useCurrentFrame();

  const hasWinner = winner === 1 || winner === 2;
  const winnerProduct = winner === 2 ? product2 : product1;
  const loserProduct = winner === 1 ? product2 : product1;
  const shortenedUrl =
    typeof comparisonUrl === 'string' && comparisonUrl.startsWith('https://www.vetor.blog/comparativos/')
      ? comparisonUrl.replace('https://www.vetor.blog', 'vetor.blog')
      : 'vetor.blog/comparativos/';

  const hookFrames = Math.max(1, 3 * fps);
  const scenesEndFrame = scenes.reduce((max, s) => Math.max(max, s.endFrame), hookFrames);
  const verdictFrames = Math.max(1, Math.round(totalDuration * fps) - scenesEndFrame);
  const transitionTiming = springTiming({
    config: { damping: 200 },
    durationInFrames: TRANSITION_FRAMES,
  });

  return (
    <AbsoluteFill style={{ background: theme.bg, overflow: 'hidden' }}>
      <Audio src={resolveMediaSource(audioUrl)} volume={0.96} />

      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={hookFrames + TRANSITION_FRAMES}>
          <HookScene hook={hook} product1={product1} product2={product2} />
        </TransitionSeries.Sequence>

        {scenes.map((scene, index) => {
          const baseDuration = Math.max(1, scene.endFrame - scene.startFrame);
          const motion = motionFromVisualIntent(scene.visualIntent) || 'push-in';
          const presentation = index % 2 === 0 ? fade() : slide({ direction: 'from-right' });

          return (
            <React.Fragment key={scene.id}>
              <TransitionSeries.Transition presentation={presentation} timing={transitionTiming} />
              <TransitionSeries.Sequence durationInFrames={baseDuration + TRANSITION_FRAMES}>
                {scene.type === 'product1' ? (
                  <ProductScene
                    product={product1}
                    accentColor={theme.blue}
                    label="Produto 1"
                    durationInFrames={baseDuration + TRANSITION_FRAMES}
                    fps={fps}
                    brollVideos={brollVideos}
                    sceneIndex={scene.id}
                    motion={motion}
                  />
                ) : scene.type === 'product2' ? (
                  <ProductScene
                    product={product2}
                    accentColor={theme.green}
                    label="Produto 2"
                    durationInFrames={baseDuration + TRANSITION_FRAMES}
                    fps={fps}
                    brollVideos={brollVideos}
                    sceneIndex={scene.id}
                    motion={motion}
                  />
                ) : scene.type === 'comparison' ? (
                  <ComparisonScene
                    product1Name={product1.name}
                    product2Name={product2.name}
                    categories={categories}
                    durationInFrames={baseDuration + TRANSITION_FRAMES}
                  />
                ) : scene.type === 'verdict' ? (
                  <VerdictScene
                    winnerName={winnerProduct.name}
                    winnerScore={winnerProduct.score}
                    loserName={loserProduct.name}
                    hasWinner={hasWinner}
                    callToAction={callToAction}
                    title={title}
                    shortenedUrl={shortenedUrl}
                  />
                ) : (
                  <HookScene hook={scene.visualCue || hook} product1={product1} product2={product2} />
                )}
              </TransitionSeries.Sequence>
            </React.Fragment>
          );
        })}

        <TransitionSeries.Transition presentation={fade()} timing={transitionTiming} />
        <TransitionSeries.Sequence durationInFrames={verdictFrames + TRANSITION_FRAMES}>
          <VerdictScene
            winnerName={winnerProduct.name}
            winnerScore={winnerProduct.score}
            loserName={loserProduct.name}
            hasWinner={hasWinner}
            callToAction={callToAction}
            title={title}
            shortenedUrl={shortenedUrl}
          />
        </TransitionSeries.Sequence>
      </TransitionSeries>

      <SubtitleOverlay subtitles={subtitleEntries} currentFrame={frame} fps={fps} />
    </AbsoluteFill>
  );
};

export const calculateComparisonMetadata: CalculateMetadataFunction<ComparisonVideoProps> = ({ props }) => ({
  durationInFrames: Math.max(1, Math.ceil(props.totalDuration * props.fps)),
});
