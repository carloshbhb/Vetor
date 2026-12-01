import React from 'react';
import { sampleLocomotionPose, sampleCinematicCamera, solveTwoBoneIK } from './cinematic-motion';
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

export const CHARACTER_ACTIONS = [
  'idle', 'sit', 'stand', 'notice', 'turn-head', 'walk', 'run', 'reach',
  'pickup', 'scroll', 'open-door', 'jump', 'wave', 'talk', 'point',
  'think', 'celebrate', 'warning',
] as const;

export type CharacterAction = (typeof CHARACTER_ACTIONS)[number];
export type CharacterEnvironment = 'office' | 'corridor' | 'street' | 'lab' | 'studio';
export type CharacterExpression = 'neutral' | 'happy' | 'curious' | 'worried' | 'focused';

export type RigPose = {
  torso: number;
  head: number;
  leftArm: number;
  leftElbow: number;
  rightArm: number;
  rightElbow: number;
  leftLeg: number;
  leftKnee: number;
  rightLeg: number;
  rightKnee: number;
  lift: number;
  mouth: number;
  eyeX: number;
  leftFootOffset: number;
  rightFootOffset: number;
  leftFootPlant: number;
  rightFootPlant: number;
};

export type CharacterActionSegment = {
  id: string;
  action: CharacterAction;
  startFrame: number;
  endFrame: number;
  fromX?: number;
  toX?: number;
  fromY?: number;
  toY?: number;
  facing?: 1 | -1;
};

export type CharacterActionState = {
  action: CharacterAction;
  progress: number;
  frame: number;
  x: number;
  y: number;
  facing: 1 | -1;
  expression: CharacterExpression;
  pose: RigPose;
};

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (value: number) => {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
};

const NEUTRAL: RigPose = {
  torso: 0, head: 0,
  leftArm: 34, leftElbow: 12,
  rightArm: -34, rightElbow: -12,
  leftLeg: -7, leftKnee: 3,
  rightLeg: 7, rightKnee: -3,
  lift: 0, mouth: 0, eyeX: 0, leftFootOffset: 0, rightFootOffset: 0, leftFootPlant: 0, rightFootPlant: 0,
};

const SITTING: RigPose = {
  ...NEUTRAL,
  torso: 5, leftArm: 20, rightArm: -20,
  leftLeg: 62, leftKnee: -72,
  rightLeg: 48, rightKnee: -56,
};

function mixPose(a: RigPose, b: RigPose, amount: number): RigPose {
  const t = clamp01(amount);
  return {
    torso: lerp(a.torso, b.torso, t),
    head: lerp(a.head, b.head, t),
    leftArm: lerp(a.leftArm, b.leftArm, t),
    leftElbow: lerp(a.leftElbow, b.leftElbow, t),
    rightArm: lerp(a.rightArm, b.rightArm, t),
    rightElbow: lerp(a.rightElbow, b.rightElbow, t),
    leftLeg: lerp(a.leftLeg, b.leftLeg, t),
    leftKnee: lerp(a.leftKnee, b.leftKnee, t),
    rightLeg: lerp(a.rightLeg, b.rightLeg, t),
    rightKnee: lerp(a.rightKnee, b.rightKnee, t),
    lift: lerp(a.lift, b.lift, t),
    mouth: lerp(a.mouth, b.mouth, t),
    eyeX: lerp(a.eyeX, b.eyeX, t),
    leftFootOffset: lerp(a.leftFootOffset, b.leftFootOffset, t),
    rightFootOffset: lerp(a.rightFootOffset, b.rightFootOffset, t),
    leftFootPlant: lerp(a.leftFootPlant, b.leftFootPlant, t),
    rightFootPlant: lerp(a.rightFootPlant, b.rightFootPlant, t),
  };
}

