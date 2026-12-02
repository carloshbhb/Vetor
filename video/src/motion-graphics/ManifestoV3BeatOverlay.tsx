import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { ManifestoV3BeatFrame } from '../utils/manifesto-v3-remotion';
import { ThreeMotionGraphicsScene, type ThreeMotionVariant } from './ThreeMotionGraphicsScene';
import { PixelFxOverlay } from './PixelFxOverlay';

type Props = {
  beats?: ManifestoV3BeatFrame[];
  accent: string;
};

function HighlightedText({ text, token, accent }: { text: string; token: string; accent: string }) {
  if (!text || !token) return <>{text}</>;
  const index = text.toLocaleLowerCase().indexOf(token.toLocaleLowerCase());
  if (index < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, index)}
      <span style={{ color: accent, textShadow: '0 0 24px ' + accent + '66' }}>{text.slice(index, index + token.length)}</span>
      {text.slice(index + token.length)}
    </>
  );
}

const BeatCorner: React.FC<{ label: string; accent: string; text: string; token: string; style?: React.CSSProperties }> = ({
  label, accent, text, token, style,
}) => (
  <div style={{
    position: 'absolute',
    maxWidth: 'min(46%, 760px)',
    padding: '14px 20px 16px',
    borderLeft: '4px solid ' + accent,
    background: 'linear-gradient(110deg,rgba(4,10,20,.94),rgba(4,10,20,.55))',
    boxShadow: '0 14px 38px rgba(0,0,0,.3)',
    backdropFilter: 'blur(8px)',
    ...style,
  }}>
    <div style={{ color: accent, fontSize: 14, fontWeight: 900, letterSpacing: 3, textTransform: 'uppercase' }}>{label}</div>
    <div style={{ marginTop: 7, color: '#F7FAFF', fontSize: 26, lineHeight: 1.04, fontWeight: 950, letterSpacing: -0.7 }}>
      <HighlightedText text={text} token={token} accent={accent} />
    </div>
  </div>
);

/**
 * The persisted V3 shot_treatment now selects a real Remotion visual treatment.
 * All variants live inside SceneCreativeTreatment's platform-safe clip.
 */
