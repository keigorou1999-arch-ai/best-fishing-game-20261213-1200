// The screenshot scenes behind ?shot=. Each builds a real session with the game's own rules and
// modules (species, bites, fights, the ledger) at a chosen moment of a day, so the frame is one the
// game draws in play: cover (a walleye on at dusk), bite (a perch loading the tip), land (a lake
// trout on the scale) and ledger (the evening at the shack).

import { DAY_START } from './config.js';
import { createRandom } from './random.js';
import { createSession, closeDay, say } from './session.js';
import { SPECIES, lengthCm, priceOf, rollWeight } from './species.js';
import { createBite, stepBite } from './bite.js';
import { createFight } from './fight.js';
import { bedAt } from './lake.js';

function entry(id, kg, minute, spot, depth, lure = 'teardrop') {
  return { id, kg, cm: lengthCm(id, kg), price: priceOf(id, kg), minute, spot, depth, lure, line: '4lb', first: false };
}

function fish(session, id, x, depth, heading, state = 'cruise') {
  // `depth` is metres above the bed for bed fish, as the school stores it.
  const fromBed = SPECIES[id].band.from === 'bed';
  const bed = bedAt(session.spot, x);
  const f = { uid: session.school.nextId++, id, kg: rollWeight(id, session.random), x, depth: fromBed ? bed - depth : depth, offset: depth, heading, speed: 0.4, state, timer: 0, cooldown: 0, phase: x * 3, bite: null };
  session.school.fish.push(f);
  return f;
}

const STAGES = {
  cover(s) {
    s.day = 3;
    s.spot = 'point';
    s.minute = 16 * 60 + 34;
    s.money = 61.4;
    s.kit.owned.add('spoon');
    s.kit.lure = 'spoon';
    s.today = [
      entry('perch', 0.31, 10 * 60 + 12, 'flats', 3.1),
      entry('perch', 0.24, 10 * 60 + 40, 'flats', 3.0),
      entry('pike', 2.84, 12 * 60 + 5, 'flats', 1.6, 'spoon'),
      entry('perch', 0.42, 15 * 60 + 18, 'point', 6.9),
      entry('walleye', 1.12, 16 * 60 + 41, 'point', 7.4, 'spoon'),
    ];
    const hooked = { id: 'walleye', kg: 2.36, x: 0.8 };
    const f = createFight(hooked, 5.6, (x) => bedAt('point', x), s.random);
    f.mode = 'run';
    f.runDir = 1;
    f.x = 1.9;
    f.tension = 0.93;
    f.strain = 0.18;
    f.time = 3.2;
    f.shake = 1;
    s.fight = f;
    s.rig.lift = 0.8;
    fish(s, 'walleye', -3.2, 0.6, 1);
    fish(s, 'perch', 4.6, 0.5, -1);
    fish(s, 'burbot', -6.2, 0.1, 1);
    return { time: 41.2 };
  },
  bite(s) {
    s.day = 1;
    s.spot = 'flats';
    s.minute = 10 * 60 + 52;
    s.today = [entry('bluegill', 0.18, 9 * 60 + 31, 'flats', 2.9), entry('perch', 0.27, 10 * 60 + 8, 'flats', 3.2)];
    s.rig.lineOut = 3.0;
    s.rig.lureDepth = 2.75;
    s.rig.lift = 0.45;
    const p = fish(s, 'perch', -0.3, 0.7, 1, 'bite');
    p.depth = 2.78;
    p.kg = 0.36;
    p.bite = createBite('tap', createRandom(3));
    // Play the bite forward to its load: the moment to set the hook.
    while (p.bite.phases[p.bite.index].label !== 'load') stepBite(p.bite, 1 / 60);
    stepBite(p.bite, 0.3);
    fish(s, 'perch', -1.8, 0.6, 1, 'approach');
    fish(s, 'bluegill', 2.6, 1.2, -1);
    fish(s, 'pike', -5.5, 1.4, 1);
    say(s, 'Tap… tap… and now it holds. That is the load.', 3);
    return { time: 12.5 };
  },
  land(s) {
    s.day = 2;
    s.spot = 'basin';
    s.minute = 11 * 60 + 24;
    s.money = 38.9;
    s.kit.owned.add('spoon');
    s.kit.lure = 'spoon';
    s.today = [entry('whitefish', 1.04, 9 * 60 + 50, 'basin', 14.8), entry('laketrout', 1.71, 10 * 60 + 33, 'basin', 9.2, 'spoon'), entry('whitefish', 0.86, 11 * 60 + 2, 'basin', 15.0)];
    const f = createFight({ id: 'laketrout', kg: 3.42, x: 0 }, 0.2, (x) => bedAt('basin', x), s.random);
    f.hookDepth = 10.4;
    s.landing = { fight: f, t: 2.4 };
    fish(s, 'whitefish', 3.1, 0.4, -1);
    fish(s, 'whitefish', -4.4, 0.2, 1);
    fish(s, 'laketrout', 6.1, 8.2, -1);
    return { time: 20 };
  },
  ledger(s) {
    s.day = 2;
    s.money = 23.5;
    s.today = [
      entry('perch', 0.33, 8 * 60 + 47, 'flats', 3.2),
      entry('perch', 0.21, 9 * 60 + 5, 'flats', 3.1),
      entry('bluegill', 0.2, 10 * 60 + 18, 'flats', 2.8),
      entry('pike', 3.12, 11 * 60 + 40, 'flats', 1.4),
      entry('perch', 0.48, 13 * 60 + 2, 'point', 6.6),
      entry('walleye', 1.86, 16 * 60 + 52, 'point', 7.6),
      entry('walleye', 0.94, 17 * 60 + 31, 'point', 7.2),
      entry('burbot', 1.38, 18 * 60 + 44, 'point', 8.0),
    ];
    s.stats = { bites: 23, hooked: 10, early: 6, late: 5, snapped: 1, thrown: 1 };
    for (const e of s.today) s.notes.add(e.id);
    const totals = closeDay(s);
    return { page: 'ledger', totals, message: 'Bought: Brass flutter spoon.', hud: false, time: 0 };
  },
  title(s) {
    s.minute = DAY_START + 70;
    return { page: 'title', hud: false, time: 3 };
  },
};

/** Builds the named scene (cover when the name is unknown) and returns { session, time, page?, ... }. */
export function stageShot(name, seed) {
  const session = createSession(createRandom(seed));
  const build = STAGES[name] ?? STAGES.cover;
  const extra = build(session);
  if (extra.page === 'ledger') {
    // The shelf as it stands after the purchase the message names.
    session.kit.owned.add('spoon');
    session.money = Math.round((session.money - 16) * 100) / 100;
  }
  return { session, hints: false, ...extra };
}
