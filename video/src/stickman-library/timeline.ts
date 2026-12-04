// Vetor Stickman Library — timeline de 692 frames (30 fps, 1080x1920).
// É a MESMA timeline já existente em video/src/stickman-short/timeline.ts
// do Vetor — ela estava certa e foi mantida. O que muda é o que é desenhado
// dentro de cada cena (personagem 2D sobre cenário com profundidade, não
// rig 3D), não os limites das cenas.
//
// Cenas: office 0–75 | clock 75–90 | exit 90–195 | nightWalk 195–300 |
// bedroom 300–390 | timeLapse 390–450 | wakeUp 450–600 | endCard 600–692.

import type { TimelineBeat, TimelineScene, StickmanVideoConfig } from './types';
import { FPS, TOTAL_FRAMES, VIDEO_HEIGHT, VIDEO_WIDTH } from './types';

export const STICKMAN_CONFIG: StickmanVideoConfig = {
  fps: FPS,
  width: VIDEO_WIDTH,
  height: VIDEO_HEIGHT,
  totalFrames: TOTAL_FRAMES,
  language: 'pt-BR',
  voice: 'pt-BR-ThiagoNeural',
};

/**
 * Formato padrão da biblioteca (ver library/story-formula.ts).
 * O curta de 23 s da referência (692 frames) é apenas o MODELO VISUAL —
 * personagem, cenários, câmera e legendas. O Short padrão agora é de 60 s
 * (1800 frames a 30 fps), com cenas de 1 a 1,5 s, ou seja, 40 a 60 cenas.
 * A timeline de 692 frames abaixo continua válida como referência visual
 * e como teste de fumaça; a produção de Shorts usa SHORT_60_TOTAL_FRAMES.
 */
export const SHORT_60_TOTAL_SECONDS = 60;
export const SHORT_60_TOTAL_FRAMES = SHORT_60_TOTAL_SECONDS * FPS; // 1800
export const SHORT_SCENE_MIN_FRAMES = FPS; // 1 s
export const SHORT_SCENE_MAX_FRAMES = Math.round(FPS * 1.5); // 1,5 s = 45
export const SHORT_60_SCENE_COUNT: { min: number; max: number } = { min: 40, max: 60 };
/** Longo padrão: 8–10 min, cenas de 3–6 s (ver story-formula.ts). */
export const LONG_TOTAL_SECONDS: { min: number; max: number } = { min: 480, max: 600 };

export const TIMELINE_SCENES: TimelineScene[] = [
  { id: 'office', labelPt: 'Escritório — dia', startFrame: 0, endFrame: 75, environment: 'office', camera: 'staticMedium' },
  { id: 'clock', labelPt: 'Relógio — insert de time-lapse', startFrame: 75, endFrame: 90, environment: 'clock', camera: 'clockInsert' },
  { id: 'exit', labelPt: 'Saída do escritório', startFrame: 90, endFrame: 195, environment: 'office', camera: 'pushInFace' },
  { id: 'nightWalk', labelPt: 'Caminhada noturna', startFrame: 195, endFrame: 300, environment: 'nightWalk', camera: 'trackingWalk' },
  { id: 'bedroom', labelPt: 'Quarto — chegada e colapso', startFrame: 300, endFrame: 390, environment: 'bedroom', camera: 'wideBedroom' },
  { id: 'timeLapse', labelPt: 'Noite para o amanhecer — time-lapse', startFrame: 390, endFrame: 450, environment: 'bedroom', camera: 'wideBedroom' },
  { id: 'wakeUp', labelPt: 'Acordar — ainda cansado', startFrame: 450, endFrame: 600, environment: 'bedroom', camera: 'pushInWake' },
  { id: 'endCard', labelPt: 'End-card — SUBSCRIBE', startFrame: 600, endFrame: 692, environment: 'endCard', camera: 'ctaFront' },
];

