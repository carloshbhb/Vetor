// Vetor Stickman Library — câmera.
// A referência é quase toda em planos fixos (locked-off), na altura dos olhos,
// com o personagem centrado ou levemente à direita. Não há handheld, não há
// shake. Os únicos movimentos são: push-in no rosto (3–5 s), zoom no insert
// do relógio, tracking lateral na caminhada (com parallax do fundo) e um
// leve push-in ao acordar. Cortes duros entre cenas; o time-lapse do relógio
// é um insert, não um zoom contínuo.
//
// Todos os movimentos usam os easings de ./easing.ts — o Pico
// (cubic-bezier(0.825, 0, 0.15, 1)) é o padrão para push-in e pop do CTA.

import type { CameraShotId, CameraShotSpec, CameraTransform } from './types';
import { TOTAL_FRAMES } from './types';
import { interpolateEased } from './easing';

export const CAMERA_SHOTS: Record<CameraShotId, CameraShotSpec> = {
  staticMedium: {
    id: 'staticMedium',
    labelPt: 'Plano médio fixo',
    startFrame: 0,
    endFrame: 75,
    easing: 'picoSuave',
    fromScale: 1,
    toScale: 1,
    fromX: 0,
    toX: 0,
    fromY: 0,
    toY: 0,
    descriptionPt: 'Câmera travada, altura dos olhos, personagem em plano médio. É o plano-base do escritório e da saída.',
  },
  pushInFace: {
    id: 'pushInFace',
    labelPt: 'Push-in no rosto (3–5 s)',
    startFrame: 90,
    endFrame: 150,
    easing: 'pico',
    fromScale: 1,
    toScale: 1.45,
    fromX: 0,
    toX: -120,
    fromY: 0,
    toY: -180,
    descriptionPt: 'Aproximação lenta no rosto para o bocejo e o alívio. O Pico dá o arranque parado e a chegada suave — sem tranco no fim.',
  },
  clockInsert: {
    id: 'clockInsert',
    labelPt: 'Insert do relógio em time-lapse',
    startFrame: 75,
    endFrame: 90,
    easing: 'pico',
    fromScale: 1.15,
    toScale: 1.9,
    fromX: 0,
    toX: -40,
    fromY: 0,
    toY: 120,
    descriptionPt: 'Corte para o relógio em tela cheia, com os ponteiros girando em blur. Não é um zoom contínuo a partir do escritório: é um insert.',
  },
  trackingWalk: {
    id: 'trackingWalk',
    labelPt: 'Tracking lateral na caminhada',
    startFrame: 195,
    endFrame: 300,
    easing: 'geoAllDay',
    fromScale: 1,
    toScale: 1.12,
    fromX: 0,
    toX: -40,
    fromY: 0,
    toY: 0,
    descriptionPt: 'A câmera acompanha o personagem para a esquerda; o fundo desliza com parallax (prédios lentos, calçada rápida). Geo All Day mantém o deslize constante. v3: o deslocamento era -260 px e cortava os títulos de set na borda ("EPÓSITO DO RECALL", "EROPORTO") e expunha uma faixa vazia à direita, porque os plates têm 1080 px de largura. Agora o tracking é um leve push-in (1,12×) com deslize de só -40 px: o zoom cobre o deslocamento nas bordas e os títulos ficam inteiros no quadro.',
  },
  wideBedroom: {
    id: 'wideBedroom',
    labelPt: 'Plano aberto do quarto',
    startFrame: 300,
    endFrame: 450,
    easing: 'picoSuave',
    fromScale: 1,
    toScale: 1,
    fromX: 0,
    toX: 0,
    fromY: 0,
    toY: 0,
    descriptionPt: 'Plano aberto fixo: cama, janela e relógio cabem no quadro. É o plano do colapso e do time-lapse noite → dia.',
  },
  pushInWake: {
    id: 'pushInWake',
    labelPt: 'Push-in suave ao acordar',
    startFrame: 450,
    endFrame: 600,
    easing: 'picoSuave',
    fromScale: 1,
    toScale: 1.1,
    fromX: 0,
    toX: 0,
    fromY: 0,
    toY: -40,
    descriptionPt: 'Aproximação bem mais suave que a do escritório — o acordar é lento, não é um soco. v2: escala reduzida de 1,18 para 1,10 e sem deslocamento para a esquerda, porque a 1,18 a cabeça deitado saía pela borda esquerda do quadro.',
  },
  ctaFront: {
    id: 'ctaFront',
    labelPt: 'Frontal do end-card',
    startFrame: 600,
    endFrame: 692,
    easing: 'freioLongo',
    fromScale: 1.04,
    toScale: 1,
    fromX: 0,
    toX: 0,
    fromY: 0,
    toY: 0,
    descriptionPt: 'Frontal, centrado, com um leve recuo de assentamento (Freio longo) quando o personagem pousa do pulo.',
  },
};

/** Plano de câmera ativo num frame — resolve os sub-intervalos da cena exit. */
export function getCameraShotForFrame(frame: number): CameraShotSpec {
  const clamped = Math.min(TOTAL_FRAMES - 1, Math.max(0, frame));
  if (clamped < 75) return CAMERA_SHOTS.staticMedium;
  if (clamped < 90) return CAMERA_SHOTS.clockInsert;
  if (clamped < 150) return CAMERA_SHOTS.pushInFace;
  if (clamped < 195) return CAMERA_SHOTS.staticMedium;
  if (clamped < 300) return CAMERA_SHOTS.trackingWalk;
  if (clamped < 450) return CAMERA_SHOTS.wideBedroom;
  if (clamped < 600) return CAMERA_SHOTS.pushInWake;
  return CAMERA_SHOTS.ctaFront;
}

/**
 * Transform de câmera (escala + translação) para um frame.
 * Determinístico: depende só do frame e do plano.
 */
export function getCameraTransform(frame: number): CameraTransform {
  const shot = getCameraShotForFrame(frame);
  const span = Math.max(1, shot.endFrame - shot.startFrame);
  const progress = Math.min(
    1,
    Math.max(0, (frame - shot.startFrame) / span),
  );
  return {
    scale: interpolateEased(shot.fromScale, shot.toScale, progress, shot.easing),
    translateX: interpolateEased(shot.fromX, shot.toX, progress, shot.easing),
    translateY: interpolateEased(shot.fromY, shot.toY, progress, shot.easing),
  };
}