export function sampleCharacterMotion(
  action: CharacterAction,
  progress: number,
  localFrame: number,
  fps = 30,
  travelDistance = localFrame * 2,
): RigPose {
  const t = clamp01(progress);
  const eased = smooth(t);
  const seconds = localFrame / Math.max(1, fps);
  const idleWave = Math.sin(seconds * Math.PI * 2 * 1.15);
  const gestureWave = Math.sin(seconds * Math.PI * 2 * 1.7);
  const walkWave = Math.sin(localFrame * 0.19);
  const runWave = Math.sin(localFrame * 0.34);

  switch (action) {
    case 'sit':
      return { ...SITTING, head: idleWave * 1.5 };
    case 'stand':
      return mixPose(SITTING, NEUTRAL, eased);
    case 'notice':
      return { ...NEUTRAL, head: -13 * eased, rightArm: -22, rightElbow: 24, eyeX: 5 };
    case 'turn-head':
      return { ...NEUTRAL, head: -24 * eased, eyeX: 8, leftArm: 26, rightArm: -25 };
    case 'walk': {
      const gait = sampleLocomotionPose('walk', travelDistance);
      return {
        ...NEUTRAL,
        torso: gait.torso,
        leftArm: gait.leftArm,
        rightArm: gait.rightArm,
        leftElbow: gait.leftElbow,
        rightElbow: gait.rightElbow,
        leftLeg: gait.leftLeg,
        rightLeg: gait.rightLeg,
        leftKnee: gait.leftKnee,
        rightKnee: gait.rightKnee,
        lift: gait.lift,
        leftFootOffset: gait.leftFootOffset,
        rightFootOffset: gait.rightFootOffset,
        leftFootPlant: gait.leftFootPlant,
        rightFootPlant: gait.rightFootPlant,
      };
    }
    case 'run': {
      const gait = sampleLocomotionPose('run', travelDistance);
      return {
        ...NEUTRAL,
        torso: gait.torso,
        leftArm: gait.leftArm,
        rightArm: gait.rightArm,
        leftElbow: gait.leftElbow,
        rightElbow: gait.rightElbow,
        leftLeg: gait.leftLeg,
        rightLeg: gait.rightLeg,
        leftKnee: gait.leftKnee,
        rightKnee: gait.rightKnee,
        lift: gait.lift,
        leftFootOffset: gait.leftFootOffset,
        rightFootOffset: gait.rightFootOffset,
        leftFootPlant: gait.leftFootPlant,
        rightFootPlant: gait.rightFootPlant,
      };
    }
    case 'reach': {
      const reach = Math.sin(eased * Math.PI);
      const arm = solveTwoBoneIK({ x: 0, y: 0 }, { x: 28 + 34 * reach, y: 72 - 12 * reach }, 48, 43, -1);
      return {
        ...NEUTRAL,
        torso: -4 * reach,
        rightArm: arm.hip - 90,
        rightElbow: arm.knee,
        head: -5 * reach,
        eyeX: 7 * reach,
      };
    }
    case 'pickup': {
      const bend = Math.sin(eased * Math.PI);
      return {
        ...NEUTRAL,
        torso: 18 * bend,
        head: 8 * bend,
        rightArm: lerp(-34, -62, bend),
        rightElbow: lerp(-12, 88, bend),
        leftArm: 34 + 12 * bend,
        leftLeg: -7 - 10 * bend,
        rightLeg: 7 + 10 * bend,
        leftKnee: 12 * bend,
        rightKnee: 14 * bend,
        lift: -5 * bend,
      };
    }
    case 'scroll':
      return {
        ...NEUTRAL,
        torso: 3 + Math.sin(localFrame * 0.07) * 1.2,
        head: 13 + Math.sin(localFrame * 0.11) * 1.5,
        rightArm: -49 + Math.sin(localFrame * 0.22) * 4,
        rightElbow: 79 + Math.sin(localFrame * 0.19) * 5,
        leftArm: 26,
        leftElbow: 17,
        eyeX: 5,
      };
    case 'open-door':
      return {
        ...NEUTRAL,
        torso: -5,
        rightArm: lerp(-34, -100, eased),
        rightElbow: lerp(-12, 20, eased),
        head: -8,
      };
    case 'jump': {
      const arc = Math.sin(t * Math.PI);
      return {
        ...NEUTRAL,
        torso: -4,
        leftArm: -105 + gestureWave * 3,
        rightArm: 105 - gestureWave * 3,
        leftElbow: -24,
        rightElbow: 24,
        leftLeg: -30 - arc * 12,
        rightLeg: 30 + arc * 12,
        leftKnee: 35,
        rightKnee: -35,
        lift: arc * 68,
      };
    }
    case 'wave':
      return {
        ...NEUTRAL,
        rightArm: -105 + Math.sin(localFrame * 0.35) * 12,
        rightElbow: -35 + Math.sin(localFrame * 0.55) * 22,
        head: 4,
        mouth: 0.25,
      };
    case 'talk':
      return {
        ...NEUTRAL,
        leftArm: 38 + Math.sin(localFrame * 0.18) * 13,
        leftElbow: 22 + Math.sin(localFrame * 0.21) * 11,
        rightArm: -36 - Math.sin(localFrame * 0.16) * 15,
        rightElbow: -16 + Math.sin(localFrame * 0.23) * 12,
        head: Math.sin(localFrame * 0.075) * 3,
        mouth: Math.max(0, Math.sin(localFrame * 0.42)),
      };
    case 'point':
      return {
        ...NEUTRAL,
        rightArm: -106,
        rightElbow: -4 + Math.sin(localFrame * 0.1) * 2,
        head: -7,
        eyeX: 8,
      };
    case 'think':
      return {
        ...NEUTRAL,
        rightArm: -49,
        rightElbow: 89,
        leftArm: 25,
        leftElbow: 14,
        head: 9,
        eyeX: 4,
      };
    case 'celebrate':
      return {
        ...NEUTRAL,
        leftArm: -118 + idleWave * 5,
        rightArm: 118 - idleWave * 5,
        leftElbow: -22,
        rightElbow: 22,
        lift: Math.abs(idleWave) * 8,
        mouth: 0.75,
      };
    case 'warning':
      return {
        ...NEUTRAL,
        torso: -5,
        leftArm: 74,
        leftElbow: -35,
        rightArm: -74,
        rightElbow: 35,
        head: -7,
        mouth: 0.2,
      };
    case 'idle':
    default:
      return {
        ...NEUTRAL,
        torso: Math.sin(seconds * Math.PI * 2 * 0.65) * 1.4,
        head: idleWave * 1.2,
        lift: Math.sin(seconds * Math.PI * 2 * 0.8) * 2.2,
      };
  }
}

