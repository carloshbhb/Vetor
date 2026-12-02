import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { ContactShadows } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { OssatureCharacter3D } from "./OssatureCharacter3D";

export type MotionPose3D = {
  x: number;
  y: number;
  z: number;
  rootRotation: number;
  torsoLean: number;
  headTilt: number;
  headYaw: number;
  leftShoulder: number;
  rightShoulder: number;
  leftElbow: number;
  rightElbow: number;
  leftHip: number;
  rightHip: number;
  leftKnee: number;
  rightKnee: number;
  bob: number;
  thumbsUp: number;
  briefcase: number;
  breathing: number;
  eyesOpen: number;
};

const RAD = Math.PI / 180;
const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (value: number) => {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * clamp01(t);
const ramp = (frame: number, start: number, end: number) => smooth((frame - start) / Math.max(1, end - start));

const REST: MotionPose3D = {
  x: -0.82, y: 1.12, z: 0.98, rootRotation: 0, torsoLean: 0, headTilt: 0,
  headYaw: 0, leftShoulder: 0, rightShoulder: 0, leftElbow: 0, rightElbow: 0,
  leftHip: 0, rightHip: 0, leftKnee: 0, rightKnee: 0, bob: 0,
  thumbsUp: 0, briefcase: 0, breathing: 0, eyesOpen: 1,
};

const SITTING: MotionPose3D = {
  ...REST, y: 1.14, torsoLean: 0.08,
  leftShoulder: 0.95, rightShoulder: 0.82, leftElbow: -0.30, rightElbow: -0.22,
  leftHip: 1.12, rightHip: 1.06, leftKnee: -1.10, rightKnee: -1.02,
};

const STANDING: MotionPose3D = {
  ...REST, y: 1.12, leftShoulder: 0.08, rightShoulder: -0.08,
  leftElbow: -0.08, rightElbow: 0.08,
};

const LYING: MotionPose3D = {
  ...REST, x: 0.35, y: 1.28, z: 1.05, rootRotation: -Math.PI / 2,
  leftShoulder: 0.1, rightShoulder: -0.12,
  leftHip: 0, rightHip: 0, leftKnee: 0.04, rightKnee: -0.04,
  breathing: 0.7, eyesOpen: 0,
};

export function blendMotionPose3D(a: MotionPose3D, b: MotionPose3D, amount: number): MotionPose3D {
  const t = smooth(amount);
  const result = {} as MotionPose3D;
  (Object.keys(a) as Array<keyof MotionPose3D>).forEach((key) => {
    result[key] = mix(a[key], b[key], t);
  });
  return result;
}

function locomotionPose(
  frame: number,
  start: number,
  end: number,
  fromX: number,
  toX: number,
  cycleFrames: number,
  tired = false,
): MotionPose3D {
  const progress = smooth((frame - start) / Math.max(1, end - start));
  const phase = ((frame - start) / cycleFrames) * Math.PI * 2;
  const stride = Math.sin(phase);
  const liftLeft = Math.max(0, Math.cos(phase));
  const liftRight = Math.max(0, -Math.cos(phase));
  return {
    ...STANDING,
    x: mix(fromX, toX, progress),
    y: 1.12 + Math.abs(Math.sin(phase * 2)) * (tired ? 0.012 : 0.035),
    torsoLean: tired ? 0.13 : 0.075,
    headTilt: tired ? 0.12 + Math.sin(phase) * 0.035 : 0,
    leftHip: stride * (tired ? 0.34 : 0.48),
    rightHip: -stride * (tired ? 0.34 : 0.48),
    leftKnee: liftLeft * (tired ? 0.58 : 0.72),
    rightKnee: liftRight * (tired ? 0.58 : 0.72),
    leftShoulder: -stride * 0.32,
    rightShoulder: stride * 0.32,
    leftElbow: -0.18 + liftLeft * 0.14,
    rightElbow: 0.18 - liftRight * 0.14,
    bob: Math.abs(Math.sin(phase * 2)) * (tired ? 0.008 : 0.018),
  };
}

/**
 * Frame-driven acting track for the 692-frame pilot. Every pose is a pure function
 * of the frame; the same frame always produces the same rig state in Remotion.
 */
export function sampleStickmanMotion3D(frameInput: number): MotionPose3D {
  const frame = Math.max(0, Math.min(691, Math.floor(frameInput)));

  const typing: MotionPose3D = {
    ...SITTING,
    x: -0.37,
    z: 0.98,
    torsoLean: 0.11 + Math.sin(frame * 0.10) * 0.012,
    headTilt: 0.06 + Math.sin(frame * 0.08) * 0.018,
    leftShoulder: 0.95 + Math.sin(frame * 0.62) * 0.055,
    rightShoulder: 0.82 + Math.sin(frame * 0.62 + 0.9) * 0.055,
    leftElbow: -0.36 + Math.sin(frame * 0.62 + 1.4) * 0.05,
    rightElbow: -0.25 + Math.sin(frame * 0.62 + 2.1) * 0.05,
    breathing: 0.25,
  };

  const facepalm: MotionPose3D = {
    ...SITTING,
    z: 0.98,
    torsoLean: 0.19,
    headTilt: 0.22,
    leftShoulder: -2.20,
    leftElbow: -0.52,
    rightShoulder: 0.20,
    rightElbow: -0.18,
    eyesOpen: 0.55,
  };

  const briefcase: MotionPose3D = {
    ...STANDING,
    x: -0.82,
    rightShoulder: 0.62,
    rightElbow: -0.44,
    leftShoulder: -0.12,
    briefcase: 1,
    headYaw: -0.08,
  };

  const slump: MotionPose3D = {
    ...STANDING,
    x: 0.18,
    torsoLean: 0.24,
    headTilt: 0.25,
    leftShoulder: -0.28,
    rightShoulder: 0.34,
    leftElbow: 0.22,
    rightElbow: -0.20,
    y: 1.04,
  };

  if (frame < 56) return typing;
  if (frame < 74) return blendMotionPose3D(typing, facepalm, ramp(frame, 56, 70));
  if (frame < 92) return blendMotionPose3D(facepalm, STANDING, ramp(frame, 74, 92));
  if (frame < 120) return blendMotionPose3D(STANDING, briefcase, ramp(frame, 92, 108));
  if (frame < 195) {
    const walk = locomotionPose(frame, 120, 195, -0.82, 2.20, 36);
    return { ...walk, briefcase: 1, rightShoulder: walk.rightShoulder + 0.18 };
  }
  if (frame < 300) return locomotionPose(frame, 195, 300, -4.4, 4.4, 22, true);
  if (frame < 330) {
    const walk = locomotionPose(frame, 300, 330, 0.55, 0.05, 24, true);
    return { ...walk, headTilt: 0.08, briefcase: 0 };
  }
  if (frame < 356) {
    const fall = blendMotionPose3D(slump, LYING, ramp(frame, 330, 356));
    return { ...fall, x: mix(0.05, 0.35, ramp(frame, 330, 356)), z: mix(0.05, 0.55, ramp(frame, 330, 356)), briefcase: 0 };
  }
  if (frame < 470) {
    return {
      ...LYING,
      breathing: 0.56 + Math.sin(frame * 0.11) * 0.16,
      headTilt: Math.sin(frame * 0.07) * 0.012,
      eyesOpen: 0,
    };
  }
  if (frame < 520) {
    const wake = blendMotionPose3D(LYING, { ...LYING, headTilt: -0.22, eyesOpen: 0.9, leftShoulder: -0.55 }, ramp(frame, 470, 510));
    return { ...wake, breathing: 0.4, x: -0.18 };
  }
  if (frame < 565) {
    const wakeStart: MotionPose3D = {
      ...LYING,
      x: -0.18,
      headTilt: -0.22,
      leftShoulder: -0.55,
      breathing: 0.4,
      eyesOpen: 0.9,
    };
    const seated: MotionPose3D = {
      ...SITTING,
      x: 0.35, y: 1.20, z: 0.55, torsoLean: -0.08,
      leftShoulder: -0.48, rightShoulder: 0.38,
      leftElbow: -0.55, rightElbow: -0.25,
      headTilt: -0.08, eyesOpen: 1,
    };
    return blendMotionPose3D(wakeStart, seated, ramp(frame, 520, 560));
  }
  if (frame < 600) {
    const seatedStart: MotionPose3D = {
      ...SITTING,
      x: 0.35,
      y: 1.20,
      z: 0.55,
      torsoLean: -0.08,
      leftShoulder: -0.48,
      rightShoulder: 0.38,
      leftElbow: -0.55,
      rightElbow: -0.25,
      headTilt: -0.08,
      eyesOpen: 1,
    };
    const stretch: MotionPose3D = {
      ...STANDING,
      x: 0.1,
      leftShoulder: -2.20,
      rightShoulder: 2.20,
      leftElbow: -0.15,
      rightElbow: 0.15,
      headTilt: -0.05,
      y: 1.12,
    };
    return blendMotionPose3D(seatedStart, stretch, ramp(frame, 565, 598));
  }

  const cta: MotionPose3D = {
    ...STANDING,
    x: 0.10,
    leftShoulder: mix(-2.20, -2.46, ramp(frame, 600, 635)),
    rightShoulder: mix(2.20, 0.35, ramp(frame, 600, 635)),
    leftElbow: -0.24,
    rightElbow: -0.18,
    thumbsUp: ramp(frame, 620, 645),
    headTilt: -0.04,
    eyesOpen: 1,
  };
  return cta;
}

type CharacterProps = {
  pose: MotionPose3D;
  casual?: boolean;
};

const Segment: React.FC<{ length: number; radius: number; color: string; z?: number }> = ({
  length, radius, color, z = 0,
}) => (
  <mesh position={[0, -length / 2, z]} castShadow receiveShadow>
    <capsuleGeometry args={[radius, length, 5, 12]} />
    <meshStandardMaterial color={color} roughness={0.68} />
  </mesh>
);

const Hand: React.FC<{ thumbsUp?: boolean }> = ({ thumbsUp = false }) => (
  <group>
    <mesh castShadow>
      <sphereGeometry args={[0.105, 18, 14]} />
      <meshStandardMaterial color="#F8FAFC" roughness={0.55} />
    </mesh>
    <mesh position={[0.015, 0.075, 0.045]} rotation={[0, 0, thumbsUp ? -0.42 : 0.25]} castShadow>
      <capsuleGeometry args={[0.035, thumbsUp ? 0.16 : 0.09, 4, 8]} />
      <meshStandardMaterial color="#FFFFFF" roughness={0.56} />
    </mesh>
    {thumbsUp ? (
      <mesh position={[-0.075, 0.015, 0.035]} rotation={[0, 0, 0.95]} castShadow>
        <capsuleGeometry args={[0.034, 0.12, 4, 8]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.56} />
      </mesh>
    ) : null}
  </group>
);

const Arm: React.FC<{
  side: -1 | 1;
  shoulder: number;
  elbow: number;
  thumbsUp?: boolean;
  briefcase?: boolean;
}> = ({ side, shoulder, elbow, thumbsUp = false, briefcase = false }) => {
  const sleeve = "#2467C7";
  const limb = "#17263D";
  return (
    <group position={[side * 0.235, 0.76, 0]} rotation={[0, 0, shoulder]}>
      <mesh position={[0, -0.20, 0]} castShadow>
        <capsuleGeometry args={[0.105, 0.31, 5, 12]} />
        <meshStandardMaterial color={sleeve} roughness={0.58} />
      </mesh>
      <group position={[0, -0.39, 0]} rotation={[0, 0, elbow]}>
        <Segment length={0.34} radius={0.078} color={limb} />
        <group position={[0, -0.39, 0.03]}>
          <Hand thumbsUp={thumbsUp} />
          {briefcase ? (
            <group position={[side * 0.23, -0.12, 0.02]} rotation={[0, 0, -0.08]}>
              <mesh castShadow>
                <boxGeometry args={[0.46, 0.34, 0.16]} />
                <meshStandardMaterial color="#8B5E3C" roughness={0.42} metalness={0.12} />
              </mesh>
              <mesh position={[0, 0.19, 0]} castShadow>
                <torusGeometry args={[0.09, 0.025, 8, 16, Math.PI]} />
                <meshStandardMaterial color="#D8B47B" metalness={0.65} roughness={0.28} />
              </mesh>
              <mesh position={[0, 0, 0.09]}>
                <boxGeometry args={[0.12, 0.055, 0.018]} />
                <meshStandardMaterial color="#D9B77C" metalness={0.65} roughness={0.3} />
              </mesh>
            </group>
          ) : null}
        </group>
      </group>
      <mesh position={[side * 0.02, -0.035, 0.008]}>
        <sphereGeometry args={[0.115, 16, 12]} />
        <meshStandardMaterial color={sleeve} roughness={0.58} />
      </mesh>
    </group>
  );
};

const Leg: React.FC<{
  side: -1 | 1;
  hip: number;
  knee: number;
}> = ({ side, hip, knee }) => (
  <group position={[side * 0.13, -0.04, 0]} rotation={[0, 0, hip]}>
    <Segment length={0.52} radius={0.115} color="#17263D" />
    <group position={[0, -0.52, 0]} rotation={[0, 0, knee]}>
      <Segment length={0.49} radius={0.092} color="#17263D" />
      <group position={[0, -0.49, 0.07]}>
        <mesh position={[side * 0.025, -0.035, 0.105]} rotation={[0, 0, -0.04]} castShadow receiveShadow>
          <boxGeometry args={[0.27, 0.14, 0.42]} />
          <meshStandardMaterial color="#101827" roughness={0.46} />
        </mesh>
        <mesh position={[side * 0.025, -0.045, 0.27]} castShadow>
          <sphereGeometry args={[0.10, 16, 12]} />
          <meshStandardMaterial color="#182336" roughness={0.48} />
        </mesh>
      </group>
    </group>
  </group>
);

export const CharacterRig3D: React.FC<CharacterProps> = ({ pose, casual = false }) => {
  const shirt = casual ? "#2D83DE" : "#245EAF";
  const breathingScale = 1 + pose.breathing * 0.018;
  return (
    <group position={[pose.x, pose.y + pose.bob, pose.z]} rotation={[0, pose.headYaw, pose.rootRotation]}>
      <mesh position={[0, 0, 0]} scale={[0.28, 0.18, 0.20]} castShadow>
        <sphereGeometry args={[1, 20, 16]} />
        <meshStandardMaterial color="#17304D" roughness={0.76} />
      </mesh>
      <Leg side={-1} hip={pose.leftHip} knee={pose.leftKnee} />
      <Leg side={1} hip={pose.rightHip} knee={pose.rightKnee} />
      <group rotation={[0, 0, pose.torsoLean]} scale={[1, breathingScale, 1]}>
        <mesh position={[0, 0.39, 0]} castShadow receiveShadow>
          <capsuleGeometry args={[0.235, 0.47, 7, 18]} />
          <meshStandardMaterial color={shirt} roughness={0.62} />
        </mesh>
        <mesh position={[0, 0.73, 0.015]} rotation={[0, 0, Math.PI]} castShadow>
          <coneGeometry args={[0.13, 0.16, 4]} />
          <meshStandardMaterial color="#DCEBFA" roughness={0.72} />
        </mesh>
        <mesh position={[0, 0.14, 0.19]}>
          <boxGeometry args={[0.19, 0.025, 0.025]} />
          <meshStandardMaterial color="#91BCEB" roughness={0.5} />
        </mesh>
        <Arm side={-1} shoulder={pose.leftShoulder} elbow={pose.leftElbow} thumbsUp={pose.thumbsUp > 0.5} />
        <Arm side={1} shoulder={pose.rightShoulder} elbow={pose.rightElbow} />
        <group position={[0, 0.88, 0.015]} rotation={[0, pose.headYaw * 0.35, pose.headTilt]}>
          <mesh castShadow>
            <sphereGeometry args={[0.285, 28, 22]} />
            <meshStandardMaterial color="#F3F5F7" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.17, -0.025]} scale={[1.02, 0.48, 0.96]} castShadow>
            <sphereGeometry args={[0.27, 20, 14]} />
            <meshStandardMaterial color="#182337" roughness={0.82} />
          </mesh>
          <mesh position={[-0.10, -0.025, 0.249]}>
            <sphereGeometry args={[0.036, 14, 12]} />
            <meshStandardMaterial color="#101827" roughness={0.34} />
          </mesh>
          <mesh position={[0.10, -0.025, 0.249]}>
            <sphereGeometry args={[0.036, 14, 12]} />
            <meshStandardMaterial color="#101827" roughness={0.34} />
          </mesh>
          <mesh position={[-0.112, -0.01, 0.279]}>
            <sphereGeometry args={[0.011, 8, 8]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
          <mesh position={[0.088, -0.01, 0.279]}>
            <sphereGeometry args={[0.011, 8, 8]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
          <mesh position={[0, -0.12, 0.252]} scale={[0.11, 0.026, 0.025]}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial color="#713F3D" roughness={0.5} />
          </mesh>
          <mesh position={[-0.105, 0.06, 0.225]} rotation={[0, 0, 0.11]}>
            <boxGeometry args={[0.12, 0.022, 0.025]} />
            <meshStandardMaterial color="#27364C" roughness={0.75} />
          </mesh>
          <mesh position={[0.105, 0.06, 0.225]} rotation={[0, 0, -0.11]}>
            <boxGeometry args={[0.12, 0.022, 0.025]} />
            <meshStandardMaterial color="#27364C" roughness={0.75} />
          </mesh>
          {pose.eyesOpen < 0.4 ? (
            <group>
              <mesh position={[-0.10, -0.025, 0.29]} rotation={[0, 0, 0.05]}>
                <boxGeometry args={[0.09, 0.018, 0.016]} />
                <meshBasicMaterial color="#182337" />
              </mesh>
              <mesh position={[0.10, -0.025, 0.29]} rotation={[0, 0, -0.05]}>
                <boxGeometry args={[0.09, 0.018, 0.016]} />
                <meshBasicMaterial color="#182337" />
              </mesh>
            </group>
          ) : null}
        </group>
      </group>
    </group>
  );
};

const Floor: React.FC<{ color: string; size?: number }> = ({ color, size = 24 }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.015, 0]} receiveShadow>
    <planeGeometry args={[size, size]} />
    <meshStandardMaterial color={color} roughness={0.78} />
  </mesh>
);

