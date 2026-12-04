// Vetor Stickman Library — Short 1: "O celular que explodiu no bolso"
// Galaxy Note 7 (2016). Roteiro 1 de
// ~/workspace/vetor-youtube-analysis/roteiros-viral-5-shorts.md
//
// v2 (2026-12-04) — corrige os 2 problemas apontados pelo Henrique no v1:
// 1) REPETIÇÃO: no v1 as 40 cenas caíam em 5 cenários (office ~24x, clock,
//    nightWalk, bedroom, endCard) porque Note7Scene mapeava `scene` para
//    os sets da demo de 23 s. No v2 cada beat tem um SET PRÓPRIO
//    (Note7SetId) — avião, aeroporto, loja, palco, fábrica, Seul, etc. —
//    mais posição/escala próprias do personagem. Os componentes da
//    biblioteca são BASE; cada cena constrói o que precisa em cima.
// 2) LEGENDA DESCASADA: no v1 a narração vinha em 8 blocos de 4,5–7,5 s
//    (medido: gancho 4,54 s, onda2 7,14 s — estourando as janelas) e a
//    legenda avançava linearmente dentro do beat, sem relação com a fala.
//    No v2 a narração é POR BEAT: cada cena tem o seu `speak` (o texto
//    falado naquela cena, 0–7 palavras) e a legenda É o texto falado, em
//    maiúsculas. O script de áudio mede a duração real de cada clip e
//    grava `note7-timing.ts` (início/duração reais por beat); a cena usa
//    esses tempos medidos para o karaokê palavra a palavra — nunca uma
//    estimativa por contagem de palavras.
//    Beat 36 é silêncio de propósito (a virada: ele olha para a câmera);
//    a legenda dele é um título de tela, não fala — marcado com
//    `silent: true`.
//
// Formato: Short 60 s, 1080x1920, 30 fps, 1800 frames, 40 cenas de 1,5 s
// (45 frames). Legendas e narração em pt-BR. CTA aponta para vetor.blog
// (sem slug inventado).

import type { CameraShotId, ExpressionId, PoseId, SceneId } from './types';
import { FPS } from './types';

export const NOTE7_FPS = FPS;
export const NOTE7_TOTAL_SECONDS = 60;
export const NOTE7_TOTAL_FRAMES = NOTE7_TOTAL_SECONDS * FPS; // 1800
export const NOTE7_SCENE_FRAMES = 45; // 1,5 s por cena
export const NOTE7_SCENE_COUNT = 40;

export const NOTE7_TITLE =
  'O celular de R$ 4 mil que explodiu no bolso — e a empresa fez o impensável';

/** Cenário próprio de cada cena do Note 7 (desenhado em Note7Scene.tsx). */
export type Note7SetId =
  | 'pocket' // bolso em chamas, close no celular
  | 'calendar' // calendário gigante de parede
  | 'seoul' // mapa + skyline de Seul, relógio 17h
  | 'stage' // palco da coletiva de imprensa, microfones
  | 'counter' // contador gigante de casos
  | 'trophy' // celular como troféu no pedestal
  | 'battery' // bateria gigante com raio e fumaça
  | 'stamp' // carimbo RECALL gigante
  | 'boxes' // pilha de caixas do recall
  | 'boxNew' // caixa nova aberta, celular novo
  | 'airplane' // cabine de avião, janelas, luz de emergência
  | 'cabin' // fumaça na cabine, passageiros em silhueta
  | 'airport' // terminal, placa NOTE 7 PROIBIDO, esteira
  | 'security' // segurança balançando a cabeça
  | 'factory' // fábrica, engenheiros, bateria na mesa
  | 'factoryOff' // fábrica apagando as luzes, logo riscado
  | 'worldmap' // mapa-múndi com pontos de incêndio
  | 'whiteboard' // quadro com "bateria" sublinhado
  | 'door' // porta se fechando, escuro
  | 'crown' // coroa de papel caindo
  | 'endCard'; // sunburst amarelo + botão INSCREVA-SE

export interface Note7Caption {
  /** Texto como aparece na tela (maiúsculas). No v2 = o texto falado. */
  text: string;
  /** Palavras da legenda, na ordem. */
  words: string[];
  /** Índices das palavras de impacto (palavras-chave do roteiro). */
  keywordIndexes: number[];
}

