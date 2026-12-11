import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";

export type RescueFormat = "wide" | "vertical";

export const WORLD_W = 1920;
export const WORLD_H = 1080;

export const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

/** Deterministic pseudo-random in [0, 1). */
export const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export const range = (frame: number, input: number[], output: number[]) =>
  interpolate(frame, input, output, {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

type CameraProps = {
  format: RescueFormat;
  focusX?: number;
  focusY?: number;
  zoom?: number;
  shake?: number;
  children: React.ReactNode;
};

/**
 * One 1920x1080 world, two cameras. The vertical cut is a real 9:16
 * vector camera move (pan/zoom) over the same staging, so it stays sharp.
 */
export const Camera: React.FC<CameraProps> = ({
  format,
  focusX = WORLD_W / 2,
  focusY = WORLD_H / 2,
  zoom = 1,
  shake = 0,
  children,
}) => {
  const frame = useCurrentFrame();
  const shakeX = shake ? Math.sin(frame * 1.7) * shake : 0;
  const shakeY = shake ? Math.cos(frame * 2.3) * shake : 0;

  const height = WORLD_H / zoom;
  const width = format === "wide" ? WORLD_W / zoom : (height * 9) / 16;
  const x = clamp(focusX - width / 2 + shakeX, 0, WORLD_W - width);
  const y = clamp(focusY - height / 2 + shakeY, 0, WORLD_H - height);

  return (
    <svg
      viewBox={`${x} ${y} ${width} ${height}`}
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      style={{ position: "absolute", inset: 0 }}
    >
      {children}
    </svg>
  );
};

const FAR_BUILDINGS = Array.from({ length: 22 }, (_, i) => ({
  x: i * 104 - 120,
  w: 76 + hash(i * 3.1) * 70,
  h: 200 + hash(i * 7.7) * 300,
  tone: 0.45 + hash(i * 5.3) * 0.25,
}));

const MID_BUILDINGS = Array.from({ length: 16 }, (_, i) => ({
  x: i * 150 - 160,
  w: 110 + hash(i * 9.1) * 80,
  h: 300 + hash(i * 4.7) * 330,
  tone: 0.7 + hash(i * 6.1) * 0.2,
}));

const NEAR_BUILDINGS = Array.from({ length: 10 }, (_, i) => ({
  x: i * 240 - 200,
  w: 190 + hash(i * 8.3) * 90,
  h: 420 + hash(i * 2.9) * 360,
  tone: 0.9 + hash(i * 12.7) * 0.1,
}));

const Windows: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  seed: number;
  rows: number;
  cols: number;
  color?: string;
}> = ({ x, y, w, h, seed, rows, cols, color = "#FDE68A" }) => (
  <g>
    {Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, c) => {
        const on = hash(seed * 97 + r * 13 + c * 7) > 0.62;
        if (!on) return null;
        const cw = (w - 18) / cols;
        const ch = (h - 18) / rows;
        return (
          <rect
            key={`${r}-${c}`}
            x={x + 9 + c * cw}
            y={y + 9 + r * ch}
            width={Math.max(3, cw - 7)}
            height={Math.max(4, ch - 9)}
            fill={color}
            opacity={0.18 + hash(seed + r * 3 + c * 11) * 0.5}
          />
        );
      }),
    )}
  </g>
);

