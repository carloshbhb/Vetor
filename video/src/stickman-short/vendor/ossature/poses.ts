import type { EulerOffset, PoseId, PoseMap } from "./types";

const D = Math.PI / 180;

function e(x = 0, y = 0, z = 0): EulerOffset {
  return { x: x * D, y: y * D, z: z * D };
}

export const POSES: Record<PoseId, PoseMap> = {
  neutral: {
    lUpperArm: e(6, 0, 8),
    rUpperArm: e(6, 0, -8),
    lForearm: e(8, 0, 4),
    rForearm: e(8, 0, -4),
    lThigh: e(2, 0, 3),
    rThigh: e(4, 0, -4),
    lHand: e(8, 0, 0),
    rHand: e(8, 0, 0),
  },
  tpose: {
    lUpperArm: e(0, 0, -90),
    rUpperArm: e(0, 0, 90),
    lForearm: e(0, 0, 0),
    rForearm: e(0, 0, 0),
    lHand: e(0, 0, 0),
    rHand: e(0, 0, 0),
  },
  hero: {
    hip: e(0, 12, 4),
    spine1: e(-6, 8, -4),
    spine2: e(-4, 6, -3),
    spine3: e(4, 8, 2),
    neck: e(6, -10, 0),
    head: e(-4, -8, 4),
    lClavicle: e(0, 0, 6),
    rClavicle: e(0, 0, -10),
    lUpperArm: e(18, 12, 28),
    rUpperArm: e(-8, -16, -70),
    lForearm: e(18, 0, 8),
    rForearm: e(42, 10, -18),
    lHand: e(10, 0, 8),
    rHand: e(-8, 20, -10),
    lThigh: e(-8, 6, 10),
    rThigh: e(12, -8, -16),
    lShin: e(12, 0, 0),
    rShin: e(4, 0, 0),
    lFoot: e(-4, 0, 0),
    rFoot: e(6, 8, 0),
  },
  walk: {
    lUpperArm: e(6, 0, -8),
    rUpperArm: e(6, 0, 8),
    lForearm: e(-20, 0, 0),
    rForearm: e(-20, 0, 0),
    lThigh: e(-4, 0, 5),
    rThigh: e(6, 0, -5),
    lShin: e(8, 0, 0),
    rShin: e(6, 0, 0),
    lHand: e(-6, 0, 0),
    rHand: e(-6, 0, 0),
  },
  wave: {
    rClavicle: e(0, 0, 8),
    rUpperArm: e(-25, 8, 140),
    rForearm: e(-20, 0, 0),
    rHand: e(0, 0, 0),
    lUpperArm: e(-8, 0, -10),
    lForearm: e(-16, 0, 0),
    spine3: e(0, -8, 4),
    head: e(0, 12, -4),
  },
  sit: {
    hip: e(6, 0, 0),
    spine1: e(-10, 0, 0),
    spine2: e(-4, 0, 0),
    spine3: e(8, 0, 0),
    neck: e(6, 0, 0),
    lUpperArm: e(-14, 0, -10),
    rUpperArm: e(-14, 0, 10),
    lForearm: e(-78, 0, 6),
    rForearm: e(-78, 0, -6),
    lHand: e(-8, 0, 0),
    rHand: e(-8, 0, 0),
    lThigh: e(-80, 0, 6),
    rThigh: e(-78, 0, -6),
    lShin: e(82, 0, 0),
    rShin: e(80, 0, 0),
    lFoot: e(-4, 0, 0),
    rFoot: e(-4, 0, 0),
  },
  crouch: {
    hip: e(10, 0, 0),
    spine1: e(24, 0, 0),
    spine2: e(12, 0, 0),
    spine3: e(8, 0, 0),
    neck: e(-8, 0, 0),
    head: e(10, 0, 0),
    lUpperArm: e(-38, 0, -16),
    rUpperArm: e(-38, 0, 16),
    lForearm: e(-48, 0, 0),
    rForearm: e(-48, 0, 0),
    lThigh: e(-72, 0, 10),
    rThigh: e(-70, 0, -10),
    lShin: e(108, 0, 0),
    rShin: e(106, 0, 0),
    lFoot: e(-34, 0, 0),
    rFoot: e(-34, 0, 0),
  },
  think: {
    spine1: e(-4, 8, 0),
    spine2: e(-2, 6, 0),
    spine3: e(4, 6, 0),
    neck: e(12, -20, 8),
    head: e(16, -16, 10),
    rClavicle: e(0, 0, 8),
    rUpperArm: e(-48, 22, 62),
    rForearm: e(-100, 12, 10),
    rHand: e(-12, 18, 8),
    lUpperArm: e(-10, 0, -14),
    lForearm: e(-22, 0, 0),
    lThigh: e(4, 0, 4),
    rThigh: e(6, 0, -3),
  },
  reach: {
    hip: e(-6, 8, 0),
    spine1: e(-14, 10, 0),
    spine2: e(-12, 8, 0),
    spine3: e(-8, 8, 0),
    neck: e(-18, 12, 0),
    head: e(-12, 14, 0),
    rClavicle: e(-8, 0, 12),
    rUpperArm: e(-125, 8, 28),
    rForearm: e(-18, 0, 0),
    rHand: e(-8, 0, 0),
    lUpperArm: e(-16, 6, -12),
    lForearm: e(-20, 0, 0),
    lThigh: e(-8, 6, 8),
    rThigh: e(8, -6, -8),
  },
  guard: {
    hip: e(6, -6, 0),
    spine1: e(6, -4, 0),
    spine2: e(4, -2, 0),
    spine3: e(4, 4, 0),
    neck: e(4, 8, 0),
    head: e(-4, 8, 0),
    lClavicle: e(0, 0, -6),
    rClavicle: e(0, 0, 6),
    lUpperArm: e(-72, 8, -48),
    rUpperArm: e(-68, -8, 50),
    lForearm: e(-82, 0, 8),
    rForearm: e(-86, 0, -8),
    lHand: e(-8, 12, 0),
    rHand: e(-8, -12, 0),
    lThigh: e(-22, 8, 10),
    rThigh: e(-12, -8, -12),
    lShin: e(32, 0, 0),
    rShin: e(16, 0, 0),
    lFoot: e(-8, 0, 0),
    rFoot: e(-4, 8, 0),
  },
};

