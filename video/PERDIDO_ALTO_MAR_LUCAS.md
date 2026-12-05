# Piloto — Perdido em Alto-Mar: Como Sobreviver Sem Água Doce?

## Identidade do personagem

Lucas foi reconstruído como ilustração vetorial 2D a partir das duas referências fornecidas pelo usuário: cabeça grande branca e arredondada, cabelo castanho curto espetado, olhos pretos ovais, sobrancelhas expressivas, camisa azul-clara com gola, calça cinza-amarronzada e membros de traço fino. O mesmo componente SVG é reutilizado em todas as cenas para preservar o modelo.

## Produção

- 9 cenas de 5 segundos e cartela de título de 2 segundos após o gancho inicial.
- Duração total: 47 segundos.
- 1920×1080, 30 FPS, H.264 + AAC, yuv420p.
- Narração independente por cena com Edge TTS pt-BR-AntonioNeural.
- Ilustrações SVG/Remotion autorais, sem depender de OpenArt ou de um serviço externo de geração de vídeo.
- 9 stills PNG extraídos individualmente do render, mais uma folha de contato.
- O render é isolado da fila, das cotas diárias e da publicação no YouTube.

## Executar no runner

    cd video
    python -m venv .venv
    .venv/bin/python -m pip install edge-tts
    npm ci
    node scripts/perdido-alto-mar-contract.test.mjs
    node scripts/create-ocean-survival-audio.mjs
    npx remotion render src/Root.tsx OceanSurvivalExplainer out/perdido-alto-mar-lucas.mp4 --codec=h264 --pixel-format=yuv420p --crf=18 --gl=swangle

O workflow .github/workflows/render-perdido-alto-mar-lucas.yml automatiza TTS, render, exportação das 9 imagens, validação do MP4 e upload dos artefatos do GitHub Actions.

## Segurança editorial

Não apresenta água do mar como potável, não sugere ingerir urina e não mostra filtragem de sal por tecido. A coleta ocorre em superfície limpa e protegida dos respingos do mar. O vídeo recomenda sombra, economia de esforço e sinalização de socorro; a água coletada não é declarada potável sem tratamento adequado.
