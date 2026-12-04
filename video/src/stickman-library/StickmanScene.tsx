// Vetor Stickman Library — cena Remotion (1080x1920). v2.
// A cena monta, por frame: ambiente (camadas 2D com parallax) + personagem 2D
// + câmera + legenda karaokê em pt-BR + CTA. O personagem NUNCA é 3D: a
// profundidade vem do cenário pintado, do parallax e da luz volumétrica.
//
// v2 — correções de fidelidade contra a referência (frames 1 fps):
// - Escritório redesenhado como a referência: mesa à esquerda com monitor,
//   teclado com teclas, mouse, pilha de papéis e post-it; relógio marcando
//   ~17h; porta fina na borda direita (a v1 tinha um bloco marrom gigante);
//   cadeira desenhada no cenário para não sumir quando ele levanta.
// - Rua alargada para 1440 px: a câmera de tracking desloca -260 px e a v1
//   tinha só 1080 px de cenário, expondo a parede menta à direita. O poste
//   saiu de trás da cabeça (agora à esquerda, cone largo) e nenhuma janela
//   amarela fica atrás da cabeça.
// - Quarto como a referência: janela central com sol DENTRO dela (a v1
//   desenhava o sol por cima do relógio), árvores em copa recortada e nuvens
//   em puff, cama em largura total com cabeceira e travesseiro, pasta no chão.
// - End-card: sunburst de 24 raios estreitos + brilhos, personagem maior
//   (como na referência, cabeça ~430 px), botão INSCREVA-SE.
// - Legendas menores (72/88 px) para caberem em 1080 px com margem.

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
  { x: 1120, y: 140, r: 3 },
  { x: 1300, y: 220, r: 2 },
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

export function ClockFace({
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

/** Teclado com teclas — a v1 era uma barra preta. */
function Keyboard({ x, y, w, h }: { x: number; y: number; w: number; h: number }): ReactElement {
  const rows = 4;
  const cols = 12;
  const keys: ReactElement[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      keys.push(
        <rect
          key={`${r}-${c}`}
          x={x + 10 + c * ((w - 20) / cols)}
          y={y + 8 + r * ((h - 16) / rows)}
          width={(w - 20) / cols - 5}
          height={(h - 16) / rows - 5}
          rx={3}
          fill="#3A3F44"
          stroke="#22262A"
          strokeWidth={1.5}
        />,
      );
    }
  }
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={10} fill="#2B2B2B" stroke="#1A1A1A" strokeWidth={3} />
      {keys}
    </g>
  );
}

/** Folha de papel com linhas de texto, como as da parede da referência. */
function PaperSheet({ x, y, w, h }: { x: number; y: number; w: number; h: number }): ReactElement {
  const lines = Array.from({ length: 6 }, (_, i) => y + 34 + i * 22);
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill="#F4F6F2" stroke="#9AA5A0" strokeWidth={3} />
      <circle cx={x + w / 2} cy={y + 12} r={5} fill="none" stroke="#9AA5A0" strokeWidth={2} />
      {lines.map((ly, i) => (
        <line key={i} x1={x + 16} x2={x + w - 16} y1={ly} y2={ly} stroke="#8A9A94" strokeWidth={3} />
      ))}
    </g>
  );
}