export const CityBackdrop: React.FC<{
  frame: number;
  mode?: "street" | "alley" | "rooftop" | "dawn";
  warmth?: number;
  signs?: boolean;
}> = ({ frame, mode = "street", warmth = 0, signs = true }) => {
  const parallaxFar = (frame * 0.12) % 104;
  const parallaxMid = (frame * 0.28) % 150;
  const parallaxNear = (frame * 0.55) % 240;
  const dawn = mode === "dawn";

  return (
    <g>
      <defs>
        <linearGradient id="rescue-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={dawn ? "#2B1B4A" : "#04060F"} />
          <stop offset="42%" stopColor={dawn ? "#7C3A5A" : "#0A1226"} />
          <stop offset="72%" stopColor={dawn ? "#E07A4F" : "#14243F"} />
          <stop offset="100%" stopColor={dawn ? "#F6C177" : "#1B2A45"} />
        </linearGradient>
        <linearGradient id="rescue-ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={dawn ? "#2A2033" : "#111827"} />
          <stop offset="100%" stopColor={dawn ? "#120E1A" : "#05070D"} />
        </linearGradient>
        <linearGradient id="rescue-neon" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F472B6" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#F472B6" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="rescue-sun" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF7D6" stopOpacity="1" />
          <stop offset="45%" stopColor="#FBBF24" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#F97316" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width={WORLD_W} height={WORLD_H} fill="url(#rescue-sky)" />

      {/* Stars / haze */}
      {!dawn &&
        Array.from({ length: 40 }, (_, i) => (
          <circle
            key={i}
            cx={hash(i * 2.1) * WORLD_W}
            cy={hash(i * 3.7) * 420}
            r={1 + hash(i * 5.1) * 2}
            fill="#DBEAFE"
            opacity={0.15 + hash(i * 7.3) * 0.4}
          />
        ))}

      {dawn && (
        <>
          <circle cx={1320} cy={560} r={330} fill="url(#rescue-sun)" opacity={0.85} />
          <circle cx={1320} cy={560} r={90} fill="#FFF7D6" opacity={0.95} />
          <ellipse cx={1320} cy={610} rx={520} ry={90} fill="#FDBA74" opacity={0.18} />
        </>
      )}

      {/* Far skyline */}
      <g opacity={dawn ? 0.5 : 0.55}>
        {FAR_BUILDINGS.map((b, i) => (
          <g key={i} transform={`translate(${b.x - parallaxFar} 0)`}>
            <rect
              x={0}
              y={900 - b.h}
              width={b.w}
              height={b.h}
              fill="#0B1220"
              opacity={b.tone}
            />
            <Windows
              x={0}
              y={900 - b.h}
              w={b.w}
              h={b.h}
              seed={i + 2}
              rows={Math.max(3, Math.round(b.h / 46))}
              cols={Math.max(2, Math.round(b.w / 32))}
              color={dawn ? "#FDBA74" : "#93C5FD"}
            />
          </g>
        ))}
      </g>

      {/* Mid skyline */}
      <g opacity={dawn ? 0.75 : 0.9}>
        {MID_BUILDINGS.map((b, i) => (
          <g key={i} transform={`translate(${b.x - parallaxMid} 0)`}>
            <rect
              x={0}
              y={920 - b.h}
              width={b.w}
              height={b.h}
              fill="#0E1729"
              opacity={b.tone}
            />
            <Windows
              x={0}
              y={920 - b.h}
              w={b.w}
              h={b.h}
              seed={i + 40}
              rows={Math.max(4, Math.round(b.h / 52))}
              cols={Math.max(2, Math.round(b.w / 36))}
              color={dawn ? "#FDBA74" : "#FDE68A"}
            />
          </g>
        ))}
      </g>

      {/* Near buildings / storefronts */}
      <g opacity={0.96}>
        {NEAR_BUILDINGS.map((b, i) => (
          <g key={i} transform={`translate(${b.x - parallaxNear} 0)`}>
            <rect
              x={0}
              y={960 - b.h}
              width={b.w}
              height={b.h}
              fill="#070C16"
              opacity={b.tone}
            />
            <Windows
              x={0}
              y={960 - b.h}
              w={b.w}
              h={b.h}
              seed={i + 80}
              rows={Math.max(5, Math.round(b.h / 58))}
              cols={Math.max(2, Math.round(b.w / 44))}
              color={dawn ? "#FDBA74" : "#FCD34D"}
            />
            {/* Ground-floor neon storefront */}
            <rect x={10} y={840} width={b.w - 20} height={80} rx={8} fill="#0B1220" />
            <rect
              x={14}
              y={846}
              width={b.w - 28}
              height={68}
              rx={6}
              fill={i % 3 === 0 ? "#F472B6" : i % 3 === 1 ? "#22D3EE" : "#FDE047"}
              opacity={0.14}
            />
          </g>
        ))}
      </g>

      {/* Neon signs */}
      {signs && (
        <g fontFamily="Space Grotesk, Arial, sans-serif" fontWeight={700}>
          {[
            { x: 330, y: 520, text: "24H", color: "#F472B6" },
            { x: 1120, y: 430, text: "VETOR", color: "#22D3EE" },
            { x: 1510, y: 560, text: "OPEN", color: "#FDE047" },
          ].map((sign) => (
            <g key={sign.text} transform={`translate(${sign.x - parallaxMid} ${sign.y})`}>
              <rect
                x={-54}
                y={-34}
                width={108}
                height={68}
                rx={10}
                fill="#05070D"
                stroke={sign.color}
                strokeWidth={4}
                opacity={0.9}
              />
              <text
                x={0}
                y={10}
                textAnchor="middle"
                fontSize={30}
                fill={sign.color}
                opacity={0.95}
              >
                {sign.text}
              </text>
            </g>
          ))}
        </g>
      )}

      {/* Ground */}
      <rect y={900} width={WORLD_W} height={180} fill="url(#rescue-ground)" />
      <path d="M0 900 H1920" stroke="#26344F" strokeWidth={6} opacity={0.7} />

      {mode === "street" && (
        <g>
          {/* Wet asphalt reflections */}
          {Array.from({ length: 9 }, (_, i) => (
            <rect
              key={i}
              x={140 + i * 210}
              y={930}
              width={10}
              height={120}
              fill={i % 3 === 0 ? "#F472B6" : i % 3 === 1 ? "#22D3EE" : "#FDE047"}
              opacity={0.08}
              transform={`skewX(${i % 2 ? 10 : -8})`}
            />
          ))}
          {/* Crosswalk */}
          {Array.from({ length: 8 }, (_, i) => (
            <rect
              key={i}
              x={620 + i * 90}
              y={960}
              width={44}
              height={110}
              fill="#CBD5E1"
              opacity={0.12}
              transform="skewX(-18)"
            />
          ))}
          <ellipse cx={960} cy={1010} rx={620} ry={40} fill="#0EA5E9" opacity={0.06} />
        </g>
      )}

      {mode === "rooftop" && (
        <g>
          <rect y={880} width={WORLD_W} height={200} fill="#0A101C" />
          <path d="M0 880 H1920" stroke="#334155" strokeWidth={10} />
          {/* Gravel */}
          {Array.from({ length: 90 }, (_, i) => (
            <circle
              key={i}
              cx={hash(i * 3.3) * WORLD_W}
              cy={900 + hash(i * 5.9) * 160}
              r={1 + hash(i * 7.1) * 2.2}
              fill="#64748B"
              opacity={0.35}
            />
          ))}
          {/* Parapet */}
          <rect y={860} width={WORLD_W} height={26} fill="#1E293B" />
          {/* Water tank */}
          <g transform="translate(1500 640)">
            <rect x={-80} y={40} width={160} height={190} rx={16} fill="#111827" stroke="#334155" strokeWidth={6} />
            <path d="M-96 40 L0 -20 L96 40 Z" fill="#0B1220" stroke="#334155" strokeWidth={6} />
            <path d="M-80 90 H80 M-80 140 H80" stroke="#334155" strokeWidth={4} opacity={0.6} />
          </g>
          {/* AC unit */}
          <g transform="translate(420 780)">
            <rect x={0} y={0} width={180} height={100} rx={8} fill="#111827" stroke="#334155" strokeWidth={5} />
            <circle cx={60} cy={50} r={30} fill="none" stroke="#475569" strokeWidth={5} />
            <circle cx={140} cy={50} r={18} fill="none" stroke="#475569" strokeWidth={4} />
          </g>
        </g>
      )}

      {mode === "alley" && (
        <g>
          <rect y={880} width={WORLD_W} height={200} fill="#0B111D" />
          <path d="M0 880 H1920" stroke="#1E293B" strokeWidth={8} />
          {/* Left brick wall */}
          <rect x={0} y={0} width={430} height={900} fill="#111827" />
          <rect x={0} y={0} width={430} height={900} fill="#1F2937" opacity={0.4} />
          {Array.from({ length: 14 }, (_, r) => (
            <g key={r}>
              <path d={`M0 ${r * 66} H430`} stroke="#0B1220" strokeWidth={5} opacity={0.7} />
              {Array.from({ length: 5 }, (_, c) => (
                <path
                  key={c}
                  d={`M${(c * 96 + (r % 2) * 48) % 430} ${r * 66} V${(r + 1) * 66}`}
                  stroke="#0B1220"
                  strokeWidth={4}
                  opacity={0.55}
                />
              ))}
            </g>
          ))}
          {/* Right brick wall */}
          <rect x={1540} y={0} width={380} height={900} fill="#111827" />
          <rect x={1540} y={0} width={380} height={900} fill="#1F2937" opacity={0.35} />
          {Array.from({ length: 14 }, (_, r) => (
            <g key={r}>
              <path d={`M1540 ${r * 66} H1920`} stroke="#0B1220" strokeWidth={5} opacity={0.7} />
              {Array.from({ length: 4 }, (_, c) => (
                <path
                  key={c}
                  d={`M${1540 + ((c * 96 + (r % 2) * 48) % 380)} ${r * 66} V${(r + 1) * 66}`}
                  stroke="#0B1220"
                  strokeWidth={4}
                  opacity={0.55}
                />
              ))}
            </g>
          ))}
          {/* Warm window on the right wall */}
          <g transform="translate(1680 300)">
            <rect x={-70} y={-90} width={140} height={180} rx={6} fill="#F59E0B" opacity={0.18} />
            <rect x={-70} y={-90} width={140} height={180} rx={6} fill="none" stroke="#0B1220" strokeWidth={8} />
            <path d="M0 -90 V90 M-70 0 H70" stroke="#0B1220" strokeWidth={6} />
          </g>
          {/* Fire escape */}
          <g transform="translate(1300 250)" stroke="#1E293B" strokeWidth={6} opacity={0.8}>
            <path d="M0 0 H260 M0 0 V220 M260 0 V220" fill="none" />
            <path d="M0 70 H260 M0 140 H260" fill="none" />
          </g>
        </g>
      )}

      {/* Warm/cool grade hint */}
      <rect
        width={WORLD_W}
        height={WORLD_H}
        fill={dawn ? "#F59E0B" : "#0EA5E9"}
        opacity={dawn ? 0.04 + warmth * 0.08 : 0.035}
        style={{ mixBlendMode: "soft-light" }}
      />
    </g>
  );
};

