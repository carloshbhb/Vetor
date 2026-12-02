/**
 * Pure content engine for InvestigativeStickmanPilot.
 * Transforms queue payload into the exact scene array the composition consumes.
 */

import type { InvestigativeStickmanScene } from './investigative-stickman-scenes';
import { INVESTIGATIVE_STICKMAN_SCENES } from './investigative-stickman-scenes';

/** Input shape from the video queue. */
export type PilotPropsInput = {
  /** Pre-built investigative scenes (fixed mode). */
  investigativeScenes?: InvestigativeStickmanScene[];
  /** Queue-provided editorial scenes (queue mode). */
  scenes?: unknown;
  /** Video title. */
  title?: string;
  /** Hook text for opening. */
  hook?: string;
  /** Category label. */
  category?: string;
  /** Call-to-action for closing. */
  callToAction?: string;
  /** Hook duration in seconds. */
  hookDuration?: number;
  /** Total video duration in seconds. */
  totalDuration?: number;
  /** Frames per second. */
  fps?: number;
};

/** Pilot execution mode. */
export type PilotMode = 'fixed' | 'queue';

/**
 * Discriminates pilot mode from input props.
 * - investigativeScenes.length > 0 → 'fixed'
 * - scenes is non-empty array with objects having .text → 'queue'
 * - otherwise → 'fixed' (defaults)
 */
export function resolvePilotMode(props: PilotPropsInput): PilotMode {
  if (Array.isArray(props.investigativeScenes) && props.investigativeScenes.length > 0) {
    return 'fixed';
  }
  if (
    Array.isArray(props.scenes) &&
    props.scenes.length > 0 &&
    typeof (props.scenes[0] as Record<string, unknown>)?.text === 'string'
  ) {
    return 'queue';
  }
  return 'fixed';
}

/**
 * Editorial scene shape from the queue (matches EditorialReview's EditorialScene).
 */
export type EditorialScene = {
  id: number;
  text: string;
  duration: number;
  visualCue: string;
  brollKeywords: string[];
  startFrame: number;
  endFrame: number;
  visualIntent?: string;
  visualTemplates?: string[];
  creativeDirection?: unknown;
  manifestBeats?: unknown[];
};

/**
 * Converts one EditorialScene to InvestigativeStickmanScene.
 * Pinned conversion rules:
 * - id: 'scene-' + (index + 1)
 * - title: String(scene.visualCue || scene.text).toUpperCase()
 * - subtitle: scene.text
 * - chapter: String(index + 1).padStart(2, '0') + ' / ' + String(category || 'ANÁLISE').toUpperCase()
 * - cycles: costume ['detective','shirt','reporter'][index%3], mood ['focused','curious','worried','confident'][index%4],
 *           action ['point','inspect','think','present'][index%4], background ['office','lab','night','storm','studio','hangar'][index%6],
 *           visual ['board','recorder','crash','weather','plane','solved'][index%6]
 * - frames copied from scene.startFrame/endFrame
 */
function editorialSceneToInvestigative(
  scene: EditorialScene,
  index: number,
  category?: string,
): InvestigativeStickmanScene {
  const costumes: InvestigativeStickmanScene['costume'][] = ['detective', 'shirt', 'reporter'];
  const moods: InvestigativeStickmanScene['mood'][] = ['focused', 'curious', 'worried', 'confident'];
  const actions: InvestigativeStickmanScene['action'][] = ['point', 'inspect', 'think', 'present'];
  const backgrounds: InvestigativeStickmanScene['background'][] = ['office', 'lab', 'night', 'storm', 'studio', 'hangar'];
  const visuals: InvestigativeStickmanScene['visual'][] = ['board', 'recorder', 'crash', 'weather', 'plane', 'solved'];

  const cat = category || 'ANÁLISE';
  return {
    id: `scene-${index + 1}`,
    title: String(scene.visualCue || scene.text).toUpperCase(),
    chapter: String(index + 1).padStart(2, '0') + ' / ' + String(cat).toUpperCase(),
    subtitle: scene.text,
    costume: costumes[index % 3],
    mood: moods[index % 4],
    action: actions[index % 4],
    background: backgrounds[index % 6],
    visual: visuals[index % 6],
    startFrame: scene.startFrame,
    endFrame: scene.endFrame,
  };
}

/**
 * Builds the complete scene array for InvestigativeStickmanPilot.
 * - If investigativeScenes provided (fixed mode): returns it verbatim (cloned).
 * - Else if scenes provided (queue mode): synthesizes from title/hook/category/callToAction
 *   using the pinned 6-scene structure (opening + 4 specs + closing).
 * - Else: returns default INVESTIGATIVE_STICKMAN_SCENES.
 */