export function OfficeSet({ frame }: { frame: number }): ReactElement {
  // Relógio ~17h durante o escritório (referência: ponteiro dos minutos
  // no 12, horas no 5). Avança devagar; o giro rápido fica só no insert.
  const minuteDeg = 330 + frame * 0.4;
  const hourDeg = 147 + frame * 0.03;
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <rect width={1080} height={1920} fill="#D6E4E2" />
      {/* Teto + sombra suave no canto superior esquerdo. */}
      <rect width={1080} height={90} fill="#C9DBD8" />
      <line x1={0} y1={90} x2={1080} y2={90} stroke="#B7CBC7" strokeWidth={4} />
      <path d="M 0 90 L 0 420 Q 120 300 220 90 Z" fill="#C9DBD8" opacity={0.5} />
      <ClockFace x={300} y={330} r={150} minuteDeg={minuteDeg} hourDeg={hourDeg} blurred={frame > 60} />
      {/* Folhas presas na parede, à esquerda. */}
      <PaperSheet x={36} y={600} w={150} h={200} />
      <PaperSheet x={120} y={640} w={150} h={200} />
      {/* Porta fina na borda direita — na referência ela é só uma fresta
          cinza-azulada; a v1 desenhava um bloco marrom de 200 px. */}
      <rect x={960} y={380} width={120} height={1180} fill="#C2D2CE" stroke="#9AA5A0" strokeWidth={5} />
      <rect x={982} y={410} width={76} height={1120} fill="#B7CBC7" stroke="#9AA5A0" strokeWidth={3} />
      <circle cx={1000} cy={960} r={16} fill="#E8ECEA" stroke="#8A7557" strokeWidth={4} />
      {/* Mesa: tampo à esquerda, frente com gavetas. */}
      <rect x={0} y={1180} width={560} height={60} fill="#A08055" />
      <rect x={0} y={1240} width={560} height={680} fill="#8A6F4D" />
      <line x1={0} y1={1450} x2={560} y2={1450} stroke="#6E5739" strokeWidth={4} />
      <line x1={0} y1={1680} x2={560} y2={1680} stroke="#6E5739" strokeWidth={4} />
      <rect x={330} y={1240} width={230} height={680} fill="#6E5739" opacity={0.45} />
      {/* Monitor com UI falsa + base. */}
      <rect x={150} y={1070} width={60} height={110} fill="#2E3A3F" />
      <rect x={110} y={1160} width={140} height={20} rx={6} fill="#2E3A3F" />
      <rect x={30} y={830} width={300} height={240} rx={10} fill="#2E3A3F" />
      <rect x={50} y={850} width={260} height={200} fill="#C7DDE8" />
      <rect x={50} y={850} width={260} height={28} fill="#8FB8C9" />
      <rect x={70} y={896} width={120} height={70} fill="#8FB8C9" />
      <rect x={200} y={896} width={90} height={50} fill="#FFFFFF" />
      <line x1={70} y1={990} x2={290} y2={990} stroke="#7A9AA8" strokeWidth={4} />
      <line x1={70} y1={1010} x2={250} y2={1010} stroke="#7A9AA8" strokeWidth={4} />
      {/* Pilha de papéis + post-it amarelo + papéis soltos no tampo. */}
      <rect x={360} y={1050} width={190} height={26} fill="#F4F6F2" stroke="#9AA5A0" strokeWidth={2} />
      <rect x={366} y={1024} width={180} height={26} fill="#E8ECEA" stroke="#9AA5A0" strokeWidth={2} />
      <rect x={372} y={998} width={170} height={26} fill="#F4F6F2" stroke="#9AA5A0" strokeWidth={2} />
      <rect x={150} y={1120} width={60} height={40} fill="#F5E98A" stroke="#C9B458" strokeWidth={2} transform="rotate(-4 180 1140)" />
      <g fill="#F4F6F2" stroke="#9AA5A0" strokeWidth={2}>
        <rect x={40} y={1150} width={200} height={30} transform="rotate(-2 140 1165)" />
        <rect x={60} y={1168} width={180} height={30} transform="rotate(3 150 1183)" />
      </g>
      {/* Teclado com teclas + mouse. */}
      <Keyboard x={320} y={1100} w={280} h={80} />
      <ellipse cx={640} cy={1145} rx={34} ry={24} fill="#3A3F44" stroke="#22262A" strokeWidth={3} />
      {/* Cadeira (idêntica à da variante sentada do personagem, nas mesmas
          coordenadas de cena: container left 300 / top 580 / 560x1120, ou
          seja, escala 1,4 sobre o viewBox 400x800): fica no cenário para
          não sumir quando ele levanta para sair. */}
      <g>
        <rect x={742} y={1000} width={120} height={266} rx={48} fill="#5A6B70" stroke="#3E4A4F" strokeWidth={5} />
        <rect x={602} y={1227} width={266} height={64} rx={30} fill="#5A6B70" stroke="#3E4A4F" strokeWidth={5} />
        <rect x={714} y={1291} width={36} height={210} fill="#46545A" />
        <g stroke="#46545A" strokeWidth={20} strokeLinecap="round">
          <line x1={732} y1={1501} x2={616} y2={1582} />
          <line x1={732} y1={1501} x2={849} y2={1582} />
          <line x1={732} y1={1501} x2={732} y2={1602} />
        </g>
        <g fill="#2E3A3F">
          <circle cx={614} cy={1591} r={22} />
          <circle cx={852} cy={1591} r={22} />
          <circle cx={732} cy={1610} r={22} />
        </g>
      </g>
      <ellipse cx={622} cy={1619} rx={210} ry={25} fill="#000000" opacity={0.1} />
    </svg>
  );
}