const Window3D: React.FC<{ x: number; y: number; width: number; height: number; night?: boolean; dawn?: number }> = ({
  x, y, width, height, night = false, dawn = 0,
}) => (
  <group position={[x, y, -2.42]}>
    <mesh>
      <boxGeometry args={[width, height, 0.09]} />
      <meshStandardMaterial color="#17283C" roughness={0.5} />
    </mesh>
    <mesh position={[0, 0, 0.052]}>
      <planeGeometry args={[width - 0.12, height - 0.12]} />
      <meshBasicMaterial color={night ? "#172B4A" : "#96C9E9"} />
    </mesh>
    {!night ? (
      <mesh position={[width * 0.24, height * 0.23, 0.065]}>
        <sphereGeometry args={[0.25 + dawn * 0.2, 20, 14]} />
        <meshBasicMaterial color="#FFD98A" />
      </mesh>
    ) : null}
    <mesh position={[0, 0, 0.085]}>
      <boxGeometry args={[0.055, height, 0.05]} />
      <meshStandardMaterial color="#1C3047" />
    </mesh>
    <mesh position={[0, 0, 0.088]}>
      <boxGeometry args={[width, 0.055, 0.05]} />
      <meshStandardMaterial color="#1C3047" />
    </mesh>
  </group>
);

