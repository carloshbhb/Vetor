import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { AudioTracks, type StickmanAudioCue } from "./AudioTracks";
import {
  Beam,
  Camera,
  CityBackdrop,
  Drone,
  Dust,
  FilmGrade,
  hash,
  HeroSilhouette,
  HUD,
  KidStickman,
  Locket,
  Rain,
  range,
  RubblePile,
  WORLD_H,
  WORLD_W,
  type RescueFormat,
} from "./rescue/RescueKit";

const FPS = 24;
const TOTAL_FRAMES = 2160;

const pad = (value: number) => String(Math.floor(value)).padStart(2, "0");
const formatTC = (frame: number) => {
  const seconds = frame / FPS;
  return `${pad(seconds / 60)}:${pad(seconds % 60)}`;
};

type NarrationLine = { text: string; from: number; to: number };

/**
 * Cue sheet for the ten narration lines. The `from`/`to` values are global
 * frames at 24 fps: each caption opens a few frames before the VO and stays
 * a little after it, so the text never pops in on the first syllable.
 */
const NARRATION: NarrationLine[] = [
  { text: "A cidade nunca dorme.", from: 44, to: 100 },
  { text: "E nunca esquece.", from: 123, to: 173 },
  { text: "Eu só queria um lugar para respirar.", from: 308, to: 378 },
  { text: "Foi quando eu ouvi.", from: 658, to: 714 },
  { text: "Alguém estava preso. Como eu.", from: 764, to: 840 },
  { text: "Toda escolha tem um preço.", from: 1076, to: 1138 },
  { text: "A minha era fazer barulho.", from: 1186, to: 1248 },
  { text: "Correr sozinho, eu já sabia.", from: 1748, to: 1816 },
  { text: "Correr com alguém... isso era novo.", from: 1868, to: 1938 },
  { text: "E, pela primeira vez, a cidade pareceu pequena.", from: 2024, to: 2112 },
];

const RESCUE_CUES: StickmanAudioCue[] = [
  {
    id: "rescue-mix",
    from: 0,
    durationInFrames: TOTAL_FRAMES,
    file: "audio/rescue/rescue-mix.wav",
    volume: 1,
  },
];

const NarrationCaptions: React.FC<{ format: RescueFormat }> = ({ format }) => {
  const frame = useCurrentFrame();
  const line = NARRATION.find((entry) => frame >= entry.from && frame <= entry.to);
  if (!line) return null;

  const wide = format === "wide";
  const opacity = range(
    frame,
    [line.from, line.from + 7, line.to - 7, line.to],
    [0, 1, 1, 0],
  );
  const offsetY = range(frame, [line.from, line.from + 10], [12, 0]);

  return (
    <div
      style={{
        position: "absolute",
        left: wide ? 96 : 40,
        right: wide ? 96 : 40,
        top: wide ? undefined : 180,
        bottom: wide ? 64 : undefined,
        zIndex: 100,
        opacity,
        transform: `translateY(${offsetY}px)`,
        display: "flex",
        alignItems: "flex-start",
        gap: wide ? 18 : 12,
        fontFamily: "Inter, Arial, sans-serif",
        color: "#F8FAFC",
        textShadow: "0 3px 18px rgba(0,0,0,0.92)",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          width: wide ? 4 : 3,
          alignSelf: "stretch",
          borderRadius: 2,
          background: "linear-gradient(180deg, #FCD34D, #F59E0B)",
          opacity: 0.9,
        }}
      />
      <div
        style={{
          fontSize: wide ? 34 : 38,
          fontWeight: 500,
          lineHeight: 1.22,
          letterSpacing: wide ? 0.2 : 0.1,
          maxWidth: wide ? 980 : "100%",
        }}
      >
        {line.text}
      </div>
    </div>
  );
};

const CUTS = [
  { at: 288, color: "#FFFFFF", opacity: 0.18, duration: 3 },
  { at: 624, color: "#000000", opacity: 0.42, duration: 4 },
  { at: 1008, color: "#FFFFFF", opacity: 0.22, duration: 2 },
  { at: 1392, color: "#FFFFFF", opacity: 0.3, duration: 4 },
  { at: 1728, color: "#FFFFFF", opacity: 0.18, duration: 3 },
  { at: 2016, color: "#FDE68A", opacity: 0.3, duration: 5 },
];

