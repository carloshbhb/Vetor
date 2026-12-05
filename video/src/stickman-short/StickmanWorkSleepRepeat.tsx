import React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { CartoonStickman2D } from "./CartoonStickman2D";
import { KaraokeCaption, type KaraokeWord } from "./KaraokeCaption";
import { AudioTracks, type StickmanAudioCue } from "./AudioTracks";

const ink = "#161B22";

const FINALLY_WORDS: KaraokeWord[] = [
  { text: "FINALLY", startFrame: 4, endFrame: 26 },
  { text: "I'M", startFrame: 27, endFrame: 43 },
  { text: "OFF", startFrame: 44, endFrame: 76 },
];

const TIRED_WORDS: KaraokeWord[] = [
  { text: "I'M", startFrame: 4, endFrame: 20 },
  { text: "SO", startFrame: 21, endFrame: 38 },
  { text: "TIRED!", startFrame: 39, endFrame: 83 },
];

const AGAIN_WORDS: KaraokeWord[] = [
  { text: "HERE", startFrame: 8, endFrame: 30 },
  { text: "WE", startFrame: 31, endFrame: 48 },
  { text: "GO", startFrame: 49, endFrame: 69 },
  { text: "AGAIN!", startFrame: 70, endFrame: 135 },
];

export type StickmanBackdropLayers = {
  office?: string;
  night?: string;
  bedroom?: string;
};

const OfficeScene: React.FC<{ door?: boolean; customBackdrop?: string }> = ({ door = false, customBackdrop }) => {
  const frame = useCurrentFrame();
  // Subtle camera shake when the office door slams shut around frame 75 of the exit scene.
  const slamAge = door ? frame - 75 : -1;
  const shakeX = slamAge >= 0 && slamAge < 14 ? Math.sin(slamAge * 2.1) * Math.exp(-slamAge * 0.25) * 8 : 0;
  const shakeY = slamAge >= 0 && slamAge < 14 ? Math.cos(slamAge * 2.6) * Math.exp(-slamAge * 0.25) * 6 : 0;

  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(180deg, #DCE7EC 0%, #BCCCD5 60%, #98A6AF 100%)",
        transform: `translate3d(${shakeX}px, ${shakeY}px, 0)`,
      }}
    >
      {customBackdrop ? (
        <Img src={staticFile(customBackdrop)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
      ) : (
        <svg viewBox="0 0 1080 1920" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
          {/* Wall clock */}
          <circle cx="310" cy="410" r="145" fill="#F8FAFC" stroke={ink} strokeWidth="14" />
          <circle cx="310" cy="410" r="130" fill="none" stroke="#CBD5E1" strokeWidth="10" />
          <path d="M310 410 V315 M310 410 L380 440" stroke={ink} strokeWidth="12" strokeLinecap="round" />

          {/* Window / stacks / floor */}
          <rect x="0" y="1320" width="1080" height="600" fill="#9A8877" />
          <path d="M0 1320 H1080" stroke="#5B4E43" strokeWidth="12" />

          {/* Office chair */}
          <path d="M510 1120 Q510 1080 550 1080 H640 Q680 1080 680 1120 V1350 H510 Z" fill="#334155" stroke={ink} strokeWidth="10" />
          <rect x="490" y="1335" width="210" height="44" rx="18" fill="#334155" stroke={ink} strokeWidth="10" />
          <path d="M595 1379 V1520 M595 1520 L515 1575 M595 1520 L675 1575" stroke="#1E293B" strokeWidth="20" strokeLinecap="round" />

          {/* Door */}
          {door ? (
            <g>
              <rect x="815" y="540" width="210" height="820" fill="#8B6B4F" stroke={ink} strokeWidth="12" />
              <rect x="840" y="575" width="160" height="750" fill="#785B42" stroke={ink} strokeWidth="6" />
              <circle cx="975" cy="960" r="14" fill="#E2E8F0" stroke={ink} strokeWidth="5" />
            </g>
          ) : null}

          {/* Character */}
          {!door ? (
            <CartoonStickman2D
              pose="sit_typing"
              expression="tired"
              x={575}
              y={1210}
              scale={1.32}
            />
          ) : (
            <CartoonStickman2D
              pose="standing_bag"
              expression="relieved"
              facing="profile-right"
              activeWords={FINALLY_WORDS}
              hasBriefcase
              x={interpolate(frame, [0, 55, 95], [520, 610, 920], {
                easing: Easing.bezier(0.25, 0.1, 0.25, 1),
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              })}
              y={1145}
              scale={1.32}
            />
          )}

          {/* Foreground desk + monitor (layered in front of character's legs) */}
          <rect x="0" y="1210" width="445" height="42" rx="6" fill="#7C5E48" stroke={ink} strokeWidth="9" />
          <rect x="40" y="1252" width="32" height="320" fill="#594233" stroke={ink} strokeWidth="8" />
          <rect x="360" y="1252" width="32" height="320" fill="#594233" stroke={ink} strokeWidth="8" />
          {/* Monitor */}
          <rect x="65" y="950" width="235" height="190" rx="10" fill="#1E293B" stroke={ink} strokeWidth="10" />
          <rect x="82" y="968" width="201" height="150" rx="5" fill="#BEE3F8" />
          <rect x="255" y="1030" width="34" height="36" fill="#FACC15" stroke={ink} strokeWidth="4" />
          <path d="M182 1140 V1210 M130 1210 H235" stroke={ink} strokeWidth="11" strokeLinecap="round" />
        </svg>
      )}
    </AbsoluteFill>
  );
};