export function StreetSet({ frame }: { frame: number }): ReactElement {
  const progress = Math.min(1, Math.max(0, (frame - 195) / 105));
  const parallaxX = -progress * 260;
  // v2: SVG de 1440 px de largura — a câmera de tracking desloca -260 px,
  // então um cenário de 1080 px expunha a parede menta à direita (bug v1).
  return (
    <svg width={1440} height={1920} viewBox="0 0 1440 1920">
      <rect width={1440} height={1920} fill="#1B2A4A" />
      {STARS.map((star, i) => (
        <circle key={i} cx={star.x} cy={star.y} r={star.r} fill="#FFFFFF" opacity={0.9} />
      ))}
      <ellipse cx={1180} cy={180} rx={180} ry={36} fill="#232F45" opacity={0.8} />
      <ellipse cx={1330} cy={230} rx={140} ry={28} fill="#232F45" opacity={0.6} />
      {/* Prédios ao fundo (silhueta). v2: removido o prédio central (x 480–860),
          que ficava atrás da pasta e a "cortava" visualmente por falta de
          contraste — os prédios laterais bastam. */}
      <g transform={`translate(${parallaxX * 0.2} 0)`}>
        <rect x={-100} y={420} width={520} height={900} fill="#1E2530" />
        <rect x={1020} y={380} width={520} height={940} fill="#1E2530" />
      </g>
      {/* Prédios próximos. Janelas amarelas só nas laterais: nenhuma atrás
          da cabeça do personagem (zona x 480–900, y 650–1000). */}
      <g transform={`translate(${parallaxX * 0.45} 0)`}>
        <rect x={60} y={560} width={380} height={760} fill="#2A3242" />
        <rect x={980} y={520} width={420} height={800} fill="#2A3242" />
        <g fill="#F5D76E">
          <rect x={120} y={640} width={70} height={100} />
          <rect x={280} y={640} width={70} height={100} />
          <rect x={120} y={820} width={70} height={100} />
          <rect x={1060} y={620} width={70} height={100} />
          <rect x={1240} y={700} width={70} height={100} />
          <rect x={1060} y={820} width={70} height={100} />
        </g>
        <g fill="#3A4450">
          <rect x={200} y={820} width={70} height={100} />
          <rect x={1150} y={820} width={70} height={100} />
        </g>
        {/* Vitrines do térreo, à esquerda. */}
        <rect x={80} y={1020} width={160} height={220} fill="#232B36" stroke="#3A4450" strokeWidth={6} />
        <rect x={260} y={1020} width={160} height={220} fill="#232B36" stroke="#3A4450" strokeWidth={6} />
        <rect x={60} y={980} width={380} height={40} fill="#4A3428" />
      </g>
      {/* Árvore no canto superior esquerdo: copa recortada, como a referência. */}
      <g transform={`translate(${parallaxX * 0.5} 0)`}>
        <rect x={90} y={700} width={36} height={620} fill="#16281E" />
        <g fill="#1E3A2A">
          <circle cx={180} cy={420} r={220} />
          <circle cx={330} cy={520} r={160} />
          <circle cx={60} cy={540} r={140} />
          <circle cx={240} cy={300} r={150} />
        </g>
        <g fill="none" stroke="#2A4A35" strokeWidth={5} opacity={0.8}>
          <path d="M 40 420 Q 180 330 320 420" />
          <path d="M 120 300 Q 240 240 340 330" />
        </g>
      </g>
      {/* Poste + cone de luz volumétrico. v2: poste à ESQUERDA da cabeça
          (x 400–470), cone largo; na v1 a luminária ficava colada atrás da
          cabeça como um retângulo amarelo. */}
      <g transform={`translate(${parallaxX * 0.6} 0)`}>
        <rect x={400} y={380} width={18} height={950} fill="#3A4450" />
        <path d="M 409 380 Q 460 380 478 400" fill="none" stroke="#3A4450" strokeWidth={16} strokeLinecap="round" />
        <ellipse cx={478} cy={404} rx={56} ry={16} fill="#F7E9A0" />
        {/* v2: cone mais estreito e em duas camadas (núcleo mais claro) — na
            v1 o cone largo virava um bloco cinza-esverdeado sobre os prédios. */}
        <polygon points="424,412 532,412 720,1330 230,1330" fill="#EDE6A8" opacity={0.24} />
        <polygon points="452,412 504,412 640,1330 320,1330" fill="#F7E9A0" opacity={0.16} />
        <ellipse cx={475} cy={1330} rx={280} ry={42} fill="#F7E9A0" opacity={0.22} />
      </g>
      {/* Segundo poste ao fundo, à direita, para dar profundidade. */}
      <g transform={`translate(${parallaxX * 0.55} 0)`} opacity={0.7}>
        <rect x={1240} y={560} width={12} height={770} fill="#3A4450" />
        <ellipse cx={1252} cy={566} rx={36} ry={10} fill="#F7E9A0" />
        <polygon points="1220,574 1284,574 1420,1330 1100,1330" fill="#EDE6A8" opacity={0.16} />
      </g>
      {/* Calçada em largura total + meio-fio + juntas em perspectiva. */}
      <polygon points="0,1330 1440,1330 1440,1920 0,1920" fill="#3A4450" />
      <polygon points="0,1330 1440,1330 1440,1560 0,1480" fill="#4A5566" opacity={0.5} />
      <line x1={0} y1={1620} x2={1440} y2={1560} stroke="#5A6B70" strokeWidth={5} />
      <line x1={0} y1={1820} x2={1440} y2={1740} stroke="#5A6B70" strokeWidth={5} />
      <line x1={240} y1={1330} x2={180} y2={1920} stroke="#5A6B70" strokeWidth={4} opacity={0.7} />
      <line x1={900} y1={1330} x2={980} y2={1920} stroke="#5A6B70" strokeWidth={4} opacity={0.7} />
    </svg>
  );
}