const CutFlash: React.FC = () => {
  const frame = useCurrentFrame();
  let opacity = 0;
  let color = "#FFFFFF";
  for (const cut of CUTS) {
    const delta = frame - cut.at;
    if (delta >= 0 && delta < cut.duration) {
      const value = cut.opacity * (1 - delta / cut.duration);
      if (value > opacity) {
        opacity = value;
        color = cut.color;
      }
    }
  }
  if (opacity <= 0) return null;
  return (
    <AbsoluteFill
      style={{ background: color, opacity, zIndex: 95, pointerEvents: "none" }}
    />
  );
};

const EndFade: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{
        background: "#000000",
        opacity: range(frame, [2136, TOTAL_FRAMES], [0, 1]),
        zIndex: 120,
        pointerEvents: "none",
      }}
    />
  );
};

const SpeedStreaks: React.FC<{
  frame: number;
  y?: number;
  count?: number;
  opacity?: number;
}> = ({ frame, y = 900, count = 14, opacity = 0.22 }) => (
  <g opacity={opacity}>
    {Array.from({ length: count }, (_, i) => {
      const x = (((i * 173 - frame * 18) % 2200) + 2200) % 2200 - 200;
      const yy = y - 260 + ((i * 53) % 300);
      return (
        <rect
          key={i}
          x={x}
          y={yy}
          width={90 + (i % 3) * 60}
          height={5}
          rx={2.5}
          fill="#94A3B8"
          opacity={0.25 + (i % 4) * 0.12}
        />
      );
    })}
  </g>
);

const Splash: React.FC<{ x: number; y: number; frame: number }> = ({ x, y, frame }) => (
  <g>
    {Array.from({ length: 7 }, (_, i) => {
      const t = ((frame + i * 4) % 16) / 16;
      return (
        <ellipse
          key={i}
          cx={x + (hash(i * 3.1) - 0.5) * 80 - t * 40}
          cy={y - t * 30}
          rx={6 + t * 10}
          ry={3 + t * 4}
          fill="#BAE6FD"
          opacity={(1 - t) * 0.35}
        />
      );
    })}
  </g>
);

const WindowShaft: React.FC<{
  x: number;
  y: number;
  floorY: number;
  spread?: number;
  opacity?: number;
}> = ({ x, y, floorY, spread = 220, opacity = 0.12 }) => (
  <g opacity={opacity}>
    <path
      d={`M${x - 42} ${y} L${x - spread} ${floorY} L${x + spread} ${floorY} Z`}
      fill="#FDE68A"
    />
    <ellipse cx={x} cy={floorY} rx={spread} ry={28} fill="#FDE68A" opacity={0.5} />
  </g>
);

const Dumpster: React.FC<{ x: number; y: number; scale?: number }> = ({
  x,
  y,
  scale = 1,
}) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <rect
      x={0}
      y={-170}
      width={300}
      height={170}
      rx={10}
      fill="#1F4D3A"
      stroke="#05070F"
      strokeWidth={6}
    />
    <path
      d="M-10 -170 L310 -170 L290 -200 L10 -200 Z"
      fill="#2A6B50"
      stroke="#05070F"
      strokeWidth={6}
      strokeLinejoin="round"
    />
    <rect
      x={130}
      y={-210}
      width={40}
      height={12}
      rx={6}
      fill="#0F2A20"
      stroke="#05070F"
      strokeWidth={4}
    />
    <path
      d="M60 -160 V-10 M150 -160 V-10 M240 -160 V-10"
      stroke="#173D2E"
      strokeWidth={10}
      opacity={0.8}
    />
    <circle cx={40} cy={-10} r={16} fill="#05070F" stroke="#334155" strokeWidth={4} />
    <circle cx={260} cy={-10} r={16} fill="#05070F" stroke="#334155" strokeWidth={4} />
  </g>
);