const EXPRESSION_BY_ACTION: Record<CharacterAction, CharacterExpression> = {
  idle: 'neutral', sit: 'neutral', stand: 'neutral', notice: 'curious',
  'turn-head': 'curious', walk: 'neutral', run: 'worried', reach: 'focused',
  pickup: 'focused', scroll: 'focused', 'open-door': 'focused', jump: 'happy',
  wave: 'happy', talk: 'happy', point: 'focused', think: 'curious',
  celebrate: 'happy', warning: 'worried',
};

export function assertValidActionTimeline(segments: CharacterActionSegment[]): void {
  if (!Array.isArray(segments)) throw new Error('A timeline deve ser uma lista de ações.');
  const ordered = [...segments].sort((a, b) => a.startFrame - b.startFrame);
  for (let index = 0; index < ordered.length; index += 1) {
    const item = ordered[index];
    if (!item.id || !CHARACTER_ACTIONS.includes(item.action)) {
      throw new Error('A timeline contém uma ação ou identificador inválido.');
    }
    if (!Number.isInteger(item.startFrame) || !Number.isInteger(item.endFrame) ||
        item.startFrame < 0 || item.endFrame <= item.startFrame) {
      throw new Error('Cada ação precisa de um intervalo inteiro e positivo de frames.');
    }
    if (index > 0 && ordered[index - 1].endFrame > item.startFrame) {
      throw new Error('Ações sobrepostas precisam ser divididas em segmentos explícitos.');
    }
    for (const value of [item.fromX, item.toX, item.fromY, item.toY]) {
      if (value !== undefined && !Number.isFinite(value)) {
        throw new Error('Posições do personagem precisam ser números finitos.');
      }
    }
    if (item.facing !== undefined && item.facing !== 1 && item.facing !== -1) {
      throw new Error('O campo facing aceita apenas 1 ou -1.');
    }
  }
}

