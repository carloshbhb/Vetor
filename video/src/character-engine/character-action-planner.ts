import {
  assertValidActionTimeline,
  type CharacterAction,
  type CharacterActionSegment,
} from './CharacterAnimationEngine';

export type CharacterSceneBrief = {
  id: string;
  durationFrames: number;
  text?: string;
  visualCue?: string;
  visualIntent?: string;
  initialX?: number;
  direction?: 1 | -1;
  actionSequence?: CharacterAction[];
};

const WEIGHTS: Record<CharacterAction, number> = {
  idle: 0.8, sit: 1.2, stand: 0.8, notice: 0.65, 'turn-head': 0.7,
  walk: 1.3, run: 1.25, reach: 0.9, pickup: 0.95, scroll: 1.45,
  'open-door': 0.8, jump: 0.75, wave: 0.75, talk: 1.35, point: 0.85,
  think: 0.85, celebrate: 0.8, warning: 0.8,
};

function normalize(value: string): string {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function inferCharacterActionSequence(brief: Pick<CharacterSceneBrief, 'text' | 'visualCue' | 'visualIntent'>): CharacterAction[] {
  const text = normalize([brief.visualCue, brief.visualIntent, brief.text].filter(Boolean).join(' '));

  if (/notificacao|celular|telefone|smartphone|mensagem|rolar a tela|scroll/.test(text)) {
    return ['sit', 'notice', 'turn-head', 'reach', 'pickup', 'scroll'];
  }
  if (/\b(corre|corrida|correndo|fugir|fuga|fugindo|perseguicao|persegue|sprint|obstaculo|salta|salto|pulo)\b/.test(text)) {
    return ['run', 'jump', 'run'];
  }
  if (/porta|corredor|entrar|entra na sala|sair|atravessa/.test(text)) {
    return ['stand', 'walk', 'open-door', 'walk'];
  }
  if (/painel|controle|botao|aciona|manipula|aperta|alavanca|mecanismo/.test(text)) {
    return ['walk', 'reach', 'pickup', 'point', 'talk'];
  }
  if (/explica|apresenta|conclus|veredito|fala com|conversa|acena|recomenda/.test(text)) {
    return ['walk', 'talk', 'point', 'wave'];
  }
  if (/perigo|cuidado|risco|alerta|atencao/.test(text)) {
    return ['notice', 'warning', 'point'];
  }
  if (/caminha|caminhar|anda|andar|desloca|se aproxima/.test(text)) {
    return ['walk', 'talk'];
  }
  return ['notice', 'think', 'talk', 'point'];
}

function allocateFrames(actions: CharacterAction[], totalFrames: number): number[] {
  const total = Math.max(actions.length, Math.floor(totalFrames));
  const totalWeight = actions.reduce((sum, action) => sum + WEIGHTS[action], 0);
  const exact = actions.map((action) => total * WEIGHTS[action] / totalWeight);
  const frames = exact.map((value) => Math.max(1, Math.floor(value)));
  let remaining = total - frames.reduce((sum, value) => sum + value, 0);

  while (remaining > 0) {
    let bestIndex = 0;
    let bestRemainder = -Infinity;
    for (let index = 0; index < exact.length; index += 1) {
      const remainder = exact[index] - Math.floor(exact[index]);
      if (remainder > bestRemainder) {
        bestRemainder = remainder;
        bestIndex = index;
      }
    }
    frames[bestIndex] += 1;
    remaining -= 1;
  }
  return frames;
}

function movementFor(action: CharacterAction): number {
  if (action === 'walk') return 390;
  if (action === 'run') return 560;
  if (action === 'jump') return 145;
  return 0;
}

/**
 * Converts a scene brief into non-overlapping frame actions. Explicit actionSequence
 * from a director takes priority; otherwise Portuguese/English visual intent is classified.
 */
export function planCharacterActionsForScene(brief: CharacterSceneBrief): CharacterActionSegment[] {
  if (!brief || !brief.id) throw new Error('A cena precisa de um identificador.');
  const totalFrames = Math.floor(brief.durationFrames);
  if (!Number.isFinite(totalFrames) || totalFrames < 1) {
    throw new Error('A cena precisa ter uma duração positiva em frames.');
  }

  const actions = Array.isArray(brief.actionSequence) && brief.actionSequence.length
    ? [...brief.actionSequence]
    : inferCharacterActionSequence(brief);
  if (!actions.length) throw new Error('O planejador não encontrou ações para a cena.');
  if (totalFrames < actions.length) {
    throw new Error('A duração da cena é curta demais para a quantidade de ações planejadas.');
  }

  const lengths = allocateFrames(actions, totalFrames);
  const initialX = Number.isFinite(brief.initialX) ? Number(brief.initialX) : 470;
  const defaultDirection = brief.direction === -1 ? -1 : 1;
  let cursorX = initialX;
  let cursorFrame = 0;

  const segments = actions.map((action, index) => {
    const movement = movementFor(action) * defaultDirection;
    const nextX = Math.max(100, Math.min(1820, cursorX + movement));
    const startFrame = cursorFrame;
    const endFrame = index === actions.length - 1
      ? totalFrames
      : Math.min(totalFrames, cursorFrame + lengths[index]);
    const segment: CharacterActionSegment = {
      id: brief.id + '-' + String(index + 1).padStart(2, '0') + '-' + action,
      action,
      startFrame,
      endFrame,
      fromX: cursorX,
      toX: nextX,
      facing: movement === 0 ? defaultDirection : defaultDirection,
    };
    cursorX = nextX;
    cursorFrame = endFrame;
    return segment;
  });

  assertValidActionTimeline(segments);
  return segments;
}
