// Vetor — demonstração da Investigadora (biblioteca stickman, SVG 2D).
// 1080x1920, 30 fps, 690 frames (23,0 s). A investigadora investiga o caso
// do celular que explodiu — o roteiro 1 dos 5 Shorts virais.
// Beats: rua à noite caminhando (0-180) → inspecionando a pista (180-330)
// → pensando (330-480) → comemorando + CTA INSCREVA-SE (480-690).
// Áudio: public/audio/investigadora-mix.mp3 (narração pt-BR + vento +
// passos + pop), gerado por scripts/generate-investigadora-audio.mjs.
// Voz: Aria (avocado_v2:MAI_01, feminina), síntese da plataforma — o
// edge-tts estava bloqueado neste ambiente (ver v3, captions.ts
// AUDIO_MIX_V3); para a produção final, trocar de volta para
// pt-BR-ThiagoNeural... não: a investigadora é uma personagem feminina;
// a voz de produção é uma voz feminina pt-BR do edge-tts (ex.:
// pt-BR-FranciscaNeural). O mix, os tempos e a normalização (-14 LUFS)
// já estão prontos — basta trocar a voz no script.

import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { InvestigadoraCharacter } from '../stickman-library/InvestigadoraCharacter';

const CAPTIONS: { text: string; keyword: string; start: number; end: number }[] = [
  { text: 'UM CASO MISTERIOSO!', keyword: 'MISTERIOSO', start: 30, end: 165 },
  { text: 'ACHEI A PISTA!', keyword: 'PISTA', start: 210, end: 315 },
  { text: 'QUEM FEZ ISSO?', keyword: 'QUEM', start: 360, end: 465 },
  { text: 'CASO RESOLVIDO!', keyword: 'RESOLVIDO', start: 510, end: 660 },
];

function Caption({ frame }: { frame: number }) {
  const cap = CAPTIONS.find((c) => frame >= c.start && frame <= c.end);
  if (!cap) return null;
  const [before, after] = cap.text.split(cap.keyword);
  return (
    <div
      style={{
        position: 'absolute', left: 0, right: 0, bottom: 300, textAlign: 'center',
        fontFamily: 'Arial, sans-serif', fontWeight: 900, fontSize: 64, lineHeight: 1.1,
        color: '#FFFFFF', textShadow: '0 4px 0 #000, 4px 0 0 #000, -4px 0 0 #000, 0 -4px 0 #000',
      }}
    >
      {before}
      <span style={{ color: '#39FF14' }}>{cap.keyword}</span>
      {after}
    </div>
  );
}

function NightStreet({ children }: { children?: React.ReactNode }) {
  return (
    <AbsoluteFill style={{ background: '#1B2A4A' }}>
      <svg viewBox="0 0 1080 1920" width="100%" height="100%">
        <rect x={0} y={0} width={1080} height={1200} fill="#1B2A4A" />
        <circle cx={120} cy={180} r={4} fill="#FFFFFF" />
        <circle cx={420} cy={120} r={4} fill="#FFFFFF" />
        <circle cx={760} cy={220} r={4} fill="#FFFFFF" />
        <circle cx={960} cy={140} r={4} fill="#FFFFFF" />
        <g fill="#2A3242">
          <rect x={0} y={300} width={220} height={900} />
          <rect x={860} y={240} width={220} height={960} />
          <rect x={240} y={420} width={180} height={780} fill="#1E2530" />
          <rect x={660} y={380} width={180} height={820} fill="#1E2530" />
        </g>
        <g fill="#F5D76E">
          <rect x={40} y={380} width={60} height={90} />
          <rect x={40} y={540} width={60} height={90} />
          <rect x={900} y={320} width={60} height={90} />
          <rect x={900} y={500} width={60} height={90} />
          <rect x={700} y={460} width={50} height={80} />
        </g>
        {/* Poste + cone de luz. */}
        <polygon points="880,180 700,1200 1060,1200" fill="#EDE6A8" opacity={0.28} />
        <rect x={872} y={120} width={16} height={1080} fill="#3A4450" />
        <circle cx={880} cy={120} r={42} fill="#F7E9A0" stroke="#3A4450" strokeWidth={8} />
        <rect x={0} y={1200} width={1080} height={720} fill="#232B36" />
        <rect x={0} y={1200} width={1080} height={60} fill="#3A4450" />
        <line x1={0} y1={1560} x2={1080} y2={1560} stroke="#5A6B70" strokeWidth={10} strokeDasharray="80 60" />
      </svg>
      {children}
    </AbsoluteFill>
  );
}

