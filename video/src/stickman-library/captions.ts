// Vetor Stickman Library — legendas e narração em pt-BR.
// REGRA: legendas e áudio são em português do Brasil. As frases em inglês da
// referência aparecem apenas no campo `originalEn`, como referência — nunca
// na tela e nunca na narração.
//
// Traduções (mesmo impacto, mesma palavra-chave em verde):
//   "FINALLY I'M OFF"    -> "FINALMENTE, SAÍ!"        (verde: FINALMENTE)
//   "I'M SO TIRED!"      -> "ESTOU EXAUSTO!"         (verde: ESTOU)
//   "HERE WE GO AGAIN!"  -> "LÁ VAMOS NÓS DE NOVO!"  (verde: LÁ VAMOS)
//
// Karaokê, como na referência (confirmado na planilha de contato 1 fps):
// a palavra ativa fica verde (#39FF14) e as demais ficam brancas, todas com
// contorno preto grosso. A palavra verde "anda": em "FINALMENTE, SAÍ!" o
// verde começa em FINALMENTE e passa para SAÍ!; em "ESTOU EXAUSTO!" começa
// em ESTOU e passa para EXAUSTO!; em "LÁ VAMOS NÓS DE NOVO!" termina em
// NOVO!. O campo `keyword` marca a palavra de impacto da frase, não a
// palavra ativa do instante — a palavra ativa é calculada por frame.

import type { CaptionLine, CaptionState, NarrationLine } from './types';
import { CAPTION_GREEN, CAPTION_OUTLINE, CAPTION_WHITE } from './palette';

export const CAPTION_STYLE = {
  /** Fonte condensada e bold, como na referência. */
  fontFamily: "'Arial Narrow', 'Helvetica Neue Condensed', 'Archivo', sans-serif",
  fontWeight: 900,
  /** Tamanho em px na escala 1080x1920. v2: reduzido para caber em 1080 px
   * com margem — "LÁ VAMOS NÓS DE NOVO!" (5 palavras) era cortado a 92/118 px. */
  fontSizePx: 72,
  fontSizeLastLinePx: 88,
  fill: CAPTION_WHITE,
  activeFill: CAPTION_GREEN,
  outline: CAPTION_OUTLINE,
  /** Espessura do contorno preto. */
  strokeWidthPx: 10,
  /** Posição: terço inferior, centralizada. */
  bottomPx: 150,
  lineHeight: 1.05,
  textTransform: 'uppercase' as const,
} as const;

/**
 * Janelas verificadas quadro a quadro (amostras a cada 0,5 s) na referência:
 * - "FINALMENTE, SAÍ!": presente 3,5–5,0 s → frames 105–165. Correta.
 * - "ESTOU EXAUSTO!": presente 7,0–8,9 s → frames 210–267 (a primeira
 *   versão desta biblioteca tinha 225–285, atrasada ~0,5–1 s).
 * - "LÁ VAMOS NÓS DE NOVO!": presente 17,2–18,8 s → frames 517–562
 *   (a primeira versão tinha 555–585, atrasada ~1 s).
 * O karaokê reparte as palavras em fatias iguais da janela — aproximação
 * suficiente: na referência, a palavra verde muda a cada ~0,5 s.
 */
export const CAPTION_LINES: CaptionLine[] = [
  {
    id: 'finalmente-sai',
    textPt: 'FINALMENTE, SAÍ!',
    originalEn: "FINALLY I'M OFF",
    words: [
      { text: 'FINALMENTE,', keyword: true },
      { text: 'SAÍ!', keyword: false },
    ],
    startFrame: 105,
    endFrame: 165,
    scene: 'office',
  },
  {
    id: 'estou-exausto',
    textPt: 'ESTOU EXAUSTO!',
    originalEn: "I'M SO TIRED!",
    words: [
      { text: 'ESTOU', keyword: true },
      { text: 'EXAUSTO!', keyword: false },
    ],
    startFrame: 210,
    endFrame: 267,
    scene: 'nightWalk',
  },
  {
    id: 'la-vamos-de-novo',
    textPt: 'LÁ VAMOS NÓS DE NOVO!',
    originalEn: 'HERE WE GO AGAIN!',
    words: [
      { text: 'LÁ', keyword: true },
      { text: 'VAMOS', keyword: true },
      { text: 'NÓS', keyword: false },
      { text: 'DE', keyword: false },
      { text: 'NOVO!', keyword: false },
    ],
    startFrame: 517,
    endFrame: 562,
    scene: 'wakeUp',
  },
];

/** Texto do botão do end-card — pt-BR (v2: era "SUBSCRIBE" em inglês). */
export const CTA_BUTTON_TEXT = 'INSCREVA-SE';

/**
 * Legenda ativa num dado frame, com a palavra do karaokê.
 * A palavra ativa avança linearmente com o progresso da linha:
 * cada palavra ocupa uma fatia igual da duração da legenda.
 */
