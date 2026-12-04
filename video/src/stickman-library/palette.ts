// Vetor Stickman Library — paletas.
// Cores medidas na referência (quadros 1–23, 1080x1920).
// Regra de ouro da referência: o dia é frio e dessaturado; a noite é azul-marinho
// com o amarelo quente das lâmpadas como único acento quente; o amanhecer traz o
// amarelo do sol; o end-card é saturado (amarelo + vermelho). Nunca misturar as
// paletas: a troca de paleta é o que marca a passagem do tempo.

import type { PaletteId } from './types';

export type Palette = Record<string, string>;

export const INK = '#111111';
export const HEAD_WHITE = '#FFFFFF';
export const HEAD_SHADE = '#D9DEE2';
export const SHIRT_BLUE = '#4A8FC2';
export const SHIRT_DARK = '#3A7AB0';
export const TROUSERS_NAVY = '#141C2B';
export const CAPTION_GREEN = '#39FF14';
export const CAPTION_WHITE = '#FFFFFF';
export const CAPTION_OUTLINE = '#000000';
export const CTA_RED = '#E53935';
export const CTA_RED_DARK = '#B71C1C';
export const CTA_YELLOW = '#F7C948';
export const CTA_YELLOW_ALT = '#FFD34D';

export const DAY: Palette = {
  wall: '#D6E4E2',
  wallShadow: '#C2D4D1',
  wallTop: '#C9DBD8',
  floor: '#B9CFCB',
  floorShadow: '#9FB8B3',
  deskWood: '#8A6F4D',
  deskWoodLight: '#A08055',
  deskWoodDark: '#6E5739',
  chair: '#5A6B70',
  chairDark: '#46545A',
  monitorFrame: '#2E3A3F',
  monitorScreen: '#C7DDE8',
  monitorUi: '#8FB8C9',
  paper: '#F4F6F2',
  paperLine: '#9AA5A0',
  postIt: '#F5E98A',
  keyboard: '#2B2B2B',
  clockFace: '#FFFFFF',
  clockRim: '#6B7D84',
  clockRimDark: '#54666D',
  clockHand: '#222222',
  doorWood: '#A08B6D',
  doorWoodDark: '#8A7557',
  bedSheet: '#F2F6F5',
  bedWood: '#8A6F4D',
  pillow: '#FFFFFF',
  windowFrame: '#8A6F4D',
  shirt: SHIRT_BLUE,
  shirtDark: SHIRT_DARK,
  trousers: TROUSERS_NAVY,
  head: HEAD_WHITE,
  headShade: HEAD_SHADE,
  ink: INK,
};

export const NIGHT: Palette = {
  sky: '#1B2A4A',
  skyDeep: '#101A30',
  cloud: '#2A3A5C',
  star: '#FFFFFF',
  building: '#2A3242',
  buildingDark: '#1E2530',
  buildingLight: '#3A4456',
  windowLit: '#F5D76E',
  windowDark: '#2C3A4D',
  lampPole: '#3A4450',
  lampGlow: '#F7E9A0',
  lampCone: '#EDE6A8',
  sidewalk: '#3A4450',
  sidewalkLight: '#4A5566',
  road: '#232B36',
  roadLine: '#5A6B70',
  tree: '#1E3A2A',
  treeDark: '#16281E',
  grass: '#22402E',
  wall: '#C2D4D1',
  floor: '#9FB8B3',
  shirt: SHIRT_BLUE,
  shirtDark: SHIRT_DARK,
  trousers: TROUSERS_NAVY,
  head: HEAD_WHITE,
  headShade: '#C9CFD4',
  ink: INK,
  shadow: '#0A0F1C',
};

export const DAWN: Palette = {
  sky: '#BFE8F2',
  skyLight: '#D8F2F7',
  sun: '#F7E07A',
  sunCore: '#FFF3A0',
  sunRay: '#F7E07A',
  cloud: '#FFFFFF',
  treeGreen: '#7CB87A',
  treeGreenDark: '#5A9A58',
  wall: '#D6E4E2',
  wallWarm: '#E4E8D8',
  floor: '#B9CFCB',
  lightShaft: '#FFF6C8',
  windowFrame: '#8A6F4D',
  bedSheet: '#F2F6F5',
  bedWood: '#8A6F4D',
  shirt: SHIRT_BLUE,
  shirtDark: SHIRT_DARK,
  trousers: TROUSERS_NAVY,
  head: HEAD_WHITE,
  headShade: HEAD_SHADE,
  ink: INK,
};

export const CTA: Palette = {
  background: CTA_YELLOW,
  backgroundAlt: CTA_YELLOW_ALT,
  rayLight: '#FFE98A',
  rayDark: '#EFBF2E',
  button: CTA_RED,
  buttonDark: CTA_RED_DARK,
  buttonText: '#FFFFFF',
  dust: '#FFFFFF',
  dustShade: '#E8E0C8',
  shadow: '#C9A227',
  head: HEAD_WHITE,
  headShade: HEAD_SHADE,
  ink: INK,
};

export const CLOCK: Palette = {
  face: '#FFFFFF',
  rim: '#6B7D84',
  rimDark: '#54666D',
  tick: '#222222',
  hand: '#222222',
  handBlur: '#5A6B70',
  background: '#D6E4E2',
  ink: INK,
};

export const PALETTES: Record<PaletteId, Palette> = {
  day: DAY,
  night: NIGHT,
  dawn: DAWN,
  cta: CTA,
  clock: CLOCK,
};

export function getPalette(id: PaletteId): Palette {
  return PALETTES[id];
}
