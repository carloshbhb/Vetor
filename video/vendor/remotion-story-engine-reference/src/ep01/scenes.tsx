import React from 'react';
import { pop, tw } from '../kit/anim';
import { Shot } from '../three/Shot';
import { Vee3D } from '../three/Vee3D';
import { K } from '../three/look';
import { Scene } from '../engine/types';
import { Bubble, Calendar3D, Card3D, dolly, Finger3D, Glyph, ShippingLabel, Stamp } from './bits';
import {
  B, Bar3D, BoxWall, Chute3D, Cloud3D, Coin3D, Conveyor3D, Counter3D, Crate3D, DestroyBin3D, Door3D, FCBuilding, Floor,
  Gadget3D, House3D, Monitor3D, Pallet3D, Person3D, Phone3D, Plane3D, Pod3D, PodField, Robot3D, Sign, SlamArch, Street3D,
  Tree3D, Truck3D, Van3D, VoidFloor, WarehouseShell,
} from '../three/env';

type V3 = [number, number, number];

/** true once the cue frame is reached */
const on = (f: number, cue: number) => f >= cue;
/** 0..1 ramp starting at a cue */
const ramp = (f: number, cue: number, len = 12) => tw(f, cue, cue + len, 0, 1);

/*
 * EPISODE 1: What If You Were an Amazon Package?
 * Each scene: the exact VO line, word cues for animation, SFX on words.
 * Sources for every fact are in the storyline doc's fact sheet.
 */
