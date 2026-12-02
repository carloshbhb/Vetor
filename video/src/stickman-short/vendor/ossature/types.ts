export type Vec3 = [number, number, number];

export type Axis = "x" | "y" | "z" | "-x" | "-y" | "-z";

export type BoneGroup =
  | "core"
  | "head"
  | "lArm"
  | "rArm"
  | "lHand"
  | "rHand"
  | "lLeg"
  | "rLeg";

export type BoneKind =
  | "root"
  | "pelvis"
  | "spine"
  | "neck"
  | "skull"
  | "jaw"
  | "clavicle"
  | "long"
  | "hand"
  | "finger"
  | "foot";

export type Layer = "skeleton" | "flesh" | "muscle";

export type FigureStyle = "anatomy" | "mannequin";

export type LightingId = "studio" | "xray" | "theatre";

export type PoseId =
  | "neutral"
  | "tpose"
  | "hero"
  | "walk"
  | "wave"
  | "sit"
  | "crouch"
  | "think"
  | "reach"
  | "guard";

export interface EulerOffset {
  x: number;
  y: number;
  z: number;
}

export type PoseMap = Record<string, EulerOffset>;

export interface BoneDef {
  id: string;
  label: string;
  parent: string | null;
  position: Vec3;
  rotation: Vec3;
  length: number;
  radius: number;
  axis: Axis;
  kind: BoneKind;
  group: BoneGroup;
  selectable: boolean;
}

export const POSE_META: {
  id: PoseId;
  label: string;
  animated: boolean;
}[] = [
  { id: "neutral", label: "Neutral", animated: true },
  { id: "tpose", label: "T-Pose", animated: false },
  { id: "hero", label: "Hero", animated: false },
  { id: "walk", label: "Walk", animated: true },
  { id: "wave", label: "Wave", animated: true },
  { id: "sit", label: "Sit", animated: false },
  { id: "crouch", label: "Crouch", animated: false },
  { id: "think", label: "Think", animated: false },
  { id: "reach", label: "Reach", animated: false },
  { id: "guard", label: "Guard", animated: false },
];

export const GROUP_META: { id: BoneGroup; label: string }[] = [
  { id: "core", label: "Spine & pelvis" },
  { id: "head", label: "Head" },
  { id: "lArm", label: "Left arm" },
  { id: "lHand", label: "Left hand" },
  { id: "rArm", label: "Right arm" },
  { id: "rHand", label: "Right hand" },
  { id: "lLeg", label: "Left leg" },
  { id: "rLeg", label: "Right leg" },
];
