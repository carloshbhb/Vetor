export type ManifestoV3BeatInput = {
  beat_id?: unknown;
  start_sec?: unknown;
  duration_sec?: unknown;
  render_engine?: unknown;
  shot_treatment?: unknown;
  postfx_preset?: unknown;
  weather_fx?: unknown;
  on_screen_text?: unknown;
  highlight_token?: unknown;
  camera_motion?: unknown;
  narration?: unknown;
  segment_kind?: unknown;
};

export type ManifestoV3BeatFrame = {
  beatId: string;
  startFrame: number;
  endFrame: number;
  renderEngine: string;
  shotTreatment: string;
  postfxPreset: string | null;
  weatherFx: string | null;
  onScreenText: string;
  highlightToken: string;
  cameraMotion: string;
  narration: string;
  segmentKind: string;
};

type TimedScene = {
  startFrame: number;
  endFrame: number;
};

type SceneWithManifestBeats<T extends TimedScene> = T & {
  manifestBeats: ManifestoV3BeatFrame[];
};

export type ManifestoV3RemotionBinding<T extends TimedScene> = {
  scenes: Array<SceneWithManifestBeats<T>>;
  openingManifestBeats: ManifestoV3BeatFrame[];
  closingManifestBeats: ManifestoV3BeatFrame[];
  sourceBeatCount: number;
  boundBeatCount: number;
};

/**
 * Convert the persisted V3 storyboard's absolute seconds into Remotion-local
 * frame intervals. The resulting offsets are relative to the matching
 * <Sequence>, so the same mapping works for portrait and landscape renders.
 */
