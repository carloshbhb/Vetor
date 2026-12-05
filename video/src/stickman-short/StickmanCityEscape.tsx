import React from "react";
import {
  AbsoluteFill,
  Easing,
  Sequence,
  interpolate,
  useCurrentFrame,
} from "remotion";
import { AudioTracks, type StickmanAudioCue } from "./AudioTracks";
import { CartoonStickman2D } from "./CartoonStickman2D";
import { KaraokeCaption, type KaraokeWord } from "./KaraokeCaption";
import { EndCardScene } from "./StickmanWorkSleepRepeat";

const INK = "#0B1020";
const NEON_PINK = "#F472B6";
const NEON_CYAN = "#22D3EE";
const NEON_YELLOW = "#FDE047";

const FOUND_WORDS: KaraokeWord[] = [
  { text: "THEY", startFrame: 2, endFrame: 16 },
  { text: "FOUND", startFrame: 17, endFrame: 32 },
  { text: "ME", startFrame: 33, endFrame: 58 },
];

const RUN_WORDS: KaraokeWord[] = [
  { text: "RUN!", startFrame: 6, endFrame: 42 },
  { text: "DON'T", startFrame: 70, endFrame: 100 },
  { text: "LOOK", startFrame: 101, endFrame: 126 },
  { text: "BACK", startFrame: 127, endFrame: 170 },
];

const HIDE_WORDS: KaraokeWord[] = [
  { text: "HIDE.", startFrame: 6, endFrame: 40 },
  { text: "DON'T", startFrame: 52, endFrame: 74 },
  { text: "BREATHE.", startFrame: 75, endFrame: 132 },
];

const SAFE_WORDS: KaraokeWord[] = [
  { text: "SAFE...", startFrame: 8, endFrame: 52 },
  { text: "FOR", startFrame: 53, endFrame: 66 },
  { text: "NOW.", startFrame: 67, endFrame: 86 },
];

/**
 * Cold open: extreme close-up on the stickman's scared face while a
 * searchlight and red/blue siren glows wash over the alley wall.
 */
