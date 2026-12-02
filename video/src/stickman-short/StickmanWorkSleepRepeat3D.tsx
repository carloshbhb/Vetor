import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from "remotion";
import { StickmanWorld3D } from "./CharacterRig3D";
import { KaraokeCaption } from "./KaraokeCaption";

const SubscribeEndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const reveal = interpolate(frame, [0, 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const pulse = 1 + Math.sin(Math.max(0, frame - 30) * 0.12) * 0.018;
  const press = interpolate(frame, [47, 51, 56], [1, 0.94, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const cursorX = interpolate(frame, [0, 35, 47, 56], [1040, 790, 740, 740], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const cursorY = interpolate(frame, [0, 35, 47, 56], [1710, 1655, 1600, 1600], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{
        position: "absolute", top: 245, left: 0, right: 0, display: "flex",
        justifyContent: "center", opacity: reveal, transform: "translateY(" + ((1 - reveal) * 28) + "px)",
      }}>
        <div style={{
          padding: "16px 30px", borderRadius: 999, color: "#D7E9FF",
          border: "1px solid rgba(125,190,255,.34)", background: "rgba(8,18,33,.72)",
          fontFamily: "Arial,sans-serif", fontSize: 24, fontWeight: 800, letterSpacing: 7,
          boxShadow: "0 12px 45px rgba(0,0,0,.25)",
        }}>VETOR</div>
      </div>
      <div style={{
        position: "absolute", top: 1370, left: 225, right: 225, height: 132,
        display: "flex", alignItems: "center", justifyContent: "center", gap: 22,
        borderRadius: 28, background: "linear-gradient(180deg,#FF5A62 0%,#D92739 100%)",
        border: "5px solid #101827", boxShadow: "0 15px 0 #7D1425, 0 28px 60px rgba(0,0,0,.34)",
        transform: "scale(" + (pulse * press) + ")", opacity: reveal,
      }}>
        <svg width="58" height="58" viewBox="0 0 64 64" aria-hidden="true">
          <path d="M14 45H50L45 39V27C45 18 40 12 32 12C24 12 19 18 19 27V39L14 45Z" fill="none" stroke="#FFFFFF" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round"/>
          <path d="M27 51C28 57 36 57 37 51" fill="none" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round"/>
          <path d="M32 5V9" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round"/>
        </svg>
        <span style={{
          color: "#FFFFFF", fontFamily: "Arial,sans-serif", fontSize: 62, fontWeight: 950,
          letterSpacing: 2, textShadow: "0 4px 0 #8E1B2B",
        }}>SUBSCRIBE</span>
      </div>
      <div style={{
        position: "absolute", left: cursorX, top: cursorY, width: 0, height: 0,
        transform: "rotate(-24deg)", opacity: interpolate(frame, [28, 38, 58], [0, 1, 0.85], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
      }}>
        <svg width="86" height="108" viewBox="0 0 100 125">
          <path d="M10 4L10 96L34 74L53 116L71 108L51 67L86 65Z" fill="#FFFFFF" stroke="#101827" strokeWidth="8" strokeLinejoin="round"/>
        </svg>
      </div>
    </AbsoluteFill>
  );
};

const WakeUpCaption: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <div style={{ opacity: frame > 135 ? 0 : 1 }}>
      <KaraokeCaption words={[
        { text: "HERE", startFrame: 8, endFrame: 30 },
        { text: "WE", startFrame: 31, endFrame: 48 },
        { text: "GO", startFrame: 49, endFrame: 69 },
        { text: "AGAIN!", startFrame: 70, endFrame: 135 },
      ]} />
    </div>
  );
};

export const StickmanWorkSleepRepeat3D: React.FC = () => (
  <AbsoluteFill style={{ background: "#08111F", overflow: "hidden" }}>
    <StickmanWorld3D />
    <Sequence from={90} durationInFrames={105}>
      <KaraokeCaption words={[
        { text: "FINALLY", startFrame: 4, endFrame: 26 },
        { text: "I'M", startFrame: 27, endFrame: 43 },
        { text: "OFF", startFrame: 44, endFrame: 76 },
      ]} />
    </Sequence>
    <Sequence from={195} durationInFrames={105}>
      <KaraokeCaption words={[
        { text: "I'M", startFrame: 4, endFrame: 20 },
        { text: "SO", startFrame: 21, endFrame: 38 },
        { text: "TIRED!", startFrame: 39, endFrame: 83 },
      ]} />
    </Sequence>
    <Sequence from={450} durationInFrames={150}>
      <WakeUpCaption />
    </Sequence>
    <Sequence from={600} durationInFrames={92}>
      <SubscribeEndCard />
    </Sequence>
  </AbsoluteFill>
);

export default StickmanWorkSleepRepeat3D;
