import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { CalculateMetadataFunction } from 'remotion';
import { KineticCaption, type CaptionWord } from '../components/KineticCaption';
import { BeatStage, BeatWipe, STAGE } from '../components/BeatStage';
import {
  createSceneVisualPlan,
  extractPrimaryMetric,
  planSceneBeats,
  type SceneVisualPlan,
} from '../utils/visual-storyboard';
import { fonts } from '../styles/fonts';
import { SceneCreativeTreatment, type SceneCreativeDirection } from './SceneCreativeTreatment';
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
  /** Scene-level art direction may combine several independent visual templates. */
  creativeDirection?: SceneCreativeDirection;
  /** V3 beats mapped to local frames within this scene's Remotion Sequence. */
  manifestBeats?: ManifestoV3BeatFrame[];
};

export type EditorialSubtitle = {
  start: number;
  end: number;
  text: string;
  /** Real per-word timings from the TTS; drives the active-word highlight. */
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
  /** Optional background music (low volume under the narration). */
  musicUrl?: string;
  visualTemplateId?: string;
  /** Estilo Lemo resolvido pelo worker; propaga até as composições para tratamento visual. */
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
  blueDark: '#1428A0',
  cyan: '#70C4FF',
  amber: '#FFB85C',
};

const SCENE_TEMPLATE_ACCENTS: Record<string, string> = {
  "premium-product-3d": "#D6B269",
  "exploded-teardown": "#38D2DC",
  "hologram-hud": "#5AFFE1",
  "kinetic-typography": "#FF49A6",
  "isometric-explainer": "#5BCD91",
  "cinematic-2d": "#FF975E",
  "lifestyle-demo": "#FFC275",
  "data-storytelling": "#599AFF",
  "comparison-arena": "#FF6868",
  "editorial-luxury": "#D8D0B8",
};

const TEMPLATE_SKINS: Record<string, { glow: string; accent: string; pattern: string }> = {
  "premium-product-3d": { glow: "rgba(214,178,105,.22)", accent: "#D6B269", pattern: "radial-gradient(ellipse at 50% 38%, rgba(214,178,105,.15), transparent 52%)" },
  "exploded-teardown": { glow: "rgba(56,210,220,.2)", accent: "#38D2DC", pattern: "linear-gradient(135deg, rgba(56,210,220,.09) 1px, transparent 1px)" },
  "hologram-hud": { glow: "rgba(90,255,225,.2)", accent: "#5AFFE1", pattern: "repeating-linear-gradient(0deg, rgba(90,255,225,.045) 0 1px, transparent 1px 44px)" },
  "kinetic-typography": { glow: "rgba(255,73,166,.2)", accent: "#FF49A6", pattern: "radial-gradient(ellipse at 18% 78%, rgba(255,73,166,.16), transparent 48%)" },
  "isometric-explainer": { glow: "rgba(91,205,145,.2)", accent: "#5BCD91", pattern: "linear-gradient(30deg, rgba(91,205,145,.06) 1px, transparent 1px)" },
  "cinematic-2d": { glow: "rgba(255,151,94,.2)", accent: "#FF975E", pattern: "radial-gradient(ellipse at 78% 24%, rgba(255,151,94,.17), transparent 48%)" },
  "lifestyle-demo": { glow: "rgba(255,194,117,.18)", accent: "#FFC275", pattern: "radial-gradient(ellipse at 22% 72%, rgba(255,194,117,.14), transparent 52%)" },
  "data-storytelling": { glow: "rgba(89,154,255,.22)", accent: "#599AFF", pattern: "linear-gradient(90deg, rgba(89,154,255,.05) 1px, transparent 1px)" },
  "comparison-arena": { glow: "rgba(255,82,82,.2)", accent: "#FF6868", pattern: "linear-gradient(90deg, rgba(66,133,244,.10) 0 49.5%, rgba(255,104,104,.10) 50.5% 100%)" },
  "editorial-luxury": { glow: "rgba(224,220,205,.18)", accent: "#D8D0B8", pattern: "radial-gradient(ellipse at 50% 50%, rgba(224,220,205,.10), transparent 60%)" },
};

