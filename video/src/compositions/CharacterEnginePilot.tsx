import React, { useMemo } from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  type CalculateMetadataFunction,
} from 'remotion';
import {
  CharacterSceneStage,
  type CharacterActionSegment,
  type CharacterEnvironment,
} from '../character-engine/CharacterAnimationEngine';
import { planCharacterActionsForScene } from '../character-engine/character-action-planner';
import { resolveMediaSource } from '../utils/media-source';

export type CharacterEnginePilotProps = {
  audioUrl?: string;
  audioDurationSeconds?: number;
};

const FPS = 30;
const SCENE_COUNT = 5;
const MIN_DURATION_SECONDS = 75;

export const calculateCharacterPilotMetadata: CalculateMetadataFunction<CharacterEnginePilotProps> = ({ props }) => {
  const narrationSeconds = Number(props.audioDurationSeconds);
  const totalSeconds = Math.max(
    MIN_DURATION_SECONDS,
    Number.isFinite(narrationSeconds) && narrationSeconds > 0 ? narrationSeconds : MIN_DURATION_SECONDS,
  );
  const sceneFrames = Math.ceil((totalSeconds * FPS) / SCENE_COUNT);
  return { durationInFrames: sceneFrames * SCENE_COUNT };
};

type PilotSceneData = {
  id: string;
  actions: CharacterActionSegment[];
  environment: CharacterEnvironment;
  title: string;
  subtitle: string;
  chapter: string;
  camera: 'static' | 'push-in' | 'track' | 'orbit' | 'crane' | 'whip-pan';
  showPhone?: boolean;
  initialX: number;
};

const PilotScene: React.FC<PilotSceneData & { from: number; durationInFrames: number }> = ({
  from, durationInFrames, actions, environment, title, subtitle, chapter, camera, showPhone, initialX,
}) => (
  <Sequence from={from} durationInFrames={durationInFrames} premountFor={FPS}>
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

export const CharacterEnginePilot: React.FC<CharacterEnginePilotProps> = ({
  audioUrl,
  audioDurationSeconds = MIN_DURATION_SECONDS,
}) => {
  const totalSeconds = Math.max(
    MIN_DURATION_SECONDS,
    Number.isFinite(audioDurationSeconds) && audioDurationSeconds > 0
      ? audioDurationSeconds
      : MIN_DURATION_SECONDS,
  );
  const sceneFrames = Math.ceil((totalSeconds * FPS) / SCENE_COUNT);

  const scenes = useMemo<PilotSceneData[]>(() => {
    const plan = (
      id: string,
      initialX: number,
      text: string,
    ): CharacterActionSegment[] => planCharacterActionsForScene({
      id,
      durationFrames: sceneFrames,
      initialX,
      text,
    });

    return [
      {
        id: 'office',
        actions: plan('office', 470, 'Sentado na mesa, o personagem recebe uma notificação no telefone, vira a cabeça, alcança o celular, pega o aparelho e rola a tela.'),
        environment: 'office',
        title: '01 / A INTERRUPÇÃO',
        subtitle: 'Uma notificação quebra a concentração. Ele olha, alcança o telefone e começa a rolar a tela.',
        chapter: 'ATENÇÃO',
        camera: 'push-in',
        showPhone: true,
        initialX: 470,
      },
      {
        id: 'corridor',
        actions: plan('corridor', 860, 'Ele se levanta, caminha pelo corredor, abre a porta e sai.'),
        environment: 'corridor',
        title: '02 / O AUTOMÁTICO',
        subtitle: 'Ele se levanta, atravessa o corredor e abre a porta. O movimento continua sem saltos entre as ações.',
        chapter: 'MOVIMENTO',
        camera: 'track',
        initialX: 860,
      },
      {
        id: 'street',
        actions: plan('street', 260, 'Ele corre na rua, salta um obstáculo e continua correndo.'),
        environment: 'street',
        title: '03 / A CORRIDA',
        subtitle: 'A pressa vira corrida. Um obstáculo aparece e o personagem salta antes de retomar o caminho.',
        chapter: 'AÇÃO',
        camera: 'whip-pan',
        initialX: 260,
      },
      {
        id: 'lab',
        actions: plan('lab', 240, 'Caminha até um painel, alcança o controle, aciona o botão e aponta para explicar o resultado.'),
        environment: 'lab',
        title: '04 / INTERAÇÃO',
        subtitle: 'No laboratório, ele alcança um controle, aciona o mecanismo e aponta para explicar o que mudou.',
        chapter: 'INTERAÇÃO',
        camera: 'orbit',
        initialX: 240,
      },
      {
        id: 'studio',
        actions: plan('outro', 270, 'Ele caminha até a câmera, fala com o público, aponta e acena.'),
        environment: 'studio',
        title: '05 / DECISÃO',
        subtitle: 'A tecnologia continua disponível. A diferença está em quem decide quando usá-la.',
        chapter: 'CONCLUSÃO',
        camera: 'push-in',
        initialX: 270,
      },
    ];
  }, [sceneFrames]);

  return (
    <AbsoluteFill style={{ background: '#080D17' }}>
      {audioUrl ? <Audio src={resolveMediaSource(audioUrl)} volume={0.96} /> : null}
      {scenes.map((scene, index) => (
        <PilotScene
          key={scene.id}
          {...scene}
          from={sceneFrames * index}
          durationInFrames={sceneFrames}
        />
      ))}
    </AbsoluteFill>
  );
};

export default CharacterEnginePilot;
