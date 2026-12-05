import React from 'react';
import { pop, tw } from '../kit/anim';
import { Shot } from './Shot';
import { Vee3D } from './Vee3D';
import { Floor } from './env';
import { K, LABEL_FONT } from './look';

/*
 * Pocket Lifetimes end screen (last ~20 s of every episode from Ep 2 on).
 * Leaves clean, marked spots for YouTube Studio's end screen elements:
 *   two video slots (left, right). Since Ep 3 there is no drawn subscribe circle:
 *   YouTube Studio adds its own subscribe element (pass subscribe to draw the old outline).
 * Place the YouTube elements on top of the outlines in Studio.
 */

// Slot geometry in 1920x1080 video pixels (match these in YouTube Studio).
export const END_SLOTS = {
  left: { x: 150, y: 300, w: 620, h: 349 },
  right: { x: 1150, y: 300, w: 620, h: 349 },
  subscribe: { cx: 960, cy: 870, r: 82 },
};

const Slot: React.FC<{ x: number; y: number; w: number; h: number; o: number }> = ({ x, y, w, h, o }) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      width: w,
      height: h,
      borderRadius: 18,
      border: `4px solid ${K.cream}`,
      background: 'rgba(20,20,24,0.35)',
      boxShadow: '0 18px 50px rgba(0,0,0,0.35)',
      opacity: o,
      transform: `scale(${0.92 + o * 0.08})`,
    }}
  />
);

/** Full end screen shot. Drop into the last scene: shot: (f, d) => <EndScreenShot f={f} d={d} /> */
export const EndScreenShot: React.FC<{ f: number; d: number; mood?: 'warm' | 'day' | 'night' | 'cool'; subscribe?: boolean }> = ({ f, d, mood = 'warm', subscribe = false }) => {
  const s = END_SLOTS;
  const o = pop(f, 10);
  return (
    <Shot
      mood={mood}
      cam={{ pos: [0, tw(f, 0, d, 1.1, 1.2), tw(f, 0, d, 7.4, 6.9)], target: [0, 0.75, 0], fov: 32 }}
      overlay={
        <>
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 160,
              textAlign: 'center',
              fontFamily: LABEL_FONT,
              fontWeight: 800,
              fontSize: 72,
              color: K.cream,
              letterSpacing: -1,
              textShadow: '0 6px 24px rgba(0,0,0,0.35)',
              opacity: o,
            }}
          >
            WHAT IF YOU WERE...
          </div>
          <Slot {...s.left} o={o} />
          <Slot {...s.right} o={pop(f, 16)} />
          {subscribe ? (
            <div
              style={{
                position: 'absolute',
                left: s.subscribe.cx - s.subscribe.r,
                top: s.subscribe.cy - s.subscribe.r,
                width: s.subscribe.r * 2,
                height: s.subscribe.r * 2,
                borderRadius: '50%',
                border: `5px solid ${K.accent}`,
                background: 'rgba(20,20,24,0.35)',
                opacity: pop(f, 22),
              }}
            />
          ) : null}
        </>
      }
    >
      <Floor c={mood === 'night' ? '#1C1D22' : '#9C8468'} />
      {/* Vee waves between the two video slots, standing where YouTube's subscribe button goes */}
      <Vee3D position={[0, 0, 0]} scale={0.72} expr="happy" reachR={2.4 + Math.sin(f / 4) * 0.25} armR={0.5} />
    </Shot>
  );
};

/** Default end-screen VO. Swap [X] for the episode subject. Keep it short; the screen holds ~5 s after the last word. */
export const endScreenVO = (x: string) =>
  `That's the whole journey. <short pause> If this changed how you see ${x}, there are two more journeys right here. <short pause> Pick one. <short pause> And subscribe, so you don't miss what you become next.`;