export interface Note7Beat {
  id: string;
  /** Índice da cena, 0–39. */
  index: number;
  startFrame: number;
  endFrame: number;
  scene: SceneId;
  expression: ExpressionId;
  pose: PoseId;
  camera: CameraShotId;
  caption: Note7Caption;
  /** Ação do stickman, em pt-BR (do roteiro). */
  actionPt: string;
  /** Cenário próprio desta cena (v2). */
  set: Note7SetId;
  /** Posição horizontal do personagem nesta cena (left px, 1080 de largura). */
  charLeft: number;
  /** Escala do personagem nesta cena (1 = normal). */
  charScale: number;
  /** Texto falado NESTA cena (pt-BR). A legenda é este texto em caps. */
  speak: string;
  /** Verdadeiro na virada (beat 36): silêncio, sem fala; legenda é título. */
  silent?: boolean;
  /** Desenha chama + fumaça de celular pegando fogo. */
  fire?: boolean;
  /** Desenha pilha de caixas (recall / destruição). */
  boxes?: boolean;
  /** Desenha placa de proibido (aeroporto). */
  bannedSign?: boolean;
}

function caption(text: string, keywordIndexes: number[]): Note7Caption {
  return { text, words: text.split(' '), keywordIndexes };
}

/**
 * 40 cenas × 1,5 s. `speak` é a narração completa, repartida por cena:
 * cada cena fala 1–4 palavras (maioria 2–3), a uma velocidade natural.
 *
 * v3 (2026-12-04) — fim da aceleração: no v2, 19 beats estavam em v130
 * e 13 em v115 (só 7 em v100) porque a voz Helio era lenta (~1,8
 * palavra/s). A v3 troca a voz para pt-BR-AntonioNeural (Edge TTS, via
 * `scripts/edge_tts_ws.py` — o edge-tts direto continua bloqueado por
 * TLS/proxy, e o pt-BR-ThiagoNeural NÃO existe mais no serviço: o
 * servidor responde "Unsupported voice"; AntonioNeural é o masculino
 * pt-BR disponível). Antonio fala ~2,7 palavras/s em ritmo natural
 * (+0%), então TODOS os beats cabem em v100 — medido beat a beat
 * (total falado 40,5 s em 60 s). O único beat reescrito foi o 5:
 * "setembro 2016" (1,77 s, números são lentos) virou "setembro 16"
 * (1,34 s); o ano continua visível no calendário do set. Regra
 * mantida: se a fala não cabe, a fala é reescrita — nunca acelerada.
 * Total: 107 palavras em 60 s.
 */
