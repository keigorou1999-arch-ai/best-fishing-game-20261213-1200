// One season on the ice: the state of the day and the rules that tie the rig, the school, the bite,
// the fight and the catch log together. Input comes in as held controls and one-shot actions;
// what happened goes out as `events` (for sound) and a caption the angler "says".

import { CLOCK_RATE, DAY_END, DAY_START, MOVE_MINUTES, MOVE_MINUTES_POWER, SEASON_DAYS } from './config.js';
import { SPECIES, lengthCm, priceOf } from './species.js';
import { SPOTS, bedAt } from './lake.js';
import { LINES, LURES, SHOP_ITEMS, nextOwned, sinkSpeed, startingKit } from './gear.js';
import { daylight } from './clock.js';
import { createRig, stepRig, sweepRig } from './rig.js';
import { biter, createSchool, scatter, stepSchool } from './school.js';
import { judgeSet } from './bite.js';
import { createFight, stepFight } from './fight.js';

/** Seconds the landing takes: out of the hole, onto the scale, onto the snow. */
export const LANDING_SECONDS = 2.8;

export function createSession(random) {
  return {
    random,
    day: 1,
    minute: DAY_START,
    dayEnd: DAY_END,
    spot: 'flats',
    kit: startingKit(),
    money: 0,
    today: [],
    days: [],
    notes: new Set(),
    rig: createRig(),
    school: createSchool(),
    fight: null,
    landing: null,
    moving: null,
    sweep: 0,
    caption: null,
    events: [],
    stats: { bites: 0, hooked: 0, early: 0, late: 0, snapped: 0, thrown: 0 },
    over: false,
  };
}

export function say(session, text, seconds = 3.2) {
  session.caption = { text, t: seconds };
}

export const hourOf = (session) => session.minute / 60;
export const bedHere = (session) => bedAt(session.spot, 0);

/** The day's catch in numbers. */
export function dayTotals(entries) {
  const kg = entries.reduce((s, e) => s + e.kg, 0);
  const dollars = entries.reduce((s, e) => s + e.price, 0);
  let best = null;
  for (const e of entries) if (best === null || e.price > best.price) best = e;
  return { count: entries.length, kg: Math.round(kg * 100) / 100, dollars: Math.round(dollars * 100) / 100, best };
}

/** The rod sweep: sets the hook on a bite in its window, or pulls the bait away from one too soon. */
export function setHook(session) {
  if (session.fight || session.landing || session.moving) return;
  session.sweep = 1;
  const fish = biter(session.school);
  sweepRig(session.rig);
  session.events.push('sweep');
  if (fish === null) return;
  const s = SPECIES[fish.id];
  const verdict = judgeSet(fish.bite);
  if (verdict === 'good' && session.random.chance(0.93)) {
    fish.state = 'hooked';
    session.fight = createFight(fish, session.rig.lureDepth, (x) => bedAt(session.spot, x), session.random);
    session.stats.hooked += 1;
    session.events.push('hooked');
    say(session, `Fish on! ${s.name === 'Northern pike' || s.name === 'Lake trout' ? 'Heavy. ' : ''}Let it run, wind when it tires.`, 3.5);
  } else {
    fish.state = 'leave';
    fish.cooldown = 14;
    fish.bite = null;
    if (verdict === 'early') session.stats.early += 1;
    else session.stats.late += 1;
    say(session, verdict === 'early' ? `Too early: the ${s.name.toLowerCase()} only tasted it.` : `Missed it: the ${s.name.toLowerCase()} spat the hook.`);
    scatter(session.school, session.rig, 1.2);
  }
}

/** Walk to `spotId` and drill a fresh hole there; costs clock time. */
export function moveTo(session, spotId) {
  if (session.fight || session.landing || spotId === session.spot) return false;
  const cost = session.kit.auger ? MOVE_MINUTES_POWER : MOVE_MINUTES;
  session.moving = { to: spotId, t: 0, cost };
  session.events.push('auger');
  return true;
}

/** Swap to the next owned lure or line; only with the lure wound up to the hole. */
export function cycleGear(session, which) {
  const kit = session.kit;
  if (session.rig.lineOut > 0.4 || session.fight || session.landing) {
    say(session, 'Wind the lure up to the hole first.', 2.2);
    return;
  }
  if (which === 'lure') kit.lure = nextOwned(kit, LURES, kit.lure);
  else kit.line = nextOwned(kit, LINES, kit.line);
  say(session, `Tied on: ${which === 'lure' ? LURES[kit.lure].name : LINES[kit.line].name}.`, 2.2);
}

function recordCatch(session, f) {
  const s = SPECIES[f.id];
  const entry = {
    id: f.id,
    kg: f.kg,
    cm: lengthCm(f.id, f.kg),
    price: priceOf(f.id, f.kg),
    minute: Math.floor(session.minute),
    spot: session.spot,
    depth: Math.round(f.hookDepth * 10) / 10,
    lure: session.kit.lure,
    line: session.kit.line,
    first: !session.notes.has(f.id),
  };
  session.today.push(entry);
  session.notes.add(f.id);
  say(session, `${s.name}, ${entry.kg.toFixed(2)} kg, ${entry.cm} cm: $${entry.price.toFixed(2)}${entry.first ? ' (new in the notebook)' : ''}`, 4);
}

/**
 * One step. `held` is { lift 0..1, drop, reel, wind } (wind: the reel handle during a fight).
 * Returns 'dayover' when the day ends.
 */
