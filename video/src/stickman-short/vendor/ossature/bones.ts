import type { Axis, BoneDef, BoneGroup, Vec3 } from "./types";

const ZERO: Vec3 = [0, 0, 0];

function bone(
  partial: Omit<BoneDef, "rotation" | "selectable"> & {
    rotation?: Vec3;
    selectable?: boolean;
  },
): BoneDef {
  return {
    rotation: ZERO,
    selectable: true,
    ...partial,
  };
}

function flipAxis(axis: Axis): Axis {
  if (axis === "-x") return "x";
  if (axis === "x") return "-x";
  return axis;
}

function mirror(def: BoneDef): BoneDef {
  const id = def.id.replace(/^l/, "r");
  const parent = def.parent ? def.parent.replace(/^l/, "r") : null;
  const group = def.group.replace(/^l/, "r") as BoneGroup;
  return {
    ...def,
    id,
    parent,
    group,
    label: def.label.replace(/^Left /, "Right "),
    position: [-def.position[0], def.position[1], def.position[2]],
    rotation: [def.rotation[0], -def.rotation[1], -def.rotation[2]],
    axis: flipAxis(def.axis),
  };
}

const leftArm: BoneDef[] = [
  bone({
    id: "lClavicle",
    label: "Left clavicle",
    parent: "spine3",
    position: [-0.028, 0.05, 0.01],
    length: 0.15,
    radius: 0.012,
    axis: "-x",
    kind: "clavicle",
    group: "lArm",
  }),
  bone({
    id: "lUpperArm",
    label: "Left humerus",
    parent: "lClavicle",
    position: [-0.15, -0.03, 0],
    length: 0.29,
    radius: 0.022,
    axis: "-y",
    kind: "long",
    group: "lArm",
  }),
  bone({
    id: "lForearm",
    label: "Left radius",
    parent: "lUpperArm",
    position: [0, -0.29, 0],
    length: 0.26,
    radius: 0.017,
    axis: "-y",
    kind: "long",
    group: "lArm",
  }),
  bone({
    id: "lHand",
    label: "Left hand",
    parent: "lForearm",
    position: [0, -0.26, 0],
    length: 0.075,
    radius: 0.018,
    axis: "-y",
    kind: "hand",
    group: "lArm",
  }),
];

function fingerChain(
  prefix: string,
  label: string,
  parent: string,
  position: Vec3,
  rotation: Vec3,
  lengths: [number, number, number],
  radius: number,
  group: BoneGroup,
): BoneDef[] {
  const ids = [`${prefix}1`, `${prefix}2`, `${prefix}3`] as const;
  return [
    bone({
      id: ids[0],
      label: `${label} 1`,
      parent,
      position,
      rotation,
      length: lengths[0],
      radius,
      axis: "-y",
      kind: "finger",
      group,
    }),
    bone({
      id: ids[1],
      label: `${label} 2`,
      parent: ids[0],
      position: [0, -lengths[0], 0],
      length: lengths[1],
      radius: radius * 0.88,
      axis: "-y",
      kind: "finger",
      group,
    }),
    bone({
      id: ids[2],
      label: `${label} 3`,
      parent: ids[1],
      position: [0, -lengths[1], 0],
      length: lengths[2],
      radius: radius * 0.76,
      axis: "-y",
      kind: "finger",
      group,
    }),
  ];
}

const leftHand: BoneDef[] = [
  ...fingerChain(
    "lThumb",
    "Left thumb",
    "lHand",
    [-0.024, -0.02, 0.024],
    [0.55, 0.55, 0.7],
    [0.036, 0.028, 0.022],
    0.009,
    "lHand",
  ),
  ...fingerChain(
    "lIndex",
    "Left index",
    "lHand",
    [-0.016, -0.072, 0.006],
    [0.08, 0, 0.08],
    [0.038, 0.024, 0.018],
    0.0075,
    "lHand",
  ),
  ...fingerChain(
    "lMiddle",
    "Left middle",
    "lHand",
    [0.0, -0.078, 0.004],
    [0.06, 0, 0],
    [0.042, 0.026, 0.02],
    0.0078,
    "lHand",
  ),
  ...fingerChain(
    "lRing",
    "Left ring",
    "lHand",
    [0.015, -0.074, 0.002],
    [0.08, 0, -0.06],
    [0.038, 0.024, 0.018],
    0.0072,
    "lHand",
  ),
  ...fingerChain(
    "lPinky",
    "Left pinky",
    "lHand",
    [0.028, -0.066, 0],
    [0.1, 0, -0.14],
    [0.03, 0.02, 0.016],
    0.0062,
    "lHand",
  ),
];