const ClockInsert: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = { fps: 30 };
  const zoom = interpolate(frame, [0, 14], [1, 1.16], {
    easing: Easing.bezier(0.16, 1, 0.3, 1),
    extrapolateRight: "clamp",
  });
  const pulse = spring({ frame, fps, config: { damping: 10, stiffness: 200 } });
  const minuteDeg = interpolate(frame, [0, 8], [-120, 0], {
    easing: Easing.bezier(0.16, 1, 0.3, 1),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        background: "linear-gradient(180deg, #DCE6EB, #B5C4CD)",
        transform: `scale(${zoom})`,
      }}
    >
      <svg viewBox="0 0 1080 1920" width="100%" height="100%">
        <circle cx="540" cy="810" r={330 + pulse * 6} fill="#F8FAFC" stroke={ink} strokeWidth="22" />
        {Array.from({ length: 12 }, (_, i) => (
          <g key={i} transform={`rotate(${i * 30} 540 810)`}>
            <path d="M540 515 V565" stroke={ink} strokeWidth="14" strokeLinecap="round" />
          </g>
        ))}
        {/* Motion-blur ghost trail on minute hand */}
        <path
          d={`M540 810 L${540 + Math.cos(((minuteDeg - 28) * Math.PI) / 180) * 210} ${810 + Math.sin(((minuteDeg - 28) * Math.PI) / 180) * 210}`}
          stroke="#94A3B8"
          strokeWidth="16"
          strokeLinecap="round"
          opacity={frame < 9 ? 0.35 : 0}
        />
        <path d="M540 810 V575" stroke={ink} strokeWidth="22" strokeLinecap="round" />
        <path
          d={`M540 810 L${540 + Math.cos((minuteDeg * Math.PI) / 180) * 215} ${810 + Math.sin((minuteDeg * Math.PI) / 180) * 215}`}
          stroke="#DC2626"
          strokeWidth="16"
          strokeLinecap="round"
        />
        <circle cx="540" cy="810" r="22" fill="#F6C844" stroke={ink} strokeWidth="8" />
      </svg>
    </AbsoluteFill>
  );
};

