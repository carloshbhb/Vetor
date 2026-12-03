import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { KineticSlam } from "../vendor/kinetic-titles/KineticSlam";
import { KineticWave } from "../vendor/kinetic-titles/KineticWave";
import { KineticSplit } from "../vendor/kinetic-titles/KineticSplit";
import { KineticZoom } from "../vendor/kinetic-titles/KineticZoom";

const BrandOverlay: React.FC = () => {
  const frame = useCurrentFrame();
  const { height } = useVideoConfig();
  const progress = Math.min(1, frame / 450);
  return <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", top: 82, left: 64, color: "#8AB4F8", fontSize: 24, fontWeight: 800, letterSpacing: 7 }}>VETOR / MOTION LAB</div>
    <div style={{ position: "absolute", left: 64, right: 64, bottom: 100, height: 4, background: "rgba(255,255,255,.18)" }}>
      <div style={{ width: `${progress * 100}%`, height: "100%", background: "#4285F4", boxShadow: "0 0 20px #4285F4" }} />
    </div>
    <div style={{ position: "absolute", top: 0, right: 0, width: 10, height, background: "linear-gradient(180deg,#1428A0,#4285F4,transparent)" }} />
    <div style={{ position: "absolute", bottom: 128, right: 64, color: "#FFFFFF88", fontSize: 18, letterSpacing: 4 }}>KINETIC TYPOGRAPHY</div>
  </AbsoluteFill>;
};

export const KineticTypographyPilot: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#080C14", overflow: "hidden" }}>
    <Sequence from={0} durationInFrames={90}><KineticSlam text="OLHE" /></Sequence>
    <Sequence from={90} durationInFrames={105}><KineticWave text="O RITMO" /></Sequence>
    <Sequence from={195} durationInFrames={105}><KineticSplit text="QUEBRA" /></Sequence>
    <Sequence from={300} durationInFrames={90}><KineticZoom words={["IDEIA", "IMPACTO", "VETOR"]} /></Sequence>
    <Sequence from={390} durationInFrames={60}><KineticSlam text="VETOR" /></Sequence>
    <BrandOverlay />
  </AbsoluteFill>
);
