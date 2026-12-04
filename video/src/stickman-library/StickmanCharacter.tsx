// Vetor Stickman Library — personagem 2D (SVG) para Remotion.
// Determinístico: tudo deriva de `frame`, `expression` e `pose`.
// O componente NÃO importa o Remotion: no Vetor, passe `useCurrentFrame()`
// como `frame`. Assim a biblioteca valida com `tsc` sem depender do
// node_modules do Vetor e o render continua idêntico a cada execução.
//
// viewBox: 400x800 em pé; 800x400 deitado (pose.lying).

import type { ReactElement } from 'react';
import type { CostumeId, ExpressionId, PoseId } from './types';
import { CHARACTER_SPEC, getExpression, getPose } from './character';

export interface StickmanCharacterProps {
  frame: number;
  expression: ExpressionId;
  pose: PoseId;
  costume?: CostumeId;
  /** Desenha a pasta na mão direita (saída, caminhada, quarto). */
  withBriefcase?: boolean;
}

const ARM_UPPER = 72;
const ARM_FOREARM = 66;
const LEG_THIGH = 96;
const LEG_SHIN = 96;

function polar(
  cx: number,
  cy: number,
  angleDeg: number,
  length: number,
): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: cx + length * Math.sin(rad), y: cy + length * Math.cos(rad) };
}

/** Dois segmentos (braço/perna): origem -> cotovelo/joelho -> extremidade. */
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

