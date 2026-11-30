import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

export type ScenePostProcessingEffect = 'film-grain' | 'scanline' | 'chromatic-edge' | 'soft-glow' | 'blueprint';

type Props = { effect: ScenePostProcessingEffect | null; accent?: string; intensity?: number };

/** Frame-deterministic Remotion post effects; no WebGL readback, random state or external GPU dependency. */
export const ScenePostProcessing: React.FC<Props> = ({ effect, accent = '#4285F4', intensity = 1 }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  if (!effect) return null;
  const pulse = 0.5 + 0.5 * Math.sin(frame * 0.19);
  const strength = Math.max(0, Math.min(1, intensity));
  if (effect === 'scanline') return <AbsoluteFill style={{ pointerEvents: 'none', opacity: 0.18 * strength, backgroundImage: 'repeating-linear-gradient(0deg, transparent 0px, transparent 5px, #000 6px)', mixBlendMode: 'multiply' }} />;
  if (effect === 'chromatic-edge') return <AbsoluteFill style={{ pointerEvents: 'none', opacity: 0.24 * strength, background: 'linear-gradient(90deg,#ff244422,transparent 12%,transparent 88%,#22d3ee22)', boxShadow: 'inset 8px 0 18px #ff244422,inset -8px 0 18px #22d3ee22' }} />;
  if (effect === 'soft-glow') return <AbsoluteFill style={{ pointerEvents: 'none', opacity: (0.12 + pulse * 0.08) * strength, background: 'radial-gradient(ellipse at 50% 48%,' + accent + '33,transparent 68%)', mixBlendMode: 'screen' }} />;
  if (effect === 'blueprint') return <AbsoluteFill style={{ pointerEvents: 'none', opacity: 0.16 * strength, backgroundImage: 'linear-gradient(' + accent + '44 1px,transparent 1px),linear-gradient(90deg,' + accent + '44 1px,transparent 1px)', backgroundSize: Math.max(24, Math.round(width / 28)) + 'px ' + Math.max(24, Math.round(height / 28)) + 'px', maskImage: 'radial-gradient(ellipse,#000 35%,transparent 82%)' }} />;
  const grainOpacity = interpolate(Math.sin(frame * 12.9898) * Math.cos(frame * 4.1414), [-1, 1], [0.035, 0.11]) * strength;
  return <AbsoluteFill style={{ pointerEvents: 'none', opacity: grainOpacity, backgroundImage: 'repeating-radial-gradient(circle at 17% 23%,#fff 0 0.6px,transparent 0.8px 3px)', backgroundSize: '7px 7px', mixBlendMode: 'soft-light' }} />;
};
