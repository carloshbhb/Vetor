import React from "react";
import { useWindowedAudioData, visualizeAudio } from "@remotion/media-utils";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { resolveMediaSource } from "../utils/media-source";

type AudiogramWaveformProps = {
  audioSrc: string;
  barCount?: number;
  width?: number;
  height?: number;
  accent?: string;
};

/**
 * Windowed audio waveform visualizer powered by @remotion/media-utils
 * (pattern from remotion-dev/template-audiogram).
 */
export const AudiogramWaveform: React.FC<AudiogramWaveformProps> = ({
  audioSrc,
  barCount = 32,
  width = 760,
  height = 120,
  accent = "#70C4FF",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { audioData, dataOffsetInSeconds } = useWindowedAudioData({
    src: resolveMediaSource(audioSrc),
    frame,
    fps,
    windowInSeconds: 30,
  });

  if (!audioData) return null;

  const frequencies = visualizeAudio({
    fps,
    frame,
    audioData,
    numberOfSamples: barCount,
    dataOffsetInSeconds,
  });

  const gap = 8;
  const barWidth = Math.max(4, (width - gap * (barCount - 1)) / barCount);

  return (
    <div
      style={{
        width,
        height,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap,
      }}
    >
      {frequencies.map((amp, index) => {
        const barHeight = Math.max(10, Math.min(height, amp * height * 2.2));
        return (
          <div
            key={index}
            style={{
              width: barWidth,
              height: barHeight,
              borderRadius: 999,
              background: `linear-gradient(180deg, ${accent} 0%, #4285F4 100%)`,
              opacity: 0.45 + Math.min(0.55, amp * 1.6),
            }}
          />
        );
      })}
    </div>
  );
};
