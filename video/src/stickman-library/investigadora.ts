// Vetor Stickman Library — Investigadora (personagem 2D, SVG).
// Inspirada nas folhas de referência geradas em 2026-12-04:
//   personagem-investigativo/media-generation-investigadora-*
// Identidade visual (não muda entre poses):
//   cabeça redonda branca com boca VISÍVEL, rabo de cavalo preto,
//   brinco dourado, chapéu vermelho de abas largas, sobretudo vermelho
//   com cinto e fivela, luvas/mãos pretas, pernas pretas tipo stickman.
// Anatomia (viewBox 400x800 em pé; 800x400 deitada):
//   cabeça: círculo branco, centro (200, 150), raio 100, contorno preto 9 px;
//   chapéu: aba elíptica (rx 185) + copa trapezoidal + faixa vinho;
//   sobretudo: vermelho #D42B2B, gola em V, 3 botões, bolsos, cinto em y 452;
//   pernas: traços pretos grossos, sapatos pretos.
// Regras herdadas do v3 (não repetir os erros corrigidos lá):
//   pescoço branco ligando cabeça e tronco em TODAS as poses (vão = 0);
//   caminhada biomecânica (36 frames/ciclo): coxa ±26°, joelho flexiona
//   até 52° no balanço e estende no calcanhar, pé plantado no chão,
//   braços em oposição às pernas; corrida (24 frames/ciclo): coxa ±38°,
//   joelho até 70°, tronco inclinado 18° para a frente, sobretudo e
//   rabo de cavalo voando para trás.

import type { EyeSpec } from './types';

export type InvestigadoraExpressionId =
  | 'feliz'
  | 'triste'
  | 'brava'
  | 'surpresa'
  | 'pensando'
  | 'cansada'
  | 'dormindo'
  | 'assustada'
  | 'confiante';

export type InvestigadoraPoseId =
  | 'standing'
  | 'walking'
  | 'running'
  | 'thinking'
  | 'pointing'
  | 'inspecting'
  | 'celebrating'
  | 'exhausted'
  | 'proud'
  | 'waving'
  | 'typing'
  | 'drinkingCoffee'
  | 'onPhone'
  | 'sleeping'
  | 'readingNewspaper'
  | 'curious';

export type InvestigadoraMouthShape =
  | 'smile'
  | 'bigSmile'
  | 'downturned'
  | 'flat'
  | 'small'
  | 'openO'
  | 'yawn'
  | 'smirk';

export interface InvestigadoraExpressionSpec {
  id: InvestigadoraExpressionId;
  labelPt: string;
  emotionPt: string;
  eyeLeft: EyeSpec;
  eyeRight: EyeSpec;
  browAngleDeg: number;
  browInnerRaise: number;
  mouth: InvestigadoraMouthShape;
  mouthOpenPx: number;
  tongue: boolean;
  /** Lágrima (triste) ou gota de suor (assustada). */
  tear: boolean;
}

export interface InvestigadoraPoseSpec {
  id: InvestigadoraPoseId;
  labelPt: string;
  facing: 'left' | 'front' | 'right';
  headTiltDeg: number;
  torsoLeanDeg: number;
  leftArmDeg: number;
  rightArmDeg: number;
  leftElbowDeg: number;
  rightElbowDeg: number;
  leftLegDeg: number;
  rightLegDeg: number;
  leftKneeDeg: number;
  rightKneeDeg: number;
  seated: boolean;
  lying: boolean;
  /** Lupa dourada na mão direita (inspecionando / curiosa). */
  withMagnifier: boolean;
  /** Xícara de café na mão direita. */
  withCoffee: boolean;
  /** Telefone na orelha direita. */
  withPhone: boolean;
  /** Jornal aberto nas duas mãos. */
  withNewspaper: boolean;
  /** Braços para cima (comemorando). */
  armsUp: boolean;
  /** Polegar direito para cima (orgulhosa). */
  thumbsUp: boolean;
  descriptionPt: string;
}