export const Rain: React.FC<{ frame: number; count?: number; opacity?: number }> = ({
  frame,
  count = 90,
  opacity = 1,
}) => (
  <g opacity={0.5 * opacity}>
    {Array.from({ length: count }, (_, i) => {
      const speed = 20 + hash(i * 2.3) * 24;
      const x = (hash(i * 5.1) * WORLD_W + frame * 2.4) % WORLD_W;
      const y = (hash(i * 7.7) * (WORLD_H + 200) + frame * speed) % (WORLD_H + 200) - 100;
      const len = 16 + hash(i * 11.3) * 30;
      return (
        <line
          key={i}
          x1={x}
          y1={y}
          x2={x - 5}
          y2={y + len}
          stroke="#BAE6FD"
          strokeWidth={1.6}
          opacity={0.25 + hash(i * 13.1) * 0.45}
        />
      );
    })}
  </g>
);

export const Drone: React.FC<{
  x: number;
  y: number;
  frame: number;
  searchX: number;
  searchY: number;
  opacity?: number;
}> = ({ x, y, frame, searchX, searchY, opacity = 1 }) => {
  const tilt = Math.sin(frame * 0.08) * 4;
  return (
    <g opacity={opacity}>
      {/* Searchlight cone */}
      <path
        d={`M${x} ${y + 16} L${searchX - 190} ${searchY + 120} L${searchX + 190} ${searchY + 120} Z`}
        fill="#FDE68A"
        opacity={0.09}
      />
      <ellipse cx={searchX} cy={searchY + 100} rx={200} ry={60} fill="#FDE68A" opacity={0.12} />
      <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
        {/* Arms */}
        <path d="M-52 -6 L-110 -28 M52 -6 L110 -28 M-52 8 L-110 30 M52 8 L110 30" stroke="#0B1220" strokeWidth={9} strokeLinecap="round" />
        {/* Rotor blur */}
        {[-110, 110].map((rx, i) => (
          <g key={i}>
            <ellipse cx={rx} cy={i % 2 === 0 ? -30 : 30} rx={46} ry={8} fill="#94A3B8" opacity={0.22} />
            <ellipse cx={rx} cy={i % 2 === 0 ? -30 : 30} rx={26} ry={5} fill="#E2E8F0" opacity={0.28} />
          </g>
        ))}
        {/* Body */}
        <rect x={-44} y={-22} width={88} height={44} rx={16} fill="#0F172A" stroke="#334155" strokeWidth={5} />
        <circle cx={0} cy={0} r={12} fill="#1E293B" stroke="#64748B" strokeWidth={3} />
        <circle cx={-58} cy={0} r={5} fill="#EF4444" opacity={0.6 + 0.4 * Math.sin(frame * 0.5)} />
        <circle cx={58} cy={0} r={5} fill="#3B82F6" opacity={0.6 + 0.4 * Math.cos(frame * 0.5)} />
      </g>
    </g>
  );
};

