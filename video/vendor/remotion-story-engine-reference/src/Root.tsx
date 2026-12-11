import React from 'react';
import { Composition } from 'remotion';
import { FPS, H, W } from './kit/theme';
import { Lineup3D } from './three/Lineup3D';
import { makeEpisode, makeMetadata, EpisodeProps } from './engine/Episode';
import { scenes as ep01 } from './ep01/scenes';
import { scenes as ep02 } from './ep02/scenes';
import { scenes as ep03 } from './ep03/scenes';
import { scenes as ep04 } from './ep04/scenes';
import { scenes as ep05 } from './ep05/scenes';
import { EndScreenShot } from './three/EndScreen';
import { ThumbA, ThumbB, ThumbC } from './thumbs/Thumbnail';
import { Ep02ThumbA, Ep02ThumbB } from './thumbs/Ep02Thumbs';
import { useCurrentFrame } from 'remotion';
import { Look3D, LOOK_LEN } from './looktest/Look3D';
import { Look2D } from './looktest/Look2D';
import { RigLineup } from './looktest/RigLineup';
import { Street2DTest, STREET_LEN } from './looktest/Street2D';
import { Ep05ThumbA } from './thumbs/Ep05Thumbs';

const EndScreenPreview: React.FC = () => <EndScreenShot f={useCurrentFrame()} d={600} />;

const Ep01 = makeEpisode(ep01);
const Ep02 = makeEpisode(ep02);
const Ep03 = makeEpisode(ep03, 0.5); // effects at half level (user feedback after first Ep 3 render)
const Ep04 = makeEpisode(ep04, 0.5); // effects at half level, same as Ep 3
const Ep05 = makeEpisode(ep05, 0.5); // first 2D episode, effects at half level

export const Root: React.FC = () => (
  <>
    {/* The episodes. Length comes from the voiceover (or an estimate until you record). */}
    <Composition id="Ep05" component={Ep05} durationInFrames={300} fps={FPS} width={W} height={H} defaultProps={{ vo: 'ep05', music: true, sfx: true } as EpisodeProps} calculateMetadata={makeMetadata(ep05, FPS)} />
    <Composition id="Ep04" component={Ep04} durationInFrames={300} fps={FPS} width={W} height={H} defaultProps={{ vo: 'ep04', music: true, sfx: true } as EpisodeProps} calculateMetadata={makeMetadata(ep04, FPS)} />
    <Composition id="Ep03" component={Ep03} durationInFrames={300} fps={FPS} width={W} height={H} defaultProps={{ vo: 'ep03', music: true, sfx: true } as EpisodeProps} calculateMetadata={makeMetadata(ep03, FPS)} />
    <Composition id="Ep02" component={Ep02} durationInFrames={300} fps={FPS} width={W} height={H} defaultProps={{ vo: 'ep02', music: true, sfx: true } as EpisodeProps} calculateMetadata={makeMetadata(ep02, FPS)} />
    <Composition id="Ep01" component={Ep01} durationInFrames={300} fps={FPS} width={W} height={H} defaultProps={{ vo: 'ep01', music: true, sfx: true } as EpisodeProps} calculateMetadata={makeMetadata(ep01, FPS)} />
    {/* The reusable end screen (20 s), to preview and to match YouTube Studio element positions. */}
    <Composition id="EndScreen" component={EndScreenPreview} durationInFrames={600} fps={FPS} width={W} height={H} />
    {/* Thumbnails (1280x720 stills). Flow is the main pipeline; these are the fallback. */}
    <Composition id="Ep05-Thumb-A" component={Ep05ThumbA} durationInFrames={1} fps={FPS} width={1280} height={720} />
    <Composition id="Ep02-Thumb-A" component={Ep02ThumbA} durationInFrames={1} fps={FPS} width={1280} height={720} />
    <Composition id="Ep02-Thumb-B" component={Ep02ThumbB} durationInFrames={1} fps={FPS} width={1280} height={720} />
    <Composition id="Thumb-A" component={ThumbA} durationInFrames={1} fps={FPS} width={1280} height={720} />
    <Composition id="Thumb-B" component={ThumbB} durationInFrames={1} fps={FPS} width={1280} height={720} />
    <Composition id="Thumb-C" component={ThumbC} durationInFrames={1} fps={FPS} width={1280} height={720} />
    {/* Ep 5 look test: the same three shots in restyled 3D and in flat 2D. */}
    <Composition id="LookTest-3D" component={Look3D} durationInFrames={LOOK_LEN} fps={FPS} width={W} height={H} />
    <Composition id="LookTest-2D" component={Look2D} durationInFrames={LOOK_LEN} fps={FPS} width={W} height={H} />
    <Composition id="Street-2D" component={Street2DTest} durationInFrames={STREET_LEN} fps={FPS} width={W} height={H} />
    <Composition id="RigLineup-2D" component={RigLineup} durationInFrames={120} fps={FPS} width={W} height={H} />
    {/* Vee's expressions and bodies, for checking the character. */}
    <Composition id="VeeLineup" component={Lineup3D} durationInFrames={90} fps={FPS} width={W} height={H} />
  </>
);
