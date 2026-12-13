// The fish around the hole. They arrive from the edges by spot and hour, cruise at the depth
// their species holds, notice the lure's flash, swim up to look, hang beside it and, if it is
// still and the right lure on a line they do not see, bite. Hard jigging next to a wary fish
// sends it off.

import { VIEW_HALF_M } from './config.js';
import { SPECIES, activity, rollWeight } from './species.js';
import { SPOTS, bedAt } from './lake.js';
import { pickWeighted } from './random.js';
import { createBite, stepBite } from './bite.js';
import { LINES, LURES } from './gear.js';

export function createSchool() {
  return { fish: [], spawnIn: 0.5, nextId: 1 };
}

/** Where in its band a new fish swims: metres above the bed, or below the ice. */
function bandOffset(id, random) {
  const band = SPECIES[id].band;
  return random.range(band.lo, band.hi);
}

/** The depth `fish` wants to hold where it is now, following the bed's shape for bed fish. */
function holdAt(fish, spotId) {
  const bed = bedAt(spotId, fish.x);
  const d = SPECIES[fish.id].band.from === 'bed' ? bed - fish.offset : fish.offset;
  return Math.min(bed - 0.08, Math.max(0.35, d));
}

/** How many fish this spot holds around the hole at this hour. */
function targetCount(spotId, hour) {
  let sum = 0;
  for (const [id, w] of Object.entries(SPOTS[spotId].fish)) sum += w * activity(id, hour);
  return Math.max(2, Math.min(8, Math.round(2 + sum * 2.6)));
}

/** Adds one fish: at the edge of the view swimming in, or (`anywhere`) fading up out of the dark water. */
function spawnFish(school, spotId, hour, random, anywhere = false) {
  const weights = {};
  for (const [id, w] of Object.entries(SPOTS[spotId].fish)) weights[id] = w * (0.25 + activity(id, hour));
  const id = pickWeighted(random, weights);
  if (id === null) return;
  const side = random.chance(0.5) ? -1 : 1;
  const x = anywhere ? side * random.range(1.5, VIEW_HALF_M - 1) : side * random.range(VIEW_HALF_M - 1.5, VIEW_HALF_M);
  const fish = {
    uid: school.nextId++,
    id,
    kg: rollWeight(id, random),
    x,
    depth: 0,
    offset: bandOffset(id, random),
    heading: -side,
    speed: random.range(0.25, 0.55),
    state: 'cruise',
    timer: 0,
    cooldown: random.range(0, 2),
    phase: random() * 6.28,
    fade: anywhere ? 0 : 1,
    bite: null,
  };
  fish.depth = holdAt(fish, spotId);
  school.fish.push(fish);
}

/** How likely `fish` is to take the lure now, per second, once it is inspecting a still lure. */
function biteRate(fish, ctx) {
  const s = SPECIES[fish.id];
  const lure = s.lures[ctx.kit.lure] ?? 0.3;
  const line = Math.min(1.35, Math.max(0.08, 1 - s.lineShy * LINES[ctx.kit.line].shy));
  const fussy = ctx.rig.onBed && !['perch', 'whitefish', 'burbot'].includes(fish.id) ? 0.4 : 1;
  const dark = LURES[ctx.kit.lure].glow > 0 && ctx.light < 0.4 ? 1.35 : 1;
  return 3.4 * lure * line * fussy * dark * (0.2 + activity(fish.id, ctx.hour));
}

/**
 * One step of the school. `ctx` holds spotId, hour, light, rig, kit, random and `busy` (a fish is
 * on or being landed: the rest only cruise). Returns the events of the step: { type: 'bite' | 'drop'
 * | 'spook', fish }.
 */
