// Vetor Stickman Library — cena Remotion (1080x1920).
// A cena monta, por frame: ambiente (camadas 2D com parallax) + personagem 2D
// + câmera + legenda karaokê em pt-BR + CTA. O personagem NUNCA é 3D: a
// profundidade vem do cenário pintado, do parallax e da luz volumétrica.
//
// No Vetor, a composição fica assim:
//   const frame = useCurrentFrame();
//   return <StickmanScene frame={frame} />;
// O `frame` é a única entrada de tempo — nada aqui usa relógio ou sorteio.

import type { CSSProperties, ReactElement } from 'react';
import type { SceneId } from './types';
import { STICKMAN_CONFIG } from './timeline';
import { getBeatForFrame, getSceneForFrame } from './timeline';
import { getCameraTransform } from './camera';
import { CAPTION_STYLE, CTA_BUTTON_TEXT, getCaptionForFrame } from './captions';
import { applyEasing } from './easing';
import { StickmanCharacter } from './StickmanCharacter';

export interface StickmanSceneProps {
  frame: number;
  showCaption?: boolean;
}

const STARS: { x: number; y: number; r: number }[] = [
  { x: 120, y: 120, r: 3 },
  { x: 320, y: 70, r: 2 },
  { x: 520, y: 160, r: 3 },
  { x: 720, y: 90, r: 2 },
  { x: 900, y: 180, r: 3 },
  { x: 240, y: 240, r: 2 },
  { x: 640, y: 260, r: 2 },
  { x: 980, y: 90, r: 2 },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpColor(hexA: string, hexB: string, t: number): string {
  const parse = (hex: string): [number, number, number] => [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
  const [r1, g1, b1] = parse(hexA);
  const [r2, g2, b2] = parse(hexB);
  const r = Math.round(lerp(r1, r2, t));
  const g = Math.round(lerp(g1, g2, t));
  const b = Math.round(lerp(b1, b2, t));
  return `rgb(${r}, ${g}, ${b})`;
}

function ClockFace({
  x,
  y,
  r,
  minuteDeg,
  hourDeg,
  blurred,
}: {
  x: number;
  y: number;
  r: number;
  minuteDeg: number;
  hourDeg: number;
  blurred: boolean;
}): ReactElement {
  const ticks = Array.from({ length: 12 }, (_, i) => (i * 30 * Math.PI) / 180);
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="#FFFFFF" stroke="#6B7D84" strokeWidth={14} />
      {ticks.map((angle, i) => (
        <line
          key={i}
          x1={x + Math.sin(angle) * (r - 18)}
          y1={y - Math.cos(angle) * (r - 18)}
          x2={x + Math.sin(angle) * (r - 38)}
          y2={y - Math.cos(angle) * (r - 38)}
          stroke="#222222"
          strokeWidth={6}
          strokeLinecap="round"
        />
      ))}
      <line
        x1={x}
        y1={y}
        x2={x + Math.sin((hourDeg * Math.PI) / 180) * (r - 62)}
        y2={y - Math.cos((hourDeg * Math.PI) / 180) * (r - 62)}
        stroke="#222222"
        strokeWidth={12}
        strokeLinecap="round"
      />
      <line
        x1={x}
        y1={y}
        x2={x + Math.sin((minuteDeg * Math.PI) / 180) * (r - 34)}
        y2={y - Math.cos((minuteDeg * Math.PI) / 180) * (r - 34)}
        stroke="#222222"
        strokeWidth={9}
        strokeLinecap="round"
        opacity={blurred ? 0.55 : 1}
      />
      {blurred && (
        <line
          x1={x}
          y1={y}
          x2={x + Math.sin(((minuteDeg + 24) * Math.PI) / 180) * (r - 34)}
          y2={y - Math.cos(((minuteDeg + 24) * Math.PI) / 180) * (r - 34)}
          stroke="#5A6B70"
          strokeWidth={9}
          strokeLinecap="round"
          opacity={0.45}
        />
      )}
      <circle cx={x} cy={y} r={12} fill="#222222" />
    </g>
  );
}

function OfficeSet({ frame }: { frame: number }): ReactElement {
  const minuteDeg = frame * 9;
  const hourDeg = 180 + frame * 0.75;
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <rect width={1080} height={1920} fill="#D6E4E2" />
      <rect width={1080} height={90} fill="#C9DBD8" />
      <ClockFace x={300} y={330} r={150} minuteDeg={minuteDeg} hourDeg={hourDeg} blurred={frame > 45} />
      <g fill="#F4F6F2" stroke="#9AA5A0" strokeWidth={3}>
        <rect x={40} y={620} width={150} height={190} />
        <rect x={120} y={660} width={150} height={190} />
      </g>
      <rect x={880} y={380} width={200} height={1080} fill="#A08B6D" stroke="#8A7557" strokeWidth={6} />
      <circle cx={920} cy={960} r={18} fill="#C8CDD2" stroke="#8A7557" strokeWidth={4} />
      {/* Mesa */}
      <rect x={0} y={1180} width={560} height={60} fill="#A08055" />
      <rect x={0} y={1240} width={560} height={560} fill="#8A6F4D" />
      <rect x={330} y={1240} width={230} height={560} fill="#6E5739" opacity={0.5} />
      {/* Monitor com UI falsa */}
      <rect x={30} y={820} width={300} height={240} rx={10} fill="#2E3A3F" />
      <rect x={50} y={840} width={260} height={200} fill="#C7DDE8" />
      <rect x={70} y={860} width={120} height={70} fill="#8FB8C9" />
      <rect x={200} y={860} width={90} height={50} fill="#FFFFFF" />
      <rect x={150} y={1120} width={60} height={40} fill="#F5E98A" stroke="#9AA5A0" strokeWidth={2} />
      {/* Pilha de papéis + teclado */}
      <rect x={330} y={1080} width={200} height={90} fill="#F4F6F2" stroke="#9AA5A0" strokeWidth={3} />
      <rect x={180} y={1130} width={240} height={60} rx={8} fill="#2B2B2B" />
      {/* Cadeira */}
      <rect x={700} y={980} width={180} height={260} rx={40} fill="#5A6B70" />
      <rect x={690} y={1240} width={200} height={60} rx={30} fill="#46545A" />
      <rect x={770} y={1300} width={40} height={220} fill="#46545A" />
      <ellipse cx={790} cy={1560} rx={130} ry={26} fill="#000000" opacity={0.12} />
    </svg>
  );
}

