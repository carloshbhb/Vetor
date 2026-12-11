import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { CalculateMetadataFunction } from 'remotion';
import { TransitionSeries, springTiming } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { slide } from '@remotion/transitions/slide';
import { KineticCaption, type CaptionWord } from '../components/KineticCaption';
import { BeatStage, BeatWipe, STAGE } from '../components/BeatStage';
import {
  createSceneVisualPlan,
  extractPrimaryMetric,
  planSceneBeats,
  type SceneVisualPlan,
} from '../utils/visual-storyboard';
import { fonts } from '../styles/fonts';
import type { SceneCreativeDirection } from './SceneCreativeTreatment';
import { motionPresetForManifestoV3Beat } from '../utils/manifesto-v3-remotion';
import type { ManifestoV3BeatFrame } from '../utils/manifesto-v3-remotion';
import { resolveMediaSource } from '../utils/media-source';
import { fitHeadlineSize, headlineFromText, toHeadline, truncateHeadline } from '../utils/scene-headline';

export type EditorialScene = {
  id: number;
  text: string;
  duration: number;
  visualCue: string;
  brollKeywords: string[];
  brollLabel?: string;
  startFrame: number;
  endFrame: number;
  visualIntent?: string;
  visualTemplates?: string[];
  creativeDirection?: SceneCreativeDirection;
  manifestBeats?: ManifestoV3BeatFrame[];
};

export type EditorialSubtitle = {
  start: number;
  end: number;
  text: string;
  words?: CaptionWord[];
};

export type EditorialReviewProps = {
  title: string;
  imageUrl: string;
  score: number;
  category: string;
  hook: string;
  scenes: EditorialScene[];
  callToAction: string;
  audioUrl: string;
  subtitleEntries: EditorialSubtitle[];
  productImages?: string[];
  productModelUrl?: string;
  productModelLabel?: string;
  brollVideos?: string[];
  totalDuration: number;
  fps: number;
  hookDuration?: number;
  musicUrl?: string;
  visualTemplateId?: string;
  lemoStyleId?: string;
  openingCreativeDirection?: SceneCreativeDirection;
  closingCreativeDirection?: SceneCreativeDirection;
  openingManifestBeats?: ManifestoV3BeatFrame[];
  closingManifestBeats?: ManifestoV3BeatFrame[];
};

const colors = {
  ink: '#080C14',
  surface: '#0F1623',
  paper: '#F7FAFF',
  muted: '#AEB8C8',
  blue: '#4285F4',
  cyan: '#70C4FF',
  amber: '#FFB85C',
};

const SCENE_ACCENTS: Record<string, string> = {
  'premium-product-3d': '#D6B269',
  'exploded-teardown': '#38D2DC',
  'hologram-hud': '#5AFFE1',
  'kinetic-typography': '#FF49A6',
  'isometric-explainer': '#5BCD91',
  'cinematic-2d': '#FF975E',
  'lifestyle-demo': '#FFC275',
  'data-storytelling': '#599AFF',
  'comparison-arena': '#FF6868',
  'editorial-luxury': '#D8D0B8',
};

const EXPO_OUT = Easing.bezier(0.16, 1, 0.3, 1);
const HookFrames = 3;
const TRANSITION_FRAMES = 12;
/** Shorts text column: 70px left, 170px right keeps clear of the YouTube Shorts button column. */
const TEXT = { left: 70, right: 170 } as const;
const HEADER_TEXT_WIDTH = 740;
const HEADER_TEXT_HEIGHT = 200;

export const calculateEditorialMetadata: CalculateMetadataFunction<EditorialReviewProps> = ({ props }) => ({
  durationInFrames: Math.max(1, Math.ceil(props.totalDuration * props.fps)),
});

