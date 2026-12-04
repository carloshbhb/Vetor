// Vetor Stickman Library — personagem.
// O personagem é 2D PLANO (SVG), sempre. A "profundidade 3D" da referência
// não está no personagem: está no cenário pintado atrás dele (perspectiva,
// camadas, luz volumétrica, sombra de contato). O erro da V2 foi levar o
// personagem para um rig 3D (Ossature) — isso quebra o estilo. Aqui o
// personagem continua sendo cabeça redonda + traços, e a emoção vem só de
// 4 controles: olhos, sobrancelhas, boca e inclinação da cabeça.
//
// Anatomia (viewBox 400x800 do componente):
//   cabeça: círculo branco, centro (200, 150), raio 110, contorno preto 9 px,
//     crescente de sombra cinza no lado direito;
//   olhos: duas ovais grandes, pupilas pretas pequenas, pálpebras pesadas;
//   corpo: polo azul de manga curta (#4A8FC2), gola, bolso no peito,
//     3 botões, calça azul-marinho (#141C2B), sapatos pretos;
//   braços: linhas pretas com luvas brancas de desenho animado (4 dedos);
//   pernas: linhas pretas grossas (a calça é desenhada como volume, não traço).
// No end-card ele vira stickman nu (sem roupa): só traços pretos + luvas.

import type {
  BriefcaseSpec,
  CharacterSpec,
  ExpressionId,
  ExpressionSpec,
  PoseId,
  PoseSpec,
} from './types';
import { HEAD_SHADE, HEAD_WHITE, INK, SHIRT_BLUE, SHIRT_DARK, TROUSERS_NAVY } from './palette';

export const CHARACTER_SPEC: CharacterSpec = {
  headRadius: 110,
  outlineWidthPx: 9,
  headCenter: { x: 200, y: 150 },
  headFill: HEAD_WHITE,
  headShade: HEAD_SHADE,
  outline: INK,
  shirt: SHIRT_BLUE,
  shirtDark: SHIRT_DARK,
  trousers: TROUSERS_NAVY,
  shoe: '#000000',
  glove: '#FFFFFF',
};

export const BRIEFCASE_SPEC: BriefcaseSpec = {
  width: 150,
  height: 110,
  body: '#2B3138',
  flap: '#23282E',
  clasp: '#C8CDD2',
  strap: '#1E2226',
};

