import * as THREE from "three";
import { BONE_DEFS, BONE_BY_ID } from "./bones";
import type { Axis, FigureStyle, Layer } from "./types";

export interface FigureHandle {
  root: THREE.Group;
  bones: Record<string, THREE.Group>;
  setLayerVisible: (layer: Layer, visible: boolean) => void;
  setStyle: (style: FigureStyle) => void;
  setHighlight: (id: string | null) => void;
  setXray: (on: boolean) => void;
  dispose: () => void;
}

interface Track {
  geos: THREE.BufferGeometry[];
  mats: THREE.Material[];
}

function geo<T extends THREE.BufferGeometry>(track: Track, g: T): T {
  track.geos.push(g);
  return g;
}

function mat<T extends THREE.Material>(track: Track, m: T): T {
  track.mats.push(m);
  return m;
}

function alignAxis(obj: THREE.Object3D, axis: Axis) {
  switch (axis) {
    case "-y":
      break;
    case "y":
      obj.rotation.x = Math.PI;
      break;
    case "-x":
      obj.rotation.z = -Math.PI / 2;
      break;
    case "x":
      obj.rotation.z = Math.PI / 2;
      break;
    case "z":
      obj.rotation.x = -Math.PI / 2;
      break;
    case "-z":
      obj.rotation.x = Math.PI / 2;
      break;
  }
}

function tag(
  obj: THREE.Object3D,
  layer: Layer,
  extra?: { anatomy?: boolean; boneId?: string },
) {
  obj.userData.layer = layer;
  if (extra?.anatomy) obj.userData.anatomyOnly = true;
  if (extra?.boneId) obj.userData.boneId = extra.boneId;
  obj.traverse((child) => {
    child.userData.layer = layer;
    if (extra?.anatomy) child.userData.anatomyOnly = true;
    if (extra?.boneId) child.userData.boneId = extra.boneId;
  });
}

function enableShadow(mesh: THREE.Mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
}

