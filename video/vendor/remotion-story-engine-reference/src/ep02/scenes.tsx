import React from 'react';
import { pop, tw } from '../kit/anim';
import { Shot } from '../three/Shot';
import { Vee3D } from '../three/Vee3D';
import { K } from '../three/look';
import { Scene } from '../engine/types';
import { EndScreenShot, endScreenVO } from '../three/EndScreen';
import { B, Bar3D, Cloud3D, Floor, Person3D, Sign, Tree3D, VoidFloor } from '../three/env';
import {
  Arrow3D, Bacterium3D, Ball, Bean3D, BigCloud, Burst, Candle3D, Card3D, Clock3D, CO2, Disk3D, dolly, DropletHaze, DryField,
  DustSpeck, Earth3D, FreezeLine, Glass3D, H2O, hash, IceCrystal, Lighter3D, MolecularCloud, Mountains, Ocean3D, Picnic,
  CutawayYard, Plant3D, RainField, RedX, River3D, SaltCrystal, SkySet, SmokePuff, Snowflake3D, SoilSlice, SpeedLines, Stars, Sun3D,
  Teacup3D, Teardrop3D, Tomato3D, Vapor3D, Virga, WaterBag,
} from './bits';

/** true once the cue frame is reached */
const on = (f: number, cue: number) => f >= cue;
/** 0..1 ramp starting at a cue */
const ramp = (f: number, cue: number, len = 12) => tw(f, cue, cue + len, 0, 1);
/** gentle float for things hanging in air */
const bobY = (f: number, amp = 0.08, speed = 20) => Math.sin(f / speed) * amp;
/** scale that pops in at a cue (0.001 before it) */
const popAt = (f: number, cue: number) => (on(f, cue) ? pop(f, cue) : 0.001);

/*
 * EPISODE 2: What If You Were a Raindrop?
 * Each scene: the exact VO line, word cues for animation, SFX on words.
 * Sources for every fact are in claude/ep02-fact-sheet.md.
 */
