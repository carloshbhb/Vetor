import { continueRender, delayRender, staticFile } from 'remotion';

let started = false;

/** Loads Montserrat 800 (labels, captions, 3D sign textures) and holds the render until ready. */
export const loadFonts3D = () => {
  if (started || typeof document === 'undefined') return;
  started = true;
  const handle = delayRender('Loading Montserrat');
  const face = new FontFace('Montserrat', `url(${staticFile('Montserrat800.woff2')})`, { weight: '800' });
  face
    .load()
    .then((f) => {
      (document.fonts as unknown as { add: (x: FontFace) => void }).add(f);
      continueRender(handle);
    })
    .catch(() => continueRender(handle));
};