function StreetSet({ frame }: { frame: number }): ReactElement {
  const progress = Math.min(1, Math.max(0, (frame - 195) / 105));
  const parallaxX = -progress * 260;
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <rect width={1080} height={1920} fill="#1B2A4A" />
      {STARS.map((star, i) => (
        <circle key={i} cx={star.x} cy={star.y} r={star.r} fill="#FFFFFF" opacity={0.9} />
      ))}
      <g transform={`translate(${parallaxX * 0.2} 0)`}>
        <rect x={-100} y={420} width={420} height={900} fill="#1E2530" />
        <rect x={760} y={380} width={420} height={940} fill="#1E2530" />
      </g>
      <g transform={`translate(${parallaxX * 0.45} 0)`}>
        <rect x={60} y={560} width={380} height={760} fill="#2A3242" />
        <rect x={620} y={520} width={400} height={800} fill="#2A3242" />
        <rect x={120} y={640} width={70} height={100} fill="#F5D76E" />
        <rect x={700} y={700} width={70} height={100} fill="#F5D76E" />
        <rect x={880} y={620} width={50} height={70} fill="#F5D76E" />
      </g>
      {/* Árvore */}
      <g transform={`translate(${parallaxX * 0.5} 0)`}>
        <rect x={90} y={700} width={36} height={620} fill="#16281E" />
        <circle cx={140} cy={560} r={190} fill="#1E3A2A" />
        <circle cx={260} cy={640} r={140} fill="#1E3A2A" />
      </g>
      {/* Poste + cone de luz volumétrico */}
      <g transform={`translate(${parallaxX * 0.6} 0)`}>
        <rect x={520} y={560} width={18} height={760} fill="#3A4450" />
        <path d="M 529 560 Q 620 580 660 640" fill="none" stroke="#3A4450" strokeWidth={16} />
        <ellipse cx={665} cy={650} rx={52} ry={16} fill="#F7E9A0" />
        <polygon points="620,660 710,660 900,1330 430,1330" fill="#EDE6A8" opacity={0.28} />
        <ellipse cx={665} cy={1330} rx={230} ry={42} fill="#F7E9A0" opacity={0.22} />
      </g>
      {/* Calçada em perspectiva + rua */}
      <polygon points="0,1330 1080,1330 1080,1920 0,1920" fill="#3A4450" />
      <polygon points="0,1330 1080,1330 1080,1560 0,1480" fill="#4A5566" opacity={0.5} />
      <line x1={0} y1={1620} x2={1080} y2={1560} stroke="#5A6B70" strokeWidth={5} />
      <line x1={0} y1={1820} x2={1080} y2={1740} stroke="#5A6B70" strokeWidth={5} />
    </svg>
  );
}