const OfficeSet: React.FC = () => (
  <>
    <color attach="background" args={["#91AFC2"]} />
    <Floor color="#6D6258" />
    <mesh position={[0, 3.5, -2.55]}>
      <boxGeometry args={[16, 7, 0.2]} />
      <meshStandardMaterial color="#C5D6DF" roughness={0.88} />
    </mesh>
    <Window3D x={-1.65} y={2.75} width={2.35} height={2.15} />
    <mesh position={[-0.37, 0.83, 1.02]} castShadow>
      <boxGeometry args={[0.84, 0.18, 0.78]} />
      <meshStandardMaterial color="#25384D" roughness={0.76} />
    </mesh>
    <mesh position={[-0.37, 1.34, 0.62]} castShadow>
      <boxGeometry args={[0.9, 0.92, 0.18]} />
      <meshStandardMaterial color="#314B63" roughness={0.78} />
    </mesh>
    <mesh position={[0.25, 1.28, 0.42]} castShadow receiveShadow>
      <boxGeometry args={[2.4, 0.14, 0.92]} />
      <meshStandardMaterial color="#79553D" roughness={0.58} />
    </mesh>
    {[-0.75, 1.25].map((x) => (
      <mesh key={x} position={[x, 0.63, 0.42]} castShadow>
        <boxGeometry args={[0.12, 1.22, 0.78]} />
        <meshStandardMaterial color="#4C382D" roughness={0.78} />
      </mesh>
    ))}
    <mesh position={[-0.37, 1.37, 0.70]} rotation={[0, -0.025, 0]} castShadow receiveShadow>
      <boxGeometry args={[0.74, 0.038, 0.30]} />
      <meshStandardMaterial color="#202B3D" roughness={0.48} />
    </mesh>
    {Array.from({ length: 42 }, (_, index) => (
      <mesh key={index} position={[-0.69 + (index % 7) * 0.106, 1.394, 0.585 + Math.floor(index / 7) * 0.039]} castShadow>
        <boxGeometry args={[0.082, 0.012, 0.026]} />
        <meshStandardMaterial color="#AFC2D4" roughness={0.42} />
      </mesh>
    ))}
    <mesh position={[0.86, 1.75, 0.14]} castShadow>
      <boxGeometry args={[0.72, 0.86, 0.12]} />
      <meshStandardMaterial color="#152235" metalness={0.34} roughness={0.38} />
    </mesh>
    <mesh position={[0.86, 1.75, 0.21]}>
      <planeGeometry args={[0.62, 0.75]} />
      <meshBasicMaterial color="#6FB7E7" />
    </mesh>
    <mesh position={[0.86, 1.29, 0.1]}>
      <boxGeometry args={[0.15, 0.12, 0.20]} />
      <meshStandardMaterial color="#364C5D" metalness={0.42} />
    </mesh>
    <mesh position={[1.72, 1.38, 0.38]} rotation={[0, 0, 0.14]}>
      <cylinderGeometry args={[0.055, 0.075, 0.28, 16]} />
      <meshStandardMaterial color="#B5C6D4" metalness={0.6} roughness={0.24} />
    </mesh>
    <mesh position={[1.72, 1.56, 0.38]}>
      <sphereGeometry args={[0.12, 14, 10]} />
      <meshBasicMaterial color="#FFE6A5" />
    </mesh>
    <mesh position={[2.55, 1.4, -2.38]}>
      <boxGeometry args={[0.92, 2.8, 0.12]} />
      <meshStandardMaterial color="#493B35" roughness={0.72} />
    </mesh>
    <mesh position={[2.18, 1.42, -2.28]}>
      <boxGeometry args={[0.10, 2.55, 0.06]} />
      <meshStandardMaterial color="#A78561" roughness={0.72} />
    </mesh>
    <mesh position={[-2.95, 2.0, -2.38]}>
      <boxGeometry args={[0.55, 1.1, 0.14]} />
      <meshStandardMaterial color="#405B73" roughness={0.72} />
    </mesh>
    <mesh position={[-2.95, 2.0, -2.28]}>
      <boxGeometry args={[0.44, 0.99, 0.02]} />
      <meshBasicMaterial color="#E8F0F4" />
    </mesh>
  </>
);