export const WALK_FREQ = 2.45;
export const WALK_STRIDE = 0.58;

/** Drop the hips when both feet are planted so the stance foot stays on the ground. */
export function walkRootDrop(time: number): number {
  const s = Math.sin(time * WALK_FREQ);
  return -(1 - Math.cos(Math.abs(s) * WALK_STRIDE)) * 0.8;
}

export const POSE_ROOT_Y: Record<PoseId, number> = {
  neutral: 0,
  tpose: 0,
  hero: 0,
  walk: 0,
  wave: 0,
  sit: -0.41,
  crouch: -0.4,
  think: 0,
  reach: 0,
  guard: -0.06,
};

export function getPose(id: PoseId): PoseMap {
  return POSES[id] ?? POSES.neutral;
}

export function emptyEuler(): EulerOffset {
  return { x: 0, y: 0, z: 0 };
}

export function addEuler(a: EulerOffset | undefined, b: EulerOffset | undefined): EulerOffset {
  return {
    x: (a?.x ?? 0) + (b?.x ?? 0),
    y: (a?.y ?? 0) + (b?.y ?? 0),
    z: (a?.z ?? 0) + (b?.z ?? 0),
  };
}

/** Procedural extras layered on top of a pose. Returns radians. */
export function animationDelta(pose: PoseId, id: string, time: number): EulerOffset {
  const out = emptyEuler();
  if (pose === "neutral") {
    const b = Math.sin(time * 1.35) * 0.018;
    if (id === "spine1") out.x += b;
    if (id === "spine2") out.x += b * 0.8;
    if (id === "spine3") out.x += b * 0.5;
    if (id === "neck") out.x -= b * 0.4;
    if (id === "lUpperArm" || id === "rUpperArm") out.z += id === "lUpperArm" ? b : -b;
  }
  if (pose === "walk") {
    const t = time * WALK_FREQ;
    const s = Math.sin(t);
    const c = Math.cos(t);
    const swingL = Math.max(0, c);
    const swingR = Math.max(0, -c);
    if (id === "hip") {
      out.y = s * 0.1;
      out.z = c * 0.05;
      out.x = 0.035;
    }
    if (id === "spine1") {
      out.y = -s * 0.12;
      out.x = 0.03;
    }
    if (id === "spine2") out.y = -s * 0.08;
    if (id === "spine3") out.y = s * 0.08;
    if (id === "head") out.y = s * 0.05;
    if (id === "lThigh") {
      out.x = s * -0.58;
      out.z = 0.05;
    }
    if (id === "rThigh") {
      out.x = s * 0.58;
      out.z = -0.05;
    }
    if (id === "lShin") out.x = swingL * 1.05 + Math.max(0, -s) * 0.22;
    if (id === "rShin") out.x = swingR * 1.05 + Math.max(0, s) * 0.22;
    if (id === "lFoot") out.x = -s * 0.28 + swingL * -0.18;
    if (id === "rFoot") out.x = s * 0.28 + swingR * -0.18;
    if (id === "lToes") out.x = Math.max(0, -s) * 0.3;
    if (id === "rToes") out.x = Math.max(0, s) * 0.3;
    if (id === "lUpperArm") out.x = s * 0.55;
    if (id === "rUpperArm") out.x = s * -0.55;
    if (id === "lForearm") out.x = -0.22 - Math.max(0, s) * 0.34;
    if (id === "rForearm") out.x = -0.22 - Math.max(0, -s) * 0.34;
    if (id === "lHand") out.x = -0.1;
    if (id === "rHand") out.x = -0.1;
  }
  if (pose === "wave") {
    const w = Math.sin(time * 7.2);
    if (id === "rForearm") {
      out.z = w * 0.45;
      out.x = Math.cos(time * 7.2) * 0.12;
    }
    if (id === "rHand") out.z = w * 0.28;
    if (id === "rUpperArm") out.z = Math.sin(time * 7.2) * 0.08;
  }
  return out;
}