function BedroomSet({ frame }: { frame: number }): ReactElement {
  const isDawn = frame >= 390;
  const dawnProgress = isDawn
    ? Math.min(1, Math.max(0, (frame - 390) / 60))
    : 0;
  const sky = lerpColor('#1B2A4A', '#BFE8F2', dawnProgress);
  const sunY = 520 - dawnProgress * 200;
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <rect width={1080} height={1920} fill="#D6E4E2" />
      {isDawn && (
        <polygon points="620,300 1080,300 1080,1150 420,1150" fill="#FFF6C8" opacity={0.35 * dawnProgress} />
      )}
      <ClockFace
        x={540}
        y={330}
        r={130}
        minuteDeg={frame * 2}
        hourDeg={frame * 0.2}
        blurred={isDawn && dawnProgress < 1}
      />
      {/* Janela */}
      <rect x={220} y={520} width={640} height={560} fill="#8A6F4D" />
      <rect x={250} y={550} width={580} height={500} fill={sky} />
      {dawnProgress < 0.6 && (
        <g opacity={1 - dawnProgress}>
          <path d="M 420 640 A 70 70 0 1 0 420 780 A 55 55 0 1 1 420 640 Z" fill="#F5E9A0" />
          <circle cx={700} cy={620} r={4} fill="#FFFFFF" />
          <circle cx={480} cy={900} r={4} fill="#FFFFFF" />
        </g>
      )}
      {dawnProgress > 0.2 && (
        <g opacity={dawnProgress}>
          <circle cx={680} cy={sunY} r={95} fill="#F7E07A" />
          <circle cx={680} cy={sunY} r={70} fill="#FFF3A0" />
          <ellipse cx={360} cy={620} rx={80} ry={30} fill="#FFFFFF" />
          <ellipse cx={820} cy={660} rx={70} ry={26} fill="#FFFFFF" />
        </g>
      )}
      <rect x={520} y={550} width={24} height={500} fill="#8A6F4D" />
      <rect x={250} y={790} width={580} height={24} fill="#8A6F4D" />
      <circle cx={380} cy={990} r={90} fill="#7CB87A" opacity={0.4 + dawnProgress * 0.6} />
      <circle cx={760} cy={1000} r={100} fill="#7CB87A" opacity={0.4 + dawnProgress * 0.6} />
      {/* Cama */}
      <rect x={60} y={1180} width={960} height={70} fill="#8A6F4D" />
      <rect x={60} y={1250} width={960} height={330} rx={12} fill="#F2F6F5" />
      <rect x={60} y={1250} width={960} height={40} fill="#FFFFFF" />
      <ellipse cx={240} cy={1300} rx={150} ry={45} fill="#FFFFFF" stroke="#C9D4D1" strokeWidth={3} />
      {/* Criado-mudo + pasta no chão */}
      <rect x={0} y={1420} width={140} height={180} fill="#8A6F4D" />
      <g>
        <rect x={620} y={1660} width={220} height={150} rx={10} fill="#2B3138" stroke="#111111" strokeWidth={4} />
        <path d="M 620 1700 L 840 1700 L 840 1760 Q 730 1790 620 1760 Z" fill="#23282E" stroke="#111111" strokeWidth={4} />
        <rect x={716} y={1748} width={26} height={20} fill="#C8CDD2" stroke="#111111" strokeWidth={3} />
      </g>
    </svg>
  );
}