export const INVESTIGADORA_SPEC = {
  headRadius: 100,
  outlineWidthPx: 9,
  headCenter: { x: 200, y: 150 },
  headFill: '#FFFFFF',
  headShade: '#D9DEE2',
  outline: '#111111',
  coat: '#D42B2B',
  coatDark: '#A81F1F',
  coatLight: '#E54848',
  belt: '#8F1D1D',
  gold: '#F2C14E',
  hair: '#111111',
  glove: '#111111',
  trousers: '#111111',
  shoe: '#000000',
};

export const INVESTIGADORA_EXPRESSIONS: Record<
  InvestigadoraExpressionId,
  InvestigadoraExpressionSpec
> = {
  feliz: {
    id: 'feliz', labelPt: 'Feliz', emotionPt: 'Alegria: olhos fechados em arco, sorriso largo aberto.',
    eyeLeft: { open: 0, pupilDy: 0, eyelidCover: 1, eyeBags: false },
    eyeRight: { open: 0, pupilDy: 0, eyelidCover: 1, eyeBags: false },
    browAngleDeg: 10, browInnerRaise: 0, mouth: 'bigSmile', mouthOpenPx: 26, tongue: true, tear: false,
  },
  triste: {
    id: 'triste', labelPt: 'Triste', emotionPt: 'Tristeza: sobrancelha interior levantada, lágrima, boca caída.',
    eyeLeft: { open: 0.6, pupilDy: 6, eyelidCover: 0.3, eyeBags: false },
    eyeRight: { open: 0.6, pupilDy: 6, eyelidCover: 0.3, eyeBags: false },
    browAngleDeg: -16, browInnerRaise: 1, mouth: 'downturned', mouthOpenPx: 0, tongue: false, tear: true,
  },
  brava: {
    id: 'brava', labelPt: 'Brava / determinada', emotionPt: 'Determinação: sobrancelhas juntas e caídas, boca reta.',
    eyeLeft: { open: 0.85, pupilDy: 2, eyelidCover: 0.1, eyeBags: false },
    eyeRight: { open: 0.85, pupilDy: 2, eyelidCover: 0.1, eyeBags: false },
    browAngleDeg: 22, browInnerRaise: 0, mouth: 'flat', mouthOpenPx: 0, tongue: false, tear: false,
  },
  surpresa: {
    id: 'surpresa', labelPt: 'Surpresa', emotionPt: 'Descoberta: olhos bem abertos, boca em "o".',
    eyeLeft: { open: 1, pupilDy: -2, eyelidCover: 0, eyeBags: false },
    eyeRight: { open: 1, pupilDy: -2, eyelidCover: 0, eyeBags: false },
    browAngleDeg: 12, browInnerRaise: 0.4, mouth: 'openO', mouthOpenPx: 22, tongue: false, tear: false,
  },
  pensando: {
    id: 'pensando', labelPt: 'Pensando', emotionPt: 'Investigando: olhar para o lado, boca pequena, mão no queixo.',
    eyeLeft: { open: 0.8, pupilDy: 4, eyelidCover: 0.1, eyeBags: false },
    eyeRight: { open: 0.8, pupilDy: 4, eyelidCover: 0.1, eyeBags: false },
    browAngleDeg: -6, browInnerRaise: 0.5, mouth: 'small', mouthOpenPx: 0, tongue: false, tear: false,
  },
  cansada: {
    id: 'cansada', labelPt: 'Cansada / bocejando', emotionPt: 'Bocejo: olhos fechados, boca bem aberta com língua.',
    eyeLeft: { open: 0, pupilDy: 0, eyelidCover: 1, eyeBags: true },
    eyeRight: { open: 0, pupilDy: 0, eyelidCover: 1, eyeBags: true },
    browAngleDeg: -14, browInnerRaise: 0.6, mouth: 'yawn', mouthOpenPx: 32, tongue: true, tear: false,
  },
  dormindo: {
    id: 'dormindo', labelPt: 'Dormindo', emotionPt: 'Sono: olhos fechados em curva, boca pequena, respiração calma.',
    eyeLeft: { open: 0, pupilDy: 0, eyelidCover: 1, eyeBags: false },
    eyeRight: { open: 0, pupilDy: 0, eyelidCover: 1, eyeBags: false },
    browAngleDeg: -4, browInnerRaise: 0, mouth: 'small', mouthOpenPx: 0, tongue: false, tear: false,
  },
  assustada: {
    id: 'assustada', labelPt: 'Assustada', emotionPt: 'Susto: olhos arregalados, boca aberta, gota de suor.',
    eyeLeft: { open: 1, pupilDy: -2, eyelidCover: 0, eyeBags: false },
    eyeRight: { open: 1, pupilDy: -2, eyelidCover: 0, eyeBags: false },
    browAngleDeg: 16, browInnerRaise: 0.8, mouth: 'openO', mouthOpenPx: 18, tongue: false, tear: true,
  },
  confiante: {
    id: 'confiante', labelPt: 'Confiante', emotionPt: 'Sorriso de quem resolveu o caso: olhos brilhantes, meio sorriso.',
    eyeLeft: { open: 1, pupilDy: -2, eyelidCover: 0, eyeBags: false },
    eyeRight: { open: 1, pupilDy: -2, eyelidCover: 0, eyeBags: false },
    browAngleDeg: 8, browInnerRaise: 0, mouth: 'smirk', mouthOpenPx: 0, tongue: false, tear: false,
  },
};

