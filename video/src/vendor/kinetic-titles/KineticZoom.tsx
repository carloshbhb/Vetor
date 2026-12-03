import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig, Sequence } from "remotion";

/** Adapted from bsewell/kinetic-titles (MIT). Words zoom in one after another. */
export const KineticZoom: React.FC<{ words: string[] }> = ({ words }) => {
  const { fps } = useVideoConfig();
  const framesPerWord = 24;
  return <AbsoluteFill style={{ backgroundColor: "#080C14", justifyContent: "center", alignItems: "center", overflow: "hidden" }}>
    {words.map((word, i) => <Sequence key={i} from={i * framesPerWord} durationInFrames={framesPerWord + 10}><ZoomWord word={word} fps={fps} index={i} /></Sequence>)}
  </AbsoluteFill>;
};
const ZoomWord: React.FC<{ word: string; fps: number; index: number }> = ({ word, fps, index }) => {
  const frame = useCurrentFrame();
  const entrance = spring({ fps, frame, config: { damping: 14, stiffness: 120 } });
  const scale = interpolate(entrance, [0, 1], [8, 1]);
  const rotation = interpolate(entrance, [0, 1], [15, 0]);
  const fadeOut = interpolate(frame, [18, 28], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const colors = ["#4285F4", "#FFFFFF", "#8AB4F8", "#1428A0"];
  const color = colors[index % colors.length];
  return <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: fadeOut }}>
    <div style={{ fontSize: 200, fontWeight: 900, fontFamily: "Arial Black, Impact, sans-serif", color, transform: `scale(${scale}) rotate(${rotation}deg)`, textShadow: `0 0 60px ${color}88`, letterSpacing: 8, textAlign: "center" }}>{word}</div>
  </AbsoluteFill>;
};
