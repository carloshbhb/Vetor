# Biblioteca Stickman — Vetor

Biblioteca de produção de vídeos **stickman** para o projeto Vetor (`carloshbhb/Vetor`): personagem 2D plano sobre cenários pintados com profundidade 3D, em Remotion, 1080×1920, 30 fps, **legendas e narração em pt-BR**.

## O princípio: 2D sobre 3D

A referência é um curta de 23 s (1080×1920, 60 fps na origem) de um homem cansado: escritório → rua à noite → cama → amanhecer → end-card. O que faz o vídeo parecer "cinematográfico" **não** é um personagem 3D. É o contrário:

- **Personagem 2D plano (SVG):** cabeça redonda branca com contorno preto grosso (~9 px), olhos ovais enormes, sobrancelhas e boca como únicos controles de emoção, polo azul `#4A8FC2`, calça azul-marinho `#141C2B`, luvas brancas de desenho animado.
- **Cenário com profundidade:** camadas pintadas com perspectiva, parallax (fundo lento, primeiro plano rápido), luz volumétrica (cone do poste, feixe de sol na janela) e sombra de contato no chão.
- **Câmera travada:** quase tudo em plano fixo na altura dos olhos; os únicos movimentos são push-in no rosto, insert do relógio, tracking lateral na caminhada e um leve push-in ao acordar. Nada de handheld ou shake.

O erro da V2 do Vetor (`video/STICKMAN_MOTION_ENGINE_V2.md`) foi trocar esse personagem por um rig 3D completo (Ossature). Rig 3D quebra o estilo: o charme está justamente no contraste entre o boneco chapado e o mundo com volume. A correção está em `PIPELINE_CORRECTION.md`.

## Formato padrão

> **O curta de 23 s da referência é apenas o modelo visual.** O padrão de produção mudou:

| Formato | Duração | Cenas | Regra |
|---|---|---|---|
| **Short (padrão)** | 60 s (1800 frames) | 40–60 cenas | 1 a 1,5 s por cena |
| **Longo** | 8–10 min | 80–200 cenas | 3 a 6 s por cena, quebra de padrão a cada 30–45 s |

O Short de 60 s funciona como **trailer do longo**: mesmo hook, mesmo twist, sem os atos. Não há formato de 3–5 min como padrão.

A timeline de 692 frames da referência continua nesta biblioteca (`library/timeline.ts`) como modelo visual e teste de fumaça — as 8 cenas, os beats e a câmera dela estão preservados.

## Fórmula de roteiro

Toda história — Short ou longo — segue 4 beats, sem pular nenhum (ver `library/story-formula.ts`):

1. **Algo absurdo** — hook imediato, nos primeiros 3 s.
2. **Ano, lugar, hora** — contexto factual: "Em 1987, em Goiânia, às 3h da manhã..."
3. **O problema cresce** — escalada em degraus, cada cena pior que a anterior (3 ondas no Short, 3 atos no longo).
4. **Final com virada** — twist que recontextualiza tudo.

Distribuição do Short de 60 s: hook 0–3 s, contexto 3–8 s, escalada 8–50 s (ondas 8–22, 22–36, 36–50), virada 50–57 s, CTA 57–60 s.

Distribuição do longo de 8–10 min: hook 0–30 s (a frase absurda nos 3 primeiros segundos), contexto 30 s–2 min, escalada em 3 atos 2–7 min com **mini-virada ao fim de cada ato**, virada final 7–9 min, epílogo/CTA 9–10 min.

`library/story-formula.ts` traz um exemplo completo em pt-BR (o caso do césio-137 em Goiânia, 1987), com as 10 cenas-âncora do Short e a regra de verificação factual antes da produção.

## Legendas e narração — pt-BR

As legendas da referência eram em inglês. Na biblioteca, tudo é pt-BR; o inglês aparece apenas como referência entre parênteses na documentação e no campo `originalEn` do código:

| Na tela (pt-BR) | Original da referência |
|---|---|
| FINALMENTE, SAÍ! (verde: FINALMENTE) | FINALLY I'M OFF |
| ESTOU EXAUSTO! (verde: ESTOU) | I'M SO TIRED! |
| LÁ VAMOS NÓS DE NOVO! (verde: LÁ VAMOS) | HERE WE GO AGAIN! |