const ClockCutaway: React.FC = () => (
  <>
    <mesh position={[0, 2.7, -2.45]}>
      <boxGeometry args={[15, 7, 0.2]} />
      <meshStandardMaterial color="#BBCDD7" />
    </mesh>
    <mesh position={[1.55, 2.55, -1.9]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.82, 0.82, 0.14, 64]} />
      <meshStandardMaterial color="#1B2C40" metalness={0.28} roughness={0.4} />
    </mesh>
    <mesh position={[1.55, 2.55, -1.79]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.70, 0.70, 0.035, 64]} />
      <meshStandardMaterial color="#F2F0E8" roughness={0.5} />
    </mesh>
    {Array.from({ length: 12 }, (_, index) => {
      const a = (index / 12) * Math.PI * 2;
      return (
        <mesh key={index} position={[1.55 + Math.sin(a) * 0.57, 2.55 + Math.cos(a) * 0.57, -1.75]}>
          <boxGeometry args={[0.035, 0.12, 0.018]} />
          <meshBasicMaterial color="#1B2C40" />
        </mesh>
      );
    })}
    <mesh position={[1.55, 2.55, -1.72]} rotation={[0, 0, -0.4]}>
      <boxGeometry args={[0.035, 0.43, 0.018]} />
      <meshBasicMaterial color="#21344A" />
    </mesh>
    <mesh position={[1.55, 2.55, -1.70]} rotation={[0, 0, 1.04]}>
      <boxGeometry args={[0.03, 0.54, 0.018]} />
      <meshBasicMaterial color="#D34B45" />
    </mesh>
    <mesh position={[1.55, 2.55, -1.66]}>
      <sphereGeometry args={[0.055, 12, 10]} />
      <meshBasicMaterial color="#D34B45" />
    </mesh>
  </>
);

