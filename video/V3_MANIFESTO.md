# Manifesto V3 — storyboard e renderer determinístico

O worker compila e valida `storyboard-v3.json` após a locução Edge TTS estar temporizada e antes do render. O contrato fica em `scripts/v3-storyboard.mjs`; o renderer Pillow/NumPy fica em `scripts/v3-pillow-renderer.py`.

## Invariantes

- Shorts: 1080×1920, 30 FPS, reset 1,8–3,0 s, até 5 palavras por beat; safe zones top 12%, bottom 22%, right 15%, left 8%.
- Long-form: 1920×1080, 30 FPS, reset 4,0–6,5 s, macro-quebra 45 s, até 10 palavras por beat; safe zone uniforme 8%.
- Um highlight em accent a 1,25× por beat; sete tratamentos sem repetição consecutiva; easing cúbico e drift contínuo.
- PixelFX de chuva apenas quando o beat menciona chuva/tempestade. Neve, poeira e cenas secas não ativam efeito.
- Librosa sincroniza pulsos quando disponível, sem retimar a locução; Shorts carregam instrução de loop até o gancho.

## Execução

```bash
python -m pip install -r video/requirements-v3-renderer.txt
node video/scripts/v3-storyboard.mjs input.json video/out/storyboard-v3.json
python video/scripts/v3-pillow-renderer.py --storyboard video/out/storyboard-v3.json --output video/out/video-v3.mp4 --audio video/public/tmp/narration.mp3
```

Os frames são Pillow + NumPy; imageio codifica H.264/yuv420p/30 FPS. FFmpeg é usado apenas para muxar a narração original, sem retiming.

## Worker Vetor

Cada vídeo grava `video/out/video-<id>-storyboard-v3.json`. O motor Pillow pode ser selecionado por item com `media_assets.type=render_engine`, `requested=python-pillow-v3`, ou via `VIDEO_RENDER_ENGINE=python-pillow-v3`. O modo automático permanece Remotion até validação visual de piloto, preservando fila Supabase, Edge TTS, publicação e cotas.
