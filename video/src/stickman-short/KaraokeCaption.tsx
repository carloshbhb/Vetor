import React from "react";
import {spring, useCurrentFrame, useVideoConfig} from "remotion";

export type KaraokeWord = {
  text: string;
  startFrame: number;
  endFrame: number;
};

type KaraokeCaptionProps = {
  words: KaraokeWord[];
  bottom?: number;
};

export const KaraokeCaption: React.FC<KaraokeCaptionProps> = ({words, bottom = 420}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <div
      style={{
        position: "absolute",
        left: 44,
        right: 44,
        bottom,
        zIndex: 50,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: "0 18px",
        fontFamily: "Arial, Helvetica, sans-serif",
        fontSize: 68,
        lineHeight: 1.04,
        fontWeight: 950,
        letterSpacing: -2,
        textAlign: "center",
        textTransform: "uppercase",
        color: "#FFFFFF",
        paintOrder: "stroke fill",
        WebkitTextStroke: "6px #000000",
        textShadow: "0 5px 0 #000000, 0 10px 18px rgba(0,0,0,.38)",
      }}
    >
      {words.map((word, index) => {
        const active = frame >= word.startFrame && frame < word.endFrame;
        const pulse = active
          ? spring({
              frame: Math.max(0, frame - word.startFrame),
              fps,
              config: {damping: 12, stiffness: 180, mass: 0.5},
            })
          : 0;
        return (
          <span
            key={word.text + "-" + index}
            style={{
              display: "inline-block",
              color: active ? "#1CE858" : "#FFFFFF",
              transform: "scale(" + (active ? 1 + pulse * 0.08 : 1) + ")",
              transformOrigin: "center bottom",
            }}
          >
            {word.text}
          </span>
        );
      })}
    </div>
  );
};
