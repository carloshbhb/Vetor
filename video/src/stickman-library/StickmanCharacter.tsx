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
  // Ciclo de caminhada: balanço determinístico guiado pelo frame.
  const walkPhase = pose === 'walking' ? Math.sin(frame * 0.55) * 10 : 0;
  const bobY = pose === 'walking' ? Math.abs(Math.sin(frame * 0.55)) * -6 : 0;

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

  const renderGlove = (x: number, y: number, thumbsUp: boolean): ReactElement => (
    <g>
      <ellipse
        cx={x}
        cy={y}
        rx={17}
        ry={20}
        fill={spec.glove}
        stroke={spec.outline}
        strokeWidth={4}
      />
      {thumbsUp ? (
        <path
          d={`M ${x - 4} ${y - 18} Q ${x + 2} ${y - 42} ${x + 12} ${y - 20}`}
          fill={spec.glove}
          stroke={spec.outline}
          strokeWidth={4}
          strokeLinecap="round"
        />
      ) : (
        <g stroke={spec.outline} strokeWidth={3} strokeLinecap="round">
          <line x1={x - 10} y1={y + 12} x2={x - 12} y2={y + 28} />
          <line x1={x - 2} y1={y + 14} x2={x - 3} y2={y + 30} />
          <line x1={x + 7} y1={y + 13} x2={x + 9} y2={y + 28} />
        </g>
      )}
    </g>
  );

  // ---- Variante deitada (cama): viewBox largo, corpo na horizontal. ----
  if (poseSpec.lying) {
    return (
      <svg viewBox="0 0 800 400" width="100%" height="100%">
        <ellipse cx={400} cy={372} rx={300} ry={16} fill="#000000" opacity={0.12} />
        <g transform={`rotate(-78 150 200)`}>{renderFace()}</g>
        {/* Corpo deitado: camisa azul horizontal, calça estendida. */}
        <rect x={252} y={168} width={300} height={64} rx={18} fill={spec.shirt} stroke={spec.outline} strokeWidth={4} />
        <rect x={540} y={172} width={200} height={56} rx={16} fill={spec.trousers} stroke={spec.outline} strokeWidth={4} />
        <ellipse cx={752} cy={200} rx={22} ry={14} fill="#000000" />
        <ellipse cx={748} cy={228} rx={22} ry={14} fill="#000000" />
        {/* Braço caído ao lado do corpo. */}
        <line x1={300} y1={232} x2={360} y2={300} stroke={spec.outline} strokeWidth={9} strokeLinecap="round" />
        {renderGlove(368, 310, false)}
      </svg>
    );
  }

  // ---- Variante em pé / sentada. ----
  const hip = { x: 200, y: 470 };
  const shoulderL = { x: 158, y: 292 };
  const shoulderR = { x: 242, y: 292 };
  const armL = twoSegment(
    shoulderL,
    poseSpec.leftArmDeg * facingSign,
    ARM_UPPER,
    poseSpec.leftElbowDeg,
    ARM_FOREARM,
  );
  const armR = twoSegment(
    shoulderR,
    poseSpec.rightArmDeg * facingSign,
    ARM_UPPER,
    poseSpec.rightElbowDeg,
    ARM_FOREARM,
  );
  const legL = twoSegment(
    hip,
    poseSpec.leftLegDeg * facingSign + walkPhase,
    LEG_THIGH,
    poseSpec.leftKneeDeg,
    LEG_SHIN,
  );
  const legR = twoSegment(
    hip,
    poseSpec.rightLegDeg * facingSign - walkPhase,
    LEG_THIGH,
    poseSpec.rightKneeDeg,
    LEG_SHIN,
  );
  const isBare = costume === 'bare';
  const thumbsUp = pose === 'standingCta';

  return (
    <svg viewBox="0 0 400 800" width="100%" height="100%">
      <ellipse
        cx={200}
        cy={772}
        rx={pose === 'jumping' ? 70 : 112}
        ry={16}
        fill="#000000"
        opacity={pose === 'jumping' ? 0.1 : 0.15}
      />
      <g transform={`translate(0 ${bobY})`}>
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
          <g transform={`rotate(${poseSpec.torsoLeanDeg} 200 370)`}>
            <path
              d="M 138 282 L 262 282 L 268 470 L 132 470 Z"
              fill={spec.shirt}
              stroke={spec.outline}
              strokeWidth={4}
            />
            <path d="M 182 282 L 200 306 L 218 282" fill={spec.shirt} stroke={spec.outline} strokeWidth={4} />
            <rect x={222} y={330} width={30} height={36} fill="none" stroke={spec.shirtDark} strokeWidth={3} />
            <circle cx={200} cy={340} r={4} fill={spec.shirtDark} />
            <circle cx={200} cy={380} r={4} fill={spec.shirtDark} />
            <circle cx={200} cy={420} r={4} fill={spec.shirtDark} />
          </g>
        )}
        {/* Braços + luvas. */}
        <g stroke={spec.outline} strokeWidth={10} strokeLinecap="round" fill="none">
          <line x1={shoulderL.x} y1={shoulderL.y} x2={armL.mid.x} y2={armL.mid.y} />
          <line x1={armL.mid.x} y1={armL.mid.y} x2={armL.end.x} y2={armL.end.y} />
          <line x1={shoulderR.x} y1={shoulderR.y} x2={armR.mid.x} y2={armR.mid.y} />
          <line x1={armR.mid.x} y1={armR.mid.y} x2={armR.end.x} y2={armR.end.y} />
        </g>
        {renderGlove(armL.end.x, armL.end.y, false)}
        {renderGlove(armR.end.x, armR.end.y, thumbsUp)}
        {/* Pasta na mão direita. */}
        {withBriefcase && (
          <g transform={`translate(${armR.end.x - 8} ${armR.end.y + 6})`}>
            <rect x={0} y={0} width={150} height={104} rx={8} fill="#2B3138" stroke={spec.outline} strokeWidth={4} />
            <path d="M 0 34 L 150 34 L 150 78 Q 75 104 0 78 Z" fill="#23282E" stroke={spec.outline} strokeWidth={4} />
            <rect x={66} y={66} width={18} height={14} fill="#C8CDD2" stroke={spec.outline} strokeWidth={3} />
            <path d="M 52 -18 Q 75 -30 98 -18" fill="none" stroke={spec.outline} strokeWidth={7} strokeLinecap="round" />
          </g>
        )}
        {renderFace()}
      </g>
    </svg>
  );
}