export function bindManifestoV3StoryboardToRemotion<T extends TimedScene>(
  storyboard: unknown,
  scenes: T[],
  fps: number,
  hookFrames: number,
  totalFrames: number,
): ManifestoV3RemotionBinding<T> {
  const safeFps = Number.isFinite(fps) && fps > 0 ? fps : 30;
  const safeTotalFrames = Math.max(1, Math.round(Number(totalFrames) || 1));
  const safeHookFrames = Math.max(0, Math.min(safeTotalFrames, Math.round(Number(hookFrames) || 0)));
  const sourceBeats = Array.isArray((storyboard as { beats?: unknown[] } | null)?.beats)
    ? ((storyboard as { beats: ManifestoV3BeatInput[] }).beats)
    : [];

  const scenesEndFrame = (Array.isArray(scenes) ? scenes : []).reduce(
    (max, scene) => Math.max(max, Math.max(0, Math.round(scene.endFrame || 0))),
    safeHookFrames,
  );
  const closingStartFrame = Math.min(safeTotalFrames, Math.max(safeHookFrames, scenesEndFrame));

  const normalized = sourceBeats.flatMap((beat, index): ManifestoV3BeatFrame[] => {
    const startSeconds = Number(beat?.start_sec);
    const durationSeconds = Number(beat?.duration_sec);
    if (!Number.isFinite(startSeconds) || !Number.isFinite(durationSeconds) || durationSeconds <= 0) {
      return [];
    }
    const startFrame = Math.max(0, Math.round(startSeconds * safeFps));
    const endFrame = Math.min(
      safeTotalFrames,
      Math.max(startFrame + 1, Math.round((startSeconds + durationSeconds) * safeFps)),
    );
    if (endFrame <= startFrame || startFrame >= safeTotalFrames) return [];

    return [{
      beatId: String(beat.beat_id || 'v3-' + String(index + 1).padStart(3, '0')),
      startFrame,
      endFrame,
      renderEngine: String(beat.render_engine || 'remotion_2d_kinetic'),
      shotTreatment: String(beat.shot_treatment || 'hero_callout'),
      postfxPreset: beat.postfx_preset == null ? null : String(beat.postfx_preset),
      weatherFx: beat.weather_fx == null ? null : String(beat.weather_fx),
      onScreenText: String(beat.on_screen_text || ''),
      highlightToken: String(beat.highlight_token || ''),
      cameraMotion: String(beat.camera_motion || ''),
      narration: String(beat.narration || ''),
      segmentKind: String(beat.segment_kind || 'scene').toLowerCase(),
    }];
  });

  const makeLocalBeat = (
    beat: ManifestoV3BeatFrame,
    rangeStart: number,
    rangeEnd: number,
  ): ManifestoV3BeatFrame | null => {
    const overlapStart = Math.max(beat.startFrame, rangeStart);
    const overlapEnd = Math.min(beat.endFrame, rangeEnd);
    if (overlapEnd <= overlapStart) return null;
    return {
      ...beat,
      startFrame: overlapStart - rangeStart,
      endFrame: overlapEnd - rangeStart,
    };
  };

  const openingManifestBeats = normalized.flatMap((beat) => {
    if (beat.segmentKind !== 'hook') return [];
    const local = makeLocalBeat(beat, 0, safeHookFrames);
    return local ? [local] : [];
  });

  const closingManifestBeats = normalized.flatMap((beat) => {
    if (!['cta', 'closing', 'outro', 'call_to_action'].includes(beat.segmentKind)) return [];
    const local = makeLocalBeat(beat, closingStartFrame, safeTotalFrames);
    return local ? [local] : [];
  });

  const boundScenes = (Array.isArray(scenes) ? scenes : []).map((scene) => {
    const rangeStart = Math.max(0, Math.round(scene.startFrame || 0));
    const rangeEnd = Math.min(safeTotalFrames, Math.max(rangeStart, Math.round(scene.endFrame || 0)));
    const manifestBeats = normalized.flatMap((beat) => {
      if (['hook', 'cta', 'closing', 'outro', 'call_to_action'].includes(beat.segmentKind)) return [];
      const local = makeLocalBeat(beat, rangeStart, rangeEnd);
      return local ? [local] : [];
    });
    return { ...scene, manifestBeats };
  });

  const boundBeatCount = openingManifestBeats.length + closingManifestBeats.length +
    boundScenes.reduce((sum, scene) => sum + scene.manifestBeats.length, 0);

  return {
    scenes: boundScenes,
    openingManifestBeats,
    closingManifestBeats,
    sourceBeatCount: sourceBeats.length,
    boundBeatCount,
  };
}

export type ManifestoV3MotionPreset = 'push-in' | 'pan-left' | 'pan-right' | 'tilt-left' | 'tilt-right' | 'float';

/** Resolve the human-readable V3 camera direction into a deterministic scene motion. */
export function motionPresetForManifestoV3Beat(beat: Pick<ManifestoV3BeatFrame, 'cameraMotion' | 'shotTreatment'>): ManifestoV3MotionPreset {
  const intent = String(beat.cameraMotion || '').normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase();
  if (/tilt.*left|inclina.*esquerda|anti.?horario/.test(intent)) return 'tilt-left';
  if (/tilt.*right|inclina.*direita|horario/.test(intent)) return 'tilt-right';
  if (/pan.*left|panoramica.*esquerda|move.*esquerda/.test(intent)) return 'pan-left';
  if (/pan.*right|panoramica.*direita|move.*direita/.test(intent)) return 'pan-right';
  if (/macro|zoom|push.?in|aproxima|close.?up|avanca/.test(intent)) return 'push-in';
  if (/drift|float|orbita|orbit|flutua|parallax/.test(intent)) return 'float';

  const byTreatment: Record<string, ManifestoV3MotionPreset> = {
    hero_callout: 'push-in',
    split_comparison: 'pan-left',
    process_flow: 'pan-right',
    macro_zoom_callout: 'push-in',
    kinetic_typography: 'push-in',
    depth_parallax: 'float',
    contextual_broll: 'pan-right',
  };
  return byTreatment[beat.shotTreatment] || 'push-in';
}
