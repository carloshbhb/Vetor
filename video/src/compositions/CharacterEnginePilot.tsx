import React from 'react';
import { AbsoluteFill, Audio, Sequence } from 'remotion';
import {
  buildActionSegment,
  CharacterSceneStage,
  type CharacterActionSegment,
} from '../character-engine/CharacterAnimationEngine';

export type CharacterEnginePilotProps = {
  audioUrl?: string;
};

const FPS = 30;
const SCENE_FRAMES = 12 * FPS;

function sceneActions(
  items: Array<[id: string, action: CharacterActionSegment['action'], start: number, end: number, fromX?: number, toX?: number, facing?: 1 | -1]>,
): CharacterActionSegment[] {
  return items.map(([id, action, start, end, fromX, toX, facing]) =>
    buildActionSegment(id, action, start, end, fromX, toX, facing ?? 1),
  );
}

const OFFICE_ACTIONS = sceneActions([
  ['sit-at-desk', 'sit', 0, 72, 470, 470],
  ['notification', 'notice', 72, 108, 470, 470],
  ['turn-to-phone', 'turn-head', 108, 145, 470, 470],
  ['reach-phone', 'reach', 145, 202, 470, 470],
  ['pick-up-phone', 'pickup', 202, 255, 470, 470],
  ['scroll', 'scroll', 255, 360, 470, 470],
]);

const CORRIDOR_ACTIONS = sceneActions([
  ['stand-up', 'stand', 0, 48, 470, 470],
  ['walk-to-door', 'walk', 48, 236, 470, 1320],
  ['open-door', 'open-door', 236, 292, 1320, 1320],
  ['leave-room', 'walk', 292, 360, 1320, 1590],
]);

const STREET_ACTIONS = sceneActions([
  ['run-into-street', 'run', 0, 150, 260, 1050],
  ['jump-obstacle', 'jump', 150, 216, 1050, 1210],
  ['keep-running', 'run', 216, 360, 1210, 1650],
]);

const LAB_ACTIONS = sceneActions([
  ['enter-lab', 'walk', 0, 100, 240, 720],
  ['reach-control', 'reach', 100, 158, 720, 720],
  ['activate-control', 'pickup', 158, 216, 720, 720],
  ['explain-board', 'point', 216, 294, 720, 720],
  ['talk-through', 'talk', 294, 360, 720, 720],
]);

const OUTRO_ACTIONS = sceneActions([
  ['walk-to-center', 'walk', 0, 92, 270, 890],
  ['address-viewer', 'talk', 92, 250, 890, 890],
  ['point-to-message', 'point', 250, 304, 890, 890],
  ['wave-goodbye', 'wave', 304, 360, 890, 890],
]);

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
    {audioUrl ? <Audio src={audioUrl} volume={0.96} /> : null}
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
