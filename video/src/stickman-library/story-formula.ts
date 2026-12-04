// Vetor Stickman Library — fórmula de roteiro (vale para stickman).
// Narração e legendas sempre em pt-BR (edge-tts, pt-BR-ThiagoNeural).
//
// A fórmula tem 4 beats, nessa ordem, sem pular nenhum:
//   1. Algo absurdo — hook imediato, nos primeiros 3 s
//   2. Ano, lugar, hora — contexto factual ("Em 1987, em [lugar], às 3h...")
//   3. O problema cresce — escalada em degraus, cada cena pior que a anterior
//   4. Final com virada — twist que recontextualiza tudo
//
// Dois formatos padrão da biblioteca (não há formato de 3–5 min como padrão):
//   - Short de 60 s: o formato padrão. Cenas de 1 a 1,5 s = 40 a 60 cenas.
//     O curta de 23 s da referência (692 frames) é apenas o MODELO VISUAL
//     (personagem, cenários, câmera, legendas) — não é mais o padrão de duração.
//   - Longo de 8–10 min: a mesma fórmula expandida em capítulos, com
//     mini-viradas ao fim de cada ato e uma virada final maior. O Short de
//     60 s funciona como trailer do longo.

import { FPS } from './types';

export type StoryBeatId =
  | 'hookAbsurdo'
  | 'contexto'
  | 'escalada'
  | 'virada'
  | 'cta';

export interface StoryBeatSpec {
  id: StoryBeatId;
  labelPt: string;
  /** Início e fim em segundos (no formato a que o beat pertence). */
  startSec: number;
  endSec: number;
  purposePt: string;
  rulesPt: string[];
}

export interface EscalationWave {
  id: string;
  labelPt: string;
  startSec: number;
  endSec: number;
  /** O que piora nesta onda, em relação à anterior. */
  escalationPt: string;
}

/** Os 4 beats da fórmula, com o papel de cada um. */
export const STORY_FORMULA: StoryBeatSpec[] = [
  {
    id: 'hookAbsurdo',
    labelPt: '1. Algo absurdo',
    startSec: 0,
    endSec: 3,
    purposePt:
      'Prender no primeiro instante: uma imagem ou frase impossível de ignorar, antes de qualquer contexto.',
    rulesPt: [
      'Nos primeiros 3 s, sem exceção — no Short e no longo (no longo, o hook tem até 30 s, mas a frase absurda vem nos 3 primeiros segundos).',
      'Mostrar, não explicar: o absurdo é visual (um brilho no escuro, uma porta que não deveria abrir, um objeto no lugar errado).',
      'Uma única ideia por hook. Se precisar de duas frases para explicar, não é hook.',
    ],
  },
  {
    id: 'contexto',
    labelPt: '2. Ano, lugar, hora',
    startSec: 3,
    endSec: 8,
    purposePt:
      'Ancorar o absurdo no real: "Em 1987, em Goiânia, às 3h da manhã..." — o espectador passa a acreditar que aquilo aconteceu.',
    rulesPt: [
      'Sempre os três dados: ano, lugar e hora. Falta um, e a história vira lenda.',
      'Os dados são factuais e verificáveis — o QA do Vetor deve conferir ano, lugar e hora antes da publicação.',
      'Contexto curto: no Short, 5 s; no longo, até 90 s, com o mundo da história apresentado em capítulos.',
    ],
  },
  {
    id: 'escalada',
    labelPt: '3. O problema cresce',
    startSec: 8,
    endSec: 50,
    purposePt:
      'Escalar em degraus: cada cena é pior que a anterior. O espectador precisa sentir que não há saída — para a virada ter força.',
    rulesPt: [
      'Escalada em 3 ondas no Short (8–22 s, 22–36 s, 36–50 s) e em 3 atos no longo (2–7 min).',
      'Cada onda/ato termina pior do que começou, e começa pior do que a onda anterior terminou.',
      'Nunca repetir o mesmo degrau com outra roupagem: se a onda 2 é "mais do mesmo", corte-a.',
    ],
  },
  {
    id: 'virada',
    labelPt: '4. Final com virada',
    startSec: 50,
    endSec: 57,
    purposePt:
      'Recontextualizar tudo: o twist revela que o que o espectador entendeu até aqui estava incompleto — ou invertido.',
    rulesPt: [
      'A virada precisa ser consequência das cenas anteriores, não um fato jogado do nada: ao rever, o espectador tem que pensar "estava na minha cara".',
      'Uma virada só por Short. No longo, uma mini-virada ao fim de cada ato + a virada final maior.',
      'Depois da virada, no máximo uma frase de fechamento. Explicar a virada mata a virada.',
    ],
  },
  {
    id: 'cta',
    labelPt: 'CTA — inscreva-se',
    startSec: 57,
    endSec: 60,
    purposePt: 'Converter a emoção da virada em inscrição, no end-card amarelo.',
    rulesPt: [
      'Sempre o end-card da biblioteca (sunburst amarelo, botão SUBSCRIBE, polegar para cima).',
      'No longo, o epílogo (9–10 min) faz o papel do CTA, com a mesma identidade visual.',
    ],
  },
];

