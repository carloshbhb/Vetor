// Vetor Stickman Library — cena do Short 1 v2: Note 7 (60 s, 1800 frames).
//
// v3 (2026-12-04) — 3D de verdade + áudio refeito:
// - ÁUDIO: narração refeita com Edge TTS pt-BR-AntonioNeural em ritmo
//   natural (v100, nenhum beat acelerado); o beat 5 foi reescrito
//   ("setembro 2016" → "setembro 16"). Mix `note7-short-mix-v3.mp3`.
// - CELULAR 3D protagonista (Note7Phone3D.tsx): o Galaxy Note 7 em 3D
//   aparece em 28 dos 40 beats — gira no troféu, pega fogo com
//   partículas, voa pela cabine, cai no bolso, explode no gancho e é
//   recolhido em caixas. O troféu 3D da v2 virou um variante dele.
// - CENÁRIOS 3D (Note7Environments3D.tsx): avião, cabine com fumaça,
//   aeroporto, fábrica, Seul e palco são cenas 3D de verdade (câmera
//   com dolly/pan/subida, fog, luz volumétrica falsa, bloom nos
//   emissivos). O stickman continua 2D por cima. Os plates 2D desses
//   sets viraram overlays transparentes (só títulos/placas).
// - CÂMERA: trackingWalk corrigido (era -260 px e cortava "DEPÓSITO
//   DO RECALL" e "AEROPORTO" na borda + faixa vazia à direita; agora
//   push-in 1,12× com deslize de -40 px — ver camera.ts).
// - Títulos reposicionados: avião (y 760→640, atrás da cabeça),
//   aeroporto ("MALAS PARADAS NA ESTEIRA" y 1760→1360, atrás do
//   karaokê), Seul (subtítulo y 650→600), bateria/segurança (textos
//   de baixo y 1420→1480/1500, nos pés do personagem).
// 1) REPETIÇÃO: no v1 as 40 cenas caíam em 5 cenários (office ~24x) porque
//    `renderEnvironment` mapeava `scene` para os sets da demo de 23 s. No
//    v2 cada beat tem um SET PRÓPRIO (note7.ts, `Note7SetId`) desenhado
//    aqui — avião, aeroporto, loja, palco, fábrica, Seul, etc. — mais
//    posição/escala próprias do personagem (charLeft/charScale). Os
//    componentes da biblioteca são BASE; cada cena constrói o que precisa.
// 2) LEGENDA DESCASADA: no v1 a legenda avançava linearmente no beat
//    enquanto a narração vinha em 8 blocos de 4,5–7,5 s. No v2 o karaokê
//    usa os tempos MEDIDOS de cada clip (`note7-timing.ts`, gerado pelo
//    script de áudio a partir das durações reais do TTS), através do
//    `@remotion/captions` (`createTikTokStyleCaptions`): a palavra verde
//    é a palavra que está sendo dita naquele milissegundo — nunca uma
//    estimativa. Beat 36 é silêncio (a virada): mostra "A VIRADA" como
//    título de tela, sem fala.
//
// Bibliotecas usadas aqui (instaladas no v2, ver README):
// - @remotion/captions: karaokê por palavra com tempos medidos.
// - @remotion/google-fonts (ArchivoBlack): fonte da legenda, determinística.
// - @remotion/noise: flicker do fogo e deriva da fumaça (determinístico).
// - @remotion/shapes: Triangle (aviso) e Star (brilhos) nos adereços.
// - @remotion/transitions: transições entre cenas — aplicadas em
//   Note7Short.tsx (TransitionSeries), não aqui.

import type { CSSProperties, ReactElement } from 'react';
import { useCurrentFrame } from 'remotion';
import type { CameraShotId } from './types';
import { createTikTokStyleCaptions, type TikTokPage } from '@remotion/captions';
import { noise2D } from '@remotion/noise';
import { makeStar, makeTriangle } from '@remotion/shapes';
import { CAMERA_SHOTS } from './camera';
import { applyEasing, interpolateEased } from './easing';
import { CAPTION_STYLE, CTA_BUTTON_TEXT } from './captions';
import { NOTE7_BEATS, NOTE7_TOTAL_FRAMES, getNote7BeatForFrame, type Note7Beat, type Note7SetId } from './note7';
import { NOTE7_TIMING } from './note7-timing';
import { BedroomSet, OfficeSet, SunburstSet } from './StickmanScene';
import { StickmanCharacter } from './StickmanCharacter';
import { Note7Phone3D, note7Phone3DForBeat } from './Note7Phone3D';
import { note7Environment3DForBeat } from './Note7Environments3D';

/**
 * Fonte da legenda: Archivo Black (Google Fonts, v23, subset latin).
 * O `loadFont()` do @remotion/google-fonts baixa a fonte do Google em
 * tempo de render — bloqueado neste ambiente (mesma rede que bloqueia o
 * edge-tts). Por isso o woff2 foi vendido em `public/fonts/` (baixado da
 * URL oficial do pacote) e carregado via FontFace em Note7Short.tsx
 * (delayRender até a fonte estar pronta). O pacote continua instalado e
 * é a fonte da identidade da fonte (nome, versão, URL).
 */
const CAPTION_FONT = 'Archivo Black';

/** Transform de câmera de um plano, com progresso local (0–1) no beat. */
function cameraTransformForShot(shotId: CameraShotId, progress: number): { scale: number; translateX: number; translateY: number } {
  const shot = CAMERA_SHOTS[shotId];
  const p = Math.min(1, Math.max(0, progress));
  return {
    scale: interpolateEased(shot.fromScale, shot.toScale, p, shot.easing),
    translateX: interpolateEased(shot.fromX, shot.toX, p, shot.easing),
    translateY: interpolateEased(shot.fromY, shot.toY, p, shot.easing),
  };
}

// ---------------------------------------------------------------------------
// Adereços (fogo com noise determinístico, caixas, placa de proibido)
// ---------------------------------------------------------------------------

/** Estrela de 5 pontas via @remotion/shapes (makeStar → path SVG). */
function StarPath({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }): ReactElement {
  const star = makeStar({ points: 5, innerRadius: r * 0.4, outerRadius: r });
  return <path d={star.path} transform={`translate(${x - star.width / 2} ${y - star.height / 2})`} fill={fill} />;
}

/** Triângulo de aviso via @remotion/shapes (makeTriangle → path SVG). */
function TrianglePath({ x, y, length, fill, stroke }: { x: number; y: number; length: number; fill: string; stroke: string }): ReactElement {
  const tri = makeTriangle({ length, direction: 'up' });
  return <path d={tri.path} transform={`translate(${x - tri.width / 2} ${y})`} fill={fill} stroke={stroke} strokeWidth={8} strokeLinejoin="round" />;
}