const Door3D: React.FC<{ open: number }> = ({ open }) => (
  <group position={[2.55, 0, -2.28]}>
    <mesh position={[0, 1.38, 0]}>
      <boxGeometry args={[1.05, 2.78, 0.12]} />
      <meshStandardMaterial color="#18283C" roughness={0.62} />
    </mesh>
    <group position={[-0.47, 1.38, 0.1]} rotation={[0, -open * 1.1, 0]}>
      <mesh position={[0.49, 0, 0]}>
        <boxGeometry args={[0.95, 2.65, 0.10]} />
        <meshStandardMaterial color="#70513C" roughness={0.58} />
      </mesh>
      <mesh position={[0.82, -0.02, 0.075]}>
        <sphereGeometry args={[0.055, 12, 10]} />
        <meshStandardMaterial color="#E6BD74" metalness={0.65} roughness={0.26} />
      </mesh>
    </group>
  </group>
);

const NightStreetSet: React.FC<{ frame: number }> = ({ frame }) => (
  <>
    <color attach="background" args={["#101A2C"]} />
    <Floor color="#151C29" size={80} />
    {[-9, -5, -1, 3, 7, 11].map((x, index) => (
      <group key={x} position={[x, 0, -3.4]}>
        <mesh position={[0, 2.6 + (index % 2) * 0.6, 0]}>
          <boxGeometry args={[2.8, 5.2 + (index % 2) * 1.2, 0.65]} />
          <meshStandardMaterial color={index % 2 ? "#1D2C45" : "#25334C"} roughness={0.88} />
        </mesh>
        {Array.from({ length: 12 }, (_, win) => (
          <mesh key={win} position={[-0.82 + (win % 3) * 0.8, 0.72 + Math.floor(win / 3) * 0.84 + (index % 2) * 0.28, 0.34]}>
            <planeGeometry args={[0.34, 0.43]} />
            <meshBasicMaterial color={(win + index) % 3 ? "#B7C9D5" : "#F6C96F"} transparent opacity={0.30 + 0.08 * Math.sin(frame * 0.025 + win)} />
          </mesh>
        ))}
      </group>
    ))}
    {[-6, -1.5, 3, 7.5].map((x, index) => (
      <group key={x} position={[x, 0, -0.9]}>
        <mesh position={[0, 2.15, 0]}>
          <cylinderGeometry args={[0.035, 0.045, 4.3, 10]} />
          <meshStandardMaterial color="#3A4658" metalness={0.45} />
        </mesh>
        <mesh position={[0.20, 4.15, 0]}>
          <boxGeometry args={[0.54, 0.12, 0.24]} />
          <meshStandardMaterial color="#27384E" metalness={0.55} />
        </mesh>
        <pointLight position={[0.2, 3.95, 0.1]} color={index % 2 ? "#8EB6E8" : "#F7C978"} intensity={15} distance={5} />
      </group>
    ))}
    <mesh position={[0, 0.015, 0.4]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[70, 0.07]} />
      <meshBasicMaterial color="#D9DCE0" transparent opacity={0.38} />
    </mesh>
  </>
);

