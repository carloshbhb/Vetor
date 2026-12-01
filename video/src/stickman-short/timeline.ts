export const STICKMAN_SHORT = {
  id: "StickmanWorkSleepRepeat",
  width: 1080,
  height: 1920,
  fps: 30,
  durationInFrames: 692,
} as const;

export const SCENE_TIMELINE = [
  {id: "office", from: 0, durationInFrames: 75},
  {id: "clock", from: 75, durationInFrames: 15},
  {id: "exit", from: 90, durationInFrames: 105},
  {id: "night-walk", from: 195, durationInFrames: 105},
  {id: "bedroom", from: 300, durationInFrames: 90},
  {id: "time-lapse", from: 390, durationInFrames: 60},
  {id: "wake-up", from: 450, durationInFrames: 150},
  {id: "end-card", from: 600, durationInFrames: 92},
] as const;

export type FigureSpec = {
  w: number;
  h: number;
  ground: number;
  duration: number;
  groundLine: boolean;
  border: boolean;
  cameraDrift: boolean;
  actors: Array<{
    label?: string;
    hasWorkClothes?: boolean;
    s: number;
    look: string[];
    keys: Array<Record<string, string | number | boolean | string[] | null | undefined>>;
  }>;
  fx?: Array<Record<string, string | number | boolean | undefined>>;
};

/**
 * The choreography is authored in seconds because the upstream MIT figures
 * engine consumes seconds. Remotion frame time is converted with frame / fps.
 * Scene cuts are represented by discontinuous actor keys only at hard cuts.
 */
export const FIGURE_SPEC: FigureSpec = {
  w: 1080,
  h: 1920,
  ground: 1655,
  duration: 692 / 30,
  groundLine: false,
  border: false,
  cameraDrift: false,
  actors: [
    {
      s: 5.2,
      look: ["vetor-polo"],
      hasWorkClothes: true,
      keys: [
        {t: 0, x: 510, y: 1510, pose: "sit_write", expr: "sleep", face: 1, item: null, typing: true, s: 1, hasWorkClothes: true},
        {t: 1.4, x: 510, y: 1510, pose: "facepalm", expr: "sleep", item: null, typing: false},
        {t: 2.25, x: 510, y: 1510, pose: "sit_write", expr: "neutral", item: null, typing: true},
        {t: 2.48, x: 510, y: 1510, op: 0, typing: false},
        {t: 3.0, x: 510, y: 1380, pose: "standing", expr: "surprised", op: 0, item: null},
        {t: 3.0333, x: 510, y: 1380, pose: "standing", expr: "surprised", op: 1},
        {t: 3.55, x: 510, y: 1380, pose: "standing", expr: "happy"},
        {t: 4.35, x: 510, y: 1380, pose: "grab", expr: "determined", item: "briefcase"},
        {t: 5.0, x: 1280, y: 1380, move: "walk", pose: "standing", expr: "neutral", item: "briefcase"},
        {t: 5.3, x: 1280, y: 1380, pose: "standing", op: 0, item: null},
        {t: 6.49, x: 170, y: 1380, pose: "stride", expr: "sad", face: 1, op: 0},
        {t: 6.5, x: 170, y: 1380, pose: "stride", expr: "sad", face: 1, op: 1},
        {t: 9.8, x: 930, y: 1380, move: "walk", pose: "standing", expr: "sad"},
        {t: 10.0, x: 930, y: 1380, pose: "standing", expr: "sad"},
        {t: 11.2, x: 555, y: 1380, move: "walk", pose: "standing", expr: "sad"},
        {t: 12.0, x: 555, y: 1380, pose: "slump", expr: "sad", item: null, rot: 0},
        {t: 12.833333, x: 555, y: 1305, pose: "lying", expr: "sleep", rot: -90},
        {t: 13.0, x: 555, y: 1305, pose: "lying", expr: "sleep", rot: -90},
        {t: 15.0, x: 555, y: 1305, pose: "lying", expr: "sleep", rot: -90},
        {t: 15.35, x: 555, y: 1305, pose: "lying", expr: "sad", rot: -90},
        {t: 19.966667, x: 555, y: 1305, pose: "lying", expr: "sad", rot: -90, hasWorkClothes: true},
        {t: 20.0, x: 540, y: 840, pose: "cheer", expr: "happy", rot: 0, glow: 0.35, look: [], hasWorkClothes: false, leftHand: "fist"},
        {t: 21.5, x: 540, y: 840, pose: "thumbs_up_left", expr: "happy", rot: 0, glow: 0.5, look: [], hasWorkClothes: false, leftHand: "thumbs_up"},
        {t: 23.0667, x: 540, y: 840, pose: "thumbs_up_left", expr: "happy", rot: 0, glow: 0.5, look: [], hasWorkClothes: false, leftHand: "thumbs_up"}
      ],
    },
  ],
  fx: [
    {type: "moon", x: 830, y: 250, t0: 6.5, t1: 10.0, fade: 0.1},
    {type: "stars", x: 540, y: 40, w: 980, h: 660, n: 34, t0: 6.5, t1: 10.0, fade: 0.1},
    {type: "beam", x1: 900, y1: 480, x2: 760, y2: 1360, w1: 18, w2: 170, color: "#F6C844", t0: 6.5, t1: 10.0, fade: 0.1},
    {type: "sun", x: 830, y: 300, t0: 13.0, t1: 20.0, fade: 0.1}
  ],
};

export function assertStickmanTimeline(): void {
  let cursor = 0;
  for (const scene of SCENE_TIMELINE) {
    if (scene.from !== cursor || scene.durationInFrames <= 0) {
      throw new Error("Scene timeline has a gap, overlap, or invalid duration at " + scene.id);
    }
    cursor += scene.durationInFrames;
  }
  if (cursor !== STICKMAN_SHORT.durationInFrames || cursor !== 692) {
    throw new Error("Expected exactly 692 frames, received " + cursor);
  }
  if (STICKMAN_SHORT.width !== 1080 || STICKMAN_SHORT.height !== 1920 || STICKMAN_SHORT.fps !== 30) {
    throw new Error("Composition must be 1080x1920 at 30 fps");
  }
  const keys = FIGURE_SPEC.actors[0].keys;
  for (let i = 0; i < keys.length; i++) {
    if (typeof keys[i].t !== "number" || !Number.isFinite(keys[i].t)) {
      throw new Error("Actor key " + i + " needs a finite time");
    }
    if (i > 0 && Number(keys[i].t) <= Number(keys[i - 1].t)) {
      throw new Error("Actor keyframes must be strictly increasing");
    }
  }
}
