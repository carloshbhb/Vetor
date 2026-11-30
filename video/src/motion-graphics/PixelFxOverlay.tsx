import React, { useLayoutEffect, useRef } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { composite, createFrame, createFx } from 'pixelfx';
import * as rain from 'pixelfx/fx/weather/rain';

const FRAME_WIDTH = 320;
const FRAME_HEIGHT = 180;
const RAIN_PALETTE = [
  '#0E1322', '#1A2440', '#283A5E', '#3A5482',
  '#5674A8', '#84A6D6', '#C0DCF8', '#F2F8FF',
];

type Props = {
  effectId: string;
  opacity?: number;
};

/**
 * Deterministic, frame-addressable PixelFX overlay.
 * The selected effect has no mutable simulation step; update(frame/fps) only sets its clock.
 * The 16:9 pixel canvas keeps its native aspect ratio in both Shorts and landscape compositions.
 */
export const PixelFxOverlay: React.FC<Props> = ({ effectId, opacity = 0.48 }) => {
  const frameNumber = useCurrentFrame();
  const { fps } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context || effectId !== 'rain') return;

    const pixelFrame = createFrame(FRAME_WIDTH, FRAME_HEIGHT);
    const effect = createFx(rain, {
      x: FRAME_WIDTH / 2,
      y: FRAME_HEIGHT - 10,
      seed: 31,
      density: 0.72,
      palette: RAIN_PALETTE,
    });

    effect.update(Math.max(0, frameNumber / fps));
    effect.draw(pixelFrame);

    const rgba = new Uint8ClampedArray(FRAME_WIDTH * FRAME_HEIGHT * 4);
    composite(pixelFrame, rgba, null, 0.42);
    context.clearRect(0, 0, FRAME_WIDTH, FRAME_HEIGHT);
    context.putImageData(new ImageData(rgba, FRAME_WIDTH, FRAME_HEIGHT), 0, 0);
  }, [effectId, frameNumber, fps]);

  if (effectId !== 'rain') return null;

  return (
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        justifyContent: 'center',
        alignItems: 'center',
        opacity,
      }}
    >
      <div
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '16 / 9',
          maxHeight: '100%',
          overflow: 'hidden',
        }}
      >
        <canvas
          ref={canvasRef}
          width={FRAME_WIDTH}
          height={FRAME_HEIGHT}
          aria-hidden="true"
          style={{
            display: 'block',
            width: '100%',
            height: '100%',
            imageRendering: 'pixelated',
            mixBlendMode: 'screen',
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
