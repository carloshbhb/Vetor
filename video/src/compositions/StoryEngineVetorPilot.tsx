import React from 'react';
import {
  AbsoluteFill, Audio, Composition, Sequence, interpolate, useCurrentFrame, useVideoConfig,
} from 'remotion';
import { StoryShot } from '../vendor/remotion-story-engine-reference/src/three/StoryShot';
import { B, Floor, Person3D, Sign, Street3D, Tree3D } from '../vendor/remotion-story-engine-reference/src/three/env';

export type StoryEngineVetorPilotProps = { audioUrl?: string };

const colors = { ink: '#172333', cyan: '#8FE5F2', amber: '#FFC078', paper: '#F3EBDD' };

const SceneLabel: React.FC<{ kicker: string; title: string; detail: string; accent?: string }> = ({ kicker, title, detail, accent = colors.cyan }) => {
  const f = useCurrentFrame();
  const opacity = interpolate(f, [0, 12, 90, 108], [0, 1, 1, 0.96], { extrapolateRight: 'clamp' });
  const y = interpolate(f, [0, 18], [42, 0], { extrapolateRight: 'clamp' });
  return (
    <div style={{ position: 'absolute', left: 100, right: 100, bottom: 110, opacity, transform: `translateY(${y}px)`, color: '#fff', fontFamily: 'Inter, Arial, sans-serif' }}>
      <div style={{ fontSize: 24, fontWeight: 800, letterSpacing: 6, color: accent, marginBottom: 18 }}>{kicker}</div>
      <div style={{ fontSize: 76, lineHeight: 0.98, fontWeight: 900, maxWidth: 1200, letterSpacing: -3, textShadow: '0 8px 36px #0009' }}>{title}</div>
      <div style={{ fontSize: 30, marginTop: 22, maxWidth: 1050, lineHeight: 1.3, color: '#E5EAF0' }}>{detail}</div>
    </div>
  );
};

const OfficeWorld = () => (
  <>
    <Floor c="#333B48" size={80} />
    <B p={[0, 1.5, -5]} s={[14, 3, 0.3]} c="#253449" />
    <B p={[-4, 0.9, -2]} s={[2.2, 1.8, 1.2]} c="#566577" />
    <B p={[4, 1.1, -3]} s={[2.8, 2.2, 1.2]} c="#35485B" />
    <B p={[0, 3.5, -8]} s={[8, 0.08, 0.08]} c="#FFC078" e="#FF9B4A" ei={1.8} />
    <Sign p={[0, 3.2, -4.78]} w={5.5} h={1.05} text="THE STORY STARTS HERE" bg="#1A2838" fg="#F5EBDD" size={0.32} />
  </>
);
const StreetWorld = () => (
  <>
    <Street3D />
    <Tree3D p={[-5, 0, -3]} s={1.5} />
    <Tree3D p={[5, 0, -7]} s={1.8} />
    <B p={[0, 0.04, 2]} s={[22, 0.08, 7]} c="#27313D" />
    <B p={[0, 0.09, 2]} s={[0.18, 0.03, 7]} c="#F8D77B" cast={false} />
  </>
);
const ControlRoomWorld = () => (
  <>
    <Floor c="#202B3A" size={80} />
    <B p={[0, 2, -5]} s={[13, 4, 0.4]} c="#18283B" />
    <B p={[-3.5, 2.2, -4.72]} s={[3.2, 2.1, 0.08]} c="#123C4B" e="#1E9BB3" ei={0.7} />
    <B p={[3.5, 2.2, -4.72]} s={[3.2, 2.1, 0.08]} c="#44302A" e="#D97745" ei={0.65} />
    <Sign p={[0, 4.1, -4.7]} w={5} h={0.8} text="EVIDENCE / ANALYSIS" bg="#172333" fg="#8FE5F2" size={0.34} glow={0.4} />
    {[-2, 0, 2].map((x) => <B key={x} p={[x, 0.7, -1.8]} s={[0.75, 1.4, 0.75]} c="#43536A" />)}
  </>
);

export const StoryEngineVetorPilot: React.FC<StoryEngineVetorPilotProps> = ({ audioUrl }) => {
  const { fps } = useVideoConfig();
  const total = 3 * 8 * fps;
  return (
    <AbsoluteFill style={{ background: '#101722' }}>
      <Sequence from={0} durationInFrames={8 * fps}>
        <StoryShot cam={{ pos: [8, 5, 12], target: [0, 1.8, -3], fov: 34 }} mood="lamp" blur={8} glow="#FFB36B" glowI={0.9} drift={1.2} world={<OfficeWorld />}>
          <Person3D p={[0, 0, 0]} c="#314D68" mood="flat" />
        </StoryShot>
        <SceneLabel kicker="01 / THE INVESTIGATION" title="Toda história começa com uma pergunta." detail="Câmera em travelling lento, cenário com profundidade e personagem em primeiro plano." accent={colors.amber} />
      </Sequence>
      <Sequence from={8 * fps} durationInFrames={8 * fps}>
        <StoryShot cam={{ pos: [-9, 4.5, 10], target: [0, 1.5, 0], fov: 31 }} mood="rain" blur={10} glow="#8FE5F2" glowI={1.15} drift={1.7} world={<StreetWorld />}>
          <Person3D p={[0, 0, 0]} c="#52647A" walk={0.7} reach={0.6} mood="flat" />
        </StoryShot>
        <SceneLabel kicker="02 / FOLLOW THE CLUES" title="O cenário também conta a história." detail="Mudança de eixo, atmosfera fria e separação entre ambiente e personagem." />
      </Sequence>
      <Sequence from={16 * fps} durationInFrames={8 * fps}>
        <StoryShot cam={{ pos: [7, 4, 13], target: [0, 1.8, -3], fov: 32 }} mood="dusk" blur={7} glow="#FF9B72" glowI={1.2} drift={0.9} world={<ControlRoomWorld />}>
          <Person3D p={[1.5, 0, 0]} c="#344B65" reach={0.8} mood="smile" />
        </StoryShot>
        <SceneLabel kicker="03 / THE REVEAL" title="Revelação com luz, escala e intenção." detail="O motor organiza a cena; o diretor define ritmo, foco e emoção." accent={colors.amber} />
      </Sequence>
      {audioUrl ? <Audio src={audioUrl} volume={0.9} /> : null}
    </AbsoluteFill>
  );
};

export const storyEngineVetorPilotMetadata = () => ({
  durationInFrames: 24 * 30,
  fps: 30,
  width: 1920,
  height: 1080,
});