Estilo da legenda: sans condensada bold, branca com contorno preto grosso, palavra ativa em verde neon `#39FF14` (karaokê palavra por palavra — o verde "anda" pela frase). Narração: edge-tts, voz `pt-BR-ThiagoNeural`, taxa `+5%` — a mesma já usada pelo Vetor.

## Easing — o que o artifact realmente era

O link https://claude.ai/artifact/H2ECMZMyxy2qruahwcCGYR foi verificado e **não é um guia de vídeos stickman**: é um **Editor de Curvas** interativo para easing/animação, cujo código-fonte fica atrás de login e não pôde ser acessado. A biblioteca não afirma o contrário em nenhum lugar.

O que se aproveitou dele — apenas o que estava visível na interface — está em `library/easing.ts`:

- Preset ativo **Pico**: pico de 205 %/s a 49% do tempo, duração 3 s (padrão do editor), curva `cubic-bezier(0.825, 0, 0.15, 1)`; chave 1: 0 quadros, 0%, velocidade de saída 0 %/s, influência 82,5%; chave 2: 90 quadros, 100%, velocidade de entrada 0 %/s, influência 85,0%.
- Outros presets visíveis: Pico suave (168 %/s a 49%), Arranque tardio (133 %/s a 85%), Freio longo (138 %/s a 21%), Geo All Day (120 %/s a 34%); categorias Entradas / Saídas / Transições / Deslizar / Facilitar / Interpolar / Física.
- **Pico é o easing padrão da biblioteca** (push-in, transições, pop do CTA); Arranque tardio e Freio longo são as alternativas documentadas. As curvas são normalizadas em t ∈ [0, 1] sobre o intervalo de frames do plano — a duração de 3 s do editor não é a duração do vídeo.

## Estrutura

```
vetor-stickman-library/
├── README.md                  — este arquivo
├── ANALYSIS.md                — análise quadro a quadro da referência (0–23 s)
├── PIPELINE_CORRECTION.md     — correções concretas no Vetor
├── package.json / tsconfig.json
└── library/
    ├── types.ts               — SceneId, Expression, Pose, CameraShot, timeline (692 f)
    ├── palette.ts             — paletas dia / noite / amanhecer / CTA / relógio
    ├── character.ts           — especificação do personagem, expressões e poses
    ├── environments.ts        — 6 ambientes em camadas com parallax
    ├── camera.ts              — 7 planos, com easing e transform por frame
    ├── captions.ts            — legendas pt-BR + karaokê + narração edge-tts
    ├── timeline.ts            — timeline 692 f (modelo visual) + padrão Short 60 s
    ├── story-formula.ts       — fórmula de 4 beats, Short 60 s, longo 8–10 min, exemplo
    ├── easing.ts              — presets do Editor de Curvas (Pico = padrão)
    ├── StickmanCharacter.tsx — personagem 2D em SVG, guiado por frame
    ├── StickmanScene.tsx     — composição: ambiente + personagem + câmera + legenda + CTA
    └── index.ts               — exports
```

## Como usar no Vetor

1. Copie `library/` para `video/src/stickman-library/` no Vetor (não há clone do Vetor aqui; nada foi enviado ao GitHub).
2. Crie a composição Remotion (1080×1920, 30 fps, 692 frames para o modelo visual; 1800 frames para o Short de 60 s):
   ```tsx
   import { useCurrentFrame } from 'remotion';
   import { StickmanScene } from './stickman-library/StickmanScene';

   export const StickmanShort: React.FC = () => {
     const frame = useCurrentFrame();
     return <StickmanScene frame={frame} />;
   };
   ```
3. Para um Short de 60 s, gere os beats com `SHORT_60_PLAN` / `scenesPerBeat()` de `story-formula.ts` e alimente `StickmanScene` com a cena, a expressão e a pose de cada beat (a cena já resolve tudo por frame a partir da timeline).
4. Narração: gere o áudio com edge-tts `pt-BR-ThiagoNeural` e use os `WordBoundary` para os tempos reais por palavra — a legenda karaokê deve seguir a narração, não uma estimativa.
5. Validação: `npm install && npm run typecheck` (`tsc --noEmit`, validado sem erros). Render de fumaça vertical + horizontal, e os gates de QA existentes do Vetor antes de qualquer upload.