export function createFigure(): FigureHandle {
  const track: Track = { geos: [], mats: [] };

  const sphere = geo(track, new THREE.SphereGeometry(1, 16, 12));
  const cyl = geo(track, new THREE.CylinderGeometry(1, 1, 1, 10));
  const box = geo(track, new THREE.BoxGeometry(1, 1, 1));
  const cap = geo(track, new THREE.CapsuleGeometry(1, 1, 4, 8));
  const boneMat = mat(
    track,
    new THREE.MeshStandardMaterial({
      color: 0xe8dcc8,
      roughness: 0.52,
      metalness: 0.04,
      envMapIntensity: 0.4,
    }),
  );
  const boneHighlight = mat(
    track,
    new THREE.MeshStandardMaterial({
      color: 0xf4eee4,
      roughness: 0.38,
      metalness: 0.08,
      emissive: 0xc8c0b0,
      emissiveIntensity: 0.35,
    }),
  );
  const jointMat = mat(
    track,
    new THREE.MeshStandardMaterial({
      color: 0xd9cbb6,
      roughness: 0.62,
      metalness: 0.02,
    }),
  );
  const darkMat = mat(
    track,
    new THREE.MeshStandardMaterial({
      color: 0x1a1612,
      roughness: 0.85,
      metalness: 0,
    }),
  );
  const fleshMat = mat(
    track,
    new THREE.MeshStandardMaterial({
      color: 0xc4a494,
      roughness: 0.72,
      metalness: 0,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const muscleMat = mat(
    track,
    new THREE.MeshStandardMaterial({
      color: 0x6b3034,
      roughness: 0.7,
      metalness: 0.02,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  const woodMat = mat(
    track,
    new THREE.MeshStandardMaterial({
      color: 0x8a6a48,
      roughness: 0.68,
      metalness: 0.04,
    }),
  );

  const root = new THREE.Group();
  root.name = "figure";
  const bones: Record<string, THREE.Group> = {};

  for (const def of BONE_DEFS) {
    const g = new THREE.Group();
    g.name = def.id;
    g.position.set(...def.position);
    g.rotation.set(...def.rotation);
    g.userData.boneId = def.id;
    bones[def.id] = g;
  }
  for (const def of BONE_DEFS) {
    const g = bones[def.id];
    if (def.parent) bones[def.parent].add(g);
    else root.add(g);
  }

  function meshOf(
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    scale: [number, number, number],
    pos?: [number, number, number],
  ) {
    const m = new THREE.Mesh(geometry, material);
    m.scale.set(...scale);
    if (pos) m.position.set(...pos);
    enableShadow(m);
    return m;
  }

  function addLongBone(parent: THREE.Group, length: number, radius: number, axis: Axis, boneId: string) {
    const g = new THREE.Group();
    alignAxis(g, axis);
    const shaft = meshOf(cyl, boneMat, [radius * 0.72, length * 0.8, radius * 0.72], [0, -length * 0.5, 0]);
    const head = meshOf(sphere, jointMat, [radius * 1.35, radius * 1.35, radius * 1.35]);
    const end = meshOf(sphere, jointMat, [radius * 1.2, radius * 1.15, radius * 1.25], [0, -length, 0]);
    g.add(shaft, head, end);
    tag(g, "skeleton", { boneId });
    parent.add(g);
  }

  function addFleshCapsule(parent: THREE.Group, length: number, radius: number, axis: Axis, boneId: string) {
    const g = new THREE.Group();
    alignAxis(g, axis);
    const cylLen = Math.max(0.001, length - radius * 2);
    const geom = geo(track, new THREE.CapsuleGeometry(radius, cylLen, 3, 8));
    const body = new THREE.Mesh(geom, fleshMat);
    body.position.y = -length * 0.5;
    enableShadow(body);
    g.add(body);
    tag(g, "flesh", { boneId });
    parent.add(g);
  }

  function addMuscle(parent: THREE.Group, length: number, radius: number, axis: Axis, boneId: string, bulge = 1.35) {
    const g = new THREE.Group();
    alignAxis(g, axis);
    const r = radius * bulge;
    const cylLen = Math.max(0.001, length * 0.55);
    const geom = geo(track, new THREE.CapsuleGeometry(r, cylLen, 3, 8));
    const body = new THREE.Mesh(geom, muscleMat);
    body.position.y = -length * 0.42;
    enableShadow(body);
    g.add(body);
    tag(g, "muscle", { boneId });
    parent.add(g);
  }

  // --- Anatomical extras ---
  function addSkull(head: THREE.Group) {
    const g = new THREE.Group();
    g.position.set(0, 0.04, 0.01);
    const cranium = meshOf(sphere, boneMat, [0.078, 0.092, 0.09], [0, 0.03, 0]);
    const occiput = meshOf(sphere, boneMat, [0.07, 0.068, 0.072], [0, 0.01, -0.02]);
    const face = meshOf(sphere, boneMat, [0.055, 0.05, 0.05], [0, -0.01, 0.04]);
    const brow = meshOf(box, boneMat, [0.1, 0.018, 0.03], [0, 0.03, 0.072]);
    const zygL = meshOf(sphere, boneMat, [0.022, 0.018, 0.028], [-0.055, 0.0, 0.05]);
    const zygR = meshOf(sphere, boneMat, [0.022, 0.018, 0.028], [0.055, 0.0, 0.05]);
    const orbitL = meshOf(sphere, darkMat, [0.022, 0.02, 0.016], [-0.03, 0.018, 0.078]);
    const orbitR = meshOf(sphere, darkMat, [0.022, 0.02, 0.016], [0.03, 0.018, 0.078]);
    const nasal = meshOf(box, boneMat, [0.016, 0.032, 0.028], [0, 0.0, 0.088]);
    const maxilla = meshOf(box, boneMat, [0.05, 0.028, 0.04], [0, -0.028, 0.06]);
    g.add(cranium, occiput, face, brow, zygL, zygR, orbitL, orbitR, nasal, maxilla);
    tag(g, "skeleton", { anatomy: true, boneId: "head" });
    head.add(g);

    const fleshHead = meshOf(sphere, fleshMat, [0.095, 0.115, 0.11], [0, 0.05, 0.02]);
    tag(fleshHead, "flesh", { boneId: "head" });
    head.add(fleshHead);
  }

  function addJaw(jaw: THREE.Group) {
    const g = new THREE.Group();
    const body = meshOf(box, boneMat, [0.09, 0.028, 0.055], [0, -0.01, 0.03]);
    const ramusL = meshOf(box, boneMat, [0.018, 0.055, 0.028], [-0.042, 0.018, 0.0]);
    const ramusR = meshOf(box, boneMat, [0.018, 0.055, 0.028], [0.042, 0.018, 0.0]);
    const chin = meshOf(sphere, boneMat, [0.022, 0.016, 0.02], [0, -0.02, 0.055]);
    g.add(body, ramusL, ramusR, chin);
    tag(g, "skeleton", { anatomy: true, boneId: "jaw" });
    jaw.add(g);
  }

  function addPelvis(hip: THREE.Group) {
    const g = new THREE.Group();
    const sacrum = meshOf(box, boneMat, [0.05, 0.09, 0.04], [0, 0.02, -0.02]);
    const iliumL = meshOf(sphere, boneMat, [0.07, 0.08, 0.04], [-0.08, 0.03, -0.01]);
    iliumL.rotation.z = 0.45;
    const iliumR = meshOf(sphere, boneMat, [0.07, 0.08, 0.04], [0.08, 0.03, -0.01]);
    iliumR.rotation.z = -0.45;
    const pubis = meshOf(box, boneMat, [0.07, 0.03, 0.04], [0, -0.05, 0.03]);
    const acetL = meshOf(sphere, jointMat, [0.035, 0.035, 0.035], [-0.1, -0.02, 0.01]);
    const acetR = meshOf(sphere, jointMat, [0.035, 0.035, 0.035], [0.1, -0.02, 0.01]);
    g.add(sacrum, iliumL, iliumR, pubis, acetL, acetR);
    tag(g, "skeleton", { anatomy: true, boneId: "hip" });
    hip.add(g);

    const fleshPelvis = meshOf(sphere, fleshMat, [0.16, 0.11, 0.12], [0, 0.0, 0.01]);
    tag(fleshPelvis, "flesh", { boneId: "hip" });
    hip.add(fleshPelvis);

    const glute = meshOf(cap, muscleMat, [0.14, 0.06, 0.1], [0, -0.04, -0.04]);
    tag(glute, "muscle", { boneId: "hip" });
    hip.add(glute);
  }

  function addRibcage(spine2: THREE.Group) {
    const g = new THREE.Group();
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      const y = 0.09 - t * 0.2;
      const sx = 0.105 + Math.sin(t * Math.PI) * 0.055;
      const sz = 0.09 + Math.sin(t * Math.PI) * 0.042;
      const drop = 0.012 + t * 0.04;
      for (const side of [-1, 1] as const) {
        const pts: THREE.Vector3[] = [];
        for (let k = 0; k <= 12; k++) {
          const a = (k / 12) * Math.PI * 0.88;
          const x = side * Math.sin(a) * sx;
          const z = -Math.cos(a) * sz + 0.02;
          const yy = -Math.sin(a) * drop;
          pts.push(new THREE.Vector3(x, yy, z));
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const tube = geo(track, new THREE.TubeGeometry(curve, 16, 0.0062, 5, false));
        const rib = new THREE.Mesh(tube, boneMat);
        rib.position.y = y;
        enableShadow(rib);
        g.add(rib);
      }
    }
    const sternum = meshOf(box, boneMat, [0.018, 0.155, 0.012], [0, -0.02, 0.108]);
    g.add(sternum);
    tag(g, "skeleton", { anatomy: true, boneId: "spine2" });
    spine2.add(g);

    const thorax = meshOf(sphere, fleshMat, [0.14, 0.148, 0.118], [0, 0.0, 0.03]);
    tag(thorax, "flesh", { boneId: "spine2" });
    spine2.add(thorax);

    const pec = meshOf(cap, muscleMat, [0.15, 0.04, 0.07], [0, 0.04, 0.08]);
    pec.rotation.x = Math.PI / 2;
    tag(pec, "muscle", { boneId: "spine2" });
    spine2.add(pec);
  }

  function addVertebrae(parent: THREE.Group, count: number, spacing: number, boneId: string) {
    const g = new THREE.Group();
    for (let i = 0; i < count; i++) {
      const v = meshOf(box, boneMat, [0.032, 0.016, 0.028], [0, i * spacing, 0]);
      const disc = meshOf(cyl, jointMat, [0.02, 0.006, 0.02], [0, i * spacing + spacing * 0.4, 0]);
      g.add(v, disc);
    }
    tag(g, "skeleton", { anatomy: true, boneId });
    parent.add(g);
  }

  function addScapula(clav: THREE.Group, side: 1 | -1, boneId: string) {
    const blade = meshOf(box, boneMat, [0.09, 0.012, 0.12], [side * 0.02, -0.05, -0.06]);
    blade.rotation.set(0.4, side * 0.35, side * 0.2);
    tag(blade, "skeleton", { anatomy: true, boneId });
    clav.add(blade);
  }

  function addHandPlate(hand: THREE.Group, boneId: string) {
    const palm = meshOf(box, boneMat, [0.055, 0.07, 0.018], [0, -0.04, 0]);
    tag(palm, "skeleton", { anatomy: true, boneId });
    hand.add(palm);
    const fleshPalm = meshOf(box, fleshMat, [0.07, 0.085, 0.03], [0, -0.04, 0]);
    tag(fleshPalm, "flesh", { boneId });
    hand.add(fleshPalm);
  }

  addSkull(bones.head);
  addJaw(bones.jaw);
  addPelvis(bones.hip);
  addRibcage(bones.spine2);
  addVertebrae(bones.spine1, 4, 0.024, "spine1");
  addVertebrae(bones.spine2, 5, 0.022, "spine2");
  addVertebrae(bones.neck, 4, 0.016, "neck");
  addScapula(bones.lClavicle, -1, "lClavicle");
  addScapula(bones.rClavicle, 1, "rClavicle");
  addHandPlate(bones.lHand, "lHand");
  addHandPlate(bones.rHand, "rHand");

  const abs = meshOf(cap, muscleMat, [0.09, 0.08, 0.05], [0, 0.05, 0.04]);
  tag(abs, "muscle", { boneId: "spine1" });
  bones.spine1.add(abs);

  const neckFlesh = meshOf(cyl, fleshMat, [0.04, 0.08, 0.04], [0, 0.02, 0]);
  tag(neckFlesh, "flesh", { boneId: "neck" });
  bones.neck.add(neckFlesh);

  for (const def of BONE_DEFS) {
    if (def.kind === "root") continue;
    const g = bones[def.id];
    if (def.kind === "long" || def.kind === "clavicle" || def.kind === "finger" || def.kind === "foot" || def.kind === "neck") {
      addLongBone(g, def.length, def.radius, def.axis, def.id);
    }
    if (def.kind === "long" || def.kind === "clavicle" || def.kind === "neck") {
      const fleshR = def.kind === "clavicle" ? def.radius * 2.2 : def.radius * 2.6;
      addFleshCapsule(g, def.length, fleshR, def.axis, def.id);
    }
    if (def.kind === "finger") {
      addFleshCapsule(g, def.length, def.radius * 1.8, def.axis, def.id);
    }
    if (def.kind === "foot") {
      addFleshCapsule(g, def.length, def.radius * 2.2, def.axis, def.id);
    }
    if (def.kind === "long") {
      const bulge =
        def.id.includes("UpperArm") || def.id.includes("Thigh")
          ? 1.55
          : def.id.includes("Forearm") || def.id.includes("Shin")
            ? 1.35
            : 1.2;
      addMuscle(g, def.length, def.radius * 1.6, def.axis, def.id, bulge);
    }
  }

  // Mannequin wooden balls at joints — shown only in mannequin style
  for (const def of BONE_DEFS) {
    if (!def.selectable) continue;
    if (def.kind === "finger") continue;
    const joint = meshOf(sphere, woodMat, [def.radius * 1.8, def.radius * 1.8, def.radius * 1.8]);
    joint.userData.mannequinOnly = true;
    joint.userData.layer = "skeleton";
    joint.userData.boneId = def.id;
    joint.visible = false;
    enableShadow(joint);
    bones[def.id].add(joint);
  }

  let highlighted: string | null = null;
  const highlightedMeshes: THREE.Mesh[] = [];

  function setHighlight(id: string | null) {
    for (const m of highlightedMeshes) {
      m.material = boneMat;
    }
    highlightedMeshes.length = 0;
    highlighted = id;
    if (!id || !bones[id]) return;
    bones[id].traverse((o) => {
      if (o instanceof THREE.Mesh && o.userData.layer === "skeleton" && !o.userData.mannequinOnly) {
        o.material = boneHighlight;
        highlightedMeshes.push(o);
      }
    });
  }

  function setLayerVisible(layer: Layer, visible: boolean) {
    root.traverse((o) => {
      if (o.userData.layer === layer) {
        if (o.userData.mannequinOnly) return;
        o.visible = visible;
      }
    });
  }

  function setStyle(style: FigureStyle) {
    const anatomy = style === "anatomy";
    root.traverse((o) => {
      if (o.userData.mannequinOnly) {
        o.visible = !anatomy;
        return;
      }
      if (o.userData.anatomyOnly) {
        o.visible = anatomy;
      }
      if (o instanceof THREE.Mesh && o.userData.layer === "skeleton" && !o.userData.anatomyOnly) {
        o.material = anatomy ? boneMat : woodMat;
      }
    });
    if (highlighted) setHighlight(highlighted);
  }

  function setXray(on: boolean) {
    fleshMat.opacity = on ? 0.08 : 0.2;
    muscleMat.opacity = on ? 0.18 : 0.55;
    boneMat.emissive = new THREE.Color(on ? 0x8a8478 : 0x000000);
    boneMat.emissiveIntensity = on ? 0.22 : 0;
  }

  function dispose() {
    root.removeFromParent();
    for (const g of track.geos) g.dispose();
    for (const m of track.mats) m.dispose();
  }

  return {
    root,
    bones,
    setLayerVisible,
    setStyle,
    setHighlight,
    setXray,
    dispose,
  };
}

export { BONE_BY_ID };