const TemplateAtmosphere: React.FC<{ templateId?: string }> = ({ templateId }) => {
  const skin = TEMPLATE_SKINS[templateId || ""] || null;
  if (!skin) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: skin.pattern, opacity: 0.9 }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, " + skin.glow + ", transparent 58%)" }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 9, height: "100%", background: skin.accent, opacity: 0.72 }} />
    </AbsoluteFill>
  );
};

const HookFrames = 3;
/** Shorts text column: 70px left, 170px right keeps clear of the YouTube Shorts button column. */
const TEXT = { left: 70, right: 170 } as const;

export const calculateEditorialMetadata: CalculateMetadataFunction<EditorialReviewProps> = ({ props }) => ({
  durationInFrames: Math.max(1, Math.ceil(props.totalDuration * props.fps)),
});

const Background: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill
    style={{
      overflow: 'hidden',
      background: 'radial-gradient(ellipse at 52% 43%, #1B2D4C 0%, #0F1623 48%, #080C14 100%)',
      color: colors.paper,
      fontFamily: fonts.body,
    }}
  >
    <AbsoluteFill
      style={{
        background:
          'radial-gradient(circle at 82% 16%, rgba(66,133,244,0.22), transparent 27%), radial-gradient(circle at 14% 76%, rgba(20,40,160,0.23), transparent 32%)',
      }}
    />
    {children}
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        background: 'linear-gradient(180deg, rgba(4,8,16,.12) 0%, transparent 26%, transparent 72%, rgba(4,8,16,.48) 100%)',
      }}
    />
  </AbsoluteFill>
);

const Eyebrow: React.FC<{ children: React.ReactNode; color?: string }> = ({ children, color = colors.cyan }) => (
  <div
    style={{
      color,
      fontSize: 30,
      fontWeight: 850,
      letterSpacing: 5,
      lineHeight: 1.15,
      textTransform: 'uppercase',
    }}
  >
    {children}
  </div>
);

const AccentLine: React.FC = () => (
  <div
    style={{
      position: 'absolute',
      bottom: 405,
      left: TEXT.left,
      right: TEXT.right,
      height: 4,
      borderRadius: 10,
      background: 'rgba(255,255,255,.12)',
      overflow: 'hidden',
    }}
  >
    <div style={{ width: '100%', height: '100%', background: 'linear-gradient(90deg,#1428A0,#4285F4,#70C4FF)' }} />
  </div>
);

/** Headline size that fits the fixed 220..480 header band without touching the media stage. */
const HEADER_TEXT_WIDTH = 740;
const HEADER_TEXT_HEIGHT = 200;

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
      transform: `translateY(${y}px) scale(${scale})`,
      filter: 'drop-shadow(0 38px 52px rgba(0,0,0,.55))',
    }}
  />
);

/**
 * The hook is on screen, fully visible, from frame 0: Shorts viewers decide in the first
 * second, so there is no fade-in from nothing. The headline lands with a spring punch.
 */