const TrashBags: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx={0} cy={-18} rx={42} ry={34} fill="#111827" stroke="#05070F" strokeWidth={4} />
    <ellipse cx={54} cy={-12} rx={32} ry={26} fill="#1F2937" stroke="#05070F" strokeWidth={4} />
    <ellipse cx={-42} cy={-8} rx={26} ry={20} fill="#0B1220" stroke="#05070F" strokeWidth={4} />
  </g>
);

const Puddle: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g>
    <ellipse cx={x} cy={y} rx={190} ry={34} fill="#22314D" opacity={0.85} />
    <ellipse cx={x} cy={y - 6} rx={120} ry={16} fill="#3B82F6" opacity={0.18} />
  </g>
);

const Pipe: React.FC<{
  x: number;
  y: number;
  angle?: number;
  length?: number;
  thickness?: number;
}> = ({ x, y, angle = 0, length = 280, thickness = 18 }) => (
  <g transform={`translate(${x} ${y}) rotate(${angle})`}>
    <rect
      x={-length / 2}
      y={-thickness / 2}
      width={length}
      height={thickness}
      rx={thickness / 2}
      fill="#94A3B8"
      stroke="#05070F"
      strokeWidth={5}
    />
    <rect
      x={-length / 2 + 8}
      y={-thickness / 2 + 4}
      width={length - 16}
      height={Math.max(4, thickness * 0.33)}
      rx={thickness * 0.16}
      fill="#E2E8F0"
      opacity={0.6}
    />
  </g>
);

/**
 * Two figures running hand in hand. The adult's right arm and the kid's
 * left arm meet at a small gold clasp, which is the emotional anchor of
 * the escape: the first time he is not running alone.
 */
const RunPair: React.FC<{
  x: number;
  y: number;
  scale?: number;
  frame: number;
}> = ({ x, y, scale = 1.8, frame }) => {
  const swing = Math.sin(frame * 0.5);
  const swing2 = Math.sin(frame * 0.5 + 0.55);

  const body = (color: string) => (
    <g>
      {/* Adult */}
      <circle cx={0} cy={-230} r={30} fill={color} />
      <path d="M0 -196 L0 -30" stroke={color} strokeWidth={20} strokeLinecap="round" />
      <path
        d={`M0 -30 L${-30 - swing * 24} 0`}
        stroke={color}
        strokeWidth={18}
        strokeLinecap="round"
      />
      <path
        d={`M0 -30 L${30 + swing * 24} 0`}
        stroke={color}
        strokeWidth={18}
        strokeLinecap="round"
      />
      <path
        d={`M0 -168 L${-44 - swing * 20} -120 L${-52 - swing * 30} -80`}
        stroke={color}
        strokeWidth={14}
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M0 -168 L40 -130 L78 -100"
        stroke={color}
        strokeWidth={14}
        strokeLinecap="round"
        fill="none"
      />
      {/* Kid */}
      <g transform="translate(118 0) scale(0.82)">
        <circle cx={0} cy={-210} r={28} fill={color} />
        <path d="M0 -180 L0 -20" stroke={color} strokeWidth={24} strokeLinecap="round" />
        <path
          d={`M0 -20 L${-26 - swing2 * 20} 0`}
          stroke={color}
          strokeWidth={22}
          strokeLinecap="round"
        />
        <path
          d={`M0 -20 L${26 + swing2 * 20} 0`}
          stroke={color}
          strokeWidth={22}
          strokeLinecap="round"
        />
        <path
          d="M0 -150 L-30 -158 L-52 -161"
          stroke={color}
          strokeWidth={18}
          strokeLinecap="round"
          fill="none"
        />
        <path
          d={`M0 -150 L${30 + swing2 * 14} -112`}
          stroke={color}
          strokeWidth={18}
          strokeLinecap="round"
          fill="none"
        />
      </g>
    </g>
  );

  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g transform="translate(-5 -6)" opacity={0.55}>
        {body("#F59E0B")}
      </g>
      {body("#05070F")}
      <circle cx={86} cy={-100} r={18} fill="#F59E0B" opacity={0.18} />
      <circle cx={86} cy={-100} r={9} fill="#FCD34D" opacity={0.95} />
      <circle cx={118} cy={-56} r={6} fill="#FCD34D" opacity={0.9} />
    </g>
  );
};

