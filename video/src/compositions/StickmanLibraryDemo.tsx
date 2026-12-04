// Vetor — demonstração da Biblioteca Stickman 2D.
// Composição separada: não altera o StickmanWorkSleepRepeat (rig 3D V2)
// nem nenhuma outra composição registrada no Root.tsx.
// O personagem é 2D (SVG); a profundidade vem do cenário pintado.
//
// v3: com áudio — narração em pt-BR + vento + passos + pop do CTA, no mix
// `public/audio/stickman-v3-mix.mp3` (23,07 s, ~-14 LUFS), gerado por
// `scripts/generate-stickman-v3-audio.mjs`. Ver `stickman-library/captions.ts`
// (AUDIO_MIX_V3): a voz do v3 é a síntese da plataforma (Helio), porque o
// edge-tts estava bloqueado no ambiente de render; para a produção final,
// trocar a voz de volta para pt-BR-ThiagoNeural.

import { Audio, staticFile, useCurrentFrame } from 'remotion';
import { StickmanScene } from '../stickman-library/StickmanScene';

export const StickmanLibraryDemo = () => {
  const frame = useCurrentFrame();
  return (
    <>
      <StickmanScene frame={frame} />
      <Audio src={staticFile('audio/stickman-v3-mix.mp3')} />
    </>
  );
};