const FearCloseupScene: React.FC = () => {
  const frame = useCurrentFrame();
  const shakeX = Math.sin(frame * 0.9) * 5;
  const shakeY = Math.cos(frame * 1.3) * 4;
  const sweep = interpolate(frame, [0, 60], [-180, 1260], { extrapolateRight: "clamp" });
  const red = 0.16 + Math.max(0, Math.sin(frame * 0.5)) * 0.22;
  const blue = 0.16 + Math.max(0, Math.cos(frame * 0.5)) * 0.22;

  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 40%, #1C2745 0%, #0A1020 55%, #04060C 100%)" }}>
      <AbsoluteFill style={{ transform: `translate3d(${shakeX}px, ${shakeY}px, 0)` }}>
        <svg viewBox="0 0 1080 1920" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
          <defs>
            <radialGradient id="fear-vignette" cx="50%" cy="45%" r="72%">
              <stop offset="52%" stopColor="#000000" stopOpacity="0" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0.75" />
            </radialGradient>
          </defs>

          {/* Brick wall hints */}
          {Array.from({ length: 11 }, (_, row) => (
            <g key={row}>
              <path d={`M0 ${520 + row * 120} H1080`} stroke="#1E2A44" strokeWidth="7" opacity="0.45" />
              {Array.from({ length: 7 }, (_, col) => (
                <path
                  key={col}
                  d={`M${(col * 180 + (row % 2) * 90) % 1080} ${520 + row * 120} V${640 + row * 120}`}
                  stroke="#1E2A44"
                  strokeWidth="7"
                  opacity="0.35"
                />
              ))}
            </g>
          ))}

          {/* Sweeping searchlight */}
          <ellipse cx={sweep} cy={980} rx={430} ry={680} fill="#FDE68A" opacity="0.09" />
          <path d={`M${sweep + 120} -80 L${sweep - 200} 1500 L${sweep + 420} 1500 Z`} fill="#FDE68A" opacity="0.045" />

          {/* Siren glows at the frame edges */}
          <rect x="0" y="0" width="130" height="1920" fill="#EF4444" opacity={red} />
          <rect x="950" y="0" width="130" height="1920" fill="#3B82F6" opacity={blue} />

          {/* Startled punctuation */}
          <g transform="translate(838 690) rotate(12)">
            <path
              d="M0 -70 Q34 -70 30 -30 L18 66 Q16 92 -4 92 Q-24 92 -26 66 L-34 -30 Q-36 -70 0 -70 Z"
              fill="#FDE047"
              stroke={INK}
              strokeWidth="9"
            />
            <circle cx="-2" cy="128" r="16" fill="#FDE047" stroke={INK} strokeWidth="8" />
          </g>

          <CartoonStickman2D pose="standing_bag" expression="scared" x={540} y={1120} scale={3.1} />

          <rect x="0" y="0" width="1080" height="1920" fill="url(#fear-vignette)" />
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const MID_NEON = [
  { label: "24H", color: NEON_PINK },
  { label: "VETOR", color: NEON_CYAN },
  { label: "PIZZA", color: NEON_YELLOW },
  { label: "OPEN", color: NEON_PINK },
];

/**
 * The chase: the stickman sprints along a night street while the skyline
 * scrolls in three parallax layers and a drone searchlight sweeps behind him.
 */
const CityEscapeScene: React.FC = () => {
  const frame = useCurrentFrame();
  const far = (frame * 0.5) % 380;
  const mid = (frame * 1.35) % 540;
  const near = (frame * 2.6) % 660;
  const bounce = Math.abs(Math.sin(frame * 0.58)) * 16;
  const characterX = 520 + Math.sin(frame * 0.08) * 30;
  const searchX = 540 + Math.sin(frame * 0.05) * 350;
  const searchY = 1060 + Math.cos(frame * 0.07) * 110;
  const red = 0.1 + Math.max(0, Math.sin(frame * 0.42)) * 0.2;
  const blue = 0.1 + Math.max(0, Math.cos(frame * 0.42)) * 0.2;
  const puffA = (frame % 12) / 12;
  const puffB = ((frame + 6) % 12) / 12;

  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #05070F 0%, #0B1224 46%, #16233D 74%, #1B2740 100%)" }}>
      <svg viewBox="0 0 1080 1920" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id="city-vignette" cx="50%" cy="48%" r="74%">
            <stop offset="58%" stopColor="#000000" stopOpacity="0" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.62" />
          </radialGradient>
          <radialGradient id="moon-halo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FEF3C7" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#FEF3C7" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Stars */}
        {Array.from({ length: 40 }, (_, i) => (
          <circle
            key={i}
            cx={(i * 211) % 1080}
            cy={70 + ((i * 97) % 500)}
            r={i % 6 === 0 ? 3.5 : 2}
            fill="#E2E8F0"
            opacity={0.35 + Math.sin(frame * 0.12 + i) * 0.25}
          />
        ))}

        {/* Moon */}
        <circle cx="210" cy="250" r="150" fill="url(#moon-halo)" />
        <circle cx="210" cy="250" r="74" fill="#FDE68A" />
        <circle cx="240" cy="228" r="66" fill="#0B1224" opacity="0.92" />

        {/* Far skyline */}
        {[-1, 0, 1, 2, 3].map((n) => (
          <g key={n} transform={`translate(${n * 380 - far} 0)`}>
            <rect x="18" y="610" width="200" height="830" fill="#0E1830" />
            <rect x="246" y="700" width="156" height="740" fill="#101B36" />
            {Array.from({ length: 15 }, (_, j) => (
              <rect
                key={j}
                x={40 + (j % 3) * 58}
                y={660 + Math.floor(j / 3) * 122}
                width="26"
                height="44"
                fill="#334155"
                opacity="0.5"
              />
            ))}
          </g>
        ))}

        {/* Mid buildings + neon signs */}
        {[-1, 0, 1, 2].map((n) => {
          const neon = MID_NEON[(n + 4) % 4];
          return (
            <g key={n} transform={`translate(${n * 540 - mid} 0)`}>
              <rect x="0" y="420" width="400" height="1020" fill="#111C36" stroke="#0A1226" strokeWidth="6" />
              {Array.from({ length: 20 }, (_, j) => (
                <rect
                  key={j}
                  x={34 + (j % 4) * 88}
                  y={470 + Math.floor(j / 4) * 108}
                  width="46"
                  height="62"
                  fill={j % 5 === 0 ? "#FACC15" : "#233450"}
                  opacity={j % 5 === 0 ? 0.7 : 0.9}
                />
              ))}
              <g transform="translate(48 1160)">
                <rect x="0" y="0" width="250" height="86" rx="14" fill="#160D1C" stroke={neon.color} strokeWidth="6" />
                <text
                  x="125"
                  y="61"
                  textAnchor="middle"
                  fontFamily="Arial, Helvetica, sans-serif"
                  fontWeight="900"
                  fontSize="50"
                  fill={neon.color}
                >
                  {neon.label}
                </text>
              </g>
            </g>
          );
        })}

        {/* Drone searchlight */}
        <path d={`M900 120 L${searchX - 220} ${searchY} L${searchX + 220} ${searchY} Z`} fill="#FDE68A" opacity="0.075" />
        <ellipse cx={searchX} cy={searchY} rx="240" ry="74" fill="#FDE68A" opacity="0.12" />
        <g transform="translate(900 110)">
          <rect x="-36" y="-8" width="72" height="16" rx="8" fill="#0B1020" />
          <path d="M-50 -18 H-22 M22 -18 H50" stroke="#0B1020" strokeWidth="6" strokeLinecap="round" />
          <circle cx="-54" cy="-20" r="10" fill="#1E293B" />
          <circle cx="54" cy="-20" r="10" fill="#1E293B" />
          <circle cx="0" cy="12" r="6" fill={frame % 20 < 10 ? "#EF4444" : "#7F1D1D"} />
        </g>

        {/* Street lamps */}
        {[-1, 0, 1, 2].map((n) => (
          <g key={n} transform={`translate(${n * 660 - near} 0)`}>
            <path d="M120 760 V1440" stroke="#0B1020" strokeWidth="18" />
            <path d="M120 782 H224" stroke="#0B1020" strokeWidth="16" strokeLinecap="round" />
            <circle cx="232" cy="788" r="26" fill="#FDE68A" />
            <ellipse cx="232" cy="808" rx="72" ry="28" fill="#FDE68A" opacity="0.12" />
          </g>
        ))}

        {/* Speed lines */}
        {Array.from({ length: 12 }, (_, i) => {
          const x = 1080 - ((frame * 16 + i * 173) % 1400);
          const y = 960 + ((i * 67) % 470);
          return (
            <rect
              key={i}
              x={x}
              y={y}
              width={70 + (i % 3) * 44}
              height="7"
              rx="3.5"
              fill="#94A3B8"
              opacity={0.14 + (i % 4) * 0.05}
            />
          );
        })}

        {/* Sidewalk + road */}
        <rect x="0" y="1420" width="1080" height="112" fill="#16233D" />
        <rect x="0" y="1532" width="1080" height="388" fill="#0A1020" />
        <path d="M0 1420 H1080" stroke="#2B3A55" strokeWidth="12" />
        <path d="M0 1532 H1080" stroke="#1E293B" strokeWidth="10" />
        {Array.from({ length: 9 }, (_, i) => (
          <rect
            key={i}
            x={((i * 220 - frame * 9) % 1980 + 1980) % 1980 - 220}
            y="1710"
            width="120"
            height="14"
            rx="7"
            fill="#FACC15"
            opacity="0.45"
          />
        ))}

        {/* Dust puffs behind the sprint */}
        <circle
          cx={characterX - 86 - puffA * 46}
          cy={1404 + puffA * 22}
          r={12 + puffA * 26}
          fill="#CBD5E1"
          opacity={(1 - puffA) * 0.5}
        />
        <circle
          cx={characterX - 128 - puffB * 56}
          cy={1392 + puffB * 18}
          r={8 + puffB * 20}
          fill="#94A3B8"
          opacity={(1 - puffB) * 0.45}
        />

        {/* Siren glows */}
        <rect x="0" y="0" width="90" height="1920" fill="#EF4444" opacity={red} />
        <rect x="990" y="0" width="90" height="1920" fill="#3B82F6" opacity={blue} />

        <CartoonStickman2D
          pose="running"
          expression="scared"
          x={characterX}
          y={1120 - bounce * 0.35}
          scale={1.35}
        />

        <rect x="0" y="0" width="1080" height="1920" fill="url(#city-vignette)" />
      </svg>
    </AbsoluteFill>
  );
};

