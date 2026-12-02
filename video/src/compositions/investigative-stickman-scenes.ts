/**
 * Dados e contrato de props do piloto InvestigativeStickmanPilot.
 *
 * Extraído da composição para tornar o conteúdo parametrizável e o contrato
 * testável com `tsx` puro (a composição em si só renderiza; ver teste irmão).
 */

import type { EditorialScene } from './investigative-pilot-content';

export type Costume = 'shirt' | 'detective' | 'reporter';
export type Mood = 'curious' | 'worried' | 'focused' | 'angry' | 'confident';
export type SceneAction = 'point' | 'inspect' | 'think' | 'present';
export type SceneBackground = 'night' | 'hangar' | 'storm' | 'office' | 'lab' | 'studio';
export type SceneVisual = 'crash' | 'plane' | 'weather' | 'board' | 'recorder' | 'solved';

export type InvestigativeStickmanScene = {
  id: string;
  title: string;
  chapter: string;
  subtitle: string;
  costume: Costume;
  mood: Mood;
  action: SceneAction;
  background: SceneBackground;
  visual: SceneVisual;
  startFrame?: number;
  endFrame?: number;
};

export type InvestigativeStickmanPilotProps = {
  /** Cenas do especial (modo fixo) ou cenas editoriais (modo fila). */
  scenes?: InvestigativeStickmanScene[] | EditorialScene[];
  /** Rótulo acima do título (padrão: ESPECIAL INVESTIGATIVO). */
  kicker?: string;
  /** Assinatura do canal no topo (padrão: VETOR / INVESTIGA). */
  brandLabel?: string;
  /** ID do estilo Lemo para o piloto (opcional). */
  lemoStyleId?: string;
  /** URL de áudio da narração (opcional). */
  audioUrl?: string;
  /** Entradas de legenda/legendas (opcional). */
  subtitleEntries?: { start: number; end: number; text: string }[];
};

export const INVESTIGATIVE_KICKER = 'ESPECIAL INVESTIGATIVO';
export const INVESTIGATIVE_BRAND_LABEL = 'VETOR / INVESTIGA';

/** Conteúdo original do piloto — usado quando a fila não envia props. */
export const INVESTIGATIVE_STICKMAN_SCENES: InvestigativeStickmanScene[] = [
  {
    id: 'opening', title: 'O MISTÉRIO DO LEARJET', chapter: '01 / O ACIDENTE',
    subtitle: 'Uma queda. Muitas perguntas. Uma investigação em andamento.',
    costume: 'reporter', mood: 'worried', action: 'point',
    background: 'night', visual: 'crash',
  },
  {
    id: 'aircraft', title: 'O VOO E A AERONAVE', chapter: '02 / CONTEXTO',
    subtitle: 'O Learjet 60 N722BD caiu em Greenacres, na Flórida.',
    costume: 'detective', mood: 'focused', action: 'inspect',
    background: 'hangar', visual: 'plane',
  },
  {
    id: 'weather', title: 'O QUE A TRIPULAÇÃO RELATOU', chapter: '03 / ALERTAS',
    subtitle: 'Relatos mencionaram gelo e turbulência. Isso não determina, por si só, a causa.',
    costume: 'detective', mood: 'worried', action: 'think',
    background: 'storm', visual: 'weather',
  },
  {
    id: 'evidence', title: 'AS PEÇAS DA INVESTIGAÇÃO', chapter: '04 / EVIDÊNCIAS',
    subtitle: 'Investigadores cruzam registros, destroços e informações da operação.',
    costume: 'detective', mood: 'focused', action: 'point',
    background: 'office', visual: 'board',
  },
  {
    id: 'recorder', title: 'A VOZ DA CABINE', chapter: '05 / GRAVADOR',
    subtitle: 'O gravador de voz da cabine foi recuperado em 9 de novembro.',
    costume: 'shirt', mood: 'curious', action: 'inspect',
    background: 'lab', visual: 'recorder',
  },
  {
    id: 'closing', title: 'A CAUSA AINDA NÃO FOI DETERMINADA', chapter: '06 / O QUE FALTA',
    subtitle: 'Separar fatos de hipóteses é essencial. A investigação continua.',
    costume: 'reporter', mood: 'confident', action: 'present',
    background: 'studio', visual: 'solved',
  },
];

/**
 * Resolve as cenas do piloto: lista não-vazia enviada pela fila vence os
 * defaults; qualquer outra entrada (ausente, vazia, não-array) cai nos
 * defaults para nunca renderizar um piloto sem conteúdo.
 */
export function resolveInvestigativeScenes(
  props: Pick<InvestigativeStickmanPilotProps, 'scenes'>,
): InvestigativeStickmanScene[] {
  const scenes = props.scenes;
  // Only use provided scenes if they are InvestigativeStickmanScene[] (fixed mode)
  // For EditorialScene[] (queue mode), fall back to defaults as this function
  // is designed for the fixed Learjet scene structure.
  if (Array.isArray(scenes) && scenes.length > 0) {
    const first = scenes[0];
    // Check if it's an InvestigativeStickmanScene (has 'title' and 'chapter')
    if (first && 'title' in first && 'chapter' in first) {
      return scenes as InvestigativeStickmanScene[];
    }
  }
  return [...INVESTIGATIVE_STICKMAN_SCENES];
}
