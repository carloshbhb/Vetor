import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

/** Adapted from bsewell/kinetic-titles (MIT). Text slam with spring bounce and shockwave. */
export const KineticSlam: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const drop = spring({ fps, frame, config: { damping: 12, stiffness: 80, mass: 1.5 } });
  const translateY = interpolate(drop, [0, 1], [-600, 0]);
  const scaleX = interpolate(drop, [0, 0.8, 1], [1, 1, 1.15], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const scaleY = interpolate(drop, [0, 0.8, 1], [1, 1, 0.9], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const shockwaveProgress = interpolate(frame, [8, 40], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const ringScale = interpolate(shockwaveProgress, [0, 1], [0, 8]);
  const ringOpacity = interpolate(shockwaveProgress, [0, 0.3, 1], [0, 0.6, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const flashOpacity = interpolate(frame, [6, 10, 18], [0, 0.22, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <AbsoluteFill style={{ backgroundColor: "#080C14", justifyContent: "center", alignItems: "center", overflow: "hidden" }}>
    <AbsoluteFill style={{ backgroundColor: "#4285F4", opacity: flashOpacity }} />
    <div style={{ position: "absolute", width: 200, height: 200, borderRadius: "50%", border: "4px solid #4285F4", transform: `scale(${ringScale})`, opacity: ringOpacity, boxShadow: "0 0 36px #4285F4" }} />
    <div style={{ fontSize: 180, fontWeight: 900, fontFamily: "Arial Black, Impact, sans-serif", color: "#FFFFFF", textTransform: "uppercase", letterSpacing: 8, textAlign: "center", transform: `translateY(${translateY}px) scaleX(${scaleX}) scaleY(${scaleY})`, textShadow: "0 4px 36px rgba(66,133,244,.75)", lineHeight: .95 }}>{text}</div>
  </AbsoluteFill>;
};
