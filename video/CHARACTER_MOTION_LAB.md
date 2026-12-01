# Character motion lab — experimental branch

This branch isolates five quality improvements from the production video queue.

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
No YouTube upload, queue mutation, Vercel deployment, production merge or OpenArt. Remotion remains primary.
