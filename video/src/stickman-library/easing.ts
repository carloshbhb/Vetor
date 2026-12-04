// Vetor Stickman Library — easing.
// Fonte: artifact "Editor de Curvas" (https://claude.ai/artifact/H2ECMZMyxy2qruahwcCGYR),
// VERIFICADO em 2026-12-04: ele NÃO é um guia de vídeos stickman. É um editor
// interativo de curvas de easing/animação, cujo código-fonte fica atrás de login
// e não pôde ser acessado. O que se aproveita aqui é apenas o que estava visível
// na interface: os presets, os valores de pico e as chaves da curva ativa.
// Nada aqui afirma que o artifact ensinava stickman — ele ensina easing, e é
// exatamente para isso que ele entra na biblioteca.
//
// Como usar: toda curva é normalizada em t ∈ [0, 1] sobre o intervalo de frames
// do plano. A "duração 3s" do editor é o padrão da ferramenta, não do vídeo:
// no Remotion, a duração é (endFrame - startFrame) / 30.

import type { EasingId } from './types';

export interface EasingKeyframe {
  /** Tempo em quadros (no editor: chave 1 = 0, chave 2 = 90). */
  frame: number;
  /** Valor em % (0 → 100). */
  valuePct: number;
  /** Velocidade de saída/entrada em %/s. */
  velocityPctPerSec: number;
  /** Influência da alça em %. */
  influencePct: number;
}

export interface EasingPreset {
  id: EasingId;
  /** Nome como aparece no editor (pt-BR). */
  labelPt: string;
  /** Categoria visível no editor. */
  category: string;
  /** cubic-bezier CSS equivalente. */
  cubicBezier: [number, number, number, number];
  cubicBezierCss: string;
  /** Pico de velocidade observado no editor, em %/s. */
  peakVelocityPctPerSec: number;
  /** Momento do pico, em % do tempo. */
  peakAtPct: number;
  /** Chaves da curva ativa, quando visíveis no editor. */
  keyframes?: [EasingKeyframe, EasingKeyframe];
  /** Onde a biblioteca usa este preset por padrão. */
  useInLibraryPt: string;
}

export const EASING_PRESETS: Record<EasingId, EasingPreset> = {
  pico: {
    id: 'pico',
    labelPt: 'Pico',
    category: 'Entradas',
    cubicBezier: [0.825, 0, 0.15, 1],
    cubicBezierCss: 'cubic-bezier(0.825, 0, 0.15, 1)',
    peakVelocityPctPerSec: 205,
    peakAtPct: 49,
    keyframes: [
      { frame: 0, valuePct: 0, velocityPctPerSec: 0, influencePct: 82.5 },
      { frame: 90, valuePct: 100, velocityPctPerSec: 0, influencePct: 85.0 },
    ],
    useInLibraryPt:
      'Padrão da biblioteca: push-in no rosto, transições de cena e pop do botão SUBSCRIBE. Arranca parado, dispara no meio e freia no fim — é o "soco" visual da referência.',
  },
  picoSuave: {
    id: 'picoSuave',
    labelPt: 'Pico suave',
    category: 'Entradas',
    cubicBezier: [0.7, 0, 0.3, 1],
    cubicBezierCss: 'cubic-bezier(0.7, 0, 0.3, 1)',
    peakVelocityPctPerSec: 168,
    peakAtPct: 49,
    useInLibraryPt:
      'Alternativa ao Pico quando o movimento precisa do mesmo formato, mas com menos violência — por exemplo, o push-in do acordar.',
  },
  arranqueTardio: {
    id: 'arranqueTardio',
    labelPt: 'Arranque tardio',
    category: 'Saídas',
    cubicBezier: [0.85, 0, 0.15, 1],
    cubicBezierCss: 'cubic-bezier(0.85, 0, 0.15, 1)',
    peakVelocityPctPerSec: 133,
    peakAtPct: 85,
    useInLibraryPt:
      'O movimento espera e só arranca no fim. Usar na saída pela porta e no início da caminhada noturna: o personagem hesita e depois vai.',
  },
  freioLongo: {
    id: 'freioLongo',
    labelPt: 'Freio longo',
    category: 'Transições',
    cubicBezier: [0.15, 0, 0.3, 1],
    cubicBezierCss: 'cubic-bezier(0.15, 0, 0.3, 1)',
    peakVelocityPctPerSec: 138,
    peakAtPct: 21,
    useInLibraryPt:
      'Arranca rápido e freia longo. Usar no pouso do pulo do end-card, no colapso sobre a cama e no assentamento da câmera após o tracking.',
  },
  geoAllDay: {
    id: 'geoAllDay',
    labelPt: 'Geo All Day',
    category: 'Deslizar',
    cubicBezier: [0.6, 0, 0.25, 1],
    cubicBezierCss: 'cubic-bezier(0.6, 0, 0.25, 1)',
    peakVelocityPctPerSec: 120,
    peakAtPct: 34,
    useInLibraryPt:
      'Deslize constante e controlado. Usar no parallax da caminhada noturna (o fundo desliza sem trancos).',
  },
};

/** Categorias de presets visíveis no editor de curvas. */
export const EASING_CATEGORIES: string[] = [
  'Entradas',
  'Saídas',
  'Transições',
  'Deslizar',
  'Facilitar',
  'Interpolar',
  'Física',
];

/** Padrão da biblioteca. */
export const DEFAULT_EASING: EasingId = 'pico';

function cubicBezierPoint(
  t: number,
  p0: number,
  p1: number,
  p2: number,
  p3: number,
): number {
  const u = 1 - t;
  return (
    u * u * u * p0 +
    3 * u * u * t * p1 +
    3 * u * t * t * p2 +
    t * t * t * p3
  );
}

/**
 * Resolve uma curva cubic-bezier para um progresso t ∈ [0, 1].
 * Determinístico: bissecção fixa de 24 iterações, sem aleatoriedade.
 * É a mesma matemática que o CSS usa para `cubic-bezier(x1, y1, x2, y2)`.
 */
export function cubicBezierEasing(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): (t: number) => number {
  return (t: number): number => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let lo = 0;
    let hi = 1;
    let mid = t;
    for (let i = 0; i < 24; i += 1) {
      mid = (lo + hi) / 2;
      const x = cubicBezierPoint(mid, 0, x1, x2, 1);
      if (x < t) lo = mid;
      else hi = mid;
    }
    return cubicBezierPoint(mid, 0, y1, y2, 1);
  };
}

export function getEasing(id: EasingId): (t: number) => number {
  const preset = EASING_PRESETS[id];
  const [x1, y1, x2, y2] = preset.cubicBezier;
  return cubicBezierEasing(x1, y1, x2, y2);
}

/** Aplica o preset a um progresso normalizado t ∈ [0, 1]. */
export function applyEasing(id: EasingId, t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return getEasing(id)(clamped);
}

/** Interpola de `from` para `to` com o easing escolhido. */
export function interpolateEased(
  from: number,
  to: number,
  progress: number,
  easing: EasingId,
): number {
  return from + (to - from) * applyEasing(easing, progress);
}

/** Atalhos nomeados — o que a câmera e o CTA realmente chamam. */
export const easePico = (t: number): number => applyEasing('pico', t);
export const easePicoSuave = (t: number): number =>
  applyEasing('picoSuave', t);
export const easeArranqueTardio = (t: number): number =>
  applyEasing('arranqueTardio', t);
export const easeFreioLongo = (t: number): number =>
  applyEasing('freioLongo', t);
export const easeGeoAllDay = (t: number): number =>
  applyEasing('geoAllDay', t);
