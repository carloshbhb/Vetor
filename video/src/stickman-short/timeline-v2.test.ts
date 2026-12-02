import assert from "node:assert/strict";
import {blendMotionPose3D, sampleStickmanMotion3D, type MotionPose3D} from "./CharacterRig3D";
import {STICKMAN_SHORT, SCENE_TIMELINE, assertStickmanTimeline} from "./timeline";
import {BONE_DEFS} from "./vendor/ossature/bones";
import * as THREE from "three";
import {solveTwoBoneIK, MASCOT_TORSO, MASCOT_FACE} from "./OssatureCharacter3D";

assert.ok(BONE_DEFS.length >= 50, "Ossature humanoid graph must include fine joints");
for (const requiredBone of ["hip", "spine1", "spine2", "spine3", "jaw", "lThumb1", "lThumb3", "rPinky1", "rPinky3", "lToes", "rToes"]) {
  assert.ok(BONE_DEFS.some(bone => bone.id === requiredBone), "missing articulated bone " + requiredBone);
}

const ikRoot = new THREE.Group();
const shoulderPivot = new THREE.Group();
const upperArm = new THREE.Group();
const forearm = new THREE.Group();
const handPivot = new THREE.Group();
ikRoot.add(shoulderPivot);
shoulderPivot.add(upperArm);
upperArm.add(forearm);
forearm.position.y = -0.29;
forearm.add(handPivot);
handPivot.position.y = -0.26;
const handTarget = new THREE.Vector3(0.18, -0.35, 0.13);
const handPole = new THREE.Vector3(-0.14, -0.18, 0.22);
const ikSolution = solveTwoBoneIK(upperArm, handTarget, handPole, 0.29, 0.26);
upperArm.quaternion.copy(ikSolution.upperRotation);
forearm.quaternion.copy(ikSolution.lowerRotation);
ikRoot.updateMatrixWorld(true);
const solvedHand = handPivot.getWorldPosition(new THREE.Vector3());
assert.ok(solvedHand.distanceTo(handTarget) < 0.002, "two-bone IK must place the wrist on its target");


const hipBind = BONE_DEFS.find(bone => bone.id === "hip");
const headBindY = BONE_DEFS
  .filter(bone => ["hip", "spine1", "spine2", "spine3", "neck", "head"].includes(bone.id))
  .reduce((sum, bone) => sum + bone.position[1], 0) + 0.038;
const headBottom = headBindY - 0.145;
const shirtTop = (hipBind?.position[1] ?? 0) + MASCOT_TORSO.centerY + MASCOT_TORSO.totalLength / 2;
assert.ok(shirtTop < headBottom, "shirt silhouette must stop below the skull, not occlude the face");
assert.ok(MASCOT_FACE.plateCenterZ - MASCOT_FACE.plateDepth > MASCOT_TORSO.radius * MASCOT_TORSO.depthScale,
  "front face plate must sit outside the polo shell");
assert.ok(MASCOT_FACE.plateCenterZ - MASCOT_FACE.plateDepth > 0.12,
  "face plate must project beyond the skull surface");

const boneIds = new Set(BONE_DEFS.map(bone => bone.id));
for (const bone of BONE_DEFS) {
  assert.ok(bone.parent === null || boneIds.has(bone.parent), "missing parent for " + bone.id);
  for (const value of [...bone.position, ...bone.rotation, bone.length, bone.radius]) {
    assert.ok(Number.isFinite(value), "invalid bind data for " + bone.id);
  }
}


assert.doesNotThrow(() => assertStickmanTimeline());
assert.equal(STICKMAN_SHORT.durationInFrames, 692);
assert.equal(STICKMAN_SHORT.width, 1080);
assert.equal(STICKMAN_SHORT.height, 1920);
assert.equal(STICKMAN_SHORT.fps, 30);
assert.equal(SCENE_TIMELINE.length, 8);
assert.equal(SCENE_TIMELINE.reduce((sum, scene) => sum + scene.durationInFrames, 0), 692);

const fields: Array<keyof MotionPose3D> = [
  "x", "y", "z", "rootRotation", "torsoLean", "headTilt", "headYaw",
  "leftShoulder", "rightShoulder", "leftElbow", "rightElbow",
  "leftHip", "rightHip", "leftKnee", "rightKnee", "bob", "thumbsUp",
  "briefcase", "breathing", "eyesOpen",
];
const frames: MotionPose3D[] = [];

for (let frame = 0; frame < 692; frame += 1) {
  const pose = sampleStickmanMotion3D(frame);
  for (const key of fields) {
    assert.ok(Number.isFinite(pose[key]), "non-finite " + key + " at frame " + frame);
  }
  assert.ok(pose.thumbsUp >= 0 && pose.thumbsUp <= 1);
  assert.ok(pose.eyesOpen >= 0 && pose.eyesOpen <= 1);
  frames.push(pose);
}

assert.ok(frames[0].leftHip > 0.8 && frames[0].rightHip > 0.8, "opening must be seated");

assert.ok(Math.abs(frames[0].x - (-0.37)) < 0.001, "typing actor must align with the desk keyboard");
assert.ok(Math.abs(frames[0].z - 0.98) < 0.001, "office actor must be on the camera side of the desk");
assert.ok(Math.abs(frames[356].x - 0.35) < 0.001, "sleeping actor must align the head over the pillow");
assert.ok(Math.abs(frames[356].y - 1.28) < 0.001, "sleeping actor must be raised to mattress-top height");
assert.ok(Math.abs(frames[356].z - 1.05) < 0.001, "sleeping actor must be in front of the duvet");

assert.ok(frames[70].leftShoulder < -1.5, "fatigue beat must reach facepalm");
assert.ok(frames[120].briefcase > 0.8, "exit beat must include the briefcase");
assert.ok(Math.abs(frames[356].rootRotation + Math.PI / 2) < 0.001, "sleep pose must be horizontal");
assert.equal(frames[400].eyesOpen, 0, "sleeping character must have closed eyes");
assert.ok(frames[500].eyesOpen > 0.5, "wake-up beat must open the eyes");
assert.ok(frames[500].breathing < frames[400].breathing, "breathing settles after waking");
assert.ok(frames[645].thumbsUp > 0.95, "CTA must finish with a thumbs-up");

for (const [start, end] of [[56, 74], [74, 92], [92, 120], [301, 356], [470, 520], [520, 565], [565, 600], [600, 645]]) {
  for (let frame = start + 1; frame <= end; frame += 1) {
    const prev = frames[frame - 1];
    const next = frames[frame];
    assert.ok(Math.abs(next.rootRotation - prev.rootRotation) < 0.16, "root rotation pop at " + frame);
    assert.ok(Math.abs(next.torsoLean - prev.torsoLean) < 0.14, "torso pop at " + frame);
    assert.ok(Math.abs(next.x - prev.x) < 0.12, "position pop at " + frame);
  }
}

const mid = blendMotionPose3D(frames[355], frames[356], 0.5);
for (const key of fields) assert.ok(Number.isFinite(mid[key]), "blend failed for " + key);

console.log("Stickman Motion Engine V2: 692 deterministic frames; finite rig state; acting beats and transitions passed.");
