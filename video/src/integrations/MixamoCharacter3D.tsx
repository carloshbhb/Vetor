import React, { Suspense, useMemo } from "react";
import * as THREE from "three";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import { useLoader } from "@react-three/fiber";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { resolveMediaSource } from "../utils/media-source";

type MixamoCharacter3DProps = {
  /** URL or public/ path to a skeletal GLB exported via Mixamo2GLBAnimationMerger or Blender. */
  modelUrl: string;
  /** Clip name inside gltf.animations (defaults to clip 0). */
  clipName?: string;
  toonShading?: boolean;
  accent?: string;
  cameraPosition?: [number, number, number];
};

const AnimatedGltfRig: React.FC<{
  modelUrl: string;
  clipName?: string;
  toonShading: boolean;
}> = ({ modelUrl, clipName, toonShading }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const gltf = useLoader(GLTFLoader, resolveMediaSource(modelUrl));

  const { scene, mixer, clipDuration } = useMemo(() => {
    const cloned = gltf.scene.clone(true);
    if (toonShading) {
      cloned.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          const baseColor =
            (mesh.material as THREE.MeshStandardMaterial)?.color?.clone() || new THREE.Color("#E2E8F0");
          mesh.material = new THREE.MeshToonMaterial({ color: baseColor });
        }
      });
    }
    const animMixer = new THREE.AnimationMixer(cloned);
    const clip =
      (clipName ? THREE.AnimationClip.findByName(gltf.animations, clipName) : null) ||
      gltf.animations[0];
    let duration = 1;
    if (clip) {
      duration = Math.max(0.01, clip.duration);
      const action = animMixer.clipAction(clip);
      action.play();
    }
    return { scene: cloned, mixer: animMixer, clipDuration: duration };
  }, [gltf, clipName, toonShading]);

  // Deterministic skeletal evaluation driven by Remotion's frame clock (never useFrame).
  const timeInSeconds = (frame / Math.max(1, fps)) % clipDuration;
  mixer.setTime(timeInSeconds);

  return <primitive object={scene} position={[0, -1.2, 0]} />;
};

/**
 * Deterministic Mixamo/Blender .glb skeletal character stage for Remotion.
 * Supports optional MeshToonMaterial cel-shading and offline-safe studio lighting.
 */
export const MixamoCharacter3D: React.FC<MixamoCharacter3DProps> = ({
  modelUrl,
  clipName,
  toonShading = true,
  accent = "#4285F4",
  cameraPosition = [0, 0.4, 4.2],
}) => {
  const { width, height } = useVideoConfig();

  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, #1E2D45 0%, #080C14 100%)" }}>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ position: cameraPosition, fov: 40 }}
        gl={{ alpha: false, antialias: true, preserveDrawingBuffer: true }}
      >
        <color attach="background" args={["#0A101B"]} />
        <ambientLight intensity={0.55} />
        <directionalLight position={[4, 6, 5]} intensity={1.9} />
        <Environment resolution={256} frames={1}>
          <Lightformer form="rect" intensity={2.2} position={[0, 4, 3]} scale={[6, 2, 1]} color="#FFFFFF" />
          <Lightformer form="rect" intensity={1.4} position={[-4, 1, 2]} scale={[3, 4, 1]} color={accent} />
        </Environment>

        <Suspense fallback={null}>
          <AnimatedGltfRig modelUrl={modelUrl} clipName={clipName} toonShading={toonShading} />
        </Suspense>

        <ContactShadows position={[0, -1.2, 0]} opacity={0.45} scale={5} blur={2.4} far={3} resolution={256} frames={1} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