export function StickmanCharacter({
  frame,
  expression,
  pose,
  costume = 'office',
  withBriefcase = false,
}: StickmanCharacterProps): ReactElement {
  const expr = getExpression(expression);
  const poseSpec = getPose(pose);
  const spec = CHARACTER_SPEC;
  const facingSign = poseSpec.facing === 'left' ? -1 : 1;
  // ---- Ciclo de caminhada v3 (pose 'walking', frames 195-300). ----
  // Na v1/v2 o "caminhar" era só `sin(frame*0.55)*10` somado ao ângulo da
  // coxa, com o joelho FIXO: as pernas balançavam como pêndulos rígidos,
  // sem dobrar, sem tirar o pé do chão — o boneco deslizava. Aqui o ciclo
  // é biomecânico, em 36 frames por passo completo (~1,2 s, ~3 ciclos na
  // cena): a coxa balança ±26°, o joelho flexiona no meio do balanço (perna
  // passando pelo corpo) e estende no contato do calcanhar, e o quadril
  // sobe/desce conforme a perna plantada (alto no meio do apoio, baixo no
  // duplo apoio). O joelho dobra a canela PARA TRÁS em relação à coxa, por
  // isso a flexão entra com sinal negativo em `twoSegment`.
  const isWalking = pose === 'walking';
  const walkPhase = isWalking ? (frame - 195) * ((2 * Math.PI) / 36) : 0;
  const walkSwingDeg = 26;
  const thighAngleL = isWalking
    ? walkSwingDeg * Math.sin(walkPhase)
    : poseSpec.leftLegDeg * facingSign;
  const thighAngleR = isWalking
    ? walkSwingDeg * Math.sin(walkPhase + Math.PI)
    : poseSpec.rightLegDeg * facingSign;
  const kneeFlexL = isWalking
    ? 52 * Math.max(0, Math.cos(walkPhase))
    : poseSpec.leftKneeDeg;
  const kneeFlexR = isWalking
    ? 52 * Math.max(0, Math.cos(walkPhase + Math.PI))
    : poseSpec.rightKneeDeg;
  // Braços em oposição às pernas: o esquerdo (livre) balança ±22°, o
  // direito (mão na pasta) balança pouco (±8°). Na v2 os braços não se
  // mexiam durante a caminhada.
  const armAngleL = isWalking
    ? poseSpec.leftArmDeg + 22 * Math.sin(walkPhase + Math.PI)
    : poseSpec.leftArmDeg * facingSign;
  const armAngleR = isWalking
    ? poseSpec.rightArmDeg + 8 * Math.sin(walkPhase)
    : poseSpec.rightArmDeg * facingSign;
  const elbowAngleL = isWalking ? 12 : poseSpec.leftElbowDeg;
  const elbowAngleR = isWalking ? 18 : poseSpec.rightElbowDeg;
  // Altura do quadril guiada pela perna plantada: o pé de apoio toca o
  // chão (y 662 no viewBox) e o pé do balanço levanta sozinho, porque a
  // canela flexionada encurta o alcance vertical da perna.
  const legReach = (thighDeg: number, flexDeg: number): number =>
    LEG_THIGH * Math.cos((thighDeg * Math.PI) / 180) +
    LEG_SHIN * Math.cos(((thighDeg - flexDeg) * Math.PI) / 180);
  const bodyDy = isWalking
    ? 662 - Math.max(legReach(thighAngleL, kneeFlexL), legReach(thighAngleR, kneeFlexR)) - 470
    : 0;

  const headCx = spec.headCenter.x;
  const headCy = spec.headCenter.y;
  const eyeY = headCy - 12;
  const eyeRx = 27;
  const eyeRy = 35;

  const renderEye = (cx: number, isLeft: boolean): ReactElement => {
    const eye = isLeft ? expr.eyeLeft : expr.eyeRight;
    if (eye.open <= 0.02) {
      // Olho fechado: linha curva.
      return (
        <path
          key={isLeft ? 'eye-l' : 'eye-r'}
          d={`M ${cx - 24} ${eyeY + 6} Q ${cx} ${eyeY + 22} ${cx + 24} ${eyeY + 6}`}
          fill="none"
          stroke={spec.outline}
          strokeWidth={5}
          strokeLinecap="round"
        />
      );
    }
    const ry = eyeRy * Math.max(0.15, eye.open);
    return (
      <g key={isLeft ? 'eye-l' : 'eye-r'}>
        <ellipse
          cx={cx}
          cy={eyeY}
          rx={eyeRx}
          ry={ry}
          fill="#FFFFFF"
          stroke={spec.outline}
          strokeWidth={4}
        />
        <circle cx={cx} cy={eyeY + eye.pupilDy} r={10} fill={spec.outline} />
        <circle cx={cx - 3} cy={eyeY + eye.pupilDy - 3} r={3} fill="#FFFFFF" />
        {eye.eyelidCover > 0.05 && (
          <g>
            <rect
              x={cx - eyeRx - 2}
              y={eyeY - ry - 2}
              width={eyeRx * 2 + 4}
              height={ry * 2 * eye.eyelidCover}
              fill={spec.headFill}
            />
            <line
              x1={cx - eyeRx}
              x2={cx + eyeRx}
              y1={eyeY - ry + ry * 2 * eye.eyelidCover}
              y2={eyeY - ry + ry * 2 * eye.eyelidCover}
              stroke={spec.outline}
              strokeWidth={4}
              strokeLinecap="round"
            />
          </g>
        )}
        {eye.eyeBags && (
          <ellipse
            cx={cx}
            cy={eyeY + ry + 10}
            rx={20}
            ry={9}
            fill="#D5DDE2"
            opacity={0.85}
          />
        )}
      </g>
    );
  };

  const renderBrow = (cx: number, isLeft: boolean): ReactElement => {
    const innerX = isLeft ? cx + 20 : cx - 20;
    const lift = expr.browInnerRaise * 10;
    return (
      <path
        key={isLeft ? 'brow-l' : 'brow-r'}
        d={`M ${cx - 26} ${eyeY - 52} Q ${cx} ${eyeY - 62 - lift} ${innerX} ${eyeY - 50 - lift}`}
        fill="none"
        stroke={spec.outline}
        strokeWidth={6}
        strokeLinecap="round"
        transform={`rotate(${expr.browAngleDeg} ${cx} ${eyeY - 52})`}
      />
    );
  };

  const renderMouth = (): ReactElement => {
    const mouthY = headCy + 58;
    switch (expr.mouth) {
      case 'openYawn':
        return (
          <g>
            <ellipse
              cx={headCx}
              cy={mouthY}
              rx={27}
              ry={expr.mouthOpenPx}
              fill="#7A1F1F"
              stroke={spec.outline}
              strokeWidth={4}
            />
            {expr.tongue && (
              <ellipse cx={headCx} cy={mouthY + 14} rx={14} ry={10} fill="#E58A8A" />
            )}
          </g>
        );
      case 'openSigh':
        return (
          <ellipse
            cx={headCx}
            cy={mouthY}
            rx={18}
            ry={Math.max(8, expr.mouthOpenPx * 0.7)}
            fill="#5A1F1F"
            stroke={spec.outline}
            strokeWidth={4}
          />
        );
      case 'smile':
        return (
          <path
            d={`M ${headCx - 28} ${mouthY - 6} Q ${headCx} ${mouthY + 22} ${headCx + 28} ${mouthY - 6}`}
            fill="none"
            stroke={spec.outline}
            strokeWidth={6}
            strokeLinecap="round"
          />
        );
      case 'small':
        return (
          <path
            d={`M ${headCx - 10} ${mouthY} Q ${headCx} ${mouthY + 6} ${headCx + 10} ${mouthY}`}
            fill="none"
            stroke={spec.outline}
            strokeWidth={5}
            strokeLinecap="round"
          />
        );
      case 'flat':
        return (
          <line
            x1={headCx - 22}
            x2={headCx + 22}
            y1={mouthY}
            y2={mouthY}
            stroke={spec.outline}
            strokeWidth={5}
            strokeLinecap="round"
          />
        );
      case 'downturned':
      default:
        return (
          <path
            d={`M ${headCx - 26} ${mouthY + 8} Q ${headCx} ${mouthY - 10} ${headCx + 26} ${mouthY + 8}`}
            fill="none"
            stroke={spec.outline}
            strokeWidth={6}
            strokeLinecap="round"
          />
        );
    }
  };

  const renderFace = (): ReactElement => (
    <g transform={`rotate(${poseSpec.headTiltDeg} ${headCx} ${headCy})`}>
      <circle
        cx={headCx}
        cy={headCy}
        r={spec.headRadius}
        fill={spec.headFill}
        stroke={spec.outline}
        strokeWidth={spec.outlineWidthPx}
      />
      <clipPath id="stickman-head-clip">
        <circle cx={headCx} cy={headCy} r={spec.headRadius - 4} />
      </clipPath>
      <circle
        cx={headCx + 48}
        cy={headCy}
        r={92}
        fill={spec.headShade}
        opacity={0.55}
        clipPath="url(#stickman-head-clip)"
      />
      {renderEye(headCx - 42, true)}
      {renderEye(headCx + 42, false)}
      {renderBrow(headCx - 42, true)}
      {renderBrow(headCx + 42, false)}
      {renderMouth()}
      {expr.sighPuff && (
        <g fill="#FFFFFF" stroke="#9AA5A0" strokeWidth={3}>
          <circle cx={headCx + 118} cy={headCy + 30} r={16} />
          <circle cx={headCx + 140} cy={headCy + 18} r={20} />
          <circle cx={headCx + 138} cy={headCy + 44} r={13} />
        </g>
      )}
    </g>
  );

  // ---- Pescoço + gola (v3). ----
  // Na v1/v2 a cabeça (círculo, base em y 260) flutuava sobre o tronco
  // (topo em y 282/272), com um vão de fundo entre o queixo e a camisa —
  // a cabeça parecia separada do corpo em todas as poses. O pescoço é um
  // retângulo branco cujo topo fica DENTRO da cabeça (y 246 < 260), sem
  // traço superior, para fundir com o branco do rosto; só as laterais têm
  // contorno, e as abas da gola (azuis) assentam sobre a camisa, ao lado
  // do pescoço. Como o círculo da cabeça é simétrico, a inclinação
  // (`headTiltDeg`) move só os traços do rosto — o pescoço continua
  // alinhado em qualquer pose. Desenhar DEPOIS do rosto: a camisa (antes)
  // cobre a base do pescoço e a cabeça (antes) cobre o topo.
  const renderNeck = (withCollar: boolean, bare: boolean): ReactElement => {
    // No end-card (stickman nu, sem camisa) o pescoço é mais estreito e a
    // barra de ombros mais fina: o pescoço largo de 56 px virava um bloco
    // branco sob o queixo. Com camisa, 56 px + abas da gola.
    const halfW = bare ? 20 : 28;
    const barY = bare ? 300 : 292;
    return (
    <g>
      {bare && (
        <line
          x1={156}
          y1={barY}
          x2={244}
          y2={barY}
          stroke={spec.outline}
          strokeWidth={8}
          strokeLinecap="round"
        />
      )}
      <rect x={headCx - halfW} y={headCy + 96} width={halfW * 2} height={56} fill={spec.headFill} />
      <line
        x1={headCx - halfW}
        y1={headCy + 112}
        x2={headCx - halfW}
        y2={headCy + 148}
        stroke={spec.outline}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <line
        x1={headCx + halfW}
        y1={headCy + 112}
        x2={headCx + halfW}
        y2={headCy + 148}
        stroke={spec.outline}
        strokeWidth={5}
        strokeLinecap="round"
      />
      {withCollar && (
        <g fill={spec.shirt} stroke={spec.outline} strokeWidth={4} strokeLinejoin="round">
          <path d="M 172 300 L 146 284 L 198 284 Z" />
          <path d="M 228 300 L 254 284 L 202 284 Z" />
        </g>
      )}
    </g>
    );
  };

  const renderGlove = (x: number, y: number, thumbsUp: boolean, fillOverride?: string): ReactElement => {
    const gloveFill = fillOverride ?? spec.glove;
    const fingerStroke = fillOverride ? '#3A3A3A' : spec.outline;
    return (
    <g>
      <ellipse
        cx={x}
        cy={y}
        rx={17}
        ry={20}
        fill={gloveFill}
        stroke={spec.outline}
        strokeWidth={4}
      />
      {thumbsUp ? (
        <g>
          {/* Punho fechado + polegar para cima, ao lado da cabeça (referência). */}
          <ellipse cx={x} cy={y + 6} rx={19} ry={22} fill={gloveFill} stroke={spec.outline} strokeWidth={4} />
          <path
            d={`M ${x - 2} ${y - 8} Q ${x - 6} ${y - 44} ${x + 8} ${y - 44} Q ${x + 16} ${y - 44} ${x + 14} ${y - 12}`}
            fill={gloveFill}
            stroke={spec.outline}
            strokeWidth={4}
            strokeLinecap="round"
          />
          <g stroke={spec.outline} strokeWidth={3} strokeLinecap="round">
            <line x1={x - 14} y1={y + 2} x2={x + 12} y2={y + 2} />
            <line x1={x - 15} y1={y + 12} x2={x + 12} y2={y + 12} />
          </g>
        </g>
      ) : (
        <g stroke={fingerStroke} strokeWidth={3} strokeLinecap="round">
          <line x1={x - 10} y1={y + 12} x2={x - 12} y2={y + 28} />
          <line x1={x - 2} y1={y + 14} x2={x - 3} y2={y + 30} />
          <line x1={x + 7} y1={y + 13} x2={x + 9} y2={y + 28} />
        </g>
      )}
    </g>
    );
  };

  // ---- Variante deitada (cama): viewBox largo, corpo na horizontal. ----
  // v2: rosto deslocado +40 px para a direita dentro do viewBox — na v1 a
  // cabeça encostava (e com o push-in saía) pela borda esquerda do quadro.
  if (poseSpec.lying) {
    const waking = pose === 'lyingWaking';
    return (
      <svg viewBox="0 0 800 400" width="100%" height="100%">
        <ellipse cx={400} cy={372} rx={300} ry={16} fill="#000000" opacity={0.12} />
        <g transform={`translate(40 0) rotate(-78 150 200)`}>{renderFace()}</g>
        {/* Pescoço deitado (v3): ponte branca entre a cabeça e o tronco — na
            v2 a cabeça só encostava num ponto na borda da camisa e parecia
            uma bola solta ao lado do corpo. Sem traço: o branco funde com
            o rosto de um lado e a camisa cobre a outra ponta. */}
        <rect x={226} y={138} width={72} height={66} fill={spec.headFill} />
        {/* Corpo deitado: camisa azul horizontal, calça estendida. */}
        <rect x={252} y={168} width={300} height={64} rx={18} fill={spec.shirt} stroke={spec.outline} strokeWidth={4} />
        {/* Abas da gola deitado, na borda da camisa, ao lado do pescoço. */}
        <g fill={spec.shirt} stroke={spec.outline} strokeWidth={3} strokeLinejoin="round">
          <path d="M 252 168 L 226 178 L 252 192 Z" />
          <path d="M 252 232 L 226 222 L 252 208 Z" />
        </g>
        {/* Gola + bolso da camisa, como na referência (deitado, de roupa). */}
        <path d="M 300 168 L 318 196 L 336 168" fill={spec.shirt} stroke={spec.outline} strokeWidth={3} />
        <rect x={430} y={182} width={34} height={28} fill="none" stroke={spec.shirtDark} strokeWidth={3} />
        {waking ? (
          <g>
            {/* Perna estendida + perna com o joelho dobrado (acordando). */}
            <rect x={540} y={196} width={200} height={40} rx={16} fill={spec.trousers} stroke={spec.outline} strokeWidth={4} />
            <path
              d="M 552 200 L 640 128 L 706 196"
              fill="none"
              stroke={spec.trousers}
              strokeWidth={52}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d="M 552 200 L 640 128 L 706 196" fill="none" stroke={spec.outline} strokeWidth={4} opacity={0.35} />
            <ellipse cx={752} cy={216} rx={22} ry={14} fill="#000000" />
            <ellipse cx={712} cy={206} rx={22} ry={14} fill="#000000" />
          </g>
        ) : (
          <g>
            <rect x={540} y={172} width={200} height={56} rx={16} fill={spec.trousers} stroke={spec.outline} strokeWidth={4} />
            <ellipse cx={752} cy={200} rx={22} ry={14} fill="#000000" />
            <ellipse cx={748} cy={228} rx={22} ry={14} fill="#000000" />
          </g>
        )}
        {/* Braço caído ao lado do corpo. */}
        <line x1={300} y1={232} x2={360} y2={300} stroke={spec.outline} strokeWidth={9} strokeLinecap="round" />
        {renderGlove(368, 310, false)}
      </svg>
    );
  }

  // ---- Variante sentada (escritório): v2, não existia na v1. ----
  // A v1 desenhava o corpo EM PÉ em todas as poses (o flag `seated` era
  // ignorado): o boneco ficava empoleirado na cadeira, com uma perna só
  // e o tronco como retângulo chapado. Aqui ele senta de verdade, de
  // perfil 3/4 virado para a mesa à esquerda: coxas na horizontal,
  // canelas verticais, pés no chão, mãos no teclado, cadeira desenhada
  // junto para o alinhamento ser garantido. viewBox 400x800, igual à
  // variante em pé, para o posicionamento na cena não mudar.
  if (poseSpec.seated) {
    const lean = poseSpec.torsoLeanDeg;
    return (
      <svg viewBox="0 0 400 800" width="100%" height="100%">
        {/* Sombra de contato no chão. */}
        <ellipse cx={230} cy={742} rx={150} ry={18} fill="#000000" opacity={0.12} />
        {/* Cadeira giratória: encosto, assento, haste e base com rodinhas. */}
        <g>
          <rect x={316} y={300} width={86} height={190} rx={34} fill="#5A6B70" stroke="#3E4A4F" strokeWidth={4} />
          <rect x={216} y={462} width={190} height={46} rx={22} fill="#5A6B70" stroke="#3E4A4F" strokeWidth={4} />
          <rect x={296} y={508} width={26} height={150} fill="#46545A" />
          <g stroke="#46545A" strokeWidth={14} strokeLinecap="round">
            <line x1={309} y1={658} x2={226} y2={716} />
            <line x1={309} y1={658} x2={392} y2={716} />
            <line x1={309} y1={658} x2={309} y2={730} />
          </g>
          <g fill="#2E3A3F">
            <circle cx={224} cy={722} r={16} />
            <circle cx={394} cy={722} r={16} />
            <circle cx={309} cy={736} r={16} />
          </g>
        </g>
        {/* Pernas sentadas: coxa horizontal para a esquerda, canela vertical. */}
        <g stroke={spec.trousers} strokeWidth={30} strokeLinecap="round" fill="none">
          <line x1={212} y1={472} x2={96} y2={486} />
          <line x1={96} y1={486} x2={92} y2={700} />
          <line x1={228} y1={480} x2={128} y2={498} />
          <line x1={128} y1={498} x2={124} y2={708} />
        </g>
        <g fill="#000000">
          <ellipse cx={104} cy={712} rx={26} ry={13} />
          <ellipse cx={136} cy={720} rx={26} ry={13} />
        </g>
        {/* Tronco: polo azul com mangas curtas, gola, bolso e botões. */}
        <g transform={`rotate(${lean} 200 370)`}>
          <path
            d="M 148 272 L 258 272 L 266 478 L 140 478 Z"
            fill={spec.shirt}
            stroke={spec.outline}
            strokeWidth={4}
          />
          {/* Mangas curtas. */}
          <path d="M 148 272 L 112 330 L 148 352 L 168 300 Z" fill={spec.shirt} stroke={spec.outline} strokeWidth={4} />
          <path d="M 258 272 L 292 330 L 258 352 L 240 300 Z" fill={spec.shirt} stroke={spec.outline} strokeWidth={4} />
          <path d="M 184 272 L 203 300 L 222 272" fill={spec.shirt} stroke={spec.outline} strokeWidth={4} />
          <rect x={224} y={326} width={30} height={36} fill="none" stroke={spec.shirtDark} strokeWidth={3} />
          <circle cx={203} cy={340} r={4} fill={spec.shirtDark} />
          <circle cx={203} cy={380} r={4} fill={spec.shirtDark} />
          <circle cx={203} cy={420} r={4} fill={spec.shirtDark} />
        </g>
        {/* Braços: dependem da pose — na v1 a variante sentada desenhava
            sempre as mãos no teclado, então no bocejo os braços cruzavam o
            peito como suspensórios. Digitando: mãos no teclado. Bocejando:
            braços caídos ao lado do corpo. Aliviado: mão direita na pasta
            no colo, esquerda caída. */}
        {pose === 'leanBackYawn' ? (
          <g>
            <g stroke={spec.outline} strokeWidth={10} strokeLinecap="round" fill="none">
              <line x1={158} y1={296} x2={146} y2={380} />
              <line x1={146} y1={380} x2={138} y2={470} />
              <line x1={244} y1={296} x2={256} y2={380} />
              <line x1={256} y1={380} x2={264} y2={470} />
            </g>
            {renderGlove(138, 476, false)}
            {renderGlove(264, 476, false)}
          </g>
        ) : pose === 'sittingRelief' ? (
          <g>
            <g stroke={spec.outline} strokeWidth={10} strokeLinecap="round" fill="none">
              <line x1={158} y1={296} x2={146} y2={380} />
              <line x1={146} y1={380} x2={138} y2={470} />
              <line x1={244} y1={296} x2={220} y2={380} />
              <line x1={220} y1={380} x2={204} y2={458} />
            </g>
            {renderGlove(138, 476, false)}
            {renderGlove(204, 464, false)}
          </g>
        ) : (
          <g>
            <g stroke={spec.outline} strokeWidth={10} strokeLinecap="round" fill="none">
              <line x1={158} y1={296} x2={104} y2={372} />
              <line x1={104} y1={372} x2={66} y2={420} />
              <line x1={244} y1={296} x2={150} y2={386} />
              <line x1={150} y1={386} x2={104} y2={438} />
            </g>
            {renderGlove(64, 424, false)}
            {renderGlove(102, 442, false)}
          </g>
        )}
        {renderFace()}
        {renderNeck(true, false)}
      </svg>
    );
  }

  // ---- Variante em pé / sentada. ----
  const hip = { x: 200, y: 470 };
  const shoulderL = { x: 158, y: 292 };
  const shoulderR = { x: 242, y: 292 };
  const armL = twoSegment(
    shoulderL,
    armAngleL,
    ARM_UPPER,
    elbowAngleL,
    ARM_FOREARM,
  );
  const armR = twoSegment(
    shoulderR,
    armAngleR,
    ARM_UPPER,
    elbowAngleR,
    ARM_FOREARM,
  );
  // Na caminhada o joelho flexiona para trás (sinal negativo); nas outras
  // poses mantém o ângulo fixo da pose.
  const legL = twoSegment(
    hip,
    thighAngleL,
    LEG_THIGH,
    isWalking ? -kneeFlexL : poseSpec.leftKneeDeg,
    LEG_SHIN,
  );
  const legR = twoSegment(
    hip,
    thighAngleR,
    LEG_THIGH,
    isWalking ? -kneeFlexR : poseSpec.rightKneeDeg,
    LEG_SHIN,
  );
  const isBare = costume === 'bare';
  const thumbsUp = pose === 'standingCta';
  // Na caminhada o tronco inclina um pouco mais para a frente a cada
  // contato do calcanhar, como na referência (cansado, curvado).
  const torsoLeanDeg =
    poseSpec.torsoLeanDeg + (isWalking ? 3 * Math.sin(walkPhase) : 0);

  return (
    <svg viewBox="0 0 400 800" width="100%" height="100%">
      <ellipse
        cx={200}
        cy={pose === 'jumping' ? 700 : 682}
        rx={pose === 'jumping' ? 70 : 112}
        ry={16}
        fill="#000000"
        opacity={pose === 'jumping' ? 0.1 : 0.15}
      />
      <g transform={`translate(0 ${bodyDy})`}>
        {/* Pernas. */}
        <g stroke={isBare ? spec.outline : spec.trousers} strokeWidth={isBare ? 10 : 26} strokeLinecap="round" fill="none">
          <line x1={hip.x} y1={hip.y} x2={legL.mid.x} y2={legL.mid.y} />
          <line x1={legL.mid.x} y1={legL.mid.y} x2={legL.end.x} y2={legL.end.y} />
          <line x1={hip.x} y1={hip.y} x2={legR.mid.x} y2={legR.mid.y} />
          <line x1={legR.mid.x} y1={legR.mid.y} x2={legR.end.x} y2={legR.end.y} />
        </g>
        {!isBare && (
          <g fill="#000000">
            <ellipse cx={legL.end.x + 14} cy={legL.end.y + 4} rx={24} ry={12} />
            <ellipse cx={legR.end.x + 14} cy={legR.end.y + 4} rx={24} ry={12} />
          </g>
        )}
        {/* Tronco. */}
        {isBare ? (
          <line x1={200} y1={258} x2={hip.x} y2={hip.y} stroke={spec.outline} strokeWidth={11} strokeLinecap="round" />
        ) : (
          <g transform={`rotate(${torsoLeanDeg} 200 370)`}>
            <path
              d="M 138 282 L 262 282 L 268 470 L 132 470 Z"
              fill={spec.shirt}
              stroke={spec.outline}
              strokeWidth={4}
            />
            {/* Mangas curtas, como na referência. */}
            <path d="M 138 282 L 102 340 L 138 362 L 158 300 Z" fill={spec.shirt} stroke={spec.outline} strokeWidth={4} />
            <path d="M 262 282 L 298 340 L 262 362 L 242 300 Z" fill={spec.shirt} stroke={spec.outline} strokeWidth={4} />
            <path d="M 182 282 L 200 306 L 218 282" fill={spec.shirt} stroke={spec.outline} strokeWidth={4} />
            <rect x={222} y={330} width={30} height={36} fill="none" stroke={spec.shirtDark} strokeWidth={3} />
            <circle cx={200} cy={340} r={4} fill={spec.shirtDark} />
            <circle cx={200} cy={380} r={4} fill={spec.shirtDark} />
            <circle cx={200} cy={420} r={4} fill={spec.shirtDark} />
          </g>
        )}
        {/* Braços + luvas. No end-card (standingCta) o braço esquerdo é
            longo e a mão é preta, como na referência — o braço genérico
            (138 px) deixava a luva branca pendurada embaixo do botão. */}
        {pose === 'standingCta' ? (
          <g>
            <g stroke={spec.outline} strokeWidth={10} strokeLinecap="round" fill="none">
              <line x1={shoulderL.x} y1={shoulderL.y} x2={120} y2={400} />
              <line x1={120} y1={400} x2={92} y2={524} />
              <line x1={shoulderR.x} y1={shoulderR.y} x2={armR.mid.x} y2={armR.mid.y} />
              <line x1={armR.mid.x} y1={armR.mid.y} x2={armR.end.x} y2={armR.end.y} />
            </g>
            {renderGlove(92, 530, false, '#000000')}
            {renderGlove(armR.end.x, armR.end.y, true)}
          </g>
        ) : (
          <g>
            <g stroke={spec.outline} strokeWidth={10} strokeLinecap="round" fill="none">
              <line x1={shoulderL.x} y1={shoulderL.y} x2={armL.mid.x} y2={armL.mid.y} />
              <line x1={armL.mid.x} y1={armL.mid.y} x2={armL.end.x} y2={armL.end.y} />
              <line x1={shoulderR.x} y1={shoulderR.y} x2={armR.mid.x} y2={armR.mid.y} />
              <line x1={armR.mid.x} y1={armR.mid.y} x2={armR.end.x} y2={armR.end.y} />
            </g>
            {renderGlove(armL.end.x, armL.end.y, false)}
            {renderGlove(armR.end.x, armR.end.y, thumbsUp)}
          </g>
        )}
        {/* Pasta na mão direita. v2: corpo mais claro (#3B444D) para não
            sumir sobre prédios escuros à noite. */}
        {withBriefcase && (
          <g transform={`translate(${armR.end.x - 8} ${armR.end.y + 6})`}>
            <rect x={0} y={0} width={150} height={104} rx={8} fill="#3B444D" stroke={spec.outline} strokeWidth={4} />
            <path d="M 0 34 L 150 34 L 150 78 Q 75 104 0 78 Z" fill="#2E353D" stroke={spec.outline} strokeWidth={4} />
            <rect x={66} y={66} width={18} height={14} fill="#C8CDD2" stroke={spec.outline} strokeWidth={3} />
            <path d="M 52 -18 Q 75 -30 98 -18" fill="none" stroke={spec.outline} strokeWidth={7} strokeLinecap="round" />
          </g>
        )}
        {renderFace()}
        {renderNeck(!isBare, isBare)}
      </g>
    </svg>
  );
}