export const TIMELINE_BEATS: TimelineBeat[] = [
  { id: 'digitando-preocupado', startFrame: 0, endFrame: 45, scene: 'office', labelPt: 'Digitando, preocupado', expression: 'neutralWorried', pose: 'typing', camera: 'staticMedium', audioPt: 'Teclado + tique-taque' },
  { id: 'digitando-cansado', startFrame: 45, endFrame: 75, scene: 'office', labelPt: 'Digitando, já cansado — olhos caídos', expression: 'tiredTyping', pose: 'typing', camera: 'staticMedium', audioPt: 'Teclado mais lento + tique-taque' },
  { id: 'relogio-acelerado', startFrame: 75, endFrame: 90, scene: 'clock', labelPt: 'Insert: relógio gira até as 17h', expression: 'tiredTyping', pose: 'typing', camera: 'clockInsert', audioPt: 'Tique-taque acelerado' },
  { id: 'bocejo-alivio', startFrame: 90, endFrame: 150, scene: 'exit', labelPt: 'Close no rosto: bocejo e alívio', expression: 'yawn', pose: 'leanBackYawn', camera: 'pushInFace', captionId: 'finalmente-sai', audioPt: 'Bocejo + suspiro — "Finalmente, saí!"' },
  { id: 'alivio-sentado', startFrame: 120, endFrame: 150, scene: 'exit', labelPt: 'Alívio sentado, pasta no colo', expression: 'relief', pose: 'sittingRelief', camera: 'pushInFace', captionId: 'finalmente-sai', audioPt: 'Suspiro de alívio' },
  { id: 'saida-porta', startFrame: 150, endFrame: 195, scene: 'exit', labelPt: 'Levanta e sai pela porta, pasta na mão', expression: 'sadWalk', pose: 'standingExit', camera: 'staticMedium', audioPt: 'Porta + passos' },
  { id: 'caminhada-noite', startFrame: 195, endFrame: 300, scene: 'nightWalk', labelPt: 'Caminhada noturna, tracking lateral', expression: 'sadWalk', pose: 'walking', camera: 'trackingWalk', captionId: 'estou-exausto', audioPt: 'Passos + grilos — "Estou exausto!"' },
  { id: 'chegada-quarto', startFrame: 300, endFrame: 345, scene: 'bedroom', labelPt: 'Entra no quarto, parado diante da cama', expression: 'sadWalk', pose: 'standingBedroom', camera: 'wideBedroom', audioPt: 'Porta do quarto' },
  { id: 'colapso-cama', startFrame: 345, endFrame: 390, scene: 'bedroom', labelPt: 'Desaba na cama de roupa, pasta no chão', expression: 'collapse', pose: 'lying', camera: 'wideBedroom', audioPt: 'Baque do corpo na cama' },
  { id: 'noite-amanhecer', startFrame: 390, endFrame: 450, scene: 'timeLapse', labelPt: 'Janela: lua → sol, relógio gira', expression: 'sleep', pose: 'lying', camera: 'wideBedroom', audioPt: 'Silêncio → pássaros (fade-in)' },
  { id: 'dormindo-amanhecer', startFrame: 450, endFrame: 540, scene: 'wakeUp', labelPt: 'Ainda dormindo sob o sol da manhã', expression: 'sleep', pose: 'lying', camera: 'pushInWake', audioPt: 'Pássaros' },
  { id: 'acordando', startFrame: 540, endFrame: 600, scene: 'wakeUp', labelPt: 'Acorda, suspiro, joelhos dobrados', expression: 'waking', pose: 'lyingWaking', camera: 'pushInWake', captionId: 'la-vamos-de-novo', audioPt: 'Suspiro — "Lá vamos nós de novo!"' },
  { id: 'pulo-cta', startFrame: 600, endFrame: 645, scene: 'endCard', labelPt: 'Pulo com poeira nos pés, botão surgindo', expression: 'happyCta', pose: 'jumping', camera: 'ctaFront', audioPt: 'Pop do botão' },
  { id: 'subscribe', startFrame: 645, endFrame: 692, scene: 'endCard', labelPt: 'Polegar para cima, SUBSCRIBE completo', expression: 'smile', pose: 'standingCta', camera: 'ctaFront', audioPt: 'Sino do SUBSCRIBE' },
];

export function getSceneForFrame(frame: number): TimelineScene {
  const clamped = Math.min(TOTAL_FRAMES - 1, Math.max(0, frame));
  return (
    TIMELINE_SCENES.find(
      (scene) => clamped >= scene.startFrame && clamped < scene.endFrame,
    ) ?? TIMELINE_SCENES[TIMELINE_SCENES.length - 1]
  );
}

export function getBeatForFrame(frame: number): TimelineBeat {
  const clamped = Math.min(TOTAL_FRAMES - 1, Math.max(0, frame));
  return (
    TIMELINE_BEATS.find(
      (beat) => clamped >= beat.startFrame && clamped < beat.endFrame,
    ) ?? TIMELINE_BEATS[TIMELINE_BEATS.length - 1]
  );
}

/** Segundo (0–23) de um frame — usado pela tabela de ANALYSIS.md. */
export function frameToSecond(frame: number): number {
  return Math.floor(frame / FPS);
}
