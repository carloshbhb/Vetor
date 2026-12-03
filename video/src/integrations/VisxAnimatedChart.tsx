import React from "react";
import { Group } from "@visx/group";
import { scaleBand, scaleLinear } from "@visx/scale";
import { Bar } from "@visx/shape";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { fonts } from "../styles/fonts";

export type VisxBarDatum = {
  label: string;
  value: number;
  color?: string;
};

type VisxAnimatedChartProps = {
  data: VisxBarDatum[];
  width?: number;
  height?: number;
  maxValue?: number;
  accent?: string;
  title?: string;
};

/**
 * Animated SVG bar chart built with @visx/group, @visx/scale, and @visx/shape.
 * All bar heights and labels are driven purely by Remotion spring() per frame.
 */
export const VisxAnimatedChart: React.FC<VisxAnimatedChartProps> = ({
  data,
  width = 820,
  height = 420,
  maxValue,
  accent = "#4285F4",
  title,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const margin = { top: title ? 56 : 24, right: 24, bottom: 54, left: 24 };
  const innerWidth = Math.max(100, width - margin.left - margin.right);
  const innerHeight = Math.max(100, height - margin.top - margin.bottom);
  const peak = maxValue ?? Math.max(1, ...data.map((d) => d.value));

  const xScale = scaleBand<string>({
    range: [0, innerWidth],
    domain: data.map((d) => d.label),
    padding: 0.32,
  });

  const yScale = scaleLinear<number>({
    range: [innerHeight, 0],
    domain: [0, peak],
  });

  return (
    <div
      style={{
        width,
        padding: "20px 24px",
        borderRadius: 28,
        background: "rgba(15, 22, 35, 0.62)",
        backdropFilter: "blur(14px)",
        border: "1px solid rgba(255, 255, 255, 0.12)",
        boxShadow: "0 24px 64px rgba(0, 0, 0, 0.45)",
      }}
    >
      {title ? (
        <div
          style={{
            fontFamily: fonts.heading,
            fontSize: 28,
            fontWeight: 800,
            color: "#F7FAFF",
            marginBottom: 8,
            letterSpacing: -0.6,
          }}
        >
          {title}
        </div>
      ) : null}
      <svg width={width} height={height} style={{ overflow: "visible" }}>
        <Group left={margin.left} top={margin.top}>
          {data.map((d, index) => {
            const grow = spring({
              frame: Math.max(0, frame - index * 5),
              fps,
              config: { damping: 16, stiffness: 150, mass: 0.75 },
            });
            const barWidth = xScale.bandwidth();
            const targetHeight = innerHeight - (yScale(d.value) ?? innerHeight);
            const barHeight = Math.max(0, targetHeight * grow);
            const barX = xScale(d.label) ?? 0;
            const barY = innerHeight - barHeight;
            const fill = d.color || accent;
            const labelOpacity = interpolate(grow, [0.35, 0.9], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });

            return (
              <g key={d.label}>
                <Bar
                  x={barX}
                  y={barY}
                  width={barWidth}
                  height={barHeight}
                  rx={12}
                  fill={fill}
                />
                <text
                  x={barX + barWidth / 2}
                  y={barY - 12}
                  textAnchor="middle"
                  fill="#F7FAFF"
                  fontFamily={fonts.heading}
                  fontSize={24}
                  fontWeight={800}
                  opacity={labelOpacity}
                >
                  {(d.value * grow).toFixed(1)}
                </text>
                <text
                  x={barX + barWidth / 2}
                  y={innerHeight + 32}
                  textAnchor="middle"
                  fill="#AEB8C8"
                  fontFamily={fonts.body}
                  fontSize={20}
                  fontWeight={600}
                >
                  {d.label}
                </text>
              </g>
            );
          })}
        </Group>
      </svg>
    </div>
  );
};
