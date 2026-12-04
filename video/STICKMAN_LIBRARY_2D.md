# Biblioteca Stickman 2D — Vetor

Personagem 2D sobre cenários com profundidade 3D, renderizado em Remotion.
O personagem nunca é 3D: a profundidade vem do cenário pintado, do parallax
por camada, da luz volumétrica e da sombra de contato.

Código em `video/src/stickman-library/`. Demonstração em
`video/src/compositions/StickmanLibraryDemo.tsx`, registrada no `Root.tsx`
como `StickmanLibraryDemo` (1080×1920, 30 fps, 692 frames). A composição
`StickmanWorkSleepRepeat` (rig 3D V2) continua existindo e não foi removida:
o rig 3D Ossature fica como opção, não como padrão do stickman.

## Princípio 2D-sobre-3D

- Personagem: SVG 2D determinístico (`StickmanCharacter`), guiado só por
  `frame`, expressão e pose. Cabeça redonda branca com contorno preto grosso,
  olhos ovais grandes, polo azul, calça escura, luvas brancas de desenho e
  pasta de trabalho.
- Cenário: camadas 2D pintadas com parallax (fundo, meio, frente), cones de
  luz volumétrica dos postes, feixe de sol da manhã, sombra de contato no chão.
- Nada aqui usa relógio, sorteio ou tempo real: tudo deriva de
  `useCurrentFrame()`.

## Fórmula de roteiro

Histórias reais, em pt-BR (legendas e narração):

1. Algo absurdo — hook nos primeiros 3 s.
2. Ano, lugar, hora — contexto factual.
3. O problema cresce — escalada em degraus, cada cena pior que a anterior.
4. Final com virada — reviravolta que recontextualiza tudo.

### Shorts — 60 s

40 a 60 cenas de 1 a 1,5 s. Distribuição: hook 0–3 s, contexto 3–8 s,
escalada 8–50 s em 3 ondas, virada 50–57 s, CTA 57–60 s. Uma ação e uma
emoção por cena, legenda de 3 a 5 palavras. Ver
`video/src/stickman-library/story-formula.ts`.

### Longos — 8 a 10 min

A mesma fórmula expandida em capítulos: hook absurdo 0–30 s, contexto
30 s–2 min, escalada em 3 atos de 2–7 min com mini-virada ao fim de cada
ato, virada final 7–9 min, epílogo e CTA 9–10 min. Cenas de 3 a 6 s, quebra
de padrão a cada 30–45 s. O Short funciona como trailer do longo.

## Legendas e áudio — pt-BR

- Narração: edge-tts pt-BR, voz `pt-BR-ThiagoNeural`.
- Legendas: "FINALMENTE, SAÍ!", "ESTOU EXAUSTO!" e "LÁ VAMOS NÓS DE NOVO!",
  com a palavra-chave em verde neon. O inglês original da referência fica
  só como comentário no código.

## Easing

Curva padrão **Pico**, do Editor de Curvas: `cubic-bezier(0.825, 0, 0.15, 1)`,
pico de 205 %/s a 49% do tempo. Usada em push-in, transições e no pop do CTA.
Alternativas: Arranque tardio e Freio longo. Ver
`video/src/stickman-library/easing.ts`.

## Arquivos

- `types.ts`, `palette.ts`, `character.ts`, `environments.ts`, `camera.ts`,
  `captions.ts`, `timeline.ts`, `story-formula.ts`, `easing.ts`,
  `StickmanCharacter.tsx`, `StickmanScene.tsx`, `index.ts`
- `README.md` (nesta pasta) — uso detalhado da biblioteca.

## O que não muda

Fila (`video_queue`), Supabase, YouTube, OAuth e publicação continuam iguais.
Esta mudança só adiciona um estilo de renderização.