export const scenes: Scene[] = [
  /* ================= HOOK ================= */
  {
    id: 'h1',
    section: 'Hook',
 vo: "You are a pair of wireless headphones. <short pause> Brand new. Sealed in plastic. <short pause> <short pause> You have never played a single song.",
    sfx: [{ at: 0, s: 'drone', v: 0.35 }, { at: 'Brand', s: 'pop', v: 0.4 }],
    shot: (f, d, w) => (
      <Shot mood="night" cam={dolly(f, d, [0, 1.3, 7], [0, 1.35, 3.8], [0, 1.1, 0], 30)} keyPos={[2, 7, 4]} fogNear={6} fogFar={20}>
        <VoidFloor />
        <Vee3D body="retail" expr={on(f, w('song')) ? 'deadpan' : on(f, w('Brand')) ? 'neutral' : 'deadpan'} look={[0.4, 0]} />
      </Shot>
    ),
  },
  {
    id: 'h2',
    section: 'Hook',
 vo: "In about a day, you will be sitting on a stranger's doorstep.",
    sfx: [{ at: 'day', s: 'whoosh', v: 0.35, shift: -6 }],
    shot: (f, d, w) => (
      <Shot mood="day" cam={dolly(f, d, [5, 1.8, 14], [2.4, 1.5, 9.5], [0, 1.4, 2.4], 34)} label="~1 DAY" labelPos="right" labelOpacity={ramp(f, w('day'))}>
        <Street3D />
        <House3D p={[0, 0, 0]} />
        <House3D p={[-7, 0, 0]} c="#D9E2E8" roof="#4E5D6C" />
        <House3D p={[7, 0, 0]} c="#EAD9C0" roof="#6E4A3A" />
        <Tree3D p={[3.6, 0, 1.6]} />
        <Vee3D position={[0, 0.16, 2.75]} body="box" expr="happy" scale={0.6} />
      </Shot>
    ),
  },
  {
    id: 'h3',
    section: 'Hook',
 vo: "In about two weeks, you might be riding a conveyor belt toward a box with one word on it. <short pause> <short pause> Destroy.",
    sfx: [{ at: 0, s: 'hum', v: 0.3 }, { at: 'Destroy', s: 'boom', v: 0.7 }],
    shot: (f, d, w) => {
      const x = tw(f, 0, d, -4, 2.6);
      const hit = on(f, w('Destroy'));
      return (
        <Shot mood="cool" cam={{ pos: [x + 1.5, 1.8, 6.5], target: [x + 1.2, 1.2, 0], fov: 32 }} label="~2 WEEKS" labelPos="right" labelOpacity={ramp(f, w('weeks'))} shake={hit ? 0.5 : 0}>
          <WarehouseShell />
          <Conveyor3D len={14} />
          <DestroyBin3D p={[8, 0, 0]} />
          <Vee3D position={[x, 0.88, 0]} rotY={0.5} body="box" expr={hit ? 'shocked' : 'neutral'} scale={0.75} />
        </Shot>
      );
    },
  },
  {
    id: 'h4',
    section: 'Hook',
 vo: "And through all of it, not one person will actually put you on. <sigh> <short pause> <short pause> Along the way, you'll ride a robot, survive a machine called SLAM, and find out what really happens when someone hits return.",
    shot: (f, d) => (
      <Shot mood="warm" cam={dolly(f, d, [0.4, 1.45, 3], [0.2, 1.45, 2.4], [0, 1.25, 0], 30)}>
        <Floor c="#7A6A58" />
        <Vee3D body="retail" expr="deadpan" />
      </Shot>
    ),
  },
  {
    id: 'title',
    section: 'Hook',
 vo: "By the end of this, you'll never look at a return label the same way. <short pause> <short pause> This is what really happens. <short pause> What if you were an Amazon package?",
    tail: 0.8,
    sfx: [{ at: 'What@2', s: 'boom', v: 0.6 }, { at: 'What@2', s: 'riser', v: 0.3, shift: -40 }],
    shot: (f, d, w) => {
      const t = w('What@2');
      return (
        <Shot
          mood="night"
          cam={dolly(f, d, [0, 1.6, 6.5], [0, 1.6, 5.6], [0, 1.75, 0], 30)}
          label={on(f, t) ? 'WHAT IF YOU WERE AN AMAZON PACKAGE?' : undefined}
          labelPos="top"
          labelSize={84}
          labelOpacity={pop(f, t)}
          sub="POVerse"
          keyPos={[3, 6, 5]}
          fogNear={5}
          fogFar={18}
        >
          <VoidFloor />
          <Vee3D body="box" expr={on(f, t) ? 'shocked' : 'neutral'} scale={0.9} squash={on(f, t) ? 1 + (1 - pop(f, t)) * 0.3 : 1} />
        </Shot>
      );
    },
  },

  /* ================= ORIGIN ================= */
  {
    id: 'o1',
    section: 'Origin',
 vo: "Right now, you live in a fulfillment center. A typical one is about one point two million square feet. <short pause> That's around twenty eight football fields of stuff, all waiting for someone to want it.",
    shot: (f, d, w) => (
      <Shot
        mood="day"
        cam={dolly(f, d, [-18, 14, 62], [-6, 8, 44], [0, 4, 0], 34)}
        fogNear={40}
        fogFar={140}
        label="1.2M SQ FT"
        sub={on(f, w('twenty')) ? 'about 28 football fields' : undefined}
        labelPos="right"
        labelOpacity={ramp(f, w('one'))}
      >
        <Floor c="#7C8A6A" size={400} />
        <B p={[0, 0.01, 22]} s={[90, 0.02, 10]} c="#55585E" cast={false} />
        <FCBuilding />
        <Truck3D p={[-10, 0, 20]} />
        <Truck3D p={[14, 0, 20]} rotY={Math.PI} />
        {[-30, -20, 22, 32].map((x) => (
          <Tree3D key={x} p={[x, 0, 28]} s={1.5} />
        ))}
      </Shot>
    ),
  },
  {
    id: 'o1b',
    section: 'Origin',
 vo: "And that's a normal one. <short pause> Amazon's newest kind of warehouse, in Shreveport, Louisiana, is three point one million square feet, spread across five floors, with about ten times more robots than the older designs.",
    sfx: [{ at: 'Shreveport', s: 'whoosh', v: 0.35 }],
    shot: (f, d, w) => (
      <Shot mood="day" cam={dolly(f, d, [24, 18, 70], [10, 12, 56], [0, 8, 0], 36)} fogNear={50} fogFar={160} label="3.1M SQ FT" sub={on(f, w('five')) ? 'Shreveport, Louisiana · 5 floors' : undefined} labelPos="left" labelOpacity={ramp(f, w('three'))}>
        <Floor c="#7C8A6A" size={400} />
        <group scale={[1.3, 2.4, 1.3]}>
          <FCBuilding />
        </group>
        <Truck3D p={[-14, 0, 26]} />
        {[-36, -26, 26, 38].map((x) => (
          <Tree3D key={x} p={[x, 0, 34]} s={1.6} />
        ))}
      </Shot>
    ),
  },
  {
    id: 'o2',
    section: 'Origin',
 vo: "And your shelf makes absolutely no sense. <short pause> To your left, a dog toy. To your right, a phone case. <short pause> Above you, a tub of protein powder. <groan>",
    shot: (f, d, w) => {
      const look: [number, number] = on(f, w('Above')) ? [0, 1] : on(f, w('right')) ? [1, 0] : on(f, w('left')) ? [-1, 0] : [0, 0];
      return (
        <Shot mood="warm" cam={dolly(f, d, [1.6, 1.8, 4.2], [0.35, 1.45, 1.5], [0, 1.4, 0], 32)} fogNear={6} fogFar={26}>
          <WarehouseShell />
          <PodField rows={2} cols={5} z0={-4} />
          <Pod3D p={[0, 0.32, 0]} seed={4} emptySlot={4} />
          <Vee3D position={[0, 1.1, 0.1]} scale={0.26} body="retail" expr={on(f, w('protein')) ? 'deadpan' : 'neutral'} look={look} />
        </Shot>
      );
    },
  },
  {
    id: 'o3',
    section: 'Origin',
 vo: "That's on purpose. It's called random stow. Workers put items wherever there's an empty spot, scan the item, scan the bin, and a computer remembers exactly where everything is. <short pause> <short pause> It looks like a mess. A teddy bear next to a phone charger, next to a cookbook. <short pause> But to the computer, it is perfect.",
    sfx: [{ at: 'scan', s: 'beep', v: 0.4 }, { at: 'scan@2', s: 'beep', v: 0.4 }],
    shot: (f, d, w) => (
      <Shot mood="warm" cam={dolly(f, d, [-1.5, 2, 5.5], [2.4, 1.8, 5], [-0.5, 1.4, 0], 34, [2.6, 1.2, 0])} label="RANDOM STOW" labelPos="top" labelOpacity={ramp(f, w('random'))}>
        <WarehouseShell />
        <Pod3D p={[-1, 0.32, 0]} seed={4} emptySlot={4} />
        <Vee3D position={[-1, 1.1, 0.1]} scale={0.26} body="retail" expr="neutral" />
        <B p={[2.8, 0.5, 0]} s={[2.4, 1, 1.2]} c="#55585E" />
        <Monitor3D p={[2.8, 1, 0]} rotY={-0.25} hi={13} on={on(f, w('computer')) && Math.floor(f / 10) % 2 === 0} />
        <Person3D p={[4.6, 0, 0.8]} rotY={-0.6} c="#6E86A3" />
      </Shot>
    ),
  },
  {
    id: 'o4',
    section: 'Origin',
 vo: "It sounds like chaos, but it's faster. Most orders are tiny, often a single item. So instead of walking to a headphones aisle, a picker grabs whichever headphones are closest. <short pause> Closest wins. Not neatest.",
    shot: (f, d, w) => {
      const go = w('instead');
      const stop = w('Closest');
      return (
        <Shot mood="warm" cam={dolly(f, d, [0, 8, 12], [2, 7, 10], [0, 0.5, -5], 38)} label="CLOSEST WINS" labelPos="right" labelOpacity={ramp(f, stop)}>
          <WarehouseShell />
          <PodField rows={3} cols={7} z0={-3} />
          <Person3D p={[tw(f, go, stop, -8, -1.2), 0, -1.3]} rotY={Math.PI / 2} walk={on(f, go) && !on(f, stop) ? 1 : 0} c="#6E86A3" />
        </Shot>
      );
    },
  },
  {
    id: 'o5',
    section: 'Origin',
 vo: "And your shelf isn't really a shelf. <short pause> It's a pod. A robot slides underneath, lifts the whole thing, and drives it across the floor. <gasp> It finds its way by reading little codes stuck to the ground, like a giant invisible map.",
    sfx: [{ at: 'robot', s: 'whir', v: 0.45 }, { at: 'lifts', s: 'clunk', v: 0.5 }, { at: 'drives', s: 'whir', v: 0.45 }],
    shot: (f, d, w) => {
      const lift = tw(f, w('lifts'), w('lifts', 15), 0, 0.18);
      const dx = tw(f, w('drives'), d, 0, 7);
      const rx = tw(f, w('robot'), w('underneath', 10), -6, 0) + dx;
      return (
        <Shot mood="warm" cam={{ pos: [dx * 0.8 - 1, 1.1, 6.5], target: [dx * 0.8, 1, 0], fov: 34 }}>
          <WarehouseShell />
          <group position={[dx, lift, 0]}>
            <Pod3D p={[0, 0.32, 0]} seed={4} emptySlot={4} />
            <Vee3D position={[0, 1.1, 0.1]} scale={0.26} body="retail" expr={on(f, w('lifts')) ? 'shocked' : 'neutral'} />
          </group>
          <Robot3D p={[rx, 0, 0]} />
        </Shot>
      );
    },
  },
  {
    id: 'o6a',
    section: 'Origin',
 vo: "Amazon started down this road in twenty twelve, when it bought a robot company called Kiva Systems. <short pause> Around twenty nineteen, it had about two hundred thousand robots. <short pause> By twenty twenty two, more than half a million.",
    shot: (f, d, w) => {
      const n = on(f, w('half')) ? 50 : on(f, w('hundred')) ? 22 : on(f, w('Kiva')) ? 5 : 0;
      const label = on(f, w('half')) ? '520,000+' : on(f, w('hundred')) ? '200,000' : on(f, w('Kiva')) ? '2012' : undefined;
      const sub = on(f, w('half')) ? 'robots by 2022' : on(f, w('hundred')) ? 'robots around 2019' : 'Amazon buys Kiva Systems';
      return (
        <Shot mood="warm" cam={dolly(f, d, [0, 6.5, 13], [0, 6, 11], [0, 0, -2], 40)} label={label} sub={label ? sub : undefined} labelPos="left" fogNear={16} fogFar={44}>
          <WarehouseShell />
          {Array.from({ length: n }).map((_, i) => (
            <Robot3D key={i} p={[((i % 10) - 4.5) * 2.1, 0, -Math.floor(i / 10) * 2.6 + 2]} rotY={(i % 4) * 0.4} />
          ))}
        </Shot>
      );
    },
  },
  {
    id: 'o6',
    section: 'Origin',
 vo: "In twenty twenty five, Amazon put its one millionth robot to work. <short pause> <short pause> One million. <gasp> Some of the newer ones, like a robotic arm called Vulcan, can even feel what they're grabbing.",
    sfx: [{ at: 'millionth', s: 'boom', v: 0.4 }],
    shot: (f, d, w) => (
      <Shot
        mood="warm"
        cam={dolly(f, d, [0, 7.8, 15], [0, 7, 11], [0, 0, -3], 40)}
        label={on(f, w('Vulcan')) ? 'VULCAN' : '1,000,000'}
        sub={on(f, w('Vulcan')) ? 'a robot arm with a sense of touch' : 'robots, as of 2025'}
        labelPos="left"
        labelOpacity={ramp(f, w('millionth'))}
        fogNear={18}
        fogFar={50}
      >
        <WarehouseShell />
        {Array.from({ length: 60 }).map((_, i) => {
          const lane = i % 10;
          const row = Math.floor(i / 10);
          const dir = lane % 2 ? 1 : -1;
          const z = ((row * 4 + dir * f * 0.05 + 40) % 24) - 14;
          return <Robot3D key={i} p={[(lane - 4.5) * 2.2, 0, z]} rotY={dir > 0 ? 0 : Math.PI} />;
        })}
      </Shot>
    ),
  },
  {
    id: 'o6b',
    section: 'Origin',
    // Amazon (Oct 2023): Sequoia identifies and stores inventory up to 75% faster.
 vo: "And the newest warehouses go even further. A system called Sequoia stacks inventory in towers of containers, and Amazon says it can find and store items up to seventy five percent faster. <short pause> In Shreveport alone, one Sequoia system can hold more than thirty million items.",
    sfx: [{ at: 'Sequoia', s: 'whir', v: 0.4 }, { at: 'seventy', s: 'pop', v: 0.4 }],
    shot: (f, d, w) => {
      const rise = tw(f, w('stacks'), w('containers', 12), 0, 1);
      return (
        <Shot mood="cool" cam={dolly(f, d, [-6, 2, 12], [-2, 3.5, 10], [0, 2.5, 0], 38)} label="SEQUOIA" sub={on(f, w('seventy')) ? 'up to 75% faster, says Amazon' : undefined} labelPos="left" labelOpacity={ramp(f, w('Sequoia'))}>
          <WarehouseShell />
          {Array.from({ length: 7 }).map((_, c) =>
            Array.from({ length: 8 }).map((__, r) =>
              r < Math.round(8 * rise) ? <B key={`${c}-${r}`} p={[(c - 3) * 1.3, 0.3 + r * 0.62, -1 - (c % 2) * 1.2]} s={[1.1, 0.55, 0.9]} c={r % 3 ? '#5E6672' : '#4D5560'} /> : null,
            ),
          )}
          <Robot3D p={[tw(f, 0, d, -5, 5), 0, 1.6]} rotY={Math.PI / 2} />
          <Vee3D position={[3.6, 0, 2.2]} rotY={-0.5} scale={0.5} body="retail" expr={on(f, w('seventy')) ? 'shocked' : 'neutral'} look={[0, 1]} />
        </Shot>
      );
    },
  },
  {
    id: 'o8',
    section: 'Origin',
 vo: "While you wait, a fun fact. <short pause> Amazon once patented a way to ship things before anyone even orders them, by guessing from what people search, what they put in their cart, and how long their cursor hovers. <short pause> <short pause> There's no public proof it actually does this. <short pause> But someone thought of it.",
    sfx: [{ at: 'patented', s: 'stamp', v: 0.45 }],
    shot: (f, d, w) => (
      <Shot mood="night" cam={dolly(f, d, [-0.5, 1.4, 5.4], [0, 1.4, 4.4], [0.4, 1.2, 0], 32)} label={on(f, w('patented')) ? 'PATENTED' : undefined} sub="shipping before you order" labelPos="left" fogNear={6} fogFar={20}>
        <VoidFloor />
        <Phone3D p={[1.4, 1.4, 0]} rot={[0, -0.3, 0]} s={1.1} />
        <Vee3D position={[-1.1, 0, 0.6]} rotY={0.4} body="retail" expr={on(f, w('proof')) ? 'deadpan' : on(f, w('cursor')) ? 'shocked' : 'thinking'} />
      </Shot>
    ),
  },
  {
    id: 'o7',
    section: 'Origin',
 vo: "So you sit there. <short pause> For days. <short pause> Maybe weeks. <short pause> <short pause> Until somewhere, at two in the morning, someone who can't sleep taps buy now.",
    sfx: [{ at: 'taps', s: 'click', v: 0.6 }, { at: 'now', s: 'pop', v: 0.5 }],
    shot: (f, d, w) => {
      const tap = w('taps');
      return (
        <Shot mood="night" cam={dolly(f, d, [0, 1.3, 5], [0.3, 1.3, 4], [0.6, 1.2, 0], 32)} label="2:07 AM" labelPos="left" labelOpacity={ramp(f, w('two'))} fogNear={6} fogFar={20}>
          <VoidFloor />
          <Phone3D p={[1.3, 1.4, 0]} rot={[0, -0.25, 0]} s={1.2} pressed={on(f, tap)} />
          <Finger3D p={[1.35, tw(f, tap - 18, tap, 0.2, 0.75), 0.3]} rot={[0.35, 0, 0]} />
          <Vee3D position={[-1.2, 0, 0.6]} rotY={0.4} body="retail" expr={on(f, tap) ? 'shocked' : 'thinking'} />
        </Shot>
      );
    },
  },

  /* ================= ACT 1 ================= */
  {
    id: 'o7a',
    section: 'Origin',
 vo: "And you are not special. <short pause> On one Cyber Monday, Amazon said it was selling six hundred and twenty nine items every single second.",
    sfx: [{ at: 'six', s: 'boom', v: 0.4 }],
    shot: (f, d, w) => {
      const n = on(f, w('six')) ? Math.min(40, Math.floor((f - w('six')) / 2) + 1) : 0;
      return (
        <Shot mood="night" cam={dolly(f, d, [0, 3, 11], [0, 3, 9.5], [0, 2.2, 0], 38)} label={on(f, w('six')) ? '629' : undefined} sub="items per second, one Cyber Monday" labelPos="left" fogNear={8} fogFar={24}>
          <VoidFloor />
          {Array.from({ length: n }).map((_, i) => (
            <Phone3D key={i} p={[((i % 10) - 4.5) * 1.05, 0.9 + Math.floor(i / 10) * 1.75, -1 - Math.floor(i / 10) * 0.3]} s={0.55} pressed />
          ))}
          <Vee3D position={[3.8, 0, 2.2]} rotY={-0.6} scale={0.55} body="retail" expr={on(f, w('second')) ? 'deadpan' : 'shocked'} />
        </Shot>
      );
    },
  },
  {
    id: 'a0',
    section: 'Act 1',
 vo: "The second that order goes through, software picks which warehouse should ship you. Usually one near the buyer that actually has you in stock. <short pause> Today, that's yours. <short pause> <short pause> A delivery date has already been promised. Now everyone has to hit it.",
    sfx: [{ at: 'yours', s: 'pop', v: 0.5 }],
    shot: (f, d, w) => {
      const pick = w('yours');
      const sites: V3[] = [
        [-3.6, 1.05, -1.6],
        [-1.2, 1.05, 1.4],
        [1.4, 1.05, -1.2],
        [3.4, 1.05, 1.2],
        [0.2, 1.05, -2.4],
      ];
      return (
        <Shot mood="night" cam={dolly(f, d, [0, 6.5, 7.5], [0.8, 5.6, 6], [0, 1, 0], 38)} label={on(f, pick) ? 'YOURS.' : undefined} labelPos="right" fogNear={10} fogFar={26}>
          <VoidFloor />
          <B p={[0, 0.5, 0]} s={[10, 1, 6.5]} c="#22252C" />
          {sites.map((p, i) => (
            <B key={i} p={p} s={[0.9, 0.18, 0.6]} c={i === 2 && on(f, pick) ? K.accent : '#5A6170'} e={i === 2 && on(f, pick) ? K.accent : undefined} ei={i === 2 && on(f, pick) ? 0.8 : 0} />
          ))}
          <House3D p={[2.4, 1, 1.4]} rotY={-0.3} />
          {on(f, w('buyer')) ? <B p={[1.9, 1.06, 0.1]} s={[0.06, 0.03, 2.4]} rot={[0, 0.4, 0]} c={K.accent} e={K.accent} ei={1} cast={false} /> : null}
        </Shot>
      );
    },
  },
  {
    id: 'a1',
    section: 'Act 1',
 vo: "Click. <short pause> A robot drives your entire pod across the floor, to a station where a human picker is waiting. The shelf comes to the person, not the other way around. <short pause> That's the whole trick.",
    sfx: [{ at: 'Click', s: 'click', v: 0.6 }, { at: 'robot', s: 'whir', v: 0.45 }],
    shot: (f, d, w) => {
      const x = tw(f, w('robot'), d * 0.9, -7, 0);
      return (
        <Shot mood="warm" cam={{ pos: [x * 0.5 + 1, 1.8, 7], target: [x * 0.5 + 1, 1.2, 0], fov: 34 }}>
          <WarehouseShell />
          <group position={[x, 0.18, 0]}>
            <Pod3D p={[0, 0.32, 0]} seed={4} emptySlot={4} />
            <Vee3D position={[0, 1.1, 0.1]} scale={0.26} body="retail" expr="neutral" />
          </group>
          <Robot3D p={[x, 0, 0]} />
          <Person3D p={[1.9, 0, 0.2]} rotY={-0.9} c="#6E86A3" />
          <B p={[3.5, 0.45, 1.2]} s={[1.6, 0.9, 1]} c="#55585E" />
        </Shot>
      );
    },
  },
  {
    id: 'a2',
    section: 'Act 1',
 vo: "A light points at your exact bin. A hand reaches in, grabs you, and drops you into a plastic tote. <short pause> The screen told them exactly what to grab, and exactly where. No searching.",
    sfx: [{ at: 'light', s: 'beep', v: 0.3 }, { at: 'grabs', s: 'whoosh', v: 0.35 }, { at: 'drops', s: 'thud', v: 0.5, shift: 10 }],
    shot: (f, d, w) => {
      const g = w('grabs');
      const dr = w('drops', 10);
      const t = tw(f, g, dr, 0, 1);
      return (
        <Shot mood="warm" cam={dolly(f, d, [0.8, 1.9, 4.5], [1.2, 1.7, 3.8], [0.8, 1.2, 0], 34)}>
          <WarehouseShell />
          <Pod3D p={[0, 0.5, 0]} seed={4} emptySlot={4} />
          {on(f, w('light')) && !on(f, g) ? (
            <mesh position={[0, 1.6, 0.4]}>
              <coneGeometry args={[0.32, 1.4, 20, 1, true]} />
              <meshStandardMaterial color="#FFE38A" emissive="#FFD45A" emissiveIntensity={1.2} transparent opacity={0.35} />
            </mesh>
          ) : null}
          <Vee3D position={[t * 1.9, on(f, dr) ? 1.05 : 1.28 + Math.sin(t * Math.PI) * 0.6, 0.1]} scale={0.26} body="retail" expr={on(f, g) ? 'shocked' : 'neutral'} />
          <B p={[1.9, 0.98, 0.1]} s={[0.9, 0.14, 0.6]} c="#4D6E91" />
          <B p={[1.9, 0.5, 0.1]} s={[1.2, 0.9, 0.8]} c="#55585E" />
          <Person3D p={[2.4, 0, 1.2]} rotY={-0.7} c="#6E86A3" reach={on(f, w('reaches')) && !on(f, dr) ? 1.2 : 0} />
        </Shot>
      );
    },
  },
  {
    id: 'a3',
    section: 'Act 1',
 vo: "At the packing station, someone picks a box that fits you, tapes it shut, and slaps on a barcode that only machines can read. <short pause> Inside Amazon, it's called an S P zero zero label. From here on, you're basically a number. <sigh>",
    sfx: [{ at: 'tapes', s: 'tape', v: 0.5 }, { at: 'slaps', s: 'thud', v: 0.45 }],
    shot: (f, d, w) => {
      const boxed = w('tapes');
      const puff = tw(f, boxed - 8, boxed + 10, 0, 1);
      return (
        <Shot mood="warm" cam={dolly(f, d, [0, 2, 5], [0.4, 1.8, 3.8], [0, 1.3, 0], 32)} label={on(f, w('Inside')) ? 'SP00' : undefined} sub="the label only machines read" labelPos="right" labelSize={100}>
          <WarehouseShell />
          <Counter3D p={[0, 0, 0]} w={5} />
          <Vee3D position={[0, 1.06, 0]} scale={0.55} body={on(f, boxed) ? 'box' : 'retail'} expr={on(f, boxed) ? 'deadpan' : 'neutral'} />
          {puff > 0 && puff < 1 ? (
            <mesh position={[0, 1.5, 0]}>
              <icosahedronGeometry args={[0.3 + puff * 0.9, 1]} />
              <meshStandardMaterial color="#FFFFFF" transparent opacity={(1 - puff) * 0.9} flatShading />
            </mesh>
          ) : null}
          <Person3D p={[1.6, 0, -1]} rotY={-0.4} c="#6E86A3" />
          <B p={[-1.6, 1.25, 0]} s={[0.8, 0.4, 0.6]} c={K.kraft} />
        </Shot>
      );
    },
  },
  {
    id: 'a4',
    section: 'Act 1',
 vo: "Then the conveyor carries you to a machine called SLAM. <short pause> Scan. <short pause> Label. <short pause> Apply. <short pause> Manifest. <short pause> <short pause> A single station checks thousands of boxes every hour.",
    sfx: [{ at: 0, s: 'hum', v: 0.25 }, { at: 'Scan', s: 'beep', v: 0.4 }, { at: 'Label', s: 'beep', v: 0.4 }, { at: 'Apply', s: 'beep', v: 0.4 }, { at: 'Manifest', s: 'beep_lo', v: 0.45 }],
    shot: (f, d, w) => {
      const words = ['Scan', 'Label', 'Apply', 'Manifest'];
      const lit = words.filter((x) => on(f, w(x))).length;
      const x = tw(f, 0, w('SLAM'), -5, -0.9);
      return (
        <Shot mood="cool" cam={dolly(f, d, [-4, 2, 8], [-2, 1.9, 7], [0, 1.9, 0], 36)} label={words.slice(0, lit).map((s) => s.toUpperCase()).join(' · ')} labelPos="left" labelSize={72}>
          <WarehouseShell />
          <Conveyor3D len={16} />
          <SlamArch p={[0, 0, 0]} lit={lit} />
          <Vee3D position={[x, 0.88, 0]} rotY={0.6} scale={0.6} body="box" expr="neutral" />
        </Shot>
      );
    },
  },
  {
    id: 'a5',
    section: 'Act 1',
 vo: "First, it weighs you. The system already knows what headphones in that box should weigh. If you're even a little off, you get kicked off the line so a human can check. <short pause> <short pause> And it happens a lot. A student engineering study at one Amazon warehouse found that labels the scanner couldn't read caused thirty to fifty percent of these kick-offs.",
    sfx: [{ at: 'weighs', s: 'tick', v: 0.4 }, { at: 'kicked', s: 'buzz', v: 0.4 }],
    shot: (f, d, w) => (
      <Shot mood="cool" cam={dolly(f, d, [-3.4, 1.9, 4.4], [-3, 1.8, 3.6], [-0.7, 1.3, 0], 32)} label="0.48 KG" sub={on(f, w('knows')) ? 'expected: 0.48 kg' : undefined} labelPos="right" labelOpacity={ramp(f, w('weighs'))}>
        <WarehouseShell />
        <Conveyor3D len={16} speed={0} />
        <SlamArch p={[0.4, 0, 0]} />
        <Vee3D position={[-0.9, 0.88, 0]} rotY={0.5} scale={0.6} body="box" expr={on(f, w('kicked')) ? 'scared' : 'neutral'} look={[0.6, 0.3]} />
      </Shot>
    ),
  },
  {
    id: 'a6',
    section: 'Act 1',
 vo: "You pass. <short pause> A robotic arm fires a shipping label onto you with a little puff of air. <short pause> Blink and you'd miss it.",
    sfx: [{ at: 'pass', s: 'ding', v: 0.35 }, { at: 'fires', s: 'pfft', v: 0.6 }],
    shot: (f, d, w) => {
      const hit = w('fires', 6);
      const stamp = tw(f, hit - 10, hit, 0, 1) - tw(f, hit + 12, hit + 24, 0, 1);
      return (
        <Shot mood="cool" cam={dolly(f, d, [3.2, 2.2, 4.4], [2.8, 2.1, 3.8], [0, 1.5, 0], 32)} shake={on(f, hit) && !on(f, hit + 12) ? 1 : 0} label={on(f, w('puff')) ? 'PFFT.' : undefined} labelPos="right" labelSize={100}>
          <WarehouseShell />
          <Conveyor3D len={16} speed={0} />
          <SlamArch p={[0, 0, 0]} stamp={stamp} />
          <Vee3D position={[0, 0.88, 0]} rotY={0.4} scale={0.6} body="box" expr={on(f, hit) ? (on(f, w('air')) ? 'smug' : 'shocked') : 'neutral'} squash={on(f, hit) && !on(f, hit + 8) ? 0.85 : 1} />
        </Shot>
      );
    },
  },
  {
    id: 'a7',
    section: 'Act 1',
 vo: "<throat-clearing> Fun fact. <short pause> Look at the bottom corner of any Amazon label. Those few letters and numbers tell you which warehouse your package came from.",
    shot: (f, d, w) => (
      <Shot mood="warm" cam={dolly(f, d, [0, 0, 6], [0.8, -0.3, 4.4], [0, 0, 0], 34, [1.2, -0.6, 0])} label="YOUR HOMETOWN" labelPos="left" labelSize={72} labelOpacity={ramp(f, w('warehouse'))}>
        <B p={[0, 0, -0.1]} s={[6, 4.2, 0.15]} c={K.kraft} />
        <ShippingLabel p={[0, 0, 0]} circle={tw(f, w('bottom'), w('bottom', 30), 0, 1)} />
      </Shot>
    ),
  },
  {
    id: 'a8',
    section: 'Act 1',
 vo: "A red scanner reads your label, a gate opens, and you slide down a chute, into a truck trailer with more than two thousand other boxes. <short pause> Someone has to stack all of them, floor to ceiling, like a very boring game of Tetris.",
    sfx: [{ at: 'reads', s: 'beep', v: 0.4 }, { at: 'slide', s: 'slide', v: 0.5 }],
    shot: (f, d, w) => {
      const t = tw(f, w('slide'), w('trailer'), 0, 1);
      return (
        <Shot mood="cool" cam={dolly(f, d, [5, 3, 8], [4, 2.6, 7], [0, 1.4, 0], 36)} label="2,000+ BOXES" labelPos="right" labelOpacity={ramp(f, w('thousand'))}>
          <WarehouseShell />
          <Chute3D p={[0, 0, 0]} />
          <Vee3D position={[0, 2.5 - t * 1.9, -1.4 + t * 2.8]} scale={0.45} body="box" expr={on(f, w('slide')) ? 'shocked' : 'neutral'} />
          <group position={[3.4, 0, -1]} rotation={[0, -0.5, 0]}>
            <B p={[0, 1.6, -0.4]} s={[5.4, 3.4, 0.1]} c="#2D2E33" />
            <BoxWall fill={tw(f, 0, d, 0.35, 1)} />
          </group>
        </Shot>
      );
    },
  },
  {
    id: 'a9',
    section: 'Act 1',
 vo: "You think you're headed straight to the customer now. <chuckle> <short pause> You're not. Not even close.",
    sfx: [{ at: 0, s: 'rumble', v: 0.4 }],
    shot: (f, d, w) => (
      <Shot mood="night" cam={dolly(f, d, [0, 1.2, 4], [0, 1.25, 3.2], [0, 1, 0], 34)} keyPos={[0, 4, 3]} fogNear={3} fogFar={12} shake={0.3}>
        <Floor c="#2A2622" />
        <BoxWall p={[0, 0, -1.2]} />
        <BoxWall p={[-2.6, 0, 0.3]} cols={3} />
        <BoxWall p={[2.6, 0, 0.3]} cols={3} />
        <Vee3D scale={0.65} body="box" expr={on(f, w('not')) ? 'deadpan' : 'smug'} />
      </Shot>
    ),
  },

  /* ================= COMPLICATION ================= */
  {
    id: 'c1',
    section: 'Complication',
 vo: "First stop, a sort center. Thousands of boxes from different warehouses, all getting sorted by ZIP code. <short pause> <short pause> Here, nobody cares what you are. Headphones, a toaster, a single sock. <short pause> All that matters is where you're going.",
    sfx: [{ at: 'sorted', s: 'slide', v: 0.45 }],
    shot: (f, d, w) => {
      const t = tw(f, w('sorted'), d, 0, 1);
      return (
        <Shot mood="cool" cam={dolly(f, d, [-4, 5, 11], [1, 4.4, 9.5], [0, 1.5, 0], 38)} label="SORTED BY ZIP" labelPos="left" labelOpacity={ramp(f, w('sorted'))}>
          <WarehouseShell />
          {['60601', '61701', '94110', '10001', '33101'].map((z, i) => (
            <group key={z}>
              <Chute3D p={[(i - 2) * 2.4, 0, 0]} label={z} />
              {[0, 1, 2].map((k) => {
                const u = (f / 45 + k / 3 + i * 0.17) % 1;
                return <B key={k} p={[(i - 2) * 2.4, 2.6 - u * 2.1, -1.4 + u * 2.9]} s={[0.4, 0.32, 0.4]} c={K.kraft} rot={[0.55, 0, 0]} />;
              })}
            </group>
          ))}
          <Vee3D position={[0, 2.5 - t * 1.9, -1.4 + t * 2.8]} scale={0.38} body="box" expr="shocked" />
        </Shot>
      );
    },
  },
  {
    id: 'c2',
    section: 'Complication',
 vo: "If the buyer lives far away, you might even fly. Amazon runs its own air cargo network, with more than a hundred planes. <short pause> You get packed into a big metal container, rolled onto a plane, and flown across the country while the buyer sleeps.",
    sfx: [{ at: 'fly', s: 'plane', v: 0.45 }],
    shot: (f, d, w) => (
      <Shot mood="day" cam={dolly(f, d, [-9, 6, 17], [4, 4.5, 15], [0, 0, 0], 34)} fogNear={30} fogFar={90} label="100+ PLANES" labelPos="right" labelOpacity={ramp(f, w('hundred'))}>
        <Cloud3D p={[-8 + f * 0.02, -3, -6]} s={2} />
        <Cloud3D p={[10 - f * 0.01, 2, -12]} s={2.6} />
        <Cloud3D p={[2, -5, 4]} s={1.6} />
        <Plane3D p={[0, Math.sin(f / 20) * 0.2, 0]} bank={Math.sin(f / 30) * 0.05} />
      </Shot>
    ),
  },
  {
    id: 'c2b',
    section: 'Complication',
 vo: "Or you ride through the night on a long haul truck, between buildings, on what logistics people call the middle mile. <short pause> <short pause> Nobody sees this part. <short pause> It just happens while everyone sleeps.",
    sfx: [{ at: 0, s: 'truck', v: 0.4 }],
    shot: (f, d, w) => (
      <Shot mood="night" cam={dolly(f, d, [-10, 2.5, 18], [-4, 2.2, 15], [0, 1.6, 7], 34)} label={on(f, w('middle')) ? 'THE MIDDLE MILE' : undefined} labelPos="right" labelSize={90} fogNear={10} fogFar={40}>
        <Street3D />
        {[-16, -8, 0, 8, 16].map((x) => (
          <group key={x}>
            <B p={[x, 3, 3.4]} s={[0.15, 6, 0.15]} c="#3A3A3E" />
            <pointLight position={[x, 5.8, 4]} color="#FFD29A" intensity={8} distance={9} />
          </group>
        ))}
        <Truck3D p={[tw(f, 0, d, -20, 12), 0, 7]} />
      </Shot>
    ),
  },
  {
    id: 'c3',
    section: 'Complication',
 vo: "Then a delivery station, where you're sorted one last time, onto a single driver's route. <short pause> An algorithm plans the whole route, stop by stop.",
    shot: (f, d, w) => {
      const stops: V3[] = Array.from({ length: 18 }).map((_, i) => [((i * 137) % 90) / 10 - 4.5, 1.02, ((i * 263) % 50) / 10 - 2.5]);
      const n = Math.max(1, Math.round(stops.length * tw(f, w('single'), d - 6, 0, 1)));
      return (
        <Shot mood="warm" cam={dolly(f, d, [0, 7, 7], [1, 6, 5.5], [0, 1, 0], 38)} label="ONE ROUTE" labelPos="left" labelOpacity={ramp(f, w('route'))}>
          <Floor c="#6F6A64" />
          <B p={[0, 0.5, 0]} s={[10.5, 1, 6.5]} c="#D9CFBC" />
          {stops.map((s, i) => (
            <mesh key={i} position={s} castShadow>
              <sphereGeometry args={[0.13, 14, 10]} />
              <meshStandardMaterial color={i < n ? K.red : '#FFFFFF'} roughness={0.5} />
            </mesh>
          ))}
          {stops.slice(0, n - 1).map((s, i) => {
            const e = stops[i + 1];
            const len = Math.hypot(e[0] - s[0], e[2] - s[2]);
            return <B key={i} p={[(s[0] + e[0]) / 2, 1.05, (s[2] + e[2]) / 2]} s={[len, 0.04, 0.06]} rot={[0, -Math.atan2(e[2] - s[2], e[0] - s[0]), 0]} c={K.red} cast={false} />;
          })}
          <Vee3D position={[stops[n - 1][0], 1.02, stops[n - 1][2]]} scale={0.22} body="box" expr="neutral" />
        </Shot>
      );
    },
  },
  {
    id: 'c4',
    section: 'Complication',
 vo: "That driver has around a hundred and fifty stops today. Somewhere between two and three hundred packages. <short pause> You are one of them. <short pause> You get exactly as much attention as you'd expect. <sigh> <short pause> <short pause> Amazon's delivery partner program alone has more than two hundred and seventy five thousand drivers. And many vans have AI cameras watching the road, <short pause> and the driver.",
    sfx: [{ at: 0, s: 'street', v: 0.3 }],
    shot: (f, d, w) => (
      <Shot mood="day" cam={dolly(f, d, [-7, 2, 20], [-5, 1.9, 17], [-1, 1.2, 5], 34)} label="150+ STOPS" sub={on(f, w('Somewhere')) ? '200 to 300 packages' : undefined} labelPos="right" labelOpacity={ramp(f, w('hundred'))}>
        <Street3D />
        <House3D p={[-6, 0, -1]} />
        <House3D p={[2, 0, -1]} c="#D9E2E8" roof="#4E5D6C" />
        <Van3D p={[0, 0, 7]} />
        <Person3D p={[2.6, 0, 4.6]} rotY={-0.6} c="#3E5C83" mood="flat" />
        <Vee3D position={[-2.9, 0, 6.8]} scale={0.45} rotY={0.6} body="box" expr={on(f, w('attention')) ? 'deadpan' : 'neutral'} />
      </Shot>
    ),
  },
  {
    id: 'c5',
    section: 'Complication',
 vo: "The van stops. <short pause> Footsteps. <short pause> Doorstep. <short pause> Photo. <short pause> Doorbell. <short pause> <short pause> You made it. <short pause> The driver is back in the van before the doorbell even stops.",
    sfx: [{ at: 'stops', s: 'brake', v: 0.4 }, { at: 'Footsteps', s: 'steps', v: 0.4 }, { at: 'Photo', s: 'shutter', v: 0.6 }, { at: 'Doorbell', s: 'dingdong', v: 0.55 }],
    shot: (f, d, w) => (
      <Shot
        mood="day"
        cam={dolly(f, d, [1.2, 1.2, 6], [0.6, 1.1, 4.8], [0, 0.8, 2.6], 34)}
        flash={on(f, w('Photo')) && !on(f, w('Photo', 6)) ? 0.85 : 0}
        label={on(f, w('Doorbell')) ? 'DING DONG.' : undefined}
        labelPos="right"
        labelSize={90}
      >
        <Street3D />
        <House3D p={[0, 0, 0]} />
        {on(f, w('Doorstep')) ? <Vee3D position={[0, 0.16, 2.75]} scale={0.55} body="box" expr={on(f, w('made')) ? 'happy' : 'neutral'} /> : null}
      </Shot>
    ),
  },
  {
    id: 'c6',
    section: 'Complication',
 vo: "Someone opens the door, picks you up, looks at you for a second, and sets you on the kitchen counter. <short pause> <short pause> For a second, this feels like it. <short pause> Your whole reason to exist.",
    sfx: [{ at: 'opens', s: 'door', v: 0.4 }, { at: 'sets', s: 'thud', v: 0.4, shift: 8 }],
    shot: (f, d, w) => {
      const t = tw(f, w('picks'), w('sets', 8), 0, 1);
      return (
        <Shot mood="warm" cam={dolly(f, d, [-1, 1.9, 5.5], [0, 1.8, 4.6], [0.5, 1.2, 0], 34)}>
          <Floor c="#9C8468" />
          <B p={[0, 2.5, -2]} s={[14, 5, 0.2]} c="#E6D8C0" />
          <Counter3D p={[1.6, 0, -0.6]} w={4} />
          <Person3D p={[-0.6, 0, 0.4]} rotY={0.7} c="#8A6F9E" reach={t > 0 && t < 1 ? 1 : 0} />
          <Vee3D position={[-0.2 + t * 1.9, t * 1.06 + Math.sin(t * Math.PI) * 0.5, 0.4 - t * 0.9]} scale={0.4} body="box" expr={on(f, w('looks')) && !on(f, w('sets')) ? 'happy' : 'neutral'} />
        </Shot>
      );
    },
  },
  {
    id: 'c7',
    section: 'Complication',
 vo: "Unopened. <short pause> <short pause> One day. <short pause> Three days. <short pause> Six days. <short pause> <short pause> You get pushed aside for groceries. <short pause> Someone puts the mail on top of you. <sigh>",
    tail: 0.6,
    sfx: [{ at: 'One', s: 'tick', v: 0.45 }, { at: 'Three', s: 'tick', v: 0.45 }, { at: 'Six', s: 'tick', v: 0.45 }],
    shot: (f, d, w) => {
      const day = on(f, w('Six')) ? '6' : on(f, w('Three')) ? '3' : '1';
      return (
        <Shot mood="warm" cam={dolly(f, d, [0.4, 1.7, 3.6], [0.2, 1.6, 3], [0.3, 1.3, -0.6], 34)}>
          <Floor c="#9C8468" />
          <B p={[0, 2.5, -1.4]} s={[14, 5, 0.2]} c="#E6D8C0" />
          <Calendar3D p={[1.3, 2, -1.28]} day={day} />
          <Counter3D p={[0.4, 0, -0.6]} w={4} />
          <Vee3D position={[0, 1.06, -0.6]} scale={0.4} body="box" expr="deadpan" />
        </Shot>
      );
    },
  },
  {
    id: 'c8',
    section: 'Complication',
 vo: "Then you hear the four worst words a package can ever hear. <short pause> <short pause> I'll just return it. <gasp>",
    tail: 0.8,
    sfx: [{ at: 'return', s: 'boom', v: 0.7 }],
    shot: (f, d, w) => {
      const said = w("I'll");
      return (
        <Shot mood="warm" cam={dolly(f, d, [0, 1.4, 3.4], [0, 1.4, 2.3], [0, 1.2, 0], 32)} shake={on(f, w('return')) ? 0.8 : 0} overlay={<Bubble x={1080} y={230} text="I'll just return it." o={ramp(f, said, 8)} />}>
          <Floor c="#9C8468" />
          <B p={[0, 2.5, -2]} s={[14, 5, 0.2]} c="#E6D8C0" />
          <Vee3D body="box" expr={on(f, w('return')) ? 'scared' : 'neutral'} />
        </Shot>
      );
    },
  },

  /* ================= ACT 2 ================= */
  {
    id: 'r1',
    section: 'Act 2',
 vo: "No box. No label. Just a QR code on a phone, at a drop-off counter down the street. <short pause> Open the app. Tap return. <short pause> Reason: changed my mind. <tsk>",
    shot: (f, d, w) => (
      <Shot mood="warm" cam={dolly(f, d, [0, 2, 5.4], [0.5, 1.9, 4.6], [0.3, 1.3, 0], 34)} label="DROP-OFF" labelPos="left" labelOpacity={ramp(f, w('drop-off'))}>
        <Floor c="#8A8174" />
        <B p={[0, 2.5, -2]} s={[14, 5, 0.2]} c="#D7D2C8" />
        <Counter3D p={[0, 0, -0.4]} w={6} />
        {on(f, w('QR')) ? <Phone3D p={[1.4, 1.75, 0.2]} rot={[-0.1, -0.3, 0]} s={0.7} screen="qr" /> : null}
        <Person3D p={[1.9, 0, 1.2]} rotY={-2.6} c="#4E7D6A" />
        <Vee3D position={[-0.6, 1.06, -0.4]} scale={0.42} body="box" expr="scared" />
      </Shot>
    ),
  },
  {
    id: 'r2',
    section: 'Act 2',
 vo: "Beep. <short pause> <short pause> And in a lot of cases, that one scan is all it takes. The refund goes out right then and there. <short pause> Amazon calls it refund at first scan.",
    sfx: [{ at: 'Beep', s: 'beep', v: 0.55 }, { at: 'refund', s: 'coin', v: 0.5 }, { at: 'there', s: 'stamp', v: 0.55 }],
    shot: (f, d, w) => {
      const beep = w('Beep');
      const refund = w('refund');
      return (
        <Shot
          mood="warm"
          cam={dolly(f, d, [0.8, 1.9, 4.2], [0.6, 1.8, 3.4], [0.6, 1.4, 0], 32)}
          label={on(f, beep) && !on(f, w('And')) ? 'BEEP.' : undefined}
          labelPos="left"
          overlay={<Stamp x={1420} y={300} text="REFUNDED" color={K.green} sc={on(f, w('there')) ? pop(f, w('there')) : 0} />}
        >
          <Floor c="#8A8174" />
          <B p={[0, 2.5, -2]} s={[14, 5, 0.2]} c="#D7D2C8" />
          <Counter3D p={[0, 0, -0.4]} w={6} />
          {on(f, beep) && !on(f, beep + 18) ? <B p={[0, 1.6, -0.4]} s={[0.02, 0.9, 0.9]} c={K.red} e={K.red} ei={2} t={0.5} cast={false} /> : null}
          <Vee3D position={[0, 1.06, -0.4]} scale={0.42} body="box" expr={on(f, refund) ? 'shocked' : 'neutral'} />
          <Phone3D p={[1.5, 1.7, 0.1]} rot={[0, -0.3, 0]} s={0.7} screen={on(f, refund) ? 'refund' : 'qr'} />
          {[0, 1, 2].map((i) => (
            <Coin3D key={i} p={[2.3 + i * 0.5, tw(f, refund + i * 5, refund + 24 + i * 5, 1.1, 2.6), 0]} spin={f * 0.2} />
          ))}
        </Shot>
      );
    },
  },
  {
    id: 'r3',
    section: 'Act 2',
 vo: "Nobody has opened the box. <short pause> Nobody has checked if you're even inside it. <short pause> <short pause> And yes, some people have tried returning a box with a rock inside. <chuckle>",
    shot: (f, d, w) => (
      <Shot
        mood="warm"
        cam={dolly(f, d, [0, 1.4, 3], [0, 1.4, 2.4], [0, 1.25, 0], 30)}
        overlay={
          <>
            <Glyph x={1300} y={260} t="?" o={pop(f, w('checked'))} />
            <Glyph x={1450} y={200} t="?" o={pop(f, w('even'))} size={120} />
            <Glyph x={1560} y={300} t="?" o={pop(f, w('inside'))} size={100} />
          </>
        }
      >
        <Floor c="#8A8174" />
        <Vee3D body="box" expr="shocked" />
      </Shot>
    ),
  },
  {
    id: 'r4',
    section: 'Act 2',
 vo: "You're tossed into a big crate with dozens of other returns, and you ride all the way back. <short pause> Packed in tight with a blender someone didn't like, and a pair of jeans that didn't fit.",
    sfx: [{ at: 'tossed', s: 'whoosh', v: 0.4 }, { at: 'crate', s: 'thud', v: 0.5 }, { at: 'ride', s: 'truck', v: 0.45 }],
    shot: (f, d, w) => {
      const t = tw(f, w('tossed'), w('crate', 6), 0, 1);
      return (
        <Shot mood="warm" cam={dolly(f, d, [-1, 3, 7], [0, 2.6, 6], [0, 0.8, 0], 34)}>
          <Floor c="#6F6A64" />
          <Crate3D />
          <Vee3D position={[-3 + t * 3, 3 - t * 2.1 + Math.sin(t * Math.PI) * 1.2, 0]} rotY={t * 6} scale={0.35} body="box" expr="scared" />
          <Truck3D p={[tw(f, w('ride'), d, 16, 30), 0, -4]} rotY={Math.PI} />
        </Shot>
      );
    },
  },
  {
    id: 'r5',
    section: 'Act 2',
 vo: "At the returns center, someone finally opens the box, looks you over, and gives you a grade. <short pause> Is the seal broken? Is anything scratched? Are all the parts there?",
    shot: (f, d, w) => (
      <Shot mood="cool" cam={dolly(f, d, [-1, 2, 5], [-0.4, 1.9, 4.2], [0.2, 1.3, 0], 34)} label="RETURNS" labelPos="left" labelOpacity={ramp(f, w('returns'))}>
        <WarehouseShell />
        <Counter3D p={[0, 0, 0]} w={5} />
        <Person3D p={[1.2, 0, -1.1]} rotY={-0.3} c="#6E86A3" mood="flat" />
        <Vee3D position={[-0.4, 1.06, 0]} scale={0.45} body="box" expr={on(f, w('grade')) ? 'smug' : 'scared'} />
      </Shot>
    ),
  },
  {
    id: 'r6',
    section: 'Act 2',
 vo: "Used, like new. <short pause> Very good. <short pause> Good. <short pause> Acceptable.",
    tail: 0.8,
    sfx: [{ at: 'Used', s: 'stamp', v: 0.5 }, { at: 'Very', s: 'stamp', v: 0.5 }, { at: 'Good@2', s: 'stamp', v: 0.5 }, { at: 'Acceptable', s: 'stamp', v: 0.5 }],
    shot: (f, d, w) => {
      const cues = ['Used', 'Very', 'Good@2', 'Acceptable'];
      return (
        <Shot
          mood="cool"
          cam={dolly(f, d, [-1.6, 1.5, 4], [-1.4, 1.5, 3.4], [-0.6, 1.2, 0], 32)}
          overlay={
            <>
              {['LIKE NEW', 'VERY GOOD', 'GOOD', 'ACCEPTABLE'].map((t, i) => (
                <Stamp key={t} x={1320} y={250 + i * 165} text={t} color={i === 0 ? K.green : K.red} sc={on(f, w(cues[i])) ? pop(f, w(cues[i])) : 0} rot={i % 2 ? 5 : -6} />
              ))}
            </>
          }
        >
          <WarehouseShell />
          <Vee3D position={[-1.6, 0, 0]} rotY={0.4} body="box" expr="thinking" />
        </Shot>
      );
    },
  },
  {
    id: 'r7',
    section: 'Act 2',
 vo: "And then there are doors. <short pause> Back on the shelf. <short pause> Back to the seller. <short pause> Sold as used. <short pause> Sold in bulk. <short pause> Donated.",
    shot: (f, d, w) => {
      const x = tw(f, 0, d, -1, 7);
      const cues = ['shelf', 'seller', 'used', 'bulk', 'Donated'];
      return (
        <Shot mood="warm" cam={{ pos: [x, 2, 8], target: [x + 0.5, 1.8, 0], fov: 40 }}>
          <Floor c="#7A746B" />
          <B p={[4, 2.5, -0.3]} s={[24, 5, 0.2]} c="#CDBFA8" />
          {['SHELF', 'SELLER', 'USED', 'BULK', 'DONATE'].map((l, i) => (
            <group key={l} scale={on(f, w(cues[i])) ? pop(f, w(cues[i])) : 0.001}>
              <Door3D p={[i * 2.4, 0, 0]} label={l} />
            </group>
          ))}
          <Vee3D position={[x + 0.6, 0, 1.6]} rotY={Math.PI / 2} scale={0.6} body="box" expr="thinking" walk={1} />
        </Shot>
      );
    },
  },
  {
    id: 'r8',
    section: 'Act 2',
 vo: "And one more door. <short pause> <short pause> At the very end of the hall. <short pause> The one nobody likes to talk about.",
    tail: 0.6,
    sfx: [{ at: 0, s: 'drone', v: 0.5 }],
    shot: (f, d) => (
      <Shot mood="night" cam={dolly(f, d, [0, 1.9, 11], [0, 1.9, 7.5], [0, 1.3, 0], 34)} keyPos={[0, 6, -3]} fogNear={4} fogFar={16}>
        <Floor c="#1A1A1C" />
        <B p={[-1.8, 2.5, 4]} s={[0.2, 5, 12]} c="#2A2A2E" />
        <B p={[1.8, 2.5, 4]} s={[0.2, 5, 12]} c="#2A2A2E" />
        <Door3D p={[0, 0, 0]} label="DESTROY" dark />
        <pointLight position={[0, 2.5, 1]} color={K.red} intensity={6} distance={6} />
        <Vee3D position={[-0.5, 0, 3.4]} rotY={0.5} scale={0.6} body="box" expr="scared" />
        <pointLight position={[-0.5, 1.6, 4.6]} color="#FFE2C0" intensity={3} distance={4} />
      </Shot>
    ),
  },
  {
    id: 'r9',
    section: 'Act 2',
 vo: "But you're sealed. Brand new. Never even opened. <short pause> So obviously, you go back on the shelf. <short pause> <short pause> Right?",
    tail: 0.6,
    shot: (f, d, w) => (
      <Shot mood="warm" cam={dolly(f, d, [0.3, 1.45, 3], [0.1, 1.45, 2.4], [0, 1.25, 0], 30)} label={on(f, w('Right')) ? 'RIGHT?' : undefined} labelPos="right">
        <Floor c="#7A6A58" />
        <Vee3D body="box" expr={on(f, w('Right')) ? 'scared' : 'smug'} />
      </Shot>
    ),
  },

  /* ================= TWIST ================= */
  {
    id: 't1',
    section: 'Twist',
 vo: "Here is the thing nobody tells you. <short pause> Your seller pays to keep you in that warehouse. Every day you sit there unsold, you cost a little more. <short pause> And the longer inventory sits, the higher those fees can climb.",
    sfx: [{ at: 'pays', s: 'coin', v: 0.4 }, { at: 'day', s: 'coin', v: 0.35 }, { at: 'more', s: 'coin', v: 0.4 }],
    shot: (f, d, w) => {
      const n = on(f, w('pays')) ? Math.min(24, Math.floor((f - w('pays')) / 6) + 1) : 0;
      return (
        <Shot mood="warm" cam={dolly(f, d, [1.5, 1.8, 5], [1.8, 1.7, 4.2], [0.6, 1.2, 0], 34)} label="STORAGE FEES" labelPos="left" labelOpacity={ramp(f, w('pays'))}>
          <WarehouseShell />
          <Pod3D p={[-0.4, 0.32, 0]} seed={4} emptySlot={4} />
          <Vee3D position={[-0.4, 1.1, 0.1]} scale={0.26} body="box" expr="deadpan" />
          {Array.from({ length: n }).map((_, i) => (
            <Coin3D key={i} p={[1.4 + (i % 3) * 0.75, 0.04 + Math.floor(i / 3) * 0.08, 0.6 + (i % 3) * 0.1]} />
          ))}
        </Shot>
      );
    },
  },
  {
    id: 't2',
    section: 'Twist',
 vo: "And at some point, the math flips. <short pause> <short pause> Keeping you costs more than you're worth. <short pause> It becomes cheaper to get rid of you. <short pause> <short pause> Even donating isn't free. Someone has to sort you, store you, and ship you somewhere.",
    sfx: [{ at: 'flips', s: 'riser', v: 0.35 }, { at: 'cheaper', s: 'boom', v: 0.5 }],
    shot: (f, d, w) => {
      const t = tw(f, w('flips'), w('worth', 10), 0, 1);
      return (
        <Shot mood="night" cam={dolly(f, d, [0, 2.4, 12], [0.4, 2.3, 11], [0, 1.8, 0], 34)} label="CHEAPER TO TOSS" labelPos="top" labelSize={80} labelOpacity={ramp(f, w('cheaper'))}>
          <VoidFloor />
          <Sign p={[-1.6, 0.3, 1.2]} w={2.2} h={0.45} text="YOUR VALUE" bg="#17181C" fg={K.cream} glow={0.6} />
          <Sign p={[1.6, 0.3, 1.2]} w={2.2} h={0.45} text="COST TO KEEP YOU" bg="#17181C" fg={K.cream} glow={0.6} />
          <Bar3D p={[-1.6, 0, 0]} h={3 - t * 2.4} c={K.green} />
          <Bar3D p={[1.6, 0, 0]} h={0.4 + t * 2.9} c={K.red} />
        </Shot>
      );
    },
  },
  {
    id: 't3',
    section: 'Twist',
 vo: "In twenty twenty one, the British news channel ITV News went undercover inside an Amazon warehouse in Dunfermline, Scotland. <short pause> With a hidden camera, and a tip from someone on the inside.",
    shot: (f, d, w) => (
      <Shot mood="night" cam={dolly(f, d, [1.6, 1.3, 5], [1.2, 1.2, 4], [0.9, 0.9, 0], 32)} label="2021" sub={on(f, w('ITV')) ? 'ITV News · Dunfermline, Scotland' : undefined} labelPos="left" labelOpacity={ramp(f, w('twenty'))} fogNear={6} fogFar={20}>
        <VoidFloor />
        <Gadget3D p={[1.6, 0, 0]} kind="tv" s={1.4} rotY={-0.3} />
      </Shot>
    ),
  },
  {
    id: 't4',
    section: 'Twist',
 vo: "A leaked document showed a hundred and twenty four thousand items marked destroy, in a single week. <gasp> <short pause> <short pause> That same week, about twenty eight thousand were marked donate. <short pause> <short pause> A former worker told ITV the target was around a hundred and thirty thousand items a week. <short pause> And that about half of them were still sealed.",
    sfx: [{ at: 'destroy', s: 'boom', v: 0.45 }, { at: 'donate', s: 'pop', v: 0.4 }],
    shot: (f, d, w) => {
      const t = tw(f, w('hundred'), w('destroy'), 0, 1);
      const g = tw(f, w('twenty@2'), w('donate'), 0, 1);
      return (
        <Shot mood="night" cam={dolly(f, d, [0, 2.8, 14], [0.5, 2.7, 12.5], [0, 2.3, 0], 34)} label="ONE WEEK" labelPos="left" labelOpacity={ramp(f, w('week'))}>
          <VoidFloor />
          {on(f, w('destroy')) ? <Sign p={[-1.6, 4.6, 0]} w={3} h={0.7} text="124,000 DESTROY" bg="#17181C" fg={K.cream} glow={0.7} /> : null}
          {on(f, w('donate')) ? <Sign p={[1.6, 1.5, 0]} w={3} h={0.7} text="28,000 DONATE" bg="#17181C" fg={K.cream} glow={0.7} /> : null}
          <Bar3D p={[-1.6, 0, 0]} h={4 * t} c={K.red} w={1.8} />
          <Bar3D p={[1.6, 0, 0]} h={4 * (28 / 124) * g} c={K.green} w={1.8} />
        </Shot>
      );
    },
  },
  {
    id: 't4b',
    section: 'Twist',
 vo: "The report blew up. <short pause> Members of the UK Parliament demanded a meeting with Amazon's UK boss, and the business secretary said he wanted to get to the bottom of it.",
    shot: (f, d, w) => (
      <Shot mood="night" cam={dolly(f, d, [1.4, 1.3, 5], [1, 1.2, 4.1], [0.9, 0.9, 0], 32)} label={on(f, w('Parliament')) ? 'UK PARLIAMENT' : undefined} sub={on(f, w('meeting')) ? 'demanded answers' : undefined} labelPos="left" fogNear={6} fogFar={20}>
        <VoidFloor />
        <Gadget3D p={[1.6, 0, 0]} kind="tv" s={1.4} rotY={-0.3} />
      </Shot>
    ),
  },
  {
    id: 't5',
    section: 'Twist',
 vo: "Smart TVs. <short pause> Laptops. <short pause> Drones. <short pause> Headphones. <short pause> <short pause> Books. Jewelry. Sealed face masks.",
    tail: 0.8,
    sfx: [{ at: 'Smart', s: 'pop', v: 0.4 }, { at: 'Laptops', s: 'pop', v: 0.4 }, { at: 'Drones', s: 'pop', v: 0.4 }, { at: 'Headphones', s: 'boom', v: 0.55 }],
    shot: (f, d, w) => {
      const cues = ['Smart', 'Laptops', 'Drones', 'Headphones'];
      return (
        <Shot mood="night" cam={dolly(f, d, [0, 2.4, 13], [0.8, 2.1, 11.5], [0, 0.9, 0], 34)} label={on(f, w('Headphones', 12)) ? "THAT'S YOU." : undefined} labelPos="right" labelSize={80} fogNear={8} fogFar={24}>
          <VoidFloor />
          {(['tv', 'laptop', 'drone', 'headphones'] as const).map((k, i) => (
            <group key={k} scale={on(f, w(cues[i])) ? pop(f, w(cues[i])) : 0.001}>
              <Gadget3D p={[-4.2 + i * 2.8, 0, 0]} kind={k} s={1.2} rotY={0.2} />
            </group>
          ))}
        </Shot>
      );
    },
  },
  {
    id: 't6',
    section: 'Twist',
 vo: "Amazon responded that it was working toward zero product disposal, that no items in the UK go to landfill, and that energy recovery is only a last resort.",
    shot: (f, d) => (
      <Shot mood="night" cam={dolly(f, d, [0, 0, 6.4], [0, 0, 5.6], [0, 0, 0], 34)}>
        <Card3D p={[0, 0, 0]} title="Amazon's response" lines={['Working toward zero product disposal', 'No items sent to landfill in the UK', 'Energy recovery only as a last resort']} />
      </Shot>
    ),
  },
  {
    id: 't6b',
    section: 'Twist',
 vo: "It wasn't the first report like this, either. <short pause> In twenty nineteen, the French newspaper Le Monde reported Amazon destroyed an estimated three point two million unsold products in France in a single year.",
    sfx: [{ at: 'three', s: 'boom', v: 0.45 }],
    shot: (f, d, w) => {
      const n = on(f, w('three')) ? Math.min(140, Math.floor((f - w('three')) * 2.5)) : 0;
      return (
        <Shot mood="night" cam={dolly(f, d, [0, 6, 13], [0, 5, 11], [0, 0, 0], 38)} label="3.2 MILLION" sub={on(f, w('Le')) ? 'France, 2018, per Le Monde' : undefined} labelPos="left" labelOpacity={ramp(f, w('three'))} fogNear={10} fogFar={28}>
          <VoidFloor />
          {Array.from({ length: n }).map((_, i) => (
            <B key={i} p={[((i % 14) - 6.5) * 0.7, 0.2 + Math.floor(i / 70) * 0.42, Math.floor((i % 70) / 14) * 0.7 - 1.4]} s={[0.55, 0.4, 0.55]} c={i % 5 ? K.kraft : K.white} />
          ))}
        </Shot>
      );
    },
  },
  {
    id: 't6c',
    section: 'Twist',
 vo: "Since then, Amazon has pushed hard on resale. When it launched its returns resale programs, it said they would give more than three hundred million products a second life every year. <short pause> Through programs like Grade and Resell, a returned item can go back on sale as used, instead of being thrown out.",
    shot: (f, d, w) => (
      <Shot mood="cool" cam={dolly(f, d, [-4, 3, 10], [2, 2.6, 9], [0, 1, 0], 36)} label="300M+" sub={on(f, w('second')) ? 'products a year, a second life' : undefined} labelPos="right" labelOpacity={ramp(f, w('three'))}>
        <WarehouseShell />
        {[-6, -3, 0, 3, 6].map((x, i) => (
          <group key={x} scale={on(f, w('resale')) ? pop(f, w('resale') + i * 6) : 0.001}>
            <Pallet3D p={[x, 0, 0]} wrap={1} />
          </group>
        ))}
      </Shot>
    ),
  },
  {
    id: 't7',
    section: 'Twist',
 vo: "So here you are. <short pause> On the belt. <short pause> Still sealed. <short pause> <short pause> And the destroy box is right there.",
    tail: 0.8,
    sfx: [{ at: 0, s: 'hum', v: 0.3 }, { at: 'there', s: 'riser', v: 0.35, shift: -20 }],
    shot: (f, d, w) => {
      const x = tw(f, 0, w('there', 10), -3, 5.8);
      return (
        <Shot mood="cool" cam={{ pos: [x + 2, 1.6, 4.5], target: [x + 1.5, 1.2, 0], fov: 32 }} shake={0.5}>
          <WarehouseShell />
          <Conveyor3D len={14} />
          <DestroyBin3D p={[8, 0, 0]} />
          <Vee3D position={[x, 0.88, 0]} rotY={0.6} scale={0.75} body="box" expr="scared" />
        </Shot>
      );
    },
  },
  {
    id: 't8',
    section: 'Twist',
 vo: "Then, at the last second, a hand pulls you off. <gasp> Onto a pallet with dozens of other returns, wrapped in plastic, and sold in bulk, for a fraction of what you cost. <sigh> <short pause> <short pause> These pallets go to liquidation sites, usually through online auctions, to resellers buying mystery boxes of returns.",
    sfx: [{ at: 'pulls', s: 'whoosh', v: 0.5 }, { at: 'wrapped', s: 'wrap', v: 0.45 }, { at: 'bulk', s: 'stamp', v: 0.45 }],
    shot: (f, d, w) => {
      const t = tw(f, w('pulls'), w('Onto', 10), 0, 1);
      return (
        <Shot mood="cool" cam={dolly(f, d, [-2, 2.6, 7], [-1, 2.4, 6], [0, 1.3, 0], 34)} label={on(f, w('bulk')) ? 'BULK LOT' : undefined} sub="a fraction of the price" labelPos="right">
          <WarehouseShell />
          <Pallet3D wrap={tw(f, w('wrapped'), w('bulk'), 0, 1)} />
          <Vee3D position={[-3 + t * 3.4, 1.9 + Math.sin(t * Math.PI) * 0.8, 0]} scale={0.32} body="box" expr={on(f, w('fraction')) ? 'deadpan' : 'shocked'} />
        </Shot>
      );
    },
  },

  /* ================= ENDING ================= */
  {
    id: 'e1',
    section: 'Ending',
 vo: "Someone you will never meet wins your pallet. <short pause> And you're on a truck. <short pause> Again. <groan> <short pause> <short pause> Maybe they sell you online. Maybe you end up in a bin store, where everything costs a few dollars, and people dig through piles of returns looking for a deal.",
    sfx: [{ at: 'wins', s: 'gavel', v: 0.5 }, { at: 'truck', s: 'truck', v: 0.45 }],
    shot: (f, d, w) => (
      <Shot mood="day" cam={dolly(f, d, [-6, 2, 16], [-4, 2, 14], [0, 1.5, 7], 34)} label={on(f, w('Again')) ? 'AGAIN.' : undefined} labelPos="right">
        <Street3D />
        <Tree3D p={[-6, 0, 1]} s={1.3} />
        <Tree3D p={[6, 0, 1]} s={1.4} />
        <Truck3D p={[tw(f, w('truck'), d, -2, 14), 0, 7]} />
      </Shot>
    ),
  },
  {
    id: 'e2',
    section: 'Ending',
 vo: "Think about it. <short pause> <short pause> Hundreds of miles. <short pause> A dozen scans. <short pause> Robots, strangers, airplanes, and a whole building that knew exactly where you were, every second.",
    shot: (f, d) => {
      const x = tw(f, 0, d, -6, 6);
      return (
        <Shot mood="night" cam={{ pos: [x, 2.6, 10], target: [x, 1.1, 0], fov: 38 }} fogNear={10} fogFar={26}>
          <VoidFloor />
          <Robot3D p={[-8, 0, 0]} />
          <Pod3D p={[-5, 0, 0]} seed={2} />
          <Monitor3D p={[-2, 0, 0]} />
          <Phone3D p={[1, 1.2, 0]} />
          <Van3D p={[4, 0, 0]} />
          <Gadget3D p={[8, 0, 0]} kind="headphones" s={1.3} />
          <Vee3D position={[x + 0.5, 0, 3.2]} rotY={Math.PI / 2} scale={0.6} body="box" expr="neutral" walk={1} />
        </Shot>
      );
    },
  },
  {
    id: 'e2b',
    section: 'Ending',
 vo: "And here's the strangest part. <short pause> <short pause> You did everything right. <short pause> You were never broken. <short pause> <short pause> You were just in the wrong place, at the wrong time, for a little too long.",
    shot: (f, d, w) => (
      <Shot mood="warm" cam={dolly(f, d, [0.6, 1.5, 3.6], [0.2, 1.45, 2.7], [0, 1.25, 0], 30)}>
        <Floor c="#7A6A58" />
        <Vee3D body="box" expr={on(f, w('broken')) ? 'deadpan' : 'thinking'} look={[0.3, 0.2]} />
      </Shot>
    ),
  },
  {
    id: 'e3',
    section: 'Ending',
 vo: "And yet. <short pause> <short pause> Never used. <short pause> <short pause> Never heard. <sigh>",
    tail: 1.2,
    sfx: [{ at: 0, s: 'drone', v: 0.4 }],
    shot: (f, d, w) => (
      <Shot mood="night" cam={dolly(f, d, [0, 1.45, 3.2], [0, 1.45, 2.5], [0, 1.25, 0], 30)} label={on(f, w('Never')) ? 'NEVER USED.' : undefined} sub={on(f, w('heard')) ? 'never heard.' : undefined} labelPos="left" fogNear={4} fogFar={14}>
        <VoidFloor />
        <Vee3D body="box" expr="deadpan" />
      </Shot>
    ),
  },
  {
    id: 'e4',
    section: 'Ending',
 vo: "And somewhere, right now, <short pause> someone just tapped buy now.",
    tail: 1,
    sfx: [{ at: 'tapped', s: 'click', v: 0.6 }],
    shot: (f, d, w) => {
      const tap = w('tapped');
      return (
        <Shot mood="night" cam={dolly(f, d, [0, 1.4, 6.4], [0, 1.4, 5.6], [0, 1.4, 0], 30)} fogNear={4} fogFar={14}>
          <VoidFloor />
          <Phone3D p={[0, 1.4, 0]} s={1.3} pressed={on(f, tap)} />
          <Finger3D p={[0.05, tw(f, tap - 18, tap, 0.2, 0.75), 0.3]} rot={[0.35, 0, 0]} />
        </Shot>
      );
    },
  },
  {
    id: 'end',
    section: 'Ending',
 vo: "Next time, you fall out of a cloud. <short pause> What if you were a raindrop? <short pause> <short pause> If this made you look at that return button a little differently, subscribe, so you don't miss it.",
    sfx: [{ at: 'raindrop', s: 'drip', v: 0.5 }],
    shot: (f, d, w) => (
      <Shot mood="day" cam={dolly(f, d, [0, 1.6, 7], [0, 1.6, 6], [0.6, 1.2, 0], 32)} label="NEXT:" sub="what if you were a raindrop?" labelPos="right" labelOpacity={ramp(f, w('Next'))}>
        <Floor c="#A9C4D6" />
        <Vee3D position={[-1, 0, 0]} rotY={0.3} expr="happy" reachR={2.4 + Math.sin(f / 4) * 0.25} armR={0.5} />
        <group position={[1.6, 1.4 + Math.sin(f / 15) * 0.08, 0]} scale={on(f, w('raindrop')) ? pop(f, w('raindrop')) : 0.001}>
          <mesh castShadow>
            <sphereGeometry args={[0.5, 32, 24]} />
            <meshStandardMaterial color="#7FC4EE" roughness={0.1} metalness={0.1} transparent opacity={0.85} />
          </mesh>
          <mesh position={[0, 0.58, 0]} castShadow>
            <coneGeometry args={[0.47, 0.8, 32]} />
            <meshStandardMaterial color="#7FC4EE" roughness={0.1} metalness={0.1} transparent opacity={0.85} />
          </mesh>
        </group>
      </Shot>
    ),
  },
];
