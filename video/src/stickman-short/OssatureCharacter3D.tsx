import {useEffect, useMemo, type FC} from "react";
import * as THREE from "three";
import {useCurrentFrame} from "remotion";
import type {MotionPose3D} from "./CharacterRig3D";
import {createFigure} from "./vendor/ossature/factory";
import {BONE_DEFS} from "./vendor/ossature/bones";
import {animationDelta} from "./vendor/ossature/poses";

type FigureBundle = {
  figure: ReturnType<typeof createFigure>;
  disposeCostume: () => void;
  briefcase: THREE.Group;
  setCasual: (value: boolean) => void;
  setEyesOpen: (value: boolean) => void;
};

const materials = {
  shirt: "#1E66C5",
  shirtLight: "#2E83E4",
  shirtDark: "#124A98",
  pants: "#15243A",
  pantsLight: "#263B58",
  shoe: "#0B1422",
  sole: "#D6DFE8",
  glove: "#F7FAFC",
  skin: "#E9EDF2",
  hair: "#1B2B43",
  eye: "#17263C",
  mouth: "#8C4247",
  brass: "#D9B777",
  case: "#765037",
  caseLight: "#A8794E",
};

function material(color: string, roughness = 0.65, metalness = 0) {
  return new THREE.MeshStandardMaterial({color, roughness, metalness});
}