export function getCaptionForFrame(frame: number): CaptionState | null {
  const line = CAPTION_LINES.find(
    (candidate) => frame >= candidate.startFrame && frame < candidate.endFrame,
  );
  if (!line) return null;
  const progress =
    (frame - line.startFrame) / (line.endFrame - line.startFrame);
  const activeWordIndex = Math.min(
    line.words.length - 1,
    Math.floor(progress * line.words.length),
  );
  return { line, activeWordIndex };
}

/** Cor de uma palavra da legenda num dado frame (verde = palavra ativa). */
export function captionWordFill(
  line: CaptionLine,
  wordIndex: number,
  frame: number,
): string {
  const state = getCaptionForFrame(frame);
  if (state && state.line.id === line.id && state.activeWordIndex === wordIndex) {
    return CAPTION_GREEN;
  }
  return CAPTION_WHITE;
}

export const NARRATION: NarrationLine[] = [
  {
    id: 'narracao-finalmente',
    textPt: 'Finalmente, saí!',
    originalEn: "Finally, I'm off!",
    startFrame: 105,
    endFrame: 165,
  },
  {
    id: 'narracao-exausto',
    textPt: 'Estou exausto!',
    originalEn: "I'm so tired!",
    startFrame: 210,
    endFrame: 267,
  },
  {
    id: 'narracao-de-novo',
    textPt: 'Lá vamos nós de novo!',
    originalEn: 'Here we go again!',
    startFrame: 517,
    endFrame: 562,
  },
];

/** Narração: edge-tts, pt-BR, mesma voz já usada pelo Vetor. */
export const NARRATION_CONFIG = {
  language: 'pt-BR',
  voice: 'pt-BR-ThiagoNeural',
  engine: 'edge-tts',
  /** Velocidade usada pelo worker do Vetor (EDGE_TTS_RATE). */
  rate: '+5%',
} as const;

/**
 * Áudio do piloto v3 — mix pronto em `video/public/audio/stickman-v3-mix.mp3`,
 * ligado na composição `StickmanLibraryDemo` via `<Audio staticFile(...) />`.
 * Gerado por `video/scripts/generate-stickman-v3-audio.mjs` (23,07 s, 44,1 kHz
 * estéreo, normalizado a ~-14 LUFS, duas passadas loudnorm).
 *
 * ATENÇÃO — voz do v3: o edge-tts não funcionou no ambiente de render
 * (WebSocket wss://speech.platform.bing.com bloqueado: TLS direto falha e
 * o proxy quebra o handshake). A narração do v3 foi gerada com a síntese de
 * voz da plataforma (`/opt/hatch/bin/tts`, skill spoken-audio), voz Helio
 * (avocado_v2:MAI_03, masculina), pt-BR, velocidade 105 (150 na 3ª fala,
 * para caber na janela de 1,50 s) — e NÃO com a ThiagoNeural. Para a
 * produção final, rodar o script num ambiente com acesso ao edge-tts e
 * trocar a voz de volta para `pt-BR-ThiagoNeural`.
 */
export const AUDIO_MIX_V3 = {
  file: 'audio/stickman-v3-mix.mp3',
  durationSeconds: 692 / 30,
  loudnessLufs: -14,
  narration: [
    { id: 'narracao-finalmente', atSeconds: 105 / 30, durationSeconds: 1.6 },
    { id: 'narracao-exausto', atSeconds: 210 / 30, durationSeconds: 1.93 },
    { id: 'narracao-de-novo', atSeconds: 517 / 30, durationSeconds: 1.32 },
  ],
  footstepsSeconds: [204, 222, 240, 258, 276, 294].map((f) => f / 30),
  popSeconds: 600 / 30,
  windBed: 'ruído marrom filtrado (vento noturno), volume baixo, 0–23,07 s',
  music: 'nenhuma — sem música com direitos autorais',
} as const;

/** Efeitos sonoros por beat — sincronizados ao frame, não à legenda. */
export const SFX_CUES: { startFrame: number; endFrame: number; sfxPt: string }[] = [
  { startFrame: 0, endFrame: 75, sfxPt: 'Teclado digitando + tique-taque do relógio' },
  { startFrame: 75, endFrame: 90, sfxPt: 'Tique-taque acelerado (time-lapse do relógio)' },
  { startFrame: 105, endFrame: 150, sfxPt: 'Bocejo longo + suspiro de alívio' },
  { startFrame: 150, endFrame: 195, sfxPt: 'Porta abrindo + passos' },
  { startFrame: 195, endFrame: 300, sfxPt: 'Passos na calçada + grilos + vento noturno' },
  { startFrame: 300, endFrame: 390, sfxPt: 'Porta do quarto + baque do corpo na cama' },
  { startFrame: 390, endFrame: 450, sfxPt: 'Silêncio + pássaros ao amanhecer (fade-in)' },
  { startFrame: 450, endFrame: 600, sfxPt: 'Suspiro ao acordar + pássaros' },
  { startFrame: 600, endFrame: 692, sfxPt: 'Pop do botão + sino do INSCREVA-SE' },
];