/** Regra de ouro dos Shorts: 1 a 1,5 s por cena. */
export const SHORT_SCENE_MIN_SEC = 1;
export const SHORT_SCENE_MAX_SEC = 1.5;
export const SHORT_TOTAL_SEC = 60;
export const SHORT_TOTAL_FRAMES = SHORT_TOTAL_SEC * FPS; // 1800 frames a 30 fps
// Duração das cenas em frames: ver SHORT_SCENE_MIN_FRAMES / SHORT_SCENE_MAX_FRAMES em timeline.ts (30 / 45).
/** 60 s / 1,5 s = 40 cenas no mínimo; 60 s / 1 s = 60 cenas no máximo. */
export const SHORT_SCENE_COUNT: { min: number; max: number } = { min: 40, max: 60 };

/** Distribuição de tempo do Short de 60 s (em segundos). */
export const SHORT_60_PLAN: StoryBeatSpec[] = [
  { id: 'hookAbsurdo', labelPt: 'Hook absurdo', startSec: 0, endSec: 3, purposePt: 'O absurdo, sem contexto.', rulesPt: ['Uma imagem impossível de ignorar.', 'Corte no segundo 3, sem transição longa.'] },
  { id: 'contexto', labelPt: 'Ano, lugar, hora', startSec: 3, endSec: 8, purposePt: 'Ancorar no real.', rulesPt: ['Ano + lugar + hora, os três.', 'Em pt-BR, como narração e legenda.'] },
  { id: 'escalada', labelPt: 'Escalada em 3 ondas', startSec: 8, endSec: 50, purposePt: 'O problema cresce em degraus.', rulesPt: ['Onda 1 (8–22 s): o problema aparece.', 'Onda 2 (22–36 s): o problema se espalha.', 'Onda 3 (36–50 s): o problema sai do controle.'] },
  { id: 'virada', labelPt: 'Virada', startSec: 50, endSec: 57, purposePt: 'Recontextualizar tudo.', rulesPt: ['Uma frase, um corte, um silêncio — e a virada.', 'Nada de explicar depois.'] },
  { id: 'cta', labelPt: 'CTA', startSec: 57, endSec: 60, purposePt: 'End-card SUBSCRIBE.', rulesPt: ['Sunburst amarelo + botão vermelho.', 'Polegar para cima.'] },
];

/** As 3 ondas da escalada do Short. */
export const SHORT_ESCALATION_WAVES: EscalationWave[] = [
  { id: 'onda-1', labelPt: 'Onda 1 — o problema aparece', startSec: 8, endSec: 22, escalationPt: 'O absurdo deixa de ser curiosidade e vira problema concreto, com uma primeira consequência.' },
  { id: 'onda-2', labelPt: 'Onda 2 — o problema se espalha', startSec: 22, endSec: 36, escalationPt: 'Mais gente é atingida, o problema muda de escala e as tentativas de resolver pioram a situação.' },
  { id: 'onda-3', labelPt: 'Onda 3 — o problema sai do controle', startSec: 36, endSec: 50, escalationPt: 'O pior cenário: ninguém mais controla nada, e o custo fica irreversível. É o ponto mais baixo — e o trampolim da virada.' },
];