/** Ângulos em graus a partir da vertical para baixo; positivo = para a frente. */
export const INVESTIGADORA_POSES: Record<InvestigadoraPoseId, InvestigadoraPoseSpec> = {
  standing: {
    id: 'standing', labelPt: 'Em pé', facing: 'front', headTiltDeg: 0, torsoLeanDeg: 0,
    leftArmDeg: 10, rightArmDeg: 10, leftElbowDeg: 8, rightElbowDeg: 8,
    leftLegDeg: 10, rightLegDeg: -10, leftKneeDeg: 6, rightKneeDeg: 6,
    seated: false, lying: false, withMagnifier: false, withCoffee: false,
    withPhone: false, withNewspaper: false, armsUp: false, thumbsUp: false,
    descriptionPt: 'Em pé, frontal, braços ao lado do corpo. Pose neutra de apresentação.',
  },
  walking: {
    id: 'walking', labelPt: 'Caminhando', facing: 'front', headTiltDeg: 4, torsoLeanDeg: 6,
    leftArmDeg: 6, rightArmDeg: 20, leftElbowDeg: 12, rightElbowDeg: 14,
    leftLegDeg: 0, rightLegDeg: 0, leftKneeDeg: 0, rightKneeDeg: 0,
    seated: false, lying: false, withMagnifier: true, withCoffee: false,
    withPhone: false, withNewspaper: false, armsUp: false, thumbsUp: false,
    descriptionPt: 'Caminhada v3 (36 frames/ciclo): coxa ±26°, joelho até 52°, braços em oposição, lupa na mão direita. Ângulos de perna são 0 — o ciclo os substitui.',
  },
  running: {
    id: 'running', labelPt: 'Correndo', facing: 'front', headTiltDeg: 0, torsoLeanDeg: 18,
    leftArmDeg: 0, rightArmDeg: 0, leftElbowDeg: 55, rightElbowDeg: 55,
    leftLegDeg: 0, rightLegDeg: 0, leftKneeDeg: 0, rightKneeDeg: 0,
    seated: false, lying: false, withMagnifier: false, withCoffee: false,
    withPhone: false, withNewspaper: false, armsUp: false, thumbsUp: false,
    descriptionPt: 'Corrida (24 frames/ciclo): coxa ±38°, joelho até 70°, tronco inclinado 18°, sobretudo e rabo voando para trás, braços dobrados bombeando.',
  },
  thinking: {
    id: 'thinking', labelPt: 'Pensando', facing: 'front', headTiltDeg: -8, torsoLeanDeg: 4,
    leftArmDeg: 10, rightArmDeg: -140, leftElbowDeg: 8, rightElbowDeg: 40,
    leftLegDeg: 10, rightLegDeg: -10, leftKneeDeg: 6, rightKneeDeg: 6,
    seated: false, lying: false, withMagnifier: false, withCoffee: false,
    withPhone: false, withNewspaper: false, armsUp: false, thumbsUp: false,
    descriptionPt: 'Mão direita no queixo, cabeça inclinada, olhar para o lado. É a pose da folha de expressões (canto inferior esquerdo).',
  },
  pointing: {
    id: 'pointing', labelPt: 'Apontando a pista', facing: 'front', headTiltDeg: 4, torsoLeanDeg: 4,
    leftArmDeg: 10, rightArmDeg: 88, leftElbowDeg: 8, rightElbowDeg: 0,
    leftLegDeg: 6, rightLegDeg: -6, leftKneeDeg: 6, rightKneeDeg: 6,
    seated: false, lying: false, withMagnifier: false, withCoffee: false,
    withPhone: false, withNewspaper: false, armsUp: false, thumbsUp: false,
    descriptionPt: 'Braço direito estendido para a frente, dedo apontando a pista no chão.',
  },
  inspecting: {
    id: 'inspecting', labelPt: 'Inspecionando com a lupa', facing: 'front', headTiltDeg: 14, torsoLeanDeg: 26,
    leftArmDeg: 40, rightArmDeg: 52, leftElbowDeg: 30, rightElbowDeg: 34,
    leftLegDeg: 34, rightLegDeg: -18, leftKneeDeg: 52, rightKneeDeg: 30,
    seated: false, lying: false, withMagnifier: true, withCoffee: false,
    withPhone: false, withNewspaper: false, armsUp: false, thumbsUp: false,
    descriptionPt: 'Agachada sobre a pista, lupa na mão direita, tronco curvado para a frente — a pose da foto principal.',
  },
  celebrating: {
    id: 'celebrating', labelPt: 'Comemorando', facing: 'front', headTiltDeg: -6, torsoLeanDeg: -4,
    leftArmDeg: -158, rightArmDeg: 158, leftElbowDeg: 14, rightElbowDeg: -14,
    leftLegDeg: 26, rightLegDeg: -26, leftKneeDeg: 40, rightKneeDeg: 40,
    seated: false, lying: false, withMagnifier: false, withCoffee: false,
    withPhone: false, withNewspaper: false, armsUp: true, thumbsUp: false,
    descriptionPt: 'No ar, braços abertos para cima, pernas dobradas — caso resolvido. Mesma geometria do pulo do CTA do stickman original.',
  },
  exhausted: {
    id: 'exhausted', labelPt: 'Exausta', facing: 'front', headTiltDeg: 16, torsoLeanDeg: 18,
    leftArmDeg: 6, rightArmDeg: 6, leftElbowDeg: 4, rightElbowDeg: 4,
    leftLegDeg: 8, rightLegDeg: -4, leftKneeDeg: 10, rightKneeDeg: 8,
    seated: false, lying: false, withMagnifier: false, withCoffee: false,
    withPhone: false, withNewspaper: false, armsUp: false, thumbsUp: false,
    descriptionPt: 'Ombros caídos, cabeça baixa, braços moles ao lado do corpo.',
  },
  proud: {
    id: 'proud', labelPt: 'Orgulhosa', facing: 'front', headTiltDeg: 0, torsoLeanDeg: -2,
    leftArmDeg: 10, rightArmDeg: 158, leftElbowDeg: 8, rightElbowDeg: -45,
    leftLegDeg: 10, rightLegDeg: -10, leftKneeDeg: 6, rightKneeDeg: 6,
    seated: false, lying: false, withMagnifier: false, withCoffee: false,
    withPhone: false, withNewspaper: false, armsUp: false, thumbsUp: true,
    descriptionPt: 'Mão esquerda na cintura, polegar direito para cima ao lado da cabeça.',
  },
  waving: {
    id: 'waving', labelPt: 'Acenando', facing: 'front', headTiltDeg: 0, torsoLeanDeg: 0,
    leftArmDeg: 10, rightArmDeg: 150, leftElbowDeg: 8, rightElbowDeg: 12,
    leftLegDeg: 10, rightLegDeg: -10, leftKneeDeg: 6, rightKneeDeg: 6,
    seated: false, lying: false, withMagnifier: false, withCoffee: false,
    withPhone: false, withNewspaper: false, armsUp: false, thumbsUp: false,
    descriptionPt: 'Mão direita levantada acenando, sorriso de oi — pose do dia a dia.',
  },
  typing: {
    id: 'typing', labelPt: 'Digitando no laptop', facing: 'left', headTiltDeg: 6, torsoLeanDeg: 10,
    leftArmDeg: 58, rightArmDeg: 54, leftElbowDeg: 26, rightElbowDeg: 22,
    leftLegDeg: 88, rightLegDeg: 82, leftKneeDeg: 88, rightKneeDeg: 84,
    seated: true, lying: false, withMagnifier: false, withCoffee: false,
    withPhone: false, withNewspaper: false, armsUp: false, thumbsUp: false,
    descriptionPt: 'Sentada à mesa, mãos no teclado do laptop, de sobretudo e chapéu — como na folha do dia a dia.',
  },
  drinkingCoffee: {
    id: 'drinkingCoffee', labelPt: 'Tomando café', facing: 'front', headTiltDeg: -4, torsoLeanDeg: 0,
    leftArmDeg: 10, rightArmDeg: -135, leftElbowDeg: 8, rightElbowDeg: 45,
    leftLegDeg: 10, rightLegDeg: -10, leftKneeDeg: 6, rightKneeDeg: 6,
    seated: false, lying: false, withMagnifier: false, withCoffee: true,
    withPhone: false, withNewspaper: false, armsUp: false, thumbsUp: false,
    descriptionPt: 'Xícara na mão direita levada à boca, vapor subindo.',
  },
  onPhone: {
    id: 'onPhone', labelPt: 'Falando ao telefone', facing: 'front', headTiltDeg: 6, torsoLeanDeg: 0,
    leftArmDeg: 10, rightArmDeg: 140, leftElbowDeg: 8, rightElbowDeg: -70,
    leftLegDeg: 10, rightLegDeg: -10, leftKneeDeg: 6, rightKneeDeg: 6,
    seated: false, lying: false, withMagnifier: false, withCoffee: false,
    withPhone: true, withNewspaper: false, armsUp: false, thumbsUp: false,
    descriptionPt: 'Telefone preto na orelha direita, sorrindo.',
  },
  sleeping: {
    id: 'sleeping', labelPt: 'Dormindo', facing: 'front', headTiltDeg: 0, torsoLeanDeg: 0,
    leftArmDeg: 0, rightArmDeg: 0, leftElbowDeg: 0, rightElbowDeg: 0,
    leftLegDeg: 0, rightLegDeg: 0, leftKneeDeg: 0, rightKneeDeg: 0,
    seated: false, lying: true, withMagnifier: false, withCoffee: false,
    withPhone: false, withNewspaper: false, armsUp: false, thumbsUp: false,
    descriptionPt: 'Deitada na cama, de chapéu, coberta até o peito, "Zzz" no ar — desenhada na horizontal pelo componente.',
  },
  readingNewspaper: {
    id: 'readingNewspaper', labelPt: 'Lendo jornal', facing: 'front', headTiltDeg: 10, torsoLeanDeg: 6,
    leftArmDeg: -10, rightArmDeg: 10, leftElbowDeg: 0, rightElbowDeg: 0,
    leftLegDeg: 10, rightLegDeg: -10, leftKneeDeg: 6, rightKneeDeg: 6,
    seated: false, lying: false, withMagnifier: false, withCoffee: false,
    withPhone: false, withNewspaper: true, armsUp: false, thumbsUp: false,
    descriptionPt: 'Jornal aberto nas duas mãos, cabeça inclinada para a notícia.',
  },
  curious: {
    id: 'curious', labelPt: 'Curiosa', facing: 'front', headTiltDeg: 12, torsoLeanDeg: 14,
    leftArmDeg: 34, rightArmDeg: 46, leftElbowDeg: 28, rightElbowDeg: 30,
    leftLegDeg: 22, rightLegDeg: -12, leftKneeDeg: 38, rightKneeDeg: 22,
    seated: false, lying: false, withMagnifier: true, withCoffee: false,
    withPhone: false, withNewspaper: false, armsUp: false, thumbsUp: false,
    descriptionPt: 'Meio agachada, lupa à frente, inclinada sobre a pista — variação mais leve de inspecting.',
  },
};

export function getInvestigadoraExpression(id: InvestigadoraExpressionId): InvestigadoraExpressionSpec {
  return INVESTIGADORA_EXPRESSIONS[id];
}

export function getInvestigadoraPose(id: InvestigadoraPoseId): InvestigadoraPoseSpec {
  return INVESTIGADORA_POSES[id];
}
