import React from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { fonts } from "../styles/fonts";

const EXPO_OUT = Easing.bezier(0.16, 1, 0.3, 1);

export const StatCounter: React.FC<{
  target: number;
  suffix?: string;
  prefix?: string;
  decimals?: number;
  label?: string;
  accent?: string;
  fontSize?: number;
}> = ({
  target,
  suffix = "",
  prefix = "",
  decimals = 0,
  label,
  accent = "#70C4FF",
  fontSize = 96,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const progress = interpolate(frame, [0, Math.round(fps * 1.1)], [0, 1], {
    easing: EXPO_OUT,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const value = (target * progress).toFixed(decimals);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
      {label ? (
        <span
          style={{
            fontFamily: fonts.body,
            fontSize: 20,
            fontWeight: 750,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: accent,
            marginBottom: 6,
          }}
        >
          {label}
        </span>
      ) : null}
      <span
        style={{
          fontFamily: fonts.heading,
          fontSize,
          fontWeight: 800,
          lineHeight: 0.96,
          letterSpacing: -3,
          color: "#F7FAFF",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {prefix}
        {value}
        {suffix}
      </span>
    </div>
  );
};

export const ProgressRing: React.FC<{
  percent: number;
  size?: number;
  strokeWidth?: number;
  accent?: string;
  label?: string;
}> = ({ percent, size = 180, strokeWidth = 14, accent = "#22C55E", label }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const reveal = spring({ frame, fps, config: { damping: 18, stiffness: 140 } });
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - (clamped / 100) * reveal);

  return (
    <div style={{ position: "relative", width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={accent}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
        />
      </svg>
      <div style={{ position: "absolute", textAlign: "center" }}>
        <div style={{ fontFamily: fonts.heading, fontSize: size * 0.24, fontWeight: 800, color: "#F7FAFF" }}>
          {Math.round(clamped * reveal)}%
        </div>
        {label ? (
          <div style={{ fontFamily: fonts.body, fontSize: 16, fontWeight: 700, color: "#AEB8C8", marginTop: 2 }}>
            {label}
          </div>
        ) : null}
      </div>
    </div>
  );
};

export const BounceTitle: React.FC<{
  text: string;
  fontSize?: number;
  color?: string;
}> = ({ text, fontSize = 68, color = "#F7FAFF" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = text.trim().split(/\s+/).filter(Boolean);

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 14px", justifyContent: "center" }}>
      {words.map((word, index) => {
        const pop = spring({
          frame: Math.max(0, frame - index * 3),
          fps,
          config: { damping: 12, stiffness: 210, mass: 0.6 },
        });
        return (
          <span
            key={index}
            style={{
              display: "inline-block",
              fontFamily: fonts.heading,
              fontSize,
              fontWeight: 800,
              color,
              letterSpacing: -2,
              lineHeight: 1.02,
              opacity: interpolate(pop, [0, 0.4], [0, 1], { extrapolateRight: "clamp" }),
              transform: `translate3d(0, ${interpolate(pop, [0, 1], [28, 0])}px, 0) scale(${interpolate(pop, [0, 1], [0.85, 1])})`,
            }}
          >
            {word}
          </span>
        );
      })}
    </div>
  );
};
