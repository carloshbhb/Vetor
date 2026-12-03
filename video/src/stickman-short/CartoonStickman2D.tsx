import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { KaraokeWord } from "./KaraokeCaption";

export type StickmanPose =
  | "sit_typing"
  | "standing_bag"
  | "walking_tired"
  | "running"
  | "lying_bed"
  | "subscribe_jump"
  | "subscribe_thumbs_up";

export type StickmanExpression = "tired" | "relieved" | "exhausted" | "happy" | "scared";
export type MouthShape = "rest" | "A" | "E" | "O" | "M" | "sigh";

type CartoonStickman2DProps = {
  pose: StickmanPose;
  expression?: StickmanExpression;
  /** Words active in the current scene (local frame coordinates) for automatic lip-sync. */
  activeWords?: KaraokeWord[];
  /** Force a specific mouth shape when not speaking. */
  mouth?: MouthShape;
  hasBriefcase?: boolean;
  hasWorkClothes?: boolean;
  x?: number;
  y?: number;
  scale?: number;
  flipX?: boolean;
};

const INK = "#161B22";
const SKIN = "#FFFFFF";
const SKIN_SHADOW = "#DCE4EE";
const SHIRT = "#3B82C4";
const SHIRT_SHADOW = "#265E96";
const PANTS = "#1E293B";
const PANTS_SHADOW = "#0F172A";

function resolveMouthShape(
  frame: number,
  activeWords: KaraokeWord[] | undefined,
  fallback: MouthShape,
): MouthShape {
  if (!activeWords || activeWords.length === 0) return fallback;
  const word = activeWords.find((w) => frame >= w.startFrame && frame < w.endFrame);
  if (!word) return fallback;
  const elapsed = frame - word.startFrame;
  const cycle: MouthShape[] = ["A", "O", "E", "M", "A", "E"];
  return cycle[Math.floor(elapsed / 3) % cycle.length];
}