/**
 * The alley: the stickman ducks behind a dumpster while a searchlight sweeps
 * the wall, then peeks out and exhales once the coast is clear.
 */
const AlleyScene: React.FC<{ mode: "hide" | "relief" }> = ({ mode }) => {
  const frame = useCurrentFrame();
  const relief = mode === "relief";
  const headY = relief
    ? interpolate(frame, [0, 26], [1270, 1184], {
        easing: Easing.out(Easing.cubic),
        extrapolateRight: "clamp",
      })
    : 1270;
  const spotX = relief
    ? 1400
    : interpolate(frame, [8, 108], [-280, 1360], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
  const spotOpacity = relief
    ? 0
    : interpolate(frame, [0, 12, 96, 120], [0, 0.2, 0.2, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
  const alarm = relief ? 0.06 : 0.14 + Math.max(0, Math.sin(frame * 0.4)) * 0.18;
  const sigh = relief
    ? interpolate(frame, [10, 24, 52, 72], [0, 0.85, 0.6, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 0;
  const shake = relief ? 0 : Math.sin(frame * 1.6) * 1.6;

  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #170F13 0%, #241419 52%, #120C10 100%)" }}>
      <svg
        viewBox="0 0 1080 1920"
        width="100%"
        height="100%"
        preserveAspectRatio="xMidYMid slice"
        style={{ transform: `translate3d(${shake}px, 0, 0)` }}
      >
        <defs>
          <radialGradient id="alley-vignette" cx="50%" cy="46%" r="72%">
            <stop offset="52%" stopColor="#000000" stopOpacity="0" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.8" />
          </radialGradient>
          <linearGradient id="alarm-glow" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#EF4444" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.15" />
          </linearGradient>
        </defs>

        {/* Brick wall */}
        {Array.from({ length: 11 }, (_, row) => (
          <g key={row}>
            <path d={`M0 ${520 + row * 96} H1080`} stroke="#1A0F12" strokeWidth="6" opacity="0.8" />
            {Array.from({ length: 7 }, (_, col) => (
              <path
                key={col}
                d={`M${(col * 180 + (row % 2) * 90) % 1080} ${520 + row * 96} V${616 + row * 96}`}
                stroke="#1A0F12"
                strokeWidth="6"
                opacity="0.65"
              />
            ))}
          </g>
        ))}

        {/* Metal door */}
        <rect x="70" y="760" width="230" height="700" rx="8" fill="#233044" stroke={INK} strokeWidth="10" />
        <rect x="96" y="790" width="178" height="220" rx="6" fill="#16202F" stroke="#0B1020" strokeWidth="6" />
        {Array.from({ length: 5 }, (_, i) => (
          <path key={i} d={`M${116 + i * 34} 790 V1010`} stroke="#0B1020" strokeWidth="7" />
        ))}
        <circle cx="272" cy="1150" r="10" fill="#94A3B8" />

        {/* Caged lamp above the door */}
        <path d="M150 690 H330" stroke={INK} strokeWidth="10" strokeLinecap="round" />
        <path d="M190 690 V730 M290 690 V730" stroke={INK} strokeWidth="7" />
        <ellipse cx="240" cy="738" rx="52" ry="22" fill="#FDE68A" stroke={INK} strokeWidth="7" />
        <path d="M150 760 L40 1600 L460 1600 Z" fill="#FDE68A" opacity="0.06" />

        {/* Alarm glow from the alley entrance */}
        <rect x="880" y="300" width="200" height="700" fill="url(#alarm-glow)" opacity={alarm} />

        {/* Puddle */}
        <ellipse cx="760" cy="1660" rx="190" ry="42" fill="#22314D" opacity="0.85" />
        <ellipse cx="760" cy="1652" rx="120" ry="20" fill="#3B82F6" opacity="0.18" />

        {/* Searchlight sweeping the wall */}
        <g opacity={spotOpacity}>
          <path d={`M${spotX + 160} -80 L${spotX - 220} 1600 L${spotX + 460} 1600 Z`} fill="#FDE68A" opacity="0.08" />
          <ellipse cx={spotX} cy={1080} rx="260" ry="420" fill="#FDE68A" opacity="0.12" />
        </g>

        {/* Stickman behind the dumpster */}
        <CartoonStickman2D
          pose={relief ? "standing_bag" : "walking_tired"}
          expression={relief ? "relieved" : "scared"}
          activeWords={relief ? SAFE_WORDS : undefined}
          mouth={relief ? "sigh" : "M"}
          x={540}
          y={headY}
          scale={1.35}
        />

        {/* Sigh cloud */}
        {relief ? (
          <g
            opacity={sigh}
            transform={`translate(${590 + frame * 1.1} ${1160 - frame * 1.5}) scale(${0.6 + frame * 0.012})`}
          >
            <circle cx="0" cy="0" r="18" fill="#E2E8F0" opacity="0.9" />
            <circle cx="26" cy="-10" r="24" fill="#F8FAFC" opacity="0.92" />
            <circle cx="58" cy="2" r="16" fill="#E2E8F0" opacity="0.85" />
          </g>
        ) : null}

        {/* Dumpster, layered in front of the character */}
        <g>
          <rect x="286" y="1230" width="508" height="372" rx="18" fill="#1F4D3A" stroke={INK} strokeWidth="10" />
          <path
            d="M274 1242 L806 1242 L780 1194 L300 1194 Z"
            fill="#2A6B50"
            stroke={INK}
            strokeWidth="10"
            strokeLinejoin="round"
          />
          <rect x="500" y="1184" width="80" height="16" rx="8" fill="#0F2A20" stroke={INK} strokeWidth="5" />
          <path d="M372 1252 V1584 M540 1252 V1584 M708 1252 V1584" stroke="#173D2E" strokeWidth="14" opacity="0.85" />
          <text
            x="540"
            y="1450"
            textAnchor="middle"
            fontFamily="Arial, Helvetica, sans-serif"
            fontWeight="900"
            fontSize="96"
            fill={NEON_PINK}
            opacity="0.85"
            transform="rotate(-6 540 1450)"
          >
            VTOR
          </text>
          <circle cx="356" cy="1610" r="26" fill="#0B1020" stroke="#334155" strokeWidth="6" />
          <circle cx="724" cy="1610" r="26" fill="#0B1020" stroke="#334155" strokeWidth="6" />
        </g>

        <rect x="0" y="0" width="1080" height="1920" fill="url(#alley-vignette)" />
      </svg>
    </AbsoluteFill>
  );
};

const DEFAULT_CITY_CUES: StickmanAudioCue[] = [
  { id: "siren-open", from: 0, durationInFrames: 60, file: "sfx/siren.mp3", volume: 0.5 },
  { id: "chase-heartbeat", from: 0, durationInFrames: 480, file: "sfx/chase-pulse.mp3", volume: 0.3, loop: true },
  { id: "run-footsteps", from: 60, durationInFrames: 270, file: "sfx/footsteps.mp3", volume: 0.5, loop: true },
  { id: "dumpster-dive", from: 330, durationInFrames: 18, file: "sfx/impact.mp3", volume: 0.65 },
  { id: "siren-hide", from: 342, durationInFrames: 90, file: "sfx/siren.mp3", volume: 0.32 },
  { id: "relief-riser", from: 480, durationInFrames: 25, file: "sfx/riser.mp3", volume: 0.3 },
  { id: "endcard-whoosh", from: 570, durationInFrames: 18, file: "sfx/whoosh.mp3", volume: 0.4 },
  { id: "subscribe-click", from: 615, durationInFrames: 12, file: "sfx/click.mp3", volume: 0.65 },
  { id: "subscribe-pop", from: 622, durationInFrames: 15, file: "sfx/pop.mp3", volume: 0.55 },
];

export const StickmanCityEscape: React.FC<{ audioCues?: StickmanAudioCue[] }> = ({
  audioCues = DEFAULT_CITY_CUES,
}) => {
  return (
    <AbsoluteFill style={{ background: "#05070F", overflow: "hidden" }}>
      <Sequence from={0} durationInFrames={60}>
        <FearCloseupScene />
        <KaraokeCaption words={FOUND_WORDS} />
      </Sequence>
      <Sequence from={60} durationInFrames={270}>
        <CityEscapeScene />
        <KaraokeCaption words={RUN_WORDS} />
      </Sequence>
      <Sequence from={330} durationInFrames={150}>
        <AlleyScene mode="hide" />
        <KaraokeCaption words={HIDE_WORDS} />
      </Sequence>
      <Sequence from={480} durationInFrames={90}>
        <AlleyScene mode="relief" />
        <KaraokeCaption words={SAFE_WORDS} />
      </Sequence>
      <Sequence from={570} durationInFrames={90}>
        <EndCardScene />
      </Sequence>

      <AudioTracks cues={audioCues} />
    </AbsoluteFill>
  );
};

export default StickmanCityEscape;
