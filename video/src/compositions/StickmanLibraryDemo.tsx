// Vetor — demonstração da Biblioteca Stickman 2D.
// Composição separada: não altera o StickmanWorkSleepRepeat (rig 3D V2)
// nem nenhuma outra composição registrada no Root.tsx.
// O personagem é 2D (SVG); a profundidade vem do cenário pintado.

import { useCurrentFrame } from 'remotion';
import { StickmanScene } from '../stickman-library/StickmanScene';

export const StickmanLibraryDemo = () => {
  const frame = useCurrentFrame();
  return <StickmanScene frame={frame} />;
};
