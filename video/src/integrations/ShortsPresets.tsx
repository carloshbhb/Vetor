import React from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { fonts } from "../styles/fonts";
import { SHORTS_SAFE_ZONE } from "../utils/shorts-safe-zone";

const EXPO_OUT = Easing.bezier(0.16, 1, 0.3, 1);

/**
 * Top-N ranking card preset for vertical Shorts (respects YouTube Shorts safe margins).
 */
export const TopListScene: React.FC<{
  title: string;
  items: Array<{ rank: number; label: string; detail?: string }>;
  accent?: string;
}> = ({ title, items, accent = "#70C4FF" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const headerSpring = spring({ frame, fps, config: { damping: 18, stiffness: 160 } });

  return (
    <AbsoluteFill
      style={{
        background: "radial-gradient(ellipse at 50% 30%, #162238 0%, #080C14 100%)",
        padding: `${SHORTS_SAFE_ZONE.top}px ${1080 - SHORTS_SAFE_ZONE.right}px ${1920 - SHORTS_SAFE_ZONE.bottom}px ${SHORTS_SAFE_ZONE.left}px`,
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: 24,
      }}
    >
      <div
        style={{
          fontFamily: fonts.heading,
          fontSize: 56,
          fontWeight: 800,
          color: "#F7FAFF",
          letterSpacing: -2,
          lineHeight: 1.04,
          opacity: interpolate(headerSpring, [0, 1], [0, 1]),
          transform: `translate3d(0, ${interpolate(headerSpring, [0, 1], [24, 0])}px, 0)`,
        }}
      >
        {title}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {items.slice(0, 5).map((item, idx) => {
          const itemSpring = spring({
            frame: Math.max(0, frame - (idx + 1) * 6),
            fps,
            config: { damping: 16, stiffness: 165 },
          });
          return (
            <div
              key={item.rank}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 20,
                padding: "18px 24px",
                borderRadius: 22,
                background: "rgba(15, 22, 35, 0.65)",
                border: "1px solid rgba(255, 255, 255, 0.12)",
                opacity: interpolate(itemSpring, [0, 1], [0, 1]),
                transform: `translate3d(${interpolate(itemSpring, [0, 1], [-28, 0])}px, 0, 0)`,
              }}
            >
              <div
                style={{
                  minWidth: 52,
                  height: 52,
                  borderRadius: 16,
                  background: accent,
                  color: "#080C14",
                  fontFamily: fonts.heading,
                  fontSize: 28,
                  fontWeight: 900,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {item.rank}
              </div>
              <div>
                <div style={{ fontFamily: fonts.heading, fontSize: 30, fontWeight: 750, color: "#F7FAFF" }}>
                  {item.label}
                </div>
                {item.detail ? (
                  <div style={{ fontFamily: fonts.body, fontSize: 22, color: "#AEB8C8", marginTop: 2 }}>
                    {item.detail}
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/**
 * Editorial quote / takeaway spotlight for Shorts.
 */
export const QuoteSpotlightScene: React.FC<{
  quote: string;
  author?: string;
  accent?: string;
}> = ({ quote, author, accent = "#FFD43B" }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 14], [0, 1], { easing: EXPO_OUT, extrapolateRight: "clamp" });
  const y = interpolate(frame, [0, 18], [28, 0], { easing: EXPO_OUT, extrapolateRight: "clamp" });

  return (
    <AbsoluteFill
      style={{
        background: "radial-gradient(ellipse at 50% 45%, #162238 0%, #080C14 100%)",
        padding: `${SHORTS_SAFE_ZONE.top}px ${1080 - SHORTS_SAFE_ZONE.right}px ${1920 - SHORTS_SAFE_ZONE.bottom}px ${SHORTS_SAFE_ZONE.left}px`,
        boxSizing: "border-box",
        justifyContent: "center",
      }}
    >
      <div style={{ opacity, transform: `translate3d(0, ${y}px, 0)`, borderLeft: `5px solid ${accent}`, paddingLeft: 28 }}>
        <div
          style={{
            fontFamily: fonts.heading,
            fontSize: 52,
            fontWeight: 800,
            lineHeight: 1.12,
            letterSpacing: -1.6,
            color: "#F7FAFF",
          }}
        >
          “{quote}”
        </div>
        {author ? (
          <div style={{ marginTop: 20, fontFamily: fonts.body, fontSize: 26, fontWeight: 700, color: accent }}>
            {author}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
