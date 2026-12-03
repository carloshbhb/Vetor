import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { Figure2D, Vee2 } from '../kit2d/rig';

/** Checks the 2D rig: every hair style, walking, sitting, holding, expressions. */
export const RigLineup: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: '#E9DCC4' }}>
      <svg width={1920} height={1080}>
        <rect y={760} width={1920} height={320} fill="#CDB89A" />
        <Vee2 x={200} y={760} f={f} face={0} expr="shocked" handsUp={0.8} />
        <Vee2 x={430} y={760} f={f} face={1} walk={1} expr="neutral" />
        <Figure2D x={640} y={760} f={f} face={1} walk={1} hair="cap" hairC="#7A4AC8" top="#3E8A7A" hold="phone" seed={1} />
        <Figure2D x={820} y={760} f={f} face={-1} walk={1} hair="bun" hairC="#2A1A14" top="#E2A93A" bottom="#4A3A30" hold="bag" seed={2} />
        <Figure2D x={1000} y={760} f={f} face={0} hair="long" hairC="#8A4A2A" top="#C8553D" expr="happy" wave={1} seed={3} />
        <Figure2D x={1180} y={760} f={f} face={1} sit hair="curly" hairC="#F2EEE4" top="#F2EEE4" bottom="#3A3A48" hold="cup" seed={4} expr="happy" />
        <Figure2D x={1380} y={760} f={f} face={-1} hair="beanie" hairC="#C8403A" top="#4A6A9A" expr="thinking" talk={1} seed={5} />
        <Figure2D x={1560} y={760} f={f} face={1} hair="short" hairC="#2A1A14" top="#6A9A5A" hold="paper" expr="sad" seed={6} tall={0.7} />
        <Figure2D x={1740} y={760} f={f} face={-1} hair="none" top="#E8643C" hold="umbrella" holdC="#3E6AA8" expr="smug" seed={7} />
      </svg>
    </AbsoluteFill>
  );
};