export function sampleCharacterTimeline(
  segments: CharacterActionSegment[],
  frame: number,
  fps = 30,
  initialX = 470,
): CharacterActionState {
  const currentFrame = Math.max(0, frame);
  const ordered = [...segments].sort((a, b) => a.startFrame - b.startFrame);
  const activeIndex = ordered.findIndex(
    (segment) => currentFrame >= segment.startFrame && currentFrame < segment.endFrame,
  );

  if (activeIndex < 0) {
    const previous = [...ordered].reverse().find((segment) => segment.endFrame <= currentFrame);
    const x = previous?.toX ?? previous?.fromX ?? initialX;
    const y = previous?.toY ?? previous?.fromY ?? 0;
    const facing = previous?.facing ?? 1;
    return {
      action: 'idle', progress: 1, frame: currentFrame, x, y, facing,
      expression: 'neutral',
      pose: sampleCharacterMotion('idle', 1, currentFrame, fps),
    };
  }

  const active = ordered[activeIndex];
  const length = Math.max(1, active.endFrame - active.startFrame);
  const localFrame = currentFrame - active.startFrame;
  const progress = clamp01(localFrame / length);
  const startX = active.fromX ?? initialX;
  const x = lerp(startX, active.toX ?? startX, smooth(progress));
  const traveled = Math.abs(x - startX);
  const pose = sampleCharacterMotion(active.action, progress, localFrame, fps, traveled);
  const y = lerp(active.fromY ?? 0, active.toY ?? active.fromY ?? 0, smooth(progress));
  const state: CharacterActionState = {
    action: active.action,
    progress,
    frame: currentFrame,
    x,
    y,
    facing: active.facing ?? 1,
    expression: EXPRESSION_BY_ACTION[active.action],
    pose,
  };

  // Blend pose changes over the first 8 frames to avoid mechanical snapping between clips.
  const previous = ordered[activeIndex - 1];
  if (previous && previous.endFrame === active.startFrame && localFrame < 8) {
    const previousPose = sampleCharacterMotion(previous.action, 1, previous.endFrame - previous.startFrame, fps);
    state.pose = mixPose(previousPose, pose, smooth(localFrame / 8));
  }
  return state;
}

type CharacterRigProps = {
  state: CharacterActionState;
  size?: number;
  accent?: string;
  absolute?: boolean;
};

