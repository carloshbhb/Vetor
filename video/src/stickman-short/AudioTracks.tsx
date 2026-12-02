import React from "react";
import {Audio} from "@remotion/media";
import {Sequence, staticFile} from "remotion";

export type StickmanAudioCue = {
  id: string;
  file: string;
  from: number;
  durationInFrames: number;
  volume?: number;
  loop?: boolean;
};

type AudioTracksProps = {
  cues?: StickmanAudioCue[];
};

/**
 * Audio is opt-in until licensed narration/music/SFX files are supplied.
 * This prevents broken references and makes a silent visual pilot renderable.
 */
export const AudioTracks: React.FC<AudioTracksProps> = ({cues = []}) => (
  <>
    {cues.map((cue) => (
      <Sequence key={cue.id} from={cue.from} durationInFrames={cue.durationInFrames}>
        <Audio
          src={staticFile(cue.file)}
          volume={cue.volume ?? 1}
          loop={cue.loop ?? false}
        />
      </Sequence>
    ))}
  </>
);

export const REFERENCE_AUDIO_TIMINGS = [
  {id: "typing", from: 0, durationInFrames: 75, file: "audio/typing.wav", volume: 0.42},
  {id: "clock-ding", from: 75, durationInFrames: 15, file: "audio/clock-ding.wav", volume: 0.75},
  {id: "door-close", from: 165, durationInFrames: 30, file: "audio/door-close.wav", volume: 0.7},
  {id: "night-steps", from: 195, durationInFrames: 105, file: "audio/footsteps.wav", volume: 0.44},
  {id: "bed-impact", from: 350, durationInFrames: 40, file: "audio/bed-impact.wav", volume: 0.8},
  {id: "rooster", from: 425, durationInFrames: 24, file: "audio/rooster.wav", volume: 0.65},
  {id: "sigh", from: 510, durationInFrames: 35, file: "audio/sigh.wav", volume: 0.68},
  {id: "subscribe-click", from: 651, durationInFrames: 18, file: "audio/click.wav", volume: 0.8},
  {id: "bell", from: 661, durationInFrames: 22, file: "audio/bell.wav", volume: 0.8},
] as const;