/** Copa de árvore recortada (vários círculos sobrepostos), dentro da janela. */
function TreeCanopy({ x, y, color, scale }: { x: number; y: number; color: string; scale: number }): ReactElement {
  return (
    <g fill={color}>
      <circle cx={x} cy={y} r={70 * scale} />
      <circle cx={x + 70 * scale} cy={y + 18 * scale} r={58 * scale} />
      <circle cx={x - 70 * scale} cy={y + 18 * scale} r={58 * scale} />
      <circle cx={x + 30 * scale} cy={y - 42 * scale} r={52 * scale} />
      <circle cx={x - 30 * scale} cy={y - 42 * scale} r={52 * scale} />
    </g>
  );
}

/** Nuvem em puff (círculos sobrepostos), não elipse chapada. */
function CloudPuff({ x, y, scale, opacity }: { x: number; y: number; scale: number; opacity: number }): ReactElement {
  return (
    <g fill="#FFFFFF" opacity={opacity}>
      <circle cx={x} cy={y} r={30 * scale} />
      <circle cx={x + 34 * scale} cy={y - 12 * scale} r={38 * scale} />
      <circle cx={x + 74 * scale} cy={y} r={30 * scale} />
      <circle cx={x + 38 * scale} cy={y + 10 * scale} r={32 * scale} />
    </g>
  );
}