/** Quantas cenas cabem numa duração, pela regra de 1–1,5 s por cena. */
export function sceneCountForDuration(
  totalSec: number,
): { min: number; max: number } {
  return {
    min: Math.floor(totalSec / SHORT_SCENE_MAX_SEC),
    max: Math.floor(totalSec / SHORT_SCENE_MIN_SEC),
  };
}

/** Divide as cenas de um beat proporcionalmente à sua duração (Short 60 s). */
export function scenesPerBeat(totalScenes: number): { beat: StoryBeatId; scenes: number }[] {
  return SHORT_60_PLAN.map((beat) => ({
    beat: beat.id,
    scenes: Math.max(
      1,
      Math.round(((beat.endSec - beat.startSec) / SHORT_TOTAL_SEC) * totalScenes),
    ),
  }));
}

// ---------------------------------------------------------------------------
// Exemplo completo em pt-BR — Short de 60 s
// História real (verificar ano, lugar e hora no QA factual antes de produzir):
// o acidente com césio-137 em Goiânia, 1987. Aviso: é uma tragédia real —
// o exemplo usa o mínimo necessário de detalhe e nunca espetaculariza
// vítimas; o foco é a mecânica da fórmula (hook → contexto → escalada →
// virada). Se o tema for sensível demais para o canal, troque a história e
// mantenha a estrutura.
// ---------------------------------------------------------------------------

export interface StoryExampleScene {
  sec: string;
  visualPt: string;
  narrationPt: string;
}

export const EXAMPLE_SHORT_60: {
  titlePt: string;
  hookPt: string;
  contextPt: string;
  wavesPt: string[];
  twistPt: string;
  ctaPt: string;
  scenes: StoryExampleScene[];
} = {
  titlePt: 'O brilho que não devia existir',
  hookPt: 'Um objeto abandonado brilhava no escuro — e um homem levou aquele brilho para casa, dentro de um saco.',
  contextPt: 'Em 1987, em Goiânia, às 3h da manhã, dois homens entraram numa clínica abandonada procurando ferro-velho.',
  wavesPt: [
    'Onda 1 — Eles abriram uma cápsula de metal e encontraram um pó azul que brilhava no escuro. Levaram para casa. As crianças brincaram com o pó.',
    'Onda 2 — O brilho se espalhou: mãos, roupas, comida, a casa inteira. Pessoas começaram a passar mal, e ninguém sabia por quê.',
    'Onda 3 — Médicos não reconheciam os sintomas. O pó já estava em várias casas, e cada tentativa de limpar espalhava mais.',
  ],
  twistPt:
    'A virada: aquele pó azul e bonito era césio-137, material radioativo de um aparelho de radioterapia abandonado. O brilho que parecia mágico era radiação — e a cidade só descobriu quando já era tarde para conter.',
  ctaPt: 'Se essa história te arrepiou, inscreva-se — o próximo vídeo é ainda mais inacreditável.',
  scenes: [
    { sec: '0–3 s', visualPt: 'Close no pó azul brilhando no escuro, mão se aproximando.', narrationPt: 'Um brilho azul no escuro. E alguém levou ele para casa.' },
    { sec: '3–8 s', visualPt: 'Plano da clínica abandonada à noite, letreiro apagado.', narrationPt: 'Em 1987, em Goiânia, às 3h da manhã.' },
    { sec: '8–15 s', visualPt: 'Dois homens forçando a porta da clínica, lanternas.', narrationPt: 'Dois homens procuravam ferro-velho numa clínica abandonada.' },
    { sec: '15–22 s', visualPt: 'A cápsula aberta, o pó azul brilhando nas mãos.', narrationPt: 'Dentro de uma cápsula, um pó azul que brilhava sozinho.' },
    { sec: '22–29 s', visualPt: 'O pó passando de mão em mão, em casa, à luz do dia.', narrationPt: 'Eles levaram o brilho para casa. E mostraram para todo mundo.' },
    { sec: '29–36 s', visualPt: 'Objetos da casa com brilho azul, pessoas tocando sem saber.', narrationPt: 'O brilho passou para as mãos, para as roupas, para a comida.' },
    { sec: '36–43 s', visualPt: 'Pessoas passando mal, hospital, médicos confusos.', narrationPt: 'Aí as pessoas começaram a passar mal — e ninguém sabia por quê.' },
    { sec: '43–50 s', visualPt: 'Mapa da cidade com pontos se espalhando, sirenes.', narrationPt: 'O pó já estava em várias casas. E cada limpeza espalhava mais.' },
    { sec: '50–57 s', visualPt: 'Corte seco: o símbolo de radiação sobre o brilho azul.', narrationPt: 'Porque aquele pó bonito era césio-137. Radioativo.' },
    { sec: '57–60 s', visualPt: 'End-card amarelo, SUBSCRIBE.', narrationPt: 'Inscreva-se.' },
  ],
};

