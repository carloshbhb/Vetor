import React from 'react';

/** Frame offset where a word is spoken in this scene. w('scan@2', 4) = 4 frames after the 2nd "scan". */
export type Cue = (word: string, offset?: number) => number;

export type Sfx = {
  /** A word in this scene's VO (supports "word@2"), or seconds into the scene. */
  at: string | number;
  /** File name in public/sfx without .wav */
  s: string;
  v?: number;
  /** Frames to shift (negative = earlier, good for whooshes that lead into a hit). */
  shift?: number;
};

export type Section = 'Hook' | 'Origin' | 'Act 1' | 'Complication' | 'Act 2' | 'Twist' | 'Ending';

export type Scene = {
  id: string;
  section: Section;
  /** Exactly what gets recorded. Timing and cues are read from these words. */
  vo: string;
  /** Extra seconds of picture after the line (estimate mode only). */
  tail?: number;
  sfx?: Sfx[];
  /** Optional transition into this scene (Ep 3 revision on): fade from black, white flash, or a whip pan with motion blur. */
  trans?: 'fade' | 'flash' | 'whip' | 'dip';
  /** f = frame in scene, d = scene length, w = word cue lookup. */
  shot: (f: number, d: number, w: Cue) => React.ReactNode;
};