## Checklist de qualidade (antes de publicar)

- [ ] Personagem é 2D SVG em todas as cenas (nada de rig 3D no stickman).
- [ ] Paleta da cena é a certa (dia frio / noite azul + amarelo / amanhecer / CTA saturado).
- [ ] Cone de luz do poste, feixe de sol e sombra de contato presentes.
- [ ] Legendas em pt-BR, karaokê verde na palavra ativa, sem texto em inglês na tela.
- [ ] Narração pt-BR-ThiagoNeural, com tempos reais por palavra.
- [ ] Roteiro segue os 4 beats, com ano/lugar/hora verificados.
- [ ] Short tem 40–60 cenas de 1–1,5 s; longo tem 8–10 min com mini-viradas.
- [ ] QA do Vetor (remotion-qa + render-artifact-qa) passou; nenhuma cena duplicada ou escura demais.

## Limites conhecidos

- A biblioteca cobre o estilo stickman da referência. Outros estilos (review de produto, comparativo) continuam no pipeline Remotion existente do Vetor.
- Os cenários são SVG pintados, não fotos nem renders 3D: é uma escolha de estilo, não uma limitação técnica — é o que a referência faz.
- O exemplo de roteiro (Goiânia, 1987) é um modelo da fórmula; os fatos devem ser conferidos no QA antes de produzir, e temas sensíveis devem ser tratados sem espetacularizar vítimas.

## Short 1 v2 — Note 7 (04/12/2026): o que mudou contra o v1

O v1 repetia os mesmos cenários e tinha a legenda descasada da fala. O v2
corrige os dois problemas na raiz (ver `note7.ts`, `Note7Scene.tsx`,
`note7-timing.ts` e `scripts/generate-note7-audio-v2.mjs`):

- **Repetição:** cada beat tem um set próprio (`Note7SetId` — bolso, calendário,
  Seul, palco, contador, troféu, bateria, carimbo RECALL, caixas, caixa nova,
  avião, cabine, aeroporto, segurança, fábrica, fábrica apagada, porta,
  coroa, end-card) e posição/escala próprias do personagem. Os ambientes
  avião/aeroporto/loja que faltavam foram criados (não há mais placeholder).
  Transições entre cenas via `@remotion/transitions` (slide/fade, 8 frames).
- **Legenda:** narração por cena (1–4 palavras por beat, 107 no total) e
  karaokê com os tempos MEDIDOS de cada clip (`note7-timing.ts`, gerado pelo
  script de áudio a partir das durações reais do TTS), via
  `@remotion/captions` (`createTikTokStyleCaptions`, quebra de página por
  beat). Medido: a voz Helio fala ~1,8 palavra/s a v100 (vírgulas adicionam
  pausas — por isso não há vírgulas nos `speak`). A 1ª tentativa (114
  palavras, falas de 4–5) terminou em 67,24 s; a 2ª, em 60,28 s — o mix
  cortaria o CTA. A 3ª (107 palavras) termina em 59,59 s. Regra: fala que
  não cabe é reescrita, nunca acelerada até ficar robótica (teto v130, e
  mesmo assim 5 beats precisaram dele: 25, 27, 33, 37, 38).
- **Áudio:** mix `public/audio/note7-short-mix-v2.mp3` (60 s, -14,49 LUFS,
  TP -1,56), narração presente do segundo 0 ao 59 (volume médio -15 a
  -17,5 dB/s, nenhum silêncio >0,5 s), beat 36 em silêncio de propósito
  (a virada, título "A VIRADA" na tela). Voz Helio (edge-tts bloqueado);
  produção deve usar pt-BR-ThiagoNeural.
- **Render:** `~/workspace/vetor-youtube-analysis/shorts/note7-short-60s-v2.mp4`
  (1080x1920, 30 fps, 60 s, H.264 + AAC, 11 MB), 1800/1800 frames.
  Frames de contato em `shorts/frames-note7-v2/` (12 frames, 12/12 com
  cenário distinto e legenda certa). `tsc --noEmit` passa no projeto e na
  biblioteca standalone.

## Bibliotecas adicionadas no v2 (todas pinadas em 4.0.534, como o `remotion`)