export function BedroomSet({ frame }: { frame: number }): ReactElement {
  const isDawn = frame >= 390;
  const dawnProgress = isDawn
    ? Math.min(1, Math.max(0, (frame - 390) / 60))
    : 0;
  const sky = lerpColor('#1B2A4A', '#9FD3E8', dawnProgress);
  const hourDeg = frame < 390 ? 350 + frame * 0.02 : 180 + (frame - 390) * 0.25;
  const minuteDeg = (frame * 1.5) % 360;
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <defs>
        <clipPath id="janela-clip">
          <rect x={280} y={510} width={520} height={460} />
        </clipPath>
        <linearGradient id="ceu-amanhecer" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#BFE8F2" />
          <stop offset="100%" stopColor="#FFF6C8" />
        </linearGradient>
      </defs>
      <rect width={1080} height={1920} fill="#D6E4E2" />
      <rect width={1080} height={90} fill="#C9DBD8" />
      <line x1={0} y1={90} x2={1080} y2={90} stroke="#B7CBC7" strokeWidth={4} />
      {/* Canto da parede, à esquerda, como na referência. */}
      <line x1={90} y1={90} x2={90} y2={1080} stroke="#B7CBC7" strokeWidth={4} />
      <ClockFace
        x={540}
        y={330}
        r={130}
        minuteDeg={minuteDeg}
        hourDeg={hourDeg}
        blurred={isDawn && dawnProgress < 1}
      />
      {/* Feixe de luz do amanhecer, da janela para o chão. */}
      {isDawn && (
        <polygon points="280,510 820,510 1080,1420 620,1420" fill="#FFF6C8" opacity={0.3 * dawnProgress} />
      )}
      {/* Janela central: moldura, 4 vidros, peitoril. */}
      <rect x={250} y={480} width={580} height={520} fill="#8A6F4D" />
      <g clipPath="url(#janela-clip)">
        <rect x={280} y={510} width={520} height={460} fill={sky} />
        {dawnProgress > 0.05 && (
          <rect x={280} y={510} width={520} height={460} fill="url(#ceu-amanhecer)" opacity={dawnProgress} />
        )}
        {/* Noite: lua crescente + estrelas + árvores escuras. v2: lua feita
            com dois círculos (cheia + recorte da cor do céu) — o path de
            crescente da v1 não aparecia. */}
        {dawnProgress < 0.7 && (
          <g opacity={1 - dawnProgress}>
            <circle cx={400} cy={670} r={52} fill="#F5E9A0" />
            <circle cx={426} cy={652} r={46} fill={sky} />
            <circle cx={680} cy={580} r={4} fill="#FFFFFF" />
            <circle cx={480} cy={860} r={4} fill="#FFFFFF" />
            <circle cx={740} cy={660} r={3} fill="#FFFFFF" />
            <TreeCanopy x={360} y={950} color="#1E3A2A" scale={1} />
            <TreeCanopy x={680} y={960} color="#1E3A2A" scale={1.1} />
          </g>
        )}
        {/* Dia: sol DENTRO da janela (v2) — na v1 ele ficava por cima do
            relógio — com raios, nuvens em puff e árvores verdes. */}
        {dawnProgress > 0.15 && (
          <g opacity={dawnProgress}>
            {Array.from({ length: 12 }, (_, i) => {
              const a = (i * 30 * Math.PI) / 180;
              return (
                <line
                  key={i}
                  x1={470 + Math.sin(a) * 96}
                  y1={720 - Math.cos(a) * 96}
                  x2={470 + Math.sin(a) * 150}
                  y2={720 - Math.cos(a) * 150}
                  stroke="#F7E07A"
                  strokeWidth={9}
                  strokeLinecap="round"
                />
              );
            })}
            <circle cx={470} cy={720} r={78} fill="#F7E07A" />
            <circle cx={470} cy={720} r={56} fill="#FFF3A0" />
            <CloudPuff x={620} y={590} scale={0.9} opacity={0.95} />
            <CloudPuff x={320} y={640} scale={0.7} opacity={0.9} />
            <TreeCanopy x={360} y={960} color="#7CB87A" scale={1} />
            <TreeCanopy x={680} y={970} color="#7CB87A" scale={1.1} />
          </g>
        )}
      </g>
      <rect x={520} y={510} width={24} height={460} fill="#8A6F4D" />
      <rect x={280} y={728} width={520} height={24} fill="#8A6F4D" />
      <rect x={230} y={1000} width={620} height={34} rx={6} fill="#8A6F4D" />
      {/* Cama em largura total: cabeceira, colchão, travesseiro, base. */}
      <rect x={40} y={1080} width={1000} height={170} fill="#8A6F4D" />
      <rect x={40} y={1080} width={1000} height={26} fill="#A08055" />
      <rect x={40} y={1250} width={1000} height={320} rx={12} fill="#F2F6F5" />
      <rect x={40} y={1250} width={1000} height={40} fill="#FFFFFF" />
      <path d="M 60 1420 Q 540 1400 1020 1420" fill="none" stroke="#D5DEDB" strokeWidth={4} />
      <path d="M 60 1500 Q 540 1480 1020 1500" fill="none" stroke="#D5DEDB" strokeWidth={4} />
      <ellipse cx={215} cy={1260} rx={150} ry={48} fill="#FFFFFF" stroke="#C9D4D1" strokeWidth={3} />
      <path d="M 90 1260 Q 215 1230 340 1260" fill="none" stroke="#C9D4D1" strokeWidth={3} />
      <rect x={40} y={1570} width={1000} height={50} fill="#8A6F4D" />
      <rect x={80} y={1620} width={36} height={60} fill="#6E5739" />
      <rect x={964} y={1620} width={36} height={60} fill="#6E5739" />
      {/* Criado-mudo à esquerda + pasta no chão, à direita da cama. */}
      <rect x={0} y={1420} width={150} height={200} fill="#8A6F4D" />
      <line x1={0} y1={1500} x2={150} y2={1500} stroke="#6E5739" strokeWidth={4} />
      <rect x={56} y={1460} width={38} height={10} rx={5} fill="#C8CDD2" stroke="#6E5739" strokeWidth={2} />
      <g>
        <path d="M 688 1640 Q 730 1612 772 1640" fill="none" stroke="#111111" strokeWidth={8} strokeLinecap="round" />
        <rect x={620} y={1640} width={220} height={150} rx={10} fill="#2B3138" stroke="#111111" strokeWidth={4} />
        <path d="M 620 1680 L 840 1680 L 840 1740 Q 730 1770 620 1740 Z" fill="#23282E" stroke="#111111" strokeWidth={4} />
        <rect x={716} y={1728} width={26} height={20} fill="#C8CDD2" stroke="#111111" strokeWidth={3} />
        <path d="M 620 1700 Q 640 1760 660 1790" fill="none" stroke="#1E2226" strokeWidth={10} strokeLinecap="round" />
      </g>
    </svg>
  );
}

