import React from 'react';
import { AbsoluteFill } from 'remotion';
import { loadFonts3D } from '../three/fonts';
import { INK, Vee2, Figure2D } from '../kit2d/rig';
import { Buildings, Cam, Car2D, GROUND2, Ground2, Layer, Sky, StreetProps, Svg } from '../kit2d/street';
import { Glow2, Pigeon, TrashCan2D } from '../kit2d/props';

/**
 * Ep 5 thumbnail, drawn in code with the 2D kit (no AI image tool). 1280x720 composition;
 * everything is laid out at 1920x1080 and scaled down.
 */

const BigText: React.FC<{ x: number; y: number; lines: [string, string][]; size?: number; rot?: number }> = ({ x, y, lines, size = 190, rot = -4 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    {lines.map(([t, c], i) => (
      <text
        key={i}
        x={0}
        y={i * size * 0.92}
        fontFamily="Montserrat, Arial Black, sans-serif"
        fontWeight={800}
        fontSize={size}
        letterSpacing={-4}
        fill={c}
        stroke={INK}
        strokeWidth={22}
        strokeLinejoin="round"
        paintOrder="stroke"
        style={{ filter: 'drop-shadow(0 10px 0 rgba(0,0,0,0.55))' }}
      >
        {t}
      </text>
    ))}
  </g>
);

/** Gauge badge drawn in svg (glowing). */
const Gauge: React.FC<{ x: number; y: number; text: string; c?: string }> = ({ x, y, text, c = '#FF4A5A' }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-170} y={-62} width={340} height={124} rx={26} fill="#120E1A" stroke={c} strokeWidth={8} style={{ filter: `drop-shadow(0 0 18px ${c}) drop-shadow(0 0 40px ${c})` }} />
    <text x={0} y={34} textAnchor="middle" fontFamily="Montserrat, Arial Black, sans-serif" fontWeight={800} fontSize={92} fill={c} style={{ filter: `drop-shadow(0 0 10px ${c})` }}>
      {text}
    </text>
  </g>
);

export const Ep05ThumbA: React.FC = () => {
  loadFonts3D();
  const f = 30;
  const cam: Cam = { x: 1500, y: 470, z: 0.95 };
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <AbsoluteFill style={{ width: 1920, height: 1080, transform: 'scale(0.6667)', transformOrigin: '0 0' }}>
        {/* dusk street, slightly out of focus and pushed to purple/blue so the subject pops */}
        <AbsoluteFill style={{ filter: 'blur(4px) saturate(1.5) brightness(0.62) hue-rotate(-25deg)' }}>
          <Svg>
            <Sky cam={cam} f={f} />
            <Layer cam={cam}>
              <Buildings f={f} />
              <Ground2 />
              <StreetProps f={f} />
            </Layer>
          </Svg>
        </AbsoluteFill>
        <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(60,20,120,0.55), rgba(20,10,60,0.15) 55%, rgba(255,120,60,0.25))', mixBlendMode: 'multiply' }} />
        <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 62% 45%, rgba(120,200,255,0.35), rgba(0,0,0,0) 55%)', mixBlendMode: 'screen' }} />
        {/* floating world: car, trash can, pigeons, a stunned passerby */}
        <Svg>
          <g transform="translate(1660 560) rotate(-14) scale(0.8)">
            <Car2D x={0} y={0} f={0} c="#E8403A" />
          </g>
          <g transform="translate(1050 260) rotate(28)">
            <TrashCan2D x={0} y={0} />
          </g>
          <Pigeon x={1240} y={170} f={12} fly={0} />
          <Pigeon x={1720} y={620} f={20} fly={0} dir={-1} />
          <g opacity={0.95}>
            <Figure2D x={1780} y={1000} s={0.9} f={f} face={-1} top="#3E8A7A" hair="cap" hairC="#E2A93A" expr="shocked" handsUp={0.9} seed={3} />
          </g>
          {/* upward lift lines */}
          {Array.from({ length: 16 }).map((_, i) => (
            <line key={i} x1={700 + i * 80} y1={1080} x2={700 + i * 80 + 10} y2={760 - (i % 4) * 90} stroke="#BFE6FF" strokeWidth={5} strokeLinecap="round" opacity={0.35} />
          ))}
        </Svg>
        {/* hero: Vee floating, tilted, feet off the ground; his coffee floats out of the cup in blobs */}
        <AbsoluteFill style={{ filter: 'drop-shadow(0 0 6px #7FD8FF) drop-shadow(0 0 26px #7FD8FFAA)' }}>
          <Svg>
            <ellipse cx={1150} cy={1030} rx={120} ry={18} fill="#000" opacity={0.35} />
            <g transform="translate(1080 900) rotate(-18)">
              <Vee2 x={0} y={0} s={2.05} f={f} face={0} expr="shocked" handsUp={0.85} look={[0.6, -0.6]} />
            </g>
            {/* the cup, tumbling, with coffee leaving it as floating spheres (liquid in zero g) */}
            <g transform="translate(1390 430) rotate(-35)">
              <path d="M-34 -70 L34 -70 L26 0 L-26 0 Z" fill="#F3E6CF" stroke={INK} strokeWidth={6} />
              <rect x={-38} y={-84} width={76} height={18} rx={5} fill="#6A4A3A" stroke={INK} strokeWidth={6} />
              <rect x={-30} y={-44} width={60} height={20} fill="#C8643C" />
            </g>
            {[
              [1460, 330, 34],
              [1520, 250, 24],
              [1430, 230, 18],
              [1580, 190, 14],
              [1500, 140, 11],
              [1610, 300, 10],
            ].map(([x, y, r], i) => (
              <g key={i}>
                <circle cx={x} cy={y} r={r} fill="#7A4A2E" stroke={INK} strokeWidth={5} />
                <circle cx={x - r * 0.35} cy={y - r * 0.35} r={r * 0.28} fill="#FFFFFF" opacity={0.5} />
              </g>
            ))}
          </Svg>
        </AbsoluteFill>
        <Svg>
          <Glow2 x={1020} y={560} r={340} c="blue" o={0.45} />
          <Gauge x={430} y={880} text="0.00 g" />
          <BigText x={70} y={250} lines={[['GRAVITY', '#FFFFFF'], ['OFF.', '#F2C23A']]} size={200} />
        </Svg>
        <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 55% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%)' }} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