export const NOTE7_BEATS: Note7Beat[] = [
  { id: 'n01-celular-explodiu', index: 0, startFrame: 0, endFrame: 45, scene: 'office', expression: 'neutralWorried', pose: 'standingExit', camera: 'pushInFace', caption: caption('UM CELULAR EXPLODIU', [1]), actionPt: 'Susto, celular na mão soltando fumaça', set: 'pocket', charLeft: 430, charScale: 1.05, speak: 'Um celular explodiu', fire: true },
  { id: 'n02-no-bolso', index: 1, startFrame: 45, endFrame: 90, scene: 'office', expression: 'neutralWorried', pose: 'leanBackYawn', camera: 'pushInFace', caption: caption('NO BOLSO', [1]), actionPt: 'Olha o bolso queimado, mãos na cabeça', set: 'pocket', charLeft: 300, charScale: 0.95, speak: 'no bolso', fire: true },
  { id: 'n03-nao-era-velho', index: 2, startFrame: 90, endFrame: 135, scene: 'office', expression: 'neutralWorried', pose: 'standingExit', camera: 'staticMedium', caption: caption('NÃO ERA VELHO', [2]), actionPt: 'Aponta para o calendário na parede', set: 'calendar', charLeft: 520, charScale: 0.9, speak: 'não era velho' },
  { id: 'n04-lancamento-do-ano', index: 3, startFrame: 135, endFrame: 180, scene: 'office', expression: 'smile', pose: 'standingExit', camera: 'staticMedium', caption: caption('LANÇAMENTO DO ANO', [0]), actionPt: 'Mostra o celular como um troféu', set: 'trophy', charLeft: 380, charScale: 1, speak: 'lançamento do ano' },
  { id: 'n05-setembro-2016', index: 4, startFrame: 180, endFrame: 225, scene: 'clock', expression: 'neutralWorried', pose: 'standingExit', camera: 'staticMedium', caption: caption('SETEMBRO 16', [0]), actionPt: 'Calendário virando até setembro de 2016', set: 'calendar', charLeft: 430, charScale: 0.9, speak: 'setembro 16' },
  { id: 'n06-seul-cinco', index: 5, startFrame: 225, endFrame: 270, scene: 'clock', expression: 'neutralWorried', pose: 'standingExit', camera: 'staticMedium', caption: caption('SEUL, ÀS CINCO', [0]), actionPt: 'Aponta para o mapa, relógio marcando 17h', set: 'seoul', charLeft: 560, charScale: 0.9, speak: 'Seul, às cinco' },
  { id: 'n07-samsung-imprensa', index: 6, startFrame: 270, endFrame: 315, scene: 'office', expression: 'neutralWorried', pose: 'standingExit', camera: 'staticMedium', caption: caption('CHAMOU A IMPRENSA', [2]), actionPt: 'Segura o convite da coletiva de imprensa', set: 'stage', charLeft: 340, charScale: 1, speak: 'chamou a imprensa' },
  { id: 'n08-trinta-e-cinco', index: 7, startFrame: 315, endFrame: 360, scene: 'office', expression: 'tiredTyping', pose: 'typing', camera: 'staticMedium', caption: caption('TRINTA E CINCO', [0, 1]), actionPt: 'Conta nos dedos, incrédulo', set: 'counter', charLeft: 480, charScale: 0.95, speak: 'trinta e cinco' },
  { id: 'n09-pegaram-fogo', index: 8, startFrame: 360, endFrame: 405, scene: 'office', expression: 'neutralWorried', pose: 'standingExit', camera: 'pushInFace', caption: caption('JÁ PEGARAM FOGO', [2]), actionPt: 'O celular esquenta, ele solta e recua', set: 'battery', charLeft: 400, charScale: 1.05, speak: 'já pegaram fogo', fire: true },
  { id: 'n10-galaxy-note7', index: 9, startFrame: 405, endFrame: 450, scene: 'office', expression: 'smile', pose: 'standingExit', camera: 'staticMedium', caption: caption('GALAXY NOTE 7', [0, 1, 2]), actionPt: 'Mostra o celular como um troféu', set: 'trophy', charLeft: 300, charScale: 1, speak: 'Galaxy Note 7' },
  { id: 'n11-melhor-celular', index: 10, startFrame: 450, endFrame: 495, scene: 'office', expression: 'smile', pose: 'standingExit', camera: 'staticMedium', caption: caption('MELHOR DO MUNDO', [0]), actionPt: 'Celular no pedestal, holofote', set: 'trophy', charLeft: 520, charScale: 1.1, speak: 'melhor do mundo' },
  { id: 'n12-bateria-explodia', index: 11, startFrame: 495, endFrame: 540, scene: 'office', expression: 'neutralWorried', pose: 'standingExit', camera: 'pushInFace', caption: caption('A BATERIA EXPLODIA', [1]), actionPt: 'A bateria incha e solta fumaça', set: 'battery', charLeft: 430, charScale: 1, speak: 'a bateria explodia', fire: true },
  { id: 'n13-samsung-recolheu', index: 12, startFrame: 540, endFrame: 585, scene: 'office', expression: 'tiredTyping', pose: 'typing', camera: 'staticMedium', caption: caption('A SAMSUNG RECOLHEU', [1]), actionPt: 'Carimba "RECALL" num papel gigante', set: 'stamp', charLeft: 360, charScale: 0.95, speak: 'A Samsung recolheu' },
  { id: 'n14-dois-milhoes', index: 13, startFrame: 585, endFrame: 630, scene: 'exit', expression: 'sadWalk', pose: 'walking', camera: 'trackingWalk', caption: caption('DOIS MILHÕES E MEIO', [0, 1]), actionPt: 'Pilha de caixas crescendo atrás dele', set: 'boxes', charLeft: 380, charScale: 1, speak: 'dois milhões e meio', boxes: true },
  { id: 'n15-de-aparelhos', index: 14, startFrame: 630, endFrame: 675, scene: 'exit', expression: 'sadWalk', pose: 'walking', camera: 'trackingWalk', caption: caption('DE APARELHOS', [1]), actionPt: 'As caixas cobrem a porta', set: 'boxes', charLeft: 520, charScale: 0.9, speak: 'de aparelhos', boxes: true },
  { id: 'n16-celular-novo', index: 15, startFrame: 675, endFrame: 720, scene: 'office', expression: 'relief', pose: 'sittingRelief', camera: 'staticMedium', caption: caption('UM CELULAR NOVO', [2]), actionPt: 'Recebe a caixa nova, aliviado', set: 'boxNew', charLeft: 400, charScale: 1, speak: 'um celular novo' },
  { id: 'n17-para-cada-cliente', index: 16, startFrame: 720, endFrame: 765, scene: 'office', expression: 'relief', pose: 'sittingRelief', camera: 'staticMedium', caption: caption('PARA CADA CLIENTE', [2]), actionPt: 'Abre a caixa devagar, desconfiado', set: 'boxNew', charLeft: 480, charScale: 0.95, speak: 'para cada cliente' },
  { id: 'n18-celular-novo-2', index: 17, startFrame: 765, endFrame: 810, scene: 'office', expression: 'neutralWorried', pose: 'standingExit', camera: 'pushInFace', caption: caption('O CELULAR NOVO', [2]), actionPt: 'O celular novo na mão, ele desconfia', set: 'boxNew', charLeft: 340, charScale: 1.05, speak: 'o celular novo' },
  { id: 'n19-pegou-fogo-tambem', index: 18, startFrame: 810, endFrame: 855, scene: 'office', expression: 'neutralWorried', pose: 'standingExit', camera: 'pushInFace', caption: caption('PEGOU FOGO TAMBÉM', [1]), actionPt: 'O celular novo solta fumaça na mão dele', set: 'battery', charLeft: 430, charScale: 1, speak: 'pegou fogo também', fire: true },
  { id: 'n20-explodiu-dentro', index: 19, startFrame: 855, endFrame: 900, scene: 'office', expression: 'neutralWorried', pose: 'sittingRelief', camera: 'staticMedium', caption: caption('EXPLODIU DENTRO', [0]), actionPt: 'Sentado no avião, luz de emergência', set: 'airplane', charLeft: 380, charScale: 0.95, speak: 'explodiu dentro' },
  { id: 'n21-de-um-aviao', index: 20, startFrame: 900, endFrame: 945, scene: 'office', expression: 'neutralWorried', pose: 'sittingRelief', camera: 'staticMedium', caption: caption('DE UM AVIÃO', [2]), actionPt: 'Janela do avião, asa lá fora', set: 'airplane', charLeft: 520, charScale: 0.9, speak: 'de um avião', fire: true },
  { id: 'n22-outro-no-bolso', index: 21, startFrame: 945, endFrame: 990, scene: 'office', expression: 'tiredTyping', pose: 'standingExit', camera: 'staticMedium', caption: caption('OUTRO NO BOLSO', [2]), actionPt: 'Aponta o bolso, outro celular queimado', set: 'cabin', charLeft: 400, charScale: 1, speak: 'outro no bolso' },
  { id: 'n23-de-um-passageiro', index: 22, startFrame: 990, endFrame: 1035, scene: 'office', expression: 'sadWalk', pose: 'standingExit', camera: 'staticMedium', caption: caption('DE UM PASSAGEIRO', [2]), actionPt: 'Passageiros se levantando, alarme', set: 'cabin', charLeft: 480, charScale: 0.95, speak: 'de um passageiro' },
  { id: 'n24-companhias-proibiram', index: 23, startFrame: 1035, endFrame: 1080, scene: 'nightWalk', expression: 'sadWalk', pose: 'walking', camera: 'trackingWalk', caption: caption('AS AÉREAS PROIBIRAM', [1]), actionPt: 'Placa "NOTE 7 PROIBIDO" no aeroporto', set: 'airport', charLeft: 360, charScale: 1, speak: 'as aéreas proibiram', bannedSign: true },
  { id: 'n25-note7-nos-voos', index: 24, startFrame: 1080, endFrame: 1125, scene: 'nightWalk', expression: 'sadWalk', pose: 'walking', camera: 'trackingWalk', caption: caption('PROIBIDO NOS VOOS', [0]), actionPt: 'Esteira do aeroporto, malas paradas', set: 'airport', charLeft: 520, charScale: 0.9, speak: 'proibido nos voos', bannedSign: true },
  { id: 'n26-nem-desligado', index: 25, startFrame: 1125, endFrame: 1170, scene: 'exit', expression: 'sadWalk', pose: 'standingExit', camera: 'staticMedium', caption: caption('NEM DESLIGADO', [1]), actionPt: 'Guarda o celular, segurança balança a cabeça', set: 'security', charLeft: 430, charScale: 1, speak: 'nem desligado' },
  { id: 'n27-samsung-nao-tinha', index: 26, startFrame: 1170, endFrame: 1215, scene: 'office', expression: 'tiredTyping', pose: 'typing', camera: 'staticMedium', caption: caption('SAMSUNG NÃO TINHA', [0]), actionPt: 'Engenheiros olhando a bateria, sem resposta', set: 'factory', charLeft: 380, charScale: 0.95, speak: 'Samsung não tinha' },
  { id: 'n28-o-que-consertar', index: 27, startFrame: 1215, endFrame: 1260, scene: 'office', expression: 'tiredTyping', pose: 'typing', camera: 'staticMedium', caption: caption('O QUE CONSERTAR', [2]), actionPt: 'A bateria aberta na mesa, fios soltos', set: 'factory', charLeft: 500, charScale: 0.9, speak: 'o que consertar' },
  { id: 'n29-em-outubro', index: 28, startFrame: 1260, endFrame: 1305, scene: 'clock', expression: 'neutralWorried', pose: 'standingExit', camera: 'clockInsert', caption: caption('EM OUTUBRO', [1]), actionPt: 'Calendário virando as páginas rápido', set: 'calendar', charLeft: 430, charScale: 0.9, speak: 'em outubro' },
  { id: 'n30-depois-do-lancamento', index: 29, startFrame: 1305, endFrame: 1350, scene: 'clock', expression: 'neutralWorried', pose: 'standingExit', camera: 'clockInsert', caption: caption('ELA MATOU', [1]), actionPt: 'Conta os dias no calendário, chocado', set: 'calendar', charLeft: 360, charScale: 0.95, speak: 'ela matou' },
  { id: 'n31-o-proprio-celular', index: 30, startFrame: 1350, endFrame: 1395, scene: 'exit', expression: 'sadWalk', pose: 'standingExit', camera: 'trackingWalk', caption: caption('O PRÓPRIO CELULAR', [1]), actionPt: 'Empurra a caixa do Note 7 para fora do quadro', set: 'factoryOff', charLeft: 430, charScale: 1, speak: 'o próprio celular' },
  { id: 'n32-dois-milhoes-2', index: 31, startFrame: 1395, endFrame: 1440, scene: 'bedroom', expression: 'collapse', pose: 'lying', camera: 'wideBedroom', caption: caption('DOIS MILHÕES', [0, 1]), actionPt: 'Montanha de caixas virando poeira', set: 'boxes', charLeft: 300, charScale: 0.9, speak: 'dois milhões', boxes: true },
  { id: 'n33-de-aparelhos-destruidos', index: 32, startFrame: 1440, endFrame: 1485, scene: 'bedroom', expression: 'collapse', pose: 'lying', camera: 'wideBedroom', caption: caption('APARELHOS DESTRUÍDOS', [0, 1]), actionPt: 'A poeira cobre a cama', set: 'boxes', charLeft: 520, charScale: 0.85, speak: 'aparelhos destruídos', boxes: true },
  { id: 'n34-melhor-durou-nada', index: 33, startFrame: 1485, endFrame: 1530, scene: 'bedroom', expression: 'sadWalk', pose: 'standingBedroom', camera: 'wideBedroom', caption: caption('MELHOR DO MUNDO', [0]), actionPt: 'Segura o celular quebrado como um troféu vazio', set: 'trophy', charLeft: 430, charScale: 1, speak: 'melhor do mundo' },
  { id: 'n35-durou-54-dias', index: 34, startFrame: 1530, endFrame: 1575, scene: 'bedroom', expression: 'sadWalk', pose: 'standingBedroom', camera: 'wideBedroom', caption: caption('CINQUENTA E QUATRO', [0, 1, 2]), actionPt: 'Coroa de papel caindo no chão', set: 'crown', charLeft: 380, charScale: 0.95, speak: 'cinquenta e quatro' },
  { id: 'n36-virada-silencio', index: 35, startFrame: 1575, endFrame: 1620, scene: 'office', expression: 'waking', pose: 'standingExit', camera: 'pushInFace', caption: caption('A VIRADA', [1]), actionPt: 'Silêncio. Ele olha para a câmera', set: 'door', charLeft: 430, charScale: 1.1, speak: '', silent: true },
  { id: 'n37-conserto-era-o-problema', index: 36, startFrame: 1620, endFrame: 1665, scene: 'office', expression: 'neutralWorried', pose: 'standingExit', camera: 'pushInFace', caption: caption('O CONSERTO FALHOU', [1]), actionPt: 'O celular de reposição pega fogo na mesa', set: 'battery', charLeft: 400, charScale: 1.05, speak: 'o conserto falhou', fire: true },
  { id: 'n38-antes-de-comprar', index: 37, startFrame: 1665, endFrame: 1710, scene: 'endCard', expression: 'smile', pose: 'standingCta', camera: 'ctaFront', caption: caption('ANTES DE COMPRAR', [0]), actionPt: 'Aponta para o logo vetor.blog', set: 'endCard', charLeft: 430, charScale: 1, speak: 'antes de comprar' },
  { id: 'n39-ve-o-review', index: 38, startFrame: 1710, endFrame: 1755, scene: 'endCard', expression: 'happyCta', pose: 'jumping', camera: 'ctaFront', caption: caption('VÊ O REVIEW', [1, 2]), actionPt: 'Pula, polegar para cima', set: 'endCard', charLeft: 430, charScale: 1, speak: 'vê o review' },
  { id: 'n40-inscreva-se', index: 39, startFrame: 1755, endFrame: 1800, scene: 'endCard', expression: 'happyCta', pose: 'standingCta', camera: 'ctaFront', caption: caption('INSCREVA-SE', [0]), actionPt: 'Botão vermelho com sino, pop (easing pico)', set: 'endCard', charLeft: 430, charScale: 1, speak: 'Inscreva-se' },
];

