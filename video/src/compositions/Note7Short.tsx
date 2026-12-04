// Vetor — Short 1 v2: "O celular que explodiu no bolso" (Galaxy Note 7).
// 60 s, 1080x1920, 30 fps, 1800 frames, 40 cenas de 1,5 s.
// Personagem: stickman 2D da biblioteca (Note7BeatScene, um set próprio
// por cena — ver Note7Scene.tsx). Áudio: mix
// `public/audio/note7-short-mix-v2.mp3` (60 s, ~-14 LUFS), gerado por
// `scripts/generate-note7-audio-v2.mjs` com narração POR CENA e tempos
// medidos (note7-timing.ts). Voz: síntese da plataforma (Helio), porque
// o edge-tts está bloqueado neste ambiente; para a produção final,
// trocar a voz de volta para pt-BR-ThiagoNeural.
//
// Fonte da legenda: Archivo Black vendada em `public/fonts/` (mesma
// URL/versão do @remotion/google-fonts — o loadFont() dele baixa do
// Google em tempo de render, bloqueado aqui). Carregada via FontFace e
// o render espera por ela (delayRender) para nenhuma legenda sair com
// a fonte de fallback.
//
// Transições (@remotion/transitions): cada cena é uma Sequence de 53
// frames (45 do beat + 8 de sobreposição) e a transição entre cenas dura
// 8 frames (slide/fade alternados). Total: 39×53 + 45 − 39×8 = 1800
// frames — os 60 s são preservados. O áudio fica fora do TransitionSeries
// (toca do início ao fim, alinhado aos tempos medidos).

import { useEffect, useState } from 'react';
import { Audio, continueRender, delayRender, staticFile } from 'remotion';
import { TransitionSeries, linearTiming } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { slide } from '@remotion/transitions/slide';
import { NOTE7_BEATS } from '../stickman-library/note7';
import { Note7BeatSceneWithFrame } from '../stickman-library/Note7Scene';

const TRANSITION_FRAMES = 8;
const SEQUENCE_FRAMES = 45 + TRANSITION_FRAMES; // 53

let fontPromise: Promise<void> | null = null;
function ensureCaptionFont(): Promise<void> {
  if (fontPromise) return fontPromise;
  fontPromise = (async () => {
    if (typeof FontFace === 'undefined') return;
    const face = new FontFace(
      'Archivo Black',
      `url(${staticFile('fonts/archivo-black.woff2')}) format('woff2')`,
      { weight: '400' },
    );
    const loaded = await face.load();
    document.fonts.add(loaded);
    await document.fonts.load('16px "Archivo Black"');
  })().catch(() => undefined);
  return fontPromise;
}

export const Note7Short = () => {
  const [fontHandle] = useState(() => delayRender('archivo-black'));
  useEffect(() => {
    ensureCaptionFont().then(() => continueRender(fontHandle));
  }, [fontHandle]);

  const children: React.ReactNode[] = [];
  NOTE7_BEATS.forEach((beat, i) => {
    children.push(
      <TransitionSeries.Sequence
        key={beat.id}
        durationInFrames={i === NOTE7_BEATS.length - 1 ? 45 : SEQUENCE_FRAMES}
      >
        <Note7BeatSceneWithFrame beat={beat} />
      </TransitionSeries.Sequence>,
    );
    if (i < NOTE7_BEATS.length - 1) {
      const presentation =
        i % 3 === 0
          ? slide({ direction: 'from-right' })
          : i % 3 === 1
            ? fade()
            : slide({ direction: 'from-left' });
      children.push(
        <TransitionSeries.Transition
          key={`t-${beat.id}`}
          presentation={presentation}
          timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
        />,
      );
    }
  });

  return (
    <>
      <TransitionSeries>{children}</TransitionSeries>
      <Audio src={staticFile('audio/note7-short-mix-v2.mp3')} />
    </>
  );
};