// ---------------------------------------------------------------------------
// Longo de 8–10 min — a mesma fórmula expandida em capítulos.
// O Short de 60 s é o trailer do longo: mesmo hook, mesmo twist, sem os atos.
// ---------------------------------------------------------------------------

export const LONG_TOTAL_SEC: { min: number; max: number } = { min: 480, max: 600 };
export const LONG_SCENE_MIN_SEC = 3;
export const LONG_SCENE_MAX_SEC = 6;
/** Quebra de padrão (corte, zoom, mudança de cena ou de ritmo) a cada 30–45 s. */
export const LONG_PATTERN_BREAK_SEC: { min: number; max: number } = { min: 30, max: 45 };

export const LONG_8_10_PLAN: StoryBeatSpec[] = [
  { id: 'hookAbsurdo', labelPt: 'Hook absurdo', startSec: 0, endSec: 30, purposePt: 'A frase absurda vem nos 3 primeiros segundos; os 30 s seguintes provam que ela é real.', rulesPt: ['Hook em 3 s, prova em 30 s.', 'Nenhum contexto antes do hook.'] },
  { id: 'contexto', labelPt: 'Contexto — o mundo da história', startSec: 30, endSec: 120, purposePt: 'Apresentar ano, lugar, hora e as pessoas — o espectador precisa se importar antes da escalada.', rulesPt: ['Ano + lugar + hora, os três, nos primeiros 60 s do contexto.', 'Apresentar no máximo 3 personagens.'] },
  { id: 'escalada', labelPt: 'Escalada em 3 atos (2–7 min)', startSec: 120, endSec: 420, purposePt: 'Três atos, cada um pior que o anterior, cada um terminando numa mini-virada.', rulesPt: ['Ato 1 (2:00–3:40): o problema aparece — mini-virada: ele é maior do que parecia.', 'Ato 2 (3:40–5:20): o problema se espalha — mini-virada: quem devia resolver piora tudo.', 'Ato 3 (5:20–7:00): o problema sai do controle — mini-virada: a saída que parecia certa é uma armadilha.'] },
  { id: 'virada', labelPt: 'Virada final', startSec: 420, endSec: 540, purposePt: 'A virada maior: recontextualiza os três atos de uma vez.', rulesPt: ['A virada final responde à pergunta que o hook plantou no segundo 0.', 'Depois dela, só o essencial: o que aconteceu depois, em poucas frases.'] },
  { id: 'cta', labelPt: 'Epílogo / CTA (9–10 min)', startSec: 540, endSec: 600, purposePt: 'Fechar o arco emocional e converter: epílogo curto + end-card SUBSCRIBE.', rulesPt: ['Epílogo de no máximo 60 s.', 'O Short de 60 s (trailer) é publicado junto, apontando para o longo.'] },
];

/** Mini-viradas do longo: uma ao fim de cada ato da escalada. */
export const LONG_MINI_TWISTS: { actPt: string; atSec: number; twistPt: string }[] = [
  { actPt: 'Ato 1', atSec: 220, twistPt: 'O problema é maior do que parecia: não é um caso isolado.' },
  { actPt: 'Ato 2', atSec: 320, twistPt: 'Quem devia resolver piora tudo — a "solução" espalha o problema.' },
  { actPt: 'Ato 3', atSec: 420, twistPt: 'A saída que parecia certa é uma armadilha — e prepara a virada final.' },
];

/** Quantas cenas tem um longo de 8–10 min, a 3–6 s por cena. */
export function longSceneCount(totalSec: number): { min: number; max: number } {
  return {
    min: Math.floor(totalSec / LONG_SCENE_MAX_SEC),
    max: Math.floor(totalSec / LONG_SCENE_MIN_SEC),
  };
}