const BedroomSet: React.FC<{ dawn: number }> = ({ dawn }) => (
  <>
    <color attach="background" args={["#263249"]} />
    <Floor color="#554B4A" />
    <mesh position={[0, 3.3, -2.45]}>
      <boxGeometry args={[15, 6.6, 0.2]} />
      <meshStandardMaterial color="#6A6570" roughness={0.88} />
    </mesh>
    <Window3D x={-1.9} y={2.75} width={2.1} height={1.95} night={dawn < 0.2} dawn={dawn} />
    <mesh position={[0, 0.48, -0.20]} castShadow>
      <boxGeometry args={[3.8, 0.72, 1.75]} />
      <meshStandardMaterial color="#493B3B" roughness={0.83} />
    </mesh>
    <mesh position={[0, 0.94, -0.20]} castShadow receiveShadow>
      <boxGeometry args={[3.55, 0.24, 2.20]} />
      <meshStandardMaterial color="#E7E5E0" roughness={0.92} />
    </mesh>
    <mesh position={[0.80, 1.08, 0.45]} rotation={[0, 0, -0.03]}>
      <boxGeometry args={[0.90, 0.22, 0.82]} />
      <meshStandardMaterial color="#FCFBF7" roughness={0.98} />
    </mesh>
    <mesh position={[-0.38, 0.94, -0.30]} castShadow>
      <boxGeometry args={[2.15, 0.26, 1.20]} />
      <meshStandardMaterial color="#4B6E8C" roughness={0.95} />
    </mesh>
    <mesh position={[0, 0.18, -0.88]}>
      <boxGeometry args={[4.0, 1.15, 0.16]} />
      <meshStandardMaterial color="#473A39" roughness={0.8} />
    </mesh>
    <mesh position={[2.2, 0.58, -0.28]} castShadow>
      <boxGeometry args={[0.78, 1.16, 0.74]} />
      <meshStandardMaterial color="#5D453B" roughness={0.82} />
    </mesh>
    <mesh position={[2.2, 1.19, -0.28]}>
      <cylinderGeometry args={[0.035, 0.035, 0.42, 12]} />
      <meshStandardMaterial color="#D5C3A7" />
    </mesh>
    <mesh position={[2.2, 1.42, -0.28]}>
      <coneGeometry args={[0.24, 0.30, 24]} />
      <meshStandardMaterial color="#E6C98E" emissive="#9D723A" emissiveIntensity={0.18} />
    </mesh>
    <pointLight position={[2.2, 1.55, 0.1]} color="#FFD99D" intensity={8} distance={4} />
    <pointLight position={[-1.9, 3.0, 0.4]} color="#F5C982" intensity={mix(1.5, 5.5, dawn)} distance={8} />
  </>
);

