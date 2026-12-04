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

export type StickmanExpression = "tired" | "relieved" | "exhausted" | "happy" | "panicked" | "scared";
export type MouthShape = "rest" | "A" | "E" | "O" | "M" | "sigh";
export type FacingDirection = "front" | "profile-right" | "profile-left";

type CartoonStickman2DProps = {
  pose: StickmanPose;
  expression?: StickmanExpression;
  facing?: FacingDirection;
  activeWords?: KaraokeWord[];
  mouth?: MouthShape;
  hasBriefcase?: boolean;
  hasWorkClothes?: boolean;
  sweat?: boolean;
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
    <path d="M-24 -12 C-24 -32 24 -32 24 -12" fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" />
    <rect x="-54" y="-12" width="108" height="74" rx="12" fill="#334155" stroke={INK} strokeWidth="7" />
    <path d="M-54 -2 Q0 24 54 -2 V-12 H-54 Z" fill="#475569" stroke={INK} strokeWidth="6" />
    <rect x="-10" y="10" width="20" height="14" rx="4" fill="#CBD5E1" stroke={INK} strokeWidth="4" />
  </g>
);

/** Proportional cartoon thumbs-up hand (folded fingers + thumb + wrist cuff). */
const ThumbsUpHand: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    {/* Palm / folded fingers */}
    <rect x="-16" y="-8" width="34" height="34" rx="10" fill={SKIN} stroke={INK} strokeWidth="5.5" />
    <path d="M-6 2 H14 M-6 12 H14" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
    {/* Thumb */}
    <path
      d="M-6 -8 C-10 -28 8 -34 10 -16 L10 -6"
      fill={SKIN}
      stroke={INK}
      strokeWidth="5.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </g>
);

const Head2D: React.FC<{
  expression: StickmanExpression;
  mouth: MouthShape;
  isBlinking: boolean;
  facing: FacingDirection;
  sweat: boolean;
  tilt?: number;
}> = ({ expression, mouth, isBlinking, facing, sweat, tilt = 0 }) => {
  const tired = expression === "tired" || expression === "exhausted";
  const relieved = expression === "relieved";
  const happy = expression === "happy";
  const panicked = expression === "panicked" || expression === "scared";
  // Shift facial features horizontally for 3/4 profile acting.
  const featureOffsetX = facing === "profile-right" ? 18 : facing === "profile-left" ? -18 : 0;

  return (
    <g transform={`rotate(${tilt})`}>
      <circle cx="0" cy="0" r="76" fill={SKIN} stroke={INK} strokeWidth="7" />
      <path d="M-64 38 A76 76 0 0 0 64 38 A72 60 0 0 1 -64 38 Z" fill={SKIN_SHADOW} opacity="0.75" />

      <g transform={`translate(${featureOffsetX} 0)`}>
        {/* Eyebrows */}
        {happy ? (
          <>
            <path d="M-36 -36 Q-22 -48 -8 -36" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
            <path d="M8 -36 Q22 -48 36 -36" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
          </>
        ) : panicked ? (
          <>
            <path d="M-40 -38 Q-22 -52 -6 -40" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
            <path d="M6 -40 Q22 -52 40 -38" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
          </>
        ) : (
          <>
            <path d="M-38 -26 L-10 -34" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
            <path d="M10 -34 L38 -26" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
          </>
        )}

        {/* Eyes */}
        {isBlinking || relieved ? (
          <>
            <path d="M-36 -10 Q-22 -2 -8 -10" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
            <path d="M8 -10 Q22 -2 36 -10" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
          </>
        ) : (
          <>
            <ellipse cx="-20" cy="-12" rx="14" ry={panicked ? 20 : 17} fill="#FFFFFF" stroke={INK} strokeWidth="4.5" />
            <ellipse cx="20" cy="-12" rx="14" ry={panicked ? 20 : 17} fill="#FFFFFF" stroke={INK} strokeWidth="4.5" />
            <circle cx={-18 + featureOffsetX * 0.2} cy="-10" r={panicked ? 3.5 : 4.5} fill={INK} />
            <circle cx={22 + featureOffsetX * 0.2} cy="-10" r={panicked ? 3.5 : 4.5} fill={INK} />
            {tired ? (
              <>
                <path d="M-34 -14 H-6 A14 15 0 0 0 -34 -14 Z" fill={SKIN_SHADOW} stroke={INK} strokeWidth="4" />
                <path d="M6 -14 H34 A14 15 0 0 0 6 -14 Z" fill={SKIN_SHADOW} stroke={INK} strokeWidth="4" />
                <path d="M-30 12 Q-20 19 -10 12" fill="none" stroke="#94A3B8" strokeWidth="3.5" strokeLinecap="round" />
                <path d="M10 12 Q20 19 30 12" fill="none" stroke="#94A3B8" strokeWidth="3.5" strokeLinecap="round" />
              </>
            ) : null}
            {panicked ? (
              <>
                <path d="M-34 16 Q-24 22 -14 16" fill="none" stroke="#94A3B8" strokeWidth="3.5" strokeLinecap="round" />
                <path d="M14 16 Q24 22 34 16" fill="none" stroke="#94A3B8" strokeWidth="3.5" strokeLinecap="round" />
              </>
            ) : null}
          </>
        )}

        {/* Mouth */}
        {mouth === "rest" &&
          (panicked ? (
            <g>
              <ellipse cx="0" cy="33" rx="20" ry="16" fill="#7F1D1D" stroke={INK} strokeWidth="4.5" />
              <path d="M-14 24 H14 V30 H-14 Z" fill="#FFFFFF" />
              <ellipse cx="0" cy="43" rx="8" ry="4" fill="#FB7185" />
            </g>
          ) : happy ? (
            <path d="M-26 24 Q0 46 26 24" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
          ) : (
            <path d="M-18 34 Q0 24 18 34" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
          ))}
        {mouth === "M" && <path d="M-18 30 H18" fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />}
        {mouth === "A" && (
          <g>
            <path d="M-22 24 Q0 18 22 24 Q20 48 0 48 Q-20 48 -22 24 Z" fill="#7F1D1D" stroke={INK} strokeWidth="4.5" />
            <path d="M-13 24 H13 V30 H-13 Z" fill="#FFFFFF" />
            <ellipse cx="0" cy="42" rx="10" ry="5" fill="#FB7185" />
          </g>
        )}
        {mouth === "E" && (
          <g>
            <rect x="-22" y="24" width="44" height="18" rx="9" fill="#7F1D1D" stroke={INK} strokeWidth="4.5" />
            <rect x="-16" y="25" width="32" height="6" rx="2" fill="#FFFFFF" />
          </g>
        )}
        {mouth === "O" && <ellipse cx="0" cy="34" rx="13" ry="16" fill="#7F1D1D" stroke={INK} strokeWidth="4.5" />}
        {mouth === "sigh" && <ellipse cx="0" cy="33" rx="17" ry="11" fill="#7F1D1D" stroke={INK} strokeWidth="4.5" />}
      </g>

      {sweat ? (
        <path
          d="M-64 -42 C-74 -24 -70 -10 -60 -10 C-50 -10 -48 -24 -64 -42 Z"
          fill="#60A5FA"
          stroke={INK}
          strokeWidth="3.5"
        />
      ) : null}
      {panicked ? (
        <g>
          <path d="M64 -52 C64 -64 72 -72 72 -84 C72 -72 80 -64 80 -52 A8 8 0 0 1 64 -52 Z" fill="#7DD3FC" stroke={INK} strokeWidth="3.5" />
          <path d="M-80 -34 C-80 -44 -74 -50 -74 -60 C-74 -50 -68 -44 -68 -34 A6 6 0 0 1 -80 -34 Z" fill="#7DD3FC" stroke={INK} strokeWidth="3" />
        </g>
      ) : null}
    </g>
  );
};