const SPARKLES: { x: number; y: number; r: number; o: number }[] = [
  { x: 180, y: 300, r: 12, o: 0.7 },
  { x: 880, y: 240, r: 14, o: 0.8 },
  { x: 960, y: 620, r: 10, o: 0.6 },
  { x: 120, y: 900, r: 12, o: 0.7 },
  { x: 940, y: 1150, r: 14, o: 0.8 },
  { x: 160, y: 1400, r: 10, o: 0.6 },
  { x: 900, y: 1620, r: 12, o: 0.7 },
  { x: 480, y: 180, r: 10, o: 0.5 },
  { x: 700, y: 1500, r: 12, o: 0.6 },
  { x: 300, y: 1700, r: 10, o: 0.5 },
  { x: 820, y: 1800, r: 12, o: 0.6 },
  { x: 140, y: 600, r: 9, o: 0.5 },
];

export function SunburstSet(): ReactElement {
  // v2: 24 raios estreitos (15° cada) irradiando do centro atrás da cabeça,
  // como na referência — a v1 tinha 12 triângulos largos e um círculo chapado.
  const rays = Array.from({ length: 24 }, (_, i) => i * 15);
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <rect width={1080} height={1920} fill="#F7C948" />
      {rays.map((angle, i) => (
        <polygon
          key={i}
          points="540,760 470,0 610,0"
          fill={i % 2 === 0 ? '#FFD34D' : '#F2C230'}
          opacity={0.85}
          transform={`rotate(${angle} 540 760)`}
        />
      ))}
      <circle cx={540} cy={760} r={420} fill="#FFE98A" opacity={0.3} />
      {SPARKLES.map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#FFFFFF" opacity={s.o} />
      ))}
    </svg>
  );
}