export function stepSchool(school, ctx, dt) {
  const { spotId, hour, light, rig, kit, random, busy } = ctx;
  const events = [];
  // A fresh hole starts with the fish already around it; later ones swim in or rise out of the dark.
  if (!school.stocked) {
    school.stocked = true;
    for (let i = targetCount(spotId, hour); i > 0; i -= 1) spawnFish(school, spotId, hour, random, true);
  }
  school.spawnIn -= dt;
  if (school.spawnIn <= 0) {
    school.spawnIn = random.range(1.2, 3.2);
    if (school.fish.length < targetCount(spotId, hour)) spawnFish(school, spotId, hour, random, random.chance(0.5));
  }
  const lureX = 0; // the lure hangs straight under the hole
  const glows = LURES[kit.lure].glow > 0;

  let biting = school.fish.some((f) => f.state === 'bite');
  for (const fish of school.fish) {
    const s = SPECIES[fish.id];
    fish.phase += dt * (fish.state === 'cruise' ? 2.2 : 3.6);
    fish.fade = Math.min(1, fish.fade + dt * 0.6);
    // How far off this fish sees the lure's flash: a glow jig shines in the dark, and walleye and
    // burbot eyes are made for low light.
    const sight = glows ? 0.9 + 0.6 * (1 - light) : Math.max(s.lowLight ?? 0, 0.35 + 0.65 * light);
    const lureFlash = rig.flash * sight;
    fish.cooldown = Math.max(0, fish.cooldown - dt);
    const dx = lureX - fish.x;
    const dd = rig.lureDepth - fish.depth;
    const dist = Math.hypot(dx, dd * 1.3);
    const lureIn = rig.lineOut > 0.3 && !busy;

    if (fish.state === 'cruise') {
      fish.x += fish.heading * fish.speed * dt;
      fish.depth += (holdAt(fish, spotId) + 0.12 * Math.sin(fish.phase * 0.4) - fish.depth) * dt * 0.8;
      if (Math.abs(fish.x) > VIEW_HALF_M + 0.5) {
        if (random.chance(0.45)) fish.state = 'gone';
        else fish.heading = -Math.sign(fish.x);
      }
      const reach = s.notice * (0.8 + 0.9 * Math.min(1.6, lureFlash));
      if (lureIn && fish.cooldown === 0 && dist < reach && Math.abs(dd) < 3.5 && random.chance(dt * 2.2 * (0.3 + activity(fish.id, hour)))) {
        fish.state = 'approach';
      }
    } else if (fish.state === 'approach' || fish.state === 'inspect') {
      if (!lureIn) {
        fish.state = 'cruise';
        continue;
      }
      const side = fish.x < lureX ? -1 : 1;
      const tx = lureX + side * 0.28;
      const td = rig.lureDepth + 0.05;
      const sp = fish.state === 'approach' ? 0.75 : 0.5;
      fish.x += Math.max(-sp * dt, Math.min(sp * dt, tx - fish.x));
      fish.depth += Math.max(-sp * dt, Math.min(sp * dt, td - fish.depth));
      fish.heading = -side;
      if (fish.state === 'approach' && dist < 0.42) {
        fish.state = 'inspect';
        fish.timer = 0;
      }
      if (fish.state === 'inspect') {
        fish.timer += dt;
        if (rig.flash > 0.95 && random.chance(dt * s.wary * 2.4)) {
          fish.state = 'leave';
          fish.cooldown = 18;
          events.push({ type: 'spook', fish });
        } else if (!biting && rig.still >= s.pause && random.chance(dt * biteRate(fish, ctx))) {
          biting = true;
          fish.state = 'bite';
          fish.bite = createBite(s.bite, random);
          events.push({ type: 'bite', fish });
        } else if (fish.timer > 7.5) {
          fish.state = 'leave';
          fish.cooldown = 10;
        }
      }
      if (dist > 4.5 || Math.abs(dd) > 4.5) fish.state = 'cruise';
    } else if (fish.state === 'bite') {
      fish.x += (lureX + (fish.x < lureX ? -0.12 : 0.12) - fish.x) * Math.min(1, dt * 8);
      fish.depth += (rig.lureDepth + 0.03 - fish.depth) * Math.min(1, dt * 8);
      stepBite(fish.bite, dt);
      if (fish.bite.done || rig.dropping || rig.reeling) {
        fish.bite = null;
        events.push({ type: 'drop', fish });
        if (random.chance(0.45)) {
          fish.state = 'inspect';
          fish.timer = 2;
        } else {
          fish.state = 'leave';
          fish.cooldown = 12;
        }
      }
    } else if (fish.state === 'leave') {
      const away = fish.x === 0 ? 1 : Math.sign(fish.x);
      fish.heading = away;
      fish.x += away * 1.3 * dt;
      fish.depth += (holdAt(fish, spotId) - fish.depth) * dt * 0.6;
      if (Math.abs(fish.x) > VIEW_HALF_M + 0.5) fish.state = 'gone';
      if (fish.cooldown < 6 && Math.abs(fish.x) > 4) fish.state = 'cruise';
    }
    // Nothing swims through the bed.
    fish.depth = Math.min(fish.depth, bedAt(spotId, fish.x) - 0.06);
  }
  school.fish = school.fish.filter((f) => f.state !== 'gone' && f.state !== 'hooked');
  return events;
}

/** The fish biting right now, if any. */
export function biter(school) {
  return school.fish.find((f) => f.state === 'bite') ?? null;
}

/** Scares off every fish near the lure (a hook-set on nothing, a lost fish thrashing). */
export function scatter(school, rig, radius) {
  for (const fish of school.fish) {
    if (Math.hypot(fish.x, fish.depth - rig.lureDepth) < radius && fish.state !== 'bite') {
      fish.state = 'leave';
      fish.cooldown = 8;
    }
  }
}
