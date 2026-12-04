// Vetor Stickman Library — Investigadora (personagem 2D, SVG, Remotion).
// Determinístico: tudo deriva de `frame`, `expression` e `pose`.
// O componente NÃO importa o Remotion: no Vetor, passe `useCurrentFrame()`
// como `frame`. viewBox 400x800 em pé; 800x400 deitada (sleeping).
//
// Identidade visual (folhas de referência em personagem-investigativo/):
// cabeça redonda branca com boca visível, rabo de cavalo preto, brinco
// dourado, chapéu vermelho de abas largas, sobretudo vermelho com cinto,
// luvas/mãos pretas, pernas pretas tipo stickman.
// Pescoço branco ligando cabeça e tronco em TODAS as poses (lição do v3).

import type { ReactElement } from 'react';
import type { InvestigadoraExpressionId, InvestigadoraPoseId } from './investigadora';
import {
  INVESTIGADORA_SPEC,
  getInvestigadoraExpression,
  getInvestigadoraPose,
} from './investigadora';

export interface InvestigadoraCharacterProps {
  frame: number;
  expression: InvestigadoraExpressionId;
  pose: InvestigadoraPoseId;
}

const ARM_UPPER = 72;
const ARM_FOREARM = 66;
const LEG_THIGH = 96;
const LEG_SHIN = 96;

function polar(cx: number, cy: number, angleDeg: number, length: number): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: cx + length * Math.sin(rad), y: cy + length * Math.cos(rad) };
}

function twoSegment(
  origin: { x: number; y: number },
  angle1: number,
  len1: number,
  bendDeg: number,
  len2: number,
): { mid: { x: number; y: number }; end: { x: number; y: number } } {
  const mid = polar(origin.x, origin.y, angle1, len1);
  const end = polar(mid.x, mid.y, angle1 + bendDeg, len2);
  return { mid, end };
}