const Briefcase: React.FC<{ x: number; y: number; rotate?: number }> = ({ x, y, rotate = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
    <path
      d="M-24 -12 C-24 -32 24 -32 24 -12"
      fill="none"
      stroke={INK}
      strokeWidth="8"
      strokeLinecap="round"
    />
    <rect x="-54" y="-12" width="108" height="74" rx="12" fill="#334155" stroke={INK} strokeWidth="7" />
    <path d="M-54 -2 Q0 24 54 -2 V-12 H-54 Z" fill="#475569" stroke={INK} strokeWidth="6" />
    <rect x="-10" y="10" width="20" height="14" rx="4" fill="#CBD5E1" stroke={INK} strokeWidth="4" />
  </g>
);

const Head2D: React.FC<{
  expression: StickmanExpression;
  mouth: MouthShape;
  isBlinking: boolean;
  tilt?: number;
}> = ({ expression, mouth, isBlinking, tilt = 0 }) => {
  const tired = expression === "tired" || expression === "exhausted";
  const relieved = expression === "relieved";
  const happy = expression === "happy";
  const scared = expression === "scared";

  return (
    <g transform={`rotate(${tilt})`}>
      {/* Base head + cel-shaded crescent */}
      <circle cx="0" cy="0" r="76" fill={SKIN} stroke={INK} strokeWidth="7" />
      <path
        d="M-64 38 A76 76 0 0 0 64 38 A72 60 0 0 1 -64 38 Z"
        fill={SKIN_SHADOW}
        opacity="0.75"
      />

      {/* Eyebrows */}
      {scared ? (
        <>
          <path d="M-42 -36 Q-26 -56 -8 -42" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
          <path d="M8 -42 Q26 -56 42 -36" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
        </>
      ) : happy ? (
        <>
          <path d="M-38 -36 Q-22 -48 -8 -36" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
          <path d="M8 -36 Q22 -48 38 -36" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M-40 -26 L-10 -34" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
          <path d="M10 -34 L40 -26" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
        </>
      )}

      {/* Eyes */}
      {isBlinking || relieved ? (
        <>
          <path d="M-38 -10 Q-22 -2 -8 -10" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
          <path d="M8 -10 Q22 -2 38 -10" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse cx="-22" cy="-12" rx={scared ? 18 : 15} ry={scared ? 22 : 18} fill="#FFFFFF" stroke={INK} strokeWidth="4.5" />
          <ellipse cx="22" cy="-12" rx={scared ? 18 : 15} ry={scared ? 22 : 18} fill="#FFFFFF" stroke={INK} strokeWidth="4.5" />
          <circle cx={scared ? -28 : -19} cy={scared ? -8 : -10} r={scared ? 4 : 4.5} fill={INK} />
          <circle cx={scared ? 16 : 25} cy={scared ? -8 : -10} r={scared ? 4 : 4.5} fill={INK} />
          {tired ? (
            <>
              {/* Heavy eyelids + under-eye bags */}
              <path d="M-37 -14 H-7 A15 16 0 0 0 -37 -14 Z" fill={SKIN_SHADOW} stroke={INK} strokeWidth="4" />
              <path d="M7 -14 H37 A15 16 0 0 0 7 -14 Z" fill={SKIN_SHADOW} stroke={INK} strokeWidth="4" />
              <path d="M-33 12 Q-22 19 -11 12" fill="none" stroke="#94A3B8" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M11 12 Q22 19 33 12" fill="none" stroke="#94A3B8" strokeWidth="3.5" strokeLinecap="round" />
            </>
          ) : null}
          {scared ? (
            <>
              <path d="M-34 16 Q-24 22 -14 16" fill="none" stroke="#94A3B8" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M14 16 Q24 22 34 16" fill="none" stroke="#94A3B8" strokeWidth="3.5" strokeLinecap="round" />
            </>
          ) : null}
        </>
      )}

      {/* Mouth / Lip-Sync Visemes */}
      {mouth === "rest" && (
        scared ? (
          <g>
            <ellipse cx="0" cy="33" rx="20" ry="16" fill="#7F1D1D" stroke={INK} strokeWidth="4.5" />
            <path d="M-14 24 H14 V30 H-14 Z" fill="#FFFFFF" />
            <ellipse cx="0" cy="43" rx="8" ry="4" fill="#FB7185" />
          </g>
        ) : happy ? (
          <path d="M-26 24 Q0 46 26 24" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
        ) : (
          <path d="M-20 34 Q0 24 20 34" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
        )
      )}
      {mouth === "M" && (
        <path d="M-18 30 H18" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      )}
      {mouth === "A" && (
        <g>
          <path d="M-24 24 Q0 18 24 24 Q22 50 0 50 Q-22 50 -24 24 Z" fill="#7F1D1D" stroke={INK} strokeWidth="4.5" />
          <path d="M-14 24 H14 V30 H-14 Z" fill="#FFFFFF" />
          <ellipse cx="0" cy="43" rx="11" ry="5" fill="#FB7185" />
        </g>
      )}
      {mouth === "E" && (
        <g>
          <rect x="-24" y="24" width="48" height="18" rx="9" fill="#7F1D1D" stroke={INK} strokeWidth="4.5" />
          <rect x="-18" y="25" width="36" height="6" rx="2" fill="#FFFFFF" />
        </g>
      )}
      {mouth === "O" && (
        <ellipse cx="0" cy="34" rx="14" ry="17" fill="#7F1D1D" stroke={INK} strokeWidth="4.5" />
      )}
      {mouth === "sigh" && (
        <ellipse cx="0" cy="33" rx="18" ry="11" fill="#7F1D1D" stroke={INK} strokeWidth="4.5" />
      )}

      {/* Cold sweat */}
      {scared ? (
        <g>
          <path d="M64 -52 C64 -64 72 -72 72 -84 C72 -72 80 -64 80 -52 A8 8 0 0 1 64 -52 Z" fill="#7DD3FC" stroke={INK} strokeWidth="3.5" />
          <path d="M-80 -34 C-80 -44 -74 -50 -74 -60 C-74 -50 -68 -44 -68 -34 A6 6 0 0 1 -80 -34 Z" fill="#7DD3FC" stroke={INK} strokeWidth="3" />
        </g>
      ) : null}
    </g>
  );
};

export const CartoonStickman2D: React.FC<CartoonStickman2DProps> = ({
  pose,
  expression = "tired",
  activeWords,
  mouth: forcedMouth = "rest",
  hasBriefcase = false,
  hasWorkClothes = true,
  x = 540,
  y = 1100,
  scale = 1,
  flipX = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const blinkCycle = frame % 90;
  const isBlinking = blinkCycle >= 85;
  const mouth = resolveMouthShape(frame, activeWords, forcedMouth);

  const breathe = Math.sin(frame * 0.1) * 2.5;
  const isRunning = pose === "running";
  const walkCycle = Math.sin(frame * (isRunning ? 0.58 : 0.24));
  const typingL = Math.sin(frame * 0.75) * 8;
  const typingR = Math.cos(frame * 0.75) * 8;

  const jumpSpring = spring({
    frame,
    fps,
    config: { damping: 9, stiffness: 190, mass: 0.65 },
  });
  const jumpOffsetY = pose === "subscribe_jump" ? interpolate(jumpSpring, [0, 1], [-120, 0]) : 0;

  const isLying = pose === "lying_bed";
  const legStride = pose === "walking_tired" ? walkCycle * 26 : isRunning ? walkCycle * 44 : 0;
  const armSwing = pose === "walking_tired" ? walkCycle * 18 : isRunning ? walkCycle * 32 : 0;
  const headTilt =
    pose === "sit_typing"
      ? 7 + Math.sin(frame * 0.08) * 2
      : pose === "walking_tired"
        ? 10 + Math.abs(walkCycle) * 3
        : isRunning
          ? -5 + Math.abs(walkCycle) * 2
          : 0;

  const shirtFill = hasWorkClothes ? SHIRT : "#FFFFFF";
  const shirtShadow = hasWorkClothes ? SHIRT_SHADOW : SKIN_SHADOW;

  return (
    <g
      transform={`translate(${x} ${y + jumpOffsetY}) scale(${flipX ? -scale : scale} ${scale})${
        isLying ? " rotate(-90)" : isRunning ? " rotate(12 0 85)" : ""
      }`}
    >
      {/* Legs */}
      {pose === "sit_typing" ? (
        <g>
          <path d="M-12 85 L-72 95 L-84 195" fill="none" stroke={PANTS} strokeWidth="26" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12 85 L-56 98 L-68 198" fill="none" stroke={PANTS_SHADOW} strokeWidth="26" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="-92" cy="202" rx="22" ry="11" fill={INK} />
          <ellipse cx="-74" cy="205" rx="22" ry="11" fill={INK} />
        </g>
      ) : isRunning ? (
        <g>
          {/* Back leg */}
          <path
            d={`M-10 85 L${-30 - legStride * 0.5} 145 L${-16 - legStride} 208`}
            fill="none"
            stroke={PANTS_SHADOW}
            strokeWidth="22"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <ellipse cx={-20 - legStride} cy="213" rx="24" ry="10" fill={INK} />
          {/* Front leg */}
          <path
            d={`M12 85 L${30 + legStride * 0.5} 145 L${46 + legStride} 208`}
            fill="none"
            stroke={PANTS}
            strokeWidth="22"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <ellipse cx={42 + legStride} cy="213" rx="24" ry="10" fill={INK} />
        </g>
      ) : (
        <g>
          {/* Back leg */}
          <path
            d={`M-10 85 L${-18 - legStride * 0.5} 150 L${-20 - legStride} 215`}
            fill="none"
            stroke={PANTS_SHADOW}
            strokeWidth="22"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <ellipse cx={-24 - legStride} cy="220" rx="22" ry="10" fill={INK} />
          {/* Front leg */}
          <path
            d={`M12 85 L${18 + legStride * 0.5} 150 L${20 + legStride} 215`}
            fill="none"
            stroke={PANTS}
            strokeWidth="22"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <ellipse cx={16 + legStride} cy="220" rx="22" ry="10" fill={INK} />
        </g>
      )}

      {/* Torso with cel-shaded shirt */}
      {hasWorkClothes ? (
        <g transform={`translate(0 ${breathe})`}>
          <path
            d="M-34 -14 Q0 -26 34 -14 L38 88 Q0 96 -38 88 Z"
            fill={shirtFill}
            stroke={INK}
            strokeWidth="7"
            strokeLinejoin="round"
          />
          <path d="M-34 -10 L-10 88 L-36 86 Z" fill={shirtShadow} opacity="0.7" />
          {/* Collar */}
          <path d="M-18 -18 L0 4 L18 -18" fill="none" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
        </g>
      ) : (
        <path d="M0 -18 V88" stroke={INK} strokeWidth="14" strokeLinecap="round" />
      )}

      {/* Arms + Hand Variants */}
      {pose === "sit_typing" ? (
        <g transform={`translate(0 ${breathe})`}>
          <path
            d={`M-28 2 L-64 42 L${-110 + typingL} 48`}
            fill="none"
            stroke={INK}
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx={-114 + typingL} cy="48" r="11" fill={SKIN} stroke={INK} strokeWidth="5" />
          <path
            d={`M26 2 L-38 44 L${-88 + typingR} 52`}
            fill="none"
            stroke={INK}
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx={-92 + typingR} cy="52" r="11" fill={SKIN} stroke={INK} strokeWidth="5" />
        </g>
      ) : pose === "subscribe_thumbs_up" ? (
        <g transform={`translate(0 ${breathe})`}>
          <path d="M-24 0 L-58 46 L-52 88" fill="none" stroke={INK} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="-52" cy="92" r="12" fill={SKIN} stroke={INK} strokeWidth="5" />
          {/* Raised thumbs-up arm */}
          <path d="M24 0 L72 22 L92 -28" fill="none" stroke={INK} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
          <g transform="translate(94 -40)">
            <rect x="-14" y="-12" width="28" height="28" rx="8" fill={SKIN} stroke={INK} strokeWidth="5" />
            <path d="M-4 -12 V-30 C-4 -36 6 -36 6 -30 V-12" fill={SKIN} stroke={INK} strokeWidth="5" strokeLinecap="round" />
          </g>
        </g>
      ) : isRunning ? (
        <g transform={`translate(0 ${breathe})`}>
          <path
            d={`M-28 0 L${-52 - armSwing * 0.25} 34 L${-34 - armSwing} 64`}
            fill="none"
            stroke={INK}
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx={-34 - armSwing} cy="68" r="12" fill={SKIN} stroke={INK} strokeWidth="5" />
          <path
            d={`M28 0 L${52 + armSwing * 0.25} 34 L${34 + armSwing} 64`}
            fill="none"
            stroke={INK}
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx={34 + armSwing} cy="68" r="12" fill={SKIN} stroke={INK} strokeWidth="5" />
          {hasBriefcase ? <Briefcase x={34 + armSwing} y={100} rotate={armSwing * 0.3} /> : null}
        </g>
      ) : (
        <g transform={`translate(0 ${breathe})`}>
          <path
            d={`M-28 0 L${-40 - armSwing} 52 L${-36 - armSwing} 96`}
            fill="none"
            stroke={INK}
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx={-36 - armSwing} cy="100" r="12" fill={SKIN} stroke={INK} strokeWidth="5" />
          <path
            d={`M28 0 L${42 + armSwing * 0.4} 52 L${38 + armSwing * 0.4} 96`}
            fill="none"
            stroke={INK}
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx={38 + armSwing * 0.4} cy="100" r="12" fill={SKIN} stroke={INK} strokeWidth="5" />
          {hasBriefcase ? <Briefcase x={42 + armSwing * 0.4} y={132} rotate={armSwing * 0.25} /> : null}
        </g>
      )}

      {/* Head */}
      <g transform={`translate(0 ${-76 + breathe})`}>
        <Head2D expression={expression} mouth={mouth} isBlinking={isBlinking} tilt={headTilt} />
      </g>
    </g>
  );
};