// ---------------------------------------------------------------------------
// Celular 3D (v3) — ver Note7Phone3D.tsx: o telefone é o protagonista em
// 28 dos 40 beats (gira, pega fogo, voa, cai no bolso, explode, é
// recolhido). O troféu 3D da v2 virou um dos variantes dele.
// ---------------------------------------------------------------------------

function FireOverlay({ frame, x = 770, y = 900 }: { frame: number; x?: number; y?: number }): ReactElement {
  // Chama tremulando com ruído simplex (determinístico por frame) em vez
  // de sin() — o fogo não repete o mesmo ciclo a cada cena.
  const flicker = 1 + 0.22 * noise2D('fogo', frame * 0.35, 0);
  const flicker2 = 1 + 0.3 * noise2D('fogo', frame * 0.5, 7);
  const drift = noise2D('fumaca', frame * 0.12, 3) * 30;
  const smokeRise = (frame % 24) / 24;
  return (
    <g>
      <rect x={x - 28} y={y + 20} width={56} height={110} rx={10} fill="#22262A" stroke="#111111" strokeWidth={4} transform={`rotate(-12 ${x} ${y + 75})`} />
      <rect x={x - 20} y={y + 32} width={40} height={70} rx={6} fill="#F5D76E" transform={`rotate(-12 ${x} ${y + 75})`} />
      <g transform={`translate(${x} ${y}) scale(${flicker})`}>
        <path d="M 0 -58 Q 34 -10 22 22 Q 12 44 0 44 Q -12 44 -22 22 Q -34 -10 0 -58 Z" fill="#FF6D00" stroke="#E65100" strokeWidth={4} />
        <path d="M 0 -30 Q 18 -2 10 18 Q 4 30 0 30 Q -4 30 -10 18 Q -18 -2 0 -30 Z" fill="#FFD54F" />
      </g>
      <g transform={`translate(${x + 60} ${y + 10}) scale(${flicker2 * 0.7})`}>
        <path d="M 0 -40 Q 24 -8 16 16 Q 8 32 0 32 Q -8 32 -16 16 Q -24 -8 0 -40 Z" fill="#FF8F00" opacity={0.9} />
      </g>
      <g fill="#8A9A94" opacity={0.55 * (1 - smokeRise)}>
        <circle cx={x + drift} cy={y - 40 - smokeRise * 110} r={18 + smokeRise * 16} />
        <circle cx={x + 30 + drift} cy={y - 70 - smokeRise * 110} r={14 + smokeRise * 12} />
        <circle cx={x - 26 + drift} cy={y - 80 - smokeRise * 110} r={12 + smokeRise * 12} />
      </g>
    </g>
  );
}

function BoxesOverlay(): ReactElement {
  const boxes: { x: number; y: number; w: number; h: number }[] = [
    { x: 830, y: 1560, w: 200, h: 150 },
    { x: 860, y: 1410, w: 170, h: 140 },
    { x: 890, y: 1280, w: 140, h: 120 },
    { x: 640, y: 1600, w: 170, h: 110 },
  ];
  return (
    <g>
      {boxes.map((b, i) => (
        <g key={i}>
          <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="#A08055" stroke="#6E5739" strokeWidth={4} />
          <line x1={b.x} y1={b.y + b.h / 2} x2={b.x + b.w} y2={b.y + b.h / 2} stroke="#6E5739" strokeWidth={3} />
          <rect x={b.x + b.w / 2 - 14} y={b.y + b.h / 2 - 10} width={28} height={20} fill="#C8CDD2" stroke="#6E5739" strokeWidth={2} />
        </g>
      ))}
    </g>
  );
}

function BannedSignOverlay(): ReactElement {
  return (
    <g>
      <rect x={620} y={300} width={400} height={220} rx={16} fill="#FFFFFF" stroke="#B71C1C" strokeWidth={8} />
      <text x={820} y={380} textAnchor="middle" fontSize={64} fontWeight={900} fill="#B71C1C" fontFamily="Arial, sans-serif">NOTE 7</text>
      <text x={820} y={470} textAnchor="middle" fontSize={52} fontWeight={900} fill="#222222" fontFamily="Arial, sans-serif">PROIBIDO</text>
      <circle cx={820} cy={410} r={150} fill="none" stroke="#E53935" strokeWidth={18} />
      <line x1={714} y1={516} x2={926} y2={304} stroke="#E53935" strokeWidth={18} strokeLinecap="round" />
    </g>
  );
}

// ---------------------------------------------------------------------------
// Sets próprios por cena (v2). Cada beat usa um; nenhum beat repete o
// cenário + posição do anterior. As bases da biblioteca (OfficeSet,
// StreetSet, BedroomSet, SunburstSet) entram só onde o roteiro pede.
// ---------------------------------------------------------------------------

