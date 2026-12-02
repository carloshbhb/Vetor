import React from 'react';
import { NEUTRAL_LEMO_THEME, type LemoTheme } from './lemo-theme';

/**
 * Contexto do tema Lemo para as composições.
 *
 * Padrão é NEUTRAL_LEMO_THEME (todos os campos null, tratamento 'none'),
 * então qualquer árvore sem Provider renderiza exatamente como antes —
 * zero regressão até as composições começarem a consumir em runtime.
 * Nunca mutar em runtime.
 */
export const LemoThemeContext: React.Context<LemoTheme> =
  React.createContext<LemoTheme>(NEUTRAL_LEMO_THEME);

/** Lê o tema Lemo vigente; devolve o tema neutro quando não há Provider. */
export function useLemoTheme(): LemoTheme {
  return React.useContext(LemoThemeContext);
}
