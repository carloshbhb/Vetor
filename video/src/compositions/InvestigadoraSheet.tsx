// Folha de poses da Investigadora — verificação visual, não é vídeo.
// Grade 3x4 com 12 poses (frame 0), para conferir de uma só vez que cada
// pose/expressão renderiza e que a identidade visual se mantém.

import { AbsoluteFill } from 'remotion';
import { InvestigadoraCharacter } from '../stickman-library/InvestigadoraCharacter';
import type {
  InvestigadoraExpressionId,
  InvestigadoraPoseId,
} from '../stickman-library/investigadora';

const CELLS: { pose: InvestigadoraPoseId; expression: InvestigadoraExpressionId; label: string }[] = [
  { pose: 'standing', expression: 'confiante', label: 'Em pé · confiante' },
  { pose: 'walking', expression: 'confiante', label: 'Caminhando' },
  { pose: 'running', expression: 'confiante', label: 'Correndo' },
  { pose: 'thinking', expression: 'pensando', label: 'Pensando' },
  { pose: 'pointing', expression: 'confiante', label: 'Apontando a pista' },
  { pose: 'inspecting', expression: 'surpresa', label: 'Inspecionando' },
  { pose: 'celebrating', expression: 'feliz', label: 'Comemorando' },
  { pose: 'exhausted', expression: 'cansada', label: 'Exausta' },
  { pose: 'proud', expression: 'confiante', label: 'Orgulhosa' },
  { pose: 'waving', expression: 'feliz', label: 'Acenando' },
  { pose: 'typing', expression: 'pensando', label: 'Digitando' },
  { pose: 'sleeping', expression: 'dormindo', label: 'Dormindo' },
];

export const InvestigadoraSheet = () => {
  return (
    <AbsoluteFill style={{ background: '#FFFFFF', padding: 30 }}>
      <div
        style={{
          display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gridTemplateRows: 'repeat(4, 1fr)',
          gap: 16, width: '100%', height: '100%',
        }}
      >
        {CELLS.map((cell) => (
          <div key={cell.pose} style={{ background: '#F4F6F2', borderRadius: 16, overflow: 'hidden', position: 'relative' }}>
            <div style={{ position: 'absolute', inset: '8px 8px 44px 8px' }}>
              <InvestigadoraCharacter frame={0} expression={cell.expression} pose={cell.pose} />
            </div>
            <div
              style={{
                position: 'absolute', left: 0, right: 0, bottom: 0, height: 40,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: 'Arial, sans-serif', fontWeight: 700, fontSize: 26, color: '#111111',
              }}
            >
              {cell.label}
            </div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
