import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import STORY from '../../pilots/perdido-alto-mar-lucas.json';

type SceneData = {
  id: string;
  number: number;
  narration: string;
  visualCue: string;
  action: string;
  mood: string;
};

const SCENE_FRAMES = 150;
const TITLE_FRAMES = 60;
const SCENES = STORY.scenes as SceneData[];

const sceneStart = (index: number) => index === 0 ? 0 : 210 + (index - 1) * SCENE_FRAMES;
const CHARACTER_X: Record<number, number> = {
  1: 540, 2: 910, 3: 720, 4: 850, 5: 560, 6: 690, 7: 620, 8: 560, 9: 900,
};

const POSES: Record<string, { left: string; right: string }> = {
  panic: { left: 'M-43 105 Q-98 73 -116 9', right: 'M43 105 Q98 73 116 9' },
  scan: { left: 'M-43 105 Q-98 80 -100 30', right: 'M43 105 Q92 135 113 178' },
  shade: { left: 'M-43 105 Q-84 145 -104 200', right: 'M43 105 Q91 69 61 17' },
  reject: { left: 'M-43 105 Q-91 140 -118 180', right: 'M43 105 Q100 90 125 48' },
  rig: { left: 'M-43 105 Q-92 91 -119 46', right: 'M43 105 Q94 133 124 179' },
  brace: { left: 'M-43 105 Q-112 82 -143 108', right: 'M43 105 Q112 82 143 108' },
  tie: { left: 'M-43 105 Q-84 143 -41 174', right: 'M43 105 Q84 143 41 174' },
  collect: { left: 'M-43 105 Q-83 154 -26 190', right: 'M43 105 Q83 154 26 190' },
  signal: { left: 'M-43 105 Q-99 63 -112 -4', right: 'M43 105 Q102 132 120 184' },
};

const Cloud: React.FC<{ x: number; y: number; storm?: boolean; scale?: number }> = ({
  x, y, storm = false, scale = 1,
}) => (
  <g transform={'translate(' + x + ' ' + y + ') scale(' + scale + ')'}
    fill={storm ? '#344354' : '#F3F7FA'} opacity={storm ? 0.96 : 0.78}>
    <ellipse cx="0" cy="26" rx="100" ry="35" />
    <circle cx="-48" cy="8" r="42" />
    <circle cx="8" cy="-8" r="58" />
    <circle cx="60" cy="12" r="44" />
  </g>
);

const Boat: React.FC<{ frame: number }> = ({ frame }) => {
  const bob = Math.sin(frame * 0.12) * 4;
  return (
    <g transform={'translate(0 ' + bob + ')'}>
      <path d="M230 784 Q900 852 1640 784 L1465 930 Q930 1004 395 930Z"
        fill="#76533C" stroke="#2D261F" strokeWidth="12" strokeLinejoin="round" />
      <path d="M285 790 Q930 850 1580 790 L1515 850 Q930 902 355 850Z"
        fill="#A77A53" stroke="#3C3026" strokeWidth="8" />
      {Array.from({ length: 7 }, (_, i) => (
        <path key={i} d={'M' + (400 + i * 155) + ' 820 Q' + (900 + i * 25) + ' 850 ' + (1440 + i * 18) + ' 820'}
          fill="none" stroke="#64452F" strokeWidth="4" opacity="0.8" />
      ))}
    </g>
  );
};

const Bucket: React.FC<{ x: number; y: number; full?: boolean; tipped?: boolean }> = ({
  x, y, full = false, tipped = false,
}) => (
  <g transform={'translate(' + x + ' ' + y + ') rotate(' + (tipped ? 48 : 0) + ')'}>
    <path d="M-33 4 L-27 91 Q0 108 27 91 L33 4Z" fill="#91A5AD"
      stroke="#263746" strokeWidth="8" strokeLinejoin="round" />
    <path d="M-38 7 Q0 18 38 7" fill="none" stroke="#DDE9ED" strokeWidth="8" />
    <path d="M-25 4 Q-17 -42 0 -42 Q17 -42 25 4" fill="none" stroke="#485A63" strokeWidth="7" />
    {full ? <path d="M-24 31 Q0 40 24 31 L22 69 Q0 80 -22 69Z" fill="#58B9E8" opacity="0.9" /> : null}
  </g>
);

