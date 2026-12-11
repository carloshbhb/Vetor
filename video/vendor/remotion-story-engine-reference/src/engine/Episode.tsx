import React from 'react';
import { AbsoluteFill, Audio, CalculateMetadataFunction, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { alignFor, buildTimeline, cueFn, Timeline, Word } from './timing';
import { Scene } from './types';
import { loadFonts3D } from '../three/fonts';

loadFonts3D();

/** Master level for all sound effects (1 = as authored). */
export const SFX_GAIN = 0.6;

export type EpisodeProps = {
  /** Basename in public/vo, e.g. "ep01" -> vo/ep01.mp3 + vo/ep01.words.json */
  vo: string;
  music: boolean;
  sfx: boolean;
  /** Filled in by calculateMetadata. */
  timeline?: Timeline;
  voFile?: string | null;
};

const tryFetch = async (path: string) => {
  try {
    const r = await fetch(staticFile(path));
    return r.ok ? r : null;
  } catch {
    return null;
  }
};

/** Reads the word timestamps and VO file if they exist, then sizes the composition to the audio. */
export const makeMetadata =
  (scenes: Scene[], fps: number): CalculateMetadataFunction<EpisodeProps> =>
  async ({ props }) => {
    const wr = await tryFetch(`vo/${props.vo}.words.json`);
    let words: Word[] | null = null;
    if (wr) {
      try {
        words = (await wr.json()) as Word[];
      } catch {
        words = null;
      }
    }
    let voFile: string | null = null;
    for (const ext of ['mp3', 'wav', 'm4a']) {
      if (await tryFetch(`vo/${props.vo}.${ext}`)) {
        voFile = `vo/${props.vo}.${ext}`;
        break;
      }
    }
    const timeline = buildTimeline(scenes, words, fps, 3, alignFor(props.vo));
    return { durationInFrames: timeline.total, props: { ...props, timeline, voFile } };
  };

const View: React.FC<{ scene: Scene; i: number; timeline: Timeline }> = ({ scene, i, timeline }) => {
  const f = useCurrentFrame();
  const ts = timeline.scenes[i];
  const body = scene.shot(f, ts.dur, cueFn(ts));
  if (!scene.trans) return <>{body}</>;
  const k = (n: number) => interpolate(f, [0, n], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  if (scene.trans === 'whip') {
    const t = k(9);
    return (
      <AbsoluteFill style={{ overflow: 'hidden', background: '#000' }}>
        <AbsoluteFill style={{ transform: `translateX(${t * t * 260}px) scale(${1 + t * 0.06})`, filter: t > 0.02 ? `blur(${t * 18}px)` : undefined }}>{body}</AbsoluteFill>
      </AbsoluteFill>
    );
  }
  const n = scene.trans === 'flash' ? 8 : scene.trans === 'dip' ? 10 : 14;
  return (
    <>
      {body}
      {f < n ? <AbsoluteFill style={{ background: scene.trans === 'flash' ? '#FFFFFF' : '#000000', opacity: k(n) }} /> : null}
    </>
  );
};

const Music: React.FC<{ total: number }> = ({ total }) => (
  <Audio
    src={staticFile('music/bed.wav')}
    loop
    volume={(f) => interpolate(f, [0, 45, total - 90, total], [0, 0.11, 0.11, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}
  />
);

/** sfxGain scales this episode's sound effects on top of SFX_GAIN (Ep 3 on: 0.5, so effects sit under the voice). */
export const makeEpisode = (scenes: Scene[], sfxGain = 1) => {
  const Episode: React.FC<EpisodeProps> = ({ timeline, voFile, music, sfx }) => {
    if (!timeline) return null;
    return (
      <>
        {scenes.map((s, i) => {
          const ts = timeline.scenes[i];
          return (
            <Sequence key={s.id} from={ts.from} durationInFrames={ts.dur} name={`${s.section}: ${s.id}`}>
              <View scene={s} i={i} timeline={timeline} />
            </Sequence>
          );
        })}
        {sfx
          ? scenes.flatMap((s, i) => {
              const ts = timeline.scenes[i];
              const w = cueFn(ts);
              return (s.sfx ?? []).map((x, k) => {
                const at = typeof x.at === 'number' ? Math.round(x.at * 30) : w(x.at);
                return (
                  <Sequence key={`${s.id}-sfx-${k}`} from={Math.max(0, ts.from + at + (x.shift ?? 0))} name={`sfx ${x.s}`}>
                    <Audio src={staticFile(`sfx/${x.s}.wav`)} volume={(x.v ?? 0.6) * SFX_GAIN * sfxGain} />
                  </Sequence>
                );
              });
            })
          : null}
        {music ? <Music total={timeline.total} /> : null}
        {voFile ? <Audio src={staticFile(voFile)} /> : null}
      </>
    );
  };
  return Episode;
};