function Note7SetPlate({ beat, localFrame, progress, env3D }: { beat: Note7Beat; localFrame: number; progress: number; env3D: boolean }): ReactElement {
  const set = beat.set;
  const month = beat.index >= 28 ? 'OUTUBRO 2016' : 'SETEMBRO 2016';
  const day = beat.index >= 28 ? '11' : '2';

  switch (set) {
    case 'pocket':
      return (
        <svg width={1080} height={1920} viewBox="0 0 1080 1920">
          <rect width={1080} height={1920} fill="#2A0808" />
          <rect y={1560} width={1080} height={360} fill="#1A0505" />
          <ellipse cx={540} cy={1620} rx={420} ry={60} fill="#000000" opacity={0.35} />
          <text x={540} y={260} textAnchor="middle" fontSize={120} fontWeight={900} fill="#FF6D00" fontFamily="Arial, sans-serif" opacity={0.9}>BOLSO</text>
          <text x={540} y={380} textAnchor="middle" fontSize={56} fontWeight={900} fill="#FFFFFF" fontFamily="Arial, sans-serif" opacity={0.75}>QUENTE DEMAIS</text>
          {/* O celular aqui é 3D (Note7Phone3D, variantes explode/pocket) —
              o plate só guarda o cenário e as chamas 2D sobre ele. */}
          <FireOverlay frame={localFrame} x={540} y={900} />
        </svg>
      );
    case 'calendar':
      return (
        <svg width={1080} height={1920} viewBox="0 0 1080 1920">
          <rect width={1080} height={1920} fill="#D6E4E2" />
          <rect y={1560} width={1080} height={360} fill="#C9DBD8" />
          <rect x={90} y={280} width={900} height={1080} rx={24} fill="#FFFFFF" stroke="#6B7D84" strokeWidth={8} />
          <rect x={90} y={280} width={900} height={160} rx={24} fill="#E53935" />
          <text x={540} y={395} textAnchor="middle" fontSize={84} fontWeight={900} fill="#FFFFFF" fontFamily="Arial, sans-serif">{month}</text>
          {Array.from({ length: 20 }, (_, i) => {
            const cx = 180 + (i % 5) * 180;
            const cy = 560 + Math.floor(i / 5) * 220;
            const isDay = String(i + 1) === day;
            return (
              <g key={i}>
                {isDay && <circle cx={cx} cy={cy} r={72} fill="none" stroke="#E53935" strokeWidth={10} />}
                <text x={cx} y={cy + 24} textAnchor="middle" fontSize={64} fontWeight={900} fill={isDay ? '#E53935' : '#222222'} fontFamily="Arial, sans-serif">{i + 1}</text>
              </g>
            );
          })}
          <text x={540} y={1520} textAnchor="middle" fontSize={52} fontWeight={900} fill="#6B7D84" fontFamily="Arial, sans-serif">O DIA EM QUE TUDO COMEÇOU</text>
        </svg>
      );
    case 'seoul':
      if (env3D) {
        // Cenário 3D (SeoulSkyline3D): o plate só guarda os títulos.
        // v3: o subtítulo desceu de y=650 para y=600 — a cabeça do
        // personagem (topo ~y=632) o cobria no v2.
        return (
          <svg width={1080} height={1920} viewBox="0 0 1080 1920">
            <text x={540} y={560} textAnchor="middle" fontSize={110} fontWeight={900} fill="#FFFFFF" fontFamily="Arial, sans-serif">SEUL</text>
            <text x={70} y={600} textAnchor="start" fontSize={44} fontWeight={900} fill="#8FB8C9" fontFamily="Arial, sans-serif">COREIA DO SUL • 17H</text>
          </svg>
        );
      }
      return (
        <svg width={1080} height={1920} viewBox="0 0 1080 1920">
          <rect width={1080} height={1920} fill="#16233F" />
          <circle cx={860} cy={240} r={90} fill="#F5E98A" />
          <circle cx={860} cy={240} r={130} fill="#F5E98A" opacity={0.25} />
          <g fill="#0E1830">
            <rect x={0} y={900} width={160} height={1020} />
            <rect x={180} y={760} width={200} height={1160} />
            <rect x={400} y={980} width={140} height={940} />
            <rect x={560} y={700} width={220} height={1220} />
            <rect x={800} y={880} width={130} height={1040} />
            <rect x={950} y={780} width={130} height={1140} />
          </g>
          <g fill="#FFD54F" opacity={0.9}>
            <rect x={220} y={820} width={24} height={24} /><rect x={280} y={880} width={24} height={24} />
            <rect x={620} y={760} width={24} height={24} /><rect x={680} y={840} width={24} height={24} />
            <rect x={990} y={840} width={24} height={24} /><rect x={40} y={960} width={24} height={24} />
          </g>
          <text x={540} y={560} textAnchor="middle" fontSize={110} fontWeight={900} fill="#FFFFFF" fontFamily="Arial, sans-serif">SEUL</text>
          <text x={70} y={600} textAnchor="start" fontSize={44} fontWeight={900} fill="#8FB8C9" fontFamily="Arial, sans-serif">COREIA DO SUL • 17H</text>
          <rect y={1560} width={1080} height={360} fill="#0E1830" />
        </svg>
      );
    case 'stage':
      if (env3D) {
        // Cenário 3D (Stage3D: cortinas, púlpito e holofotes): o plate só
        // guarda o banner da coletiva e os microfones sobre o púlpito 3D.
        return (
          <svg width={1080} height={1920} viewBox="0 0 1080 1920">
            <rect x={220} y={300} width={640} height={180} rx={16} fill="#FFFFFF" stroke="#B71C1C" strokeWidth={8} />
            <text x={540} y={380} textAnchor="middle" fontSize={64} fontWeight={900} fill="#B71C1C" fontFamily="Arial, sans-serif">COLETIVA</text>
            <text x={540} y={460} textAnchor="middle" fontSize={52} fontWeight={900} fill="#222222" fontFamily="Arial, sans-serif">SEUL • 2016</text>
            <g stroke="#22262A" strokeWidth={10} strokeLinecap="round">
              <line x1={470} y1={1150} x2={440} y2={980} />
              <line x1={540} y1={1150} x2={540} y2={960} />
              <line x1={610} y1={1150} x2={640} y2={980} />
            </g>
            <g fill="#22262A">
              <circle cx={440} cy={970} r={26} /><circle cx={540} cy={950} r={26} /><circle cx={640} cy={970} r={26} />
            </g>
          </svg>
        );
      }
      return (
        <svg width={1080} height={1920} viewBox="0 0 1080 1920">
          <rect width={1080} height={1920} fill="#3D0C0C" />
          <path d="M 0 0 L 220 0 Q 160 960 220 1920 L 0 1920 Z" fill="#8B1A1A" />
          <path d="M 1080 0 L 860 0 Q 920 960 860 1920 L 1080 1920 Z" fill="#8B1A1A" />
          <rect x={220} y={300} width={640} height={180} rx={16} fill="#FFFFFF" stroke="#B71C1C" strokeWidth={8} />
          <text x={540} y={380} textAnchor="middle" fontSize={64} fontWeight={900} fill="#B71C1C" fontFamily="Arial, sans-serif">COLETIVA</text>
          <text x={540} y={460} textAnchor="middle" fontSize={52} fontWeight={900} fill="#222222" fontFamily="Arial, sans-serif">SEUL • 2016</text>
          <ellipse cx={540} cy={1700} rx={380} ry={50} fill="#000000" opacity={0.3} />
          <rect x={380} y={1150} width={320} height={420} rx={12} fill="#5A3A1A" stroke="#3E2810" strokeWidth={6} />
          <rect x={380} y={1150} width={320} height={60} fill="#6E4A22" />
          <g stroke="#22262A" strokeWidth={10} strokeLinecap="round">
            <line x1={470} y1={1150} x2={440} y2={980} />
            <line x1={540} y1={1150} x2={540} y2={960} />
            <line x1={610} y1={1150} x2={640} y2={980} />
          </g>
          <g fill="#22262A">
            <circle cx={440} cy={970} r={26} /><circle cx={540} cy={950} r={26} /><circle cx={640} cy={970} r={26} />
          </g>
        </svg>
      );
    case 'counter':
      return (
        <svg width={1080} height={1920} viewBox="0 0 1080 1920">
          <rect width={1080} height={1920} fill="#101828" />
          <text x={540} y={900} textAnchor="middle" fontSize={560} fontWeight={900} fill="#FFD54F" fontFamily="Arial, sans-serif">35</text>
          <text x={540} y={1080} textAnchor="middle" fontSize={72} fontWeight={900} fill="#FFFFFF" fontFamily="Arial, sans-serif">CELULARES</text>
          <text x={540} y={1180} textAnchor="middle" fontSize={48} fontWeight={900} fill="#8FB8C9" fontFamily="Arial, sans-serif">E CONTANDO...</text>
          <g fill="#FF6D00" opacity={0.8}>
            <circle cx={200} cy={1400} r={10} /><circle cx={880} cy={1350} r={12} /><circle cx={300} cy={1500} r={8} /><circle cx={780} cy={1500} r={10} />
          </g>
        </svg>
      );
    case 'trophy':
      return (
        <svg width={1080} height={1920} viewBox="0 0 1080 1920">
          <rect width={1080} height={1920} fill="#0E2A4A" />
          <path d="M 340 0 L 740 0 L 660 1560 L 420 1560 Z" fill="#FFD54F" opacity={0.18} />
          <ellipse cx={540} cy={1620} rx={360} ry={50} fill="#000000" opacity={0.35} />
          <rect x={360} y={1300} width={360} height={260} rx={16} fill="#C9A227" stroke="#8A6F1A" strokeWidth={6} />
          <rect x={330} y={1560} width={420} height={60} rx={12} fill="#8A6F1A" />
          {/* O celular aqui é 3D (Phone3D, overlay em Note7BeatScene) — o
              pedestal e o holofote ficam no plate SVG. */}
          <StarPath x={180} y={700} r={35} fill="#FFD54F" />
          <StarPath x={840} y={620} r={23} fill="#FFFFFF" />
          <StarPath x={880} y={1000} r={20} fill="#FFD54F" />
          <text x={540} y={300} textAnchor="middle" fontSize={64} fontWeight={900} fill="#FFD54F" fontFamily="Arial, sans-serif">Nº 1 DO MUNDO</text>
        </svg>
      );
    case 'battery':
      return (
        <svg width={1080} height={1920} viewBox="0 0 1080 1920">
          <rect width={1080} height={1920} fill="#1A1A2E" />
          <rect y={1560} width={1080} height={360} fill="#10101E" />
          <g transform="translate(540 900)">
            <rect x={-260} y={-180} width={520} height={360} rx={40} fill="#2E7D32" stroke="#1B5E20" strokeWidth={10} />
            <rect x={-220} y={-140} width={440} height={280} rx={24} fill="#FFD54F" />
            <path d="M 40 -120 L -70 30 L 10 30 L -40 140 L 90 -20 L 0 -20 Z" fill="#E65100" stroke="#BF360C" strokeWidth={6} />
          </g>
          <TrianglePath x={540} y={400} length={180} fill="#FFD54F" stroke="#E65100" />
          <text x={540} y={500} textAnchor="middle" fontSize={72} fontWeight={900} fill="#1A1A2E" fontFamily="Arial, sans-serif">!</text>
          <FireOverlay frame={localFrame} x={540} y={560} />
          <text x={540} y={1480} textAnchor="middle" fontSize={56} fontWeight={900} fill="#FFFFFF" fontFamily="Arial, sans-serif">A BATERIA INCHOU</text>
        </svg>
      );
    case 'stamp':
      return (
        <svg width={1080} height={1920} viewBox="0 0 1080 1920">
          <OfficeSet frame={localFrame} />
          <g transform={`rotate(-12 540 900) scale(${0.9 + progress * 0.1})`}>
            <rect x={240} y={760} width={600} height={280} rx={20} fill="none" stroke="#E53935" strokeWidth={16} />
            <text x={540} y={950} textAnchor="middle" fontSize={120} fontWeight={900} fill="#E53935" fontFamily="Arial, sans-serif">RECALL</text>
          </g>
          <text x={540} y={1150} textAnchor="middle" fontSize={56} fontWeight={900} fill="#B71C1C" fontFamily="Arial, sans-serif">DEVOLVA JÁ</text>
        </svg>
      );
    case 'boxes':
      return (
        <svg width={1080} height={1920} viewBox="0 0 1080 1920">
          <rect width={1080} height={1920} fill="#D6E4E2" />
          <rect y={1560} width={1080} height={360} fill="#B7CBC7" />
          <text x={540} y={300} textAnchor="middle" fontSize={64} fontWeight={900} fill="#6B7D84" fontFamily="Arial, sans-serif">DEPÓSITO DO RECALL</text>
          {[
            { x: 120, y: 1300, w: 260, h: 260 }, { x: 400, y: 1300, w: 260, h: 260 }, { x: 680, y: 1300, w: 260, h: 260 },
            { x: 200, y: 1040, w: 240, h: 240 }, { x: 460, y: 1040, w: 240, h: 240 }, { x: 720, y: 1040, w: 200, h: 240 },
            { x: 300, y: 800, w: 220, h: 220 }, { x: 540, y: 800, w: 220, h: 220 },
            { x: 420, y: 580, w: 200, h: 200 },
          ].map((b, i) => (
            <g key={i}>
              <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="#A08055" stroke="#6E5739" strokeWidth={5} />
              <line x1={b.x} y1={b.y + b.h / 2} x2={b.x + b.w} y2={b.y + b.h / 2} stroke="#6E5739" strokeWidth={4} />
              <text x={b.x + b.w / 2} y={b.y + b.h / 2 + 18} textAnchor="middle" fontSize={44} fontWeight={900} fill="#6E5739" fontFamily="Arial, sans-serif">NOTE 7</text>
            </g>
          ))}
        </svg>
      );
    case 'boxNew':
      return (
        <svg width={1080} height={1920} viewBox="0 0 1080 1920">
          <rect width={1080} height={1920} fill="#E8F0EE" />
          <rect y={1560} width={1080} height={360} fill="#C9DBD8" />
          <rect x={0} y={1180} width={1080} height={60} fill="#A08055" />
          <rect x={0} y={1240} width={1080} height={680} fill="#8A6F4D" />
          <g transform="translate(540 1000)">
            <rect x={-260} y={-120} width={520} height={300} rx={16} fill="#FFFFFF" stroke="#9AA5A0" strokeWidth={6} />
            <path d="M -260 -120 L -130 -240 L 130 -240 L 260 -120 Z" fill="#F4F6F2" stroke="#9AA5A0" strokeWidth={6} />
            {/* O celular novo aqui é 3D (Note7Phone3D, variante spin). */}
            <text x={0} y={80} textAnchor="middle" fontSize={44} fontWeight={900} fill="#6B7D84" fontFamily="Arial, sans-serif">NOVO • LACRADO</text>
          </g>
          <text x={540} y={300} textAnchor="middle" fontSize={64} fontWeight={900} fill="#6B7D84" fontFamily="Arial, sans-serif">A TROCA CHEGOU</text>
        </svg>
      );
    case 'airplane':
      if (env3D) {
        // Cenário 3D (AirplaneCabin3D): o plate só guarda o alarme e o
        // título. v3: o título subiu de y=760 para y=640 — a cabeça do
        // personagem (topo ~y=690) o cobria no v2 ("A 10 MIL METROS [..] A").
        return (
          <svg width={1080} height={1920} viewBox="0 0 1080 1920">
            <circle cx={540} cy={120} r={36} fill="#E53935" opacity={0.6 + 0.4 * Math.sin(localFrame * 0.5)} />
            <text x={540} y={134} textAnchor="middle" fontSize={40} fontWeight={900} fill="#FFFFFF" fontFamily="Arial, sans-serif">!</text>
            <text x={540} y={640} textAnchor="middle" fontSize={48} fontWeight={900} fill="#FFFFFF" fontFamily="Arial, sans-serif">A 10 MIL METROS DE ALTURA</text>
          </svg>
        );
      }
      return (
        <svg width={1080} height={1920} viewBox="0 0 1080 1920">
          <rect width={1080} height={1920} fill="#2B3A55" />
          <rect x={0} y={0} width={1080} height={180} fill="#1E2A40" />
          <g fill="#C7DDE8" stroke="#1E2A40" strokeWidth={10}>
            <rect x={90} y={300} width={180} height={260} rx={90} />
            <rect x={450} y={300} width={180} height={260} rx={90} />
            <rect x={810} y={300} width={180} height={260} rx={90} />
          </g>
          <g fill="#FFFFFF" opacity={0.9}>
            <ellipse cx={180} cy={360} rx={60} ry={26} /><ellipse cx={540} cy={420} rx={70} ry={30} /><ellipse cx={900} cy={360} rx={60} ry={26} />
          </g>
          <g fill="#5A6B70" stroke="#3E4A4F" strokeWidth={6}>
            <rect x={180} y={1150} width={300} height={200} rx={40} />
            <rect x={600} y={1150} width={300} height={200} rx={40} />
            <rect x={180} y={900} width={300} height={240} rx={40} />
            <rect x={600} y={900} width={300} height={240} rx={40} />
          </g>
          <rect x={0} y={1560} width={1080} height={360} fill="#1E2A40" />
          <circle cx={540} cy={120} r={36} fill="#E53935" opacity={0.6 + 0.4 * Math.sin(localFrame * 0.5)} />
          <text x={540} y={134} textAnchor="middle" fontSize={40} fontWeight={900} fill="#FFFFFF" fontFamily="Arial, sans-serif">!</text>
          <text x={540} y={640} textAnchor="middle" fontSize={48} fontWeight={900} fill="#FFFFFF" fontFamily="Arial, sans-serif">A 10 MIL METROS DE ALTURA</text>
        </svg>
      );
    case 'cabin':
      if (env3D) {
        // Cenário 3D (AirplaneCabin3D com fumaça): o plate só guarda os títulos.
        return (
          <svg width={1080} height={1920} viewBox="0 0 1080 1920">
            <text x={540} y={1520} textAnchor="middle" fontSize={64} fontWeight={900} fill="#FFFFFF" fontFamily="Arial, sans-serif">FUMAÇA NA CABINE</text>
            <text x={540} y={1600} textAnchor="middle" fontSize={48} fontWeight={900} fill="#FFD54F" fontFamily="Arial, sans-serif">ALARME DISPAROU</text>
          </svg>
        );
      }
      return (
        <svg width={1080} height={1920} viewBox="0 0 1080 1920">
          <rect width={1080} height={1920} fill="#3A2A2A" />
          <g fill="#8A9A94" opacity={0.5}>
            <circle cx={300 + noise2D('fum', localFrame * 0.1, 1) * 60} cy={500} r={120} />
            <circle cx={700 + noise2D('fum', localFrame * 0.1, 2) * 60} cy={420} r={150} />
            <circle cx={540} cy={300} r={110} />
          </g>
          <g fill="#1A1A1A">
            <circle cx={200} cy={1500} r={90} /><circle cx={420} cy={1560} r={90} /><circle cx={660} cy={1500} r={90} /><circle cx={880} cy={1560} r={90} />
            <rect x={110} y={1560} width={180} height={360} /><rect x={330} y={1620} width={180} height={300} />
            <rect x={570} y={1560} width={180} height={360} /><rect x={790} y={1620} width={180} height={300} />
          </g>
          <text x={540} y={1520} textAnchor="middle" fontSize={64} fontWeight={900} fill="#FFFFFF" fontFamily="Arial, sans-serif">FUMAÇA NA CABINE</text>
          <text x={540} y={1600} textAnchor="middle" fontSize={48} fontWeight={900} fill="#FFD54F" fontFamily="Arial, sans-serif">ALARME DISPAROU</text>
        </svg>
      );
    case 'airport':
      if (env3D) {
        // Cenário 3D (AirportTerminal3D): o plate só guarda a faixa de
        // título, a placa de proibido, a esteira e o texto — que desceu
        // de y=1760 para y=1360, porque o karaokê (fundo ~y=1700+) o
        // cobria no v2 ("MALAS PARADAS NA ESTEIRA" atrás da legenda).
        return (
          <svg width={1080} height={1920} viewBox="0 0 1080 1920">
            <rect x={0} y={120} width={1080} height={140} fill="#2B3A55" />
            <text x={540} y={215} textAnchor="middle" fontSize={52} fontWeight={900} fill="#FFFFFF" fontFamily="Arial, sans-serif">AEROPORTO • EMBARQUE</text>
            <BannedSignOverlay />
            <rect x={0} y={1500} width={1080} height={120} fill="#5A6B70" />
            <g fill="#A08055" stroke="#6E5739" strokeWidth={4}>
              <rect x={120} y={1420} width={160} height={90} rx={8} />
              <rect x={320} y={1420} width={160} height={90} rx={8} />
              <rect x={520} y={1420} width={160} height={90} rx={8} />
            </g>
            <text x={540} y={1360} textAnchor="middle" fontSize={44} fontWeight={900} fill="#6B7D84" fontFamily="Arial, sans-serif">MALAS PARADAS NA ESTEIRA</text>
          </svg>
        );
      }
      return (
        <svg width={1080} height={1920} viewBox="0 0 1080 1920">
          <rect width={1080} height={1920} fill="#E8F0EE" />
          <rect x={0} y={120} width={1080} height={140} fill="#2B3A55" />
          <text x={540} y={215} textAnchor="middle" fontSize={52} fontWeight={900} fill="#FFFFFF" fontFamily="Arial, sans-serif">AEROPORTO • EMBARQUE</text>
          <g fill="#C7DDE8" stroke="#6B7D84" strokeWidth={6}>
            <rect x={60} y={220} width={280} height={420} rx={12} />
            <rect x={400} y={220} width={280} height={420} rx={12} />
            <rect x={740} y={220} width={280} height={420} rx={12} />
          </g>
          <g fill="#FFFFFF" opacity={0.85}>
            <ellipse cx={200} cy={300} rx={90} ry={30} /><ellipse cx={540} cy={380} rx={100} ry={34} /><ellipse cx={880} cy={300} rx={90} ry={30} />
          </g>
          <BannedSignOverlay />
          <rect x={0} y={1500} width={1080} height={120} fill="#5A6B70" />
          <g fill="#A08055" stroke="#6E5739" strokeWidth={4}>
            <rect x={120} y={1420} width={160} height={90} rx={8} />
            <rect x={320} y={1420} width={160} height={90} rx={8} />
            <rect x={520} y={1420} width={160} height={90} rx={8} />
          </g>
          <text x={540} y={1360} textAnchor="middle" fontSize={44} fontWeight={900} fill="#6B7D84" fontFamily="Arial, sans-serif">MALAS PARADAS NA ESTEIRA</text>
        </svg>
      );
    case 'security':
      return (
        <svg width={1080} height={1920} viewBox="0 0 1080 1920">
          <rect width={1080} height={1920} fill="#D6E4E2" />
          <rect y={1560} width={1080} height={360} fill="#B7CBC7" />
          <text x={540} y={280} textAnchor="middle" fontSize={64} fontWeight={900} fill="#6B7D84" fontFamily="Arial, sans-serif">RAIO-X • SEGURANÇA</text>
          <g stroke="#5A6B70" strokeWidth={24} fill="none">
            <path d="M 300 1560 L 300 700 Q 300 560 540 560 Q 780 560 780 700 L 780 1560" />
          </g>
          {/* O celular no raio-x aqui é 3D (Note7Phone3D, variante spin). */}
          <circle cx={540} cy={1180} r={70} fill="none" stroke="#E53935" strokeWidth={14} />
          <line x1={490} y1={1130} x2={590} y2={1230} stroke="#E53935" strokeWidth={14} strokeLinecap="round" />
          <text x={540} y={1500} textAnchor="middle" fontSize={56} fontWeight={900} fill="#B71C1C" fontFamily="Arial, sans-serif">NEM DESLIGADO</text>
        </svg>
      );
    case 'factory':
      if (env3D) {
        // Cenário 3D (FactoryFloor3D: esteira com baterias andando,
        // máquinas, lâmpadas com luz volumétrica): o plate só guarda o título.
        return (
          <svg width={1080} height={1920} viewBox="0 0 1080 1920">
            <text x={540} y={400} textAnchor="middle" fontSize={56} fontWeight={900} fill="#FFFFFF" fontFamily="Arial, sans-serif">NINGUÉM SABIA O MOTIVO</text>
          </svg>
        );
      }
      return (
        <svg width={1080} height={1920} viewBox="0 0 1080 1920">
          <rect width={1080} height={1920} fill="#2E3A3F" />
          <rect y={1560} width={1080} height={360} fill="#22262A" />
          <g fill="#FFD54F" opacity={0.9}>
            <circle cx={140} cy={200} r={18} /><circle cx={540} cy={160} r={18} /><circle cx={940} cy={200} r={18} />
          </g>
          <rect x={0} y={1180} width={1080} height={60} fill="#A08055" />
          <rect x={0} y={1240} width={1080} height={320} fill="#5A6B70" />
          <g transform="translate(540 1000)">
            <rect x={-160} y={-90} width={320} height={180} rx={20} fill="#2E7D32" stroke="#1B5E20" strokeWidth={8} />
            <rect x={-130} y={-66} width={260} height={132} rx={12} fill="#FFD54F" />
            <path d="M 30 -50 L -40 20 L 0 20 L -25 70 L 50 -10 L 5 -10 Z" fill="#E65100" />
          </g>
          <g fill="#1A1A1A">
            <circle cx={180} cy={700} r={70} /><rect x={120} y={760} width={120} height={300} />
            <circle cx={900} cy={700} r={70} /><rect x={840} y={760} width={120} height={300} />
          </g>
          <text x={180} y={620} textAnchor="middle" fontSize={40} fontWeight={900} fill="#FFFFFF" fontFamily="Arial, sans-serif">?</text>
          <text x={900} y={620} textAnchor="middle" fontSize={40} fontWeight={900} fill="#FFFFFF" fontFamily="Arial, sans-serif">?</text>
          <text x={540} y={400} textAnchor="middle" fontSize={56} fontWeight={900} fill="#FFFFFF" fontFamily="Arial, sans-serif">NINGUÉM SABIA O MOTIVO</text>
        </svg>
      );
    case 'factoryOff':
      return (
        <svg width={1080} height={1920} viewBox="0 0 1080 1920">
          <rect width={1080} height={1920} fill="#14141E" />
          <rect y={1560} width={1080} height={360} fill="#0E0E14" />
          <g opacity={0.35}>
            <rect x={0} y={1180} width={1080} height={60} fill="#A08055" />
            <rect x={0} y={1240} width={1080} height={320} fill="#5A6B70" />
          </g>
          <g transform={`translate(540 900) rotate(${-8 + progress * 16})`}>
            <rect x={-260} y={-160} width={520} height={320} rx={20} fill="#3A3A4A" stroke="#22222E" strokeWidth={8} />
            <text x={0} y={30} textAnchor="middle" fontSize={96} fontWeight={900} fill="#8A8A9A" fontFamily="Arial, sans-serif">NOTE 7</text>
            <line x1={-220} y1={-120} x2={220} y2={120} stroke="#E53935" strokeWidth={16} strokeLinecap="round" />
            <line x1={220} y1={-120} x2={-220} y2={120} stroke="#E53935" strokeWidth={16} strokeLinecap="round" />
          </g>
          <text x={540} y={1400} textAnchor="middle" fontSize={56} fontWeight={900} fill="#FFFFFF" fontFamily="Arial, sans-serif">LINHA DE PRODUÇÃO PARADA</text>
        </svg>
      );
    case 'door':
      return (
        <svg width={1080} height={1920} viewBox="0 0 1080 1920">
          <rect width={1080} height={1920} fill="#101018" />
          <rect x={290} y={300} width={500} height={1260} fill="#2E2E3A" stroke="#1A1A24" strokeWidth={8} />
          <rect x={290 + 460 * (1 - progress * 0.7)} y={300} width={40} height={1260} fill="#FFD54F" opacity={0.9 - progress * 0.5} />
          <circle cx={700} cy={960} r={18} fill="#C9A227" />
          <text x={540} y={1800} textAnchor="middle" fontSize={52} fontWeight={900} fill="#8A8A9A" fontFamily="Arial, sans-serif">A PORTA SE FECHANDO</text>
        </svg>
      );
    case 'crown':
      return (
        <svg width={1080} height={1920} viewBox="0 0 1080 1920">
          <BedroomSet frame={300 + localFrame} />
          <g transform={`translate(540 ${1180 + progress * 260}) rotate(${progress * 24})`}>
            <path d="M -120 60 L -120 -40 L -60 10 L 0 -60 L 60 10 L 120 -40 L 120 60 Z" fill="#FFD54F" stroke="#C9A227" strokeWidth={6} />
            <circle cx={0} cy={-40} r={14} fill="#E53935" />
          </g>
          <text x={540} y={200} textAnchor="middle" fontSize={56} fontWeight={900} fill="#6B7D84" fontFamily="Arial, sans-serif">A COROA CAIU</text>
        </svg>
      );
    case 'endCard':
      return <SunburstSet />;
    default:
      return <OfficeSet frame={localFrame} />;
  }
}

