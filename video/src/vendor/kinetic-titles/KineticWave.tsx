import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

/** Adapted from bsewell/kinetic-titles (MIT). Character-by-character spring wave. */
export const KineticWave: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const letters = text.split("");
  const palette = ["#FFFFFF", "#4285F4", "#8AB4F8", "#DCE7FF"];
  return <AbsoluteFill style={{ backgroundColor: "#080C14", justifyContent: "center", alignItems: "center", overflow: "hidden" }}>
    <div style={{ display: "flex", gap: 2, flexWrap: "nowrap" }}>
      {letters.map((letter, i) => {
        const delay = i * 3;
        const entrance = spring({ fps, frame: Math.max(0, frame - delay), config: { damping: 10, stiffness: 100 } });
        const translateY = interpolate(entrance, [0, 1], [200, 0]);
        const opacity = interpolate(entrance, [0, .3], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const waveY = Math.sin(Math.max(0, frame - delay - 15) * .15) * 15 * Math.min(entrance, 1);
        return <span key={i} style={{ fontSize: 140, fontWeight: 900, fontFamily: "Arial Black, Impact, sans-serif", color: palette[i % palette.length], display: "inline-block", transform: `translateY(${translateY + waveY}px)`, opacity, textShadow: "0 0 30px rgba(66,133,244,.55)" }}>{letter === " " ? "\u00A0" : letter}</span>;
      })}
    </div>
  </AbsoluteFill>;
};
