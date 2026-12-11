import React from 'react';
import { Easing, interpolate, spring, useVideoConfig } from 'remotion';
import { theme } from '../styles/theme';
import { fonts } from '../styles/fonts';
import { selectCaptionWindow } from '../utils/caption-window';
import { SHORTS_CAPTION_BAND } from '../utils/shorts-safe-zone';
import { LANDSCAPE_CAPTION_BAND } from '../utils/landscape-safe-zone';

export type CaptionWord = { text: string; start: number; end: number };

type KineticCaptionProps = {
  text: string;
  progress: number;
  opacity: number;
  variant?: 'portrait' | 'landscape';
  /** Real per-word timings (seconds) from the TTS. When present the highlight follows the spoken word. */
  words?: CaptionWord[];
  /** Current video time in seconds; required together with `words`. */
  time?: number;
  fps?: number;
  /**
   * Renders a rolling window of at most this many words inside a fixed-height
   * band. Without it the legacy full-cue behavior is preserved (ComparisonVideo).
   */
  maxVisibleWords?: number;
};

const HIGHLIGHT = '#FFD43B';
const EDITORIAL_SHADOW =
  '0 4px 18px rgba(0,0,0,0.88), 0 1px 3px rgba(0,0,0,0.95)';
const EXPO_OUT = Easing.bezier(0.16, 1, 0.3, 1);