const Background: React.FC<{ accent?: string; children: React.ReactNode }> = ({
  accent = colors.blue,
  children,
}) => (
  <AbsoluteFill
    style={{
      overflow: 'hidden',
      background: 'radial-gradient(ellipse at 52% 42%, #162238 0%, #0D131F 52%, #080C14 100%)',
      color: colors.paper,
      fontFamily: fonts.body,
    }}
  >
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        background: `radial-gradient(circle at 78% 18%, ${accent}1F, transparent 34%), radial-gradient(circle at 18% 76%, rgba(20, 40, 160, 0.16), transparent 38%)`,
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

const Eyebrow: React.FC<{ children: React.ReactNode; color?: string }> = ({ children, color = colors.cyan }) => (
  <div
    style={{
      color,
      fontSize: 24,
      fontWeight: 750,
      letterSpacing: 4.5,
      lineHeight: 1.15,
      textTransform: 'uppercase',
    }}
  >
    {children}
  </div>
);

const StageImage: React.FC<{ src: string; scale?: number; y?: number }> = ({ src, scale = 1, y = 0 }) => (
  <Img
    src={resolveMediaSource(src)}
    style={{
      position: 'absolute',
      left: STAGE.left,
      top: STAGE.top,
      width: STAGE.width,
      height: STAGE.height,
      objectFit: 'contain',
      transform: `translate3d(0, ${y}px, 0) scale(${scale})`,
      filter: 'drop-shadow(0 38px 56px rgba(0, 0, 0, 0.6))',
    }}
  />
);

const EditorialProgressLine: React.FC<{ progress: number; accent: string }> = ({ progress, accent }) => (
  <div
    style={{
      position: 'absolute',
      bottom: 365,
      left: TEXT.left,
      right: TEXT.right,
      height: 2,
      borderRadius: 4,
      background: 'rgba(255, 255, 255, 0.12)',
      overflow: 'hidden',
    }}
  >
    <div
      style={{
        width: `${Math.max(0, Math.min(100, progress * 100))}%`,
        height: '100%',
        background: `linear-gradient(90deg, ${colors.blue}, ${accent})`,
      }}
    />
  </div>
);

/**
 * The hook is visible from frame 0 with a crisp exponential deceleration.
 */
const OpeningScene: React.FC<{
  title: string;
  category: string;
  hook: string;
  imageUrl: string;
}> = ({ category, hook, imageUrl }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const punch = spring({
    frame,
    fps,
    durationInFrames: 20,
    config: { damping: 16, stiffness: 180, mass: 0.75 },
  });
  const scale = interpolate(punch, [0, 1], [1.08, 1]);
  const rise = interpolate(punch, [0, 1], [24, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const productScale = interpolate(frame, [0, 3 * fps], [0.94, 1.02], {
    easing: EXPO_OUT,
    extrapolateRight: 'clamp',
  });
  const hookSize = fitHeadlineSize(hook, {
    width: HEADER_TEXT_WIDTH,
    maxHeight: HEADER_TEXT_HEIGHT,
    maxSize: 92,
    minSize: 42,
  });

  return (
    <Background>
      <div
        style={{
          position: 'absolute',
          top: 220,
          left: TEXT.left,
          right: TEXT.right,
          transformOrigin: 'left top',
          transform: `translate3d(0, ${rise}px, 0) scale(${scale})`,
        }}
      >
        <Eyebrow>Vetor • {category}</Eyebrow>
        <div
          style={{
            marginTop: 16,
            fontFamily: fonts.heading,
            fontSize: hookSize,
            lineHeight: 1.03,
            fontWeight: 800,
            letterSpacing: hookSize < 60 ? -1.8 : -3.4,
            overflowWrap: 'anywhere',
            textShadow: '0 10px 34px rgba(0,0,0,0.45)',
          }}
        >
          {hook}
        </div>
      </div>
      <StageImage src={imageUrl} scale={productScale} y={8} />
    </Background>
  );
};

const FeatureScene: React.FC<{
  scene: EditorialScene;
  index: number;
  count: number;
  category: string;
  images: string[];
  brollUrl?: string;
  visual: SceneVisualPlan;
  seed: string;
  productModelUrl?: string;
  productModelLabel?: string;
}> = ({ scene, index, count, category, images, brollUrl, visual, seed, productModelUrl, productModelLabel }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const activeManifestBeat = scene.manifestBeats?.find((beat) => frame >= beat.startFrame && frame < beat.endFrame);
  const effectiveMotion = activeManifestBeat ? motionPresetForManifestoV3Beat(activeManifestBeat) : visual.motion;
  const durationFrames = Math.max(1, scene.endFrame - scene.startFrame);
  const progress = Math.max(0, Math.min(1, frame / durationFrames));
  const label = toHeadline(scene.visualCue, headlineFromText(scene.text, category));
  const labelSize = fitHeadlineSize(label, {
    width: HEADER_TEXT_WIDTH,
    maxHeight: HEADER_TEXT_HEIGHT,
    maxSize: 92,
    minSize: 44,
  });
  const metric = visual.mode === 'price-check' || visual.mode === 'tradeoff' ? null : extractPrimaryMetric(scene.text);
  const warning = visual.mode === 'tradeoff';
  const eyebrow = visual.mode === 'price-check'
    ? 'CONFIRA O PREÇO ATUAL'
    : warning
      ? 'PONTO DE ATENÇÃO'
      : visual.label;
  const accent = warning
    ? colors.amber
    : SCENE_ACCENTS[scene.creativeDirection?.primaryTemplate || ''] || colors.cyan;

  const beats = React.useMemo(
    () =>
      planSceneBeats(durationFrames, {
        fps,
        hasBroll: Boolean(brollUrl),
        hasMetric: Boolean(metric),
        imageCount: images.length,
        seed: seed + ':' + scene.id,
      }),
    [durationFrames, fps, brollUrl, metric, images.length, seed, scene.id],
  );

  const enter = spring({
    frame,
    fps,
    durationInFrames: 20,
    config: { damping: 18, stiffness: 160, mass: 0.75 },
  });
  const lift = interpolate(enter, [0, 1], [32, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const headerOpacity = interpolate(frame, [0, 10], [0, 1], { easing: EXPO_OUT, extrapolateRight: 'clamp' });

  return (
    <Background accent={accent}>
      {beats.map((beat, beatIndex) => (
        <Sequence
          key={beatIndex}
          from={beat.startFrame}
          durationInFrames={Math.max(1, beat.endFrame - beat.startFrame)}
          premountFor={beat.kind === 'broll' ? fps : 0}
        >
          <BeatStage
            beat={beat}
            images={images}
            brollUrl={brollUrl}
            metric={metric}
            metricLabel="ESPECIFICAÇÃO"
            accent={accent}
            motion={effectiveMotion}
            creativeDirection={scene.creativeDirection}
            productModelUrl={productModelUrl}
            productModelLabel={productModelLabel}
            brollLabel={scene.brollLabel}
          />
          {beatIndex > 0 ? <BeatWipe strength={0.3} /> : null}
          {beat.kind === 'callout' ? <Audio src={staticFile('sfx/pop.mp3')} volume={0.42} /> : null}
        </Sequence>
      ))}

      <div
        style={{
          position: 'absolute',
          top: 220,
          left: TEXT.left,
          right: TEXT.right,
          transform: `translate3d(0, ${lift}px, 0)`,
          opacity: headerOpacity,
        }}
      >
        <Eyebrow color={accent}>{eyebrow || category}</Eyebrow>
        <div
          style={{
            marginTop: 16,
            fontFamily: fonts.heading,
            fontSize: labelSize,
            lineHeight: 1.03,
            fontWeight: 800,
            letterSpacing: labelSize < 60 ? -1.8 : -3.2,
            overflowWrap: 'anywhere',
            textShadow: '0 8px 28px rgba(0, 0, 0, 0.55)',
          }}
        >
          {label}
        </div>
      </div>

      <EditorialProgressLine progress={(index + progress) / Math.max(1, count)} accent={accent} />
      <Audio src={staticFile('sfx/whoosh.mp3')} volume={0.26} />
    </Background>
  );
};

const ClosingScene: React.FC<{
  title: string;
  score: number;
  callToAction: string;
  imageUrl: string;
}> = ({ title, score, imageUrl }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({
    frame,
    fps,
    durationInFrames: 22,
    config: { damping: 16, stiffness: 150, mass: 0.8 },
  });
  const scale = interpolate(frame, [0, 60], [0.94, 1.02], {
    easing: EXPO_OUT,
    extrapolateRight: 'clamp',
  });
  const question = 'Vale a pena para o seu uso?';
  const questionSize = fitHeadlineSize(question, {
    width: HEADER_TEXT_WIDTH,
    maxHeight: 160,
    maxSize: 92,
    minSize: 48,
  });
  const shortTitle = truncateHeadline(title, 52);

  return (
    <Background>
      <div
        style={{
          position: 'absolute',
          top: 220,
          left: TEXT.left,
          right: TEXT.right,
          opacity: interpolate(enter, [0, 1], [0.15, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
          transform: `translate3d(0, ${interpolate(enter, [0, 1], [28, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}px, 0)`,
        }}
      >
        <Eyebrow>{score > 0 ? `NOTA EDITORIAL • ${score.toFixed(1)} / 10` : 'VEREDITO EDITORIAL'}</Eyebrow>
        <div
          style={{
            marginTop: 12,
            color: colors.muted,
            fontSize: 22,
            fontWeight: 700,
            letterSpacing: 1.8,
            whiteSpace: 'nowrap',
            textTransform: 'uppercase',
          }}
        >
          {shortTitle}
        </div>
        <div
          style={{
            marginTop: 16,
            fontFamily: fonts.heading,
            fontSize: questionSize,
            lineHeight: 1.03,
            fontWeight: 800,
            letterSpacing: -3.0,
          }}
        >
          {question}
        </div>
      </div>
      <StageImage src={imageUrl} scale={scale} />
      <EditorialProgressLine progress={1} accent={colors.cyan} />
    </Background>
  );
};

const SubtitleOverlay: React.FC<{
  entries: EditorialSubtitle[];
  frame: number;
  fps: number;
}> = ({ entries, frame, fps }) => {
  const time = frame / fps;
  const entry = entries.find((item) => time >= item.start && time < item.end);
  if (!entry) return null;

  const progress = Math.max(0, Math.min(1, (time - entry.start) / Math.max(0.01, entry.end - entry.start)));
  const opacity = interpolate(progress, [0, 0.04, 0.94, 1], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <KineticCaption
      text={entry.text}
      progress={progress}
      opacity={opacity}
      words={entry.words}
      time={time}
      fps={fps}
      maxVisibleWords={3}
    />
  );
};

export const EditorialReview: React.FC<EditorialReviewProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const gallery = props.productImages && props.productImages.length ? props.productImages : [props.imageUrl];
  const image = gallery[0] || props.imageUrl;
  const hookFrames = Math.max(1, Math.round((props.hookDuration ?? HookFrames) * fps));
  const scenesEndFrame = props.scenes.reduce((max, scene) => Math.max(max, scene.endFrame), hookFrames);
  const closingDuration = Math.max(1, Math.round(props.totalDuration * fps) - scenesEndFrame);
  const visualPlan = createSceneVisualPlan(props.scenes, props.title + '|' + props.category);
  const hasScenes = props.scenes.length > 0;
  const transitionTiming = springTiming({
    config: { damping: 200 },
    durationInFrames: TRANSITION_FRAMES,
  });

  return (
    <AbsoluteFill style={{ backgroundColor: colors.ink }}>
      <Audio src={resolveMediaSource(props.audioUrl)} volume={0.96} />
      {props.musicUrl ? <Audio src={resolveMediaSource(props.musicUrl)} volume={0.07} loop /> : null}

      <TransitionSeries>
        <TransitionSeries.Sequence
          durationInFrames={hookFrames + TRANSITION_FRAMES}
        >
          <OpeningScene title={props.title} category={props.category} hook={props.hook} imageUrl={image} />
        </TransitionSeries.Sequence>

        {props.scenes.map((scene, index) => {
          const offset = index % gallery.length;
          const images = [...gallery.slice(offset), ...gallery.slice(0, offset)];
          const baseDuration = Math.max(1, scene.endFrame - scene.startFrame);
          const presentation = index % 2 === 0
            ? fade()
            : slide({ direction: 'from-bottom' });

          return (
            <React.Fragment key={scene.id}>
              <TransitionSeries.Transition
                presentation={presentation}
                timing={transitionTiming}
              />
              <TransitionSeries.Sequence durationInFrames={baseDuration + TRANSITION_FRAMES}>
                <FeatureScene
                  scene={scene}
                  index={index}
                  count={props.scenes.length}
                  category={props.category}
                  images={images}
                  brollUrl={props.brollVideos?.[index] || undefined}
                  visual={visualPlan[index]}
                  seed={props.title}
                  productModelUrl={props.productModelUrl}
                  productModelLabel={props.productModelLabel}
                />
              </TransitionSeries.Sequence>
            </React.Fragment>
          );
        })}

        <TransitionSeries.Transition
          presentation={fade()}
          timing={transitionTiming}
        />
        <TransitionSeries.Sequence durationInFrames={closingDuration + TRANSITION_FRAMES}>
          <ClosingScene title={props.title} score={props.score} callToAction={props.callToAction} imageUrl={image} />
        </TransitionSeries.Sequence>
      </TransitionSeries>

      <SubtitleOverlay entries={props.subtitleEntries} frame={frame} fps={fps} />
    </AbsoluteFill>
  );
};