export const CharacterRig: React.FC<CharacterRigProps> = ({
  state,
  size = 330,
  accent = '#2563EB',
  absolute = true,
}) => {
  const scale = size / 230;
  const pose = state.pose;
  const ink = '#101827';
  const blink = state.frame % 173 < 4;
  const transform = 'translateY(' + (-pose.lift * scale) + 'px) scaleX(' + state.facing + ')';
  const leftAnkleX = Math.max(-36, Math.min(36, pose.leftFootOffset));
  const rightAnkleX = Math.max(-36, Math.min(36, pose.rightFootOffset));
  const leftAnkleY = Math.sqrt(58 * 58 - leftAnkleX * leftAnkleX);
  const rightAnkleY = Math.sqrt(58 * 58 - rightAnkleX * rightAnkleX);
  return (
    <div style={{
      position: absolute ? 'absolute' : 'relative',
      left: absolute ? state.x - size / 2 : undefined,
      bottom: absolute ? 26 + state.y : undefined,
      width: size,
      height: size * (350 / 230),
      transform: absolute ? transform : transform,
      transformOrigin: 'center bottom',
      zIndex: 5,
      pointerEvents: 'none',
    }}>
      <svg viewBox="0 0 230 350" width="100%" height="100%" role="img" aria-label="Personagem Vetor articulado">
        <ellipse cx="115" cy="342" rx="43" ry="6" fill="rgba(0,0,0,.28)" />
        <g fill="none" stroke={ink} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round">
          <g transform={'translate(106 218) rotate(' + pose.leftLeg + ')'}>
            <path d="M0 0 L0 63" />
            <g transform={'translate(0 63) rotate(' + pose.leftKnee + ')'}>
              <path d={'M0 0 L' + leftAnkleX + ' ' + leftAnkleY} />
              <path d={'M' + leftAnkleX + ' ' + leftAnkleY + ' L' + (leftAnkleX - 18) + ' ' + (leftAnkleY + 8)} strokeWidth="12" />
            </g>
          </g>
          <g transform={'translate(124 218) rotate(' + pose.rightLeg + ')'}>
            <path d="M0 0 L0 63" />
            <g transform={'translate(0 63) rotate(' + pose.rightKnee + ')'}>
              <path d={'M0 0 L' + rightAnkleX + ' ' + rightAnkleY} />
              <path d={'M' + rightAnkleX + ' ' + rightAnkleY + ' L' + (rightAnkleX + 18) + ' ' + (rightAnkleY + 8)} strokeWidth="12" />
            </g>
          </g>
        </g>
        <g transform={'translate(115 218) rotate(' + pose.torso + ')'}>
          <path d="M0 0 L0 -91" stroke={ink} strokeWidth="13" strokeLinecap="round" />
          <path d="M-22 -88 Q0 -102 22 -88 L27 -14 Q0 1 -27 -14 Z" fill={accent} stroke={ink} strokeWidth="7" strokeLinejoin="round" />
          <path d="M-9 -73 L0 -53 L9 -73" fill="none" stroke="#DCEBFF" strokeWidth="5" strokeLinecap="round" />
          <circle cx="0" cy="-35" r="5" fill="#DCEBFF" />
        </g>
        <g fill="none" stroke={ink} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round">
          <g transform={'translate(91 132) rotate(' + pose.leftArm + ')'}>
            <path d="M0 0 L0 48" />
            <g transform={'translate(0 48) rotate(' + pose.leftElbow + ')'}>
              <path d="M0 0 L0 43" />
              <circle cx="0" cy="45" r="8" fill="#F8FBFF" stroke={ink} strokeWidth="5" />
            </g>
          </g>
          <g transform={'translate(139 132) rotate(' + pose.rightArm + ')'}>
            <path d="M0 0 L0 48" />
            <g transform={'translate(0 48) rotate(' + pose.rightElbow + ')'}>
              <path d="M0 0 L0 43" />
              <circle cx="0" cy="45" r="8" fill="#F8FBFF" stroke={ink} strokeWidth="5" />
            </g>
          </g>
        </g>
        <g transform={'translate(115 79) rotate(' + pose.head + ')'}>
          <circle cx="0" cy="0" r="39" fill="#F8FBFF" stroke={ink} strokeWidth="8" />
          <path d="M-30 -16 Q-12 -39 11 -34 Q28 -30 32 -13" fill="none" stroke={accent} strokeWidth="7" strokeLinecap="round" />
          <g fill={ink}>
            {blink ? (
              <>
                <path d="M-19 -5 Q-12 0 -5 -5" fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round" />
                <path d="M7 -5 Q14 0 21 -5" fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round" />
              </>
            ) : (
              <>
                <circle cx={-13 + pose.eyeX} cy="-7" r="4.5" />
                <circle cx={13 + pose.eyeX} cy="-7" r="4.5" />
              </>
            )}
          </g>
          {pose.mouth > 0.18
            ? <ellipse cx="0" cy="15" rx="7" ry={5 + pose.mouth * 6} fill={ink} />
            : <path d={state.expression === 'worried' ? 'M-9 18 Q0 9 9 18' : 'M-10 12 Q0 22 10 12'} fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round" />}
        </g>
      </svg>
    </div>
  );
};

type ActionTimelineProps = {
  actions: CharacterActionSegment[];
  initialX?: number;
  size?: number;
  accent?: string;
  children: (state: CharacterActionState) => React.ReactNode;
};

export const ActionTimeline: React.FC<ActionTimelineProps> = ({
  actions,
  initialX = 470,
  size = 330,
  accent,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const state = sampleCharacterTimeline(actions, frame, fps, initialX);
  return <>{children(state)}<CharacterRig state={state} size={size} accent={accent} /></>;
};

const Floor: React.FC<{ color?: string }> = ({ color = '#172235' }) => (
  <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 110, background: color, borderTop: '3px solid rgba(255,255,255,.13)' }} />
);

const Window: React.FC = () => (
  <div style={{ position: 'absolute', right: 190, top: 115, width: 390, height: 300, border: '12px solid #1C2B42', borderRadius: 9, background: 'linear-gradient(145deg,#172F52,#5B9AD2 58%,#D1E7F8)' }}>
    <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 8, background: '#1C2B42' }} />
    <div style={{ position: 'absolute', left: 0, right: 0, top: '50%', height: 8, background: '#1C2B42' }} />
  </div>
);

