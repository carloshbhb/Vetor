import React from 'react';
import { Scene } from '../engine/types';
import { Figure2D, FigureProps, Vee2 } from '../kit2d/rig';
import { Buildings, Cam, CURB, Ground2, GROUND2, Leaves, Sky, StreetProps, SunLight } from '../kit2d/street';
import { Car2D, Glow2, h1, Pigeon } from '../kit2d/props';
import { Crowd, Facades, Flock, GroundDetail, Near, ParkedCars, Rooftops, StreetShadows } from '../kit2d/detail';
import {
  ACUnit, after, Apartment, Balloon, bob, Bus2D, Cat2D, clamp, Counter, Cup, Debris, Dial, Drone, ease, EndScreen2D, FloatTree, Frame, Fridge, Gauge, HomeClutter, IcyRoad, lin,
  Moon, OldGauge, Phone, ramp, Roof, RoofExtras, Shards, Snow, Splash2, Stoop, Stroller, SUV, TitleCard2D, UpRain, WindowView,
} from './bits';
import { endScreenVO } from '../three/EndScreen';

/*
 * Ep 5: What If You Could Control Gravity? (revision 2: fantasy-first story, fewer sounds, richer sets)
 * Flat 2D, black-face characters, full frame, no on-screen text except the title card, end screen
 * and the gravity gauges (premise UI). Moves by escalation; the twist is that Walt had the power first.
 * Sound: one quiet ambient bed per scene plus real impacts only on the big moments. No UI blips.
 */

const since = (f: number, cue: number) => f - cue;
/** Gauge height over a standing figure at scale s. */
const gy = (y: number, s: number) => y - 440 * s;
const withGauge = (node: React.ReactNode, x: number, y: number, v: number, f: number, o = 1, s = 1) => (
  <>
    {node}
    <Gauge x={x} y={y} v={v} f={f} o={o} s={s} />
  </>
);

const WALT: Partial<FigureProps> = { top: '#8A6A4A', bottom: '#4A4040', hair: 'short', hairC: '#D8D8D0', seed: 41 };
const AGENT: Partial<FigureProps> = { top: '#1A1A22', bottom: '#1A1A22', shoe: '#2A2A2A', hair: 'short', hairC: '#1A1A22' };
const MOM: Partial<FigureProps> = { top: '#C8553D', bottom: '#3A3A48', hair: 'long', hairC: '#3A2418', seed: 51 };
const PAJAMA = { tops: ['#B8D8F2', '#F2C8D8', '#E8E0B0'], bottoms: ['#8AAAC8', '#C89AB0', '#B8B088'], hair: ['curly', 'long', 'none'] as const, hairC: ['#3A2418', '#2A1A14', '#000'] };
const CROSS = { tops: ['#4A6A9A', '#C8553D', '#E2A93A', '#3E8A7A'], hair: ['beanie', 'long', 'cap', 'bun'] as const, hairC: ['#C8403A', '#3A2418', '#2A2A36', '#2A1A14'] };

type SkyMood = 'day' | 'night' | 'winter' | 'dusk';
/** The whole detailed street. */
const Street: React.FC<{ f: number; night?: boolean; wet?: boolean; crowd?: number; keep?: [number, number]; react?: number; umbrellas?: boolean; road?: React.ReactNode; parked?: boolean; children?: React.ReactNode }> = ({
  f,
  night,
  wet,
  crowd = 8,
  keep,
  react,
  umbrellas,
  road,
  parked = true,
  children,
}) => (
  <>
    <Buildings f={f} />
    <Rooftops f={f} night={night} />
    <Facades f={f} />
    <Ground2 />
    {road}
    {!night ? <StreetShadows /> : null}
    <GroundDetail f={f} wet={wet} />
    {parked ? <ParkedCars /> : null}
    <StreetProps f={f} night={night} />
    {crowd ? <Crowd f={f} n={crowd} keep={keep} react={react} umbrellas={umbrellas} /> : null}
    {children}
  </>
);
const StreetSky: React.FC<{ cam: Cam; f: number; mood?: SkyMood; birds?: boolean }> = ({ cam, f, mood = 'day', birds = true }) => (
  <>
    <Sky cam={cam} f={f} mood={mood} />
    {birds && mood !== 'night' ? <Flock f={f} y={120} /> : null}
  </>
);
/** Apartment with clutter, a cat, and the street outside the window. */
const Home: React.FC<{ f: number; night?: boolean; pigeonY?: number; walt?: boolean; cat?: React.ReactNode; children?: React.ReactNode }> = ({ f, night, pigeonY, walt, cat, children }) => (
  <Apartment f={f} night={night} windowView={<WindowView f={f} night={night} pigeonY={pigeonY} walt={walt} />}>
    <HomeClutter f={f} night={night} />
    {cat === undefined ? <Cat2D x={1820} y={876} f={f} s={0.8} /> : cat}
    {children}
  </Apartment>
);
const NightRoof: React.FC<{ f: number; lift?: number; storm?: number; children?: React.ReactNode }> = ({ f, lift = 0, storm = 0, children }) => (
  <Roof f={f} lift={lift} storm={storm}>
    <RoofExtras f={f} lift={lift} />
    {children}
  </Roof>
);
const nightBack = (f: number, pull = 0) => (
  <>
    <rect width={1920} height={1080} fill="#0E1028" />
    {Array.from({ length: 80 }).map((_, i) => <circle key={i} cx={h1(i + 5) * 1920} cy={h1(i + 95) * 520} r={1 + h1(i) * 2} fill="#FFF" opacity={0.3 + 0.4 * Math.abs(Math.sin(f / 30 + i))} />)}
    <Moon x={1560} y={110} f={f} r={80} pull={pull} />
  </>
);
const nightStreetBack = (cam: Cam, f: number) => (
  <>
    <StreetSky cam={cam} f={f} mood="night" />
    <Moon x={1500} y={140} f={f} r={80} />
  </>
);
/** Gentle ambient bed helper. */
const bed = (s: string, v = 0.14) => ({ at: 0, s, v });

/* ===================================================================== */

