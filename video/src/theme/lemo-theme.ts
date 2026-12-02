import {
  normalizeLemoStyleId,
  resolveLemoStyle,
} from '../../scripts/lemo-style-catalog.mjs';

export type LemoTreatment =
  | 'none'
  | 'frame'
  | 'grain'
  | 'halftone'
  | 'glow'
  | 'grid'
  | 'stamp'
  | 'blocks';

export type LemoTheme = {
  styleId: string | null;
  styleName: string | null;
  family: string | null;
  accent: string | null;
  background: string | null;
  treatment: LemoTreatment;
};

/**
 * Tema neutro: sem estilo Lemo, as composições mantêm exatamente a aparência
 * atual (todos os campos null, tratamento 'none'). Nunca mutar em runtime.
 */
export const NEUTRAL_LEMO_THEME: LemoTheme = Object.freeze<LemoTheme>({
  styleId: null,
  styleName: null,
  family: null,
  accent: null,
  background: null,
  treatment: 'none',
});

// Mapa fixado família → tratamento visual da família Lemo.
// Família fora do mapa (futura adição ao catálogo) cai em 'none'.
const FAMILY_TREATMENTS: Record<string, LemoTreatment> = {
  documentary: 'frame',
  painterly: 'grain',
  sketch: 'frame',
  craft: 'grain',
  print: 'halftone',
  graphic: 'blocks',
  cartoon: 'blocks',
  game: 'blocks',
  diagram: 'grid',
  dataviz: 'grid',
  analog: 'grain',
  interface: 'glow',
  neon: 'glow',
  miniature: 'frame',
  evidence: 'stamp',
};

export function lemoTreatmentForFamily(family: string): LemoTreatment {
  return FAMILY_TREATMENTS[family] ?? 'none';
}

/**
 * Resolve o tema Lemo a partir de um id (ou alias) do catálogo.
 *
 * `resolveLemoStyle` sozinho cai em 'glass-product' para ids inválidos; aqui a
 * normalização vem primeiro, então id ausente/vazio/desconhecido devolve
 * `NEUTRAL_LEMO_THEME` e zero regressão nas composições existentes.
 */
export function resolveLemoTheme(lemoStyleId?: string | null): LemoTheme {
  const styleId = normalizeLemoStyleId(lemoStyleId);
  if (!styleId) return NEUTRAL_LEMO_THEME;
  const style = resolveLemoStyle(styleId);
  // resolveLemoStyle espalha um possivelmente-undefined, então o TS vê os
  // campos como opcionais; na prática o fallback glass-product garante valores.
  const family = style.family ?? null;
  return {
    styleId,
    styleName: style.name ?? null,
    family,
    accent: style.accent ?? null,
    background: style.background ?? null,
    treatment: lemoTreatmentForFamily(family ?? ''),
  };
}