const leftLeg: BoneDef[] = [
  bone({
    id: "lThigh",
    label: "Left femur",
    parent: "hip",
    position: [-0.1, -0.02, 0.01],
    length: 0.43,
    radius: 0.028,
    axis: "-y",
    kind: "long",
    group: "lLeg",
  }),
  bone({
    id: "lShin",
    label: "Left tibia",
    parent: "lThigh",
    position: [0, -0.43, 0],
    length: 0.41,
    radius: 0.022,
    axis: "-y",
    kind: "long",
    group: "lLeg",
  }),
  bone({
    id: "lFoot",
    label: "Left foot",
    parent: "lShin",
    position: [0, -0.41, 0.02],
    length: 0.14,
    radius: 0.018,
    axis: "z",
    kind: "foot",
    group: "lLeg",
  }),
  bone({
    id: "lToes",
    label: "Left toes",
    parent: "lFoot",
    position: [0, -0.01, 0.14],
    length: 0.05,
    radius: 0.012,
    axis: "z",
    kind: "foot",
    group: "lLeg",
  }),
];

const core: BoneDef[] = [
  bone({
    id: "root",
    label: "Root",
    parent: null,
    position: [0, 0, 0],
    length: 0,
    radius: 0,
    axis: "-y",
    kind: "root",
    group: "core",
    selectable: false,
  }),
  bone({
    id: "hip",
    label: "Pelvis",
    parent: "root",
    position: [0, 0.92, 0],
    length: 0.12,
    radius: 0.05,
    axis: "-y",
    kind: "pelvis",
    group: "core",
  }),
  bone({
    id: "spine1",
    label: "Lumbar spine",
    parent: "hip",
    position: [0, 0.09, 0],
    length: 0.11,
    radius: 0.028,
    axis: "y",
    kind: "spine",
    group: "core",
  }),
  bone({
    id: "spine2",
    label: "Thoracic spine",
    parent: "spine1",
    position: [0, 0.12, 0],
    length: 0.13,
    radius: 0.026,
    axis: "y",
    kind: "spine",
    group: "core",
  }),
  bone({
    id: "spine3",
    label: "Upper thorax",
    parent: "spine2",
    position: [0, 0.13, 0],
    length: 0.1,
    radius: 0.024,
    axis: "y",
    kind: "spine",
    group: "core",
  }),
  bone({
    id: "neck",
    label: "Cervical spine",
    parent: "spine3",
    position: [0, 0.075, 0],
    length: 0.07,
    radius: 0.016,
    axis: "y",
    kind: "neck",
    group: "head",
  }),
  bone({
    id: "head",
    label: "Skull",
    parent: "neck",
    position: [0, 0.07, 0.01],
    length: 0.16,
    radius: 0.08,
    axis: "y",
    kind: "skull",
    group: "head",
  }),
  bone({
    id: "jaw",
    label: "Mandible",
    parent: "head",
    position: [0, -0.02, 0.045],
    length: 0.05,
    radius: 0.02,
    axis: "-y",
    kind: "jaw",
    group: "head",
  }),
];

export const BONE_DEFS: BoneDef[] = [
  ...core,
  ...leftArm,
  ...leftHand,
  ...leftArm.map(mirror),
  ...leftHand.map(mirror),
  ...leftLeg,
  ...leftLeg.map(mirror),
];

export const BONE_BY_ID: Record<string, BoneDef> = Object.fromEntries(
  BONE_DEFS.map((b) => [b.id, b]),
);

export const SELECTABLE_BONES = BONE_DEFS.filter((b) => b.selectable);

export const MAJOR_LABELS = new Set([
  "head",
  "jaw",
  "neck",
  "spine1",
  "spine2",
  "spine3",
  "hip",
  "lClavicle",
  "rClavicle",
  "lUpperArm",
  "rUpperArm",
  "lForearm",
  "rForearm",
  "lHand",
  "rHand",
  "lThigh",
  "rThigh",
  "lShin",
  "rShin",
  "lFoot",
  "rFoot",
]);