export const scenes: Scene[] = [
  /* ---------------- HOOK ---------------- */
  {
    id: 'h1',
    section: 'Hook',
    vo: 'You drop your coffee. <short pause> It stops. <short pause> An inch above the floor.',
    sfx: [bed('birds', 0.12), { at: 'drop', s: 'swish', v: 0.25 }],
    shot: (f, d, w) => {
      const drop = w('drop');
      const stop = w('stops');
      const fall = f < drop ? 0 : f < stop ? ((f - drop) / Math.max(1, stop - drop)) ** 2 : 1;
      const cy = 600 + fall * 262 + (after(f, stop) ? bob(f, 1, 2) - 2 : 0);
      const cam: Cam = { x: ease(f, 0, d, 520, 600), y: ease(f, 0, d, 640, 760), z: ease(f, 0, d, 1.4, 2.2) };
      return (
        <Frame
          cam={cam}
          f={f}
          mood="interior"
          world={
            <Home f={f}>
              <Vee2 x={430} y={GROUND2 + 20} s={1.1} f={f} face={1} expr={after(f, stop) ? 'shocked' : 'neutral'} look={after(f, stop) ? [0.6, 0.9] : [0.2, 0]} squash={after(f, stop) && f < stop + 8 ? 1.05 : 1} />
            </Home>
          }
          fg={<Cup x={620} y={cy} s={1.3} tilt={after(f, drop) ? lin(f, drop, stop, 0, 28) + (after(f, stop) ? Math.sin(f / 20) * 6 : 0) : 0} f={f} />}
        />
      );
    },
  },
  {
    id: 'h2',
    section: 'Hook',
    vo: "You don't move. <short pause> Neither does the coffee. <short pause> It just hangs there, steaming, like it's waiting for you to decide what happens next.",
    sfx: [bed('hum', 0.12)],
    shot: (f, d) => (
      <Frame
        cam={{ x: 600, y: 820, z: ease(f, 0, d, 3.0, 3.5) }}
        f={f}
        mood="interior"
        blur={8}
        world={<Home f={f} />}
        fg={
          <>
            <Cup x={620} y={862 + bob(f, 1, 3)} s={1.3} tilt={28 + Math.sin(f / 20) * 6} f={f} />
            <ellipse cx={620} cy={GROUND2 + 2} rx={36} ry={6} fill="#000" opacity={0.25} />
          </>
        }
      />
    ),
  },
  {
    id: 'h3',
    section: 'Hook',
    vo: 'Above your head, something flickers on. <short pause> A small glowing gauge. <short pause> One point zero zero g.',
    sfx: [bed('hum', 0.12)],
    shot: (f, d, w) => {
      const on = w('flickers');
      const flick = after(f, on) ? (f - on < 12 ? (f % 4 < 2 ? 1 : 0.15) : 1) : 0;
      return (
        <Frame
          cam={{ x: 440, y: ease(f, 0, d, 600, 540), z: 1.8 }}
          f={f}
          mood="interior"
          world={<Home f={f} />}
          fg={withGauge(
            <>
              <Vee2 x={430} y={GROUND2 + 20} s={1.1} f={f} face={0} expr="shocked" look={[0, -1]} tilt={-4} />
              <Cup x={620} y={862 + bob(f, 1, 3)} s={1.3} tilt={28} f={f} />
            </>,
            430,
            gy(GROUND2 + 20, 1.1),
            1,
            f,
            flick,
          )}
          halo="#5CE6FF"
        />
      );
    },
  },
  {
    id: 'h4',
    section: 'Hook',
    vo: "You don't know where it came from. <short pause> You don't know why it picked you. <short pause> But somehow, you know exactly what it does.",
    sfx: [bed('hum', 0.12)],
    shot: (f, d, w) => (
      <Frame
        cam={{ x: 430, y: 560, z: ease(f, 0, d, 2.3, 2.7) }}
        f={f}
        mood="interior"
        blur={6}
        world={<Home f={f} />}
        fg={withGauge(<Vee2 x={430} y={GROUND2 + 20} s={1.1} f={f} face={0} expr={after(f, w('somehow')) ? 'smug' : 'thinking'} look={[0, -1]} tilt={after(f, w('somehow')) ? 4 : 0} />, 430, gy(GROUND2 + 20, 1.1), 1, f)}
        halo="#5CE6FF"
      />
    ),
  },
  {
    id: 'title',
    section: 'Hook',
    vo: 'What if you could control gravity?',
    trans: 'flash',
    sfx: [{ at: 0, s: 'boom', v: 0.4 }, { at: 'gravity', s: 'whoosh', v: 0.35, shift: -6 }],
    shot: (f, d) => {
      const cam: Cam = { x: 1400, y: 500, z: 0.6 };
      const up = ease(f, 0, d, 0, 80);
      return (
        <Frame
          cam={cam}
          f={f + 100}
          mood="dusk"
          back={<StreetSky cam={cam} f={f} mood="dusk" />}
          world={
            <Street f={f + 100} crowd={0} parked={false}>
              <Car2D x={900} y={CURB + 170 - up * 0.6} f={0} c="#E8403A" />
              <Car2D x={2100} y={CURB + 200 - up} f={0} kind="cab" dir={-1} />
              <FloatTree x={3060} y={GROUND2 + 40 - up * 0.7} f={f} rot={up * 0.05} s={0.95} />
              <Pigeon x={1200} y={GROUND2 + 50 - up * 2} f={f} fly={0} />
              {[0, 1, 2].map((i) => (
                <Figure2D key={i} x={1500 + i * 220} y={GROUND2 + 40 - up * (0.6 + i * 0.3)} f={f} face={0} top={['#3E8A7A', '#E2A93A', '#C8553D'][i]} hair={(['cap', 'bun', 'long'] as const)[i]} hairC={['#E2A93A', '#2A1A14', '#3A2418'][i]} expr="shocked" handsUp={0.8} seed={3 + i} />
              ))}
            </Street>
          }
          html={<TitleCard2D f={f} d={d} />}
        />
      );
    },
  },

  /* ---------------- ORIGIN: small wonders ---------------- */
  {
    id: 'o1',
    section: 'Origin',
    vo: 'It takes you a while to find the rules. <short pause> You look at something, you move your thumb, and its weight follows.',
    trans: 'fade',
    sfx: [bed('birds', 0.12)],
    shot: (f, d, w) => {
      const t = w('thumb');
      const k = ramp(f, t, 20);
      return (
        <Frame
          cam={{ x: ease(f, 0, d, 560, 620), y: 620, z: 1.25 }}
          f={f}
          mood="interior"
          world={<Home f={f} />}
          fg={withGauge(
            <>
              <Vee2 x={430} y={GROUND2 + 20} s={1.1} f={f} face={-1} expr={after(f, t) ? 'happy' : 'thinking'} look={[-1, 0.2]} />
              <g transform={`translate(0 ${-k * 120 + bob(f, 2, 6) * k})`}>
                <Cup x={260} y={GROUND2 - 190} s={1.1} tilt={k * 10} f={f} steam={false} />
              </g>
              <Dial x={260} y={GROUND2 - 210 - k * 120} r={60} o={ramp(f, w('look'), 10) * 0.7} f={f} />
            </>,
            430,
            gy(GROUND2 + 20, 1.1),
            after(f, t) ? lin(f, t, t + 20, 1, 0.4) : 1,
            f,
          )}
          halo="#5CE6FF"
        />
      );
    },
  },
  {
    id: 'o2',
    section: 'Origin',
    vo: 'Your phone goes first. <short pause> It lifts off the table and turns slowly in the air, like a fish.',
    sfx: [bed('birds', 0.1)],
    shot: (f, d, w) => {
      const k = ramp(f, w('lifts'), 26);
      const px = 260 + Math.sin(f / 30) * 20 * k;
      const py = GROUND2 - 204 - k * 160 + bob(f, 3, 8) * k;
      return (
        <Frame
          cam={{ x: 280, y: ease(f, 0, d, 640, 560), z: 2.4 }}
          f={f}
          mood="interior"
          blur={7}
          world={<Home f={f} />}
          fg={
            <>
              <Phone x={px} y={py} rot={k * (f * 1.2)} s={1.2} />
              <Dial x={px} y={py} r={70} f={f} o={k * 0.6} />
            </>
          }
          halo="#5CE6FF"
        />
      );
    },
  },
  {
    id: 'o3',
    section: 'Origin',
    vo: 'Then the fridge. <short pause> It drifts toward the ceiling with the door swinging open, <short pause> and a jar of pickles leaves without you.',
    sfx: [bed('hum', 0.1), { at: 'swinging', s: 'creak', v: 0.3 }],
    shot: (f, d, w) => {
      const lift = ease(f, w('drifts'), w('drifts') + 70, 0, 260);
      const door = ramp(f, w('swinging'), 22);
      const jt = since(f, w('pickles'));
      const jar: [number, number] | null = door > 0.3 ? [-260 + Math.max(0, jt) * 2.4, GROUND2 - 220 - lift - Math.max(0, jt) * 1.2 + bob(f, 5, 6)] : null;
      const catUp = ramp(f, w('drifts'), 20);
      return (
        <Frame
          cam={{ x: -120, y: 520, z: 1.0 }}
          f={f}
          mood="interior"
          world={
            <Home f={f} cat={<Cat2D x={40} y={GROUND2 - 4} f={f} s={0.8} lookUp={catUp} />}>
              <Fridge x={-330} y={GROUND2} dy={lift} tilt={Math.sin(f / 30) * 3 * (lift / 260)} door={door} jar={jar} />
            </Home>
          }
          fg={withGauge(<Vee2 x={250} y={GROUND2 + 20} s={1.1} f={f} face={-1} expr={door > 0.5 ? 'shocked' : 'thinking'} look={[-1, -0.6]} handsUp={door > 0.5 ? 0.35 : 0} />, 250, gy(GROUND2 + 20, 1.1), lin(f, w('drifts'), w('drifts') + 30, 1, 0.3), f)}
          halo="#5CE6FF"
        />
      );
    },
  },
  {
    id: 'o4',
    section: 'Origin',
    vo: 'You catch the jar. <short pause> You put the fridge back. <short pause> Then you sit on the kitchen floor for a long time.',
    sfx: [bed('hum', 0.1), { at: 'back', s: 'thud', v: 0.45 }],
    shot: (f, d, w) => {
      const back = w('back');
      const lift = after(f, back) ? ease(f, back - 12, back + 4, 260, 0) : 260;
      const sit = after(f, w('sit'));
      return (
        <Frame
          cam={{ x: -60, y: 600, z: ease(f, 0, d, 1.05, 1.2) }}
          f={f}
          mood="interior"
          shake={after(f, back) && f < back + 8 ? 0.6 : 0}
          world={
            <Home f={f} cat={<Cat2D x={360} y={GROUND2 - 4} f={f} s={0.8} />}>
              <Fridge x={-330} y={GROUND2} dy={lift} door={0} />
            </Home>
          }
          fg={withGauge(
            sit ? <Vee2 x={120} y={GROUND2 + 20} s={1.1} f={f} face={1} sit expr="sleepy" /> : <Vee2 x={120} y={GROUND2 + 20} s={1.1} f={f} face={-1} expr="shocked" handsUp={0.3} />,
            120,
            gy(GROUND2 + 20, 1.1) + (sit ? 90 : 0),
            1,
            f,
            0.8,
          )}
          halo="#5CE6FF"
        />
      );
    },
  },
  {
    id: 'o5',
    section: 'Origin',
    vo: 'Then you open the window, and look at the pigeon on the bakery sign.',
    sfx: [bed('street', 0.14), { at: 'open', s: 'creak', v: 0.25 }],
    shot: (f, d) => (
      <Frame
        cam={{ x: 1000, y: ease(f, 0, d, 420, 380), z: ease(f, 0, d, 1.3, 1.7) }}
        f={f}
        mood="interior"
        world={<Home f={f} />}
        fg={<Vee2 x={1000} y={GROUND2 + 120} s={1.1} f={f} face={0} expr="thinking" look={[0.4, -0.3]} />}
      />
    ),
  },
  {
    id: 'o6',
    section: 'Origin',
    vo: "One flick, and the pigeon weighs nothing. <short pause> It doesn't notice. <short pause> It keeps pecking, and slowly rises off the sign like a balloon somebody forgot.",
    sfx: [bed('street', 0.14)],
    shot: (f, d, w) => {
      const r = after(f, w('rises')) ? ease(f, w('rises'), d, 0, 160) : 0;
      const cam: Cam = { x: 360, y: GROUND2 - 470 - r * 0.4, z: ease(f, 0, d, 2.2, 2.5) };
      return (
        <Frame
          cam={cam}
          f={f}
          mood="day"
          back={<StreetSky cam={cam} f={f} />}
          world={<Street f={f} />}
          fg={
            <>
              <Pigeon x={360} y={GROUND2 - 440 - r} f={f} seed={9} />
              <Dial x={380} y={GROUND2 - 470 - r} r={50} f={f} o={ramp(f, w('flick'), 10) * 0.6} />
            </>
          }
          screen={<Leaves f={f} n={6} />}
          halo="#5CE6FF"
        />
      );
    },
  },
  {
    id: 'o7',
    section: 'Origin',
    vo: 'Walt from downstairs is on the sidewalk, watching it go. <short pause> Walt has bad knees and an opinion about everything. <short pause> This time, he says nothing. <short pause> He just looks up at your window.',
    sfx: [bed('street', 0.14)],
    shot: (f, d, w) => {
      const up = after(f, w('looks'));
      const cam: Cam = { x: ease(f, 0, d, -60, 40), y: 620, z: 1.25 };
      return (
        <Frame
          cam={cam}
          f={f}
          mood="day"
          back={<StreetSky cam={cam} f={f} />}
          world={
            <Street f={f} keep={[-180, 260]}>
              <Pigeon x={200} y={GROUND2 - 640 - f * 0.6} f={f} seed={9} s={0.8} />
            </Street>
          }
          fg={<Figure2D {...WALT} x={-180} y={GROUND2 + 40} f={f} face={1} expr={up ? 'thinking' : after(f, w('nothing')) ? 'neutral' : 'shocked'} look={up ? [0.3, -1] : [0.6, -1]} hold="paper" lean={4} tilt={up ? -6 : 0} />}
          near={<Near f={f} seed={2} people={false} />}
        />
      );
    },
  },

  /* ---------------- ACT 1: wonder ---------------- */
  {
    id: 'a1',
    section: 'Act 1',
    vo: 'The next morning, it starts to rain. <short pause> You lean out of the window, and you turn the rain around.',
    trans: 'fade',
    sfx: [bed('rain', 0.2)],
    shot: (f, d, w) => {
      const k = ramp(f, w('around'), 40);
      const cam: Cam = { x: ease(f, 0, d, 1100, 1300), y: 560, z: 0.85 };
      return (
        <Frame
          cam={cam}
          f={f + 300}
          mood="winter"
          back={<StreetSky cam={cam} f={f} mood="winter" birds={false} />}
          world={<Street f={f + 300} wet umbrellas crowd={10} react={w('around') + 10} />}
          screen={<UpRain f={f} k={k} />}
          near={<Near f={f} seed={3} people={false} />}
        />
      );
    },
  },
  {
    id: 'a2',
    section: 'Act 1',
    vo: 'Every drop stops, <short pause> and falls up. <short pause> Kids run out of the bakery with their hands in the air, catching rain that is going the wrong way.',
    sfx: [bed('rain', 0.16), { at: 'Kids', s: 'birds', v: 0.1 }],
    shot: (f, d, w) => {
      const kids = after(f, w('Kids'));
      const cam: Cam = { x: 420, y: 640, z: 1.15 };
      return (
        <Frame
          cam={cam}
          f={f + 400}
          mood="winter"
          back={<StreetSky cam={cam} f={f} mood="winter" birds={false} />}
          world={
            <Street f={f + 400} wet crowd={0}>
              {[0, 1, 2].map((i) => {
                const run = kids ? Math.max(0, since(f, w('Kids')) - i * 6) : 0;
                const goal = 260 + i * 120;
                const x = 520 + Math.min(run * 5, goal);
                const moving = run * 5 < goal;
                return (
                  <Figure2D key={i} x={x} y={GROUND2 + 40 + i * 8} s={0.95} tall={0.62} f={f} face={moving ? 1 : 0} walk={moving ? 1 : 0} speed={1.6} top={['#E2A93A', '#5A7AB8', '#E86AA0'][i]} hair={(['curly', 'cap', 'bun'] as const)[i]} hairC={['#2A1A14', '#C8403A', '#3A2418'][i]} expr="happy" handsUp={kids ? 0.9 : 0} seed={90 + i} />
                );
              })}
              <Figure2D x={340} y={GROUND2 + 30} f={f} face={1} top="#8A5A9A" hair="long" hairC="#2A1A14" expr="happy" look={[0, -1]} seed={13} hold="umbrella" holdC="#3E6AA8" />
            </Street>
          }
          screen={<UpRain f={f + 60} k={1} />}
        />
      );
    },
  },
  {
    id: 'a3',
    section: 'Act 1',
    vo: 'Then you try it on yourself. <short pause> Moon gravity. <short pause> One sixth of normal. <short pause> Every step carries you over a parked car.',
    trans: 'fade',
    sfx: [bed('street', 0.14), { at: 'step', s: 'whoosh', v: 0.3 }],
    shot: (f, d, w) => {
      const j = w('step');
      const t = since(f, j);
      const arc = t > 0 ? Math.max(0, Math.sin(Math.min(1, t / 70) * Math.PI)) * 420 : 0;
      const vx = 960 + Math.max(0, t) * 4;
      const cam: Cam = { x: 1100 + Math.max(0, t) * 3, y: 560 - arc * 0.4, z: 0.95 };
      return (
        <Frame
          cam={cam}
          f={f + 500}
          mood="day"
          back={<StreetSky cam={cam} f={f} />}
          world={<Street f={f + 500} keep={[vx, 200]} />}
          fg={withGauge(
            <Vee2 x={vx} y={CURB + 40 - arc} s={1.05} f={f} face={1} expr={arc > 50 ? 'happy' : 'smug'} squash={t > 0 && t < 6 ? 0.88 : 1} wave={arc > 80 ? 0.6 : 0} tilt={arc > 40 ? 8 : 0} />,
            vx,
            gy(CURB + 40 - arc, 1.05),
            after(f, w('Moon')) ? 0.17 : 1,
            f,
          )}
          screen={<SunLight f={f} o={0.8} />}
          near={<Near f={f} seed={4} />}
          halo="#5CE6FF"
        />
      );
    },
  },
  {
    id: 'a4',
    section: 'Act 1',
    vo: 'You leave for work in long, slow bounds. <short pause> You clear a taxi. <short pause> Then a delivery van. <laugh> It is the best commute of your life.',
    sfx: [bed('street', 0.16), { at: 'taxi', s: 'whoosh', v: 0.25 }, { at: 'van', s: 'whoosh', v: 0.25 }],
    shot: (f) => {
      const period = 64;
      const ph = (f % period) / period;
      const arc = Math.sin(ph * Math.PI) * 380;
      const vx = 900 + f * 7.5;
      const cam: Cam = { x: vx + 150, y: 560, z: 0.85 };
      return (
        <Frame
          cam={cam}
          f={f + 600}
          mood="day"
          back={<StreetSky cam={cam} f={f} />}
          world={
            <Street f={f + 600} parked={false} keep={[vx, 220]}>
              <Car2D x={1500} y={CURB + 120} f={0} kind="cab" />
              <Car2D x={2300} y={CURB + 120} f={0} kind="van" c="#E8E0D0" />
              <Car2D x={3100} y={CURB + 120} f={0} c="#4A7A9A" />
              <Figure2D x={2000} y={GROUND2 + 40} f={f} face={-1} top="#E2A93A" hair="bun" hairC="#2A1A14" expr="shocked" look={[-1, -1]} seed={8} hold="cup" />
            </Street>
          }
          fg={withGauge(
            <Vee2 x={vx} y={CURB + 40 - arc} s={1.0} f={f} face={1} expr="happy" walk={arc < 30 ? 1 : 0} squash={ph < 0.06 || ph > 0.94 ? 0.9 : 1} tilt={6} wave={arc > 200 ? 0.5 : 0} />,
            vx,
            gy(CURB + 40 - arc, 1.0),
            0.17,
            f,
            0.9,
            0.9,
          )}
          screen={<SunLight f={f} o={0.7} />}
          near={<Near f={f} seed={5} />}
          halo="#5CE6FF"
        />
      );
    },
  },
  {
    id: 'a5',
    section: 'Act 1',
    vo: 'On the way home, Walt is on the stoop with two bags of groceries and a face full of regret. <short pause> You make the bags weigh nothing.',
    sfx: [bed('street', 0.14), { at: 'groceries', s: 'paper', v: 0.25 }],
    shot: (f, d, w) => {
      const light = after(f, w('nothing'));
      const cam: Cam = { x: ease(f, 0, d, -260, -150), y: 620, z: 1.25 };
      return (
        <Frame
          cam={cam}
          f={f + 700}
          mood="dusk"
          back={<StreetSky cam={cam} f={f} mood="dusk" />}
          world={
            <Street f={f + 700} keep={[-100, 500]}>
              <Stoop x={-400} y={GROUND2 + 10} />
              <Figure2D {...WALT} x={-40} y={GROUND2 + 10} f={f} face={-1} expr={light ? 'shocked' : 'sad'} look={[0, 0.6]} hold="bag" holdC="#C8955A" lean={light ? 0 : 12} squash={light ? 1.03 : 0.96} />
              {light ? <Dial x={-10} y={GROUND2 - 120} r={46} f={f} o={0.5} /> : null}
            </Street>
          }
          fg={<Vee2 x={300} y={GROUND2 + 50} s={1.0} f={f} face={-1} expr="smug" look={[-1, -0.3]} />}
          near={<Near f={f} seed={6} people={false} />}
          halo="#5CE6FF"
        />
      );
    },
  },
  {
    id: 'a6',
    section: 'Act 1',
    vo: 'He climbs the stairs, and stops at the top. <short pause> "Careful with that," he says. <short pause> He does not say with what.',
    sfx: [bed('street', 0.12), { at: 'climbs', s: 'steps', v: 0.3 }],
    shot: (f, d, w) => {
      const climb = ease(f, w('climbs'), w('top'), 0, 1);
      const step = climb * 5;
      const wx = -40 - step * 60;
      const wy = GROUND2 - step * 40;
      const talk = after(f, w('Careful')) && f < w('says') ? 0.8 : 0;
      const cam: Cam = { x: ease(f, 0, d, -200, -260), y: ease(f, 0, d, 600, 520), z: ease(f, 0, d, 1.25, 1.6) };
      return (
        <Frame
          cam={cam}
          f={f + 800}
          mood="dusk"
          back={<StreetSky cam={cam} f={f} mood="dusk" />}
          world={
            <Street f={f + 800} crowd={4} keep={[-200, 600]}>
              <Stoop x={-400} y={GROUND2 + 10} />
              <Figure2D {...WALT} x={wx} y={wy + 10} f={f} face={after(f, w('top')) ? 1 : -1} walk={climb > 0 && climb < 1 ? 0.6 : 0} speed={0.7} expr={after(f, w('Careful')) ? 'thinking' : 'neutral'} talk={talk} hold="bag" holdC="#C8955A" look={after(f, w('top')) ? [1, 0.2] : [0, 0]} />
            </Street>
          }
          fg={<Vee2 x={300} y={GROUND2 + 50} s={1.0} f={f} face={-1} expr={after(f, w('not')) ? 'thinking' : 'neutral'} look={[-1, -0.5]} />}
          halo="#5CE6FF"
        />
      );
    },
  },
  {
    id: 'a7',
    section: 'Act 1',
    vo: 'That night, you set yourself to zero and float up off your bed. <short pause> You sleep on the ceiling, <short pause> with the cat looking up at you like you owe it money.',
    trans: 'fade',
    sfx: [bed('crickets', 0.14)],
    shot: (f, d, w) => {
      const up = ease(f, w('float'), w('float') + 60, 0, 520);
      const cam: Cam = { x: 1500, y: ease(f, 0, d, 560, 460), z: 1.0 };
      return (
        <Frame
          cam={cam}
          f={f}
          mood="interiorNight"
          world={
            <Home f={f} night cat={<Cat2D x={1700} y={876} f={f} s={0.9} lookUp={ramp(f, w('cat'), 15)} />}>
              <g transform="translate(1500 880)">
                <rect x={-260} y={-120} width={520} height={120} rx={14} fill="#5A6A9A" stroke="#17121C" strokeWidth={5} />
                <rect x={-260} y={-150} width={520} height={40} rx={14} fill="#E8E0D0" stroke="#17121C" strokeWidth={4} />
                <rect x={-280} y={-260} width={30} height={260} fill="#6E4A30" stroke="#17121C" strokeWidth={4} />
                <ellipse cx={-180} cy={-160} rx={70} ry={26} fill="#F2EEE4" stroke="#17121C" strokeWidth={3} />
              </g>
            </Home>
          }
          fg={withGauge(
            <g transform={`rotate(${-90 * ramp(f, w('float'), 40)} 1500 ${GROUND2 - 150 - up})`}>
              <Vee2 x={1500} y={GROUND2 - 40 - up + bob(f, 7, 6)} s={1.0} f={f} face={0} expr="sleepy" />
            </g>,
            1380,
            GROUND2 - 260 - up,
            0,
            f,
            0.5,
            0.8,
          )}
          halo="#5CE6FF"
        />
      );
    },
  },
  {
    id: 'a8',
    section: 'Act 1',
    vo: 'You wake up with your face puffed up like a balloon, and a headache behind your eyes. <short pause> Floating, it turns out, is not free.',
    sfx: [bed('birds', 0.1), { at: 'wake', s: 'thud', v: 0.35 }],
    shot: (f, d, w) => {
      const puff = 1 - ramp(f, w('free'), 30);
      return (
        <Frame
          cam={{ x: 1500, y: 640, z: 2.2 }}
          f={f}
          mood="interior"
          blur={6}
          world={<Home f={f} cat={<Cat2D x={1700} y={876} f={f} s={0.9} />} />}
          fg={
            <g transform={`translate(1500 ${GROUND2 - 300}) scale(${1 + puff * 0.12} ${1 + puff * 0.04}) translate(-1500 ${-(GROUND2 - 300)})`}>
              <Vee2 x={1500} y={GROUND2 + 20} s={1.0} f={f} face={0} expr={puff > 0.5 ? 'sad' : 'sleepy'} tilt={Math.sin(f / 30) * 4} />
            </g>
          }
        />
      );
    },
  },

  /* ---------------- COMPLICATION: the catch, the bus ---------------- */
  {
    id: 'c1',
    section: 'Complication',
    vo: 'Then it stops being a game. <short pause> Fourth floor, across the street, an air conditioner slips out of a window.',
    trans: 'fade',
    sfx: [bed('street', 0.16), { at: 'slips', s: 'creak', v: 0.4 }],
    shot: (f, d, w) => {
      const s0 = w('slips');
      const t = Math.max(0, f - s0);
      const acY = GROUND2 - 640 + 0.5 * 1.1 * t * t;
      const cam: Cam = { x: ease(f, 0, s0, 2000, 1900), y: ease(f, 0, s0, 520, 460), z: 0.9 };
      return (
        <Frame
          cam={cam}
          f={f + 900}
          mood="day"
          back={<StreetSky cam={cam} f={f} />}
          world={
            <Street f={f + 900} keep={[2050, 200]}>
              <ACUnit x={1900} y={Math.min(acY, GROUND2 - 200)} rot={t * 2} drip={f} />
              <Stroller x={1990} y={GROUND2 + 40} s={1} />
              <Figure2D {...MOM} x={2110} y={GROUND2 + 40} f={f} face={-1} walk={after(f, s0) ? 0 : 0.6} speed={0.6} />
            </Street>
          }
          near={<Near f={f} seed={7} />}
        />
      );
    },
  },
  {
    id: 'c2',
    section: 'Complication',
    vo: 'Below it, a woman is pushing a stroller.',
    sfx: [bed('street', 0.12), { at: 'stroller', s: 'heartbeat', v: 0.45 }],
    shot: (f, d) => {
      const cam: Cam = { x: 2030, y: 720, z: ease(f, 0, d, 1.6, 2.0) };
      return (
        <Frame
          cam={cam}
          f={f + 940}
          mood="day"
          back={<StreetSky cam={cam} f={f} />}
          world={
            <Street f={f + 940} keep={[2050, 260]}>
              <Stroller x={1990} y={GROUND2 + 40} s={1} />
              <Figure2D {...MOM} x={2110} y={GROUND2 + 40} f={f} face={-1} />
            </Street>
          }
          screen={
            <g transform={`translate(${960 + Math.sin(f / 3) * 3} ${80 + f * 2.2})`}>
              <ACUnit x={0} y={0} rot={20 + f} />
            </g>
          }
        />
      );
    },
  },
  {
    id: 'c3',
    section: 'Complication',
    vo: 'You do not think. <short pause> You look, and you pull the dial to zero. <gasp>',
    sfx: [bed('street', 0.1), { at: 'zero', s: 'whoosh', v: 0.35 }],
    shot: (f, d, w) => {
      const z0 = w('zero');
      const cam: Cam = { x: 1700, y: 600, z: 2.3 };
      return (
        <Frame
          cam={cam}
          f={f + 960}
          mood="day"
          back={<StreetSky cam={cam} f={f} />}
          blur={6}
          world={<Street f={f + 960} />}
          fg={withGauge(<Vee2 x={1700} y={GROUND2 + 50} s={1.05} f={f} face={1} expr={after(f, w('look')) ? 'scared' : 'shocked'} look={[1, -1]} wave={after(f, w('pull')) ? 0.9 : 0} lean={after(f, w('pull')) ? -4 : 0} />, 1700, gy(GROUND2 + 50, 1.05), after(f, z0) ? 0 : lin(f, w('pull'), z0, 1, 0), f)}
          halo="#5CE6FF"
        />
      );
    },
  },
  {
    id: 'c4',
    section: 'Complication',
    vo: 'The air conditioner stops a meter above her head. <short pause> It turns slowly, dripping. <short pause> She looks up. <short pause> Then she looks at you.',
    sfx: [bed('street', 0.12), { at: 'dripping', s: 'drip', v: 0.3 }],
    shot: (f, d, w) => {
      const atYou = after(f, w('Then'));
      const cam: Cam = { x: ease(f, 0, d, 2050, 1950), y: 620, z: 1.2 };
      return (
        <Frame
          cam={cam}
          f={f + 1000}
          mood="day"
          back={<StreetSky cam={cam} f={f} />}
          world={
            <Street f={f + 1000} react={0} keep={[2050, 300]}>
              <Stroller x={1990} y={GROUND2 + 40} s={1} />
              <Figure2D {...MOM} x={2110} y={GROUND2 + 40} f={f} face={atYou ? -1 : 0} expr="shocked" look={atYou ? [-1, 0] : [0, -1]} />
            </Street>
          }
          fg={
            <>
              <ACUnit x={2050} y={GROUND2 - 500 + bob(f, 2, 6)} rot={20 + f * 0.6} drip={f} />
              <Dial x={2050} y={GROUND2 - 500} r={110} f={f} o={0.6} />
            </>
          }
          halo="#5CE6FF"
        />
      );
    },
  },
  {
    id: 'c5',
    section: 'Complication',
    vo: 'She does not scream. <short pause> She just says thank you, very quietly, the way you would thank someone for holding a door.',
    sfx: [bed('street', 0.14)],
    shot: (f, d, w) => {
      const cam: Cam = { x: 2060, y: 560, z: ease(f, 0, d, 2.4, 2.7) };
      return (
        <Frame
          cam={cam}
          f={f + 1060}
          mood="day"
          back={<StreetSky cam={cam} f={f} />}
          blur={6}
          world={
            <Street f={f + 1060} keep={[2050, 300]}>
              <Stroller x={1990} y={GROUND2 + 40} s={1} />
            </Street>
          }
          fg={<Figure2D {...MOM} x={2110} y={GROUND2 + 40} f={f} face={-1} expr={after(f, w('thank')) ? 'happy' : 'shocked'} talk={after(f, w('thank')) && f < w('quietly') + 10 ? 0.6 : 0} look={[-1, 0]} />}
        />
      );
    },
  },
  {
    id: 'c6',
    section: 'Complication',
    vo: 'Someone filmed it. <short pause> By lunch, the video has forty million views. <short pause> The news calls you the Hover Guy. <short pause> You hate it. <short pause> You keep your hood up.',
    sfx: [bed('hum', 0.12)],
    shot: (f, d, w) => {
      const views = Math.round(lin(f, w('lunch'), w('views'), 1200, 40000000));
      const news = after(f, w('news'));
      return (
        <Frame
          cam={{ x: 960, y: 540, z: 1 }}
          f={f}
          mood="interior"
          back={<rect width={1920} height={1080} fill="#2A2436" />}
          world={
            <g>
              <rect x={560} y={60} width={800} height={1000} rx={60} fill="#17171E" stroke="#17121C" strokeWidth={8} />
              <rect x={600} y={130} width={720} height={860} rx={20} fill="#0E0E14" />
              <svg x={600} y={180} width={720} height={405} viewBox="0 0 720 405">
                <rect width={720} height={405} fill="#C8DEE6" />
                <rect x={0} y={250} width={720} height={155} fill="#E4D6BE" />
                <rect x={60} y={20} width={600} height={230} fill="#E8C4A8" stroke="#17121C" strokeWidth={3} />
                <g transform={`translate(360 ${170 + bob(f, 1, 4)}) rotate(${f})`}>
                  <rect x={-40} y={-28} width={80} height={56} rx={6} fill="#D8DCD8" stroke="#17121C" strokeWidth={3} />
                </g>
                <circle cx={360} cy={300} r={26} fill="#17121C" />
                <rect x={330} y={326} width={60} height={60} fill="#C8553D" />
              </svg>
              <rect x={600} y={585} width={720 * clamp((f % 90) / 90, 0, 1)} height={8} fill="#E8403A" />
              <text x={630} y={650} fontFamily="Montserrat, sans-serif" fontWeight={800} fontSize={34} fill="#FFFFFF">
                Guy stops falling AC with his MIND
              </text>
              <text x={630} y={700} fontFamily="Montserrat, sans-serif" fontWeight={800} fontSize={28} fill="#9A9AA8">
                {views.toLocaleString('en-US')} views
              </text>
              {news ? (
                <g transform={`translate(0 ${(1 - ramp(f, w('news'), 10)) * 60})`}>
                  <rect x={600} y={760} width={720} height={110} fill="#C8302A" />
                  <text x={630} y={830} fontFamily="Montserrat, sans-serif" fontWeight={800} fontSize={46} fill="#FFFFFF">
                    WHO IS THE HOVER GUY?
                  </text>
                </g>
              ) : null}
            </g>
          }
          fg={after(f, w('hood')) ? <Vee2 x={1600} y={1160} s={1.2} f={f} face={-1} expr="sad" look={[-1, 0.4]} /> : null}
          drift={0.5}
        />
      );
    },
  },
  {
    id: 'c7',
    section: 'Complication',
    vo: 'Then the first ice of the winter. <short pause> A city bus takes the corner too fast and slides toward a crosswalk full of people.',
    trans: 'fade',
    sfx: [bed('wind', 0.18), { at: 'corner', s: 'brake', v: 0.4 }, { at: 'slides', s: 'slide', v: 0.35 }],
    shot: (f, d, w) => {
      const s0 = w('slides');
      const bx = -600 + f * 9;
      const rot = after(f, s0) ? lin(f, s0, d, 0, 8) : 0;
      const cam: Cam = { x: ease(f, 0, d, 700, 1300), y: 640, z: 0.75 };
      return (
        <Frame
          cam={cam}
          f={f + 1200}
          mood="winter"
          back={<StreetSky cam={cam} f={f} mood="winter" birds={false} />}
          world={
            <Street f={f + 1200} road={<IcyRoad x0={1700} />} parked={false} crowd={5}>
              {[0, 1, 2, 3].map((i) => (
                <Figure2D key={i} x={1780 + i * 90} y={CURB + 120 + (i % 2) * 60} f={f} face={-1} walk={0.4} speed={0.5} top={CROSS.tops[i]} hair={CROSS.hair[i]} hairC={CROSS.hairC[i]} seed={60 + i} expr={after(f, s0) ? 'shocked' : 'neutral'} handsUp={after(f, s0) ? 0.4 : 0} />
              ))}
              <Bus2D x={bx} y={CURB + 180} f={f} spin={f * (after(f, s0) ? 2 : 10)} rot={rot} />
            </Street>
          }
          screen={<Snow f={f} />}
          near={<Near f={f} seed={8} people={false} />}
        />
      );
    },
  },
  {
    id: 'c8',
    section: 'Complication',
    vo: 'You make the bus lighter. <short pause> It goes faster.',
    sfx: [bed('wind', 0.16), { at: 'faster', s: 'slide', v: 0.45 }],
    shot: (f, d, w) => {
      const fast = after(f, w('It'));
      if (!fast) {
        const cam: Cam = { x: 1300, y: 610, z: 2.1 };
        return (
          <Frame
            cam={cam}
            f={f + 1260}
            mood="winter"
            back={<StreetSky cam={cam} f={f} mood="winter" birds={false} />}
            blur={6}
            world={<Street f={f + 1260} road={<IcyRoad x0={1700} />} />}
            fg={withGauge(<Vee2 x={1300} y={GROUND2 + 50} s={1.05} f={f} face={1} expr="scared" look={[1, 0.4]} wave={0.9} />, 1300, gy(GROUND2 + 50, 1.05), lin(f, w('lighter'), w('lighter') + 10, 1, 0.2), f)}
            screen={<Snow f={f} />}
            halo="#5CE6FF"
          />
        );
      }
      const t = since(f, w('It'));
      const bx = 700 + t * 24;
      const cam: Cam = { x: 1300, y: 680, z: 0.8 };
      return (
        <Frame
          cam={cam}
          f={f + 1260}
          mood="winter"
          back={<StreetSky cam={cam} f={f} mood="winter" birds={false} />}
          shake={0.4}
          world={
            <Street f={f + 1260} road={<IcyRoad x0={1700} />} parked={false} crowd={0}>
              {[0, 1, 2, 3].map((i) => (
                <Figure2D key={i} x={1780 + i * 90} y={CURB + 120 + (i % 2) * 60} f={f} face={-1} top={CROSS.tops[i]} hair={CROSS.hair[i]} hairC={CROSS.hairC[i]} seed={60 + i} expr="scared" handsUp={0.8} />
              ))}
              <Bus2D x={bx} y={CURB + 180 - Math.sin(f / 3) * 4} f={f} spin={f * 2} rot={8 + Math.sin(f / 4) * 2} />
            </Street>
          }
          screen={<Snow f={f} n={160} />}
        />
      );
    },
  },
  {
    id: 'c9',
    section: 'Complication',
    vo: 'With nothing holding it down, the tires lose their grip on the ice. <short pause> You just turned a bus into a hockey puck.',
    sfx: [bed('wind', 0.14), { at: 'puck', s: 'slide', v: 0.35 }],
    shot: (f, d) => {
      // the bus seen from above, spinning across the white ice like a puck
      const t = f / d;
      const bx = 300 + t * 1250;
      return (
        <Frame
          cam={{ x: 960, y: 540, z: 1 }}
          f={f}
          mood="winter"
          back={<rect width={1920} height={1080} fill="#DDE8F2" />}
          world={
            <g>
              {Array.from({ length: 18 }).map((_, i) => <ellipse key={i} cx={h1(i) * 1920} cy={h1(i + 9) * 1080} rx={140} ry={12} fill="#FFFFFF" opacity={0.7} />)}
              {Array.from({ length: 8 }).map((_, i) => <rect key={i} x={1500 + i * 60} y={300} width={36} height={500} fill="#F7F7F7" stroke="#C8D0DA" strokeWidth={3} />)}
              <path d={`M0 560 Q${bx * 0.5} ${540 + Math.sin(f / 10) * 20} ${bx} 540`} fill="none" stroke="#B8C8D8" strokeWidth={60} opacity={0.5} />
              <g transform={`translate(${bx} 540) rotate(${f * 3})`}>
                <rect x={-230} y={-80} width={460} height={160} rx={30} fill="#3E8A7A" stroke="#17121C" strokeWidth={6} />
                <rect x={-210} y={-60} width={420} height={120} rx={20} fill="#E8EEF0" stroke="#17121C" strokeWidth={4} />
                <rect x={-200} y={-30} width={60} height={60} rx={8} fill="#2A2A34" />
              </g>
              {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={1560 + i * 70} cy={440 + (i % 2) * 120} r={30} fill="#17121C" stroke="#FFFFFF" strokeWidth={3} />)}
            </g>
          }
          drift={0.6}
        />
      );
    },
  },
  {
    id: 'c10',
    section: 'Complication',
    vo: 'You have half a second. <short pause> You throw the dial the other way. <short pause> Three g.',
    sfx: [bed('wind', 0.12), { at: 'half', s: 'heartbeat', v: 0.5 }, { at: 'Three', s: 'boom', v: 0.45 }],
    shot: (f, d, w) => {
      const v = after(f, w('throw')) ? lin(f, w('throw'), w('Three'), 0.2, 3) : 0.2;
      const cam: Cam = { x: 1300, y: 600, z: ease(f, 0, d, 2.4, 2.8) };
      return (
        <Frame
          cam={cam}
          f={f + 1300}
          mood="winter"
          back={<StreetSky cam={cam} f={f} mood="winter" birds={false} />}
          blur={7}
          shake={after(f, w('Three')) ? 0.5 : 0.15}
          world={<Street f={f + 1300} />}
          fg={withGauge(<Vee2 x={1300} y={GROUND2 + 50} s={1.05} f={f} face={1} expr="scared" look={[1, 0.5]} wave={0.9} tilt={-6} squash={after(f, w('Three')) && f < w('Three') + 8 ? 0.92 : 1} />, 1300, gy(GROUND2 + 50, 1.05), v, f)}
          screen={<Snow f={f} />}
          halo="#FF8A3A"
        />
      );
    },
  },
  {
    id: 'c11',
    section: 'Complication',
    vo: 'The bus slams into the road like it fell off a building, and stops a meter from the crowd.',
    sfx: [bed('wind', 0.1), { at: 'slams', s: 'boom', v: 0.55 }, { at: 'building', s: 'crunch', v: 0.4 }, { at: 'stops', s: 'brake', v: 0.35 }],
    shot: (f, d, w) => {
      const sl = w('slams');
      const st = w('stops');
      const bx = after(f, st) ? 1360 : lin(f, 0, st, 1150, 1360);
      const slam = after(f, sl) ? Math.max(0, 1 - since(f, sl) / 14) : 0;
      const cam: Cam = { x: 1500, y: 700, z: 0.95 };
      return (
        <Frame
          cam={cam}
          f={f + 1340}
          mood="winter"
          back={<StreetSky cam={cam} f={f} mood="winter" birds={false} />}
          shake={slam}
          world={
            <Street f={f + 1340} road={<IcyRoad x0={1700} />} parked={false} crowd={0}>
              {[0, 1, 2, 3].map((i) => (
                <Figure2D key={i} x={1780 + i * 90} y={CURB + 120 + (i % 2) * 60} f={f} face={-1} top={CROSS.tops[i]} hair={CROSS.hair[i]} hairC={CROSS.hairC[i]} seed={60 + i} expr="scared" handsUp={after(f, st) ? 0.4 : 0.9} lean={after(f, st) ? -6 : 0} />
              ))}
              <Bus2D x={bx} y={CURB + 180} f={f} spin={0} rot={after(f, sl) ? 0 : 8} slam={slam} />
              {after(f, sl) ? Array.from({ length: 14 }).map((_, i) => <circle key={i} cx={bx - 300 + i * 50} cy={CURB + 200 - since(f, sl) * (2 + h1(i) * 3)} r={8 + h1(i) * 8} fill="#FFFFFF" opacity={Math.max(0, 0.8 - since(f, sl) / 30)} />) : null}
            </Street>
          }
          screen={<Snow f={f} />}
          flash={after(f, sl) ? Math.max(0, 0.4 - since(f, sl) / 10) : 0}
        />
      );
    },
  },
  {
    id: 'c12',
    section: 'Complication',
    vo: 'Nobody dies. <short pause> But that night, your hands will not stop shaking.',
    sfx: [bed('crickets', 0.14)],
    shot: (f, d) => (
      <Frame
        cam={{ x: 400, y: 640, z: ease(f, 0, d, 1.5, 1.9) }}
        f={f}
        mood="interiorNight"
        world={<Home f={f} night cat={<Cat2D x={560} y={876} f={f} s={0.8} lookUp={0.3} />} />}
        fg={withGauge(<Vee2 x={260} y={GROUND2 + 20} s={1.1} f={f} face={1} sit expr="sad" look={[0.4, 0.6]} tilt={Math.sin(f * 1.4) * 1.2} />, 260, gy(GROUND2 + 20, 1.1) + 90, 1, f, 0.6)}
        halo="#5CE6FF"
      />
    ),
  },

  /* ---------------- ACT 2: they find you ---------------- */
  {
    id: 'r1',
    section: 'Act 2',
    vo: 'Then the black SUVs show up. <short pause> Two of them. <short pause> Engines running. <short pause> Nobody gets out.',
    trans: 'fade',
    sfx: [bed('crickets', 0.12), { at: 'SUVs', s: 'rumble', v: 0.3 }],
    shot: (f, d) => {
      const cam: Cam = { x: ease(f, 0, d, 1100, 1300), y: 640, z: 0.85 };
      return (
        <Frame
          cam={cam}
          f={f + 1500}
          mood="night"
          back={nightStreetBack(cam, f)}
          world={
            <Street f={f + 1500} night parked={false} crowd={2}>
              <SUV x={900} y={CURB + 150} f={f} />
              <SUV x={1500} y={CURB + 150} f={f} />
            </Street>
          }
          near={<Near f={f} seed={9} people={false} />}
        />
      );
    },
  },
  {
    id: 'r2',
    section: 'Act 2',
    vo: 'Walt knocks on your door. <short pause> He looks at you, then at the window. <short pause> "Friends of yours?"',
    sfx: [bed('hum', 0.1), { at: 'knocks', s: 'clunk', v: 0.35 }],
    shot: (f, d, w) => (
      <Frame
        cam={{ x: -80, y: 620, z: 1.3 }}
        f={f}
        mood="interiorNight"
        world={
          <Home f={f} night>
            <rect x={-420} y={GROUND2 - 420} width={220} height={420} fill="#2A2020" stroke="#17121C" strokeWidth={5} />
            <rect x={-420} y={GROUND2 - 420} width={220} height={420} fill="#F7D58A" opacity={0.25} />
          </Home>
        }
        fg={
          <>
            <Figure2D {...WALT} x={-310} y={GROUND2 + 20} f={f} face={1} expr={after(f, w('Friends')) ? 'smug' : 'neutral'} look={after(f, w('window')) ? [1, -0.4] : [1, 0]} talk={after(f, w('Friends')) ? 1 : 0} lean={3} />
            <Vee2 x={60} y={GROUND2 + 20} s={1.1} f={f} face={-1} expr="scared" look={[-1, 0]} />
          </>
        }
      />
    ),
  },
  {
    id: 'r3',
    section: 'Act 2',
    vo: 'A drone hovers outside your bedroom at night. <short pause> You start sleeping in the bathtub. <short pause> Then you stop sleeping at all.',
    sfx: [bed('crickets', 0.1), { at: 'drone', s: 'whir', v: 0.25 }],
    shot: (f, d, w) => (
      <Frame
        cam={{ x: 1000, y: 400, z: ease(f, 0, d, 1.2, 1.5) }}
        f={f}
        mood="interiorNight"
        world={
          <Apartment
            f={f}
            night
            windowView={
              <g>
                <WindowView f={f} night />
                <Drone x={280} y={260} f={f} s={1.4} />
                <Glow2 x={280} y={320} r={160} c="white" o={0.3} />
              </g>
            }
          >
            <HomeClutter f={f} night />
          </Apartment>
        }
        fg={<Vee2 x={760} y={GROUND2 + 60} s={1.1} f={f} face={1} expr={after(f, w('stop')) ? 'sleepy' : 'scared'} look={[1, -0.5]} />}
      />
    ),
  },
  {
    id: 'r4',
    section: 'Act 2',
    vo: 'Then, one night, they come up the stairs.',
    sfx: [bed('hum', 0.1), { at: 'stairs', s: 'steps', v: 0.45 }],
    shot: (f) => {
      const beam = 0.5 + 0.5 * Math.sin(f / 5);
      return (
        <Frame
          cam={{ x: -310, y: 700, z: 2.2 }}
          f={f}
          mood="interiorNight"
          world={
            <Home f={f} night cat={null}>
              <rect x={-420} y={GROUND2 - 420} width={220} height={420} fill="#3A2C26" stroke="#17121C" strokeWidth={5} />
              <circle cx={-230} cy={GROUND2 - 210} r={8} fill="#D8B060" />
              <rect x={-420} y={GROUND2 - 10} width={220} height={10} fill="#FFF2C0" opacity={beam} />
              <path d={`M-420 ${GROUND2} L-200 ${GROUND2} L-60 ${GROUND2 + 160} L-560 ${GROUND2 + 160} Z`} fill="#FFF2C0" opacity={0.15 * beam} />
              {[0, 1].map((i) => <rect key={i} x={-380 + i * 90 + Math.sin(f / 8 + i) * 20} y={GROUND2 - 6} width={40} height={6} fill="#000" opacity={0.6} />)}
            </Home>
          }
        />
      );
    },
  },
  {
    id: 'r5',
    section: 'Act 2',
    vo: 'You go the only way they cannot follow. <short pause> Up. <short pause> Out the window, and onto the roof.',
    sfx: [bed('wind', 0.14), { at: 'Up', s: 'whoosh', v: 0.4 }],
    shot: (f, d, w) => {
      const u = w('Up');
      const y = after(f, u) ? GROUND2 + 20 - ease(f, u, u + 40, 0, 700) : GROUND2 + 20;
      return (
        <Frame
          cam={{ x: 1000, y: Math.min(600, y - 200), z: 1.1 }}
          f={f}
          mood="interiorNight"
          world={<Home f={f} night />}
          fg={withGauge(<Vee2 x={1000} y={y} s={1.1} f={f} face={0} expr="scared" handsUp={after(f, u) ? 0.8 : 0} />, 1000, gy(y, 1.1), after(f, u) ? 0.3 : 1, f)}
          halo="#5CE6FF"
        />
      );
    },
  },
  {
    id: 'r6',
    section: 'Act 2',
    vo: 'They are on the roof too. <short pause> Flashlights. <short pause> Someone saying your name, calmly, like you are a dog that got out.',
    sfx: [bed('wind', 0.2)],
    shot: (f, d, w) => {
      const lights = ramp(f, w('Flashlights'), 8);
      return (
        <Frame
          cam={{ x: ease(f, 0, d, 300, 500), y: 560, z: 0.9 }}
          f={f}
          mood="night"
          back={nightBack(f)}
          world={
            <NightRoof f={f}>
              {[0, 1, 2].map((i) => (
                <g key={i}>
                  <Figure2D {...AGENT} x={-500 + i * 200} y={GROUND2 + 40} f={f} face={1} seed={80 + i} hold="phone" talk={i === 1 && after(f, w('name')) ? 0.7 : 0} />
                  <path d={`M${-440 + i * 200} ${GROUND2 - 150} L600 ${GROUND2 - 260 + i * 50} L600 ${GROUND2 - 100 + i * 50} Z`} fill="#FFF2C0" opacity={0.18 * lights} />
                </g>
              ))}
              <Vee2 x={760} y={GROUND2 + 40} s={1.05} f={f} face={-1} expr="scared" look={[-1, 0]} lean={-6} />
            </NightRoof>
          }
        />
      );
    },
  },
  {
    id: 'r7',
    section: 'Act 2',
    vo: '"We just want to talk," says the one in front. <short pause> Nobody who just wants to talk brings six people to a roof.',
    sfx: [bed('wind', 0.18), { at: 'six', s: 'steps', v: 0.35 }],
    shot: (f, d, w) => {
      const n = after(f, w('six')) ? 6 : 3;
      return (
        <Frame
          cam={{ x: ease(f, 0, d, 100, 300), y: 600, z: ease(f, 0, d, 1.4, 1.0) }}
          f={f}
          mood="night"
          back={nightBack(f)}
          world={
            <NightRoof f={f}>
              {Array.from({ length: n }).map((_, i) => (
                <Figure2D key={i} {...AGENT} x={-500 + i * 150 - (i > 2 ? 100 : 0)} y={GROUND2 + 40 - (i > 2 ? 20 : 0)} f={f} face={1} seed={80 + i} talk={i === 2 && f < w('Nobody') ? 0.8 : 0} hold={i % 2 ? 'phone' : 'none'} />
              ))}
              <Vee2 x={760} y={GROUND2 + 40} s={1.05} f={f} face={-1} expr="scared" look={[-1, 0]} lean={-6} />
            </NightRoof>
          }
        />
      );
    },
  },

  /* ---------------- TWIST: the city lets go ---------------- */
  {
    id: 't1',
    section: 'Twist',
    vo: 'You panic. <short pause> And the dial does not drop for one man. <short pause> It drops for everything.',
    trans: 'dip',
    sfx: [bed('wind', 0.18), { at: 'panic', s: 'heartbeat', v: 0.5 }, { at: 'everything', s: 'boom', v: 0.5 }],
    shot: (f, d, w) => {
      const v = after(f, w('drops')) ? lin(f, w('drops'), w('everything'), 1, 0) : 1;
      return (
        <Frame
          cam={{ x: 760, y: 590, z: ease(f, 0, d, 2.4, 3.0) }}
          f={f}
          mood="night"
          back={nightBack(f)}
          blur={7}
          shake={after(f, w('everything')) ? 0.6 : 0.1}
          world={<NightRoof f={f} />}
          fg={withGauge(<Vee2 x={760} y={GROUND2 + 40} s={1.05} f={f} face={0} expr="scared" handsUp={0.6} />, 760, gy(GROUND2 + 40, 1.05), v, f)}
          halo="#FF4A5A"
        />
      );
    },
  },
  {
    id: 't2',
    section: 'Twist',
    vo: 'Zero point zero zero.',
    sfx: [{ at: 'Zero', s: 'drone', v: 0.3 }],
    shot: (f) => <Frame cam={{ x: 960, y: 540, z: 1 }} f={f} mood="night" back={<rect width={1920} height={1080} fill="#0A0C1E" />} world={<Gauge x={960} y={560} v={0} f={f} s={3.2 + f * 0.004} />} drift={0.4} />,
  },
  {
    id: 't3',
    section: 'Twist',
    vo: 'The whole city lets go of the ground.',
    sfx: [{ at: 0, s: 'rumble', v: 0.4 }, { at: 'ground', s: 'whoosh', v: 0.4 }],
    shot: (f, d) => {
      const up = ease(f, 0, d, 0, 140);
      const cam: Cam = { x: 1500, y: 470, z: 0.58 };
      return (
        <Frame
          cam={cam}
          f={f + 1600}
          mood="night"
          back={nightStreetBack(cam, f)}
          shake={0.2}
          world={
            <Street f={f + 1600} night parked={false} crowd={0}>
              {[400, 1100, 1900, 2700].map((x, i) => (
                <g key={i} transform={`translate(0 ${-up * (0.6 + i * 0.15)}) rotate(${up * 0.05 * (i % 2 ? 1 : -1)} ${x} ${CURB + 100})`}>
                  <Car2D x={x} y={CURB + 120} f={0} c={['#C8553D', '#4A7A9A', '#E8E0D0', '#3E8A7A'][i]} kind={i === 2 ? 'van' : 'sedan'} />
                </g>
              ))}
              <FloatTree x={1470} y={GROUND2 + 40 - up * 0.9} f={f} rot={up * 0.04} />
              <FloatTree x={3060} y={GROUND2 + 40 - up * 0.7} f={f} rot={-up * 0.05} s={0.95} />
            </Street>
          }
        />
      );
    },
  },
  {
    id: 't4',
    section: 'Twist',
    vo: 'Cars lift off the street like leaves. <short pause> Trees pull their roots out of the sidewalk. <short pause> People drift out of their doorways in their pajamas, holding onto lampposts, holding onto each other.',
    sfx: [bed('wind', 0.3), { at: 'Trees', s: 'crunch', v: 0.3 }],
    shot: (f, d, w) => {
      const up = 140 + f * 1.2;
      const ppl = ramp(f, w('People'), 40);
      const cam: Cam = { x: ease(f, 0, d, 600, 1000), y: ease(f, 0, d, 500, 380), z: 0.82 };
      return (
        <Frame
          cam={cam}
          f={f + 1700}
          mood="night"
          back={nightStreetBack(cam, f)}
          shake={0.15}
          world={
            <Street f={f + 1700} night parked={false} crowd={0}>
              {[100, 700, 1300].map((x, i) => (
                <g key={i} transform={`translate(0 ${-up * (0.6 + i * 0.12)}) rotate(${(f * 0.2 + i * 20) * (i % 2 ? 1 : -1) * 0.3} ${x} ${CURB + 60})`}>
                  <Car2D x={x} y={CURB + 120} f={0} c={['#C8553D', '#4A7A9A', '#E8E0D0'][i]} kind={i === 2 ? 'cab' : 'sedan'} />
                </g>
              ))}
              <FloatTree x={1470} y={GROUND2 + 40 - up * 0.9} f={f} rot={up * 0.04} />
              <g transform={`translate(0 ${-ppl * 120})`}>
                {[0, 1, 2].map((i) => (
                  <g key={i} transform={`translate(${780 + i * 70} ${GROUND2 - i * 50 + bob(f, i, 10)}) rotate(${-30 + i * 25})`}>
                    <Figure2D x={0} y={0} f={f} face={0} top={PAJAMA.tops[i]} bottom={PAJAMA.bottoms[i]} hair={PAJAMA.hair[i]} hairC={PAJAMA.hairC[i]} expr="shocked" handsUp={0.7} seed={200 + i} />
                  </g>
                ))}
              </g>
              <Figure2D x={2360} y={GROUND2 - 160 + bob(f, 9, 8)} f={f} face={1} top="#F2EEE4" bottom="#C8C0B0" hair="short" hairC="#8A8A8A" expr="scared" handsUp={0.5} lean={-60} seed={210} />
            </Street>
          }
          screen={<Debris t={f} k={0.5} n={40} />}
        />
      );
    },
  },
  {
    id: 't5',
    section: 'Twist',
    vo: 'The river peels off its bed in one long silver ribbon, and rises toward the moon.',
    sfx: [bed('wind', 0.3), { at: 'river', s: 'waves', v: 0.4 }],
    shot: (f, d, w) => {
      const lift = ramp(f, w('peels'), 80);
      return (
        <Frame
          cam={{ x: 600, y: ease(f, 0, d, 380, 300), z: ease(f, 0, d, 0.62, 0.58) }}
          f={f}
          mood="night"
          back={nightBack(f, lift)}
          shake={0.2}
          world={<NightRoof f={f} lift={lift} storm={1} />}
          fg={<Vee2 x={760} y={GROUND2 + 38} s={1.05} f={f} face={0} expr="shocked" look={[0, -1]} handsUp={0.4} />}
          screen={<Debris t={f + 40} k={0.6} n={40} seed={4} />}
          halo="#FF4A5A"
        />
      );
    },
  },
  {
    id: 't6',
    section: 'Twist',
    vo: 'The agents float off the roof, still holding their flashlights, very calmly screaming.',
    sfx: [bed('wind', 0.3)],
    shot: (f, d) => {
      const up = ease(f, 0, d, 0, 400);
      return (
        <Frame
          cam={{ x: -120, y: ease(f, 0, d, 620, 460), z: 1.15 }}
          f={f}
          mood="night"
          back={nightBack(f, 1)}
          world={
            <NightRoof f={f} lift={1}>
              {Array.from({ length: 6 }).map((_, i) => (
                <g key={i} transform={`translate(${-500 + i * 150} ${GROUND2 + 40 - up * (0.6 + h1(i) * 0.6)}) rotate(${(i % 2 ? 1 : -1) * Math.min(40, 10 + f * 0.3)})`}>
                  <Figure2D {...AGENT} x={0} y={0} f={f} face={0} seed={80 + i} expr="shocked" handsUp={0.6} hold={i % 2 ? 'phone' : 'none'} />
                  <path d="M20 -200 L260 -330 L260 -200 Z" fill="#FFF2C0" opacity={0.15} />
                </g>
              ))}
            </NightRoof>
          }
          screen={<Debris t={f + 90} k={0.7} n={40} seed={6} />}
        />
      );
    },
  },
  {
    id: 't7',
    section: 'Twist',
    vo: 'And then the sky starts to leave. <short pause> A wind like nothing you have ever heard, going straight up.',
    sfx: [{ at: 'sky', s: 'wind', v: 0.6 }, { at: 'wind', s: 'rumble', v: 0.45 }],
    shot: (f) => (
      <Frame
        cam={{ x: 700, y: 480, z: 1.15 }}
        f={f}
        mood="storm"
        back={nightBack(f, 1)}
        shake={0.5}
        world={<NightRoof f={f} lift={1} storm={1} />}
        fg={
          <>
            <Vee2 x={760} y={GROUND2 + 38 + Math.sin(f / 3) * 2} s={1.05} f={f} face={0} expr="scared" handsUp={0.9} tilt={Math.sin(f / 2) * 3} />
            <Pigeon x={420} y={GROUND2 - 400 - f * 0.4} f={f} fly={0} dir={1} s={1.4} />
          </>
        }
        screen={
          <>
            <Debris t={f} k={1} n={80} />
            <Shards t={f - 20} n={40} />
          </>
        }
        halo="#FF4A5A"
      />
    ),
  },
  {
    id: 't8',
    section: 'Twist',
    vo: 'You grab the dial. <short pause> It will not move. <short pause> You have never pushed this much weight before. <short pause> Nobody has.',
    sfx: [bed('wind', 0.4), { at: 'grab', s: 'heartbeat', v: 0.5 }],
    shot: (f, d) => (
      <Frame
        cam={{ x: 760, y: 590, z: ease(f, 0, d, 2.6, 3.1) }}
        f={f}
        mood="storm"
        back={nightBack(f, 1)}
        blur={8}
        shake={0.45}
        world={<NightRoof f={f} lift={1} storm={1} />}
        fg={withGauge(<Vee2 x={760} y={GROUND2 + 38} s={1.05} f={f} face={0} expr="scared" wave={0.9} tilt={Math.sin(f * 1.3) * 2} squash={0.97 + Math.sin(f) * 0.01} />, 760, gy(GROUND2 + 38, 1.05), 0, f)}
        screen={<Debris t={f + 120} k={1} n={50} seed={7} />}
        halo="#FF4A5A"
      />
    ),
  },
  {
    id: 't9',
    section: 'Twist',
    vo: 'Then a hand lands on your shoulder.',
    sfx: [bed('wind', 0.3)],
    shot: (f, d, w) => {
      const hx = ease(f, 0, w('lands'), 560, 700);
      return (
        <Frame
          cam={{ x: 740, y: 600, z: 3.0 }}
          f={f}
          mood="storm"
          back={nightBack(f, 1)}
          blur={8}
          shake={0.3}
          world={<NightRoof f={f} lift={1} storm={1} />}
          fg={
            <>
              <Vee2 x={760} y={GROUND2 + 38} s={1.05} f={f} face={1} expr={after(f, w('shoulder')) ? 'shocked' : 'scared'} look={after(f, w('shoulder')) ? [-1, 0] : [0, 0]} wave={0.9} />
              <path d={`M400 ${GROUND2 - 220} L${hx} ${GROUND2 - 250}`} stroke="#17121C" strokeWidth={30} strokeLinecap="round" />
              <path d={`M400 ${GROUND2 - 220} L${hx} ${GROUND2 - 250}`} stroke="#8A6A4A" strokeWidth={22} strokeLinecap="round" />
              <circle cx={hx} cy={GROUND2 - 250} r={14} fill="#17121C" />
            </>
          }
          halo="#E8A84A"
        />
      );
    },
  },
  {
    id: 't10',
    section: 'Twist',
    vo: 'It is Walt. <short pause> In his slippers. <short pause> Floating.',
    sfx: [bed('wind', 0.3)],
    shot: (f, d, w) => (
      <Frame
        cam={{ x: 600, y: ease(f, 0, d, 520, 600), z: ease(f, 0, d, 1.8, 1.5) }}
        f={f}
        mood="storm"
        back={nightBack(f, 1)}
        shake={0.25}
        world={<NightRoof f={f} lift={1} storm={1} />}
        fg={
          <>
            <Vee2 x={760} y={GROUND2 + 38} s={1.05} f={f} face={-1} expr="shocked" look={[-1, -0.3]} />
            <g transform={`translate(0 ${after(f, w('Floating')) ? -ease(f, w('Floating'), w('Floating') + 30, 0, 60) : 0})`}>
              <Figure2D {...WALT} x={470} y={GROUND2 + 40 + bob(f, 3, 5)} f={f} face={1} expr="smug" look={[1, 0]} shoe="#8A4A3A" />
            </g>
          </>
        }
        halo="#E8A84A"
      />
    ),
  },
  {
    id: 't11',
    section: 'Twist',
    vo: 'Above his head, faint and old and cracked, there is a gauge just like yours.',
    sfx: [bed('wind', 0.25)],
    shot: (f, d) => (
      <Frame
        cam={{ x: 470, y: ease(f, 0, d, 560, 460), z: 2.6 }}
        f={f}
        mood="storm"
        back={nightBack(f, 1)}
        blur={7}
        world={<NightRoof f={f} lift={1} storm={1} />}
        fg={
          <>
            <Figure2D {...WALT} x={470} y={GROUND2 - 20 + bob(f, 3, 5)} f={f} face={0} expr="neutral" look={[0.4, 0]} shoe="#8A4A3A" />
            <OldGauge x={470} y={GROUND2 - 400 + bob(f, 3, 5)} v={0} f={f} o={ramp(f, 4, 30)} />
          </>
        }
        halo="#E8A84A"
      />
    ),
  },
  {
    id: 't12',
    section: 'Twist',
    vo: '"Do not pull it," he says. <short pause> "Nobody can pull that much. <short pause> You set it down. <short pause> Gently."',
    sfx: [bed('wind', 0.22)],
    shot: (f, d, w) => (
      <Frame
        cam={{ x: 620, y: 600, z: 1.9 }}
        f={f}
        mood="storm"
        back={nightBack(f, 1)}
        blur={6}
        world={<NightRoof f={f} lift={1} storm={1} />}
        fg={
          <>
            <Figure2D {...WALT} x={470} y={GROUND2 - 20 + bob(f, 3, 5)} f={f} face={1} expr="thinking" talk={0.8} look={[1, 0]} shoe="#8A4A3A" />
            <OldGauge x={470} y={GROUND2 - 400 + bob(f, 3, 5)} v={0} f={f} o={0.9} />
            {withGauge(<Vee2 x={780} y={GROUND2 + 38} s={1.05} f={f} face={-1} expr={after(f, w('Gently')) ? 'thinking' : 'scared'} look={[-1, 0]} />, 780, gy(GROUND2 + 38, 1.05), 0, f)}
          </>
        }
        halo="#E8A84A"
      />
    ),
  },
  {
    id: 't13',
    section: 'Twist',
    vo: 'So you do it together. <short pause> One point zero zero, <short pause> a little at a time.',
    sfx: [bed('wind', 0.2), { at: 'together', s: 'riser', v: 0.2 }],
    shot: (f, d, w) => {
      const v = ease(f, w('One'), d, 0, 1);
      return (
        <Frame
          cam={{ x: 620, y: 560, z: ease(f, 0, d, 1.6, 1.3) }}
          f={f}
          mood="storm"
          back={nightBack(f, 1 - v)}
          shake={0.2 * (1 - v)}
          world={<NightRoof f={f} lift={1 - v * 0.5} storm={1} />}
          fg={
            <>
              <Figure2D {...WALT} x={470} y={GROUND2 - 20 * (1 - v) + bob(f, 3, 5) * (1 - v)} f={f} face={0} expr="thinking" wave={0.9} shoe="#8A4A3A" />
              <OldGauge x={470} y={GROUND2 - 400} v={v} f={f} o={0.9} />
              {withGauge(<Vee2 x={780} y={GROUND2 + 38} s={1.05} f={f} face={0} expr="thinking" wave={0.9} />, 780, gy(GROUND2 + 38, 1.05), v, f)}
            </>
          }
          screen={<Debris t={f + 200} k={1 - v} n={40} seed={9} />}
          halo={v > 0.6 ? '#5CE6FF' : '#E8A84A'}
        />
      );
    },
  },
  {
    id: 't14',
    section: 'Twist',
    vo: 'The river comes down first, in one enormous splash. <short pause> Then the cars, one by one, onto their wheels. <short pause> Then the trees, back into their holes. <short pause> Then the people, onto their doorsteps, still holding hands.',
    sfx: [bed('rain', 0.18), { at: 'splash', s: 'splash', v: 0.55 }, { at: 'cars', s: 'thud', v: 0.35 }, { at: 'trees', s: 'thud', v: 0.3 }],
    shot: (f, d, w) => {
      if (f < w('cars')) {
        const fall = 1 - ramp(f, 0, 26);
        const sp = since(f, w('splash'));
        return (
          <Frame
            cam={{ x: 600, y: 360, z: 0.6 }}
            f={f}
            mood="night"
            back={nightBack(f)}
            shake={sp > 0 && sp < 20 ? 0.7 : 0.2}
            world={
              <NightRoof f={f} lift={fall}>
                {sp > 0 ? Array.from({ length: 30 }).map((_, i) => <circle key={i} cx={-1400 + h1(i) * 4400} cy={560 - Math.sin(Math.min(1, sp / 30) * Math.PI) * (120 + h1(i + 2) * 260)} r={12 + h1(i + 4) * 20} fill="#7AA8E8" opacity={Math.max(0, 0.9 - sp / 40)} />) : null}
              </NightRoof>
            }
          />
        );
      }
      const ct = since(f, w('cars'));
      const tt = since(f, w('trees'));
      const pt = since(f, w('people'));
      const carDown = (i: number) => Math.max(0, 160 - Math.max(0, ct - i * 12) * 8);
      const cam: Cam = { x: 1000, y: 520, z: 0.8 };
      return (
        <Frame
          cam={cam}
          f={f + 1900}
          mood="night"
          back={nightStreetBack(cam, f)}
          world={
            <Street f={f + 1900} night parked={false} crowd={0}>
              {[200, 800, 1500].map((x, i) => (
                <g key={i} transform={`translate(0 ${-carDown(i)})`}>
                  <Car2D x={x} y={CURB + 120} f={0} c={['#C8553D', '#4A7A9A', '#E8E0D0'][i]} />
                </g>
              ))}
              <FloatTree x={1470} y={GROUND2 + 40 - Math.max(0, 200 - Math.max(0, tt) * 8)} f={f} />
              {[0, 1, 2].map((i) => (
                <Figure2D key={i} x={780 + i * 80} y={GROUND2 + 30 - Math.max(0, 120 - Math.max(0, pt) * 5)} f={f} face={0} top={PAJAMA.tops[i]} bottom={PAJAMA.bottoms[i]} hair={PAJAMA.hair[i]} hairC={PAJAMA.hairC[i]} expr={pt > 20 ? 'happy' : 'shocked'} handsUp={pt > 20 ? 0.2 : 0.6} seed={200 + i} />
              ))}
            </Street>
          }
          screen={
            <g>
              {Array.from({ length: 90 }).map((_, i) => {
                const x = (h1(i) * 2000 + f * 3) % 2000;
                const y = (h1(i + 40) * 1100 + f * 26) % 1100;
                return <line key={i} x1={x} y1={y} x2={x - 5} y2={y + 34} stroke="#C8DAF5" strokeWidth={2} opacity={0.4} />;
              })}
            </g>
          }
        />
      );
    },
  },
  {
    id: 't15',
    section: 'Twist',
    vo: 'When it is over, the roof is empty. <short pause> The SUVs are gone. <short pause> Walt sits down on an air vent and rubs his knees.',
    sfx: [bed('rain', 0.14)],
    shot: (f, d, w) => (
      <Frame
        cam={{ x: ease(f, 0, d, 100, -100), y: 600, z: 1.1 }}
        f={f}
        mood="night"
        back={nightBack(f)}
        world={
          <NightRoof f={f}>
            <Figure2D {...WALT} x={-300} y={GROUND2 - 50} f={f} face={1} sit expr="sleepy" shoe="#8A4A3A" lean={after(f, w('rubs')) ? 8 : 0} />
          </NightRoof>
        }
        fg={<Vee2 x={120} y={GROUND2 + 40} s={1.05} f={f} face={-1} expr="neutral" look={[-1, 0.2]} />}
      />
    ),
  },
  {
    id: 't16',
    section: 'Twist',
    vo: '"Fifty years I carried it," he says. <short pause> "Bridges. <short pause> A ship, once. <short pause> The knees never forgave me."',
    sfx: [bed('rain', 0.12)],
    shot: (f, d, w) => {
      const ship = after(f, w('ship'));
      if (after(f, w('knees'))) {
        return (
          <Frame
            cam={{ x: -300, y: 620, z: 2.2 }}
            f={f}
            mood="night"
            back={nightBack(f)}
            blur={6}
            world={<NightRoof f={f} />}
            fg={<Figure2D {...WALT} x={-300} y={GROUND2 - 50} f={f} face={1} sit expr="smug" talk={0.6} shoe="#8A4A3A" />}
            halo="#E8A84A"
          />
        );
      }
      // memory, warm and faded: young Walt holding up a bridge span, then a ship
      return (
        <Frame
          cam={{ x: 960, y: 540, z: 1 }}
          f={f}
          mood="dusk"
          back={<rect width={1920} height={1080} fill="#E8C898" />}
          world={
            <g style={{ filter: 'sepia(0.5)' }}>
              <rect x={0} y={700} width={1920} height={380} fill="#5A7A9A" />
              {ship ? (
                <g transform={`translate(1100 ${560 + bob(f, 2, 8)})`}>
                  <path d="M-420 0 L420 0 L340 120 L-340 120 Z" fill="#8A3A2A" stroke="#17121C" strokeWidth={6} />
                  <rect x={-260} y={-120} width={420} height={120} fill="#F2EEE4" stroke="#17121C" strokeWidth={5} />
                  <rect x={-80} y={-220} width={70} height={100} fill="#C8403A" stroke="#17121C" strokeWidth={5} />
                  {Array.from({ length: 6 }).map((_, i) => <circle key={i} cx={-230 + i * 70} cy={-60} r={14} fill="#5A6A80" stroke="#17121C" strokeWidth={3} />)}
                  <path d="M-420 130 Q0 160 420 130" fill="none" stroke="#9AC8E8" strokeWidth={8} opacity={0.6} />
                </g>
              ) : (
                <g>
                  <rect x={300} y={500} width={1320} height={50} fill="#6A6A74" stroke="#17121C" strokeWidth={5} />
                  {Array.from({ length: 12 }).map((_, i) => <line key={i} x1={320 + i * 110} y1={500} x2={370 + i * 110} y2={420} stroke="#6A6A74" strokeWidth={10} />)}
                  <rect x={300} y={550} width={60} height={200} fill="#6A6A74" stroke="#17121C" strokeWidth={4} />
                </g>
              )}
              <Figure2D {...WALT} hairC="#3A2A22" top="#4A6A9A" x={560} y={760} s={1.1} f={f} face={1} expr="smug" handsUp={0.9} />
              <OldGauge x={560} y={300} v={ship ? 0.02 : 0.05} f={f} o={0.9} />
            </g>
          }
          drift={0.6}
        />
      );
    },
  },
  {
    id: 't17',
    section: 'Twist',
    vo: '"They came for me too. <short pause> Once they see you set a whole city down, <short pause> they stop coming."',
    sfx: [bed('rain', 0.1)],
    shot: (f, d) => (
      <Frame
        cam={{ x: -100, y: 600, z: ease(f, 0, d, 1.2, 1.4) }}
        f={f}
        mood="night"
        back={nightBack(f)}
        world={
          <NightRoof f={f}>
            <Figure2D {...WALT} x={-300} y={GROUND2 - 50} f={f} face={1} sit expr="smug" talk={f < d - 40 ? 0.7 : 0} shoe="#8A4A3A" />
          </NightRoof>
        }
        fg={<Vee2 x={120} y={GROUND2 + 40} s={1.05} f={f} face={-1} sit expr="happy" look={[-1, 0.1]} />}
      />
    ),
  },

  /* ---------------- ENDING ---------------- */
  {
    id: 'e1',
    section: 'Ending',
    vo: 'You never use it big again.',
    trans: 'fade',
    sfx: [bed('birds', 0.14)],
    shot: (f, d) => {
      const cam: Cam = { x: ease(f, 0, d, 1250, 1350), y: 560, z: 0.95 };
      const vx = 1200 + f * 2;
      return (
        <Frame
          cam={cam}
          f={f + 2100}
          mood="day"
          back={<StreetSky cam={cam} f={f} />}
          world={<Street f={f + 2100} keep={[vx, 200]} />}
          fg={withGauge(<Vee2 x={vx} y={GROUND2 + 50} s={1.0} f={f} face={1} walk={1} expr="neutral" hold="cup" />, vx, gy(GROUND2 + 50, 1.0), 1, f, 0.5, 0.8)}
          screen={<SunLight f={f} o={0.8} />}
          near={<Near f={f} seed={10} />}
          halo="#5CE6FF"
        />
      );
    },
  },
  {
    id: 'e2',
    section: 'Ending',
    vo: "Walt's stairs feel a little lighter every morning. <short pause> He tells the neighbors it is the new knee brace. <short pause> He winks at you when he says it.",
    sfx: [bed('birds', 0.12), { at: 'stairs', s: 'steps', v: 0.25 }],
    shot: (f, d, w) => {
      const step = Math.min(5, Math.floor(f / 22));
      const p = (f % 22) / 22;
      const top = step >= 5;
      const wx = -400 + 360 - step * 60 - (top ? 0 : p * 60);
      const wy = GROUND2 - step * 40 - (top ? 0 : Math.sin(p * Math.PI) * 18 + p * 40);
      const wink = after(f, w('winks'));
      const cam: Cam = { x: -250, y: 640, z: 1.25 };
      return (
        <Frame
          cam={cam}
          f={f + 2200}
          mood="day"
          back={<StreetSky cam={cam} f={f} />}
          world={
            <Street f={f + 2200} keep={[-100, 500]}>
              <Stoop x={-400} y={GROUND2 + 10} />
              <Figure2D {...WALT} x={wx + 200} y={wy + 10} f={f} face={wink ? 1 : -1} walk={top ? 0 : 0.6} speed={0.7} expr={wink ? 'smug' : 'happy'} hold="paper" talk={after(f, w('tells')) && f < w('brace') + 10 ? 0.6 : 0} />
              <Figure2D x={420} y={GROUND2 + 30} f={f} face={-1} top="#E2A93A" hair="bun" hairC="#2A1A14" expr="happy" seed={7} hold="cup" />
            </Street>
          }
          fg={<Vee2 x={180} y={GROUND2 + 50} s={1.0} f={f} face={-1} expr="happy" look={[-1, -0.3]} hold="cup" />}
          screen={<SunLight f={f} o={0.75} />}
          near={<Near f={f} seed={11} people={false} />}
          halo="#5CE6FF"
        />
      );
    },
  },
  {
    id: 'e3',
    section: 'Ending',
    vo: "A kid's balloon somehow never gets away. <short pause> The pigeon is back on the bakery sign, heavy and annoyed.",
    sfx: [bed('street', 0.12)],
    shot: (f, d, w) => {
      const pig = after(f, w('pigeon'));
      const cam: Cam = pig ? { x: 360, y: GROUND2 - 470, z: 2.4 } : { x: 2000, y: 600, z: 1.3 };
      const slip = Math.min(1, f / 30);
      return (
        <Frame
          cam={cam}
          f={f + 2300}
          mood="day"
          back={<StreetSky cam={cam} f={f} />}
          world={
            <Street f={f + 2300} keep={[2000, 260]}>
              <Figure2D x={2000} y={GROUND2 + 40} s={0.95} tall={0.65} f={f} face={1} top="#E2A93A" hair="curly" hairC="#2A1A14" expr={f > 40 ? 'happy' : 'shocked'} look={[0.4, -1]} wave={f > 40 ? 0.7 : 0} seed={90} />
              <Balloon x={2070} y={GROUND2 - 300 - slip * 80 + (f > 40 ? ease(f, 40, 90, 0, 70) : 0) + bob(f, 6, 4)} f={f} />
            </Street>
          }
          fg={pig ? <Pigeon x={360} y={GROUND2 - 440} f={f} seed={9} /> : null}
          screen={<SunLight f={f} o={0.7} />}
        />
      );
    },
  },
  {
    id: 'e4',
    section: 'Ending',
    vo: 'And some nights, when the street is quiet, you and Walt go up to the roof and set yourselves to zero. <short pause> Just for a minute. <short pause> Just to float.',
    sfx: [bed('crickets', 0.14)],
    shot: (f, d, w) => {
      const up = after(f, w('zero')) ? ease(f, w('zero'), d, 0, 260) : 0;
      return (
        <Frame
          cam={{ x: 600, y: 420 - up * 0.4, z: 0.75 }}
          f={f}
          mood="night"
          back={nightBack(f)}
          world={<NightRoof f={f} />}
          fg={
            <>
              <g transform={`rotate(${-up * 0.08} 760 ${GROUND2 - up})`}>
                <Vee2 x={760} y={GROUND2 + 40 - up + bob(f, 7, 8) * (up / 260)} s={1.05} f={f} face={0} expr="happy" handsUp={up / 520} />
              </g>
              <g transform={`rotate(${up * 0.06} 520 ${GROUND2 - up})`}>
                <Figure2D {...WALT} x={520} y={GROUND2 + 40 - up * 0.9 + bob(f, 3, 8) * (up / 260)} f={f} face={0} expr="happy" handsUp={up / 600} shoe="#8A4A3A" />
              </g>
            </>
          }
          halo="#5CE6FF"
        />
      );
    },
  },
  {
    id: 'e5',
    section: 'Ending',
    vo: 'And sometimes, at the counter, you drop your coffee on purpose.',
    sfx: [bed('hum', 0.12)],
    shot: (f, d, w) => {
      const drop = w('drop');
      const fall = after(f, drop) ? Math.min(1, ((f - drop) / 18) ** 2) : 0;
      return (
        <Frame
          cam={{ x: 600, y: 640, z: 1.35 }}
          f={f}
          mood="interior"
          world={<Counter f={f} />}
          fg={withGauge(
            <>
              <Vee2 x={430} y={GROUND2 + 20} s={1.1} f={f} face={1} expr="smug" look={[0.6, 0.8]} />
              <Cup x={620} y={600 + fall * 262} s={1.3} tilt={fall * 30} f={f} />
            </>,
            430,
            gy(GROUND2 + 20, 1.1),
            1,
            f,
            0.35,
          )}
          halo="#FFB466"
        />
      );
    },
  },
  {
    id: 'e6',
    section: 'Ending',
    vo: 'And let it fall. <short pause> <short pause> It is the best sound in the world.',
    sfx: [{ at: 'fall', s: 'splash', v: 0.45 }],
    shot: (f, d, w) => {
      const hit = w('fall');
      const gaugeO = 1 - ramp(f, w('best'), 30);
      return (
        <Frame
          cam={{ x: 600, y: ease(f, 0, d, 820, 700), z: ease(f, 0, d, 2.6, 1.6) }}
          f={f}
          mood="interior"
          world={<Counter f={f} />}
          fg={withGauge(
            <>
              <Vee2 x={430} y={GROUND2 + 20} s={1.1} f={f} face={1} expr="happy" look={[0.6, 0.8]} />
              {after(f, hit) ? null : <Cup x={620} y={862} s={1.3} tilt={30} f={f} />}
              <Splash2 x={640} y={GROUND2 + 4} t={since(f, hit)} />
            </>,
            430,
            gy(GROUND2 + 20, 1.1),
            1,
            f,
            0.35 * gaugeO,
          )}
          halo="#FFB466"
        />
      );
    },
  },
  {
    id: 'end',
    section: 'Ending',
    vo: endScreenVO('gravity'),
    tail: 5,
    sfx: [bed('birds', 0.1)],
    shot: (f) => {
      const cam: Cam = { x: 1300, y: 600, z: 0.8 };
      return (
        <EndScreen2D f={f}>
          <Frame cam={cam} f={f + 2400} mood="dusk" back={<StreetSky cam={cam} f={f} mood="dusk" />} blur={5} world={<Street f={f + 2400} />} fg={<Vee2 x={1300} y={GROUND2 + 220} s={0.9} f={f} face={0} expr="happy" wave={1} />} />
        </EndScreen2D>
      );
    },
  },
];