const CtaSet: React.FC<{ frame: number }> = ({ frame }) => {
  const pulse = 1 + Math.sin(frame * 0.075) * 0.025;
  return (
    <>
      <color attach="background" args={["#08111F"]} />
      <Floor color="#101E31" size={22} />
      <mesh position={[0, 0.04, -0.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.3 * pulse, 80]} />
        <meshBasicMaterial color="#173C66" transparent opacity={0.52} />
      </mesh>
      {[1.45, 1.9, 2.35].map((r, index) => (
        <mesh key={r} position={[0, 0.08 + index * 0.015, -0.15]} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[r * pulse, 0.018, 8, 100]} />
          <meshBasicMaterial color={index === 1 ? "#62B8FF" : "#D5E8FF"} transparent opacity={0.65 - index * 0.12} />
        </mesh>
      ))}
      <mesh position={[0, 2.0, -2.55]}>
        <boxGeometry args={[14, 5.6, 0.18]} />
        <meshStandardMaterial color="#0D1D32" roughness={0.9} />
      </mesh>
      <pointLight position={[-2.2, 3.5, 1.8]} color="#4A9BFF" intensity={35} distance={9} />
      <pointLight position={[2.1, 2.7, -1.0]} color="#F4C96E" intensity={24} distance={8} />
    </>
  );
};