/** Ângulos em graus a partir da vertical para baixo; positivo = para a frente. */
export const EXPRESSIONS: Record<ExpressionId, ExpressionSpec> = {
  neutralWorried: {
    id: 'neutralWorried',
    labelPt: 'Neutro / preocupado',
    emotionPt: 'Preocupação contida: olhos bem abertos, boca reta e caída.',
    eyeLeft: { open: 1, pupilDy: 0, eyelidCover: 0, eyeBags: false },
    eyeRight: { open: 1, pupilDy: 0, eyelidCover: 0, eyeBags: false },
    browAngleDeg: -8,
    browInnerRaise: 0.3,
    mouth: 'downturned',
    mouthOpenPx: 0,
    tongue: false,
    sighPuff: false,
  },
  tiredTyping: {
    id: 'tiredTyping',
    labelPt: 'Cansado digitando',
    emotionPt: 'Cansaço instalado: pálpebras cobrindo 2/3 do olho, pupila caída, bolsas cinzentas.',
    eyeLeft: { open: 0.35, pupilDy: 8, eyelidCover: 0.66, eyeBags: true },
    eyeRight: { open: 0.35, pupilDy: 8, eyelidCover: 0.66, eyeBags: true },
    browAngleDeg: -14,
    browInnerRaise: 0.7,
    mouth: 'downturned',
    mouthOpenPx: 0,
    tongue: false,
    sighPuff: false,
  },
  yawn: {
    id: 'yawn',
    labelPt: 'Bocejo',
    emotionPt: 'Bocejo: olhos fechados em curva, boca bem aberta vermelho-escura com língua rosa.',
    eyeLeft: { open: 0, pupilDy: 0, eyelidCover: 1, eyeBags: true },
    eyeRight: { open: 0, pupilDy: 0, eyelidCover: 1, eyeBags: true },
    browAngleDeg: -18,
    browInnerRaise: 0.8,
    mouth: 'openYawn',
    mouthOpenPx: 34,
    tongue: true,
    sighPuff: false,
  },
  relief: {
    id: 'relief',
    labelPt: 'Alívio — "Finalmente, saí!"',
    emotionPt: 'Alívio: olhos meio fechados, boca aberta em suspiro, ombros despencados.',
    eyeLeft: { open: 0.4, pupilDy: 4, eyelidCover: 0.5, eyeBags: true },
    eyeRight: { open: 0.4, pupilDy: 4, eyelidCover: 0.5, eyeBags: true },
    browAngleDeg: -6,
    browInnerRaise: 0.2,
    mouth: 'openSigh',
    mouthOpenPx: 22,
    tongue: false,
    sighPuff: true,
  },
  sadWalk: {
    id: 'sadWalk',
    labelPt: 'Triste caminhando',
    emotionPt: 'Tristeza arrastada: sobrancelha interior levantada, pálpebra 2/3 fechada, boca caída.',
    eyeLeft: { open: 0.35, pupilDy: 6, eyelidCover: 0.66, eyeBags: true },
    eyeRight: { open: 0.35, pupilDy: 6, eyelidCover: 0.66, eyeBags: true },
    browAngleDeg: -16,
    browInnerRaise: 1,
    mouth: 'downturned',
    mouthOpenPx: 0,
    tongue: false,
    sighPuff: false,
  },
  collapse: {
    id: 'collapse',
    labelPt: 'Colapso',
    emotionPt: 'Desabamento: olhos fechados, boca pequena, corpo sem tensão nenhuma.',
    eyeLeft: { open: 0, pupilDy: 0, eyelidCover: 1, eyeBags: true },
    eyeRight: { open: 0, pupilDy: 0, eyelidCover: 1, eyeBags: true },
    browAngleDeg: -10,
    browInnerRaise: 0.5,
    mouth: 'small',
    mouthOpenPx: 0,
    tongue: false,
    sighPuff: false,
  },
  sleep: {
    id: 'sleep',
    labelPt: 'Dormindo',
    emotionPt: 'Sono: olhos fechados em linhas curvas, boca pequena, respiração calma.',
    eyeLeft: { open: 0, pupilDy: 0, eyelidCover: 1, eyeBags: false },
    eyeRight: { open: 0, pupilDy: 0, eyelidCover: 1, eyeBags: false },
    browAngleDeg: -4,
    browInnerRaise: 0,
    mouth: 'small',
    mouthOpenPx: 0,
    tongue: false,
    sighPuff: false,
  },
  waking: {
    id: 'waking',
    labelPt: 'Acordando',
    emotionPt: 'Acordar contrariado: olhos meio abertos, sobrancelha caída, suspiro em nuvem.',
    eyeLeft: { open: 0.45, pupilDy: 6, eyelidCover: 0.55, eyeBags: true },
    eyeRight: { open: 0.45, pupilDy: 6, eyelidCover: 0.55, eyeBags: true },
    browAngleDeg: -14,
    browInnerRaise: 0.8,
    mouth: 'openSigh',
    mouthOpenPx: 14,
    tongue: false,
    sighPuff: true,
  },
  happyCta: {
    id: 'happyCta',
    labelPt: 'Feliz — pulo do CTA',
    emotionPt: 'Euforia do end-card: olhos bem abertos, sorriso largo.',
    eyeLeft: { open: 1, pupilDy: -2, eyelidCover: 0, eyeBags: false },
    eyeRight: { open: 1, pupilDy: -2, eyelidCover: 0, eyeBags: false },
    browAngleDeg: 10,
    browInnerRaise: 0,
    mouth: 'smile',
    mouthOpenPx: 0,
    tongue: false,
    sighPuff: false,
  },
  smile: {
    id: 'smile',
    labelPt: 'Sorriso — INSCREVA-SE',
    emotionPt: 'Sorriso de convite: olhos grandes e brilhantes, sorriso fechado e simpático.',
    eyeLeft: { open: 1, pupilDy: -2, eyelidCover: 0, eyeBags: false },
    eyeRight: { open: 1, pupilDy: -2, eyelidCover: 0, eyeBags: false },
    browAngleDeg: 8,
    browInnerRaise: 0,
    mouth: 'smile',
    mouthOpenPx: 0,
    tongue: false,
    sighPuff: false,
  },
};