export const scenes: Scene[] = [
  /* ================= HOOK ================= */
  {
    id: 'h1',
    section: 'Hook',
    vo: "You are a raindrop. <short pause> Or you will be, in about an hour. <short pause> <short pause> Right now, you're invisible.",
    sfx: [{ at: 0, s: 'wind', v: 0.35 }, { at: 'raindrop', s: 'drip', v: 0.45 }],
    shot: (f, d, w) => (
      <Shot mood="day" cam={dolly(f, d, [0, 1.3, 7.5], [0, 1.35, 4.2], [0, 1.1, 0], 30)} fogNear={12} fogFar={40}>
        <SkySet f={f} />
        <Vapor3D p={[0, -1, 0]} n={50} w={7} h={5} speed={0.006} />
        <Vee3D position={[0, bobY(f), 0]} body="drop" expr={on(f, w('invisible')) ? 'deadpan' : on(f, w('Or')) ? 'thinking' : 'neutral'} look={[0.3, 0.2]} />
      </Shot>
    ),
  },
  {
    id: 'h2',
    section: 'Hook',
    vo: "Soon after that, you'll be dropping out of the sky at twenty miles an hour.",
    sfx: [{ at: 'dropping', s: 'whoosh', v: 0.45, shift: -6 }],
    shot: (f, d, w) => (
      <Shot mood="day" cam={{ pos: [0.6, 1.6, 4.6], target: [0, 1.1, 0], fov: 32 }} label="20 MPH" labelPos="right" labelOpacity={ramp(f, w('twenty'))} shake={on(f, w('dropping')) ? 0.4 : 0}>
        <SkySet clouds={false} />
        <SpeedLines speed={on(f, w('dropping')) ? 0.6 : 0.08} n={40} />
        <RainField speed={0.5} n={30} spread={10} />
        <Vee3D position={[0, 0, 0]} body="drop" bun={0.35} expr={on(f, w('dropping')) ? 'shocked' : 'neutral'} armL={1.2} armR={1.2} />
      </Shot>
    ),
  },
  {
    id: 'h3',
    section: 'Hook',
    vo: "In about nine days, you'll probably be back up there, doing it all over again. <sigh>",
    sfx: [{ at: 'back', s: 'riser', v: 0.25 }],
    shot: (f, d, w) => {
      const y = tw(f, w('back'), d, -1.5, 2.5);
      return (
        <Shot mood="day" cam={{ pos: [0, y + 1, 7], target: [0, y + 0.8, 0], fov: 34 }} label="~9 DAYS" labelPos="left" labelOpacity={ramp(f, w('nine'))}>
          <Ocean3D y={-3} />
          <Vapor3D p={[0, -3, 0]} n={60} w={10} h={8} speed={0.01} />
          <Cloud3D p={[2.5, 4.5, -3]} s={1.6} />
          <Vee3D position={[0, y, 0]} body="drop" expr={on(f, w('again')) ? 'deadpan' : 'neutral'} look={[0, 1]} />
        </Shot>
      );
    },
  },
  {
    id: 'h4',
    section: 'Hook',
    vo: "And somewhere along the way, you'll find out you are much older than you think. <short pause> <short pause> Older than the ground you're about to hit.",
    sfx: [{ at: 0, s: 'drone', v: 0.35 }, { at: 'ground', s: 'boom', v: 0.4 }],
    shot: (f, d, w) => (
      <Shot mood="night" cam={dolly(f, d, [0, 1.4, 5.2], [0, 1.4, 3.4], [0, 1.2, 0], 30)} keyPos={[2, 7, 4]} fogNear={6} fogFar={20} label={on(f, w('Older')) ? 'OLDER.' : undefined} labelPos="right">
        <VoidFloor />
        <Vee3D body="drop" expr={on(f, w('Older')) ? 'shocked' : on(f, w('older')) ? 'thinking' : 'neutral'} look={[0, -0.6]} />
      </Shot>
    ),
  },
  {
    id: 'title',
    section: 'Hook',
    vo: "Along the way, you'll ride a speck of salt, get turned into snow, get torn in half, and find out who really makes the smell of rain. <short pause> <short pause> This is what really happens. <short pause> What if you were a raindrop?",
    tail: 0.8,
    sfx: [
      { at: 'salt', s: 'pop', v: 0.4 },
      { at: 'snow', s: 'freeze', v: 0.4 },
      { at: 'torn', s: 'splash', v: 0.4 },
      { at: 'smell', s: 'pop', v: 0.4 },
      { at: 'What@2', s: 'boom', v: 0.6 },
      { at: 'What@2', s: 'riser', v: 0.3, shift: -40 },
    ],
    shot: (f, d, w) => {
      const t = w('What@2');
      const props = on(f, w('This'));
      return (
        <Shot
          mood="night"
          cam={dolly(f, d, [0, 1.6, 6.5], [0, 1.6, 5.6], [0, 1.75, 0], 30)}
          label={on(f, t) ? 'WHAT IF YOU WERE A RAINDROP?' : undefined}
          labelPos="top"
          labelSize={84}
          labelOpacity={pop(f, t)}
          sub="POVerse"
          keyPos={[3, 6, 5]}
          fogNear={5}
          fogFar={18}
        >
          <VoidFloor />
          {!props ? (
            <>
              <group scale={popAt(f, w('salt'))}><SaltCrystal p={[-2.6, 2.4, 0]} s={1.1} /></group>
              <group scale={popAt(f, w('snow'))}><Snowflake3D p={[-1.1, 3.0, -0.5]} s={0.6} spin={f * 0.02} /></group>
              <group scale={popAt(f, w('torn'))}><Burst p={[1.2, 2.8, 0]} t={0.6} n={7} r={0.18} /></group>
              <group scale={popAt(f, w('smell'))}><Bacterium3D p={[2.6, 2.4, 0]} s={0.9} glow={0.3} /></group>
            </>
          ) : null}
          <Vee3D body="drop" expr={on(f, t) ? 'shocked' : 'neutral'} scale={0.9} squash={on(f, t) ? 1 + (1 - pop(f, t)) * 0.3 : 1} />
        </Shot>
      );
    },
  },

  /* ================= ORIGIN ================= */
  {
    id: 'o1',
    section: 'Origin',
    vo: "You start in the ocean. <short pause> One water molecule, surrounded by way too many others. The oceans hold almost all the water on Earth.",
    sfx: [{ at: 0, s: 'waves', v: 0.45 }],
    shot: (f, d, w) => (
      <Shot mood="day" cam={dolly(f, d, [0, 2.2, 8], [0.5, 1.6, 5.5], [0, 0.6, 0], 32)} label="OCEANS" sub={on(f, w('almost')) ? 'almost all the water on Earth' : undefined} labelPos="left" labelOpacity={ramp(f, w('oceans'))}>
        <Ocean3D />
        {Array.from({ length: 30 }).map((_, i) => (
          <group key={i} scale={popAt(f, w('surrounded') + i)}>
            <H2O p={[(hash(i) - 0.5) * 6, 0.25 + Math.sin(f / 15 + i) * 0.05, (hash(i + 1) - 0.6) * 4]} s={0.6} rot={hash(i + 2) * 6} />
          </group>
        ))}
        <Vee3D position={[0, -0.25 + bobY(f, 0.05, 15), 0.6]} scale={0.6} body="drop" expr={on(f, w('way')) ? 'deadpan' : 'neutral'} />
      </Shot>
    ),
  },
  {
    id: 'o2',
    section: 'Origin',
    vo: "Then sunlight hits the surface, and you get a little too much energy. <short pause> You break away from your neighbors and drift up as vapor.",
    sfx: [{ at: 'sunlight', s: 'shimmer', v: 0.5 }, { at: 'break', s: 'whoosh', v: 0.4 }],
    shot: (f, d, w) => {
      const up = tw(f, w('break'), d, 0, 3);
      return (
        <Shot mood="day" cam={{ pos: [1.2, 1.6 + up * 0.6, 6], target: [0, 0.6 + up * 0.8, 0], fov: 34 }} flash={on(f, w('sunlight')) && !on(f, w('sunlight', 6)) ? 0.4 : 0}>
          <Ocean3D />
          <group scale={popAt(f, w('sunlight'))}><Sun3D p={[6, 9, -14]} s={1.6} /></group>
          {on(f, w('break')) ? <Vapor3D n={30} w={4} h={4} speed={0.012} /> : null}
          <Vee3D position={[0, -0.25 + up, 0.6]} scale={0.6} body="drop" expr={on(f, w('drift')) ? 'happy' : on(f, w('energy')) ? 'shocked' : 'neutral'} armL={on(f, w('energy')) ? 1.4 : 0.2} armR={on(f, w('energy')) ? 1.4 : 0.2} />
        </Shot>
      );
    },
  },
  {
    id: 'o3',
    section: 'Origin',
    vo: "That's evaporation. And most of it happens right here. Close to nine out of every ten molecules that rise into the sky come off the ocean.",
    shot: (f, d, w) => (
      <Shot mood="day" cam={dolly(f, d, [-8, 5, 16], [-4, 6, 13], [0, 3, 0], 38)} label="~9 IN 10" sub={on(f, w('ocean')) ? 'rising molecules come off the ocean' : 'EVAPORATION'} labelPos="right" labelOpacity={on(f, w('nine')) ? ramp(f, w('nine')) : ramp(f, w('evaporation'))}>
        <Ocean3D />
        <Floor c={K.grass} size={30} y={0.02} />
        <Vapor3D p={[4, 0, -2]} n={90} w={10} h={9} speed={0.008} />
        <Vapor3D p={[-12, 0, -2]} n={12} w={6} h={9} speed={0.008} />
        <Sun3D p={[10, 14, -24]} s={2} />
      </Shot>
    ),
  },
  {
    id: 'o4',
    section: 'Origin',
    vo: "As vapor, you're invisible. <short pause> A clear blue sky is full of water just like you. Nobody can see any of it.",
    shot: (f, d, w) => (
      <Shot mood="day" cam={dolly(f, d, [0, 1.4, 6], [0, 1.4, 4.4], [0, 1.1, 0], 32)} label="INVISIBLE" labelPos="left" labelOpacity={ramp(f, w('invisible'))}>
        <SkySet clouds={false} />
        {Array.from({ length: 40 }).map((_, i) => (
          <group key={i} scale={on(f, w('full')) ? 1 : 0.001}>
            <H2O p={[(hash(i) - 0.5) * 12, (hash(i + 1) - 0.5) * 6 + 1, -2 - hash(i + 2) * 6]} s={0.35} rot={f * 0.01 + i} />
          </group>
        ))}
        <Vee3D position={[0, bobY(f), 0]} body="drop" expr={on(f, w('Nobody')) ? 'deadpan' : 'smug'} />
      </Shot>
    ),
  },
  {
    id: 'o5',
    section: 'Origin',
    vo: "Warm air carries you up. And the higher you go, the colder it gets. Eventually, it's cold enough that you want to turn back into liquid. <short pause> <short pause> There's one problem.",
    sfx: [{ at: 0, s: 'wind', v: 0.3 }],
    shot: (f, d, w) => {
      const y = tw(f, 0, w('Eventually'), 0, 4);
      const temp = on(f, w('cold')) ? '-5°C' : on(f, w('colder')) ? '5°C' : '25°C';
      return (
        <Shot mood="cool" cam={{ pos: [0, y + 1.4, 6], target: [0, y + 1.1, 0], fov: 32 }} label={temp} labelPos="right">
          <SkySet floorY={-30} f={f} />
          <Vee3D position={[0, y + bobY(f), 0]} body="drop" expr={on(f, w('problem')) ? 'scared' : on(f, w('liquid')) ? 'thinking' : 'neutral'} look={[0, 1]} />
        </Shot>
      );
    },
  },
  {
    id: 'o6',
    section: 'Origin',
    vo: "You can't do it alone. Vapor needs something to land on. A speck of dust. Smoke. Sea salt. <short pause> Scientists call it a condensation nucleus. <short pause> No speck, no cloud.",
    sfx: [{ at: 'dust', s: 'pop', v: 0.4 }, { at: 'Smoke', s: 'pop', v: 0.4 }, { at: 'Sea', s: 'pop', v: 0.4 }],
    shot: (f, d, w) => (
      <Shot mood="night" cam={dolly(f, d, [0, 2, 9], [0, 2, 7.5], [0, 1.6, 0], 34)} fogNear={8} fogFar={24} label={on(f, w('condensation')) ? 'CONDENSATION NUCLEUS' : undefined} labelPos="top" labelSize={76}>
        <VoidFloor />
        <group scale={popAt(f, w('dust'))}><DustSpeck p={[-2.4, 2.2, 0]} s={1.6} /></group>
        <group scale={popAt(f, w('Smoke'))}><SmokePuff p={[0, 2.6, -0.5]} s={1.5} /></group>
        <group scale={popAt(f, w('Sea'))}><SaltCrystal p={[2.4, 2.2, 0]} s={1.3} rot={f * 0.01} /></group>
        <Vee3D position={[0, 0, 2]} scale={0.6} body="drop" expr={on(f, w('No')) ? 'deadpan' : on(f, w('alone')) ? 'thinking' : 'neutral'} look={[0, 0.6]} />
      </Shot>
    ),
  },
  {
    id: 'o7',
    section: 'Origin',
    vo: "In super clean Arctic air, steam won't even form over a hot cup of tea. <short pause> Until someone flicks a lighter, and the smoke gives it something to grab.",
    sfx: [{ at: 0, s: 'wind', v: 0.3 }, { at: 'flicks', s: 'flick', v: 0.6 }],
    shot: (f, d, w) => {
      const lit = on(f, w('flicks'));
      return (
        <Shot mood="cool" cam={dolly(f, d, [0.5, 1.8, 5], [0.2, 1.5, 3.8], [0, 1.2, 0], 32)} label="ARCTIC AIR" labelPos="left" labelOpacity={ramp(f, w('Arctic'))}>
          <Floor c="#E9EEF2" />
          <B p={[0, 0.5, 0]} s={[2.4, 1, 1.4]} c="#A9774E" />
          <Teacup3D p={[-0.2, 1, 0]} steam={tw(f, w('smoke'), w('grab', 10), 0, 1)} />
          {on(f, w('smoke')) ? <SmokePuff p={[0.7, 1.9 + tw(f, w('smoke'), d, 0, 0.6), 0]} s={0.4} /> : null}
          <Lighter3D p={[0.8, 1.02, 0.1]} lit={lit} />
          {Array.from({ length: 6 }).map((_, i) => (
            <Ball key={i} p={[-4 + i * 1.6, 0.3 + (i % 2) * 0.2, -4]} r={0.6} c="#F4F8FB" o={1} e={0.1} />
          ))}
        </Shot>
      );
    },
  },
  {
    id: 'o8',
    section: 'Origin',
    vo: "You find a speck of sea salt, flung up from the waves. Salt is very good at this. You and a whole lot of other molecules pile onto it. <short pause> <short pause> Congratulations. You're a cloud droplet.",
    sfx: [{ at: 'pile', s: 'pop', v: 0.35 }, { at: 'Congratulations', s: 'ding', v: 0.35 }],
    shot: (f, d, w) => {
      const n = on(f, w('pile')) ? Math.min(24, Math.floor((f - w('pile')) / 3) + 1) : 0;
      const done = on(f, w('Congratulations'));
      return (
        <Shot mood="cool" cam={dolly(f, d, [0, 1.6, 6], [0, 1.6, 4.6], [0, 1.4, 0], 32)} label={on(f, w('droplet')) ? 'CLOUD DROPLET' : undefined} labelPos="right">
          <SkySet clouds={false} />
          <SaltCrystal p={[-1.3, 1.4, 0]} s={0.9} rot={f * 0.01} />
          {Array.from({ length: n }).map((_, i) => {
            const a = i * 2.4;
            return <H2O key={i} p={[-1.3 + Math.cos(a) * 0.55, 1.4 + Math.sin(a * 0.7) * 0.55, Math.sin(a) * 0.4]} s={0.35} rot={a} />;
          })}
          {done ? <Ball p={[-1.3, 1.4, 0]} r={0.75 * pop(f, w('Congratulations'))} o={0.55} /> : null}
          <Vee3D position={[1, bobY(f), 0]} body="drop" expr={done ? 'happy' : on(f, w('pile')) ? 'shocked' : 'neutral'} squash={done ? 1 + (1 - pop(f, w('Congratulations'))) * 0.25 : 1} />
        </Shot>
      );
    },
  },
  {
    id: 'o9',
    section: 'Origin',
    vo: "You're tiny. About a hundred times narrower than a raindrop. <short pause> You fall about one centimeter per second, so the slightest breeze holds you up.",
    shot: (f, d, w) => (
      <Shot
        mood="cool"
        cam={dolly(f, d, [0, 2.2, 9], [0.5, 2.2, 8], [0.5, 1.8, 0], 34)}
        label={on(f, w('centimeter')) ? '1 CM / SEC' : '100x NARROWER'}
        labelPos="left"
        labelOpacity={on(f, w('centimeter')) ? ramp(f, w('centimeter')) : ramp(f, w('hundred'))}
      >
        <SkySet clouds={false} />
        <group scale={popAt(f, w('raindrop'))}><Ball p={[2.2, 2.2, -1]} r={2} /></group>
        <Vee3D position={[-0.6, 1.3 + bobY(f, 0.15, 25), 0]} scale={0.25} body="drop" expr={on(f, w('breeze')) ? 'happy' : 'deadpan'} />
      </Shot>
    ),
  },
  {
    id: 'o10',
    section: 'Origin',
    vo: "And you're not alone. A small puffy cloud, one kilometer on each side, holds about five hundred thousand kilograms of water. <short pause> More than a million pounds. <short pause> Floating over someone's picnic.",
    sfx: [{ at: 'five', s: 'boom', v: 0.35 }],
    shot: (f, d, w) => (
      <Shot
        mood="day"
        cam={dolly(f, d, [-6, 2.6, 24], [-2, 2.2, 20], [1, 3.6, 0], 40)}
        label={on(f, w('million')) ? '1,000,000+ LB' : '500,000 KG'}
        sub={on(f, w('million')) ? 'of water, floating' : 'in one small cloud'}
        labelPos="left"
        labelOpacity={ramp(f, w('five'))}
        fogNear={30}
        fogFar={90}
      >
        <Floor c={K.grass} size={200} />
        <BigCloud p={[2, 7.2, -4]} s={1.2} />
        <Picnic p={[1, 0, 4]} />
        {on(f, w('picnic')) ? (
          <>
            <Person3D p={[0, 0, 4.6]} rotY={0.4} c="#8A6F9E" />
            <Person3D p={[2, 0, 4.4]} rotY={-0.5} c="#4E7D6A" />
          </>
        ) : null}
        <Tree3D p={[-6, 0, 0]} s={1.4} />
        <Tree3D p={[8, 0, -2]} s={1.6} />
      </Shot>
    ),
  },
  {
    id: 'o11',
    section: 'Origin',
    vo: "It stays up because all that water is spread through a billion cubic meters of air, in drops too small to fall fast, on air that's rising underneath.",
    sfx: [{ at: 'rising', s: 'whoosh', v: 0.3 }],
    shot: (f, d, w) => (
      <Shot mood="cool" cam={dolly(f, d, [0, 0.5, 7], [0.4, 0.8, 5.5], [0, 1, 0], 38)} label="1 BILLION M³" sub="of air" labelPos="right" labelOpacity={ramp(f, w('billion'))} fogNear={4} fogFar={16}>
        <SkySet clouds={false} />
        <DropletHaze n={160} spread={12} r={0.05} />
        {on(f, w('rising'))
          ? [-2.5, 0, 2.5].map((x, i) => <Arrow3D key={x} p={[x, -1.2 + ((f * 0.03 + i * 0.5) % 1.2), -1]} len={1.2} c={K.accent} s={popAt(f, w('rising') + i * 4)} />)
          : null}
        <Vee3D position={[0, 0.6 + bobY(f), 0]} scale={0.3} body="drop" expr="neutral" />
      </Shot>
    ),
  },

  /* ================= ACT 1 ================= */
  {
    id: 'a1',
    section: 'Act 1',
    vo: "Here's the problem. <short pause> To become rain, you need to get bigger. <short pause> A lot bigger. <short pause> <short pause> It takes about a million cloud droplets to make one average raindrop. <gasp>",
    sfx: [{ at: 'million', s: 'boom', v: 0.55 }],
    shot: (f, d, w) => {
      const n = on(f, w('million')) ? Math.min(220, Math.floor((f - w('million')) * 6)) : 0;
      return (
        <Shot mood="night" cam={dolly(f, d, [0, 2.4, 10], [0, 2.4, 8], [0, 2, 0], 36)} label={on(f, w('million')) ? '1,000,000' : undefined} sub="cloud droplets = one raindrop" labelPos="left" fogNear={8} fogFar={26}>
          <VoidFloor />
          <group scale={popAt(f, w('bigger@2'))}><Ball p={[2.4, 2.4, -1.5]} r={2.2} /></group>
          {Array.from({ length: n }).map((_, i) => (
            <Ball key={i} p={[-1.5 + (hash(i) - 0.5) * 5, 0.4 + hash(i + 1) * 4.5, -3 - hash(i + 2) * 4]} r={0.05} c="#DCEBF5" e={0.4} />
          ))}
          <Vee3D position={[-1.6, 0, 1.5]} scale={0.55} body="drop" expr={on(f, w('million')) ? 'shocked' : on(f, w('bigger')) ? 'thinking' : 'neutral'} look={[0.8, 0.4]} />
        </Shot>
      );
    },
  },
  {
    id: 'a2',
    section: 'Act 1',
    vo: "And growing the slow way barely works. Grabbing vapor molecule by molecule, going from ten to eleven micrometers takes about five minutes. At that rate, you'd need days just to become drizzle.",
    sfx: [{ at: 'molecule', s: 'tick', v: 0.35 }, { at: 'molecule@2', s: 'tick', v: 0.35 }, { at: 'five', s: 'tick', v: 0.45 }],
    shot: (f, d, w) => (
      <Shot mood="cool" cam={dolly(f, d, [0, 1.5, 5], [0.2, 1.5, 4.2], [0, 1.2, 0], 32)} label={on(f, w('days')) ? 'DAYS.' : '5 MIN'} sub={on(f, w('days')) ? 'just to reach drizzle' : '10 to 11 micrometers'} labelPos="right" labelOpacity={ramp(f, w('five'))}>
        <SkySet clouds={false} />
        <DropletHaze n={60} spread={8} />
        {Array.from({ length: 5 }).map((_, i) => {
          const t = ((f * 0.01 + i / 5) % 1);
          return <H2O key={i} p={[Math.cos(i * 1.3) * (2.2 - t * 1.8), 1.2 + Math.sin(i * 1.3) * (1.5 - t * 1.2), 0]} s={0.25} rot={f * 0.05} />;
        })}
        <Vee3D position={[0, 0.2, 0]} scale={tw(f, 0, d, 0.6, 0.62)} body="drop" expr={on(f, w('days')) ? 'deadpan' : 'thinking'} />
      </Shot>
    ),
  },
  {
    id: 'a3',
    section: 'Act 1',
    vo: "By the math, rain should barely exist. <short pause> <short pause> It does anyway. <short pause> So something else has to happen.",
    sfx: [{ at: 'anyway', s: 'drip', v: 0.4 }],
    shot: (f, d, w) => (
      <Shot mood="night" cam={dolly(f, d, [0, 1.4, 4], [0, 1.4, 3.2], [0, 1.2, 0], 30)} label={on(f, w('anyway')) ? 'IT DOES ANYWAY.' : 'RAIN SHOULDN\'T EXIST.'} labelPos="top" labelSize={80} labelOpacity={ramp(f, w('math'))} fogNear={4} fogFar={14}>
        <VoidFloor />
        {on(f, w('anyway')) ? <RainField n={30} speed={0.15} spread={8} size={0.05} /> : null}
        <Vee3D body="drop" expr={on(f, w('something')) ? 'thinking' : on(f, w('anyway')) ? 'shocked' : 'deadpan'} />
      </Shot>
    ),
  },
  {
    id: 'a4',
    section: 'Act 1',
    vo: "Option one. You crash into each other. Bigger droplets fall a little faster, hit smaller ones, and merge. It's called collision and coalescence. In warm tropical clouds, that's how a lot of rain gets made.",
    sfx: [{ at: 'crash', s: 'pop', v: 0.45 }, { at: 'merge', s: 'pop', v: 0.45 }],
    shot: (f, d, w) => {
      const t = tw(f, w('hit', -10), w('merge'), 0, 1);
      const merged = on(f, w('merge'));
      return (
        <Shot mood="warm" cam={dolly(f, d, [0, 1.8, 7], [0.4, 1.7, 6], [0, 1.6, 0], 34)} label={on(f, w('collision')) ? 'COLLISION + COALESCENCE' : 'OPTION 1'} labelPos="top" labelSize={70} labelOpacity={ramp(f, w('Option'))}>
          <SkySet clouds={false} />
          <Ball p={[-1.4, 3 - t * 1.2, 0]} r={merged ? 0.001 : 0.5} />
          <Ball p={[-1.4, 1.8, 0]} r={merged ? 0.64 : 0.3} />
          {[0, 1, 2, 3].map((i) => (
            <Ball key={i} p={[1.4 + (i % 2) * 0.9, 1 + Math.floor(i / 2) * 1.2 + ((f * 0.02 * (i + 1)) % 1) * -0.5, -0.5]} r={0.2 + i * 0.05} />
          ))}
          {on(f, w('tropical')) ? <Sun3D p={[6, 6, -10]} s={1.2} /> : null}
          <Vee3D position={[0, 0, 1.5]} scale={0.5} body="drop" expr={on(f, w('crash')) ? 'shocked' : 'neutral'} look={[-0.6, 0.6]} />
        </Shot>
      );
    },
  },
  {
    id: 'a5',
    section: 'Act 1',
    vo: "But your cloud is tall. The top of it is below freezing. <short pause> And up there, you don't freeze. <short pause> You stay liquid at minus ten, minus fifteen degrees Celsius. Supercooled. Because there's nothing to freeze onto.",
    sfx: [{ at: 'tall', s: 'riser', v: 0.3 }, { at: 'Supercooled', s: 'freeze', v: 0.35 }],
    shot: (f, d, w) => {
      const up = tw(f, 0, w('freezing'), 0, 1);
      return (
        <Shot
          mood="cool"
          cam={{ pos: [0, 2 + up * 9, 16 - up * 9], target: [0, 2 + up * 9, 0], fov: 38 }}
          label={on(f, w('fifteen')) ? '-15°C' : on(f, w('ten')) ? '-10°C' : undefined}
          sub={on(f, w('Supercooled')) ? 'still liquid. supercooled.' : undefined}
          labelPos="right"
        >
          <Floor c={K.grass} size={200} y={-6} />
          <BigCloud p={[0, 2, -4]} s={1.6} />
          <BigCloud p={[0.5, 6.5, -4]} s={1.4} />
          <BigCloud p={[-0.4, 10.5, -4]} s={1.2} />
          <Vee3D position={[0, 10.2 + bobY(f), 0]} scale={0.7} body="drop" tint="#8FCBF0" expr={on(f, w('nothing')) ? 'smug' : on(f, w("don't")) ? 'smug' : 'neutral'} />
        </Shot>
      );
    },
  },
  {
    id: 'a6',
    section: 'Act 1',
    vo: "Until an ice crystal shows up. <short pause> And ice is greedy. In this mix, water evaporates off the liquid droplets and sticks to the ice instead. The ice grows. The droplets shrink.",
    sfx: [{ at: 'crystal', s: 'freeze', v: 0.55 }],
    shot: (f, d, w) => {
      const g = tw(f, w('grows'), d, 1, 2.2);
      const sh = tw(f, w('shrink'), d, 0, 0.7);
      return (
        <Shot mood="cool" cam={dolly(f, d, [0, 1.6, 6], [0.3, 1.6, 5], [0, 1.4, 0], 34)} label={on(f, w('greedy')) ? 'GREEDY.' : undefined} labelPos="right">
          <SkySet clouds={false} />
          <DropletHaze n={90} spread={9} r={0.07} shrink={sh} />
          <group scale={popAt(f, w('ice'))}><IceCrystal p={[1.4, 1.8, -0.5]} s={g} spin={f * 0.01} /></group>
          {on(f, w('evaporates'))
            ? Array.from({ length: 10 }).map((_, i) => {
                const t = (f * 0.015 + i / 10) % 1;
                const a = i * 0.63;
                return <Ball key={i} p={[1.4 + Math.cos(a) * 3 * (1 - t), 1.8 + Math.sin(a) * 2 * (1 - t), -0.5]} r={0.04} c="#FFFFFF" e={0.5} />;
              })
            : null}
          <Vee3D position={[-1.4, 0.4, 0.5]} scale={0.6 - sh * 0.15} body="drop" expr={on(f, w('greedy')) ? 'scared' : on(f, w('ice')) ? 'shocked' : 'neutral'} look={[1, 0.4]} />
        </Shot>
      );
    },
  },
  {
    id: 'a7',
    section: 'Act 1',
    vo: "It's called the Bergeron process, after a Scandinavian meteorologist who described it around nineteen thirty. <short pause> You get pulled in. <short pause> <short pause> You are now part of a snowflake. <sigh>",
    sfx: [{ at: 'pulled', s: 'whoosh', v: 0.4 }, { at: 'snowflake', s: 'freeze', v: 0.5 }],
    shot: (f, d, w) => {
      const t = tw(f, w('pulled'), w('pulled', 18), 0, 1);
      const flake = on(f, w('snowflake'));
      return (
        <Shot
          mood="cool"
          cam={dolly(f, d, [0, 1.6, 6.5], [0, 1.5, 4.6], [0, 1.2, 0], 32)}
          label={on(f, w('pulled')) ? undefined : 'BERGERON PROCESS'}
          sub={on(f, w('nineteen')) ? 'described around 1930' : undefined}
          labelPos="top"
          labelSize={80}
          labelOpacity={ramp(f, w('Bergeron'))}
        >
          <SkySet clouds={false} />
          {flake ? <Snowflake3D p={[0, 1.1, -0.4]} s={1.6 * pop(f, w('snowflake'))} spin={f * 0.005} /> : <IceCrystal p={[0, 1.2, -0.6]} s={1.8} spin={f * 0.01} />}
          <Vee3D position={[-2 + t * 2, 0.2 + t * 0.1, 0]} scale={0.6} body="drop" tint={flake ? '#DDF3FF' : undefined} expr={flake ? 'deadpan' : on(f, w('pulled')) ? 'shocked' : 'neutral'} />
        </Shot>
      );
    },
  },
  {
    id: 'a8',
    section: 'Act 1',
    vo: "Ice crystals need a seed too. Dust works. Soot works. <short pause> But some of the best seeds are alive.",
    sfx: [{ at: 'Dust', s: 'pop', v: 0.4 }, { at: 'Soot', s: 'pop', v: 0.4 }, { at: 'alive', s: 'boom', v: 0.45 }],
    shot: (f, d, w) => (
      <Shot mood="night" cam={dolly(f, d, [0, 2, 8.5], [0, 2, 7], [0, 1.7, 0], 34)} fogNear={8} fogFar={24} label={on(f, w('alive')) ? 'ALIVE.' : undefined} labelPos="right">
        <VoidFloor />
        <group scale={popAt(f, w('Dust'))}><DustSpeck p={[-2.6, 2, 0]} s={1.5} /></group>
        <group scale={popAt(f, w('Soot'))}><SmokePuff p={[-0.6, 2.4, -0.4]} s={1.2} /></group>
        <group scale={popAt(f, w('alive'))}><Bacterium3D p={[1.8, 2.2, 0]} s={1.6} glow={0.35} /></group>
        <Vee3D position={[0, 0, 2]} scale={0.55} body="drop" tint="#DDF3FF" expr={on(f, w('alive')) ? 'shocked' : 'neutral'} look={[0.6, 0.6]} />
      </Shot>
    ),
  },
  {
    id: 'a9',
    section: 'Act 1',
    vo: "A bacterium called Pseudomonas syringae, the kind that infects tomatoes and beans, can help ice form just a few degrees below freezing. <short pause> In two thousand eight, scientists found biological ice makers in fresh snow from every site they sampled. <short pause> Even Antarctica.",
    sfx: [{ at: 'tomatoes', s: 'pop', v: 0.35 }, { at: 'beans', s: 'pop', v: 0.35 }, { at: 'Antarctica', s: 'wind', v: 0.35 }],
    shot: (f, d, w) => {
      const lab = on(f, w('Antarctica')) ? 'EVEN ANTARCTICA' : on(f, w('two')) ? '2008' : 'P. SYRINGAE';
      const sub = on(f, w('Antarctica')) ? undefined : on(f, w('two')) ? 'ice makers in fresh snow, every site sampled' : 'helps ice form just below freezing';
      return (
        <Shot mood={on(f, w('Antarctica')) ? 'cool' : 'warm'} cam={dolly(f, d, [0, 1.8, 6.5], [0.5, 1.7, 5.4], [0, 1.3, 0], 34)} label={lab} sub={sub} labelPos="left" labelSize={on(f, w('Antarctica')) ? 90 : 110} labelOpacity={ramp(f, w('Pseudomonas'))}>
          <Floor c={on(f, w('Antarctica')) ? '#EEF3F6' : '#9C8468'} />
          <Bacterium3D p={[1.6, 1.4, 0]} s={1.8} glow={0.2} />
          <group scale={popAt(f, w('tomatoes'))}><Tomato3D p={[3.2, 0.45, 0.6]} /></group>
          <group scale={popAt(f, w('beans'))}><Bean3D p={[2.5, 0.2, 1.4]} /></group>
          {on(f, w('snow')) ? <Snowflake3D p={[0.2, 2.6, -1]} s={0.7} spin={f * 0.02} /> : null}
        </Shot>
      );
    },
  },
  {
    id: 'a10',
    section: 'Act 1',
    vo: "So your snowflake might have started on a plant germ that got blown into the sky. <short pause> Nobody asked you. <tsk>",
    shot: (f, d, w) => (
      <Shot mood="cool" cam={dolly(f, d, [0, 1.6, 5], [0, 1.5, 3.8], [0, 1.2, 0], 30)}>
        <SkySet clouds={false} />
        <Snowflake3D p={[0, 1.1, -0.5]} s={1.8} spin={f * 0.004} />
        <Bacterium3D p={[0, 1.1, -0.2]} s={0.45} glow={0.5} />
        <Vee3D position={[0.9, 0, 0.4]} scale={0.6} body="drop" tint="#DDF3FF" expr={on(f, w('Nobody')) ? 'deadpan' : 'scared'} look={[-0.8, 0.4]} />
      </Shot>
    ),
  },

  /* ================= COMPLICATION ================= */
  {
    id: 'c1',
    section: 'Complication',
    vo: "And here's the part nobody tells you in school. <short pause> <short pause> Outside the tropics, a lot of the rain that falls on you didn't start as rain at all. <short pause> It started as snow. <gasp> It only becomes rain because it melts on the way down.",
    sfx: [{ at: 'snow', s: 'boom', v: 0.6 }, { at: 'melts', s: 'drip', v: 0.45 }],
    shot: (f, d, w) => {
      const y = tw(f, w('melts', -10), d, 6, -1);
      return (
        <Shot mood="cool" cam={{ pos: [0, y + 1, 9], target: [0, y + 0.5, 0], fov: 36 }} label={on(f, w('snow')) ? 'IT STARTED AS SNOW.' : undefined} labelPos="top" labelSize={86} shake={on(f, w('snow')) && !on(f, w('snow', 14)) ? 0.6 : 0}>
          <SkySet floorY={-20} clouds={false} />
          <FreezeLine y={2.5} />
          {Array.from({ length: 16 }).map((_, i) => {
            const yy = 9 - ((hash(i) * 12 + f * 0.04) % 12);
            return yy > 2.5 ? <Snowflake3D key={i} p={[(hash(i + 1) - 0.5) * 10, yy, -2 - hash(i + 2) * 3]} s={0.25} spin={f * 0.02 + i} /> : <Ball key={i} p={[(hash(i + 1) - 0.5) * 10, yy, -2 - hash(i + 2) * 3]} r={0.09} />;
          })}
          {y > 2.5 ? <Snowflake3D p={[0, y + 0.9, -0.3]} s={1.2} spin={f * 0.01} /> : null}
          <Vee3D position={[0, y, 0]} scale={0.6} body="drop" tint={y > 2.5 ? '#DDF3FF' : undefined} expr={on(f, w('snow')) ? 'shocked' : 'thinking'} />
        </Shot>
      );
    },
  },
  {
    id: 'c2',
    section: 'Complication',
    vo: "You get heavy enough that the rising air can't hold you. <short pause> You fall. <short pause> You drop through the freezing line, the snowflake melts, and for the first time, you're an actual raindrop.",
    sfx: [{ at: 'fall', s: 'whoosh', v: 0.5 }, { at: 'melts', s: 'drip', v: 0.5 }, { at: 'raindrop', s: 'ding', v: 0.35 }],
    shot: (f, d, w) => {
      const y = tw(f, w('fall'), w('melts', 6), 5, 0.5);
      const melted = on(f, w('melts'));
      return (
        <Shot mood="cool" cam={{ pos: [0.5, y + 1.3, 6], target: [0, y + 1, 0], fov: 34 }} label={on(f, w('raindrop')) ? 'RAINDROP.' : undefined} labelPos="right">
          <SkySet clouds={false} />
          <FreezeLine y={2.6} />
          {!melted ? <Snowflake3D p={[0, y + 0.9, -0.3]} s={1.1} spin={f * 0.02} /> : null}
          {on(f, w('fall')) ? <SpeedLines p={[0, y, 0]} speed={0.3} n={20} spread={4} o={0.4} /> : null}
          <Vee3D position={[0, y, 0]} body="drop" scale={0.8} tint={melted ? undefined : '#DDF3FF'} expr={on(f, w('raindrop')) ? 'happy' : on(f, w('fall')) ? 'shocked' : 'deadpan'} />
        </Shot>
      );
    },
  },
  {
    id: 'c3',
    section: 'Complication',
    vo: "And you are not shaped like a teardrop. <short pause> No raindrop is. Small ones, under about one millimeter, are almost perfect spheres. Surface tension pulls them tight.",
    sfx: [{ at: 'teardrop', s: 'buzz', v: 0.45 }, { at: 'spheres', s: 'pop', v: 0.4 }],
    shot: (f, d, w) => (
      <Shot mood="day" cam={dolly(f, d, [0, 1.8, 7.5], [0.4, 1.8, 6.4], [0, 1.4, 0], 34)} label={on(f, w('spheres')) ? 'UNDER 1 MM: SPHERES' : on(f, w('teardrop')) ? 'NOT A TEARDROP.' : undefined} labelPos="top" labelSize={80}>
        <SkySet clouds={false} />
        <Teardrop3D p={[-1.8, 1.4, 0]} s={1.3} />
        <RedX p={[-1.8, 1.7, 0.8]} o={popAt(f, w('teardrop'))} />
        {[0, 1, 2].map((i) => (
          <group key={i} scale={popAt(f, w('spheres') + i * 4)}>
            <Ball p={[1.2 + i * 0.9, 1.4 + Math.sin(f / 15 + i) * 0.1, 0]} r={0.3} />
          </group>
        ))}
        <Vee3D position={[0, 0, 1.6]} scale={0.55} body="drop" expr={on(f, w('No')) ? 'smug' : on(f, w('teardrop')) ? 'shocked' : 'neutral'} />
      </Shot>
    ),
  },
  {
    id: 'c4',
    section: 'Complication',
    vo: "But you're bigger. As you speed up, the air pushes on your bottom and flattens you out. <short pause> <short pause> You are shaped like a hamburger bun. <short pause> This is your true form. <sigh>",
    sfx: [{ at: 'flattens', s: 'slide', v: 0.35 }],
    shot: (f, d, w) => (
      <Shot mood="day" cam={dolly(f, d, [0, 1.4, 5], [0, 1.3, 3.6], [0, 1.0, 0], 30)} label={on(f, w('hamburger')) ? 'HAMBURGER BUN.' : undefined} labelPos="right">
        <SkySet clouds={false} />
        <SpeedLines speed={0.35} n={24} spread={4} o={0.45} />
        {on(f, w('air')) ? <Arrow3D p={[0, -0.8, 0.2]} len={0.7} s={0.8} /> : null}
        <Vee3D body="drop" bun={tw(f, w('flattens'), w('flattens', 20), 0, 1)} expr={on(f, w('true')) ? 'deadpan' : on(f, w('flattens')) ? 'shocked' : 'smug'} armL={1} armR={1} />
      </Shot>
    ),
  },
  {
    id: 'c5',
    section: 'Complication',
    vo: "You catch smaller droplets on the way down, and you grow. Three millimeters. <short pause> Four. <short pause> Five.",
    sfx: [{ at: 'Three', s: 'tick', v: 0.45 }, { at: 'Four', s: 'tick', v: 0.45 }, { at: 'Five', s: 'tick', v: 0.5 }],
    shot: (f, d, w) => {
      const size = on(f, w('Five')) ? 1.25 : on(f, w('Four')) ? 1.1 : on(f, w('Three')) ? 0.95 : 0.8;
      const lab = on(f, w('Five')) ? '5 MM' : on(f, w('Four')) ? '4 MM' : on(f, w('Three')) ? '3 MM' : undefined;
      return (
        <Shot mood="day" cam={dolly(f, d, [0, 1.5, 6.5], [0, 1.6, 5.8], [0, 1.2, 0], 32)} label={lab} labelPos="left">
          <SkySet clouds={false} />
          <RainField n={24} speed={-0.05} spread={6} size={0.08} />
          <Vee3D body="drop" scale={size * 0.8} bun={0.6} expr={on(f, w('Five')) ? 'scared' : 'smug'} armL={1} armR={1} />
        </Shot>
      );
    },
  },
  {
    id: 'c6',
    section: 'Complication',
    vo: "And past about five millimeters, the air punches up into your middle, and you balloon out like a parachute. A thin bag of water. <short pause> <short pause> And you pop. <gasp>",
    sfx: [{ at: 'balloon', s: 'riser', v: 0.3 }, { at: 'pop', s: 'splash', v: 0.6 }, { at: 'pop', s: 'boom', v: 0.45 }],
    shot: (f, d, w) => {
      const popped = on(f, w('pop'));
      const g = tw(f, w('balloon'), w('bag', 10), 0, 1);
      return (
        <Shot
          mood="day"
          cam={dolly(f, d, [0, 1.8, 7], [0, 1.8, 6], [0, 1.5, 0], 32)}
          label={popped ? 'POP.' : on(f, w('parachute')) ? 'PARACHUTE' : undefined}
          labelPos="right"
          shake={popped && !on(f, w('pop', 16)) ? 0.8 : 0}
          flash={popped && !on(f, w('pop', 4)) ? 0.5 : 0}
        >
          <SkySet clouds={false} />
          {!popped ? <WaterBag p={[0, 0.5, 0]} grow={g} /> : null}
          <Burst p={[0, 1.2, 0]} t={tw(f, w('pop'), w('pop', 24), 0, 1)} n={10} dist={3} r={0.22} />
          <Vee3D position={[0, popped ? tw(f, w('pop'), w('pop', 20), 0, -0.6) : 0, 0]} scale={popped ? 0.65 : 1} body="drop" bun={popped ? 0 : 0.6 + g * 0.4} expr={popped ? 'scared' : on(f, w('punches')) ? 'shocked' : 'neutral'} armL={1.3} armR={1.3} />
        </Shot>
      );
    },
  },
  {
    id: 'c7',
    section: 'Complication',
    vo: "You break into a handful of smaller drops. That's why raindrops much bigger than a quarter of an inch almost never make it to the ground.",
    shot: (f, d, w) => (
      <Shot mood="day" cam={dolly(f, d, [0, 1.6, 7], [0.4, 1.5, 6], [0, 1.2, 0], 34)} label="~1/4 INCH" sub="the practical size limit" labelPos="left" labelOpacity={ramp(f, w('quarter'))}>
        <SkySet clouds={false} />
        {[0, 1, 2, 3, 4].map((i) => (
          <Ball key={i} p={[-2.6 + i * 1.3, 1.6 + Math.sin(f / 12 + i) * 0.2 - ((f * 0.01 * (i + 1)) % 0.5), -1]} r={0.35} />
        ))}
        <Vee3D position={[1.6, 0, 1]} scale={0.6} body="drop" expr="deadpan" />
      </Shot>
    ),
  },
  {
    id: 'c8',
    section: 'Complication',
    vo: "You're one of the pieces. Smaller. Rounder. Still falling. <sigh>",
    sfx: [{ at: 'falling', s: 'whoosh', v: 0.3 }],
    shot: (f, d, w) => (
      <Shot mood="day" cam={dolly(f, d, [0, 1.3, 3.6], [0, 1.3, 2.8], [0, 1.1, 0], 30)}>
        <SkySet clouds={false} />
        <SpeedLines speed={0.3} n={24} spread={4} o={0.4} />
        <Vee3D body="drop" scale={0.8} expr="deadpan" armL={0.9} armR={0.9} />
      </Shot>
    ),
  },
  {
    id: 'c9',
    section: 'Complication',
    vo: "And now, a new threat. Below the cloud, the air is dry. <short pause> Some rain falls into air like this and evaporates completely before it touches the ground. From far away, you can see it. Gray streaks hanging under a cloud, fading out in midair.",
    sfx: [{ at: 0, s: 'wind', v: 0.4 }],
    shot: (f, d, w) => (
      <Shot mood="warm" cam={dolly(f, d, [-8, 4, 28], [-3, 4, 24], [0, 7, 0], 38)} fogNear={30} fogFar={90}>
        <Floor c="#C79A6A" size={240} />
        {[-14, -6, 9, 16].map((x, i) => (
          <mesh key={x} position={[x, 1.2, -18 - i * 2]}>
            <coneGeometry args={[3 + i, 2.4, 5]} />
            <meshStandardMaterial color="#B5835A" flatShading />
          </mesh>
        ))}
        <BigCloud p={[0, 12, -6]} s={1.6} dark />
        {on(f, w('Gray')) || on(f, w('evaporates')) ? <Virga p={[0, 9.6, -6]} n={14} len={tw(f, w('evaporates'), w('ground'), 1, 6)} /> : null}
        <Vee3D position={[-5.5, 6.4, 5]} scale={1.1} body="drop" expr={on(f, w('dry')) ? 'scared' : 'neutral'} look={[0.6, -0.6]} />
      </Shot>
    ),
  },
  {
    id: 'c10',
    section: 'Complication',
    vo: "It's called virga. <short pause> <short pause> Rain that gives up.",
    tail: 0.6,
    shot: (f, d, w) => (
      <Shot mood="warm" cam={dolly(f, d, [0, 6, 18], [0, 6.4, 15], [0, 7.5, -6], 36)} label="VIRGA" sub={on(f, w('gives')) ? 'rain that gives up.' : undefined} labelPos="left" labelOpacity={ramp(f, w('virga'))} fogNear={30} fogFar={90}>
        <Floor c="#C79A6A" size={240} />
        <BigCloud p={[0, 12, -6]} s={1.6} dark />
        <Virga p={[0, 9.6, -6]} n={14} len={6} />
      </Shot>
    ),
  },
  {
    id: 'c11',
    section: 'Complication',
    vo: "You lose a little of yourself to the dry air. <short pause> But you're big enough. You keep going.",
    sfx: [{ at: 'keep', s: 'whoosh', v: 0.35 }],
    shot: (f, d, w) => {
      const s = tw(f, w('lose'), w('air'), 0.8, 0.68);
      return (
        <Shot mood="warm" cam={dolly(f, d, [0, 1.3, 4], [0, 1.25, 3.2], [0, 1.0, 0], 30)} label={on(f, w('keep')) ? 'STILL GOING.' : undefined} labelPos="right">
          <Floor c="#C79A6A" y={-30} size={240} />
          <Vapor3D p={[0, -0.2, 0]} n={on(f, w('lose')) && !on(f, w('But')) ? 20 : 0} w={1.5} h={2} speed={0.02} />
          <Vee3D body="drop" scale={s} expr={on(f, w('big')) ? 'smug' : on(f, w('lose')) ? 'scared' : 'neutral'} />
        </Shot>
      );
    },
  },

  /* ================= ACT 2 ================= */
  {
    id: 'r1',
    section: 'Act 2',
    vo: "Now you're at full speed. Small raindrops fall about two miles an hour. Big ones hit around twenty. That's terminal velocity. The air pushing up matches gravity pulling down, and you can't fall any faster.",
    sfx: [{ at: 'full', s: 'whoosh', v: 0.45 }, { at: 'twenty', s: 'boom', v: 0.35 }],
    shot: (f, d, w) => {
      const lab = on(f, w('terminal')) ? 'TERMINAL VELOCITY' : on(f, w('twenty')) ? '20 MPH' : on(f, w('two')) ? '2 MPH' : undefined;
      return (
        <Shot mood="day" cam={dolly(f, d, [1, 1.6, 5.5], [0.6, 1.5, 4.6], [0, 1.1, 0], 32)} label={lab} labelPos="left" labelSize={on(f, w('terminal')) ? 84 : 120} shake={on(f, w('twenty')) && !on(f, w('terminal')) ? 0.3 : 0}>
          <SkySet clouds={false} />
          <SpeedLines speed={on(f, w('twenty')) ? 0.7 : 0.25} n={36} spread={6} />
          {on(f, w('pushing')) ? <Arrow3D p={[1.1, -0.6, 0.3]} dir={1} len={1.2} s={pop(f, w('pushing'))} /> : null}
          {on(f, w('gravity')) ? <Arrow3D p={[-1.1, 2.6, 0.3]} dir={-1} len={1.2} c={K.red} s={pop(f, w('gravity'))} /> : null}
          <Vee3D body="drop" scale={0.7} bun={0.5} expr={on(f, w('faster')) ? 'smug' : on(f, w('twenty')) ? 'shocked' : 'neutral'} armL={1.1} armR={1.1} />
        </Shot>
      );
    },
  },
  {
    id: 'r2',
    section: 'Act 2',
    vo: "From four kilometers up, even the fastest drops need around seven minutes to reach the ground. <short pause> Plenty of time to think.",
    sfx: [{ at: 'seven', s: 'tick', v: 0.45 }],
    shot: (f, d, w) => (
      <Shot mood="day" cam={dolly(f, d, [12, 6, 30], [10, 5, 26], [0, 6, 0], 40)} label="~7 MIN" sub="from 4 km up" labelPos="left" labelOpacity={ramp(f, w('seven'))} fogNear={30} fogFar={100}>
        <Floor c={K.grass} size={240} />
        <BigCloud p={[0, 16, -6]} s={1.8} dark />
        <RainField p={[0, 7, -4]} n={60} speed={0.12} spread={10} size={0.08} />
        <Vee3D position={[0, tw(f, 0, d, 12, 8), 0]} scale={0.7} body="drop" bun={0.5} expr={on(f, w('think')) ? 'thinking' : 'neutral'} />
      </Shot>
    ),
  },
  {
    id: 'r3',
    section: 'Act 2',
    vo: "You're also not pure water anymore. On the way down, you've dissolved a little carbon dioxide from the air. That makes you a very weak acid. <short pause> Even perfectly clean rain sits around five point six on the pH scale. <short pause> <short pause> Technically, you're extremely flat sparkling water.",
    sfx: [{ at: 'carbon', s: 'pop', v: 0.35 }, { at: 'sparkling', s: 'fizz', v: 0.55 }],
    shot: (f, d, w) => {
      const n = on(f, w('carbon')) ? 5 : 0;
      return (
        <Shot mood="day" cam={dolly(f, d, [0, 1.5, 5], [0, 1.4, 3.8], [0, 1.15, 0], 30)} label={on(f, w('sparkling')) ? 'FLAT SPARKLING WATER' : on(f, w('five')) ? 'pH 5.6' : on(f, w('acid')) ? 'WEAK ACID' : undefined} labelPos="right" labelSize={on(f, w('sparkling')) ? 70 : 110}>
          <SkySet clouds={false} />
          {Array.from({ length: n }).map((_, i) => {
            const t = tw(f, w('carbon') + i * 6, w('dioxide', 30) + i * 6, 0, 1);
            return <CO2 key={i} p={[Math.cos(i * 1.25) * (2.4 - t * 2.2), 0.8 + Math.sin(i * 1.25) * (1.6 - t * 1.4), 0.3]} s={0.5 * (1 - t * 0.6)} rot={f * 0.03 + i} />;
          })}
          {on(f, w('sparkling'))
            ? Array.from({ length: 8 }).map((_, i) => (
                <Ball key={i} p={[(hash(i) - 0.5) * 0.4, 0.45 + ((f * 0.01 + hash(i + 1)) % 1) * 0.45, 0.2]} r={0.03} c="#FFFFFF" e={0.6} />
              ))
            : null}
          <Vee3D body="drop" bun={0.5} expr={on(f, w('sparkling')) ? 'deadpan' : on(f, w('acid')) ? 'shocked' : 'neutral'} />
        </Shot>
      );
    },
  },
  {
    id: 'r4',
    section: 'Act 2',
    vo: "Below you, a field that hasn't seen rain in two weeks. <short pause> Dry. Cracked. Waiting.",
    sfx: [{ at: 0, s: 'wind', v: 0.3 }],
    shot: (f, d, w) => (
      <Shot mood="warm" cam={dolly(f, d, [0, 10, 9], [0, 7, 7], [0, 0, 0], 40)} label={on(f, w('Waiting')) ? 'WAITING.' : on(f, w('Cracked')) ? 'CRACKED.' : on(f, w('Dry')) ? 'DRY.' : undefined} labelPos="left">
        <DryField />
        <Tree3D p={[-6, 0, -6]} s={1.2} />
        <Vee3D position={[0, tw(f, 0, d, 6, 3.4), 2]} scale={0.5} body="drop" bun={0.5} expr="scared" look={[0, -1]} />
      </Shot>
    ),
  },
  {
    id: 'r5',
    section: 'Act 2',
    vo: "Impact. <short pause> <short pause> And you don't just splash. When a drop hits dry, porous soil, it traps tiny air bubbles. They rise through the drop and burst out the top, flinging a fine spray into the air. <short pause> MIT researchers caught it on high speed cameras in two thousand fifteen.",
    sfx: [{ at: 'Impact', s: 'splash', v: 0.7 }, { at: 'burst', s: 'fizz', v: 0.45 }, { at: 'cameras', s: 'shutter', v: 0.5 }],
    shot: (f, d, w) => {
      const hit = w('Impact');
      const sq = on(f, hit) && !on(f, hit + 10) ? 0.7 : 1;
      return (
        <Shot
          mood="warm"
          cam={dolly(f, d, [0, 1.1, 4.4], [0.3, 1.2, 3.6], [0, 0.7, 0], 32)}
          label={on(f, w('MIT')) ? 'MIT · 2015' : on(f, hit) && !on(f, w('And')) ? 'IMPACT.' : undefined}
          sub={on(f, w('MIT')) ? 'high speed cameras' : undefined}
          labelPos="right"
          shake={on(f, hit) && !on(f, hit + 12) ? 0.8 : 0}
          flash={on(f, w('cameras')) && !on(f, w('cameras', 5)) ? 0.6 : 0}
        >
          <DryField />
          <Burst p={[0, 0.2, 0]} t={tw(f, hit, hit + 20, 0, 1)} n={12} dist={1.6} r={0.08} />
          {on(f, w('bubbles'))
            ? Array.from({ length: 8 }).map((_, i) => (
                <Ball key={i} p={[(hash(i) - 0.5) * 0.5, 0.1 + ((f * 0.02 + hash(i + 1)) % 1) * 0.9, 0.3]} r={0.04} c="#FFFFFF" e={0.6} />
              ))
            : null}
          {on(f, w('flinging')) ? <Vapor3D p={[0, 0.9, 0]} n={40} w={1.6} h={2.5} speed={0.02} c="#F3E9D2" /> : null}
          <Vee3D position={[0, tw(f, 0, hit, 2.5, 0), 0]} body="drop" scale={0.7} bun={on(f, hit) ? 0.9 : 0.5} squash={sq} expr={on(f, w('bubbles')) ? 'shocked' : on(f, hit) ? 'scared' : 'neutral'} />
        </Shot>
      );
    },
  },
  {
    id: 'r6',
    section: 'Act 2',
    vo: "That spray carries smells. <short pause> And that's the smell of rain. It even has a name. Petrichor. Two Australian scientists named it in nineteen sixty four, from Greek words for stone, and the blood of the gods.",
    sfx: [{ at: 'Petrichor', s: 'shimmer', v: 0.45 }],
    shot: (f, d, w) => (
      <Shot
        mood="warm"
        cam={dolly(f, d, [-1, 1.6, 6], [0.4, 1.8, 5], [0, 1.4, 0], 34)}
        label={on(f, w('Petrichor')) ? 'PETRICHOR' : undefined}
        sub={on(f, w('Greek')) ? 'stone + the blood of the gods' : on(f, w('Australian')) ? 'named in 1964' : undefined}
        labelPos="left"
        labelOpacity={ramp(f, w('Petrichor'))}
      >
        <DryField wet={1} />
        <Vapor3D p={[0.5, 0.2, 0]} n={70} w={4} h={4} speed={0.006} c="#F3E9D2" />
        <Person3D p={[2.6, 0, -1]} rotY={-0.6} c="#6E86A3" />
        <Vee3D position={[-1.2, 0, 1]} scale={0.6} body="drop" bun={0.3} expr={on(f, w('gods')) ? 'smug' : 'happy'} />
      </Shot>
    ),
  },
  {
    id: 'r7',
    section: 'Act 2',
    vo: "Except a big part of that smell isn't you. <short pause> It's geosmin, a chemical made by bacteria living in the soil. And your nose is ridiculous at detecting it. Some people can pick it up at around five parts per trillion.",
    sfx: [{ at: 'geosmin', s: 'pop', v: 0.4 }, { at: 'five', s: 'boom', v: 0.35 }],
    shot: (f, d, w) => (
      <Shot
        mood="warm"
        cam={dolly(f, d, [0, 0.6, 9], [0.6, 0.2, 8], [0, -1.2, 0], 36)}
        label={on(f, w('five')) ? '5 PER TRILLION' : on(f, w('geosmin')) ? 'GEOSMIN' : undefined}
        sub={on(f, w('five')) ? 'what some noses can detect' : on(f, w('bacteria')) ? 'made by soil bacteria' : undefined}
        labelPos="right"
        labelSize={on(f, w('five')) ? 96 : 120}
      >
        <CutawayYard />
        <SoilSlice p={[0, 0, -1]} water={0} />
        {Array.from({ length: 8 }).map((_, i) => (
          <group key={i} scale={popAt(f, w('bacteria') + i * 3)}>
            <Bacterium3D p={[-3.5 + i, -1 - (i % 3) * 0.6, 0.7]} s={0.45} rot={i} c="#B7A45A" glow={0.3} />
          </group>
        ))}
        {on(f, w('nose')) ? <Person3D p={[3, 0, -0.5]} rotY={-0.7} c="#8A6F9E" /> : null}
        <Vee3D position={[-2.6, 0.03, 0.6]} scale={0.5} body="drop" bun={0.3} expr={on(f, w('you')) ? 'deadpan' : 'neutral'} />
      </Shot>
    ),
  },
  {
    id: 'r8',
    section: 'Act 2',
    vo: "So the smell of rain, the one in candles and poems, is largely bacteria. <short pause> Released by you. <chuckle>",
    shot: (f, d, w) => (
      <Shot mood="warm" cam={dolly(f, d, [0, 1.8, 5], [0.3, 1.7, 4], [0, 1.2, 0], 32)} label={on(f, w('bacteria')) ? 'MOSTLY BACTERIA.' : undefined} labelPos="top" labelSize={86}>
        <Floor c="#9C8468" />
        <B p={[0, 2.5, -2]} s={[14, 5, 0.2]} c="#E6D8C0" />
        <B p={[0, 0.45, -0.4]} s={[3.6, 0.9, 1.4]} c="#A9774E" />
        <Candle3D p={[-0.8, 0.9, -0.4]} />
        <Vee3D position={[0.9, 0.9, -0.2]} scale={0.55} body="drop" expr={on(f, w('Released')) ? 'deadpan' : on(f, w('bacteria')) ? 'shocked' : 'smug'} />
      </Shot>
    ),
  },
  {
    id: 'r9',
    section: 'Act 2',
    vo: "And sometimes the splash throws the bacteria too. A later MIT study found a single raindrop can launch up to several thousand of them, and some stayed alive for more than an hour. <short pause> <short pause> You've been on the ground for one second, and you've already spread germs.",
    sfx: [{ at: 'splash', s: 'splash', v: 0.5 }, { at: 'launch', s: 'whoosh', v: 0.4 }],
    shot: (f, d, w) => {
      const t = tw(f, w('launch'), w('launch', 50), 0, 1);
      return (
        <Shot
          mood="warm"
          cam={dolly(f, d, [0, 1.4, 6], [0.4, 1.6, 5], [0, 1.1, 0], 34)}
          label={on(f, w('germs')) ? 'GERMS.' : on(f, w('several')) ? 'THOUSANDS' : undefined}
          sub={on(f, w('germs')) ? undefined : on(f, w('hour')) ? 'some alive for over an hour' : on(f, w('several')) ? 'of bacteria, from one drop' : undefined}
          labelPos="left"
        >
          <DryField wet={1} />
          {on(f, w('launch'))
            ? Array.from({ length: 22 }).map((_, i) => (
                <Bacterium3D key={i} p={[(hash(i) - 0.5) * 4 * t, 0.2 + hash(i + 1) * 3 * t, (hash(i + 2) - 0.5) * 2 * t]} s={0.18} rot={i + f * 0.05} glow={0.3} />
              ))
            : null}
          <Vee3D position={[0, 0, 0]} scale={0.7} body="drop" bun={0.85} squash={0.9} expr={on(f, w('germs')) ? 'deadpan' : on(f, w('launch')) ? 'shocked' : 'neutral'} />
        </Shot>
      );
    },
  },

  /* ================= TWIST ================= */
  {
    id: 't1',
    section: 'Twist',
    vo: "Now you soak in. <short pause> And from here, your future runs on very different clocks.",
    sfx: [{ at: 'soak', s: 'slide', v: 0.4 }, { at: 'clocks', s: 'tick', v: 0.5 }],
    shot: (f, d, w) => (
      <Shot mood="warm" cam={dolly(f, d, [0, 0.5, 9], [0, -0.3, 8], [0, -1.2, 0], 36)} label={on(f, w('clocks')) ? 'DIFFERENT CLOCKS' : undefined} labelPos="top" labelSize={80}>
        <CutawayYard c="#7A5E45" dry={false} />
        <SoilSlice p={[0, 0, -1]} />
        <Vee3D position={[0, tw(f, w('soak'), w('soak', 40), 0.1, -1.6), 0.8]} scale={0.5} body="drop" bun={0.4} expr={on(f, w('clocks')) ? 'thinking' : 'neutral'} />
        {[-3, 3].map((x, i) => (
          <group key={x} scale={popAt(f, w('clocks') + i * 5)}>
            <Clock3D p={[x, 1.8, 0]} s={0.9} speed={0.05 + i * 0.1} />
          </group>
        ))}
      </Shot>
    ),
  },
  {
    id: 't2',
    section: 'Twist',
    vo: "A plant could pull you up and breathe you back out within days. A river could carry you to the sea. <short pause> Or you could sink deep underground, where groundwater can sit for ten thousand years.",
    sfx: [{ at: 'plant', s: 'pop', v: 0.35 }, { at: 'river', s: 'waves', v: 0.35 }, { at: 'underground', s: 'rumble', v: 0.4 }],
    shot: (f, d, w) => {
      const under = on(f, w('underground'));
      return (
        <Shot
          mood="day"
          cam={under ? dolly(f, d, [0, -0.5, 10], [0, -2, 9], [0, -3.5, 0], 38) : dolly(f, d, [-6, 3, 12], [-2, 3, 11], [0, 0.6, 0], 38)}
          label={on(f, w('ten')) ? '10,000 YEARS' : on(f, w('sea')) ? 'TO THE SEA' : on(f, w('days')) ? 'DAYS' : undefined}
          labelPos="right"
        >
          <Floor c={K.grass} size={200} />
          <SoilSlice p={[0, 0, -1]} />
          <group scale={popAt(f, w('plant'))}><Plant3D p={[-3, 0, 0]} s={1.4} /></group>
          {on(f, w('breathe')) ? <Vapor3D p={[-3, 1.4, 0]} n={14} w={1} h={2} speed={0.015} /> : null}
          {on(f, w('river')) ? <River3D p={[0, 0, 2.2]} /> : null}
          <Vee3D position={under ? [2, -4.2, 0.9] : [2.4, 0.03, 0.2]} scale={0.5} body="drop" bun={0.3} expr={on(f, w('ten')) ? 'shocked' : 'thinking'} />
        </Shot>
      );
    },
  },
  {
    id: 't3',
    section: 'Twist',
    vo: "In the sky, water lasts about nine days on average. <short pause> In the ocean, around three thousand years.",
    sfx: [{ at: 'nine', s: 'pop', v: 0.4 }, { at: 'three', s: 'boom', v: 0.45 }],
    shot: (f, d, w) => (
      <Shot mood="night" cam={dolly(f, d, [0, 3, 13], [0, 3, 11.5], [0, 2.4, 0], 36)} fogNear={10} fogFar={28}>
        <VoidFloor />
        <Sign p={[-1.8, 0.3, 1.25]} w={2.6} h={0.5} text="SKY: ~9 DAYS" bg="#17181C" fg={K.cream} glow={0.6} />
        <Sign p={[1.8, 0.3, 1.25]} w={2.6} h={0.5} text="OCEAN: ~3,000 YEARS" bg="#17181C" fg={K.cream} glow={0.6} />
        <Bar3D p={[-1.8, 0, 0]} h={on(f, w('nine')) ? 0.2 * pop(f, w('nine')) : 0.01} c="#BFD7E6" w={1.8} />
        <Bar3D p={[1.8, 0, 0]} h={tw(f, w('three'), w('three', 40), 0.01, 5.5)} c="#2F6F93" w={1.8} />
      </Shot>
    ),
  },
  {
    id: 't4',
    section: 'Twist',
    vo: "But here's the real question. <short pause> <short pause> How old are you?",
    tail: 0.8,
    sfx: [{ at: 0, s: 'drone', v: 0.45 }],
    shot: (f, d, w) => (
      <Shot mood="night" cam={dolly(f, d, [0, 1.45, 3.4], [0, 1.45, 2.5], [0, 1.25, 0], 30)} label={on(f, w('How')) ? 'HOW OLD ARE YOU?' : undefined} labelPos="top" labelSize={90} fogNear={4} fogFar={14}>
        <VoidFloor />
        <Vee3D body="drop" expr={on(f, w('How')) ? 'scared' : 'thinking'} look={[0.4, 0.4]} />
      </Shot>
    ),
  },
  {
    id: 't5',
    section: 'Twist',
    vo: "You feel new. You were born in a cloud about an hour ago. <short pause> But that was just your shape. The water inside you has done this before. <short pause> Over, and over, and over.",
    sfx: [{ at: 'Over', s: 'whoosh', v: 0.35 }, { at: 'over@2', s: 'whoosh', v: 0.35 }, { at: 'over@3', s: 'whoosh', v: 0.35 }],
    shot: (f, d, w) => {
      const speed = on(f, w('over@3')) ? 0.16 : on(f, w('over@2')) ? 0.1 : on(f, w('Over')) ? 0.06 : 0.015;
      const start = w('Over');
      const a = on(f, start) ? (f - start) * speed : f * 0.015;
      return (
        <Shot mood="day" cam={dolly(f, d, [0, 4, 16], [0, 4, 14], [0, 3, 0], 40)} fogNear={20} fogFar={60}>
          <Ocean3D />
          <BigCloud p={[0, 8, -6]} s={0.9} />
          {on(f, w('water')) ? (
            <group>
              {Array.from({ length: 30 }).map((_, i) => {
                const u = (i / 30) * Math.PI * 2;
                return <Ball key={i} p={[Math.cos(u) * 5, 4 + Math.sin(u) * 3.6, -2]} r={0.06} c="#FFFFFF" e={0.6} />;
              })}
            </group>
          ) : null}
          <Vee3D position={[Math.cos(a) * 5, 4 + Math.sin(a) * 3.6 - 0.6, -2]} scale={0.6} body="drop" expr={on(f, w('Over')) ? 'shocked' : on(f, w('shape')) ? 'thinking' : 'happy'} />
        </Shot>
      );
    },
  },
  {
    id: 't6',
    section: 'Twist',
    vo: "In two thousand fourteen, astronomers at the University of Michigan modeled how water formed while our solar system was being built. They focused on heavy water, water made with a rare, heavier kind of hydrogen.",
    sfx: [{ at: 0, s: 'drone', v: 0.35 }, { at: 'heavy', s: 'shimmer', v: 0.4 }],
    shot: (f, d, w) => (
      <Shot
        mood="night"
        cam={dolly(f, d, [0, 3, 14], [2, 2.5, 11], [0, 0, 0], 38)}
        label={on(f, w('heavy')) ? 'HEAVY WATER' : '2014'}
        sub={on(f, w('heavy')) ? 'one hydrogen is heavier' : on(f, w('Michigan')) ? 'University of Michigan' : undefined}
        labelPos="left"
        labelOpacity={ramp(f, w('two'))}
        fogNear={30}
        fogFar={90}
      >
        <Stars />
        <Sun3D p={[0, 0, 0]} s={0.7} />
        <Disk3D />
        <group scale={popAt(f, w('heavy'))}><H2O p={[3, 2, 4]} s={2} heavy rot={Math.sin(f / 30) * 0.3} /></group>
      </Shot>
    ),
  },
  {
    id: 't7',
    section: 'Twist',
    vo: "Earth's oceans have too much of it. More than the young solar system could have made on its own. That kind of water forms somewhere very cold, only a few tens of degrees above absolute zero.",
    sfx: [{ at: 'cold', s: 'freeze', v: 0.45 }],
    shot: (f, d, w) => (
      <Shot
        mood="night"
        cam={on(f, w('cold')) ? dolly(f, d, [0, 2, 18], [0, 2, 14], [0, 0, 0], 40) : dolly(f, d, [0, 1, 7], [1, 1, 6], [0, 0, 0], 34)}
        label={on(f, w('absolute')) ? 'NEAR ABSOLUTE ZERO' : on(f, w('too')) ? 'TOO MUCH.' : undefined}
        labelPos="left"
        labelSize={on(f, w('absolute')) ? 84 : 120}
        fogNear={30}
        fogFar={90}
      >
        <Stars />
        {on(f, w('cold')) ? <MolecularCloud s={1.4} /> : <Earth3D p={[0, 0, 0]} s={1.8} />}
        {!on(f, w('cold'))
          ? Array.from({ length: 6 }).map((_, i) => (
              <group key={i} scale={popAt(f, w('too') + i * 3)}>
                <H2O p={[Math.cos(i) * 3, Math.sin(i) * 2, 1]} s={0.6} heavy rot={i} />
              </group>
            ))
          : null}
      </Shot>
    ),
  },
  {
    id: 't8',
    section: 'Twist',
    vo: "Their conclusion. <short pause> <short pause> Somewhere between thirty and fifty percent of the water on Earth formed in the cold cloud of gas and ice the Sun was born from. <short pause> Before the Sun even existed. <gasp>",
    sfx: [{ at: 'thirty', s: 'boom', v: 0.5 }, { at: 'Before', s: 'riser', v: 0.3, shift: -30 }, { at: 'existed', s: 'boom', v: 0.65 }],
    shot: (f, d, w) => {
      const col = tw(f, w('born'), w('existed'), 0, 1);
      return (
        <Shot
          mood="night"
          cam={dolly(f, d, [0, 2, 20], [0, 1.5, 15], [0, 0, 0], 40)}
          label={on(f, w('thirty')) ? '30 TO 50%' : undefined}
          sub={on(f, w('Before')) ? 'formed before the Sun existed' : on(f, w('thirty')) ? "of Earth's water" : undefined}
          labelPos="left"
          shake={on(f, w('existed')) ? 0.5 : 0}
          flash={on(f, w('existed')) && !on(f, w('existed', 6)) ? 0.6 : 0}
          fogNear={30}
          fogFar={90}
        >
          <Stars />
          <MolecularCloud s={1.4} collapse={col} />
          {on(f, w('existed')) ? <Sun3D p={[0, 0, 0]} s={pop(f, w('existed')) * 1.2} /> : null}
          {Array.from({ length: 10 }).map((_, i) => (
            <group key={i} scale={popAt(f, w('water') + i * 2)}>
              <H2O p={[(hash(i) - 0.5) * 12, (hash(i + 1) - 0.5) * 6, 3 + hash(i + 2) * 3]} s={0.5} rot={f * 0.01 + i} />
            </group>
          ))}
        </Shot>
      );
    },
  },
  {
    id: 't9',
    section: 'Twist',
    vo: "Which means there's a real chance that you are older than the Sun. <short pause> Older than the Earth. <short pause> <short pause> Older than the ground you just hit.",
    sfx: [{ at: 'Sun', s: 'boom', v: 0.45 }, { at: 'Earth', s: 'boom', v: 0.4 }, { at: 'ground', s: 'splash', v: 0.4 }],
    shot: (f, d, w) => {
      const lab = on(f, w('ground')) ? 'THE GROUND.' : on(f, w('Earth')) ? 'THE EARTH.' : on(f, w('Sun')) ? 'OLDER THAN THE SUN.' : undefined;
      return (
        <Shot mood="night" cam={dolly(f, d, [0, 1.5, 6], [0, 1.45, 4.4], [0, 1.2, 0], 32)} label={lab} labelPos="top" labelSize={on(f, w('Sun')) && !on(f, w('Earth')) ? 84 : 110} fogNear={30} fogFar={90}>
          <Stars />
          {on(f, w('Sun')) && !on(f, w('Earth')) ? <Sun3D p={[-4, 2.5, -8]} s={2.2} /> : null}
          {on(f, w('Earth')) && !on(f, w('ground')) ? <Earth3D p={[-3.5, 2, -6]} s={2} /> : null}
          {on(f, w('ground')) ? <DryField wet={1} /> : null}
          <Vee3D body="drop" expr={on(f, w('ground')) ? 'deadpan' : on(f, w('Sun')) ? 'shocked' : 'thinking'} look={[-0.6, 0.4]} />
        </Shot>
      );
    },
  },
  {
    id: 't10',
    section: 'Twist',
    vo: "It's a model, not a time machine. Scientists still debate exactly how Earth got its water. <short pause> But that heavy water fingerprint has to come from somewhere, and an ancient, freezing cloud in space is the best explanation they have.",
    shot: (f, d) => (
      <Shot mood="night" cam={dolly(f, d, [0, 0, 6.4], [0, 0, 5.6], [0, 0, 0], 34)}>
        <Card3D
          p={[0, 0, 0]}
          title="The fine print"
          lines={['It is a model, not a direct measurement', 'How Earth got its water is still debated', 'Best fit: ice from the Sun\'s birth cloud']}
        />
      </Shot>
    ),
  },
  {
    id: 't11',
    section: 'Twist',
    vo: "And it goes deeper. <short pause> The hydrogen in you was made in the Big Bang. The oxygen was forged inside stars. <short pause> <short pause> You've been here for basically the whole story.",
    sfx: [{ at: 'Bang', s: 'boom', v: 0.6 }, { at: 'stars', s: 'shimmer', v: 0.45 }],
    shot: (f, d, w) => {
      const bang = w('Bang');
      return (
        <Shot
          mood="night"
          cam={dolly(f, d, [0, 1.5, 7], [0, 1.5, 5], [0, 1.2, 0], 34)}
          label={on(f, w('story')) ? 'THE WHOLE STORY.' : on(f, w('stars')) ? 'OXYGEN: STARS' : on(f, bang) ? 'HYDROGEN: BIG BANG' : undefined}
          labelPos="top"
          labelSize={84}
          flash={on(f, bang) && !on(f, bang + 8) ? 0.9 - (f - bang) * 0.1 : 0}
          fogNear={30}
          fogFar={90}
        >
          {on(f, w('stars')) ? <Stars n={300} /> : null}
          {on(f, bang) && !on(f, w('oxygen')) ? <Burst p={[0, 1.5, -6]} t={tw(f, bang, bang + 30, 0, 0.99)} n={40} dist={14} r={0.2} c="#FFE6A6" /> : null}
          {on(f, w('forged')) ? <Sun3D p={[3.5, 2.5, -6]} s={1.2} /> : null}
          <Vee3D body="drop" expr={on(f, w('story')) ? 'happy' : on(f, bang) ? 'shocked' : 'thinking'} />
        </Shot>
      );
    },
  },

  /* ================= ENDING ================= */
  {
    id: 'e1',
    section: 'Ending',
    vo: "So think about it. <short pause> You rode a speck of salt into the sky. You became snow. You got torn in half. You fell for minutes, and launched a cloud of bacteria on impact.",
    shot: (f, d) => {
      const x = tw(f, 0, d, -6, 6);
      return (
        <Shot mood="night" cam={{ pos: [x, 2.4, 10], target: [x, 1.2, 0], fov: 38 }} fogNear={10} fogFar={26}>
          <VoidFloor />
          <SaltCrystal p={[-7, 1.4, 0]} s={1.3} rot={f * 0.01} />
          <Snowflake3D p={[-3.5, 1.6, 0]} s={0.9} spin={f * 0.01} />
          <Burst p={[0, 1.4, 0]} t={0.5} n={6} dist={1.2} r={0.25} />
          <SpeedLines p={[3.5, 1.2, 0]} n={14} spread={1.5} speed={0.2} />
          <Bacterium3D p={[7, 1.4, 0]} s={1.1} glow={0.3} />
          <Vee3D position={[x + 0.5, 0, 3.2]} rotY={Math.PI / 2} scale={0.6} body="drop" expr="neutral" walk={1} />
        </Shot>
      );
    },
  },
  {
    id: 'e2',
    section: 'Ending',
    vo: "And none of it was new. <short pause> <short pause> You've been rain over seas that don't exist anymore. <short pause> Snow on mountains that wore away a long time ago.",
    sfx: [{ at: 0, s: 'rain', v: 0.175 }],
    shot: (f, d, w) => (
      <Shot mood="cool" cam={dolly(f, d, [0, 3, 16], [0, 3.2, 13], [0, 3, -6], 38)} fogNear={12} fogFar={50}>
        {on(f, w('Snow')) ? <Floor c="#E9EEF2" size={200} /> : <Ocean3D c={on(f, w('seas')) ? '#2A5B78' : '#2F6F93'} />}
        <Mountains o={on(f, w('wore')) ? tw(f, w('wore'), d, 1, 0.25) : 1} />
        {on(f, w('Snow'))
          ? Array.from({ length: 30 }).map((_, i) => (
              <Snowflake3D key={i} p={[(hash(i) - 0.5) * 20, 10 - ((hash(i + 1) * 10 + f * 0.04) % 10), -4 - hash(i + 2) * 8]} s={0.15} spin={f * 0.02 + i} />
            ))
          : <RainField p={[0, 4, -4]} n={70} speed={0.2} spread={20} size={0.07} />}
        <Vee3D position={[0, 4.5 + bobY(f), 2]} scale={0.6} body="drop" tint={on(f, w('Snow')) ? '#DDF3FF' : undefined} expr={on(f, w('wore')) ? 'thinking' : 'neutral'} />
      </Shot>
    ),
  },
  {
    id: 'e3',
    section: 'Ending',
    vo: "The water in your glass this morning has fallen out of the sky more times than anyone could ever count.",
    shot: (f, d, w) => (
      <Shot mood="warm" cam={dolly(f, d, [0.4, 1.7, 4], [0.1, 1.6, 3.2], [0, 1.3, 0], 32)}>
        <Floor c="#9C8468" />
        <B p={[0, 2.5, -2]} s={[14, 5, 0.2]} c="#E6D8C0" />
        <B p={[0, 0.5, -0.4]} s={[3.6, 1, 1.4]} c="#A9774E" />
        <Glass3D p={[0, 1, -0.4]} s={0.9} />
        <Vee3D position={[0, 1.15, -0.4]} scale={0.26} body="drop" expr={on(f, w('count')) ? 'happy' : 'neutral'} />
      </Shot>
    ),
  },
  {
    id: 'e4',
    section: 'Ending',
    vo: "And somewhere above you, right now, <short pause> a speck of salt is drifting up into a cloud. <short pause> <short pause> Something very, very old is about to fall on you again.",
    tail: 1,
    sfx: [{ at: 'salt', s: 'shimmer', v: 0.35 }, { at: 'again', s: 'drip', v: 0.6 }],
    shot: (f, d, w) => {
      const down = on(f, w('Something'));
      return (
        <Shot
          mood="day"
          cam={down ? dolly(f, d, [0, 3, 9], [0, 2, 7], [0, 1.4, 0], 36) : { pos: [0, 6, 10], target: [0, 8, 0], fov: 38 }}
          fogNear={20}
          fogFar={60}
        >
          <Floor c={K.grass} size={200} />
          <BigCloud p={[0, 11, -6]} s={1.2} />
          {!down ? (
            <>
              <SaltCrystal p={[0, tw(f, w('salt'), w('cloud'), 5, 8.5), -2]} s={0.6} rot={f * 0.02} />
              <Vapor3D p={[0, 4, -2]} n={20} w={2} h={4} speed={0.01} />
            </>
          ) : (
            <>
              <Person3D p={[0, 0, 0]} rotY={0.2} c="#6E86A3" />
              <Ball p={[0.1, tw(f, w('fall'), w('again', 4), 9, 2.4), 0.2]} r={0.1} />
            </>
          )}
        </Shot>
      );
    },
  },
  {
    id: 'end',
    section: 'Ending',
    vo: endScreenVO('a raindrop'),
    tail: 20,
    shot: (f, d) => <EndScreenShot f={f} d={d} subscribe /* keeps Ep 2 as published */ />,
  },
];