const OpeningScene: React.FC<{
  title: string;
  category: string;
  hook: string;
  imageUrl: string;
}> = ({ category, hook, imageUrl }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const punch = spring({ frame, fps, durationInFrames: 18, config: { damping: 12, stiffness: 180, mass: 0.7 } });
  const scale = interpolate(punch, [0, 1], [1.14, 1]);
  // Spring overshoot must not lift the header above its 220px safe boundary.
  const rise = interpolate(punch, [0, 1], [30, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const productScale = interpolate(frame, [0, 3 * fps], [0.94, 1.0], { extrapolateRight: 'clamp' });
  const hookSize = fitHeadlineSize(hook, {
    width: HEADER_TEXT_WIDTH,
    maxHeight: HEADER_TEXT_HEIGHT,
    maxSize: 96,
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
          transform: `translateY(${rise}px) scale(${scale})`,
        }}
      >
        <Eyebrow>Vetor • {category}</Eyebrow>
        <div
          style={{
            marginTop: 18,
            fontFamily: fonts.heading,
            fontSize: hookSize,
            lineHeight: 1.02,
            fontWeight: 800,
            letterSpacing: hookSize < 60 ? -2 : -4,
            overflowWrap: 'anywhere',
            textShadow: '0 10px 34px rgba(0,0,0,.45)',
          }}
        >
          {hook}
        </div>
      </div>
      <StageImage src={imageUrl} scale={productScale} y={10} />
      <AccentLine />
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
    maxSize: 96,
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
    : SCENE_TEMPLATE_ACCENTS[scene.creativeDirection?.primaryTemplate || ""] || colors.cyan;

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

  const enter = spring({ frame, fps, durationInFrames: 18, config: { damping: 14, stiffness: 160, mass: 0.7 } });
  // Clamped: the overshoot would push the eyebrow 4px above the 220px safe top.
  const lift = interpolate(enter, [0, 1], [46, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <Background>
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
            metricLabel="ESPECIFICAÇÃO CITADA"
            accent={accent}
            motion={effectiveMotion}
            creativeDirection={scene.creativeDirection}
            productModelUrl={productModelUrl}
            productModelLabel={productModelLabel}
            brollLabel={scene.brollLabel}
          />
          <BeatWipe strength={beatIndex === 0 ? 0.8 : 0.4} />
          {beat.kind === 'callout' ? <Audio src={staticFile('sfx/pop.mp3')} volume={0.5} /> : null}
        </Sequence>
      ))}

      <SceneCreativeTreatment
        plan={scene.creativeDirection}
        accent={accent}
        label={label}
        sceneText={scene.text}
        metric={metric}
        manifestBeats={scene.manifestBeats || []}
      />

      <div
        style={{
          position: 'absolute',
          top: 220,
          left: TEXT.left,
          right: TEXT.right,
          transform: `translateY(${lift}px)`,
          opacity: interpolate(frame, [0, 6], [0, 1], { extrapolateRight: 'clamp' }),
        }}
      >
        <Eyebrow color={accent}>{eyebrow || category}</Eyebrow>
        <div
          style={{
            marginTop: 18,
            fontFamily: fonts.heading,
            fontSize: labelSize,
            lineHeight: 1.02,
            fontWeight: 800,
            letterSpacing: labelSize < 60 ? -2 : -3.4,
            overflowWrap: 'anywhere',
            textShadow: '0 8px 28px rgba(0,0,0,.6)',
          }}
        >
          {label}
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 360,
          left: TEXT.left,
          right: TEXT.right,
          display: 'flex',
          alignItems: 'center',
          gap: 22,
          color: colors.muted,
          opacity: interpolate(frame, [8, 20], [0, 0.95], { extrapolateRight: 'clamp' }),
        }}
      >
        <div style={{ fontSize: 28, fontWeight: 900, color: colors.blue }}>{String(index + 1).padStart(2, '0')}</div>
        <div style={{ flex: 1, height: 5, borderRadius: 8, background: 'rgba(255,255,255,.16)', overflow: 'hidden' }}>
          <div style={{ width: `${progress * 100}%`, height: '100%', background: 'linear-gradient(90deg,#1428A0,#4285F4,#70C4FF)' }} />
        </div>
        <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: 2 }}>
          {String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
        </div>
      </div>
      <AccentLine />
      {/* Scene-change sound: starts with the scene, sits well below the narration. */}
      <Audio src={staticFile('sfx/whoosh.mp3')} volume={0.32} />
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
  const enter = spring({ frame, fps, durationInFrames: 20, config: { damping: 13, stiffness: 150, mass: 0.8 } });
  const scale = interpolate(frame, [0, 60], [0.94, 1.0], { extrapolateRight: 'clamp' });
  const question = 'Vale a pena para o seu uso?';
  const questionSize = fitHeadlineSize(question, {
    width: HEADER_TEXT_WIDTH,
    maxHeight: 160,
    maxSize: 96,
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
          transform: `translateY(${interpolate(enter, [0, 1], [34, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}px)`,
        }}
      >
        <Eyebrow>{score > 0 ? `NOTA EDITORIAL • ${score.toFixed(1)} / 10` : 'VEREDITO EDITORIAL'}</Eyebrow>
        <div
          style={{
            marginTop: 12,
            color: colors.muted,
            fontSize: 24,
            fontWeight: 750,
            letterSpacing: 2,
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
            lineHeight: 1.02,
            fontWeight: 800,
            letterSpacing: -3.2,
          }}
        >
          {question}
        </div>
      </div>
      <StageImage src={imageUrl} scale={scale} />
      <AccentLine />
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
      maxVisibleWords={6}
    />
  );
};