const Birds: React.FC<{ frame: number }> = ({ frame }) => (
  <g fill="none" stroke="#1F2937" strokeWidth={4} strokeLinecap="round" opacity={0.7}>
    {Array.from({ length: 7 }, (_, i) => {
      const x = 200 + ((i * 260 + frame * 0.7) % 1700);
      const y = 180 + (i % 3) * 70 + Math.sin(frame * 0.02 + i) * 8;
      const flap = Math.sin(frame * 0.15 + i) * 10;
      return (
        <path key={i} d={`M${x - 18} ${y + flap} Q${x} ${y - 10} ${x + 18} ${y + flap}`} />
      );
    })}
  </g>
);

const TitleCard: React.FC<{ format: RescueFormat; frame: number }> = ({
  format,
  frame,
}) => {
  const local = frame - 60;
  const wide = format === "wide";
  const opacity = range(local, [0, 10, 40, 48], [0, 1, 1, 0.85]);
  const rise = range(local, [0, 14], [24, 0]);
  if (local < 0) return null;

  return (
    <>
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at 50% 50%, rgba(5,7,15,0.62) 0%, rgba(5,7,15,0.34) 38%, rgba(5,7,15,0) 72%)",
          opacity: opacity * 0.95,
          zIndex: 99,
          pointerEvents: "none",
        }}
      />
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          zIndex: 100,
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            opacity,
            transform: `translateY(${rise}px)`,
            textAlign: "center",
            fontFamily: "Space Grotesk, Arial, sans-serif",
            color: "#F8FAFC",
            textShadow:
              "0 8px 42px rgba(0,0,0,0.92), 0 2px 10px rgba(0,0,0,0.8)",
          }}
        >
        <div
          style={{
            fontSize: wide ? 18 : 20,
            letterSpacing: wide ? 8 : 6,
            color: "#FCD34D",
            marginBottom: 18,
            fontWeight: 600,
          }}
        >
          UM CURTA VETOR
        </div>
        <div
          style={{
            fontSize: wide ? 112 : 64,
            fontWeight: 800,
            letterSpacing: wide ? 14 : 8,
            lineHeight: 0.98,
          }}
        >
          FUGA E
          <br />
          RESGATE
        </div>
        <div
          style={{
            marginTop: 22,
            height: 2,
            width: wide ? 220 : 140,
            marginLeft: "auto",
            marginRight: "auto",
            background:
              "linear-gradient(90deg, transparent, #F59E0B, transparent)",
          }}
        />
        </div>
      </AbsoluteFill>
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Scene 1 — the city, the drone, the run                              */
/* ------------------------------------------------------------------ */

