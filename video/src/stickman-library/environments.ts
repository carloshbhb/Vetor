// Vetor Stickman Library — ambientes.
// O cenário é pintado em camadas 2D com perspectiva e parallax — é ele que
// dá a sensação de "3D". O personagem 2D anda POR CIMA dessas camadas.
// Cada ambiente declara suas camadas com a velocidade de parallax:
//   0,0–0,3 = fundo distante (céu, prédios ao fundo, janela)
//   0,4–0,6 = meio (prédios próximos, árvores, parede)
//   0,8–1,0 = primeiro plano (calçada, cama, mesa, cones de luz)
// O personagem tem parallax 1,0: ele é a referência de movimento.

import type { EnvironmentSpec, SceneId } from './types';

export const ENVIRONMENTS: Record<SceneId, EnvironmentSpec> = {
  office: {
    id: 'office',
    labelPt: 'Escritório — dia',
    palette: 'day',
    layers: [
      { id: 'parede', kind: 'background', z: 0, parallax: 0, color: '#D6E4E2', descriptionPt: 'Parede verde-acinzentada pálida, com mancha de sombra no canto superior.' },
      { id: 'relogio-parede', kind: 'midground', z: 1, parallax: 0.1, color: '#FFFFFF', descriptionPt: 'Relógio redondo na parede, aro cinza-ardósia, ponteiros pretos. Gira em time-lapse durante a cena.' },
      { id: 'papeis-parede', kind: 'midground', z: 1, parallax: 0.1, color: '#F4F6F2', descriptionPt: 'Folhas presas na parede à esquerda, com linhas de texto.' },
      { id: 'porta', kind: 'midground', z: 2, parallax: 0.2, color: '#A08B6D', descriptionPt: 'Porta à direita, fechada no escritório; é por ela que ele sai.' },
      { id: 'mesa', kind: 'foreground', z: 3, parallax: 0.6, color: '#8A6F4D', descriptionPt: 'Mesa de madeira marrom, com monitor de UI falsa, teclado, pilha de papéis e post-it amarelo.' },
      { id: 'cadeira', kind: 'foreground', z: 3, parallax: 0.6, color: '#5A6B70', descriptionPt: 'Cadeira giratória cinza, com rodinhas.' },
      { id: 'chao', kind: 'foreground', z: 4, parallax: 1, color: '#B9CFCB', descriptionPt: 'Piso frio, com a sombra de contato da cadeira e dos pés.' },
    ],
    notesPt: 'Luz fria e difusa de escritório. Nada de luz quente aqui — o calor só aparece à noite, nas lâmpadas da rua, e de manhã, no sol.',
  },
  clock: {
    id: 'clock',
    labelPt: 'Relógio — insert',
    palette: 'clock',
    layers: [
      { id: 'fundo', kind: 'background', z: 0, parallax: 0, color: '#D6E4E2', descriptionPt: 'Parede desfocada atrás do relógio.' },
      { id: 'mostrador', kind: 'foreground', z: 1, parallax: 1, color: '#FFFFFF', descriptionPt: 'Mostrador branco em tela cheia, aro cinza, marcas pretas. O ponteiro dos minutos gira em blur até as 17h.' },
    ],
    notesPt: 'Insert em tela cheia: o relógio ocupa quase toda a largura. O blur do ponteiro é o que vende o time-lapse — sem blur, parece foto parada.',
  },
  exit: {
    id: 'exit',
    labelPt: 'Saída — porta do escritório',
    palette: 'day',
    layers: [
      { id: 'parede', kind: 'background', z: 0, parallax: 0, color: '#D6E4E2', descriptionPt: 'Mesma parede do escritório.' },
      { id: 'porta-aberta', kind: 'midground', z: 1, parallax: 0.2, color: '#A08B6D', descriptionPt: 'Porta aberta, vão claro atrás. A maçaneta e a placa são os detalhes que vendem a profundidade.' },
      { id: 'quadro', kind: 'midground', z: 1, parallax: 0.1, color: '#BFE8F2', descriptionPt: 'Quadro com paisagem na parede à direita da porta.' },
      { id: 'chao', kind: 'foreground', z: 2, parallax: 1, color: '#B9CFCB', descriptionPt: 'Piso com sombra de contato dos pés.' },
    ],
    notesPt: 'É o mesmo escritório, só muda o enquadramento: a porta vira o centro. Não criar um cenário novo — reutilizar o do escritório.',
  },
  nightWalk: {
    id: 'nightWalk',
    labelPt: 'Rua à noite',
    palette: 'night',
    layers: [
      { id: 'ceu', kind: 'background', z: 0, parallax: 0, color: '#1B2A4A', descriptionPt: 'Céu azul-marinho profundo, com estrelas e uma nuvem.' },
      { id: 'predios-fundo', kind: 'background', z: 1, parallax: 0.2, color: '#1E2530', descriptionPt: 'Prédios ao fundo, quase silhueta, poucas janelas acesas.' },
      { id: 'predios', kind: 'midground', z: 2, parallax: 0.45, color: '#2A3242', descriptionPt: 'Prédios próximos cinza-azulados, janelas amarelas acesas (#F5D76E) — o único quente da cena além das lâmpadas.' },
      { id: 'arvore', kind: 'midground', z: 2, parallax: 0.5, color: '#1E3A2A', descriptionPt: 'Árvore escura à esquerda, copa pesada.' },
      { id: 'poste', kind: 'midground', z: 3, parallax: 0.6, color: '#3A4450', descriptionPt: 'Poste com luminária. O cone de luz volumétrico nasce aqui.' },
      { id: 'cone-luz', kind: 'light', z: 4, parallax: 0.6, color: '#EDE6A8', descriptionPt: 'Cone de luz amarelo-esverdeado, translúcido, do poste até a calçada. v2: poste à esquerda da cabeça, cone estreito em duas camadas — na v1 o cone largo virava um bloco cinza e a luminária ficava atrás da cabeça. A cena tem 1440 px de largura (a câmera de tracking desloca -260 px).' },
      { id: 'calcada', kind: 'foreground', z: 5, parallax: 1, color: '#3A4450', descriptionPt: 'Calçada em perspectiva, com juntas e a sombra longa do personagem.' },
      { id: 'rua', kind: 'foreground', z: 5, parallax: 1, color: '#232B36', descriptionPt: 'Asfalto à esquerda da calçada.' },
    ],
    notesPt: 'A noite é azul-marinho + amarelo quente. O cone de luz e a sombra longa são obrigatórios: são eles que dão volume à rua. Parallax: prédios de fundo a 0,2, prédios próximos a 0,45, calçada a 1,0.',
  },
  bedroom: {
    id: 'bedroom',
    labelPt: 'Quarto — noite',
    palette: 'day',
    layers: [
      { id: 'parede', kind: 'background', z: 0, parallax: 0, color: '#D6E4E2', descriptionPt: 'Mesma parede pálida do escritório — é a mesma casa, o mesmo mundo.' },
      { id: 'relogio', kind: 'midground', z: 1, parallax: 0.1, color: '#FFFFFF', descriptionPt: 'O mesmo relógio de parede, marcando meia-noite.' },
      { id: 'janela', kind: 'midground', z: 1, parallax: 0.15, color: '#1B2A4A', descriptionPt: 'Janela de madeira com 4 vidros: céu noturno, lua crescente amarelo-pálida, estrelas e árvores escuras.' },
      { id: 'cama', kind: 'foreground', z: 2, parallax: 0.6, color: '#F2F6F5', descriptionPt: 'Cama de lençol branco, cabeceira de madeira, travesseiro. Ocupa quase toda a largura do quadro.' },
      { id: 'criado-mudo', kind: 'foreground', z: 2, parallax: 0.6, color: '#8A6F4D', descriptionPt: 'Criado-mudo à esquerda da cama.' },
      { id: 'pasta-chao', kind: 'prop', z: 3, parallax: 1, color: '#2B3138', descriptionPt: 'A pasta largada no chão, ao lado da cama — o símbolo de que ele nem se trocou.' },
      { id: 'chao', kind: 'foreground', z: 4, parallax: 1, color: '#B9CFCB', descriptionPt: 'Piso frio com a sombra da cama.' },
    ],
    notesPt: 'O quarto de noite usa a paleta do dia esmaecida + a janela noturna. A lua é o único ponto quente. A pasta no chão é obrigatória em todos os beats do quarto.',
  },
  timeLapse: {
    id: 'timeLapse',
    labelPt: 'Quarto — amanhecer (time-lapse)',
    palette: 'dawn',
    layers: [
      { id: 'parede', kind: 'background', z: 0, parallax: 0, color: '#D6E4E2', descriptionPt: 'Parede pálida, agora com o feixe de luz do sol atravessando.' },
      { id: 'feixe-luz', kind: 'light', z: 1, parallax: 0.1, color: '#FFF6C8', descriptionPt: 'Feixe de luz diagonal da janela até a parede — translúcido, quente. É o amanhecer entrando no quarto.' },
      { id: 'janela', kind: 'midground', z: 1, parallax: 0.15, color: '#BFE8F2', descriptionPt: 'A mesma janela, agora de dia: céu azul-claro, sol amarelo com raios, nuvens brancas, árvores verdes.' },
      { id: 'cama', kind: 'foreground', z: 2, parallax: 0.6, color: '#F2F6F5', descriptionPt: 'A mesma cama, agora banhada de sol.' },
      { id: 'pasta-chao', kind: 'prop', z: 3, parallax: 1, color: '#2B3138', descriptionPt: 'A pasta continua no chão — nada mudou, só o dia.' },
    ],
    notesPt: 'A transição noite → dia acontece SÓ na janela e no feixe de luz. A cama, a parede e a pasta não mudam de lugar nem de forma — é isso que vende o time-lapse. v2: o sol fica DENTRO da janela (na v1 ele se desenhava por cima do relógio); árvores em copa recortada e nuvens em puff.',
  },
  wakeUp: {
    id: 'wakeUp',
    labelPt: 'Quarto — manhã',
    palette: 'dawn',
    layers: [
      { id: 'parede', kind: 'background', z: 0, parallax: 0, color: '#D6E4E2', descriptionPt: 'Parede com feixe de luz da manhã.' },
      { id: 'janela', kind: 'midground', z: 1, parallax: 0.15, color: '#BFE8F2', descriptionPt: 'Janela de dia: sol, nuvens, árvores verdes.' },
      { id: 'cama', kind: 'foreground', z: 2, parallax: 0.6, color: '#F2F6F5', descriptionPt: 'Cama com o personagem deitado, um joelho dobrado.' },
      { id: 'pasta-chao', kind: 'prop', z: 3, parallax: 1, color: '#2B3138', descriptionPt: 'A pasta no chão, testemunha do ciclo.' },
    ],
    notesPt: 'Mesmo cenário do time-lapse, com push-in suave. A piada visual é que nada mudou: ele acorda no mesmo lugar, com a mesma roupa, com a mesma pasta.',
  },
  endCard: {
    id: 'endCard',
    labelPt: 'End-card — sunburst amarelo',
    palette: 'cta',
    layers: [
      { id: 'sunburst', kind: 'background', z: 0, parallax: 0, color: '#F7C948', descriptionPt: 'Sunburst radial amarelo (#F7C948 / #FFD34D), 24 raios estreitos a partir do centro atrás da cabeça, com brilhos brancos. v2: era 12 triângulos largos.' },
      { id: 'poeira', kind: 'light', z: 1, parallax: 0.3, color: '#FFFFFF', descriptionPt: 'Poeira branca nos pés no instante do pulo — nuvens redondas com sombra cinza.' },
      { id: 'sombra', kind: 'foreground', z: 2, parallax: 1, color: '#C9A227', descriptionPt: 'Elipse de sombra no chão, que encolhe quando ele pula.' },
      { id: 'botao', kind: 'foreground', z: 3, parallax: 1, color: '#E53935', descriptionPt: 'Botão vermelho arredondado com sino branco e SUBSCRIBE em branco. Surge com pop (easing Pico).' },
    ],
    notesPt: 'O end-card é o único cenário sem perspectiva: fundo chapado de sunburst. O contraste é proposital — depois de 20 s de mundo frio, o amarelo saturado grita "fim / inscreva-se".',
  },
};

export function getEnvironment(id: SceneId): EnvironmentSpec {
  return ENVIRONMENTS[id];
}

/** Camadas de um ambiente ordenadas por profundidade (z crescente). */
export function getLayersInOrder(id: SceneId): EnvironmentSpec['layers'] {
  return [...ENVIRONMENTS[id].layers].sort((a, b) => a.z - b.z);
}