export const POSES: Record<PoseId, PoseSpec> = {
  typing: {
    id: 'typing', labelPt: 'Sentado digitando', facing: 'left',
    headTiltDeg: 6, torsoLeanDeg: 12,
    leftArmDeg: 62, rightArmDeg: 58, leftElbowDeg: 28, rightElbowDeg: 24,
    leftLegDeg: 88, rightLegDeg: 82, leftKneeDeg: 88, rightKneeDeg: 84,
    seated: true, lying: false,
    descriptionPt: 'Sentado na cadeira de escritório, tronco inclinado para o monitor, mãos no teclado, joelhos a 90°.',
  },
  leanBackYawn: {
    id: 'leanBackYawn', labelPt: 'Reclinado bocejando', facing: 'front',
    headTiltDeg: -14, torsoLeanDeg: -12,
    leftArmDeg: 12, rightArmDeg: 10, leftElbowDeg: 8, rightElbowDeg: 8,
    leftLegDeg: 88, rightLegDeg: 82, leftKneeDeg: 88, rightKneeDeg: 84,
    seated: true, lying: false,
    descriptionPt: 'Reclina na cadeira, cabeça para trás, braços caídos ao lado do corpo. É o quadro do bocejo em close.',
  },
  sittingRelief: {
    id: 'sittingRelief', labelPt: 'Sentado, aliviado', facing: 'front',
    headTiltDeg: -6, torsoLeanDeg: -6,
    leftArmDeg: 16, rightArmDeg: 42, leftElbowDeg: 10, rightElbowDeg: 30,
    leftLegDeg: 88, rightLegDeg: 82, leftKneeDeg: 88, rightKneeDeg: 84,
    seated: true, lying: false,
    descriptionPt: 'Ainda sentado, ombros despencados, uma mão segurando a alça da pasta no colo.',
  },
  standingExit: {
    id: 'standingExit', labelPt: 'Em pé, saindo pela porta', facing: 'front',
    headTiltDeg: 8, torsoLeanDeg: 8,
    leftArmDeg: 8, rightArmDeg: 38, leftElbowDeg: 6, rightElbowDeg: 22,
    leftLegDeg: 12, rightLegDeg: -10, leftKneeDeg: 10, rightKneeDeg: 8,
    seated: false, lying: false,
    descriptionPt: 'Em pé no vão da porta, pasta na mão direita, passo curto e arrastado.',
  },
  walking: {
    id: 'walking', labelPt: 'Caminhando à noite', facing: 'front',
    headTiltDeg: 10, torsoLeanDeg: 10,
    leftArmDeg: 6, rightArmDeg: 30, leftElbowDeg: 12, rightElbowDeg: 18,
    leftLegDeg: 0, rightLegDeg: 0, leftKneeDeg: 0, rightKneeDeg: 0,
    seated: false, lying: false,
    descriptionPt: 'Passo cansado, ciclo v3 no componente (36 frames por passo completo): coxa ±26°, joelho flexionando no balanço e estendendo no calcanhar, pé do balanço fora do chão, quadril guiado pela perna plantada, braços em oposição às pernas. Os ângulos de perna da pose são 0 — o ciclo os substitui.',
  },
  standingBedroom: {
    id: 'standingBedroom', labelPt: 'Em pé no quarto', facing: 'front',
    headTiltDeg: 10, torsoLeanDeg: 12,
    leftArmDeg: 8, rightArmDeg: 34, leftElbowDeg: 6, rightElbowDeg: 20,
    leftLegDeg: 6, rightLegDeg: -4, leftKneeDeg: 6, rightKneeDeg: 4,
    seated: false, lying: false,
    descriptionPt: 'Parado diante da cama, pasta na mão, olhando para o colchão. Último instante em pé antes do colapso.',
  },
  lying: {
    id: 'lying', labelPt: 'Deitado na cama', facing: 'front',
    headTiltDeg: 0, torsoLeanDeg: 0,
    leftArmDeg: 0, rightArmDeg: 0, leftElbowDeg: 0, rightElbowDeg: 0,
    leftLegDeg: 0, rightLegDeg: 0, leftKneeDeg: 0, rightKneeDeg: 0,
    seated: false, lying: true,
    descriptionPt: 'Deitado de costas, de roupa, braços ao lado do corpo, pernas estendidas. Desenhado na horizontal pelo componente.',
  },
  lyingWaking: {
    id: 'lyingWaking', labelPt: 'Deitado acordando', facing: 'front',
    headTiltDeg: 0, torsoLeanDeg: 0,
    leftArmDeg: 0, rightArmDeg: 0, leftElbowDeg: 0, rightElbowDeg: 0,
    leftLegDeg: 0, rightLegDeg: 0, leftKneeDeg: 28, rightKneeDeg: 6,
    seated: false, lying: true,
    descriptionPt: 'Deitado, mas com um joelho dobrado — o corpo já acordou antes da vontade. É o quadro de "Lá vamos nós de novo!".',
  },
  jumping: {
    id: 'jumping', labelPt: 'Pulando — end-card', facing: 'front',
    headTiltDeg: 0, torsoLeanDeg: 0,
    leftArmDeg: -158, rightArmDeg: 158, leftElbowDeg: 18, rightElbowDeg: -18,
    leftLegDeg: 28, rightLegDeg: -28, leftKneeDeg: 42, rightKneeDeg: 42,
    seated: false, lying: false,
    descriptionPt: 'No ar, pernas dobradas, braços abertos para cima. v2: ângulos corrigidos (±158° = para cima); a v1 usava ±38°, que jogava os braços para baixo e os emaranhava no peito. No end-card ele é stickman nu (sem roupa) — só traços, luvas e o botão.',
  },
  standingCta: {
    id: 'standingCta', labelPt: 'Em pé — INSCREVA-SE', facing: 'front',
    headTiltDeg: 0, torsoLeanDeg: 0,
    leftArmDeg: 10, rightArmDeg: 158, leftElbowDeg: 8, rightElbowDeg: -45,
    leftLegDeg: 4, rightLegDeg: -4, leftKneeDeg: 4, rightKneeDeg: 4,
    seated: false, lying: false,
    descriptionPt: 'Em pé, frontal, polegar direito para cima ao lado da cabeça, ao lado do botão INSCREVA-SE. v2: braço direito a 158° (para cima, ao lado da cabeça); a v1 usava -55°, que deixava a luva presa no peito. Stickman nu, como na referência.',
  },
};

export function getExpression(id: ExpressionId): ExpressionSpec {
  return EXPRESSIONS[id];
}

export function getPose(id: PoseId): PoseSpec {
  return POSES[id];
}