function attachCostume(figure: ReturnType<typeof createFigure>) {
  const geo = new Set<THREE.BufferGeometry>();
  const mats = new Set<THREE.Material>();
  const shirt = material(materials.shirt, 0.62);
  const shirtLight = material(materials.shirtLight, 0.62);
  const shirtDark = material(materials.shirtDark, 0.68);
  const pants = material(materials.pants, 0.75);
  const pantsLight = material(materials.pantsLight, 0.72);
  const shoe = material(materials.shoe, 0.48);
  const sole = material(materials.sole, 0.55);
  const glove = material(materials.glove, 0.45);
  const skin = material(materials.skin, 0.72);
  const hair = material(materials.hair, 0.8);
  const eye = new THREE.MeshBasicMaterial({color: materials.eye});
  const facePlate = new THREE.MeshBasicMaterial({color: "#F7FAFC"});
  const openEyeMeshes: THREE.Object3D[] = [];
  const closedEyeMeshes: THREE.Object3D[] = [];
  const mouth = new THREE.MeshBasicMaterial({color: materials.mouth});
  const brass = material(materials.brass, 0.32, 0.62);
  const caseMat = material(materials.case, 0.42, 0.08);
  const caseLight = material(materials.caseLight, 0.38, 0.3);
  [shirt, shirtLight, shirtDark, pants, pantsLight, shoe, sole, glove, skin, hair, eye, facePlate, mouth, brass, caseMat, caseLight].forEach(m => mats.add(m));

  const addMesh = (
    parent: THREE.Object3D,
    geometry: THREE.BufferGeometry,
    mat: THREE.Material,
    position: [number, number, number],
    scale: [number, number, number] = [1, 1, 1],
    rotation: [number, number, number] = [0, 0, 0],
  ) => {
    geo.add(geometry);
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(...position);
    mesh.scale.set(...scale);
    mesh.rotation.set(...rotation);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const capsule = (
    parent: THREE.Object3D,
    radius: number,
    totalLength: number,
    mat: THREE.Material,
    position: [number, number, number],
    scale: [number, number, number] = [1, 1, 1],
    rotation: [number, number, number] = [0, 0, 0],
  ) => {
    const cylinderLength = Math.max(0.005, totalLength - 2 * radius);
    return addMesh(parent, new THREE.CapsuleGeometry(radius, cylinderLength, 5, 12), mat, position, scale, rotation);
  };

  const bones = figure.bones;
  // The upstream figure factory gives us the entire parent/child joint graph.
  // Hide its diagnostic anatomy layers and dress the same live hierarchy.
  figure.setLayerVisible("skeleton", false);
  figure.setLayerVisible("flesh", false);
  figure.setLayerVisible("muscle", false);

  // Pelvis and a single continuous polo shell spanning the lumbar and thoracic spine.
  addMesh(bones.hip, new THREE.SphereGeometry(1, 28, 20), pants, [0, -0.015, 0], [0.225, 0.13, 0.15]);
  capsule(bones.hip, 0.205, 0.70, shirt, [0, 0.355, 0], [1, 1.0, 0.90]);
  addMesh(bones.hip, new THREE.BoxGeometry(0.22, 0.035, 0.018), shirtDark, [0, 0.10, 0.19]);
  addMesh(bones.hip, new THREE.BoxGeometry(0.12, 0.14, 0.016), shirtLight, [-0.105, 0.34, 0.184]);
  addMesh(bones.hip, new THREE.BoxGeometry(0.052, 0.09, 0.025), shirtDark, [0, 0.58, 0.10]);

  // Clavicles, upper-arm fabric and forearms are attached to separate pivots.
  for (const side of ["l", "r"] as const) {
    const upper = bones[side + "UpperArm"];
    const forearm = bones[side + "Forearm"];
    capsule(upper, 0.091, 0.315, shirtLight, [0, -0.145, 0], [1, 1, 0.92]);
    capsule(forearm, 0.060, 0.265, skin, [0, -0.125, 0.004], [1, 1, 0.90]);
    addMesh(upper, new THREE.SphereGeometry(1, 16, 12), shirt, [0, -0.015, 0], [0.105, 0.10, 0.10]);
    // Cuff gives a readable transition into the gloves.
    capsule(forearm, 0.064, 0.045, shirtDark, [0, -0.235, 0.005]);
  }

  // Trouser legs use independent femur and shin bones, preserving knee bends.
  for (const side of ["l", "r"] as const) {
    const thigh = bones[side + "Thigh"];
    const shin = bones[side + "Shin"];
    const foot = bones[side + "Foot"];
    capsule(thigh, 0.105, 0.455, pants, [0, -0.215, 0], [1, 1, 0.92]);
    capsule(shin, 0.076, 0.435, pantsLight, [0, -0.205, 0], [1, 1, 0.92]);
    addMesh(foot, new THREE.BoxGeometry(0.19, 0.115, 0.32), shoe, [0, -0.045, 0.09]);
    addMesh(foot, new THREE.BoxGeometry(0.195, 0.035, 0.33), sole, [0, -0.10, 0.095]);
    addMesh(foot, new THREE.BoxGeometry(0.045, 0.018, 0.11), shirtLight, [0, -0.004, 0.13]);
  }

  // White mascot head, dark hair cap, expressive eyes and clean facial marks.
  const head = bones.head;
  addMesh(head, new THREE.SphereGeometry(1, 32, 24), glove, [0, 0.038, 0.012], [0.112, 0.128, 0.106]);
  addMesh(head, new THREE.SphereGeometry(1, 24, 16), hair, [0, 0.142, -0.012], [0.104, 0.030, 0.100]);
  // A shallow, high-contrast face plate makes expressions readable at portrait scale.
  addMesh(head, new THREE.SphereGeometry(1, 28, 20), facePlate, [0, 0.018, 0.112], [0.091, 0.094, 0.018]);
  for (const x of [-0.040, 0.040]) {
    openEyeMeshes.push(addMesh(head, new THREE.SphereGeometry(1, 16, 12), eye, [x, 0.030, 0.130], [0.017, 0.022, 0.008]));
    openEyeMeshes.push(addMesh(head, new THREE.SphereGeometry(1, 10, 8), glove, [x - 0.004, 0.037, 0.137], [0.0055, 0.0065, 0.003]));
    closedEyeMeshes.push(addMesh(head, new THREE.BoxGeometry(0.040, 0.009, 0.006), eye, [x, 0.025, 0.132], [1, 1, 1], [0, 0, x < 0 ? -0.13 : 0.13]));
    addMesh(head, new THREE.BoxGeometry(0.045, 0.009, 0.006), hair, [x, 0.066, 0.128], [1, 1, 1], [0, 0, x < 0 ? -0.12 : 0.12]);
  }
  addMesh(head, new THREE.SphereGeometry(1, 12, 10), skin, [0, -0.005, 0.137], [0.012, 0.015, 0.010]);
  addMesh(head, new THREE.SphereGeometry(1, 16, 10), mouth, [0, -0.040, 0.129], [0.030, 0.008, 0.004]);

  // The stylized mascot can be seen from either side during camera moves.
  // Mirror the same face so the expression remains readable from both front and back.
  addMesh(head, new THREE.SphereGeometry(1, 28, 20), facePlate, [0, 0.018, -0.112], [0.091, 0.094, 0.018]);
  for (const x of [-0.040, 0.040]) {
    openEyeMeshes.push(addMesh(head, new THREE.SphereGeometry(1, 16, 12), eye, [x, 0.030, -0.130], [0.017, 0.022, 0.008]));
    openEyeMeshes.push(addMesh(head, new THREE.SphereGeometry(1, 10, 8), glove, [x - 0.004, 0.037, -0.137], [0.0055, 0.0065, 0.003]));
    closedEyeMeshes.push(addMesh(head, new THREE.BoxGeometry(0.040, 0.009, 0.006), eye, [x, 0.025, -0.132], [1, 1, 1], [0, 0, x < 0 ? -0.13 : 0.13]));
    addMesh(head, new THREE.BoxGeometry(0.045, 0.009, 0.006), hair, [x, 0.066, -0.128], [1, 1, 1], [0, 0, x < 0 ? -0.12 : 0.12]);
  }
  addMesh(head, new THREE.SphereGeometry(1, 12, 10), skin, [0, -0.005, -0.137], [0.012, 0.015, 0.010]);
  addMesh(head, new THREE.SphereGeometry(1, 16, 10), mouth, [0, -0.040, -0.129], [0.030, 0.008, 0.004]);

  // The ossature source includes three joints per finger and a separate toe chain.
  // White segmented gloves keep those joints visible and make the final thumb pose readable.
  for (const side of ["l", "r"] as const) {
    const hand = bones[side + "Hand"];
    addMesh(hand, new THREE.SphereGeometry(1, 20, 16), glove, [0, -0.045, 0.025], [0.052, 0.074, 0.036]);
    for (const finger of ["Thumb", "Index", "Middle", "Ring", "Pinky"]) {
      for (const segment of [1, 2, 3]) {
        const id = side + finger + segment;
        const def = BONE_DEFS.find(b => b.id === id);
        if (!def) continue;
        capsule(bones[id], Math.max(0.006, def.radius * 1.8), Math.max(0.025, def.length), glove, [0, -def.length / 2, 0.005]);
      }
    }
  }

  // A real 3D briefcase is parented to the right hand and disappears after clock-out.
  const briefcase = new THREE.Group();
  briefcase.position.set(0.02, -0.19, 0.10);
  briefcase.rotation.x = 0.04;
  bones.rHand.add(briefcase);
  addMesh(briefcase, new THREE.BoxGeometry(0.30, 0.22, 0.085), caseMat, [0, -0.04, 0]);
  addMesh(briefcase, new THREE.BoxGeometry(0.11, 0.018, 0.018), brass, [0, -0.04, 0.052]);
  const handle = addMesh(briefcase, new THREE.TorusGeometry(0.055, 0.009, 8, 20, Math.PI), caseLight, [0, 0.075, 0]);
  handle.rotation.z = Math.PI;

  const setCasual = (value: boolean) => {
    shirt.color.set(value ? "#D7E8F8" : materials.shirt);
    shirtLight.color.set(value ? "#EEF5FC" : materials.shirtLight);
  };
  const setEyesOpen = (value: boolean) => {
    openEyeMeshes.forEach(mesh => { mesh.visible = value; });
    closedEyeMeshes.forEach(mesh => { mesh.visible = !value; });
  };
  const disposeCostume = () => {
    for (const geometry of geo) geometry.dispose();
    for (const mat of mats) mat.dispose();
  };
  return {disposeCostume, briefcase, setCasual, setEyesOpen};
}


export function solveTwoBoneIK(
  upper: THREE.Group,
  targetWorld: THREE.Vector3,
  poleWorld: THREE.Vector3,
  upperLength: number,
  lowerLength: number,
) {
  const parent = upper.parent;
  if (!parent) throw new Error("IK upper-arm must have a parent pivot");
  parent.updateWorldMatrix(true, false);
  const shoulderInParent = upper.position.clone();
  const targetInParent = parent.worldToLocal(targetWorld.clone());
  const poleInParent = parent.worldToLocal(poleWorld.clone()).sub(shoulderInParent);
  const targetVector = targetInParent.sub(shoulderInParent);
  const rawDistance = targetVector.length();
  const distance = THREE.MathUtils.clamp(
    rawDistance,
    Math.abs(upperLength - lowerLength) + 0.001,
    upperLength + lowerLength - 0.001,
  );
  const direction = targetVector.normalize();
  const poleDirection = poleInParent.lengthSq() > 1e-8 ? poleInParent.normalize() : new THREE.Vector3(0, 0, 1);
  const planeNormal = direction.clone().cross(poleDirection);
  if (planeNormal.lengthSq() < 1e-8) planeNormal.set(0, 0, 1);
  planeNormal.normalize();
  const bendDirection = planeNormal.clone().cross(direction).normalize();
  const along = (upperLength * upperLength + distance * distance - lowerLength * lowerLength) / (2 * distance);
  const bendHeight = Math.sqrt(Math.max(0, upperLength * upperLength - along * along));
  const elbowPoint = shoulderInParent.clone()
    .add(direction.clone().multiplyScalar(along))
    .add(bendDirection.multiplyScalar(bendHeight));
  const upperDirection = elbowPoint.sub(shoulderInParent).normalize();
  const down = new THREE.Vector3(0, -1, 0);
  const upperRotation = new THREE.Quaternion().setFromUnitVectors(down, upperDirection);

  upper.quaternion.copy(upperRotation);
  upper.updateWorldMatrix(true, false);
  const targetInUpper = upper.worldToLocal(targetWorld.clone());
  const elbowOrigin = new THREE.Vector3(0, -upperLength, 0);
  const lowerDirection = targetInUpper.sub(elbowOrigin).normalize();
  const lowerRotation = new THREE.Quaternion().setFromUnitVectors(down, lowerDirection);
  return {upperRotation, lowerRotation};
}

function smooth01(value: number) {
  const t = THREE.MathUtils.clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

export const OssatureCharacter3D: FC<{pose: MotionPose3D; casual?: boolean}> = ({pose, casual = false}) => {
  const frame = useCurrentFrame();
  const bundle = useMemo<FigureBundle>(() => {
    const figure = createFigure();
    const costume = attachCostume(figure);
    return {figure, ...costume};
  }, []);

  useEffect(() => () => {
    bundle.disposeCostume();
    bundle.figure.dispose();
  }, [bundle]);

  const {figure, briefcase} = bundle;
  bundle.setCasual(casual);
  bundle.setEyesOpen(pose.eyesOpen > 0.4);
  const bones = figure.bones;
  const defaults = useMemo(() => Object.fromEntries(BONE_DEFS.map(def => [def.id, def.rotation])), []);

  // Reset from immutable bind rotations, then apply the sampled Remotion pose.
  // This is intentionally render-time and frame deterministic: never delta-time driven.
  for (const def of BONE_DEFS) {
    const bone = bones[def.id];
    const base = defaults[def.id] as [number, number, number];
    bone.rotation.set(base[0], base[1], base[2]);
  }

  figure.root.position.set(pose.x, pose.y - 1.12 + pose.bob, pose.z);
  figure.root.rotation.set(0, 0, 0);
  bones.hip.rotation.z = pose.rootRotation;
  bones.spine1.rotation.z += pose.torsoLean * 0.22;
  bones.spine2.rotation.z += pose.torsoLean * 0.48;
  bones.spine3.rotation.z += pose.torsoLean * 0.30;
  bones.neck.rotation.z = pose.headTilt * 0.18;
  bones.head.rotation.z = pose.headTilt * 0.72;
  bones.head.rotation.y = pose.headYaw;

  bones.lClavicle.rotation.z = -0.04 + pose.leftShoulder * 0.06;
  bones.rClavicle.rotation.z = 0.04 + pose.rightShoulder * 0.06;
  bones.lUpperArm.rotation.z = pose.leftShoulder;
  bones.rUpperArm.rotation.z = pose.rightShoulder;
  bones.lForearm.rotation.z = pose.leftElbow;
  bones.rForearm.rotation.z = pose.rightElbow;

  bones.lThigh.rotation.x = pose.leftHip;
  bones.rThigh.rotation.x = pose.rightHip;
  bones.lShin.rotation.x = pose.leftKnee;
  bones.rShin.rotation.x = pose.rightKnee;
  bones.lFoot.rotation.x = -pose.leftHip * 0.18 - pose.leftKnee * 0.22;
  bones.rFoot.rotation.x = -pose.rightHip * 0.18 - pose.rightKnee * 0.22;
  bones.lToes.rotation.x = Math.max(0, pose.leftKnee) * 0.10;
  bones.rToes.rotation.x = Math.max(0, pose.rightKnee) * 0.10;

  // Gentle secondary motion from the upstream procedural motion functions.
  const walkTime = frame / 30;
  if (frame >= 120 && frame < 330) {
    for (const [id, target] of [["spine1", bones.spine1], ["spine2", bones.spine2], ["spine3", bones.spine3], ["head", bones.head]] as const) {
      const delta = animationDelta("walk", id, walkTime);
      target.rotation.y += delta.y * 0.20;
      target.rotation.x += delta.x * 0.16;
    }
  } else {
    const idle = animationDelta("neutral", "spine2", walkTime);
    bones.spine2.rotation.x += idle.x * pose.breathing;
  }

  const thumb = pose.thumbsUp;
  bones.lThumb1.rotation.x += -0.95 * thumb;
  bones.lThumb2.rotation.x += -0.44 * thumb;
  bones.lThumb3.rotation.x += -0.24 * thumb;
  for (const id of ["lIndex1", "lMiddle1", "lRing1", "lPinky1"]) {
    bones[id].rotation.x += 0.74 * thumb;
  }
  for (const id of ["lIndex2", "lMiddle2", "lRing2", "lPinky2"]) {
    bones[id].rotation.x += 0.42 * thumb;
  }
  // Office typing uses two-bone IK so both palms actually reach the keyboard.
  if (frame < 56) {
    figure.root.updateMatrixWorld(true);
    const tap = Math.sin(frame * 0.72) * 0.009;
    const armTargets = [
      {upper: bones.lUpperArm, lower: bones.lForearm, side: -1 as const, target: new THREE.Vector3(-0.54 + tap, 1.325 + tap, 0.70)},
      {upper: bones.rUpperArm, lower: bones.rForearm, side: 1 as const, target: new THREE.Vector3(-0.20 - tap, 1.325 - tap, 0.70)},
    ];
    for (const arm of armTargets) {
      const shoulder = arm.upper.getWorldPosition(new THREE.Vector3());
      const pole = shoulder.clone().add(new THREE.Vector3(arm.side * 0.34, -0.12, 0.30));
      const ik = solveTwoBoneIK(arm.upper, arm.target, pole, 0.29, 0.26);
      const release = smooth01((frame - 46) / 10);
      const directUpper = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, arm.side < 0 ? pose.leftShoulder : pose.rightShoulder));
      const directLower = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, arm.side < 0 ? pose.leftElbow : pose.rightElbow));
      arm.upper.quaternion.slerpQuaternions(ik.upperRotation, directUpper, release);
      arm.lower.quaternion.slerpQuaternions(ik.lowerRotation, directLower, release);
    }
    for (const side of ["l", "r"] as const) {
      for (const [index, finger] of ["Index", "Middle", "Ring", "Pinky"].entries()) {
        const phase = frame * 0.92 + index * 1.35 + (side === "l" ? 0 : Math.PI);
        bones[side + finger + "1"].rotation.x += Math.sin(phase) * 0.16;
        bones[side + finger + "2"].rotation.x += Math.max(0, Math.cos(phase)) * 0.12;
      }
    }
    figure.root.updateMatrixWorld(true);
  }

  briefcase.visible = pose.briefcase > 0.5;

  return <primitive object={figure.root} dispose={null} />;
};