export function InvestigadoraCharacter({
  frame,
  expression,
  pose,
}: InvestigadoraCharacterProps): ReactElement {
  const expr = getInvestigadoraExpression(expression);
  const poseSpec = getInvestigadoraPose(pose);
  const spec = INVESTIGADORA_SPEC;
  const facingSign = poseSpec.facing === 'left' ? -1 : 1;

  // ---- Ciclos (mesma matemática biomecânica do v3). ----
  const isWalking = pose === 'walking';
  const isRunning = pose === 'running';
  const walkPhase = isWalking ? frame * ((2 * Math.PI) / 36) : 0;
  const runPhase = isRunning ? frame * ((2 * Math.PI) / 24) : 0;
  const cyclePhase = isWalking ? walkPhase : runPhase;
  const isCycling = isWalking || isRunning;
  const swingDeg = isWalking ? 26 : 38;
  const kneeMax = isWalking ? 52 : 70;
  const thighAngleL = isCycling
    ? swingDeg * Math.sin(cyclePhase)
    : poseSpec.leftLegDeg * facingSign;
  const thighAngleR = isCycling
    ? swingDeg * Math.sin(cyclePhase + Math.PI)
    : poseSpec.rightLegDeg * facingSign;
  const kneeFlexL = isCycling
    ? kneeMax * Math.max(0, Math.cos(cyclePhase))
    : poseSpec.leftKneeDeg;
  const kneeFlexR = isCycling
    ? kneeMax * Math.max(0, Math.cos(cyclePhase + Math.PI))
    : poseSpec.rightKneeDeg;
  const armSwing = isWalking ? 22 : 30;
  const armAngleL = isCycling
    ? poseSpec.leftArmDeg + armSwing * Math.sin(cyclePhase + Math.PI)
    : poseSpec.leftArmDeg * facingSign;
  const armAngleR = isCycling
    ? poseSpec.rightArmDeg + armSwing * Math.sin(cyclePhase)
    : poseSpec.rightArmDeg * facingSign;
  const elbowAngleL = isCycling ? (isRunning ? 55 : 12) : poseSpec.leftElbowDeg;
  const elbowAngleR = isCycling ? (isRunning ? 55 : 18) : poseSpec.rightElbowDeg;
  const legReach = (thighDeg: number, flexDeg: number): number =>
    LEG_THIGH * Math.cos((thighDeg * Math.PI) / 180) +
    LEG_SHIN * Math.cos(((thighDeg - flexDeg) * Math.PI) / 180);
  const bodyDy = isCycling
    ? 662 - Math.max(legReach(thighAngleL, kneeFlexL), legReach(thighAngleR, kneeFlexR)) - 470
    : 0;
  // Rabo de cavalo: balança com o passo; na corrida voa para trás.
  const ponySway = isRunning ? 34 : isWalking ? 12 * Math.sin(cyclePhase + Math.PI) : 0;
  const torsoLeanDeg =
    poseSpec.torsoLeanDeg + (isCycling ? 3 * Math.sin(cyclePhase) : 0);

  const headCx = spec.headCenter.x;
  const headCy = spec.headCenter.y;
  const eyeY = headCy - 8;
  const eyeRx = 20;
  const eyeRy = 26;

  const renderEye = (cx: number, isLeft: boolean): ReactElement => {
    const eye = isLeft ? expr.eyeLeft : expr.eyeRight;
    if (eye.open <= 0.02) {
      return (
        <path
          key={isLeft ? 'eye-l' : 'eye-r'}
          d={`M ${cx - 18} ${eyeY + 4} Q ${cx} ${eyeY + 18} ${cx + 18} ${eyeY + 4}`}
          fill="none"
          stroke={spec.outline}
          strokeWidth={5}
          strokeLinecap="round"
        />
      );
    }
    const ry = eyeRy * Math.max(0.15, eye.open);
    const outerX = isLeft ? cx - eyeRx : cx + eyeRx;
    return (
      <g key={isLeft ? 'eye-l' : 'eye-r'}>
        <ellipse cx={cx} cy={eyeY} rx={eyeRx} ry={ry} fill="#FFFFFF" stroke={spec.outline} strokeWidth={4} />
        <circle cx={cx} cy={eyeY + eye.pupilDy} r={8} fill={spec.outline} />
        <circle cx={cx - 3} cy={eyeY + eye.pupilDy - 3} r={2.5} fill="#FFFFFF" />
        {/* Cílios: dois tracinhos no canto externo, como nas folhas. */}
        <g stroke={spec.outline} strokeWidth={4} strokeLinecap="round">
          <line x1={outerX} y1={eyeY - ry + 2} x2={outerX + (isLeft ? -8 : 8)} y2={eyeY - ry - 8} />
          <line x1={outerX - (isLeft ? 2 : -2)} y1={eyeY - ry + 10} x2={outerX + (isLeft ? -10 : 10)} y2={eyeY - ry + 2} />
        </g>
        {eye.eyelidCover > 0.05 && (
          <g>
            <rect x={cx - eyeRx - 2} y={eyeY - ry - 2} width={eyeRx * 2 + 4} height={ry * 2 * eye.eyelidCover} fill={spec.headFill} />
            <line x1={cx - eyeRx} x2={cx + eyeRx} y1={eyeY - ry + ry * 2 * eye.eyelidCover} y2={eyeY - ry + ry * 2 * eye.eyelidCover} stroke={spec.outline} strokeWidth={4} strokeLinecap="round" />
          </g>
        )}
        {eye.eyeBags && (
          <ellipse cx={cx} cy={eyeY + ry + 9} rx={15} ry={7} fill="#D5DDE2" opacity={0.85} />
        )}
      </g>
    );
  };

  const renderBrow = (cx: number, isLeft: boolean): ReactElement => {
    const innerX = isLeft ? cx + 16 : cx - 16;
    const lift = expr.browInnerRaise * 8;
    return (
      <path
        key={isLeft ? 'brow-l' : 'brow-r'}
        d={`M ${cx - 20} ${eyeY - 44} Q ${cx} ${eyeY - 52 - lift} ${innerX} ${eyeY - 42 - lift}`}
        fill="none"
        stroke={spec.outline}
        strokeWidth={5}
        strokeLinecap="round"
        transform={`rotate(${expr.browAngleDeg} ${cx} ${eyeY - 44})`}
      />
    );
  };

  const renderMouth = (): ReactElement => {
    const mouthY = headCy + 58;
    switch (expr.mouth) {
      case 'bigSmile':
        // Sorriso largo em meia-lua (não um "o" redondo): na v1 da folha
        // a elipse cheia lia como bocejo/grito, não como alegria.
        return (
          <g>
            <path d={`M ${headCx - 34} ${mouthY - 8} Q ${headCx} ${mouthY + 30} ${headCx + 34} ${mouthY - 8} Q ${headCx} ${mouthY + 10} ${headCx - 34} ${mouthY - 8}`} fill="#7A1F1F" stroke={spec.outline} strokeWidth={4} strokeLinejoin="round" />
            {expr.tongue && <ellipse cx={headCx} cy={mouthY + 12} rx={14} ry={8} fill="#E58A8A" />}
          </g>
        );
      case 'yawn':
        return (
          <g>
            <ellipse cx={headCx} cy={mouthY} rx={24} ry={expr.mouthOpenPx} fill="#7A1F1F" stroke={spec.outline} strokeWidth={4} />
            {expr.tongue && <ellipse cx={headCx} cy={mouthY + 12} rx={13} ry={9} fill="#E58A8A" />}
          </g>
        );
      case 'openO':
        return (
          <ellipse cx={headCx} cy={mouthY} rx={16} ry={expr.mouthOpenPx} fill="#5A1F1F" stroke={spec.outline} strokeWidth={4} />
        );
      case 'smile':
        return (
          <path d={`M ${headCx - 26} ${mouthY - 6} Q ${headCx} ${mouthY + 20} ${headCx + 26} ${mouthY - 6}`} fill="none" stroke={spec.outline} strokeWidth={6} strokeLinecap="round" />
        );
      case 'smirk':
        return (
          <path d={`M ${headCx - 22} ${mouthY + 2} Q ${headCx + 4} ${mouthY + 16} ${headCx + 28} ${mouthY - 8}`} fill="none" stroke={spec.outline} strokeWidth={6} strokeLinecap="round" />
        );
      case 'small':
        return (
          <path d={`M ${headCx - 9} ${mouthY} Q ${headCx} ${mouthY + 5} ${headCx + 9} ${mouthY}`} fill="none" stroke={spec.outline} strokeWidth={5} strokeLinecap="round" />
        );
      case 'flat':
        return (
          <line x1={headCx - 20} x2={headCx + 20} y1={mouthY} y2={mouthY} stroke={spec.outline} strokeWidth={5} strokeLinecap="round" />
        );
      case 'downturned':
      default:
        return (
          <path d={`M ${headCx - 24} ${mouthY + 8} Q ${headCx} ${mouthY - 8} ${headCx + 24} ${mouthY + 8}`} fill="none" stroke={spec.outline} strokeWidth={6} strokeLinecap="round" />
        );
    }
  };

  // Rabo de cavalo: nasce atrás da cabeça (lado esquerdo), desce em curva.
  const renderPonytail = (): ReactElement => {
    if (isRunning) {
      return (
        <path
          d={`M 118 108 Q 40 120 ${18 + ponySway} ${150 + ponySway * 0.4} Q 60 168 116 150`}
          fill={spec.hair}
          stroke={spec.outline}
          strokeWidth={4}
          strokeLinejoin="round"
        />
      );
    }
    return (
      <path
        d={`M 122 100 Q ${30 + ponySway} 150 ${48 + ponySway} 300 Q ${54 + ponySway} 345 ${96 + ponySway} 322 Q ${108 + ponySway} 200 134 126 Z`}
        fill={spec.hair}
        stroke={spec.outline}
        strokeWidth={4}
        strokeLinejoin="round"
      />
    );
  };

  const renderHat = (): ReactElement => (
    <g>
      {/* Copa trapezoidal + faixa vinho + aba larga (rx 185). */}
      <path d="M 124 78 L 140 6 Q 200 -10 260 6 L 276 78 Z" fill={spec.coat} stroke={spec.outline} strokeWidth={5} strokeLinejoin="round" />
      <path d="M 126 52 L 274 52 L 276 78 L 124 78 Z" fill={spec.coatDark} stroke={spec.outline} strokeWidth={4} />
      <ellipse cx={headCx} cy={78} rx={185} ry={26} fill={spec.coat} stroke={spec.outline} strokeWidth={5} />
      <path d="M 30 74 Q 200 96 370 74" fill="none" stroke={spec.coatDark} strokeWidth={4} opacity={0.6} />
    </g>
  );

  const renderFace = (): ReactElement => (
    <g transform={`rotate(${poseSpec.headTiltDeg} ${headCx} ${headCy})`}>
      <circle cx={headCx} cy={headCy} r={spec.headRadius} fill={spec.headFill} stroke={spec.outline} strokeWidth={spec.outlineWidthPx} />
      <clipPath id="investigadora-head-clip">
        <circle cx={headCx} cy={headCy} r={spec.headRadius - 4} />
      </clipPath>
      <circle cx={headCx + 44} cy={headCy} r={84} fill={spec.headShade} opacity={0.55} clipPath="url(#investigadora-head-clip)" />
      {renderEye(headCx - 38, true)}
      {renderEye(headCx + 38, false)}
      {renderBrow(headCx - 38, true)}
      {renderBrow(headCx + 38, false)}
      {renderMouth()}
      {/* Brinco dourado na orelha esquerda. */}
      <circle cx={headCx - 96} cy={headCy + 56} r={9} fill={spec.gold} stroke={spec.outline} strokeWidth={3} />
      {expr.tear && (
        <path d="M 162 182 Q 154 196 162 202 Q 170 196 162 182" fill="#7FB8D9" stroke="#4A8FC2" strokeWidth={2} />
      )}
      {renderHat()}
    </g>
  );

  // Pescoço (v3): topo DENTRO da cabeça, sem traço superior — funde com o
  // rosto; só as laterais têm contorno. Gola vermelha do sobretudo por cima.
  const renderNeck = (): ReactElement => (
    <g>
      <rect x={headCx - 24} y={headCy + 82} width={48} height={54} fill={spec.headFill} />
      <line x1={headCx - 24} y1={headCy + 96} x2={headCx - 24} y2={headCy + 132} stroke={spec.outline} strokeWidth={5} strokeLinecap="round" />
      <line x1={headCx + 24} y1={headCy + 96} x2={headCx + 24} y2={headCy + 132} stroke={spec.outline} strokeWidth={5} strokeLinecap="round" />
      <g fill={spec.coat} stroke={spec.outline} strokeWidth={4} strokeLinejoin="round">
        <path d="M 176 292 L 148 276 L 198 276 Z" />
        <path d="M 224 292 L 252 276 L 202 276 Z" />
      </g>
    </g>
  );

  const renderGlove = (x: number, y: number, thumbsUp: boolean): ReactElement => (
    <g>
      <circle cx={x} cy={y} r={17} fill={spec.glove} stroke={spec.outline} strokeWidth={4} />
      {thumbsUp ? (
        <g>
          <ellipse cx={x} cy={y + 6} rx={18} ry={21} fill={spec.glove} stroke={spec.outline} strokeWidth={4} />
          <path d={`M ${x - 2} ${y - 8} Q ${x - 6} ${y - 42} ${x + 8} ${y - 42} Q ${x + 16} ${y - 42} ${x + 14} ${y - 12}`} fill={spec.glove} stroke={spec.outline} strokeWidth={4} strokeLinecap="round" />
        </g>
      ) : (
        <g stroke="#3A3A3A" strokeWidth={3} strokeLinecap="round">
          <line x1={x - 9} y1={y + 10} x2={x - 11} y2={y + 24} />
          <line x1={x - 1} y1={y + 12} x2={x - 2} y2={y + 26} />
          <line x1={x + 7} y1={y + 11} x2={x + 9} y2={y + 24} />
        </g>
      )}
    </g>
  );

  const renderMagnifier = (x: number, y: number): ReactElement => (
    <g transform={`translate(${x} ${y}) rotate(-28)`}>
      <circle r={42} fill="#BFE3EA" fillOpacity={0.55} stroke={spec.gold} strokeWidth={9} />
      <circle r={32} fill="none" stroke="#FFFFFF" strokeWidth={4} opacity={0.7} />
      <line x1={28} y1={30} x2={62} y2={72} stroke={spec.outline} strokeWidth={13} strokeLinecap="round" />
    </g>
  );

  // ---- Variante deitada (dormindo): viewBox largo, corpo na horizontal. ----
  // Layout refeito: a v1 usava o mesmo transform do stickman original
  // (translate + rotate -78°), mas o chapéu de abas largas (rx 185) saía
  // do quadro cortado. Aqui a cabeça é escalada (0,62) e centralizada em
  // (170,190) com transform composto; travesseiro, pescoço, sobretudo e
  // cobertor estão alinhados na mesma linha horizontal.
  if (poseSpec.lying) {
    return (
      <svg viewBox="0 0 800 400" width="100%" height="100%">
        <ellipse cx={400} cy={372} rx={300} ry={16} fill="#000000" opacity={0.12} />
        {/* Travesseiro azul sob a cabeça. */}
        <rect x={60} y={130} width={220} height={120} rx={30} fill="#7FA8C9" stroke="#5A7FA0" strokeWidth={4} />
        <g transform="translate(170 190) rotate(-78) scale(0.62) translate(-200 -150)">{renderFace()}</g>
        {/* Pescoço deitado: ponte branca entre cabeça e sobretudo. */}
        <rect x={225} y={168} width={70} height={52} fill={spec.headFill} />
        {/* Sobretudo deitado + cobertor sobre as pernas. */}
        <rect x={280} y={165} width={280} height={70} rx={18} fill={spec.coat} stroke={spec.outline} strokeWidth={4} />
        <rect x={300} y={180} width={30} height={28} fill="none" stroke={spec.coatDark} strokeWidth={3} />
        <rect x={480} y={190} width={280} height={140} rx={24} fill="#5A7FA0" stroke="#3E5A78" strokeWidth={4} />
        <text x={620} y={110} fontSize={44} fontWeight="bold" fill={spec.outline} fontFamily="sans-serif">Z</text>
        <text x={670} y={80} fontSize={34} fontWeight="bold" fill={spec.outline} fontFamily="sans-serif">z</text>
        <text x={710} y={56} fontSize={26} fontWeight="bold" fill={spec.outline} fontFamily="sans-serif">z</text>
      </svg>
    );
  }

  // ---- Variante sentada (digitando no laptop). ----
  // Refeita: a v1 desenhava o casaco até y 478 cobrindo as coxas e a mesa
  // com o laptop atrás das pernas — ela lia como "em pé, encostada na
  // cadeira". Aqui o casaco termina em y 400 (as coxas aparecem abaixo
  // dele), as pernas são desenhadas DEPOIS do tronco (visíveis) e não há
  // mesa/laptop no componente — o laptop fica na cena (como no stickman
  // original). As mãos vão para a frente, na altura do teclado.
  if (poseSpec.seated) {
    return (
      <svg viewBox="0 0 400 800" width="100%" height="100%">
        <ellipse cx={230} cy={742} rx={150} ry={18} fill="#000000" opacity={0.12} />
        {/* Cadeira giratória, assento sob o quadril. */}
        <g>
          <rect x={290} y={300} width={80} height={190} rx={34} fill="#5A6B70" stroke="#3E4A4F" strokeWidth={4} />
          <rect x={180} y={462} width={190} height={46} rx={22} fill="#5A6B70" stroke="#3E4A4F" strokeWidth={4} />
          <rect x={262} y={508} width={26} height={150} fill="#46545A" />
          <g stroke="#46545A" strokeWidth={14} strokeLinecap="round">
            <line x1={275} y1={658} x2={192} y2={716} />
            <line x1={275} y1={658} x2={358} y2={716} />
          </g>
        </g>
        {/* Tronco curto: sobretudo vermelho até y 400, gola, cinto, botões. */}
        <g transform={`rotate(${poseSpec.torsoLeanDeg} 200 340)`}>
          <path d="M 148 272 L 258 272 L 262 400 L 144 400 Z" fill={spec.coat} stroke={spec.outline} strokeWidth={4} />
          <path d="M 148 272 L 112 330 L 148 352 L 168 300 Z" fill={spec.coat} stroke={spec.outline} strokeWidth={4} />
          <path d="M 258 272 L 292 330 L 258 352 L 240 300 Z" fill={spec.coat} stroke={spec.outline} strokeWidth={4} />
          <path d="M 184 272 L 203 300 L 222 272" fill={spec.coat} stroke={spec.outline} strokeWidth={4} />
          <rect x={144} y={356} width={118} height={26} fill={spec.belt} stroke={spec.outline} strokeWidth={3} />
          <rect x={192} y={360} width={20} height={18} fill="none" stroke={spec.gold} strokeWidth={3} />
          <circle cx={203} cy={320} r={4} fill={spec.coatDark} />
        </g>
        {/* Pernas sentadas (depois do tronco, para ficarem visíveis):
            coxa horizontal para a esquerda, canela vertical, pé no chão. */}
        <g stroke={spec.trousers} strokeWidth={28} strokeLinecap="round" fill="none">
          <line x1={200} y1={400} x2={96} y2={430} />
          <line x1={96} y1={430} x2={92} y2={700} />
          <line x1={220} y1={400} x2={128} y2={440} />
          <line x1={128} y1={440} x2={124} y2={708} />
        </g>
        <g fill="#000000">
          <ellipse cx={104} cy={712} rx={26} ry={13} />
          <ellipse cx={136} cy={720} rx={26} ry={13} />
        </g>
        {/* Braços para a frente, mãos na altura do teclado. */}
        <g stroke={spec.coatDark} strokeWidth={36} strokeLinecap="round" fill="none">
          <line x1={158} y1={296} x2={100} y2={390} />
          <line x1={100} y1={390} x2={40} y2={480} />
          <line x1={244} y1={296} x2={140} y2={400} />
          <line x1={140} y1={400} x2={80} y2={495} />
        </g>
        <g stroke={spec.coat} strokeWidth={30} strokeLinecap="round" fill="none">
          <line x1={158} y1={296} x2={100} y2={390} />
          <line x1={100} y1={390} x2={40} y2={480} />
          <line x1={244} y1={296} x2={140} y2={400} />
          <line x1={140} y1={400} x2={80} y2={495} />
        </g>
        {renderGlove(38, 484, false)}
        {renderGlove(78, 499, false)}
        {renderFace()}
        {renderNeck()}
      </svg>
    );
  }

  // ---- Variante em pé. ----
  const hip = { x: 200, y: 470 };
  const shoulderL = { x: 158, y: 292 };
  const shoulderR = { x: 242, y: 292 };
  const armL = twoSegment(shoulderL, armAngleL, ARM_UPPER, elbowAngleL, ARM_FOREARM);
  const armR = twoSegment(shoulderR, armAngleR, ARM_UPPER, elbowAngleR, ARM_FOREARM);
  const legL = twoSegment(hip, thighAngleL, LEG_THIGH, isCycling ? -kneeFlexL : poseSpec.leftKneeDeg, LEG_SHIN);
  const legR = twoSegment(hip, thighAngleR, LEG_THIGH, isCycling ? -kneeFlexR : poseSpec.rightKneeDeg, LEG_SHIN);
  // Braço direito explícito (pensando / café / telefone): em vista frontal
  // os ângulos do twoSegment escondem a mão atrás da cabeça ou a jogam
  // sobre o rosto. Aqui a mão vai ao queixo (232,238), à boca (222,246)
  // ou à orelha (292,188), com o cotovelo visível ao lado do corpo.
  const specialRightArm =
    pose === 'thinking'
      ? { mid: { x: 300, y: 344 }, end: { x: 268, y: 272 } }
      : pose === 'drinkingCoffee'
        ? { mid: { x: 296, y: 344 }, end: { x: 252, y: 262 } }
        : pose === 'onPhone'
          ? { mid: { x: 300, y: 280 }, end: { x: 308, y: 200 } }
          : null;
  const armREnd = specialRightArm ?? armR;
  const coatFlare = isRunning ? 22 * Math.sin(runPhase) : isWalking ? 6 * Math.sin(walkPhase) : 0;

  return (
    <svg viewBox="0 0 400 800" width="100%" height="100%">
      <ellipse cx={200} cy={pose === 'celebrating' ? 700 : 682} rx={pose === 'celebrating' ? 70 : 112} ry={16} fill="#000000" opacity={pose === 'celebrating' ? 0.1 : 0.15} />
      <g transform={`translate(0 ${bodyDy})`}>
        {renderPonytail()}
        {/* Pernas. */}
        <g stroke={spec.trousers} strokeWidth={26} strokeLinecap="round" fill="none">
          <line x1={hip.x} y1={hip.y} x2={legL.mid.x} y2={legL.mid.y} />
          <line x1={legL.mid.x} y1={legL.mid.y} x2={legL.end.x} y2={legL.end.y} />
          <line x1={hip.x} y1={hip.y} x2={legR.mid.x} y2={legR.mid.y} />
          <line x1={legR.mid.x} y1={legR.mid.y} x2={legR.end.x} y2={legR.end.y} />
        </g>
        <g fill="#000000">
          <ellipse cx={legL.end.x + 14} cy={legL.end.y + 4} rx={24} ry={12} />
          <ellipse cx={legR.end.x + 14} cy={legR.end.y + 4} rx={24} ry={12} />
        </g>
        {/* Sobretudo voando para trás na corrida. */}
        {isRunning && (
          <path d={`M 140 520 L ${52 - coatFlare} ${596 + coatFlare * 0.4} L 150 566 Z`} fill={spec.coat} stroke={spec.outline} strokeWidth={4} strokeLinejoin="round" />
        )}
        {/* Tronco: sobretudo com gola, botões, bolsos e cinto. */}
        <g transform={`rotate(${torsoLeanDeg} 200 370)`}>
          <path d="M 138 282 L 262 282 L 272 560 L 128 560 Z" fill={spec.coat} stroke={spec.outline} strokeWidth={4} />
          <path d="M 138 282 L 102 340 L 138 362 L 158 300 Z" fill={spec.coat} stroke={spec.outline} strokeWidth={4} />
          <path d="M 262 282 L 298 340 L 262 362 L 242 300 Z" fill={spec.coat} stroke={spec.outline} strokeWidth={4} />
          <path d="M 182 282 L 200 306 L 218 282" fill={spec.coat} stroke={spec.outline} strokeWidth={4} />
          <rect x={128} y={452} width={144} height={30} fill={spec.belt} stroke={spec.outline} strokeWidth={3} />
          <rect x={188} y={456} width={24} height={22} fill="none" stroke={spec.gold} strokeWidth={3} />
          <rect x={140} y={492} width={34} height={26} fill="none" stroke={spec.coatDark} strokeWidth={3} />
          <rect x={226} y={492} width={34} height={26} fill="none" stroke={spec.coatDark} strokeWidth={3} />
          <circle cx={200} cy={340} r={4} fill={spec.coatDark} />
          <circle cx={200} cy={384} r={4} fill={spec.coatDark} />
          <circle cx={200} cy={424} r={4} fill={spec.coatDark} />
        </g>
        {/* Braços: mangas vermelhas + luvas pretas. A manga é desenhada
            duas vezes (contorno vinho + vermelho): manga vermelha sobre
            sobretudo vermelho some sem o contorno. */}
        <g stroke={spec.coatDark} strokeWidth={38} strokeLinecap="round" fill="none">
          <line x1={shoulderL.x} y1={shoulderL.y} x2={armL.mid.x} y2={armL.mid.y} />
          <line x1={armL.mid.x} y1={armL.mid.y} x2={armL.end.x} y2={armL.end.y} />
          <line x1={shoulderR.x} y1={shoulderR.y} x2={armREnd.mid.x} y2={armREnd.mid.y} />
          <line x1={armREnd.mid.x} y1={armREnd.mid.y} x2={armREnd.end.x} y2={armREnd.end.y} />
        </g>
        <g stroke={spec.coat} strokeWidth={32} strokeLinecap="round" fill="none">
          <line x1={shoulderL.x} y1={shoulderL.y} x2={armL.mid.x} y2={armL.mid.y} />
          <line x1={armL.mid.x} y1={armL.mid.y} x2={armL.end.x} y2={armL.end.y} />
          <line x1={shoulderR.x} y1={shoulderR.y} x2={armREnd.mid.x} y2={armREnd.mid.y} />
          <line x1={armREnd.mid.x} y1={armREnd.mid.y} x2={armREnd.end.x} y2={armREnd.end.y} />
        </g>
        {renderGlove(armL.end.x, armL.end.y, false)}
        {renderGlove(armREnd.end.x, armREnd.end.y, poseSpec.thumbsUp)}
        {/* Adereços na mão direita / nas mãos. */}
        {poseSpec.withMagnifier && renderMagnifier(armREnd.end.x - 30, armREnd.end.y + 12)}
        {poseSpec.withCoffee && (
          <g transform={`translate(${armREnd.end.x} ${armREnd.end.y})`}>
            <rect x={-16} y={-14} width={34} height={40} rx={6} fill="#D9B98A" stroke={spec.outline} strokeWidth={4} />
            <ellipse cx={1} cy={-14} rx={17} ry={6} fill="#6B4226" stroke={spec.outline} strokeWidth={3} />
            <path d="M -8 -34 Q -14 -46 -8 -56 M 4 -34 Q 10 -46 4 -56" fill="none" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" opacity={0.8} />
          </g>
        )}
        {poseSpec.withPhone && (
          <rect x={armREnd.end.x - 14} y={armREnd.end.y - 30} width={28} height={56} rx={10} fill="#222222" stroke={spec.outline} strokeWidth={3} transform={`rotate(-18 ${armREnd.end.x} ${armREnd.end.y})`} />
        )}
        {poseSpec.withNewspaper && (
          <g>
            <rect x={122} y={392} width={156} height={118} rx={4} fill="#F4F6F2" stroke={spec.outline} strokeWidth={4} />
            <line x1={200} y1={392} x2={200} y2={510} stroke={spec.outline} strokeWidth={3} />
            <g stroke="#9AA5A0" strokeWidth={3}>
              <line x1={132} y1={410} x2={190} y2={410} />
              <line x1={132} y1={424} x2={190} y2={424} />
              <line x1={132} y1={438} x2={190} y2={438} />
              <line x1={210} y1={410} x2={268} y2={410} />
              <line x1={210} y1={424} x2={268} y2={424} />
              <line x1={210} y1={438} x2={268} y2={438} />
            </g>
            <rect x={132} y={452} width={50} height={44} fill="#C7DDE8" stroke="#9AA5A0" strokeWidth={2} />
            <rect x={218} y={452} width={50} height={44} fill="#C7DDE8" stroke="#9AA5A0" strokeWidth={2} />
          </g>
        )}
        {renderFace()}
        {renderNeck()}
      </g>
    </svg>
  );
}