export function stepSession(session, held, dt) {
  const r = session.random;
  session.events.length = 0;
  if (session.caption) {
    session.caption.t -= dt;
    if (session.caption.t <= 0) session.caption = null;
  }
  session.sweep = Math.max(0, session.sweep - dt * 3.5);

  if (session.moving) {
    const m = session.moving;
    m.t += dt;
    if (m.t >= 1.6) {
      session.minute += m.cost;
      session.spot = m.to;
      session.rig = createRig();
      session.school = createSchool();
      session.moving = null;
      say(session, `New hole at ${SPOTS[session.spot].name}: ${bedHere(session).toFixed(1)} m of water (${m.cost} min).`, 3.5);
    }
    return null;
  }

  session.minute += CLOCK_RATE * dt;
  const hour = hourOf(session);
  const light = daylight(hour);
  const bed = bedHere(session);
  const busy = session.fight !== null || session.landing !== null;

  stepRig(session.rig, dt, {
    wantLift: session.fight ? 0.55 + 0.4 * Math.min(1, session.fight.tension) : held.lift,
    drop: held.drop && !busy,
    reel: held.reel && !busy,
    bed,
    sink: sinkSpeed(session.kit),
    flashPower: LURES[session.kit.lure].flash,
  });

  const events = stepSchool(session.school, { spotId: session.spot, hour, light, rig: session.rig, kit: session.kit, random: r, busy }, dt);
  for (const e of events) {
    if (e.type === 'bite') {
      session.stats.bites += 1;
      session.events.push('bite');
    } else if (e.type === 'drop') {
      session.stats.late += 1;
      say(session, `Late: the ${SPECIES[e.fish.id].name.toLowerCase()} let go.`, 2.6);
    } else if (e.type === 'spook') {
      say(session, `Jigged too hard: a ${SPECIES[e.fish.id].name.toLowerCase()} spooked.`, 2.6);
    }
  }

  const f = session.fight;
  if (f) {
    f.hookDepth = f.hookDepth ?? session.rig.lureDepth;
    const happened = stepFight(f, held.wind, session.kit.line, dt, r);
    if (happened === 'run') session.events.push('run');
    session.rig.lineOut = f.depth + session.rig.lift * 0.55;
    session.rig.lureDepth = f.depth;
    if (f.result === 'landed') {
      session.landing = { fight: f, t: 0 };
      session.fight = null;
      session.events.push('splash');
    } else if (f.result === 'snap') {
      session.stats.snapped += 1;
      session.events.push('snap');
      const lost = session.kit.lure;
      session.fight = null;
      session.rig = createRig();
      if (lost !== 'teardrop') {
        session.kit.owned.delete(lost);
        session.kit.lure = 'teardrop';
        say(session, `Snapped! ${LINES[session.kit.line].short} could not hold it. The ${LURES[lost].short.toLowerCase()} is gone.`, 4);
      } else say(session, `Snapped! ${LINES[session.kit.line].short} could not hold it. Tied on a new teardrop jig.`, 4);
    } else if (f.result === 'thrown') {
      session.stats.thrown += 1;
      session.fight = null;
      session.rig.lineOut = Math.max(0, f.depth);
      say(session, 'Slack line: it threw the barbless hook.', 3);
      session.events.push('thrown');
    }
  }

  if (session.landing) {
    session.landing.t += dt;
    if (session.landing.t >= LANDING_SECONDS) {
      recordCatch(session, session.landing.fight);
      session.landing = null;
      session.rig = createRig();
      session.events.push('land');
    }
  }

  if (session.minute >= session.dayEnd && !session.fight && !session.landing) return 'dayover';
  return null;
}

/** Ends the day: sells the catch at the shack and files the day in the season. */
export function closeDay(session) {
  const totals = dayTotals(session.today);
  session.money = Math.round((session.money + totals.dollars) * 100) / 100;
  session.days.push({ day: session.day, entries: session.today.slice(), totals });
  return totals;
}

/** Buys a shack item if there is money for it; returns a line saying what happened. */
export function buy(session, itemId) {
  const item = SHOP_ITEMS.find((i) => i.id === itemId);
  const kit = session.kit;
  if (!item) return '';
  const have = item.kind === 'upgrade' ? kit[item.id] : item.kind === 'daily' ? kit.thermos : kit.owned.has(item.id);
  if (have) return `You already have the ${item.name.toLowerCase()}.`;
  if (session.money < item.price) return `$${item.price} for the ${item.name.toLowerCase()}: you have $${session.money.toFixed(2)}.`;
  session.money = Math.round((session.money - item.price) * 100) / 100;
  if (item.kind === 'upgrade') kit[item.id] = true;
  else if (item.kind === 'daily') kit.thermos = true;
  else {
    kit.owned.add(item.id);
    if (item.kind === 'lure') kit.lure = item.id;
    else kit.line = item.id;
  }
  return `Bought: ${item.name}.`;
}

/** Starts the next day, or ends the season after the last. */
export function nextDay(session) {
  if (session.day >= SEASON_DAYS) {
    session.over = true;
    return false;
  }
  session.day += 1;
  session.minute = DAY_START;
  session.dayEnd = DAY_END + (session.kit.thermos ? 60 : 0);
  session.kit.thermos = false;
  session.today = [];
  session.rig = createRig();
  session.school = createSchool();
  session.fight = null;
  session.landing = null;
  say(session, `Day ${session.day}. ${SPOTS[session.spot].name}, ${bedHere(session).toFixed(1)} m.`, 3);
  return true;
}