const CameraRig: React.FC<{ pose: MotionPose3D; frame: number }> = ({ pose, frame }) => {
  const { camera } = useThree();
  const isClock = frame >= 75 && frame < 90;
  const isStreet = frame >= 195 && frame < 300;
  const isBed = frame >= 300 && frame < 600;
  const isCta = frame >= 600;
  let x = -0.25;
  let y = 2.0;
  let z = 7.0;
  let targetX = -0.25;
  let targetY = 1.15;
  let targetZ = 0;

  if (isClock) {
    x = 1.55; y = 2.7; z = 3.75;
    targetX = 1.55; targetY = 2.55; targetZ = -1.8;
  } else if (frame >= 90 && frame < 195) {
    x = mix(-0.25, 1.0, ramp(frame, 90, 190));
    y = 2.0; z = 7.0;
    targetX = x; targetY = 1.10;
  } else if (isStreet) {
    x = pose.x * 0.84; y = 2.25; z = 8.5;
    targetX = x; targetY = 1.04;
  } else if (isBed) {
    x = 0.25; y = 2.55; z = 7.5;
    targetX = 0.25; targetY = 1.10;
  } else if (isCta) {
    x = 0; y = 2.25; z = 7.7;
    targetX = 0; targetY = 1.20;
  }
  camera.position.set(x, y, z);
  camera.lookAt(targetX, targetY, targetZ);
  return null;
};

const World: React.FC = () => {
  const frame = useCurrentFrame();
  const pose = sampleStickmanMotion3D(frame);
  const isClock = frame >= 75 && frame < 90;
  const isStreet = frame >= 195 && frame < 300;
  const isBedroom = frame >= 300 && frame < 600;
  const isCta = frame >= 600;
  const dawn = frame >= 390 && frame < 450 ? ramp(frame, 390, 450) : frame >= 450 ? 1 : 0;

  return (
    <>
      <ambientLight intensity={0.72} />
      <hemisphereLight args={["#DCEBFA", "#273248", 0.72]} />
      <directionalLight position={[3, 7, 5]} intensity={2.2} />
      <directionalLight position={[-4, 4, -3]} intensity={0.78} color="#8DBBEE" />
      {isStreet ? <NightStreetSet frame={frame} /> : null}
      {isBedroom ? <BedroomSet dawn={dawn} /> : null}
      {isCta ? <CtaSet frame={frame - 600} /> : null}
      {!isStreet && !isBedroom && !isCta && !isClock ? <OfficeSet /> : null}
      {isClock ? <ClockCutaway /> : null}
      {!isStreet && !isBedroom && !isCta ? <Door3D open={ramp(frame, 112, 145)} /> : null}
      <OssatureCharacter3D pose={pose} casual={isCta} />
      <ContactShadows position={[0, 0.01, 0]} opacity={0.32} scale={18} blur={2.5} far={9} resolution={256} />
      <CameraRig pose={pose} frame={frame} />
    </>
  );
};

export const StickmanWorld3D: React.FC = () => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#08111F" }}>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ position: [0, 2.15, 8], fov: 36, near: 0.1, far: 120 }}
        gl={{ alpha: false, antialias: true, preserveDrawingBuffer: true }}
      >
        <World />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