const Desk: React.FC = () => (
  <>
    <div style={{ position: 'absolute', left: 555, bottom: 244, width: 700, height: 28, borderRadius: 8, background: '#8D6549', border: '3px solid #302A28', boxShadow: '0 12px 28px rgba(0,0,0,.28)' }} />
    <div style={{ position: 'absolute', left: 600, bottom: 110, width: 24, height: 135, background: '#574333' }} />
    <div style={{ position: 'absolute', left: 1185, bottom: 110, width: 24, height: 135, background: '#574333' }} />
    <div style={{ position: 'absolute', left: 950, bottom: 272, width: 180, height: 145, borderRadius: '12px 12px 4px 4px', background: '#09111F', border: '8px solid #34445C', boxShadow: '0 0 45px rgba(66,133,244,.24)' }}>
      <div style={{ position: 'absolute', inset: 12, background: 'linear-gradient(135deg,#1D4C86,#0B1728 60%,#4DA3EE)' }} />
      <div style={{ position: 'absolute', left: 20, bottom: 17, width: 70, height: 5, borderRadius: 8, background: '#9CCEFF' }} />
    </div>
  </>
);

const Door: React.FC<{ open: boolean; progress?: number }> = ({ open, progress = 1 }) => {
  const angle = open ? -58 * clamp01(progress) : 0;
  return (
    <div style={{ position: 'absolute', right: 455, bottom: 110, width: 215, height: 590, border: '15px solid #273850', background: '#0C1728' }}>
      <div style={{ position: 'absolute', inset: 0, transformOrigin: 'left center', transform: 'perspective(800px) rotateY(' + angle + 'deg)', background: 'linear-gradient(90deg,#39516E,#17273D)', border: '4px solid #7187A1', boxShadow: 'inset 0 0 0 10px rgba(0,0,0,.12)' }}>
        <div style={{ position: 'absolute', right: 28, top: '52%', width: 14, height: 14, borderRadius: '50%', background: '#FFCE79' }} />
      </div>
    </div>
  );
};

const Street: React.FC = () => (
  <>
    <div style={{ position: 'absolute', left: 90, bottom: 110, width: 470, height: 620, background: '#1B2D45', border: '3px solid #344B68' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 22, padding: 28 }}>
        {Array.from({ length: 9 }, (_, index) => <div key={index} style={{ height: 95, background: '#77B5E7', opacity: 0.42 + (index % 3) * 0.12, border: '3px solid #101D30' }} />)}
      </div>
    </div>
    <div style={{ position: 'absolute', right: 130, bottom: 110, width: 520, height: 530, background: '#233650', border: '3px solid #405A79' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 22, padding: 28 }}>
        {Array.from({ length: 6 }, (_, index) => <div key={index} style={{ height: 95, background: '#F5C879', opacity: 0.24 + (index % 2) * 0.18 }} />)}
      </div>
    </div>
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 110, height: 160, background: '#111A27' }}>
      <div style={{ position: 'absolute', left: '8%', right: '8%', top: 76, height: 6, background: 'repeating-linear-gradient(90deg,#D6DCE6 0 70px,transparent 70px 135px)' }} />
    </div>
    <div style={{ position: 'absolute', right: 900, bottom: 122, width: 92, height: 90, borderRadius: '14px 18px 6px 6px', background: '#D85A56', border: '6px solid #552F35' }}>
      <div style={{ position: 'absolute', left: 12, top: 12, width: 24, height: 20, background: '#A8D8F5' }} />
      <div style={{ position: 'absolute', right: 12, top: 12, width: 24, height: 20, background: '#A8D8F5' }} />
      <div style={{ position: 'absolute', left: 10, right: 10, bottom: -13, height: 15, borderRadius: 8, background: '#101827' }} />
    </div>
  </>
);