export function buildPilotScenes(props: PilotPropsInput): InvestigativeStickmanScene[] {
  const mode = resolvePilotMode(props);

  // Fixed mode: use provided investigativeScenes or defaults
  if (mode === 'fixed') {
    if (Array.isArray(props.investigativeScenes) && props.investigativeScenes.length > 0) {
      return [...props.investigativeScenes];
    }
    return [...INVESTIGATIVE_STICKMAN_SCENES];
  }

  // Queue mode: synthesize from editorial scenes
  const editorialScenes = props.scenes as EditorialScene[];
  const category = props.category;
  const hookDuration = props.hookDuration ?? 3;
  const totalDuration = props.totalDuration ?? 45;
  const fps = props.fps ?? 30;
  const hook = props.hook;
  const title = props.title;
  const callToAction = props.callToAction;

  const result: InvestigativeStickmanScene[] = [];

  // Opening scene (only when hookDuration > 0)
  if (hookDuration > 0) {
    const openingEndFrame = Math.round(hookDuration * fps);
    result.push({
      id: 'opening',
      title: String(hook || title || '').toUpperCase(),
      chapter: '01 / ' + String(category || 'ESPECIAL').toUpperCase(),
      subtitle: title || '',
      costume: 'detective', // cycle index 0
      mood: 'focused',
      action: 'point',
      background: 'office',
      visual: 'board',
      startFrame: 0,
      endFrame: openingEndFrame,
    });
  }

  // Middle scenes: convert each editorial scene
  editorialScenes.forEach((scene, index) => {
    result.push(editorialSceneToInvestigative(scene, index, category));
  });

  // Closing scene (only when totalDuration*fps > lastEnd)
  const totalFrames = Math.ceil(totalDuration * fps);
  let lastEnd = 0;
  if (result.length > 0) {
    lastEnd = result[result.length - 1].endFrame ?? 0;
  }

  if (totalFrames > lastEnd) {
    // Closing chapter = total scenes in final result (opening + middle + closing)
    const closingChapter = result.length + 1;
    const closingIndex = result.length; // position in final array
    const costumes: InvestigativeStickmanScene['costume'][] = ['detective', 'shirt', 'reporter'];
    const moods: InvestigativeStickmanScene['mood'][] = ['focused', 'curious', 'worried', 'confident'];
    const actions: InvestigativeStickmanScene['action'][] = ['point', 'inspect', 'think', 'present'];
    const backgrounds: InvestigativeStickmanScene['background'][] = ['office', 'lab', 'night', 'storm', 'studio', 'hangar'];

    result.push({
      id: 'closing',
      title: String(callToAction || '').toUpperCase(),
      chapter: String(closingChapter).padStart(2, '0') + ' / VEREDITO',
      subtitle: '',
      costume: costumes[closingIndex % 3],
      mood: moods[closingIndex % 4],
      action: 'present',
      background: backgrounds[closingIndex % 6],
      visual: 'solved',
      startFrame: lastEnd,
      endFrame: totalFrames,
    });
  }

  return result;
}

/**
 * Calculates metadata for the pilot composition.
 * - totalDuration > 0 → ceil(totalDuration * (fps || 30))
 * - else → buildPilotScenes(props).length * 300 (fixed Learjet = 6×300 = 1800)
 */
export function calculateInvestigativePilotMetadata(props: PilotPropsInput): {
  durationInFrames: number;
  fps: number;
  width: 1080;
  height: 1920;
} {
  const fps = props.fps ?? 30;
  const totalDuration = props.totalDuration ?? 0;

  let durationInFrames: number;
  if (totalDuration > 0) {
    durationInFrames = Math.ceil(totalDuration * fps);
  } else {
    // Default: fixed Learjet 6 scenes × 300 frames
    durationInFrames = 6 * 300;
  }

  return {
    durationInFrames,
    fps,
    width: 1080,
    height: 1920,
  };
}

/**
 * Remotion-compatible calculateMetadata wrapper.
 * Extracts pilot props from Remotion's options and delegates to calculateInvestigativePilotMetadata.
 */
export function investigativePilotCalculateMetadata(options: {
  defaultProps: Record<string, unknown>;
  props: Record<string, unknown>;
  abortSignal: AbortSignal;
  compositionId: string;
  isRendering: boolean;
}): {
  durationInFrames: number;
  fps: number;
  width: 1080;
  height: 1920;
} {
  // Merge defaultProps and props, with props taking precedence
  const mergedProps = { ...options.defaultProps, ...options.props } as PilotPropsInput;
  return calculateInvestigativePilotMetadata(mergedProps);
}