const CityScene: React.FC<{ format: RescueFormat }> = ({ format }) => {
  const frame = useCurrentFrame();
  const wide = format === "wide";
  const heroX = 760 + Math.sin(frame * 0.05) * 16;
  const heroY = 900 - Math.abs(Math.sin(frame * 0.5)) * 8;
  const droneX = 1460 + Math.sin(frame * 0.03) * 70;
  const droneY = 200 + Math.cos(frame * 0.05) * 20;
  const searchX = 1010 + Math.sin(frame * 0.045) * 260;
  const searchY = 830;

  return (
    <>
      <Camera
        format={format}
        focusX={wide ? 960 : heroX + 30}
        focusY={560}
        zoom={wide ? 1.02 + frame * 0.0002 : 1.38}
      >
        <CityBackdrop frame={frame} mode="street" />
        <Rain frame={frame} count={80} opacity={0.7} />
        <Drone x={droneX} y={droneY} frame={frame} searchX={searchX} searchY={searchY} />
        <SpeedStreaks frame={frame} y={880} opacity={0.22} />
        <Splash x={heroX - 70} y={895} frame={frame} />
        <HeroSilhouette x={heroX} y={heroY} scale={2} pose="run" rim="#FCD34D" />
        <Rain frame={frame + 40} count={50} opacity={0.5} />
      </Camera>
      <HUD format={format} time={formatTC(frame)} label="CIDADE" />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Scene 2 — the alley, the dumpster, the hiding                       */
/* ------------------------------------------------------------------ */

const AlleyScene: React.FC<{ format: RescueFormat }> = ({ format }) => {
  const frame = useCurrentFrame();
  const wide = format === "wide";
  const enter = range(frame, [0, 42], [-140, 1420]);
  const hide = range(frame, [44, 70], [1420, 1540]);
  const peek = range(frame, [132, 168], [1540, 1400]);
  const heroX = frame < 44 ? enter : frame < 70 ? hide : frame < 132 ? 1540 : peek;
  const heroPose = frame < 50 ? "run" : "kneel";
  const searchX = range(frame, [0, 150], [1780, 760]);
  const droneX = 1300 + Math.sin(frame * 0.04) * 120;

  return (
    <>
      <Camera
        format={format}
        focusX={wide ? 1360 : 1460}
        focusY={560}
        zoom={wide ? 1.1 : 1.45}
      >
        <CityBackdrop frame={frame * 0.35} mode="alley" signs={false} />
        <WindowShaft x={1680} y={300} floorY={880} spread={220} opacity={0.1} />
        <Rain frame={frame} count={90} opacity={0.8} />
        <Puddle x={1180} y={890} />
        <HeroSilhouette x={heroX} y={880} scale={1.9} pose={heroPose} rim="#FCD34D" />
        <Dumpster x={1480} y={880} />
        <TrashBags x={1420} y={880} />
        <Drone
          x={droneX}
          y={190}
          frame={frame}
          searchX={searchX}
          searchY={840}
          opacity={0.8}
        />
        <Rain frame={frame + 30} count={60} opacity={0.55} />
      </Camera>
      <HUD format={format} time={formatTC(288 + frame)} label="BECO" />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Scene 3 — the discovery under the beam                              */
/* ------------------------------------------------------------------ */

const DiscoveryScene: React.FC<{ format: RescueFormat }> = ({ format }) => {
  const frame = useCurrentFrame();
  const wide = format === "wide";
  const shot = frame < 120 ? 0 : frame < 240 ? 1 : 2;
  const focus =
    shot === 0
      ? { x: 1040, y: wide ? 600 : 700, z: wide ? 1.12 : 1.05 }
      : shot === 1
        ? { x: wide ? 1320 : 1040, y: 700, z: wide ? 1.7 : 1.05 }
        : { x: wide ? 1160 : 1040, y: wide ? 660 : 700, z: wide ? 1.42 : 1.05 };
  const heroX =
    frame < 100
      ? range(frame, [0, 80], [-160, 950])
      : frame < 240
        ? 950
        : range(frame, [240, 384], [950, 962]);
  const heroPose = frame < 84 ? "run" : "kneel";
  const kidX = 1360;
  const kidY = 890;
  const locketGlow = 0.7 + Math.sin(frame * 0.1) * 0.3;
  const kidReach = frame > 130;
  const push = shot === 2 ? range(frame, [240, 384], [0, 0.08]) : 0;

  return (
    <>
      <Camera format={format} focusX={focus.x} focusY={focus.y} zoom={focus.z + push}>
        <CityBackdrop frame={frame * 0.2} mode="alley" signs={false} />
        <WindowShaft x={1320} y={240} floorY={880} spread={300} opacity={0.16} />
        <Rain frame={frame} count={80} opacity={0.65} />
        <RubblePile x={1400} y={880} scale={1.05} frame={frame} />
        <ellipse cx={kidX} cy={800} rx={250} ry={130} fill="#F59E0B" opacity={0.09} />
        <KidStickman
          x={kidX}
          y={kidY}
          scale={1.8}
          trapped
          reach={kidReach}
          lying={1}
          locket={false}
          locketGlow={locketGlow}
        />
        <Beam x={1450} y={858} angle={-4} lift={0} width={520} height={108} />
        <Locket x={kidX - 190} y={kidY} scale={1.1} glow={locketGlow} />
        <Dust frame={frame} x={1360} y={800} count={24} spread={260} />
        <HeroSilhouette x={heroX} y={880} scale={1.9} pose={heroPose} rim="#FCD34D" />
        <Rain frame={frame + 20} count={40} opacity={0.4} />
      </Camera>
      <HUD format={format} time={formatTC(624 + frame)} label="BECO" />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Scene 4 — the beam slips, the drone comes back                      */
/* ------------------------------------------------------------------ */

const FailureScene: React.FC<{ format: RescueFormat }> = ({ format }) => {
  const frame = useCurrentFrame();
  const wide = format === "wide";
  const shot = frame < 120 ? 0 : frame < 216 ? 1 : 2;
  const focus =
    shot === 0
      ? { x: wide ? 1180 : 1080, y: 700, z: wide ? 1.3 : 1.0 }
      : shot === 1
        ? { x: wide ? 1300 : 1150, y: 620, z: wide ? 1.05 : 1.0 }
        : { x: wide ? 1180 : 1150, y: 700, z: wide ? 1.45 : 1.0 };
  const lift = frame < 70 ? range(frame, [0, 36, 64], [0, 18, 30]) : 0;
  const heroX = shot === 0 ? 940 : shot === 1 ? range(frame, [120, 160], [940, 980]) : 980;
  const heroPose = shot === 2 ? "shield" : "lift";
  const droneX = shot === 0 ? 1560 : range(frame, [120, 180], [1560, 1320]);
  const droneY = shot === 0 ? 170 : range(frame, [120, 180], [170, 260]);
  const searchX = shot === 0 ? 1300 : range(frame, [120, 216], [1300, 1180]);
  const alarm = 0.06 + Math.max(0, Math.sin(frame * 0.25)) * 0.16;
  const shake = shot === 0 ? Math.max(0, (frame - 96) * 0.12) : shot === 2 ? 2 : 0;

  return (
    <>
      <Camera
        format={format}
        focusX={focus.x}
        focusY={focus.y}
        zoom={focus.z}
        shake={shake}
      >
        <CityBackdrop frame={frame * 0.25} mode="alley" signs={false} />
        <WindowShaft x={1320} y={240} floorY={880} spread={300} opacity={0.1} />
        <Rain frame={frame} count={100} opacity={0.9} />
        <RubblePile x={1400} y={880} scale={1.05} frame={frame} />
        <ellipse cx={1360} cy={800} rx={250} ry={130} fill="#F59E0B" opacity={0.07} />
        <KidStickman
          x={1360}
          y={890}
          scale={1.8}
          trapped
          reach
          lying={1}
          locket={false}
          locketGlow={0.5 + Math.max(0, Math.sin(frame * 0.12)) * 0.5}
        />
        <Beam x={1450} y={858} angle={-4} lift={lift} width={520} height={108} />
        <Locket
          x={1170}
          y={890}
          scale={1.1}
          glow={0.4 + Math.max(0, Math.sin(frame * 0.12)) * 0.5}
        />
        <Dust
          frame={frame}
          x={1360}
          y={820}
          count={frame > 68 ? 42 : 18}
          spread={frame > 68 ? 360 : 220}
        />
        <HeroSilhouette
          x={heroX}
          y={880}
          scale={1.9}
          pose={heroPose}
          rim="#FCD34D"
        />
        <Drone
          x={droneX}
          y={droneY}
          frame={frame}
          searchX={searchX}
          searchY={850}
          opacity={shot === 0 ? 0.4 : 0.95}
        />
        <rect
          x={0}
          y={0}
          width={WORLD_W}
          height={WORLD_H}
          fill="#EF4444"
          opacity={alarm}
          style={{ mixBlendMode: "soft-light" }}
        />
        <Rain frame={frame + 20} count={50} opacity={0.6} />
      </Camera>
      <HUD format={format} time={formatTC(1008 + frame)} label="BECO" />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Scene 5 — the pipe, the lever, the carry                            */
/* ------------------------------------------------------------------ */

const RescueScene: React.FC<{ format: RescueFormat }> = ({ format }) => {
  const frame = useCurrentFrame();
  const wide = format === "wide";
  const shot = frame < 84 ? 0 : frame < 216 ? 1 : 2;
  const focus =
    shot === 0
      ? { x: wide ? 1100 : 975, y: 720, z: wide ? 1.45 : 1.0 }
      : shot === 1
        ? { x: wide ? 1180 : 1000, y: 700, z: wide ? 1.25 : 1.0 }
        : { x: wide ? 1080 : 690, y: 660, z: wide ? 1.32 : 1.05 };
  const lift =
    frame < 84
      ? 0
      : frame < 216
        ? range(frame, [84, 150, 200], [0, 110, 120])
        : range(frame, [216, 238, 248, 258], [120, 0, 16, 0]);
  const lying = frame < 190 ? 1 : range(frame, [190, 215], [1, 0]);
  const kidX =
    frame < 150 ? 1360 : frame < 190 ? range(frame, [150, 190], [1360, 1100]) : 1100;
  const kidY = 890;
  const kidReach = frame > 110 && frame < 190;
  const carry = range(frame, [216, 336], [0, 1]);
  const heroX = frame < 60 ? range(frame, [0, 40], [960, 950]) : frame < 84 ? 950 : frame < 216 ? 825 : 800 - carry * 26;
  const heroY = frame < 216 ? 880 : 880 - Math.abs(Math.sin(frame * 0.12)) * 3;
  const heroPose = frame < 84 ? "kneel" : frame < 216 ? "lift" : "carry";
  const heroScale = frame < 216 ? 1.8 : 1.85;
  const shake =
    (frame > 140 && frame < 190 ? 3 : 0) + (frame > 236 && frame < 252 ? 2.5 : 0);
  const push = shot === 2 ? range(frame, [216, 336], [0, 0.06]) : 0;

  const hand = { x: heroX + 173, y: 806 + (lift / 120) * 26 };
  const beamPoint = { x: 1205, y: 858 - lift + 30 };
  const pipeStart = { x: hand.x - 40, y: hand.y + 6 };
  const pipeEnd = { x: beamPoint.x + 24, y: beamPoint.y - 6 };
  const pipeMid = {
    x: (pipeStart.x + pipeEnd.x) / 2,
    y: (pipeStart.y + pipeEnd.y) / 2,
  };
  const pipeAngle =
    (Math.atan2(pipeEnd.y - pipeStart.y, pipeEnd.x - pipeStart.x) * 180) / Math.PI;
  const pipeLength = Math.hypot(
    pipeEnd.x - pipeStart.x,
    pipeEnd.y - pipeStart.y,
  );

  return (
    <>
      <Camera
        format={format}
        focusX={focus.x}
        focusY={focus.y}
        zoom={focus.z + push}
        shake={shake}
      >
        <CityBackdrop frame={frame * 0.2} mode="alley" signs={false} />
        <WindowShaft x={1320} y={240} floorY={880} spread={300} opacity={0.12} />
        <Rain frame={frame} count={90} opacity={0.7} />
        <RubblePile x={1400} y={880} scale={1.05} frame={frame} />
        <ellipse cx={1360} cy={800} rx={250} ry={130} fill="#F59E0B" opacity={0.09} />
        {shot === 0 ? <Pipe x={900} y={872} angle={-6} length={260} /> : null}
        {shot === 1 ? (
          <Pipe
            x={pipeMid.x}
            y={pipeMid.y}
            angle={pipeAngle}
            length={pipeLength}
            thickness={24}
          />
        ) : null}
        {frame < 216 ? (
          <KidStickman
            x={kidX}
            y={kidY}
            scale={1.8}
            trapped={frame < 180}
            reach={kidReach}
            lying={lying}
            locket={false}
            locketGlow={0.8 + Math.sin(frame * 0.14) * 0.2}
          />
        ) : null}
        <Beam x={1450} y={858} angle={-4} lift={lift} width={520} height={108} />
        {frame < 216 ? (
          <Locket
            x={kidX - 190 * lying}
            y={kidY - 190 * (1 - lying)}
            scale={1.1}
            glow={1.1}
          />
        ) : null}
        <Dust
          frame={frame}
          x={1360}
          y={800}
          count={frame > 236 && frame < 262 ? 60 : lift > 0 ? 40 : 16}
          spread={frame > 236 && frame < 262 ? 420 : lift > 0 ? 360 : 220}
        />
        <HeroSilhouette
          x={heroX}
          y={heroY}
          scale={heroScale}
          pose={heroPose}
          rim="#FCD34D"
        />
        <Rain frame={frame + 20} count={50} opacity={0.5} />
      </Camera>
      <HUD format={format} time={formatTC(1392 + frame)} label="RESGATE" />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Scene 6 — the two of them, running                                  */
/* ------------------------------------------------------------------ */

const EscapeScene: React.FC<{ format: RescueFormat }> = ({ format }) => {
  const frame = useCurrentFrame();
  const wide = format === "wide";
  const warmth = range(frame, [0, 288], [0.1, 0.55]);
  const pairX = 780 + Math.sin(frame * 0.06) * 10;
  const pairY = 900 - Math.abs(Math.sin(frame * 0.5)) * 8;
  const droneX = 1500 - frame * 0.8;
  const droneY = 210;
  const searchX = 1250 - frame * 0.4;
  const searchY = 840;

  return (
    <>
      <Camera
        format={format}
        focusX={wide ? 960 : pairX + 50}
        focusY={580}
        zoom={wide ? 1.03 : 1.1}
      >
        <CityBackdrop frame={frame} mode="street" warmth={warmth} signs={false} />
        <rect
          x={0}
          y={620}
          width={WORLD_W}
          height={280}
          fill="#F59E0B"
          opacity={warmth * 0.12}
          style={{ mixBlendMode: "screen" }}
        />
        <Rain frame={frame} count={70} opacity={0.6} />
        <Drone
          x={droneX}
          y={droneY}
          frame={frame}
          searchX={searchX}
          searchY={searchY}
          opacity={0.55}
        />
        <SpeedStreaks frame={frame} y={880} opacity={0.3} />
        <Splash x={pairX - 60} y={895} frame={frame} />
        <RunPair x={pairX} y={pairY} scale={1.85} frame={frame} />
        <Rain frame={frame + 30} count={40} opacity={0.4} />
      </Camera>
      <HUD format={format} time={formatTC(1728 + frame)} label="FUGA" />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Scene 7 — dawn, and the title                                       */
/* ------------------------------------------------------------------ */

const DawnScene: React.FC<{ format: RescueFormat }> = ({ format }) => {
  const frame = useCurrentFrame();
  const wide = format === "wide";
  const zoom = wide ? 1.04 + frame * 0.0004 : 1.22 + frame * 0.0004;

  return (
    <>
      <Camera format={format} focusX={1080} focusY={560} zoom={zoom}>
        <CityBackdrop frame={frame * 0.2} mode="dawn" signs={false} />
        <Birds frame={frame} />
        <HeroSilhouette
          x={940}
          y={880}
          scale={1.8}
          pose="stand"
          rim="#FDE68A"
          color="#0B1220"
        />
        <KidStickman
          x={1090}
          y={880}
          scale={1.7}
          trapped={false}
          reach={false}
          locketGlow={1.2}
        />
        <rect
          x={0}
          y={0}
          width={WORLD_W}
          height={WORLD_H}
          fill="#F59E0B"
          opacity={0.05}
          style={{ mixBlendMode: "soft-light" }}
        />
      </Camera>
      <TitleCard format={format} frame={frame} />
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Master timeline                                                     */
/* ------------------------------------------------------------------ */

export const StickmanRescue: React.FC<{ format?: RescueFormat }> = ({
  format = "wide",
}) => {
  return (
    <AbsoluteFill style={{ background: "#05070F", overflow: "hidden" }}>
      <Sequence from={0} durationInFrames={288}>
        <CityScene format={format} />
      </Sequence>
      <Sequence from={288} durationInFrames={336}>
        <AlleyScene format={format} />
      </Sequence>
      <Sequence from={624} durationInFrames={384}>
        <DiscoveryScene format={format} />
      </Sequence>
      <Sequence from={1008} durationInFrames={384}>
        <FailureScene format={format} />
      </Sequence>
      <Sequence from={1392} durationInFrames={336}>
        <RescueScene format={format} />
      </Sequence>
      <Sequence from={1728} durationInFrames={288}>
        <EscapeScene format={format} />
      </Sequence>
      <Sequence from={2016} durationInFrames={144}>
        <DawnScene format={format} />
      </Sequence>

      <FilmGrade format={format} />
      <NarrationCaptions format={format} />
      <CutFlash />
      <EndFade />
      <AudioTracks cues={RESCUE_CUES} />
    </AbsoluteFill>
  );
};

export default StickmanRescue;