const Lab: React.FC = () => (
  <>
    <div style={{ position: 'absolute', left: 210, top: 125, width: 620, height: 350, borderRadius: 22, border: '3px solid #3B536E', background: '#0E1B2B', boxShadow: '0 0 80px rgba(56,210,220,.12)' }}>
      <div style={{ position: 'absolute', inset: 26, background: 'linear-gradient(135deg,#102D4D,#0C1728)' }} />
      <div style={{ position: 'absolute', left: 60, top: 65, width: 260, height: 12, background: '#5FD1E8', borderRadius: 8 }} />
      <div style={{ position: 'absolute', left: 60, top: 100, width: 185, height: 8, background: '#8AD8FF', opacity: .5 }} />
      <div style={{ position: 'absolute', right: 70, top: 80, width: 140, height: 140, borderRadius: '50%', border: '4px dashed #5FD1E8' }} />
    </div>
    <div style={{ position: 'absolute', right: 170, bottom: 245, width: 520, height: 25, background: '#607A8B', borderRadius: 6 }} />
    <div style={{ position: 'absolute', right: 205, bottom: 110, width: 18, height: 135, background: '#33485D' }} />
    <div style={{ position: 'absolute', right: 630, bottom: 110, width: 18, height: 135, background: '#33485D' }} />
  </>
);

const Phone: React.FC<{ state: CharacterActionState; visible: boolean }> = ({ state, visible }) => {
  if (!visible) return null;
  const isReach = state.action === 'reach';
  const isPickup = state.action === 'pickup';
  const isScroll = state.action === 'scroll';
  const pickupProgress = isPickup ? smooth(state.progress) : isScroll ? 1 : 0;
  // The phone starts on the desk, moves into the hand during pickup, then stays there.
  const left = state.x + 120 - pickupProgress * 60;
  const bottom = 278 - pickupProgress * 38 + (isReach ? 0 : state.pose.lift * 0.35);
  return (
    <div style={{
      position: 'absolute', left, bottom, width: 66, height: 124,
      borderRadius: 13, border: '5px solid #A8B6C8', background: '#09111D',
      boxShadow: '0 0 28px rgba(66,133,244,.45)',
      transform: 'rotate(' + (isReach || isPickup ? -7 + pickupProgress * 3 : -4) + 'deg)',
      zIndex: 6,
    }}>
      <div style={{ position: 'absolute', inset: 8, borderRadius: 6, background: 'linear-gradient(145deg,#245AA0,#0C1728)' }} />
      <div style={{ position: 'absolute', left: 15, right: 15, top: 22, height: 5, borderRadius: 8, background: '#90D9FF' }} />
      <div style={{ position: 'absolute', left: 15, right: 22, top: 38, height: 4, borderRadius: 8, background: '#FFFFFF88' }} />
      {isScroll ? <div style={{ position: 'absolute', left: 15, right: 15, top: 55, height: 3, borderRadius: 8, background: '#FFFFFF66', transform: 'translateY(' + ((state.frame % 18) - 9) + 'px)' }} /> : null}
    </div>
  );
};

type SceneStageProps = {
  environment: CharacterEnvironment;
  actions: CharacterActionSegment[];
  title: string;
  subtitle: string;
  chapter: string;
  initialX?: number;
  camera?: 'static' | 'push-in' | 'track' | 'orbit' | 'crane' | 'whip-pan';
  showPhone?: boolean;
};