const NightStreetScene: React.FC<{ customBackdrop?: string }> = ({ customBackdrop }) => {
  const frame = useCurrentFrame();
  const far = (frame * 0.25) % 540;
  const near = (frame * 0.7) % 760;
  const walkX = interpolate(frame, [0, 104], [240, 740], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #0F172A 0%, #1E293B 58%, #334155 100%)" }}>
      {customBackdrop ? (
        <Img src={staticFile(customBackdrop)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
      ) : null}
      <svg viewBox="0 0 1080 1920" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
        {!customBackdrop ? (
          <>
            {Array.from({ length: 42 }, (_, i) => (
              <circle
                key={i}
                cx={(i * 193) % 1080}
                cy={90 + ((i * 71) % 580)}
                r={i % 5 === 0 ? 4 : 2.5}
                fill="#E2E8F0"
                opacity={0.55 + Math.sin(frame * 0.1 + i) * 0.3}
              />
            ))}
            <path d="M0 1440 H1080 V1920 H0 Z" fill="#1E293B" />
            {[-1, 0, 1, 2, 3].map((n) => (
              <g key={n} transform={`translate(${n * 520 - far} 0)`}>
                <rect x="80" y="540" width="280" height="900" fill="#1E293B" stroke="#0F172A" strokeWidth="8" />
                {Array.from({ length: 18 }, (_, j) => (
                  <rect
                    key={j}
                    x={108 + (j % 3) * 76}
                    y={610 + Math.floor(j / 3) * 124}
                    width="34"
                    height="54"
                    fill={j % 3 === 0 ? "#FACC15" : "#475569"}
                    opacity="0.68"
                  />
                ))}
              </g>
            ))}
            <g transform={`translate(${-near} 0)`}>
              <path d="M760 470 V1440" stroke={ink} strokeWidth="22" />
              <path d="M700 490 H820" stroke={ink} strokeWidth="24" strokeLinecap="round" />
              <path d="M760 515 L560 1440 H960 Z" fill="#FDE047" opacity="0.14" />
            </g>
            <path d="M0 1495 H1080" stroke="#94A3B8" strokeWidth="10" opacity="0.35" />
          </>
        ) : null}

        <CartoonStickman2D
          pose="walking_tired"
          expression="tired"
          facing="profile-right"
          activeWords={TIRED_WORDS}
          hasBriefcase
          x={walkX}
          y={1195}
          scale={1.34}
        />
      </svg>
    </AbsoluteFill>
  );
};

const BedroomScene: React.FC<{
  mode: "sleep" | "timelapse" | "wakeup";
  customBackdrop?: string;
}> = ({ mode, customBackdrop }) => {
  const frame = useCurrentFrame();
  const dayMix = mode === "sleep" ? 0 : mode === "wakeup" ? 1 : interpolate(frame, [0, 59], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const zoom = mode === "wakeup"
    ? interpolate(frame, [0, 149], [1, 1.18], { easing: Easing.inOut(Easing.cubic), extrapolateRight: "clamp" })
    : 1;

  return (
    <AbsoluteFill
      style={{
        background: dayMix > 0.5
          ? "linear-gradient(180deg, #B8E1F7 0%, #EAE6DF 60%, #CBB8A3 100%)"
          : "linear-gradient(180deg, #1E293B 0%, #334155 64%, #475569 100%)",
        transform: `scale(${zoom})`,
        transformOrigin: "30% 66%",
      }}
    >
      {customBackdrop ? (
        <Img src={staticFile(customBackdrop)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
      ) : null}
      <svg viewBox="0 0 1080 1920" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
        {/* Window */}
        <rect x="260" y="340" width="560" height="470" fill={dayMix > 0.5 ? "#BAE6FD" : "#0F172A"} stroke={ink} strokeWidth="14" />
        {dayMix <= 0.5 ? (
          <>
            <circle cx="640" cy="480" r="68" fill="#FDE68A" />
            <circle cx="668" cy="458" r="62" fill="#0F172A" />
          </>
        ) : (
          <>
            <circle cx="640" cy="470" r="84" fill="#FDE047" />
            <path d="M260 690 Q410 610 540 690 T820 685 V810 H260 Z" fill="#65A30D" opacity="0.85" />
          </>
        )}
        <path d="M540 340 V810 M260 575 H820" stroke={ink} strokeWidth="12" />

        {/* Sunlight beams during morning */}
        {dayMix > 0.25 ? (
          <path d="M260 810 L820 810 L960 1550 L120 1550 Z" fill="#FEF08A" opacity={dayMix * 0.22} />
        ) : null}

        {/* Bed */}
        <rect x="115" y="1240" width="850" height="290" rx="16" fill="#574842" stroke={ink} strokeWidth="14" />
        <rect x="150" y="1145" width="780" height="215" rx="54" fill="#E2E8F0" stroke={ink} strokeWidth="12" />

        <CartoonStickman2D
          pose="lying_bed"
          expression={mode === "wakeup" ? "exhausted" : "tired"}
          activeWords={mode === "wakeup" ? AGAIN_WORDS : undefined}
          mouth={mode === "wakeup" && frame < 45 ? "sigh" : "rest"}
          x={520}
          y={1210}
          scale={1.2}
        />

        {/* Blanket layered over legs */}
        <rect x="340" y="1210" width="590" height="190" rx="18" fill="#64748B" stroke={ink} strokeWidth="12" />
      </svg>
    </AbsoluteFill>
  );
};

export const EndCardScene: React.FC = () => {
  const frame = useCurrentFrame();
  const rotation = frame * 0.5;
  const click = spring({ frame: Math.max(0, frame - 45), fps: 30, config: { damping: 7, stiffness: 240, mass: 0.55 } });
  const cursorX = interpolate(frame, [0, 36, 45, 54], [930, 690, 650, 650], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const cursorY = interpolate(frame, [0, 36, 45, 54], [1360, 1350, 1315, 1315], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const buttonScale = frame >= 45 && frame < 52 ? 1 - click * 0.12 : 1;
  const landOpacity = interpolate(frame, [0, 6, 24, 34], [0, 0.9, 0, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const landScale = interpolate(frame, [0, 16, 32], [0.65, 1.15, 1.55], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 48%, #FBE07D 0%, #F6C844 62%, #E8AE2F 100%)", overflow: "hidden" }}>
      <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
        <g transform={`rotate(${rotation} 540 960)`} opacity="0.62">
          {Array.from({ length: 28 }, (_, i) => (
            <path key={i} d="M540 960 L500 0 H580 Z" fill={i % 2 ? "#FBE07D" : "#F6C844"} transform={`rotate(${(i * 360) / 28} 540 960)`} />
          ))}
        </g>

        {/* Cartoon dust puffs on landing */}
        <g opacity={landOpacity} transform={`translate(445 1126) scale(${landScale})`}>
          <ellipse cx="0" cy="0" rx="43" ry="17" fill="#FFFFFF" opacity="0.76" />
          <circle cx="-25" cy="-10" r="16" fill="#FFFFFF" opacity="0.82" />
          <circle cx="3" cy="-17" r="21" fill="#FFFFFF" opacity="0.86" />
        </g>
        <g opacity={landOpacity} transform={`translate(635 1126) scale(${landScale})`}>
          <ellipse cx="0" cy="0" rx="43" ry="17" fill="#FFFFFF" opacity="0.76" />
          <circle cx="3" cy="-17" r="21" fill="#FFFFFF" opacity="0.86" />
          <circle cx="28" cy="-7" r="15" fill="#FFFFFF" opacity="0.8" />
        </g>

        <CartoonStickman2D
          pose={frame >= 45 ? "subscribe_thumbs_up" : "subscribe_jump"}
          expression="happy"
          hasWorkClothes={false}
          x={540}
          y={840}
          scale={1.85}
        />
      </svg>

      <div
        style={{
          position: "absolute",
          left: 250,
          right: 250,
          top: 1280,
          height: 150,
          borderRadius: 28,
          background: "linear-gradient(180deg, #FF5555 0%, #E82D35 52%, #C91F2B 100%)",
          border: `8px solid ${ink}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 24,
          transform: `scale(${buttonScale})`,
          boxShadow: "0 16px 0 #8C1721, inset 0 7px 0 rgba(255,255,255,0.24)",
        }}
      >
        <svg width="58" height="58" viewBox="0 0 64 64" aria-hidden="true">
          <path d="M14 45H50L45 39V27C45 18 40 12 32 12C24 12 19 18 19 27V39L14 45Z" fill="#FFFFFF" stroke="#FFFFFF" strokeWidth="4" strokeLinejoin="round" />
          <path d="M27 51C28 57 36 57 37 51" fill="none" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
        </svg>
        <span style={{ fontSize: 66, fontWeight: 950, letterSpacing: 2, color: "#FFFFFF", textShadow: "0 5px 0 #8C1721" }}>
          SUBSCRIBE
        </span>
      </div>

      <div style={{ position: "absolute", left: cursorX, top: cursorY, width: 0, height: 0, transform: "rotate(-25deg)", zIndex: 10 }}>
        <svg width="100" height="125" viewBox="0 0 100 125">
          <path d="M10 4 L10 96 L34 74 L53 116 L71 108 L51 67 L86 65 Z" fill="#FFFFFF" stroke={ink} strokeWidth="8" strokeLinejoin="round" />
        </svg>
      </div>
    </AbsoluteFill>
  );
};

const BedWakeSigh: React.FC = () => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [8, 14, 26, 42], [0, 0.85, 0.72, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const drift = interpolate(frame, [8, 42], [0, -34], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const scale = interpolate(frame, [8, 18, 42], [0.45, 1, 1.2], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{ position: "absolute", inset: 0, zIndex: 30, pointerEvents: "none" }}>
      <g transform={`translate(290 ${1120 + drift}) scale(${scale})`} opacity={opacity}>
        <ellipse cx="0" cy="0" rx="38" ry="17" fill="#FFFFFF" opacity="0.86" />
        <circle cx="-23" cy="-9" r="17" fill="#FFFFFF" opacity="0.9" />
        <circle cx="2" cy="-19" r="22" fill="#FFFFFF" opacity="0.92" />
        <circle cx="28" cy="-8" r="16" fill="#FFFFFF" opacity="0.86" />
      </g>
    </svg>
  );
};

const DEFAULT_FOLEY_CUES: StickmanAudioCue[] = [
  { id: "clock-tick", from: 75, durationInFrames: 15, file: "sfx/tick.mp3", volume: 0.5 },
  { id: "door-slam", from: 165, durationInFrames: 18, file: "sfx/impact.mp3", volume: 0.6 },
  { id: "wakeup-riser", from: 425, durationInFrames: 25, file: "sfx/riser.mp3", volume: 0.32 },
  { id: "endcard-whoosh", from: 600, durationInFrames: 18, file: "sfx/whoosh.mp3", volume: 0.4 },
  { id: "subscribe-click", from: 645, durationInFrames: 12, file: "sfx/click.mp3", volume: 0.65 },
  { id: "subscribe-pop", from: 652, durationInFrames: 15, file: "sfx/pop.mp3", volume: 0.55 },
];

export const StickmanWorkSleepRepeat: React.FC<{
  audioCues?: StickmanAudioCue[];
  backdropLayers?: StickmanBackdropLayers;
}> = ({ audioCues = DEFAULT_FOLEY_CUES, backdropLayers }) => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ background: "#F6C844", overflow: "hidden" }}>
      <Sequence from={0} durationInFrames={75}>
        <OfficeScene customBackdrop={backdropLayers?.office} />
      </Sequence>
      <Sequence from={75} durationInFrames={15}>
        <ClockInsert />
      </Sequence>
      <Sequence from={90} durationInFrames={105}>
        <OfficeScene door customBackdrop={backdropLayers?.office} />
      </Sequence>
      <Sequence from={195} durationInFrames={105}>
        <NightStreetScene customBackdrop={backdropLayers?.night} />
      </Sequence>
      <Sequence from={300} durationInFrames={90}>
        <BedroomScene mode="sleep" customBackdrop={backdropLayers?.bedroom} />
      </Sequence>
      <Sequence from={390} durationInFrames={60}>
        <BedroomScene mode="timelapse" customBackdrop={backdropLayers?.bedroom} />
      </Sequence>
      <Sequence from={450} durationInFrames={150}>
        <BedroomScene mode="wakeup" customBackdrop={backdropLayers?.bedroom} />
        <BedWakeSigh />
      </Sequence>
      <Sequence from={600} durationInFrames={92}>
        <EndCardScene />
      </Sequence>

      <Sequence from={90} durationInFrames={105}>
        <KaraokeCaption words={FINALLY_WORDS} />
      </Sequence>
      <Sequence from={195} durationInFrames={105}>
        <KaraokeCaption words={TIRED_WORDS} />
      </Sequence>
      <Sequence from={450} durationInFrames={150}>
        <div style={{ opacity: frame > 585 ? 0 : 1 }}>
          <KaraokeCaption words={AGAIN_WORDS} />
        </div>
      </Sequence>

      <AudioTracks cues={audioCues} />
    </AbsoluteFill>
  );
};

export default StickmanWorkSleepRepeat;