function SunburstSet(): ReactElement {
  const rays = Array.from({ length: 12 }, (_, i) => i * 30);
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <rect width={1080} height={1920} fill="#F7C948" />
      {rays.map((angle, i) => (
        <polygon
          key={i}
          points="540,960 380,960 700,960"
          fill={i % 2 === 0 ? '#FFD34D' : '#EFBF2E'}
          opacity={0.7}
          transform={`rotate(${angle} 540 960) scale(3.2)`}
        />
      ))}
      <circle cx={540} cy={960} r={420} fill="#FFE98A" opacity={0.25} />
    </svg>
  );
}

export function StickmanScene({ frame, showCaption = true }: StickmanSceneProps): ReactElement {
  const scene = getSceneForFrame(frame);
  const beat = getBeatForFrame(frame);
  const camera = getCameraTransform(frame);
  const caption = showCaption ? getCaptionForFrame(frame) : null;

  const isLying = beat.pose === 'lying' || beat.pose === 'lyingWaking';
  const isBare = scene.id === 'endCard';
  const withBriefcase =
    beat.pose === 'standingExit' ||
    beat.pose === 'walking' ||
    beat.pose === 'standingBedroom' ||
    beat.pose === 'sittingRelief';

  const characterStyle: CSSProperties = isLying
    ? { position: 'absolute', left: 60, top: 1060, width: 960, height: 480 }
    : scene.id === 'endCard'
      ? { position: 'absolute', left: 340, top: 380, width: 400, height: 800 }
      : scene.id === 'nightWalk'
        ? { position: 'absolute', left: 360, top: 620, width: 440, height: 880 }
        : { position: 'absolute', left: 430, top: 560, width: 440, height: 880 };

  // Pulo do end-card: parábola determinística (600–645), poeira nos pés.
  const jumpProgress =
    scene.id === 'endCard'
      ? Math.min(1, Math.max(0, (frame - 600) / 45))
      : 0;
  const jumpY = scene.id === 'endCard' ? -Math.sin(jumpProgress * Math.PI) * 170 : 0;
  const dustOpacity = scene.id === 'endCard' ? Math.max(0, 1 - jumpProgress * 1.4) : 0;
  const dustScale = 0.6 + applyEasing('pico', Math.min(1, (frame - 600) / 20)) * 0.7;

  // Pop do botão SUBSCRIBE com easing Pico (600–630).
  const buttonProgress =
    scene.id === 'endCard'
      ? applyEasing('pico', Math.min(1, Math.max(0, (frame - 600) / 30)))
      : 0;

  const renderEnvironment = (id: SceneId): ReactElement => {
    if (id === 'clock') {
      return (
        <svg width={1080} height={1920} viewBox="0 0 1080 1920">
          <rect width={1080} height={1920} fill="#D6E4E2" />
          <ClockFace x={540} y={960} r={420} minuteDeg={frame * 24} hourDeg={150 + frame * 2} blurred />
        </svg>
      );
    }
    if (id === 'nightWalk') return <StreetSet frame={frame} />;
    if (id === 'bedroom' || id === 'timeLapse' || id === 'wakeUp') {
      return <BedroomSet frame={frame} />;
    }
    if (id === 'endCard') return <SunburstSet />;
    return <OfficeSet frame={frame} />;
  };

  return (
    <div
      style={{
        width: STICKMAN_CONFIG.width,
        height: STICKMAN_CONFIG.height,
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: '#D6E4E2',
        fontFamily: CAPTION_STYLE.fontFamily,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `translate(${camera.translateX}px, ${camera.translateY}px) scale(${camera.scale})`,
          transformOrigin: '540px 960px',
        }}
      >
        {renderEnvironment(scene.id)}
        {scene.id !== 'clock' && (
          <div style={{ ...characterStyle, transform: `translateY(${jumpY}px)` }}>
            <StickmanCharacter
              frame={frame}
              expression={beat.expression}
              pose={beat.pose}
              costume={isBare ? 'bare' : 'office'}
              withBriefcase={withBriefcase}
            />
          </div>
        )}
        {scene.id === 'endCard' && (
          <svg
            width={1080}
            height={400}
            viewBox="0 0 1080 400"
            style={{ position: 'absolute', left: 0, top: 1380, opacity: dustOpacity }}
          >
            <g transform={`translate(540 200) scale(${dustScale})`}>
              <g fill="#FFFFFF" stroke="#E8E0C8" strokeWidth={4}>
                <circle cx={-260} cy={0} r={52} />
                <circle cx={-190} cy={-30} r={40} />
                <circle cx={260} cy={0} r={52} />
                <circle cx={190} cy={-30} r={40} />
              </g>
            </g>
            <ellipse cx={540} cy={220} rx={260} ry={30} fill="#C9A227" opacity={0.5} />
          </svg>
        )}
      </div>

      {scene.id === 'endCard' && (
        <div
          style={{
            position: 'absolute',
            left: 160,
            top: 1020,
            width: 760,
            height: 150,
            backgroundColor: '#E53935',
            borderRadius: 28,
            borderBottom: '10px solid #B71C1C',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 24,
            transform: `scale(${0.6 + buttonProgress * 0.4})`,
            opacity: buttonProgress,
          }}
        >
          <svg width={64} height={64} viewBox="0 0 24 24">
            <path
              d="M12 2a6 6 0 0 0-6 6v3l-2 3h16l-2-3V8a6 6 0 0 0-6-6z"
              fill="#FFFFFF"
            />
            <circle cx={12} cy={19} r={2.5} fill="#FFFFFF" />
          </svg>
          <span style={{ color: '#FFFFFF', fontSize: 72, fontWeight: 900, letterSpacing: 2 }}>
            {CTA_BUTTON_TEXT}
          </span>
        </div>
      )}

      {caption && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: CAPTION_STYLE.bottomPx,
            textAlign: 'center',
            lineHeight: CAPTION_STYLE.lineHeight,
            padding: '0 40px',
          }}
        >
          {caption.line.words.map((word, index) => (
            <span
              key={word.text}
              style={{
                color: index === caption.activeWordIndex ? CAPTION_STYLE.activeFill : CAPTION_STYLE.fill,
                fontSize:
                  caption.line.words.length > 3
                    ? CAPTION_STYLE.fontSizePx
                    : CAPTION_STYLE.fontSizeLastLinePx,
                fontWeight: CAPTION_STYLE.fontWeight,
                textTransform: CAPTION_STYLE.textTransform,
                WebkitTextStroke: `${CAPTION_STYLE.strokeWidthPx / 2}px ${CAPTION_STYLE.outline}`,
                paintOrder: 'stroke fill',
                marginRight: 18,
              }}
            >
              {word.text}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
