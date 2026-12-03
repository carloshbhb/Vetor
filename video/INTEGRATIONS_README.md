# Integrações Remotion — Vetor

## Instalação local

Dentro de `video/`, execute:

```bash
npm install
```

## Módulos integrados em `src/integrations/`

1. **`LottieLayer.tsx` (`@remotion/lottie` + `lottie-web`)**
   - Coloque animações `.json` em `video/public/lottie/` e renderize com `<LottieLayer src="lottie/efeito.json" />`.
2. **`RiveCharacter.tsx` (`@rive-app/react-canvas`)**
   - Coloque personagens/cenas `.riv` em `video/public/rive/` e controle *State Machines* via props `inputs`.
3. **`VisxAnimatedChart.tsx` (`@visx/group`, `@visx/scale`, `@visx/shape`)**
   - Gráficos SVG animados quadro a quadro com `spring()` do Remotion (zero CSS keyframes).
4. **`AudiogramWaveform.tsx` (`@remotion/media-utils`)**
   - Onda sonora performática com `useWindowedAudioData()` para podcasts e narrações longas.
5. **`KineticPresetLibrary.tsx`**
   - Componentes cinéticos prontos (`StatCounter`, `ProgressRing`, `BounceTitle`) baseados em `useCurrentFrame`, `interpolate` e `spring`.
6. **`scripts/transcribe-whisper.mjs` (`@remotion/install-whisper-cpp` + `@remotion/captions`)**
   - Execute `npm run transcribe:whisper -- caminho/do/audio.mp3` para gerar JSON com timestamps por palavra compatível com `KineticCaption` e `KaraokeCaption`.