function Office({ children }: { children?: React.ReactNode }) {
  return (
    <AbsoluteFill style={{ background: '#D6E4E2' }}>
      <svg viewBox="0 0 1080 1920" width="100%" height="100%">
        <rect x={0} y={0} width={1080} height={1920} fill="#D6E4E2" />
        <rect x={80} y={220} width={360} height={480} rx={12} fill="#8A6F4D" />
        <rect x={110} y={250} width={300} height={420} fill="#BFE8F2" />
        <circle cx={360} cy={330} r={70} fill="#F7E07A" />
        <rect x={0} y={1200} width={1080} height={720} fill="#B9CFCB" />
        <rect x={640} y={900} width={360} height={300} rx={10} fill="#F4F6F2" stroke="#9AA5A0" strokeWidth={6} />
        <circle cx={700} cy={980} r={10} fill="#E53935" />
        <line x1={680} y1={1020} x2={960} y2={1020} stroke="#9AA5A0" strokeWidth={6} />
        <line x1={680} y1={1060} x2={960} y2={1060} stroke="#9AA5A0" strokeWidth={6} />
      </svg>
      {children}
    </AbsoluteFill>
  );
}

function Cta({ children }: { children?: React.ReactNode }) {
  const rays = Array.from({ length: 24 }, (_, i) => (i * 360) / 24);
  return (
    <AbsoluteFill style={{ background: '#F7C948' }}>
      <svg viewBox="0 0 1080 1920" width="100%" height="100%">
        {rays.map((deg) => (
          <polygon
            key={deg}
            points="540,700 500,0 580,0"
            fill={deg % 30 === 0 ? '#FFE98A' : '#EFBF2E'}
            opacity={0.85}
            transform={`rotate(${deg} 540 700)`}
          />
        ))}
        <circle cx={540} cy={700} r={300} fill="#FFE98A" opacity={0.7} />
      </svg>
      <div
        style={{
          position: 'absolute', left: 140, right: 140, top: 1230, height: 150,
          background: '#E53935', borderRadius: 90, display: 'flex',
          alignItems: 'center', justifyContent: 'center',
          fontFamily: 'Arial, sans-serif', fontWeight: 900, fontSize: 72, color: '#FFFFFF',
          boxShadow: '0 10px 0 #B71C1C',
        }}
      >
        INSCREVA-SE
      </div>
      {children}
    </AbsoluteFill>
  );
}

export const InvestigadoraDemo = () => {
  const frame = useCurrentFrame();
  // Caminhada da esquerda para a direita na rua (frames 0-180).
  const walkX = interpolate(frame, [0, 180], [-40, 120], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const charStyle: React.CSSProperties = {
    position: 'absolute', left: '50%', bottom: 180, width: 520, height: 1040,
    transform: 'translateX(-50%)',
  };

  if (frame < 180) {
    return (
      <NightStreet>
        <div style={{ ...charStyle, transform: `translateX(calc(-50% + ${walkX}px))` }}>
          <InvestigadoraCharacter frame={frame} expression="confiante" pose="walking" />
        </div>
        <Caption frame={frame} />
        <Audio src={staticFile('audio/investigadora-mix.mp3')} />
      </NightStreet>
    );
  }
  if (frame < 330) {
    return (
      <NightStreet>
        {/* Pista brilhando no chão. */}
        <div style={{ position: 'absolute', left: '50%', bottom: 320, transform: 'translateX(-50%)' }}>
          <svg width={420} height={120} viewBox="0 0 420 120">
            <ellipse cx={210} cy={60} rx={190} ry={44} fill="#F7E07A" opacity={0.85} />
            <ellipse cx={210} cy={60} rx={120} ry={26} fill="#FFF3A0" />
            <path d="M 60 20 l 10 22 22 4 -16 16 4 22 -20 -12 -20 12 4 -22 -16 -16 22 -4 z" fill="#FFFFFF" />
            <path d="M 330 10 l 8 18 18 3 -13 13 3 18 -16 -10 -16 10 3 -18 -13 -13 18 -3 z" fill="#FFFFFF" />
          </svg>
        </div>
        <div style={charStyle}>
          <InvestigadoraCharacter frame={frame} expression={frame >= 300 ? 'surpresa' : 'pensando'} pose="inspecting" />
        </div>
        <Caption frame={frame} />
        <Audio src={staticFile('audio/investigadora-mix.mp3')} />
      </NightStreet>
    );
  }
  if (frame < 480) {
    return (
      <Office>
        <div style={charStyle}>
          <InvestigadoraCharacter frame={frame} expression="pensando" pose="thinking" />
        </div>
        <Caption frame={frame} />
        <Audio src={staticFile('audio/investigadora-mix.mp3')} />
      </Office>
    );
  }
  return (
    <Cta>
      {/* Personagem menor e mais alta no CTA: na v1 as pernas cobriam o
          botão INSCREVA-SE. Agora os pés terminam em y~1190 e o botão
          começa em y 1230. */}
      <div style={{ ...charStyle, width: 440, height: 880, bottom: 620 }}>
        <InvestigadoraCharacter frame={frame} expression="feliz" pose="celebrating" />
      </div>
      <Caption frame={frame} />
      <Audio src={staticFile('audio/investigadora-mix.mp3')} />
    </Cta>
  );
};
