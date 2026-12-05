import React from "react";
import { ContactShadows, Environment, Lightformer, RoundedBox } from "@react-three/drei";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { SHORTS_STAGE } from "../utils/shorts-safe-zone";

type SmartphoneStage3DProps = {
  bodyColor?: string;
  screenColor?: string;
  accent?: string;
  cameraMove?: "orbit" | "push-in" | "arc-reveal";
  title?: string;
};

const EXPO_OUT = Easing.bezier(0.16, 1, 0.3, 1);

const PhoneMesh: React.FC<{ bodyColor: string; screenColor: string; accent: string }> = ({
  bodyColor,
  screenColor,
  accent,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const enter = spring({ frame, fps, durationInFrames: 24, config: { damping: 16, stiffness: 150 } });
  const progress = Math.min(1, frame / Math.max(1, durationInFrames - 1));
  const yaw = interpolate(enter, [0, 1], [-0.55, 0.18]) + Math.sin(progress * Math.PI * 2) * 0.22;
  const pitch = interpolate(enter, [0, 1], [0.18, -0.05]);
  const floatY = Math.sin(progress * Math.PI * 2) * 0.06;

  return (
    <group rotation={[pitch, yaw, 0]} position={[0, 0.08 + floatY, 0]}>
      {/* Aluminum frame */}
      <RoundedBox args={[1.56, 3.16, 0.16]} radius={0.18} smoothness={6}>
        <meshPhysicalMaterial color={bodyColor} metalness={0.85} roughness={0.22} clearcoat={0.5} />
      </RoundedBox>

      {/* Glass display */}
      <RoundedBox args={[1.44, 3.02, 0.02]} radius={0.14} smoothness={4} position={[0, 0, 0.08]}>
        <meshPhysicalMaterial
          color={screenColor}
          emissive={accent}
          emissiveIntensity={0.14}
          roughness={0.08}
          metalness={0.1}
          clearcoat={1}
          clearcoatRoughness={0.06}
        />
      </RoundedBox>

      {/* Camera island */}
      <RoundedBox args={[0.54, 0.58, 0.05]} radius={0.08} smoothness={4} position={[-0.36, 1.06, -0.09]}>
        <meshPhysicalMaterial color="#111827" metalness={0.7} roughness={0.25} />
      </RoundedBox>
      {[
        [-0.46, 1.18],
        [-0.46, 0.94],
        [-0.24, 1.06],
      ].map(([cx, cy], idx) => (
        <mesh key={idx} position={[cx, cy, -0.12]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.09, 0.09, 0.03, 24]} />
          <meshPhysicalMaterial color="#020617" metalness={0.9} roughness={0.08} clearcoat={1} />
        </mesh>
      ))}
    </group>
  );
};

/**
 * 3D smartphone showcase inspired by remotion-dev/template-three.
 * Uses offline-safe procedural <Environment> + <Lightformer> studio softboxes
 * and frame-driven motion via useCurrentFrame() (no useFrame).
 */
export const SmartphoneStage3D: React.FC<SmartphoneStage3DProps> = ({
  bodyColor = "#1E293B",
  screenColor = "#0F172A",
  accent = "#4285F4",
  cameraMove = "arc-reveal",
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const portrait = height > width;
  const canvasWidth = portrait ? SHORTS_STAGE.width : width;
  const canvasHeight = portrait ? SHORTS_STAGE.height : height;
  const progress = Math.min(1, frame / Math.max(1, durationInFrames - 1));
  const eased = interpolate(progress, [0, 1], [0, 1], { easing: EXPO_OUT });

  const camZ = cameraMove === "push-in"
    ? interpolate(eased, [0, 1], [5.8, 4.4])
    : portrait ? 5.1 : 5.6;
  const camX = cameraMove === "arc-reveal"
    ? interpolate(eased, [0, 1], [-1.1, 0.3])
    : 0;

  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "radial-gradient(ellipse at 50% 42%, #1E2D45 0%, #0D1420 58%, #080C14 100%)" }}>
      <div
        style={
          portrait
            ? { position: "absolute", left: SHORTS_STAGE.left, top: SHORTS_STAGE.top, width: SHORTS_STAGE.width, height: SHORTS_STAGE.height, overflow: "hidden" }
            : { position: "absolute", inset: 0, overflow: "hidden" }
        }
      >
        <ThreeCanvas
          width={canvasWidth}
          height={canvasHeight}
          camera={{ position: [camX, 0.12, camZ], fov: 38 }}
          gl={{ alpha: false, antialias: true, preserveDrawingBuffer: true }}
        >
          <color attach="background" args={["#0B111C"]} />
          <ambientLight intensity={0.45} />
          <directionalLight position={[4, 6, 5]} intensity={1.8} />
          <pointLight position={[-4, 1, 3]} intensity={24} color={accent} />

          {/* Procedural offline-safe studio HDRI reflections */}
          <Environment resolution={256} frames={1}>
            <Lightformer form="rect" intensity={2.4} position={[0, 4, 3]} scale={[6, 2, 1]} color="#FFFFFF" />
            <Lightformer form="rect" intensity={1.6} position={[-4, 1, 2]} scale={[3, 4, 1]} color={accent} />
            <Lightformer form="rect" intensity={1.4} position={[4, -1, 2]} scale={[3, 4, 1]} color="#93C5FD" />
          </Environment>

          <PhoneMesh bodyColor={bodyColor} screenColor={screenColor} accent={accent} />
          <ContactShadows position={[0, -1.75, 0]} opacity={0.42} scale={4.5} blur={2.2} far={3.5} resolution={256} frames={1} color="#030712" />
        </ThreeCanvas>
      </div>
    </AbsoluteFill>
  );
};