// ---------------------------------------------------------------------------
// Karaokê com tempos MEDIDOS (@remotion/captions)
// ---------------------------------------------------------------------------

/**
 * Páginas estilo TikTok construídas a partir dos tempos medidos
 * (note7-timing.ts): cada palavra vira um Caption com startMs/endMs
 * reais, e o createTikTokStyleCaptions agrupa as palavras de cada beat
 * (janela de 1400 ms) numa página. A palavra verde é a que está sendo
 * dita naquele milissegundo — nunca uma estimativa linear.
 */
const TIKTOK_PAGES: TikTokPage[] = createTikTokStyleCaptions({
  captions: NOTE7_TIMING.flatMap((beat) =>
    beat.words.map((w, wi) => ({
      text: w.word.toUpperCase(),
      startMs: Math.round(w.start * 1000),
      endMs: Math.round(w.end * 1000),
      timestampMs: Math.round(w.start * 1000),
      confidence: 1 as const,
      // Quebra de página no fim de cada beat: sem isso, o agrupamento por
      // proximidade (1400 ms) juntava as palavras de 2–3 beats numa página
      // só, e a legenda estourava a largura e cortava na borda (visto no
      // smoke test: "UM CELULAR EXPLODIU NO BOLSO NÃO E...").
      pageBreakAfter: wi === beat.words.length - 1,
    })),
  ),
  combineTokensWithinMilliseconds: 1400,
  breakOnSilenceAfterMilliseconds: 600,
}).pages;