| Pacote | Para quê | Onde é usado |
|---|---|---|
| `@remotion/captions` 4.0.534 | Karaokê por palavra com tempos medidos | `Note7Scene.tsx` — `createTikTokStyleCaptions` sobre `note7-timing.ts` |
| `@remotion/transitions` 4.0.534 | Transições entre as 40 cenas | `Note7Short.tsx` — `TransitionSeries` + `slide`/`fade` (8 frames) |
| `@remotion/shapes` 4.0.534 | Formas SVG (estrelas, triângulo de aviso) | `Note7Scene.tsx` — `makeStar`/`makeTriangle` nos sets troféu/bateria |
| `@remotion/google-fonts` 4.0.534 | Fonte da legenda (Archivo Black) | Nome/versão/URL da fonte; o woff2 foi vendado em `public/fonts/` porque o `loadFont()` baixa do Google em tempo de render — bloqueado aqui (mesma rede que bloqueia o edge-tts). `Note7Short.tsx` carrega via FontFace com `delayRender` |
| `@remotion/noise` 4.0.534 | Fogo/fumaça determinísticos | `Note7Scene.tsx` — `noise2D` no flicker da chama e na deriva da fumaça |
| `@remotion/paths` 4.0.534 | Dependência de transitions/shapes | Indireto (paths SVG) |
| `@remotion/media-utils` 4.0.534 | Utilitários de áudio/vídeo | Instalado para uso futuro (visualização de áudio); ainda sem uso direto no Short |
| `@react-three/postprocessing` 3.2.2 | Bloom da tela do celular 3D | `Note7Scene.tsx` — `Phone3D` (trocou o celular SVG do troféu, beats 10–11) |
| `three` 0.186.1, `@react-three/fiber` 9.8.2, `@react-three/drei` 10.7.9 | 3D | Já estavam no projeto; `Phone3D` usa `ThreeCanvas` do `@remotion/three` + `Float` do drei, com `useCurrentFrame` (nunca `useFrame`) |

### Descartadas (e por quê)

- **Onda** — não é pacote npm (`onda` no npm é o VTEX Styleguide); o registro
  de componentes Remotion se instala via CLI `ondajs` e copia o código para o
  projeto. Não instalado: as transições e entradas que o v2 precisava já
  estavam cobertas pelo `@remotion/transitions` oficial.
- **Remotion Bits** (`remotion-bits@0.2.1`) — `ParticleSystem`/`AnimatedText`
  seriam úteis, mas o fogo/fumaça já estava resolvido com `@remotion/noise` e
  o karaokê com `@remotion/captions`; instalar somaria dependência sem uso
  imediato. Reavaliar no Short 2 (partículas de explosão).
- **Remocn** (`caption-karaoke`, `smoke-dissolve`) — registro shadcn, não
  pacote npm; o karaokê pronto lê `Caption[]` do `@remotion/captions`, que
  já usamos direto. A transição com fumaça é candidata para o Short 2.
- **`remotion-subtitle` / `@ahgsql/remotion-subtitles`** — redundante com
  `@remotion/captions` (oficial); o segundo nome nem existe no npm (404).
- **`@remotion/motion-blur`, `@remotion/sfx`** — opcionais avaliados e não
  instalados: motion-blur tem custo alto de render (usar só em 2–3 cenas de
  ação, se preciso); sfx tem catálogo próprio, mas o projeto já sintetiza
  os SFX com ffmpeg.
- **`@remotion/animated-emoji`, `@remotion/lambda`** — fora da identidade
  visual stickman (emoji) e do fluxo local (Lambda = AWS, custo/setup).

### Limites conhecidos do v2 (para o v3)

- A câmera `trackingWalk` desloca o set -260 px e corta títulos de set perto
  da borda em alguns frames (ex.: "EPÓSITO DO RECALL", "EROPORTO • EMBARQUE").
- Poses sentadas (`typing`, `leanBackYawn`, `sittingRelief`) desenham uma
  cadeira que flutua em sets sem mobília (contador, fábrica, bolso).
- 5 beats ainda precisam de velocidade 130 (25, 27, 33, 37, 38); a voz
  ThiagoNeural (edge-tts) deve ser mais rápida e pode eliminar isso.
- O celular 3D aparece só nos beats 10–11 (troféu); os demais adereços
  continuam SVG.
