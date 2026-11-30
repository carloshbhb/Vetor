import React, { useLayoutEffect, useRef } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import * as brush from 'p5.brush/standalone';

const WIDTH = 480;
const HEIGHT = 270;

function drawLine(points: Array<[number, number]>) {
  for (let index = 1; index < points.length; index += 1) {
    brush.line(points[index - 1][0], points[index - 1][1], points[index][0], points[index][1]);
  }
}

function drawTimeline(seed: number, accent: string) {
  brush.seed(seed);
  brush.noiseSeed(seed);
  brush.set('HB', accent, 2.2);
  brush.noFill();
  drawLine([[58, 140], [104, 137], [160, 143], [222, 138], [284, 142], [350, 136], [414, 140]]);
  const nodes = [[76, 139], [178, 141], [294, 140], [404, 138]];
  nodes.forEach(([x, y], index) => {
    brush.circle(x, y + Math.sin(seed * 0.05 + index) * 2, 17 + (index % 2) * 3);
    brush.line(x, y - 10, x + (index % 2 ? 5 : -4), y - 48 - (index % 2) * 5);
    brush.circle(x + (index % 2 ? 5 : -4), y - 55 - (index % 2) * 5, 6);
  });
  brush.set('HB', '#FFFFFF', 1.3);
  drawLine([[90, 92], [118, 72], [146, 88]]);
  drawLine([[265, 80], [286, 64], [310, 83]]);
}

function drawDiagram(seed: number, accent: string) {
  brush.seed(seed);
  brush.noiseSeed(seed);
  brush.noFill();
  brush.set('HB', accent, 2.1);
  const boxes = [
    { x: 55, y: 106, w: 86, h: 58 },
    { x: 197, y: 65, w: 86, h: 58 },
    { x: 339, y: 106, w: 86, h: 58 },
  ];
  boxes.forEach(({ x, y, w, h }) => {
    brush.rect(x, y, w, h, 'center');
    brush.line(x + 12, y + 12, x + w - 12, y + 12);
    brush.line(x + 15, y + h - 12, x + w - 15, y + h - 12);
  });
  drawLine([[142, 106], [164, 93], [184, 91], [196, 91]]);
  drawLine([[283, 91], [306, 92], [326, 105], [339, 106]]);
  brush.set('HB', '#FFFFFF', 1.5);
  brush.circle(240, 183, 36);
  drawLine([[222, 183], [237, 196], [260, 168]]);
}

function drawStory(seed: number, accent: string) {
  brush.seed(seed);
  brush.noiseSeed(seed);
  brush.noFill();
  brush.set('HB', accent, 2.0);
  // Original Vetor illustration: setting, event, consequence.
  brush.circle(115, 130, 76);
  brush.circle(240, 130, 76);
  brush.circle(365, 130, 76);
  drawLine([[154, 130], [190, 130]]);
  drawLine([[276, 130], [320, 130]]);
  brush.set('HB', '#FFFFFF', 2.0);
  drawLine([[92, 137], [113, 108], [136, 138], [114, 151], [92, 137]]);
  drawLine([[214, 153], [239, 101], [264, 153]]);
  drawLine([[339, 145], [358, 119], [381, 145]]);
  brush.circle(115, 130, 8);
  brush.circle(240, 130, 8);
  brush.circle(365, 130, 8);
}

/**
 * Vetor-owned hand-drawn animation layer. p5.brush is used through its standalone
 * WebGL2 canvas API; no ClaudeAnimationBase character, sample artwork or prompt text
 * is bundled. The ink re-boils at 12fps while Remotion renders deterministic frames.
 */
export const HandDrawnScene: React.FC<{
  styleId?: string;
  accentColor?: string;
  opacity?: number;
}> = ({ styleId = 'story', accentColor = '#4285F4', opacity = 0.82 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loadedRef = useRef<HTMLCanvasElement | null>(null);
  const boilFrame = Math.floor(frame / Math.max(1, Math.round(fps / 12)));

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      if (loadedRef.current !== canvas) {
        if (!canvas.getContext('webgl2', { alpha: true, antialias: true })) return;
        brush.load(canvas);
        loadedRef.current = canvas;
      }
      brush.clear();
      brush.push();
      brush.translate(-WIDTH / 2, -HEIGHT / 2);
      brush.scaleBrushes(1.1);
      const seed = 317 + boilFrame * 13;
      if (styleId === 'timeline') drawTimeline(seed, accentColor);
      else if (styleId === 'diagram') drawDiagram(seed, accentColor);
      else drawStory(seed, accentColor);
      brush.pop();
      brush.render();
    } catch (error) {
      // WebGL2/p5.brush is optional; the rest of the Remotion scene stays intact.
      console.warn('[HAND_DRAWN] Optional brush layer unavailable:', error instanceof Error ? error.message : String(error));
    }
  }, [boilFrame, styleId, accentColor]);

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', justifyContent: 'center', alignItems: 'center', opacity }}>
      <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9', maxHeight: '100%', overflow: 'hidden' }}>
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          aria-hidden="true"
          style={{
            display: 'block',
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            mixBlendMode: 'screen',
          }}
        />
      </div>
    </AbsoluteFill>
  );
};