const Lucas: React.FC<{ x: number; y: number; action: string; mood: string; frame: number }> = ({
  x, y, action, mood, frame,
}) => {
  const pose = POSES[action] || POSES.scan;
  const bob = Math.sin(frame * 0.1) * (mood === 'exhausted' ? 2 : 4);
  const mouth = mood === 'relieved' || mood === 'hopeful'
    ? 'M-22 34 Q0 61 22 34'
    : mood === 'shocked' || mood === 'alarmed'
      ? 'M-18 31 Q0 13 18 31 Q16 58 0 59 Q-16 55 -18 31Z'
      : mood === 'exhausted'
        ? 'M-18 45 Q0 31 18 45'
        : 'M-17 43 Q0 30 17 43';
  return (
    <g transform={'translate(' + (x + Math.sin(frame * 0.04) * 5) + ' ' + (y + bob) + ') scale(1.02)'}>
      <ellipse cx="0" cy="414" rx="90" ry="16" fill="#06111D" opacity="0.23" />
      <path d="M-20 222 Q-28 294 -77 365" fill="none" stroke="#625A52" strokeWidth="27" strokeLinecap="round" />
      <path d="M20 222 Q29 294 78 365" fill="none" stroke="#625A52" strokeWidth="27" strokeLinecap="round" />
      <path d="M-77 365 l-18 8 M78 365 l18 8" stroke="#24252A" strokeWidth="18" strokeLinecap="round" />
      <path d="M-43 78 L-59 101 L-48 225 Q0 247 48 225 L59 101 L42 78 L15 91 L0 108 L-15 91Z"
        fill="#A9CBE2" stroke="#242B32" strokeWidth="8" strokeLinejoin="round" />
      <path d="M-17 83 L0 108 L17 83" fill="#EAF4F8" stroke="#39434A" strokeWidth="5" strokeLinejoin="round" />
      <path d="M0 110 L0 217" stroke="#7CA6C3" strokeWidth="4" opacity="0.8" />
      <path d={pose.left} fill="none" stroke="#24252A" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
      <path d={pose.right} fill="none" stroke="#24252A" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M-16 -70 Q-53 -72 -65 -42 Q-84 -24 -73 17 Q-71 68 -34 82 Q0 100 38 78 Q75 54 72 1 Q75 -38 42 -60 Q12 -88 -16 -70Z"
        fill="#DCE4E8" opacity="0.65" transform="translate(5 7)" />
      <circle cx="0" cy="0" r="76" fill="#FFFDFC" stroke="#24252A" strokeWidth="8" />
      <path d="M-67 -27 Q-86 -40 -69 -62 L-58 -86 L-39 -68 L-22 -95 L-5 -73 L17 -92 L31 -67 L54 -77 L61 -53 L78 -39 L65 -17 Q38 -34 12 -32 Q-25 -27 -67 -27Z"
        fill="#795239" stroke="#2A211B" strokeWidth="7" strokeLinejoin="round" />
      <path d="M-43 -22 Q-27 -36 -10 -25 M10 -25 Q27 -39 43 -22"
        fill="none" stroke="#30231E" strokeWidth="7" strokeLinecap="round" />
      <ellipse cx="-25" cy="7" rx="8" ry="12" fill="#101820" />
      <ellipse cx="25" cy="7" rx="8" ry="12" fill="#101820" />
      <path d={mouth} fill={mood === 'shocked' || mood === 'alarmed' ? '#37262A' : 'none'}
        stroke="#2B2423" strokeWidth="6" strokeLinecap="round" />
      {mood === 'shocked' || mood === 'exhausted' || mood === 'alarmed'
        ? <path d="M-78 42 Q-91 27 -82 12" stroke="#71C9E8" strokeWidth="8" fill="none" strokeLinecap="round" />
        : null}
    </g>
  );
};

const splitCaption = (text: string) => {
  const words = text.split(' ');
  const middle = Math.ceil(words.length / 2);
  return [words.slice(0, middle).join(' '), words.slice(middle).join(' ')];
};

const TitleCard: React.FC = () => {
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, 59], [1.02, 1.07], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ background: '#08182B' }}>
      <svg viewBox="0 0 1920 1080" width="100%" height="100%" style={{ transform: 'scale(' + zoom + ')' }}>
        <defs>
          <linearGradient id="title-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#101B2C" />
            <stop offset="64%" stopColor="#24516B" />
            <stop offset="100%" stopColor="#DB9C63" />
          </linearGradient>
        </defs>
        <rect width="1920" height="1080" fill="url(#title-sky)" />
        <Cloud x={1450} y={215} storm scale={1.9} />
        <path d="M0 650 Q400 600 800 650 T1600 650 T2200 650 L2200 1080 L0 1080Z" fill="#155579" />
        <path d="M0 728 Q480 675 960 730 T1920 725" fill="none" stroke="#73B9D7" strokeWidth="10" opacity="0.65" />
        <Boat frame={frame} />
        <Lucas x={1350} y={395} action="panic" mood="shocked" frame={frame} />
        <rect x="110" y="220" width="1040" height="430" rx="42" fill="#07111F" opacity="0.46" />
        <text x="170" y="360" fill="#FFFFFF" fontSize="98" fontWeight="900" fontFamily="Arial, sans-serif">PERDIDO EM</text>
        <text x="170" y="470" fill="#FFFFFF" fontSize="112" fontWeight="900" fontFamily="Arial, sans-serif">ALTO-MAR</text>
        <path d="M170 500 L930 500" stroke="#F2B85F" strokeWidth="13" strokeLinecap="round" />
        <text x="175" y="585" fill="#F8D9AD" fontSize="51" fontWeight="700" fontFamily="Arial, sans-serif">Como sobreviver sem água doce?</text>
      </svg>
    </AbsoluteFill>
  );
};