type SilhouettePose = "run" | "push" | "carry" | "sit" | "stand" | "kneel" | "shield" | "lift";

const SilhouetteFigure: React.FC<{
  pose: SilhouettePose;
  frame: number;
  color: string;
  width: number;
  phase?: number;
}> = ({ pose, frame, color, width, phase = 0 }) => {
  const swing = Math.sin(frame * 0.45 + phase);
  const common = {
    fill: "none",
    stroke: color,
    strokeWidth: width,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  const head = <circle cx={0} cy={-230} r={34} fill={color} />;

  if (pose === "run") {
    return (
      <g>
        {head}
        <path d="M0 -196 L0 -30" {...common} />
        <path d={`M0 -30 L${52 + swing * 26} -2`} {...common} />
        <path d={`M${52 + swing * 26} -2 L${74 + swing * 34} 0`} {...common} />
        <path d={`M0 -30 L${-46 - swing * 22} -2`} {...common} />
        <path d={`M${-46 - swing * 22} -2 L${-76 - swing * 34} 0`} {...common} />
        <path d={`M0 -168 L${-54 - swing * 30} -120 L${-38 - swing * 44} -78`} {...common} />
        <path d={`M0 -168 L${54 + swing * 30} -120 L${38 + swing * 44} -78`} {...common} />
      </g>
    );
  }

  if (pose === "push") {
    return (
      <g transform="rotate(14 0 -30)">
        {head}
        <path d="M0 -196 L0 -30" {...common} />
        <path d="M0 -30 L-40 0" {...common} />
        <path d="M0 -30 L44 0" {...common} />
        <path d="M0 -168 L64 -196 L86 -244" {...common} />
        <path d="M0 -168 L46 -196 L58 -248" {...common} />
      </g>
    );
  }

  if (pose === "carry") {
    return (
      <g>
        {head}
        <path d="M0 -196 L0 -30" {...common} />
        <path d="M0 -30 L-34 0" {...common} />
        <path d="M0 -30 L34 0" {...common} />
        {/* Arms cradling the kid in front of the chest */}
        <path d="M0 -168 L-70 -148 L-146 -150" {...common} />
        <path d="M0 -168 L-58 -126 L-104 -122" {...common} />
        {/* Kid held horizontally, head toward the hero's hand */}
        <g transform="translate(-126 -150) rotate(-6) scale(0.82)">
          <circle cx={-44} cy={-2} r={26} fill={color} />
          <path d="M-18 0 L34 4" {...common} />
          <path d="M-2 2 L-18 32" {...common} />
          <path d="M6 2 L-4 30" {...common} />
          <path d="M34 4 L46 22 L52 34" {...common} />
          <path d="M34 4 L54 18 L58 30" {...common} />
        </g>
      </g>
    );
  }

  if (pose === "sit") {
    return (
      <g>
        {head}
        <path d="M0 -196 L0 -40" {...common} />
        <path d="M0 -40 L58 -44 L84 0" {...common} />
        <path d="M0 -40 L48 -36 L70 4" {...common} />
        <path d="M0 -168 L-44 -120 L-54 -78" {...common} />
        <path d="M0 -168 L-36 -116 L-48 -72" {...common} />
      </g>
    );
  }

  if (pose === "kneel") {
    return (
      <g transform="rotate(8 0 -40)">
        {head}
        <path d="M0 -196 L0 -44" {...common} />
        {/* Front leg planted, back knee on the ground */}
        <path d="M0 -44 L42 -26 L34 0" {...common} />
        <path d="M0 -44 L-38 0 L-82 2" {...common} />
        {/* Arms reaching down toward the kid */}
        <path d="M0 -168 L48 -124 L58 -28" {...common} />
        <path d="M0 -168 L30 -114 L44 -20" {...common} />
      </g>
    );
  }

  if (pose === "lift") {
    const lowHead = <circle cx={0} cy={-158} r={30} fill={color} />;
    return (
      <g transform="rotate(10 0 -40)">
        {lowHead}
        <path d="M0 -128 L0 -40" {...common} />
        <path d="M0 -40 L-54 -6 L-66 0" {...common} />
        <path d="M0 -40 L54 -6 L66 0" {...common} />
        {/* Both arms drive the pipe toward the beam on the right */}
        <path d="M0 -118 L62 -76 L96 -42" {...common} />
        <path d="M0 -118 L48 -70 L84 -34" {...common} />
      </g>
    );
  }

  if (pose === "shield") {
    return (
      <g>
        {head}
        <path d="M0 -196 L0 -30" {...common} />
        <path d="M0 -30 L-42 0" {...common} />
        <path d="M0 -30 L42 0" {...common} />
        <path d="M0 -168 L-92 -156 L-124 -168" {...common} />
        <path d="M0 -168 L92 -156 L124 -168" {...common} />
      </g>
    );
  }

  return (
    <g>
      {head}
      <path d="M0 -196 L0 -30" {...common} />
      <path d="M0 -30 L-30 0" {...common} />
      <path d="M0 -30 L30 0" {...common} />
      <path d="M0 -168 L-42 -96 L-46 -52" {...common} />
      <path d="M0 -168 L42 -96 L46 -52" {...common} />
    </g>
  );
};

export const HeroSilhouette: React.FC<{
  x: number;
  y: number;
  scale?: number;
  pose: SilhouettePose;
  color?: string;
  rim?: string;
  flip?: boolean;
  phase?: number;
}> = ({ x, y, scale = 2, pose, color = "#05070F", rim = "#F59E0B", flip = false, phase = 0 }) => {
  const frame = useCurrentFrame();
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`}>
      <g transform="translate(-5 -6)" opacity={0.65}>
        <SilhouetteFigure pose={pose} frame={frame} color={rim} width={28} phase={phase} />
      </g>
      <SilhouetteFigure pose={pose} frame={frame} color={color} width={20} phase={phase} />
    </g>
  );
};

export const KidStickman: React.FC<{
  x: number;
  y: number;
  scale?: number;
  trapped?: boolean;
  reach?: boolean;
  color?: string;
  rim?: string;
  locketGlow?: number;
  lying?: number;
  locket?: boolean;
}> = ({
  x,
  y,
  scale = 1.4,
  trapped = false,
  reach = false,
  color = "#2E4057",
  rim = "#FCD34D",
  locketGlow = 1,
  lying = 0,
  locket = true,
}) => {
  const frame = useCurrentFrame();
  const tremble = trapped ? Math.sin(frame * 0.7) * 1.5 : 0;
  const armY = reach ? -58 + Math.sin(frame * 0.1) * 3 : -24;
  const body = (fill: string) => (
    <g transform={`translate(${tremble} 0)`}>
      <circle cx={0} cy={-128} r={30} fill={fill} />
      <path d="M0 -98 L0 -8" stroke={fill} strokeWidth={15} strokeLinecap="round" />
      <path d={`M0 -78 L-30 ${armY}`} stroke={fill} strokeWidth={12} strokeLinecap="round" />
      <path d={`M0 -78 L30 ${armY}`} stroke={fill} strokeWidth={12} strokeLinecap="round" />
      {trapped ? (
        <>
          <path d="M0 -8 L-34 26 L-44 52" stroke={fill} strokeWidth={13} strokeLinecap="round" fill="none" />
          <path d="M0 -8 L30 26 L42 52" stroke={fill} strokeWidth={13} strokeLinecap="round" fill="none" />
        </>
      ) : (
        <>
          <path d="M0 -8 L-24 44" stroke={fill} strokeWidth={13} strokeLinecap="round" />
          <path d="M0 -8 L24 44" stroke={fill} strokeWidth={13} strokeLinecap="round" />
        </>
      )}
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g transform={`rotate(${-90 * lying})`}>
        <g transform="translate(-4 -3)" opacity={0.7}>
          <g transform="scale(1.03)">{body(rim)}</g>
        </g>
        {body(color)}
        {locket ? (
          <g transform="translate(0 -64)">
            <circle cx={0} cy={0} r={20} fill="#F59E0B" opacity={0.12 * locketGlow} />
            <circle cx={0} cy={0} r={10} fill="#FCD34D" stroke="#78350F" strokeWidth={3} />
            <circle cx={0} cy={0} r={4} fill="#FFF7D6" />
          </g>
        ) : null}
      </g>
    </g>
  );
};

export const Locket: React.FC<{ x: number; y: number; scale?: number; glow?: number }> = ({
  x,
  y,
  scale = 1,
  glow = 1,
}) => {
  const frame = useCurrentFrame();
  const pulse = 0.8 + Math.sin(frame * 0.12) * 0.2;
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <circle cx={0} cy={0} r={90 * pulse} fill="#F59E0B" opacity={0.08 * glow} />
      <circle cx={0} cy={0} r={46 * pulse} fill="#FBBF24" opacity={0.14 * glow} />
      <circle cx={0} cy={0} r={16} fill="#FCD34D" stroke="#78350F" strokeWidth={4} />
      <circle cx={0} cy={0} r={6} fill="#FFF7D6" />
    </g>
  );
};

const poly = (points: string) => points;

export const RubblePile: React.FC<{ x: number; y: number; scale?: number; frame: number }> = ({
  x,
  y,
  scale = 1,
  frame,
}) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <path
      d={poly("-260 40 -210 -50 -120 -30 -70 -90 20 -60 90 -110 180 -50 240 20 200 60")}
      fill="#1E293B"
      stroke="#0B1220"
      strokeWidth={6}
    />
    <path
      d={poly("-230 40 -190 -20 -120 0 -80 -50 10 -20 80 -60 160 -10 210 40")}
      fill="#334155"
      opacity={0.75}
    />
    <path d="M-180 -10 L-120 30 M-40 -30 L20 20 M120 -40 L170 20" stroke="#475569" strokeWidth={7} opacity={0.7} />
    {/* Rebar */}
    <path d="M-210 -30 Q-170 -80 -120 -40 T-30 -60" fill="none" stroke="#7C2D12" strokeWidth={5} opacity={0.8} />
    <path d="M80 -70 Q130 -120 190 -70" fill="none" stroke="#7C2D12" strokeWidth={5} opacity={0.8} />
    {/* Dust motes */}
    {Array.from({ length: 24 }, (_, i) => {
      const dx = -240 + hash(i * 3.1) * 480;
      const dy = -120 + ((hash(i * 5.7) * 180 + frame * (0.3 + hash(i) * 0.6)) % 180);
      return (
        <circle
          key={i}
          cx={dx + Math.sin(frame * 0.03 + i) * 10}
          cy={dy}
          r={1.5 + hash(i * 7.3) * 2.5}
          fill="#E2E8F0"
          opacity={0.18 + hash(i * 9.1) * 0.3}
        />
      );
    })}
  </g>
);

export const Beam: React.FC<{
  x: number;
  y: number;
  angle?: number;
  lift?: number;
  width?: number;
  height?: number;
}> = ({ x, y, angle = -8, lift = 0, width = 560, height = 110 }) => (
  <g transform={`translate(${x} ${y - lift}) rotate(${angle})`}>
    <rect
      x={-width / 2}
      y={-height / 2}
      width={width}
      height={height}
      rx={8}
      fill="#334155"
      stroke="#0B1220"
      strokeWidth={8}
    />
    <rect
      x={-width / 2 + 8}
      y={-height / 2 + 8}
      width={width - 16}
      height={height - 26}
      rx={5}
      fill="#475569"
      opacity={0.55}
    />
    <path
      d={`M${-width / 2 + 40} ${-height / 2 + 20} l30 24 l-18 26 l34 20 M${width / 2 - 80} ${-height / 2 + 10} l-26 30 l20 24`}
      stroke="#0B1220"
      strokeWidth={5}
      opacity={0.7}
      fill="none"
    />
    {/* Rebar sticking out */}
    <path
      d={`M${width / 2 - 10} -10 q40 -20 64 -4`}
      stroke="#7C2D12"
      strokeWidth={6}
      fill="none"
      opacity={0.9}
    />
  </g>
);

export const Dust: React.FC<{
  frame: number;
  x: number;
  y: number;
  count?: number;
  spread?: number;
  color?: string;
}> = ({ frame, x, y, count = 36, spread = 260, color = "#E2E8F0" }) => (
  <g>
    {Array.from({ length: count }, (_, i) => {
      const dx = (hash(i * 3.7) - 0.5) * spread;
      const dy = (hash(i * 7.9) - 0.5) * spread * 0.6;
      const drift = (frame * (0.4 + hash(i * 5.1) * 1.2)) % 160;
      return (
        <circle
          key={i}
          cx={x + dx + Math.sin(frame * 0.04 + i) * 12}
          cy={y + dy - drift}
          r={1.5 + hash(i * 11.3) * 3}
          fill={color}
          opacity={0.15 + hash(i * 13.1) * 0.35}
        />
      );
    })}
  </g>
);

export const FilmGrade: React.FC<{ format: RescueFormat }> = ({ format }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none", zIndex: 90 }}>
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 38%, rgba(0,0,0,0.42) 78%, rgba(0,0,0,0.72) 100%)",
        }}
      />
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(8,20,45,0.16) 0%, rgba(0,0,0,0) 35%, rgba(255,140,60,0.04) 100%)",
          mixBlendMode: "soft-light",
        }}
      />
      <svg
        width="100%"
        height="100%"
        style={{
          position: "absolute",
          inset: 0,
          opacity: 0.075,
          mixBlendMode: "overlay",
          transform: `translate(${-(frame * 17) % 220}px, ${-(frame * 23) % 220}px)`,
        }}
      >
        <filter id="rescue-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect x={-220} y={-220} width="140%" height="140%" filter="url(#rescue-grain)" />
      </svg>
      {/* Tiny gate weave, stronger on the vertical crop */}
      <AbsoluteFill
        style={{
          border: format === "vertical" ? "1px solid rgba(255,255,255,0.02)" : undefined,
        }}
      />
    </AbsoluteFill>
  );
};

export const HUD: React.FC<{ format: RescueFormat; time: string; label?: string }> = ({
  format,
  time,
  label = "CIDADE",
}) => {
  const frame = useCurrentFrame();
  const blink = 0.55 + 0.45 * Math.sin(frame * 0.18);
  return (
    <div
      style={{
        position: "absolute",
        top: format === "wide" ? 36 : 110,
        left: format === "wide" ? 48 : 36,
        zIndex: 80,
        display: "flex",
        alignItems: "center",
        gap: 12,
        fontFamily: "Space Grotesk, Arial, sans-serif",
        fontSize: format === "wide" ? 20 : 24,
        letterSpacing: 3,
        color: "rgba(226,232,240,0.72)",
        textTransform: "uppercase",
      }}
    >
      <span
        style={{
          width: 9,
          height: 9,
          borderRadius: 99,
          background: "#EF4444",
          opacity: blink,
          boxShadow: "0 0 12px rgba(239,68,68,0.8)",
        }}
      />
      <span>{time}</span>
      <span style={{ opacity: 0.5 }}>/</span>
      <span style={{ opacity: 0.6 }}>{label}</span>
    </div>
  );
};