export const ManifestoV3BeatOverlay: React.FC<Props> = ({ beats = [], accent }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const beat = beats.find((item) => frame >= item.startFrame && frame < item.endFrame);
  const localFrame = beat ? Math.max(0, frame - beat.startFrame) : 0;
  const entrance = spring({ frame: localFrame, fps, config: { damping: 16, stiffness: 170, mass: 0.72 } });
  const settle = interpolate(entrance, [0, 1], [0.82, 1]);
  const fadeOut = beat
    ? interpolate(frame, [Math.max(beat.startFrame, beat.endFrame - 8), beat.endFrame], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
    : 0;
  if (!beat) return null;

  const render3D = beat.renderEngine === 'remotion_3d_postfx';
  const threeVariant: ThreeMotionVariant = beat.shotTreatment === 'depth_parallax'
    ? 'isometric'
    : beat.shotTreatment === 'macro_zoom_callout' ? 'exploded' : 'orbit';
  const renderPixelFx = beat.renderEngine === 'pixelfx_weather' && Boolean(beat.weatherFx);
  const text = beat.onScreenText || beat.highlightToken || beat.narration.slice(0, 56);
  const label = 'MANIFESTO V3  /  ' + beat.beatId;
  const common = {
    opacity: fadeOut,
    transform: 'translate3d(0,' + interpolate(entrance, [0, 1], [18, 0]) + 'px,0) scale(' + settle + ')',
    transformOrigin: 'left center',
  } as React.CSSProperties;
  const landscape = width > height;
  const side = landscape ? width * 0.055 : width * 0.08;
  const top = landscape ? height * 0.13 : height * 0.16;
  const shortText = text.length > (landscape ? 56 : 42) ? text.slice(0, landscape ? 53 : 39).trimEnd() + '…' : text;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
      {render3D ? (
        <AbsoluteFill style={{ opacity: fadeOut * 0.48 }}>
          <ThreeMotionGraphicsScene variant={threeVariant} accentColor={accent} />
        </AbsoluteFill>
      ) : null}
      {renderPixelFx ? (
        <PixelFxOverlay
          effectId="rain"
          opacity={beat.weatherFx === 'storm_heavy' ? 0.68 : 0.42}
        />
      ) : null}
      {beat.shotTreatment === 'hero_callout' ? (
        <BeatCorner label={label + '  /  HERO'} accent={accent} text={shortText} token={beat.highlightToken} style={{ ...common, left: side, bottom: landscape ? height * 0.16 : height * 0.24 }} />
      ) : null}

      {beat.shotTreatment === 'split_comparison' ? (
        <div style={{ position: 'absolute', left: side, right: side, top: height * 0.3, display: 'grid', gridTemplateColumns: '1fr 1px 1fr', alignItems: 'stretch', gap: 18, opacity: fadeOut, transform: 'scale(' + settle + ')' }}>
          <div style={{ padding: '18px 20px', borderTop: '3px solid ' + accent, background: 'linear-gradient(145deg,rgba(5,12,24,.88),rgba(5,12,24,.2))' }}>
            <div style={{ color: accent, fontSize: 14, fontWeight: 900, letterSpacing: 3 }}>CRITÉRIO</div>
            <div style={{ marginTop: 8, color: '#fff', fontSize: landscape ? 25 : 22, fontWeight: 950 }}>{shortText}</div>
          </div>
          <div style={{ background: accent, boxShadow: '0 0 22px ' + accent }} />
          <div style={{ padding: '18px 20px', borderTop: '3px solid rgba(255,255,255,.7)', background: 'linear-gradient(215deg,rgba(5,12,24,.88),rgba(5,12,24,.2))' }}>
            <div style={{ color: '#D8E5F8', fontSize: 14, fontWeight: 900, letterSpacing: 3 }}>PONTO DE DECISÃO</div>
            <div style={{ marginTop: 8, color: '#fff', fontSize: landscape ? 23 : 20, fontWeight: 800 }}>Compare com seu perfil de uso</div>
          </div>
        </div>
      ) : null}

      {beat.shotTreatment === 'process_flow' ? (
        <div style={{ position: 'absolute', left: side, right: side, bottom: landscape ? height * 0.16 : height * 0.27, opacity: fadeOut }}>
          <div style={{ height: 2, background: accent, transform: 'scaleX(' + interpolate(localFrame, [0, 22], [0.08, 1], { extrapolateRight: 'clamp' }) + ')', transformOrigin: 'left', boxShadow: '0 0 18px ' + accent }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginTop: 10 }}>
            {['01  CONTEXTO', '02  EVIDÊNCIA', '03  CONCLUSÃO'].map((step, index) => (
              <div key={step} style={{ color: '#F7FAFF', fontSize: landscape ? 15 : 12, fontWeight: 950, letterSpacing: 1.4 }}>
                <span style={{ color: accent }}>{step.slice(0, 2)}</span>{step.slice(2)}
                <div style={{ marginTop: 5, width: landscape ? 14 : 10, height: landscape ? 14 : 10, borderRadius: 20, background: index === 0 || localFrame > (index * 8) ? accent : '#526078', boxShadow: index === 0 || localFrame > (index * 8) ? '0 0 14px ' + accent : 'none' }} />
              </div>
            ))}
          </div>
          <div style={{ marginTop: 12, color: '#fff', fontSize: landscape ? 24 : 20, fontWeight: 900 }}>{shortText}</div>
        </div>
      ) : null}

      {beat.shotTreatment === 'macro_zoom_callout' ? (
        <>
          <div style={{ position: 'absolute', right: side, top: top, width: landscape ? height * 0.42 : width * 0.52, height: landscape ? height * 0.42 : width * 0.52, borderRadius: '50%', border: '2px solid ' + accent, boxShadow: '0 0 0 12px ' + accent + '22, inset 0 0 38px ' + accent + '22', transform: 'scale(' + interpolate(entrance, [0, 1], [0.55, 1]) + ')', opacity: fadeOut }} />
          <BeatCorner label={label + '  /  DETALHE'} accent={accent} text={shortText} token={beat.highlightToken} style={{ ...common, right: side, top: landscape ? height * 0.61 : height * 0.55 }} />
        </>
      ) : null}

      {beat.shotTreatment === 'kinetic_typography' ? (
        <div style={{ position: 'absolute', left: side, right: side, top: landscape ? height * 0.36 : height * 0.37, textAlign: 'center', opacity: fadeOut, transform: 'translateY(' + interpolate(entrance, [0, 1], [42, 0]) + 'px) scale(' + settle + ')', color: '#fff', fontSize: landscape ? 58 : 54, fontWeight: 1000, lineHeight: 0.98, letterSpacing: -2.6, textTransform: 'uppercase', textShadow: '0 12px 38px rgba(0,0,0,.86),0 0 32px ' + accent + '44' }}>
          <HighlightedText text={shortText} token={beat.highlightToken} accent={accent} />
        </div>
      ) : null}

      {beat.shotTreatment === 'depth_parallax' ? (
        <>
          {[0, 1, 2].map((layer) => (
            <div key={layer} style={{ position: 'absolute', left: side + layer * 20, right: side + layer * 20, top: top + layer * 18, bottom: height * (landscape ? 0.2 : 0.28) + layer * 18, border: '1px solid ' + accent + (layer === 0 ? '88' : '44'), transform: 'translate3d(' + (Math.sin((localFrame + layer * 9) / (18 + layer * 8)) * (18 + layer * 10)) + 'px,0,0)', opacity: fadeOut * (0.85 - layer * 0.18) }} />
          ))}
          <BeatCorner label={label + '  /  PROFUNDIDADE'} accent={accent} text={shortText} token={beat.highlightToken} style={{ ...common, left: side, bottom: height * (landscape ? 0.22 : 0.29) }} />
        </>
      ) : null}

      {beat.shotTreatment === 'contextual_broll' ? (
        <BeatCorner label={label + '  /  CONTEXTO'} accent={accent} text={shortText} token={beat.highlightToken} style={{ ...common, right: side, bottom: height * (landscape ? 0.17 : 0.25), borderLeft: 'none', borderRight: '4px solid ' + accent, textAlign: 'right' }} />
      ) : null}

      {beat.weatherFx ? (
        <AbsoluteFill style={{ opacity: fadeOut * (beat.weatherFx === 'storm_heavy' ? 0.28 : 0.16) }}>
          {Array.from({ length: beat.weatherFx === 'storm_heavy' ? 28 : 16 }, (_, index) => (
            <div key={index} style={{ position: 'absolute', left: ((index * 67 + 13) % 100) + '%', top: ((index * 41 + localFrame * (beat.weatherFx === 'storm_heavy' ? 13 : 8)) % 115) - 10 + '%', width: 2, height: beat.weatherFx === 'storm_heavy' ? 34 : 22, background: 'linear-gradient(180deg,transparent,' + accent + ')', transform: 'rotate(16deg)' }} />
          ))}
        </AbsoluteFill>
      ) : null}

      <div style={{ position: 'absolute', right: side, top: top * 0.72, color: accent, fontSize: 11, fontWeight: 900, letterSpacing: 2, opacity: fadeOut }}>
        {beat.renderEngine.replaceAll('_', ' ').toUpperCase()}
      </div>
    </AbsoluteFill>
  );
};