const withBreakOpportunities = (word: string) =>
  word.replace(/([/._\-?&=#])/g, '$1\u200B');

/**
 * Modern editorial kinetic captions:
 * - Portrait (Shorts): clean floating typography with soft drop shadow (no heavy dark box
 *   or thick 9-way outline) and spring-driven active-word emphasis.
 * - Landscape: subtle frosted glass pill that stays unobtrusive at the bottom safe band.
 */
export const KineticCaption: React.FC<KineticCaptionProps> = ({
  text,
  progress,
  opacity,
  variant = 'portrait',
  words: timedWords,
  time,
  fps = 30,
  maxVisibleWords,
}) => {
  const { height: compositionHeight } = useVideoConfig();
  const landscape = variant === 'landscape';
  const timed = Boolean(timedWords && timedWords.length && typeof time === 'number');
  const allTokens = timed
    ? (timedWords as CaptionWord[]).map((word) => word.text)
    : text.trim().split(/\s+/).filter(Boolean);

  let activeIndex: number;
  if (timed) {
    const now = time as number;
    const list = timedWords as CaptionWord[];
    activeIndex = -1;
    for (let index = 0; index < list.length; index += 1) {
      if (now >= list[index].start) activeIndex = index;
    }
  } else {
    activeIndex = Math.min(
      Math.max(0, allTokens.length - 1),
      Math.floor(interpolate(progress, [0, 1], [0, allTokens.length], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })),
    );
  }

  const windowed = Boolean(maxVisibleWords && maxVisibleWords > 0);
  const { start, end } = windowed
    ? selectCaptionWindow(allTokens.length, activeIndex, maxVisibleWords as number)
    : { start: 0, end: allTokens.length };
  const tokens = windowed ? allTokens.slice(start, end) : allTokens;
  const activeVisibleIndex = activeIndex - start;

  const windowChars = tokens.reduce((total, token) => total + token.length + 1, 0);
  const fontSize = windowed
    ? landscape
      ? windowChars > 64 ? 28 : 34
      : windowChars > 34 ? 48 : windowChars > 22 ? 56 : 62
    : landscape
      ? tokens.length > 12 ? 29 : 34
      : tokens.length > 8 ? 48 : 56;

  let chunkOpacity = 1;
  let chunkSlideY = 0;
  if (windowed) {
    if (timed && activeIndex >= 0) {
      const chunkStart = (timedWords as CaptionWord[])[start].start;
      const chunkFrame = Math.max(0, ((time as number) - chunkStart) * fps);
      chunkOpacity = interpolate(chunkFrame, [0, 5], [0.25, 1], {
        easing: EXPO_OUT,
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
      chunkSlideY = interpolate(chunkFrame, [0, 7], [10, 0], {
        easing: EXPO_OUT,
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
    } else {
      const chunkAge = progress * Math.max(1, allTokens.length) - start;
      chunkOpacity = interpolate(chunkAge, [0, 0.5], [0.25, 1], {
        easing: EXPO_OUT,
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });
    }
  }

  const bandHeight = landscape ? LANDSCAPE_CAPTION_BAND.height : SHORTS_CAPTION_BAND.height;
  const bandBottom = landscape ? LANDSCAPE_CAPTION_BAND.bottom : compositionHeight - SHORTS_CAPTION_BAND.bottom;

  return (
    <div
      style={{
        position: 'absolute',
        bottom: windowed ? bandBottom : landscape ? LANDSCAPE_CAPTION_BAND.bottom : 420,
        height: windowed ? bandHeight : undefined,
        left: landscape ? LANDSCAPE_CAPTION_BAND.left : 70,
        right: landscape ? LANDSCAPE_CAPTION_BAND.right : 170,
        zIndex: 100,
        opacity: opacity * chunkOpacity,
        transform: `translateY(${chunkSlideY}px)`,
        display: 'flex',
        justifyContent: 'center',
        alignItems: windowed ? 'center' : undefined,
        minWidth: 0,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          background: landscape
            ? 'rgba(8, 12, 20, 0.68)'
            : windowed
              ? 'transparent'
              : 'rgba(8, 12, 20, 0.42)',
          backdropFilter: landscape ? 'blur(12px)' : undefined,
          border: landscape ? '1px solid rgba(255, 255, 255, 0.14)' : 'none',
          borderRadius: landscape ? 16 : 24,
          padding: landscape ? '14px 24px' : windowed ? '8px 12px' : '16px 24px',
          width: '100%',
          height: windowed ? '100%' : undefined,
          maxWidth: landscape ? LANDSCAPE_CAPTION_BAND.maxWidth : 840,
          minWidth: 0,
          boxSizing: 'border-box',
          display: windowed ? 'flex' : undefined,
          alignItems: windowed ? 'center' : undefined,
          justifyContent: windowed ? 'center' : undefined,
          textAlign: 'center',
          overflowWrap: 'break-word',
          wordBreak: 'normal',
          boxShadow: landscape ? '0 12px 36px rgba(0, 0, 0, 0.42)' : 'none',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            width: '100%',
            minWidth: 0,
            columnGap: landscape ? 9 : 16,
            rowGap: landscape ? 5 : 8,
            fontSize,
            fontWeight: landscape ? 750 : 850,
            color: theme.text,
            fontFamily: fonts.heading,
            lineHeight: windowed ? 1.1 : 1.15,
            letterSpacing: landscape ? -0.2 : -1.2,
            overflowWrap: 'break-word',
            wordBreak: 'normal',
            textShadow: landscape ? '0 2px 10px rgba(0,0,0,0.6)' : EDITORIAL_SHADOW,
          }}
        >
          {tokens.map((word, index) => {
            const tokenIndex = start + index;
            const isActive = index === activeVisibleIndex;
            const isPast = index < activeVisibleIndex;
            const isUpcoming = activeVisibleIndex >= 0 && index > activeVisibleIndex;

            let pop = 1;
            let liftY = 0;
            if (isActive && timed && !landscape) {
              const startedAgo = Math.max(
                0,
                ((time as number) - (timedWords as CaptionWord[])[tokenIndex].start) * fps,
              );
              const springPop = spring({
                frame: startedAgo,
                fps,
                config: { damping: 14, stiffness: 260, mass: 0.55 },
              });
              pop = interpolate(springPop, [0, 1], [1.0, 1.07]);
              liftY = interpolate(springPop, [0, 1], [0, -2]);
            } else if (isActive) {
              pop = 1.04;
            }

            if (word.length > 32) {
              pop = 1;
              liftY = 0;
            }

            if (landscape) {
              return (
                <span
                  key={tokenIndex}
                  style={{
                    display: 'inline-block',
                    maxWidth: '100%',
                    minWidth: 0,
                    boxSizing: 'border-box',
                    overflowWrap: 'break-word',
                    wordBreak: 'normal',
                    whiteSpace: 'normal',
                    color: isActive ? '#FFFFFF' : isPast ? 'rgba(247, 250, 255, 0.88)' : 'rgba(247, 250, 255, 0.62)',
                    background: isActive ? 'rgba(66, 133, 244, 0.85)' : 'transparent',
                    borderRadius: 8,
                    padding: isActive ? '2px 8px' : '2px 0',
                    transform: `scale(${pop})`,
                    transformOrigin: 'center',
                  }}
                >
                  {withBreakOpportunities(word)}
                </span>
              );
            }

            return (
              <span
                key={tokenIndex}
                style={{
                  display: 'inline-block',
                  maxWidth: '100%',
                  minWidth: 0,
                  boxSizing: 'border-box',
                  overflowWrap: 'break-word',
                  wordBreak: 'normal',
                  whiteSpace: 'normal',
                  color: isActive
                    ? HIGHLIGHT
                    : isUpcoming
                      ? 'rgba(247, 250, 255, 0.68)'
                      : '#FFFFFF',
                  transform: `translateY(${liftY}px) scale(${pop})`,
                  transformOrigin: 'center bottom',
                }}
              >
                {withBreakOpportunities(word)}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
};