export function StickmanScene({ frame, showCaption = true }: StickmanSceneProps): ReactElement {
  const scene = getSceneForFrame(frame);
  const beat = getBeatForFrame(frame);
  const camera = getCameraTransform(frame);
  const caption = showCaption ? getCaptionForFrame(frame) : null;

  const isLying = beat.pose === 'lying' || beat.pose === 'lyingWaking';
  const isSeated = beat.pose === 'typing' || beat.pose === 'leanBackYawn' || beat.pose === 'sittingRelief';
  const isBare = scene.id === 'endCard';
  const withBriefcase =
    beat.pose === 'standingExit' ||
    beat.pose === 'walking' ||
    beat.pose === 'standingBedroom' ||
    beat.pose === 'sittingRelief';

  // v2: cada pose tem seu enquadramento, medido contra a referência.
  // Sentado: cabeça em (580, 790), mãos no teclado, pés no chão.
  // Deitado: deslocado para a direita (left 180) — na v1 (left 60) a cabeça
  //   saía pela borda esquerda com o push-in do acordar.
  // End-card: personagem grande (780x1560), cabeça ~430 px como na referência.
  const characterStyle: CSSProperties = isLying
    ? { position: 'absolute', left: 180, top: 1100, width: 860, height: 430 }
    : scene.id === 'endCard'
      ? { position: 'absolute', left: 150, top: 328, width: 780, height: 1560 }
      : scene.id === 'nightWalk'
        ? { position: 'absolute', left: 360, top: 620, width: 440, height: 880 }
        : isSeated
          ? { position: 'absolute', left: 300, top: 580, width: 560, height: 1120 }
          : { position: 'absolute', left: 430, top: 560, width: 440, height: 880 };

  // Pulo do end-card: parábola determinística (600–645), poeira nos pés.
  const jumpProgress =
    scene.id === 'endCard'
      ? Math.min(1, Math.max(0, (frame - 600) / 45))
      : 0;
  const jumpY = scene.id === 'endCard' ? -Math.sin(jumpProgress * Math.PI) * 170 : 0;
  const dustOpacity = scene.id === 'endCard' ? Math.max(0, 1 - jumpProgress * 1.4) : 0;
  const dustScale = 0.6 + applyEasing('pico', Math.min(1, (frame - 600) / 20)) * 0.7;

  // Pop do botão INSCREVA-SE com easing Pico (600–630).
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
            height={260}
            viewBox="0 0 1080 260"
            style={{ position: 'absolute', left: 0, top: 1500, opacity: dustOpacity }}
          >
            <g transform={`translate(540 130) scale(${dustScale})`}>
              <g fill="#FFFFFF" stroke="#E8E0C8" strokeWidth={4}>
                <circle cx={-260} cy={0} r={52} />
                <circle cx={-190} cy={-30} r={40} />
                <circle cx={260} cy={0} r={52} />
                <circle cx={190} cy={-30} r={40} />
              </g>
            </g>
            <ellipse cx={540} cy={130} rx={260} ry={30} fill="#C9A227" opacity={0.5} />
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
          <span style={{ color: '#FFFFFF', fontSize: 64, fontWeight: 900, letterSpacing: 2 }}>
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
            padding: '0 60px',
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
