import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

/** Adapted from bsewell/kinetic-titles (MIT). Characters split from the center with spring drift. */
export const KineticSplit: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const letters = text.split("");
  const fadeIn = interpolate(frame, [0, 15], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const splitProgress = spring({ fps, frame: Math.max(0, frame - 30), config: { damping: 15, stiffness: 40 } });
  return <AbsoluteFill style={{ backgroundColor: "#0F1623", justifyContent: "center", alignItems: "center", overflow: "hidden" }}>
    <div style={{ display: "flex", opacity: fadeIn, flexWrap: "nowrap" }}>
      {letters.map((letter, i) => {
        const dist = i - (letters.length - 1) / 2;
        const driftX = dist * 80 * splitProgress;
        const driftY = Math.sin(i * 1.3) * 120 * splitProgress;
        const rotation = dist * 25 * splitProgress;
        const scale = interpolate(splitProgress, [0, 1], [1, .7], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const opacity = interpolate(splitProgress, [.6, 1], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        return <span key={i} style={{ fontSize: 160, fontWeight: 900, fontFamily: "Arial Black, Impact, sans-serif", color: "#DCE7FF", display: "inline-block", transform: `translate(${driftX}px, ${driftY}px) rotate(${rotation}deg) scale(${scale})`, opacity, textShadow: "0 0 34px rgba(66,133,244,.8)" }}>{letter === " " ? "\u00A0" : letter}</span>;
      })}
    </div>
  </AbsoluteFill>;
};
