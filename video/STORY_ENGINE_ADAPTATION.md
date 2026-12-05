# Story Engine — adaptação cinematográfica Vetor

## Estado
Piloto isolado registrado como `StoryEngineVetorPilot` em `src/Root.tsx`. O motor de referência permanece preservado em `vendor/remotion-story-engine-reference`.

## Arquitetura do piloto
- `StoryShot`: composição de mundo desfocado + personagem em foco, luzes, atmosfera, gradação, vinheta, grão e drift de câmera.
- `env.tsx`: primitivas de cenário e personagem 3D usadas como camada de blocking visual.
- Três sequências de oito segundos, cada uma com câmera, mood, paleta, cenário e ação diferentes.
- Render determinístico com Remotion; nenhuma animação depende de relógio de navegador.
- Composição 1920×1080 a 30 fps, 24 segundos, sem integração à fila ou publicação.

## Integração com o personagem Vetor
Este primeiro corte usa o personagem 3D de referência para provar a linguagem cinematográfica e a integração de render. Não substitui o stickman investigativo Vetor. A próxima iteração deve mapear o rig/figurino/expressões Vetor para uma camada 3D compatível com StoryShot ou usar o personagem 2D Vetor como foreground com composição de câmera coordenada.

## Critérios de aceite
1. `npx tsc --noEmit` passa em `video/`.
2. `npx remotion compositions src/Root.tsx` lista `StoryEngineVetorPilot`.
3. Render MP4 1920×1080/30 fps reproduzível.
4. QA de mídia confirma stream de vídeo e áudio quando trilha for adicionada.
5. Revisão visual confirma separação de planos, legibilidade, ritmo e ausência de cenas repetidas.

## Limites
Não muda renderizador padrão, filas, cotas, OAuth, Supabase, workflow de publicação nem deploy. Nenhuma dependência adicional foi introduzida nesta etapa.
