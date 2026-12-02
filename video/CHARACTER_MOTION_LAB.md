# Character Motion Lab — selective integration

This directory documents the selected character-motion modules integrated into Vetor's Remotion project. Character animation pilots remain isolated from the production publishing queue until a full news-driven queue item is approved.

## 1. Natural rig motion
Locomotion phase is derived from root travel distance rather than arbitrary wall-clock frequency. The solver exposes explicit stance/swing and foot-plant signals; a two-bone screen-space IK solver supports hand/foot target constraints. Ease curves provide controlled acceleration and recovery.

## 2. MoMask proof-of-concept boundary
MoMask is an offline motion generator, not a runtime dependency. Exported clips must be normalized to `MotionClip` schema v1 and include separate code, model-weight and asset license records. Open-source code does not automatically grant commercial rights to model weights or generated assets. No model weights or GPU dependencies are downloaded by this branch.
Upstream: https://github.com/EricGuo5513/momask-codes

## 3. Cinematic camera language
Original deterministic camera paths cover locked, dolly-in, tracking, orbit, crane and whip-pan. Shotcraft remains the source of shot ideas; this is not a blind copy of its entire catalogue.
Upstream: https://github.com/Vincentwei1021/video-shotcraft

## 4. Drei integration
Drei 10.7.9 is pinned in package.json and package-lock.json. The product 3D stage now uses its ContactShadows helper with fixed, offline-safe settings; it does not fetch an HDRI or remote environment. The normal Remotion smoke render must pass before merge.
Upstream: https://github.com/pmndrs/drei

## 5. Motion QA
Tests assert gait alternation, bounded lift, IK solvability, camera paths and motion-clip license metadata. A rendered pilot still needs frame-level review for foot drift, joint jerk and visual continuity.

## Safety
The stickman pilot workflow renders GitHub artifacts only. It does not publish to YouTube, mutate the production queue or deploy to Vercel. Remotion remains primary. The rig is still a procedural cartoon rig; it is not a weighted production skinned mesh, a full physics simulation or a mocap retargeter.


## 6. Vertical stickman short visual engine

The independent Remotion composition \`StickmanWorkSleepRepeat\` is registered at 1080×1920, 30 fps and exactly 692 frames. It is a visual pilot only: it does not change the production queue, YouTube upload logic, quotas, Supabase or Vercel.

### Visual engine

- The MIT \`cherifya/figures\` deterministic SVG skeleton/animation engine is vendored under \`video/src/stickman-short/vendor/\`.
- The Vetor adaptation uses the modern stickman palette, white cel-shaded head, blue polo, dark trousers, four-finger white gloves and a briefcase prop.
- Its polar rig supports two-bone IK, distance-driven walk/run cycles with pinned feet, pose springs, anticipation, squash/stretch, breathing, blinks, gaze, expressions, props and dust effects.
- The composition adds original vertical SVG environments, parallax street layers, night/day transition, camera zoom, karaoke captions and the final yellow sunburst Subscribe card.
- Audio is prepared through \`@remotion/media\` and an optional frame-indexed cue layer. No audio is fabricated; licensed narration, music and SFX can be added under \`public/audio\`.

### Run and validate

From \`video/\`:

\`\`\`bash
npm ci
npm run test:stickman-short
npm run render:stickman-short
\`\`\`

The isolated GitHub Actions workflow \`.github/workflows/stickman-short-pilot.yml\` renders an MP4 and a contact sheet as artifacts only. It does not publish to YouTube, mutate the queue, or deploy to Vercel.