function getTikTokPageForMs(nowMs: number): TikTokPage | null {
  for (const page of TIKTOK_PAGES) {
    const pageEnd = page.startMs + page.durationMs;
    if (nowMs >= page.startMs && nowMs < pageEnd) return page;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Cena de um beat (usada dentro de TransitionSeries.Sequence em Note7Short)
// ---------------------------------------------------------------------------

export function Note7BeatScene({ beat, localFrame }: { beat: Note7Beat; localFrame: number }): ReactElement {
  const progress = Math.min(1, Math.max(0, localFrame / 45));
  const camera = cameraTransformForShot(beat.camera, progress);
  const isLying = beat.pose === 'lying' || beat.pose === 'lyingWaking';
  const isSeated = beat.pose === 'typing' || beat.pose === 'leanBackYawn' || beat.pose === 'sittingRelief';
  const isEndCard = beat.scene === 'endCard';
  const withBriefcase =
    beat.pose === 'standingExit' ||
    beat.pose === 'walking' ||
    beat.pose === 'standingBedroom' ||
    beat.pose === 'sittingRelief';

  // Posição própria do beat (note7.ts): nenhum beat repete o enquadramento
  // do anterior. End-card mantém o enquadramento medido da referência.
  const baseW = isLying ? 860 : isEndCard ? 780 : isSeated ? 560 : 440;
  const baseH = isLying ? 430 : isEndCard ? 1560 : isSeated ? 1120 : 880;
  const baseTop = isLying ? 1100 : isEndCard ? 328 : isSeated ? 580 : 560;
  const characterStyle: CSSProperties = isEndCard
    ? { position: 'absolute', left: 150, top: 328, width: 780, height: 1560 }
    : {
        position: 'absolute',
        left: beat.charLeft,
        top: baseTop,
        width: baseW * beat.charScale,
        height: baseH * beat.charScale,
      };

  const isJumping = beat.pose === 'jumping';
  const jumpY = isJumping ? -Math.sin(progress * Math.PI) * 170 : 0;
  const dustOpacity = isJumping ? Math.max(0, 1 - progress * 1.4) : 0;
  const dustScale = 0.6 + applyEasing('pico', Math.min(1, progress * 2.25)) * 0.7;

  const buttonProgress = isEndCard
    ? applyEasing('pico', Math.min(1, Math.max(0, (beat.startFrame + localFrame - 1665) / 30)))
    : 0;

  // --- Karaokê por palavra, com os tempos medidos ---
  const nowMs = ((beat.startFrame + localFrame) / 30) * 1000;
  const page = beat.silent ? null : getTikTokPageForMs(nowMs);
  const keywordWords = new Set(beat.caption.keywordIndexes.map((i) => beat.caption.words[i]));
  const activeTokenIndex = page
    ? page.tokens.findIndex((t) => nowMs >= t.fromMs && nowMs < t.toMs)
    : -1;
  // Se o instante caiu depois do último token da página (fala terminou
  // antes do fim do beat), o último token fica verde — não volta ao branco.
  // Se caiu antes do primeiro token, nenhuma palavra está ativa ainda.
  const effectiveActive =
    !page || activeTokenIndex !== -1
      ? activeTokenIndex
      : nowMs >= page.tokens[page.tokens.length - 1].toMs
        ? page.tokens.length - 1
        : -1;
  const pageText = page ? page.tokens.map((t) => t.text).join(' ') : beat.caption.text;
  const captionFontSizePx = Math.min(
    88,
    Math.max(44, Math.floor(940 / (Math.max(pageText.length, 1) * 0.72))),
  );

  const absoluteFrame = beat.startFrame + localFrame;

  // --- 3D (v3): cenário 3D do set + telefone 3D protagonista ---
  const env3DElement = note7Environment3DForBeat(beat.set, absoluteFrame, progress);
  const phone3DConfig = note7Phone3DForBeat(beat.index);

  return (
    <div
      style={{
        width: 1080,
        height: 1920,
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: '#D6E4E2',
        fontFamily: CAPTION_FONT,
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
        {env3DElement}
        {/* O plate precisa ser posicionado (absolute): sem isso, o SVG
            estático pintava ABAIXO do canvas 3D (também absoluto, com
            fundo opaco) e os títulos/placas sumiam atrás dele. */}
        <div style={{ position: 'absolute', inset: 0 }}>
          <Note7SetPlate beat={beat} localFrame={localFrame} progress={progress} env3D={env3DElement !== null} />
        </div>
        {phone3DConfig && !phone3DConfig.front && (
          <Note7Phone3D frame={absoluteFrame} progress={progress} {...phone3DConfig} />
        )}
        <div style={{ ...characterStyle, transform: `translateY(${jumpY}px)` }}>
          <StickmanCharacter
            frame={beat.startFrame + localFrame}
            expression={beat.expression}
            pose={beat.pose}
            costume={isEndCard ? 'bare' : 'office'}
            withBriefcase={withBriefcase}
          />
        </div>
        {phone3DConfig?.front && (
          <Note7Phone3D frame={absoluteFrame} progress={progress} {...phone3DConfig} />
        )}
        {(beat.fire || beat.boxes || beat.bannedSign) && beat.set !== 'airport' && (
          <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: 'absolute', left: 0, top: 0 }}>
            {beat.fire && beat.set !== 'pocket' && beat.set !== 'battery' && <FireOverlay frame={beat.startFrame + localFrame} />}
            {beat.boxes && beat.set !== 'boxes' && <BoxesOverlay />}
            {beat.bannedSign && <BannedSignOverlay />}
          </svg>
        )}
        {isEndCard && (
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

      {isEndCard && (
        <>
          <div
            style={{
              position: 'absolute',
              left: 160,
              top: 1200,
              width: 760,
              textAlign: 'center',
              color: '#FFFFFF',
              fontSize: 56,
              fontWeight: 900,
              letterSpacing: 2,
              textShadow: '0 4px 0 rgba(0,0,0,0.35)',
              opacity: buttonProgress,
            }}
          >
            vetor.blog
          </div>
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
            <path d="M12 2a6 6 0 0 0-6 6v3l-2 3h16l-2-3V8a6 6 0 0 0-6-6z" fill="#FFFFFF" />
            <circle cx={12} cy={19} r={2.5} fill="#FFFFFF" />
          </svg>
          <span style={{ color: '#FFFFFF', fontSize: 64, fontWeight: 900, letterSpacing: 2 }}>
            {CTA_BUTTON_TEXT}
          </span>
          </div>
        </>
      )}

      {/* Legenda: palavras da página TikTok (tempos medidos). No beat de
          silêncio (36), título de tela em vez de legenda falada. */}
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
        {beat.silent ? (
          <span
            style={{
              color: CAPTION_STYLE.fill,
              fontSize: 110,
              fontWeight: CAPTION_STYLE.fontWeight,
              textTransform: CAPTION_STYLE.textTransform,
              WebkitTextStroke: `${CAPTION_STYLE.strokeWidthPx / 2}px ${CAPTION_STYLE.outline}`,
              paintOrder: 'stroke fill',
              letterSpacing: 6,
            }}
          >
            A VIRADA
          </span>
        ) : page ? (
          page.tokens.map((token, index) => {
            const isKeyword = keywordWords.has(token.text);
            const isActive = index === effectiveActive;
            return (
              <span
                key={`${beat.id}-${index}-${token.text}`}
                style={{
                  color: isActive || isKeyword ? CAPTION_STYLE.activeFill : CAPTION_STYLE.fill,
                  fontSize: captionFontSizePx,
                  fontWeight: CAPTION_STYLE.fontWeight,
                  textTransform: CAPTION_STYLE.textTransform,
                  WebkitTextStroke: `${CAPTION_STYLE.strokeWidthPx / 2}px ${CAPTION_STYLE.outline}`,
                  paintOrder: 'stroke fill',
                  marginRight: 18,
                }}
              >
                {token.text}
              </span>
            );
          })
        ) : (
          beat.caption.words.map((word, index) => (
            <span
              key={`${beat.id}-${word}`}
              style={{
                color: beat.caption.keywordIndexes.includes(index) ? CAPTION_STYLE.activeFill : CAPTION_STYLE.fill,
                fontSize: captionFontSizePx,
                fontWeight: CAPTION_STYLE.fontWeight,
                textTransform: CAPTION_STYLE.textTransform,
                WebkitTextStroke: `${CAPTION_STYLE.strokeWidthPx / 2}px ${CAPTION_STYLE.outline}`,
                paintOrder: 'stroke fill',
                marginRight: 18,
              }}
            >
              {word}
            </span>
          ))
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Render clássico por frame (fallback sem TransitionSeries)
// ---------------------------------------------------------------------------

/** Wrapper para TransitionSeries.Sequence: o frame local vem do Remotion. */
export function Note7BeatSceneWithFrame({ beat }: { beat: Note7Beat }): ReactElement {
  const localFrame = useCurrentFrame();
  return <Note7BeatScene beat={beat} localFrame={localFrame} />;
}

export function Note7Scene({ frame }: { frame: number }): ReactElement {
  const beat = getNote7BeatForFrame(frame);
  const localFrame = Math.min(44, Math.max(0, frame - beat.startFrame));
  return <Note7BeatScene beat={beat} localFrame={localFrame} />;
}

export { NOTE7_BEATS, NOTE7_TOTAL_FRAMES, getNote7BeatForFrame };
export type { Note7SetId };
