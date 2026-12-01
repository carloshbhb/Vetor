import React from 'react';
import { AbsoluteFill, Audio, Sequence } from 'remotion';
import {
  CharacterSceneStage,
  type CharacterActionSegment,
} from '../character-engine/CharacterAnimationEngine';
import { planCharacterActionsForScene } from '../character-engine/character-action-planner';
import { resolveMediaSource } from '../utils/media-source';

export type CharacterEnginePilotProps = {
  audioUrl?: string;
};

const FPS = 30;
const SCENE_FRAMES = 15 * FPS;

const OFFICE_ACTIONS = planCharacterActionsForScene({
  id: 'office',
  durationFrames: SCENE_FRAMES,
  initialX: 470,
  text: 'Sentado na mesa, o personagem recebe uma notificação no telefone, vira a cabeça, alcança o celular, pega o aparelho e rola a tela.',
});

const CORRIDOR_ACTIONS = planCharacterActionsForScene({
  id: 'corridor',
  durationFrames: SCENE_FRAMES,
  initialX: 860,
  text: 'Ele se levanta, caminha pelo corredor, abre a porta e sai.',
});

const STREET_ACTIONS = planCharacterActionsForScene({
  id: 'street',
  durationFrames: SCENE_FRAMES,
  initialX: 260,
  text: 'Ele corre na rua, salta um obstáculo e continua correndo.',
});

const LAB_ACTIONS = planCharacterActionsForScene({
  id: 'lab',
  durationFrames: SCENE_FRAMES,
  initialX: 240,
  text: 'Caminha até um painel, alcança o controle, aciona o botão e aponta para explicar o resultado.',
});

const OUTRO_ACTIONS = planCharacterActionsForScene({
  id: 'outro',
  durationFrames: SCENE_FRAMES,
  initialX: 270,
  text: 'Ele caminha até a câmera, fala com o público, aponta e acena.',
});

const PilotScene: React.FC<{
  from: number;
  actions: CharacterActionSegment[];
  environment: 'office' | 'corridor' | 'street' | 'lab' | 'studio';
  title: string;
  subtitle: string;
  chapter: string;
  camera?: 'static' | 'push-in' | 'track';
  showPhone?: boolean;
  initialX?: number;
}> = ({ from, actions, environment, title, subtitle, chapter, camera, showPhone, initialX }) => (
  <Sequence from={from} durationInFrames={SCENE_FRAMES} premountFor={FPS}>
    <CharacterSceneStage
      environment={environment}
      actions={actions}
      title={title}
      subtitle={subtitle}
      chapter={chapter}
      camera={camera}
      showPhone={showPhone}
      initialX={initialX}
    />
  </Sequence>
);

export const CharacterEnginePilot: React.FC<CharacterEnginePilotProps> = ({ audioUrl }) => (
  <AbsoluteFill style={{ background: '#080D17' }}>
    {audioUrl ? <Audio src={resolveMediaSource(audioUrl)} volume={0.96} /> : null}
    <PilotScene
      from={0}
      actions={OFFICE_ACTIONS}
      environment="office"
      title="01 / A INTERRUPÇÃO"
      subtitle="Uma notificação quebra a concentração. O personagem olha, alcança o telefone e começa a rolar a tela."
      chapter="ATENÇÃO"
      camera="push-in"
      showPhone
      initialX={470}
    />
    <PilotScene
      from={SCENE_FRAMES}
      actions={CORRIDOR_ACTIONS}
      environment="corridor"
      title="02 / O AUTOMÁTICO"
      subtitle="Ele se levanta, atravessa o corredor e abre a porta. O movimento continua sem saltos entre as ações."
      chapter="MOVIMENTO"
      camera="track"
      initialX={860}
    />
    <PilotScene
      from={SCENE_FRAMES * 2}
      actions={STREET_ACTIONS}
      environment="street"
      title="03 / A CORRIDA"
      subtitle="A pressa vira corrida. Um obstáculo aparece e o personagem salta antes de retomar o caminho."
      chapter="AÇÃO"
      camera="track"
      initialX={260}
    />
    <PilotScene
      from={SCENE_FRAMES * 3}
      actions={LAB_ACTIONS}
      environment="lab"
      title="04 / INTERAÇÃO"
      subtitle="No laboratório, ele alcança um controle, aciona o mecanismo e aponta para explicar o que mudou."
      chapter="INTERAÇÃO"
      camera="push-in"
      initialX={240}
    />
    <PilotScene
      from={SCENE_FRAMES * 4}
      actions={OUTRO_ACTIONS}
      environment="studio"
      title="05 / DECISÃO"
      subtitle="A tecnologia continua disponível. A diferença é quem decide quando usá-la."
      chapter="CONCLUSÃO"
      camera="push-in"
      initialX={270}
    />
  </AbsoluteFill>
);

export default CharacterEnginePilot;