export function getNote7BeatForFrame(frame: number): Note7Beat {
  const clamped = Math.min(NOTE7_TOTAL_FRAMES - 1, Math.max(0, frame));
  const index = Math.min(NOTE7_SCENE_COUNT - 1, Math.floor(clamped / NOTE7_SCENE_FRAMES));
  return NOTE7_BEATS[index];
}

/** Narração completa do roteiro, em pt-BR (Edge TTS pt-BR-AntonioNeural, v3).
 *  O pt-BR-ThiagoNeural não existe mais no serviço Edge (removido;
 *  ver scripts/edge_tts_ws.py). */
export const NOTE7_NARRATION_FULL = NOTE7_BEATS.map((b) => b.speak)
  .filter(Boolean)
  .join(' ');

/**
 * Tempos MEDIDOS da narração v3, gerados pelo script de áudio
 * (`scripts/generate-note7-audio-v3.mjs`) a partir das durações reais de
 * cada clip TTS (pt-BR-AntonioNeural, ritmo natural, v100 — sem
 * aceleração). `note7-timing.ts` é gerado por esse script — NÃO edite
 * à mão. A cena usa estes tempos para o karaokê palavra a palavra.
 */
export interface Note7WordTiming {
  /** Início real da palavra, em segundos. */
  start: number;
  /** Fim real da palavra, em segundos. */
  end: number;
  word: string;
}