/**
 * Two-pass seamless 2D cartoon stickman rig with 3/4 profile acting,
 * proportional hands, cel-shaded clothing, automatic blinks, and lip-sync.
 */
export const CartoonStickman2D: React.FC<CartoonStickman2DProps> = ({
  pose,
  expression = "tired",
  facing = "front",
  activeWords,
  mouth: forcedMouth = "rest",
  hasBriefcase = false,
  hasWorkClothes = true,
  sweat = false,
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
  const cycleSpeed = pose === "running" ? 0.42 : 0.24;
  const walkCycle = Math.sin(frame * cycleSpeed);
  const typingL = Math.sin(frame * 0.75) * 8;
  const typingR = Math.cos(frame * 0.75) * 8;

  const jumpSpring = spring({ frame, fps, config: { damping: 9, stiffness: 190, mass: 0.65 } });
  const jumpOffsetY = pose === "subscribe_jump" ? interpolate(jumpSpring, [0, 1], [-120, 0]) : 0;

  const isLying = pose === "lying_bed";
  const bodyRotation = isLying ? -90 : pose === "running" ? 12 : 0;
  const strideAmp = pose === "running" ? 44 : pose === "walking_tired" ? 26 : 0;
  const legStride = walkCycle * strideAmp;
  const armSwing = (pose === "running" ? 32 : pose === "walking_tired" ? 18 : 0) * walkCycle;
  const headTilt =
    pose === "sit_typing"
      ? 7 + Math.sin(frame * 0.08) * 2
      : pose === "walking_tired"
        ? 10 + Math.abs(walkCycle) * 3
        : pose === "running"
          ? -4
          : 0;

  const torsoWidth = facing === "front" ? 34 : 26;

  return (
    <g transform={`translate(${x} ${y + jumpOffsetY}) scale(${flipX ? -scale : scale} ${scale}) rotate(${bodyRotation})`}>
      {/* Legs (two-pass seamless strokes) */}
      {pose === "sit_typing" ? (
        <g>
          <path d="M-12 85 L-72 95 L-84 195" fill="none" stroke={INK} strokeWidth="32" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M-12 85 L-72 95 L-84 195" fill="none" stroke={PANTS} strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12 85 L-56 98 L-68 198" fill="none" stroke={INK} strokeWidth="32" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12 85 L-56 98 L-68 198" fill="none" stroke={PANTS_SHADOW} strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="-92" cy="202" rx="22" ry="11" fill={INK} />
          <ellipse cx="-74" cy="205" rx="22" ry="11" fill={INK} />
        </g>
      ) : pose === "running" ? (
        <g>
          {/* Back leg */}
          <path
            d={`M-10 85 L${-30 - legStride * 0.5} 145 L${-16 - legStride} 208`}
            fill="none"
            stroke={INK}
            strokeWidth="30"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={`M-10 85 L${-30 - legStride * 0.5} 145 L${-16 - legStride} 208`}
            fill="none"
            stroke={PANTS_SHADOW}
            strokeWidth="20"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <ellipse cx={-20 - legStride} cy="213" rx="24" ry="10" fill={INK} />
          {/* Front leg */}
          <path
            d={`M12 85 L${30 + legStride * 0.5} 145 L${46 + legStride} 208`}
            fill="none"
            stroke={INK}
            strokeWidth="30"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={`M12 85 L${30 + legStride * 0.5} 145 L${46 + legStride} 208`}
            fill="none"
            stroke={PANTS}
            strokeWidth="20"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <ellipse cx={42 + legStride} cy="213" rx="24" ry="10" fill={INK} />
        </g>
      ) : (
        <g>
          <path d={`M-8 85 L${-16 - legStride * 0.5} 150 L${-18 - legStride} 215`} fill="none" stroke={INK} strokeWidth="28" strokeLinecap="round" strokeLinejoin="round" />
          <path d={`M-8 85 L${-16 - legStride * 0.5} 150 L${-18 - legStride} 215`} fill="none" stroke={PANTS_SHADOW} strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx={-22 - legStride} cy="220" rx="22" ry="10" fill={INK} />

          <path d={`M10 85 L${16 + legStride * 0.5} 150 L${18 + legStride} 215`} fill="none" stroke={INK} strokeWidth="28" strokeLinecap="round" strokeLinejoin="round" />
          <path d={`M10 85 L${16 + legStride * 0.5} 150 L${18 + legStride} 215`} fill="none" stroke={PANTS} strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx={16 + legStride} cy="220" rx="22" ry="10" fill={INK} />
        </g>
      )}

      {/* Torso */}
      {hasWorkClothes ? (
        <g transform={`translate(0 ${breathe})`}>
          <path
            d={`M${-torsoWidth} -14 Q0 -26 ${torsoWidth} -14 L${torsoWidth + 4} 88 Q0 96 ${-torsoWidth - 4} 88 Z`}
            fill={SHIRT}
            stroke={INK}
            strokeWidth="7"
            strokeLinejoin="round"
          />
          <path d={`M${-torsoWidth} -10 L-8 88 L${-torsoWidth - 2} 86 Z`} fill={SHIRT_SHADOW} opacity="0.7" />
          <path d="M-16 -18 L0 4 L16 -18" fill="none" stroke={INK} strokeWidth="6" strokeLinejoin="round" />
        </g>
      ) : (
        <path d="M0 -18 V88" stroke={INK} strokeWidth="14" strokeLinecap="round" />
      )}

      {/* Arms */}
      {pose === "sit_typing" ? (
        <g transform={`translate(0 ${breathe})`}>
          <path d={`M-28 2 L-64 42 L${-110 + typingL} 48`} fill="none" stroke={INK} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={-114 + typingL} cy="48" r="11" fill={SKIN} stroke={INK} strokeWidth="5" />
          <path d={`M26 2 L-38 44 L${-88 + typingR} 52`} fill="none" stroke={INK} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={-92 + typingR} cy="52" r="11" fill={SKIN} stroke={INK} strokeWidth="5" />
        </g>
      ) : pose === "subscribe_thumbs_up" ? (
        <g transform={`translate(0 ${breathe})`}>
          <path d="M-24 0 L-58 46 L-52 88" fill="none" stroke={INK} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="-52" cy="92" r="13" fill={SKIN} stroke={INK} strokeWidth="5" />
          <path d="M24 0 L72 20 L88 -26" fill="none" stroke={INK} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
          <ThumbsUpHand x={90} y={-42} />
        </g>
      ) : pose === "running" ? (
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
          <path d={`M${-torsoWidth + 6} 0 L${-38 - armSwing} 52 L${-34 - armSwing} 94`} fill="none" stroke={INK} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={-34 - armSwing} cy="98" r="12" fill={SKIN} stroke={INK} strokeWidth="5" />
          <path d={`M${torsoWidth - 6} 0 L${40 + armSwing * 0.5} 52 L${36 + armSwing * 0.5} 94`} fill="none" stroke={INK} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={36 + armSwing * 0.5} cy="98" r="12" fill={SKIN} stroke={INK} strokeWidth="5" />
          {hasBriefcase ? <Briefcase x={40 + armSwing * 0.5} y={132} rotate={armSwing * 0.25} /> : null}
        </g>
      )}

      {/* Head */}
      <g transform={`translate(0 ${-76 + breathe})`}>
        <Head2D expression={expression} mouth={mouth} isBlinking={isBlinking} facing={facing} sweat={sweat} tilt={headTilt} />
      </g>
    </g>
  );
};
