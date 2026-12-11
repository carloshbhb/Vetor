---
name: remotion-shorts-pacing
description: Guidelines and reusable scene templates for 1080x1920 vertical Shorts/Reels/TikTok videos with tight pacing, platform safe zones, and kinetic typography.
---

# Remotion Shorts Pacing & Templates

## Retention & Pacing Rules
1. **Target duration:** 35–55 seconds (90–145 spoken words at ~2.6 wps). Avoid >60s unless the narrative justifies it.
2. **Visual beat cadence:** Change framing, camera curve, B-roll, or graphic callout every 1.5–2.5 seconds.
3. **Platform safe zones (`1080x1920`):** Keep headlines, metrics, and captions inside `left: 70`, `right: 170` (clears YouTube Shorts right-side buttons), `top: 220`, `bottom: 380`.
4. **Easing:** Never use linear camera drifts; use `Easing.bezier(0.16, 1, 0.3, 1)` for reveals and `spring({ damping: 16, stiffness: 170 })` for impacts.
5. **Captions:** 2–3 words per window (`KineticCaption` with `maxVisibleWords={3}`), floating cleanly over a subtle bottom gradient.

## Reusable Templates
- `src/integrations/ShortsPresets.tsx`: `TopListScene`, `QuoteSpotlightScene`, `FeatureLaunchScene`.
- `src/integrations/KineticPresetLibrary.tsx`: `StatCounter`, `ProgressRing`, `BounceTitle`.