export const CharacterSceneStage: React.FC<SceneStageProps> = ({
  environment, actions, title, subtitle, chapter,
  initialX = 470, camera = 'static', showPhone = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sceneDurationFrames = Math.max(1, ...actions.map((item) => item.endFrame));
  const cameraShot = camera === 'push-in' ? 'dolly-in' : camera === 'track' ? 'tracking' : camera === 'static' ? 'locked' : camera || 'locked';
  const cameraFrame = sampleCinematicCamera(cameraShot, frame / Math.max(1, sceneDurationFrames - 1));
  const cameraScale = cameraFrame.scale;
  const cameraX = cameraFrame.x;
  const cameraY = cameraFrame.y;
  const cameraRotate = cameraFrame.rotate;
  const cameraBlur = cameraFrame.blur;
  const isOffice = environment === 'office';
  const isCorridor = environment === 'corridor';
  const isStreet = environment === 'street';
  const isLab = environment === 'lab';
  const doorOpeningFrame = actions.find((item) => item.action === 'open-door')?.startFrame;
  const background = isStreet
    ? 'linear-gradient(180deg,#203D61 0%,#52799B 65%,#26384B 100%)'
    : isLab
      ? 'radial-gradient(ellipse at 45% 35%,#1A3651 0%,#0A1422 72%)'
      : isCorridor
        ? 'linear-gradient(110deg,#17283B 0%,#31445B 45%,#142237 100%)'
        : isOffice
          ? 'linear-gradient(125deg,#182A40 0%,#293C55 48%,#111B2A 100%)'
          : 'radial-gradient(ellipse at 50% 35%,#1A3455 0%,#080D17 80%)';

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#080D17', color: '#F7FAFF', fontFamily: 'Inter,DM Sans,Arial,sans-serif' }}>
      <div style={{
        position: 'absolute', inset: -70, overflow: 'hidden',
        background, transform: 'translate(' + cameraX + 'px,' + cameraY + 'px) scale(' + cameraScale + ') rotate(' + cameraRotate + 'deg)',
        filter: cameraBlur > 0 ? 'blur(' + cameraBlur + 'px)' : undefined,
        transformOrigin: 'center center',
      }}>
        {environment === 'office' ? <Window /> : null}
        {isOffice ? <Desk /> : null}
        {isStreet ? <Street /> : null}
        {isLab ? <Lab /> : null}
        <Floor color={isStreet ? '#192635' : '#101C2D'} />
        {isOffice ? <div style={{ position: 'absolute', left: 360, bottom: 110, width: 170, height: 205, borderRadius: '18px 18px 8px 8px', background: '#1C2B42', border: '5px solid #60718A' }} /> : null}
        <ActionTimeline actions={actions} initialX={initialX} size={360}>
          {(state) => (
            <>
              <Phone state={state} visible={showPhone} />
              {isCorridor ? (
                <Door
                  open={doorOpeningFrame !== undefined && state.frame >= doorOpeningFrame}
                  progress={state.action === 'open-door' ? state.progress : 1}
                />
              ) : null}
            </>
          )}
        </ActionTimeline>
      </div>
      <div style={{ position: 'absolute', left: 82, top: 52, right: 82, display: 'flex', alignItems: 'center', justifyContent: 'space-between', zIndex: 10 }}>
        <div style={{ display: 'flex', gap: 18, alignItems: 'center' }}>
          <div style={{ width: 12, height: 12, borderRadius: 10, background: '#55C5FF', boxShadow: '0 0 20px #55C5FF' }} />
          <div style={{ fontSize: 17, fontWeight: 900, letterSpacing: 4, color: '#B8D8F5' }}>VETOR / CHARACTER ENGINE</div>
        </div>
        <div style={{ fontSize: 16, fontWeight: 850, letterSpacing: 2, color: 'rgba(255,255,255,.65)' }}>{chapter}</div>
      </div>
      <div style={{ position: 'absolute', left: 82, top: 140, maxWidth: 980, zIndex: 10 }}>
        <div style={{ fontSize: 18, fontWeight: 950, letterSpacing: 4, color: '#8AD8FF', textTransform: 'uppercase' }}>{title}</div>
        <div style={{ marginTop: 16, maxWidth: 950, fontSize: 35, lineHeight: 1.12, fontWeight: 850, textShadow: '0 5px 22px rgba(0,0,0,.4)' }}>{subtitle}</div>
      </div>
      <div style={{ position: 'absolute', left: 82, right: 82, bottom: 48, height: 5, borderRadius: 8, overflow: 'hidden', background: 'rgba(255,255,255,.2)', zIndex: 12 }}>
        <div style={{ width: (frame / sceneDurationFrames) * 100 + '%', height: '100%', background: 'linear-gradient(90deg,#2563EB,#79D7FF)' }} />
      </div>
      <div style={{
        position: 'absolute', right: 82, bottom: 78, padding: '10px 14px', borderRadius: 10,
        background: 'rgba(4,10,18,.72)', border: '1px solid rgba(138,216,255,.24)',
        color: 'rgba(255,255,255,.7)', fontSize: 13, fontWeight: 900, letterSpacing: 2, zIndex: 12,
      }}>
        {Math.floor(frame / fps)}s
      </div>
    </AbsoluteFill>
  );
};

export function buildActionSegment(
  id: string,
  action: CharacterAction,
  startFrame: number,
  endFrame: number,
  fromX?: number,
  toX?: number,
  facing: 1 | -1 = 1,
): CharacterActionSegment {
  return { id, action, startFrame, endFrame, fromX, toX, facing };
}
