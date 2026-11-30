import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

export type HandDrawnStyle = 'scribble' | 'underline' | 'orbit' | 'none';
type Props = { style: HandDrawnStyle; accent?: string; seed?: number };

/** Original, deterministic SVG strokes inspired by hand-animated motion graphics. */
export const HandDrawnMotionLayer: React.FC<Props> = ({ style, accent = '#4285F4', seed = 1 }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  if (style === 'none') return null;
  const progress = interpolate(frame, [2, 16], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const dash = 520 * (1 - progress);
  const y = height * (style === 'underline' ? 0.72 : 0.48) + Math.sin(seed * 2.1) * height * 0.018;
  const path = style === 'orbit'
    ? 'M ' + width * 0.24 + ' ' + y + ' C ' + width * 0.34 + ' ' + (y - 72) + ', ' + width * 0.65 + ' ' + (y + 72) + ', ' + width * 0.76 + ' ' + y
    : style === 'underline'
      ? 'M ' + width * 0.14 + ' ' + y + ' Q ' + width * 0.48 + ' ' + (y + 18) + ', ' + width * 0.86 + ' ' + y
      : 'M ' + width * 0.2 + ' ' + y + ' q 55 -44 105 0 t 105 0 t 105 0';
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <svg width="100%" height="100%" viewBox={'0 0 ' + width + ' ' + height}>
        <path d={path} fill="none" stroke={accent} strokeWidth={Math.max(3, width * 0.003)} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="520" strokeDashoffset={dash} opacity={0.82} />
        <path d={path} fill="none" stroke="#FFFFFF" strokeWidth={Math.max(1, width * 0.0009)} strokeLinecap="round" strokeDasharray="520" strokeDashoffset={dash + 7} opacity={0.42} />
      </svg>
    </AbsoluteFill>
  );
};