export interface Note7BeatTiming {
  beatIndex: number;
  /** Início real do clip, em segundos (pode deslocar se o anterior estourou). */
  start: number;
  /** Duração real do clip, em segundos. */
  duration: number;
  /** Velocidade TTS usada (100 = natural). */
  speed: number;
  words: Note7WordTiming[];
}

/** SFX do Short — sintetizados com ffmpeg (sem música com direitos). */
export const NOTE7_AUDIO = {
  file: 'audio/note7-short-mix-v3.mp3',
  durationSeconds: 60,
  loudnessLufs: -14,
  /** Explosão do gancho (boom sintetizado). */
  boomSeconds: 0.2,
  /** Passos nas cenas de caminhada (beats 10, 18, 21, 29, 36). */
  footstepsSeconds: [13.8, 14.4, 26.1, 26.7, 30.3, 30.9, 42.3, 42.9, 52.8, 53.4],
  /** Pop do botão INSCREVA-SE (cena 39). */
  popSeconds: 1710 / 30,
  windBed: 'ruído marrom filtrado (vento noturno), volume baixo, 0–60 s',
  music: 'nenhuma — sem música com direitos autorais',
} as const;

export const NOTE7_CTA_TEXT = 'Antes de comprar o seu próximo celular, vê o review no vetor.blog. Inscreva-se.';
