# Integrações Remotion — Vetor

## Instalação local

Dentro de `video/`, execute:

```bash
npm install
```

## Módulos integrados em `src/integrations/`

1. **`SmartphoneStage3D.tsx` (`@remotion/three` + `@react-three/drei`)**
   - Mockup 3D de smartphone inspirado em `remotion-dev/template-three`, com iluminação HDRI procedural offline-safe (`<Environment>` + `<Lightformer>`) e `ContactShadows`.
2. **`ShortsPresets.tsx`**
   - Templates verticais `TopListScene` e `QuoteSpotlightScene` com margens seguras do YouTube Shorts.
3. **`LottieLayer.tsx` (`@remotion/lottie` + `lottie-web`)**
   - Coloque animações `.json` em `video/public/lottie/` e renderize com `<LottieLayer src="lottie/efeito.json" />`.
4. **`RiveCharacter.tsx` (`@rive-app/react-canvas`)**
   - Coloque personagens/cenas `.riv` em `video/public/rive/` e controle *State Machines* via props `inputs`.
5. **`VisxAnimatedChart.tsx` (`@visx/group`, `@visx/scale`, `@visx/shape`)**
   - Gráficos SVG animados quadro a quadro com `spring()` do Remotion.
6. **`AudiogramWaveform.tsx` (`@remotion/media-utils`)**
   - Onda sonora performática com `useWindowedAudioData()`.
7. **`KineticPresetLibrary.tsx`**
   - Presets `StatCounter`, `ProgressRing` e `BounceTitle`.
8. **`scripts/transcribe-whisper.mjs` (`@remotion/install-whisper-cpp` + `@remotion/captions`)**
   - Execute `npm run transcribe:whisper -- caminho/do/audio.mp3`.
9. **`MixamoCharacter3D.tsx` (`@remotion/three` + `@react-three/drei`)**
   - Personagem esquelético `.glb` exportado via Mixamo2GLBAnimationMerger ou Blender, com toon shading determinístico por frame (nunca `useFrame()`); coloque o `.glb` em `video/public/models/`.

## Skills adicionadas (`.opencode/skills/` e `.agents/skills/`)
- `remotion-3d-scenes`: regras de `@remotion/three`, HDRI offline-safe e proibição de `useFrame()`.
- `remotion-shorts-pacing`: ritmo de 35–55s, zonas seguras e tipografia cinética.

## Repositórios de referência para expandir cenários 3D e templates
- `remotion-dev/template-three`: https://github.com/remotion-dev/template-three
- `uxfreak/walking-characters-remotion`: https://github.com/uxfreak/walking-characters-remotion
- `pmndrs/threejs-journey`: https://github.com/pmndrs/threejs-journey
- `pmndrs/drei-vanilla`: https://github.com/pmndrs/drei-vanilla
- `reactvideoeditor/remotion-templates`: https://github.com/reactvideoeditor/remotion-templates
- `social-media-skills/remotion-shorts-skill`: https://github.com/social-media-skills/remotion-shorts-skill
