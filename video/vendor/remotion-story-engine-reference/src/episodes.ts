import { Scene } from './engine/types';
import { scenes as ep01 } from './ep01/scenes';
import { scenes as ep02 } from './ep02/scenes';
import { scenes as ep03 } from './ep03/scenes';
import { scenes as ep04 } from './ep04/scenes';
import { scenes as ep05 } from './ep05/scenes';

/** Every episode by id. Scripts take the id as an argument: `tsx scripts/check.ts ep02`. */
export const EPISODES: Record<string, Scene[]> = { ep01, ep02, ep03, ep04, ep05 };

export const getEpisode = (id: string): Scene[] => {
  const s = EPISODES[id];
  if (!s) throw new Error(`Unknown episode "${id}". Known: ${Object.keys(EPISODES).join(', ')}`);
  return s;
};