const OceanScene: React.FC<{ scene: SceneData }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const wave = Math.sin(frame * 0.08) * 10;
  const zoom = interpolate(frame, [0, 149], [1.01, 1.045], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const isStorm = scene.number === 1 || scene.number === 6;
  const isRain = scene.number === 8;
  const isDawn = scene.number === 9;
  const hasCollector = scene.number === 5 || scene.number === 7 || scene.number === 8;
  const [caption1, caption2] = splitCaption(scene.narration);
  const fadeIn = scene.number === 1
    ? 1
    : interpolate(frame, [0, 8], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const fadeOut = scene.number === 9
    ? 1
    : interpolate(frame, [141, 149], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const fade = Math.min(fadeIn, fadeOut);

  return (
    <AbsoluteFill style={{ background: '#0A2237' }}>
      <svg viewBox="0 0 1920 1080" width="100%" height="100%" style={{ transform: 'scale(' + zoom + ')' }}>
        <defs>
          <linearGradient id={'sky-' + scene.number} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isDawn ? '#2E4162' : isStorm ? '#26364A' : '#77B5D5'} />
            <stop offset="100%" stopColor={isDawn ? '#F2A66B' : isStorm ? '#70889A' : '#F3D6A8'} />
          </linearGradient>
          <linearGradient id={'sea-' + scene.number} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isDawn ? '#27617C' : '#1B6B91'} />
            <stop offset="100%" stopColor="#082C4B" />
          </linearGradient>
        </defs>
        <rect width="1920" height="1080" fill={'url(#sky-' + scene.number + ')'} />
        {scene.number === 3 || scene.number === 7 ? (
          <g>
            <circle cx="1510" cy="220" r="86" fill="#FFE6A0" />
            <circle cx="1510" cy="220" r="118" fill="#FFE6A0" opacity="0.14" />
          </g>
        ) : null}
        {isDawn ? (
          <g>
            <circle cx="1430" cy="530" r="110" fill="#FFD18B" opacity="0.9" />
            <circle cx="1430" cy="530" r="175" fill="#FFD18B" opacity="0.18" />
          </g>
        ) : null}
        <Cloud x={260} y={230} storm={isStorm} scale={1.05} />
        <Cloud x={870} y={170} storm={isStorm} scale={0.8} />
        {isStorm ? <Cloud x={1460} y={225} storm scale={1.8} /> : <Cloud x={1450} y={270} scale={1.3} />}
        <path d="M0 565 Q340 520 660 565 T1320 560 T1980 565 L1980 1080 L0 1080Z"
          fill={'url(#sea-' + scene.number + ')'} />
        <g transform={'translate(' + wave + ' 0)'}>
          <path d="M-30 655 Q260 600 540 650 T1100 645 T1670 642 T2010 645"
            fill="none" stroke="#9AD7E9" strokeWidth="9" opacity="0.72" />
          <path d="M-20 720 Q300 680 610 724 T1200 715 T1930 722"
            fill="none" stroke="#6AB8D4" strokeWidth="7" opacity="0.55" />
          <path d="M0 760 Q360 730 720 765 T1440 760 T1940 760"
            fill="none" stroke="#B7E5ED" strokeWidth="5" opacity="0.42" />
        </g>
        {isStorm ? <path d="M1400 400 L1350 565 L1410 565 L1335 665 L1490 510 L1428 510 L1505 400Z"
          fill="#E2C27F" opacity="0.72" /> : null}
        <Boat frame={frame} />
        {hasCollector ? (
          <g>
            <path d="M820 610 L1450 610 L1295 770 Q1120 724 920 772Z"
              fill="#DDE8EA" fillOpacity="0.91" stroke="#475B69" strokeWidth="10" strokeLinejoin="round" />
            <path d="M820 610 L900 775 M1450 610 L1295 770" stroke="#765C42" strokeWidth="12" />
            <path d="M824 610 Q1115 560 1448 610" fill="none" stroke="#F8FCFC" strokeWidth="7" />
            <path d="M1118 742 Q1118 786 1165 812" fill="none" stroke="#A8E3F3" strokeWidth="10" strokeLinecap="round" />
            <Bucket x={1188} y={806} full={isRain} />
          </g>
        ) : null}
        {scene.number === 1 ? (
          <g transform="translate(330 740) rotate(-24)">
            <path d="M-18 -53 L18 -53 L18 -36 L30 -21 L35 55 Q0 72 -35 55 L-30 -21 L-18 -36Z"
              fill="#D8F1F7" fillOpacity="0.42" stroke="#38505C" strokeWidth="7" />
            <path d="M-17 -56 L17 -56 L17 -70 L-17 -70Z" fill="#4D98BC" stroke="#263B48" strokeWidth="5" />
          </g>
        ) : null}
        {scene.number === 4 ? (
          <g transform="translate(1500 560)">
            <path d="M-42 -36 L42 -36 L32 64 Q0 82 -32 64Z" fill="#D8EFF7"
              fillOpacity="0.75" stroke="#233747" strokeWidth="9" />
            <path d="M-34 16 Q0 6 34 16 L29 62 Q0 74 -29 62Z" fill="#237DAF" />
            <circle cx="0" cy="10" r="87" fill="none" stroke="#D84945" strokeWidth="15" />
            <path d="M-62 -52 L62 72" stroke="#D84945" strokeWidth="17" strokeLinecap="round" />
          </g>
        ) : null}
        {scene.number === 6 ? (
          <g transform={'translate(' + Math.sin(frame * 0.11) * 18 + ' 0)'}>
            <path d="M1240 760 Q1300 615 1405 622 Q1475 550 1540 620 Q1655 640 1680 750 Q1770 774 1830 840 L1830 950 L1230 950Z"
              fill="#2C86B7" stroke="#D9F5FF" strokeWidth="15" strokeLinejoin="round" />
            <path d="M1310 680 Q1400 585 1510 650 Q1590 660 1640 735"
              fill="none" stroke="#ECFBFF" strokeWidth="20" strokeLinecap="round" />
          </g>
        ) : null}
        {isRain ? Array.from({ length: 48 }, (_, i) => {
          const x = (i * 71) % 1920;
          const y = (i * 43 + frame * 19) % 850;
          return <path key={i} d={'M' + x + ' ' + y + ' l-23 45'} stroke="#C9F0FB"
            strokeWidth="5" strokeLinecap="round" opacity="0.75" />;
        }) : null}
        {scene.number === 9 ? (
          <g transform="translate(1260 790)">
            <rect x="-54" y="-18" width="108" height="126" rx="16" fill="#9FC6D2" fillOpacity="0.86"
              stroke="#283C48" strokeWidth="9" />
            <rect x="-34" y="-40" width="68" height="27" rx="8" fill="#5F7D8A"
              stroke="#283C48" strokeWidth="7" />
            <path d="M-42 38 Q0 52 42 38 L42 89 Q0 101 -42 89Z" fill="#4AA9D3" opacity="0.9" />
            <path d="M-105 -12 L-128 -48 L-115 -48 L-98 -17 L-83 -48 L-70 -48 L-90 -10Z"
              fill="#FFF2C5" stroke="#F5CF7B" strokeWidth="5" />
          </g>
        ) : null}
        <Lucas
          x={CHARACTER_X[scene.number] || 760}
          y={390}
          action={scene.action}
          mood={scene.mood}
          frame={frame}
        />
        <rect x="105" y="895" width="1710" height="132" rx="28" fill="#071523" opacity="0.86" />
        <text x="960" y="958" textAnchor="middle" fill="#FFFFFF" fontSize="39"
          fontWeight="700" fontFamily="Arial, sans-serif">{caption1}</text>
        <text x="960" y="1007" textAnchor="middle" fill="#FFFFFF" fontSize="39"
          fontWeight="700" fontFamily="Arial, sans-serif">{caption2}</text>
      </svg>
      <Audio src={staticFile('audio/perdido-alto-mar/' + scene.id + '.mp3')} volume={0.96} />
      <AbsoluteFill style={{ backgroundColor: '#06111D', opacity: 1 - fade, pointerEvents: 'none' }} />
    </AbsoluteFill>
  );
};

export const OceanSurvivalExplainer: React.FC = () => (
  <AbsoluteFill style={{ background: '#071523' }}>
    {SCENES.map((scene, index) => (
      <Sequence key={scene.id} from={sceneStart(index)} durationInFrames={SCENE_FRAMES} premountFor={30}>
        <OceanScene scene={scene} />
      </Sequence>
    ))}
    <Sequence from={SCENE_FRAMES} durationInFrames={TITLE_FRAMES}>
      <TitleCard />
    </Sequence>
  </AbsoluteFill>
);

export default OceanSurvivalExplainer;