export const EditorialReview: React.FC<EditorialReviewProps> = (props) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const gallery = props.productImages && props.productImages.length ? props.productImages : [props.imageUrl];
  const image = gallery[0] || props.imageUrl;
  const hookFrames = Math.round((props.hookDuration ?? HookFrames) * fps);
  const scenesEndFrame = props.scenes.reduce((max, scene) => Math.max(max, scene.endFrame), hookFrames);
  const closingDuration = Math.max(1, Math.round(props.totalDuration * fps) - scenesEndFrame);
  const visualPlan = createSceneVisualPlan(props.scenes, props.title + '|' + props.category);

  return (
    <AbsoluteFill style={{ backgroundColor: colors.ink }}>
      {props.scenes.some((scene) => scene.creativeDirection) ? null : (
        <TemplateAtmosphere templateId={props.visualTemplateId} />
      )}
      <Audio src={resolveMediaSource(props.audioUrl)} volume={0.96} />
      {props.musicUrl ? <Audio src={resolveMediaSource(props.musicUrl)} volume={0.07} loop /> : null}
      <Sequence from={0} durationInFrames={hookFrames} premountFor={fps}>
        <OpeningScene title={props.title} category={props.category} hook={props.hook} imageUrl={image} />
        <SceneCreativeTreatment
          plan={props.openingCreativeDirection || props.scenes[0]?.creativeDirection}
          accent={SCENE_TEMPLATE_ACCENTS[(props.openingCreativeDirection || props.scenes[0]?.creativeDirection)?.primaryTemplate || ""] || colors.cyan}
          label={props.hook}
          sceneText={props.hook}
          metric={null}
          manifestBeats={props.openingManifestBeats || []}
        />
      </Sequence>
      {props.scenes.map((scene, index) => {
        // Each scene leads with a different photo so consecutive scenes do not look alike.
        const offset = index % gallery.length;
        const images = [...gallery.slice(offset), ...gallery.slice(0, offset)];
        return (
          <Sequence
            key={scene.id}
            from={scene.startFrame}
            durationInFrames={Math.max(1, scene.endFrame - scene.startFrame)}
            premountFor={fps}
          >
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
          </Sequence>
        );
      })}
      <Sequence from={scenesEndFrame} durationInFrames={closingDuration} premountFor={fps}>
        <ClosingScene title={props.title} score={props.score} callToAction={props.callToAction} imageUrl={image} />
        <SceneCreativeTreatment
          plan={props.closingCreativeDirection}
          accent={SCENE_TEMPLATE_ACCENTS[props.closingCreativeDirection?.primaryTemplate || ""] || colors.cyan}
          label="VEREDITO FINAL"
          sceneText={props.callToAction}
          metric={null}
          manifestBeats={props.closingManifestBeats || []}
        />
      </Sequence>
      <SubtitleOverlay entries={props.subtitleEntries} frame={frame} fps={fps} />
    </AbsoluteFill>
  );
};
