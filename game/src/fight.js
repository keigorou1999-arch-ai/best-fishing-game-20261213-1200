// A hooked fish on the line. It runs (pulls hard, takes line) and tires (hangs, shakes its head)
// in turns. Winding against a run piles tension past what the line holds, and strain builds until
// it snaps; leaving the line slack too long lets the barbless hook fall out. Wind while it tires,
// let it run, and the fish comes up the column to the hole.

import { FIGHT, RIG } from './config.js';
import { SPECIES } from './species.js';
import { LINES } from './gear.js';

/** Starts the fight with `fish` (from the school) at the lure's depth. */
export function createFight(fish, depth, bedFn, random) {
  const s = SPECIES[fish.id];
  const power = s.power * Math.pow(0.35 + fish.kg, 0.62);
  const stamina = s.stamina * Math.sqrt(0.4 + fish.kg) * 1.6;
  return {
    id: fish.id,
    kg: fish.kg,
    power,
    stamina,
    staminaMax: stamina,
    depth,
    bedFn,
    x: fish.x * 0.5,
    mode: 'run',
    modeT: random.range(0.6, 1.2),
    runDir: random.chance(0.5) ? 1 : -1,
    tension: 0.5,
    strain: 0,
    slackT: 0,
    shake: 0,
    result: null,
    runs: 1,
    time: 0,
  };
}

/** The pull the fish makes now, before the rod and reel. */
function fishPull(f) {
  const tired = 0.45 + 0.55 * (f.stamina / f.staminaMax);
  return (f.mode === 'run' ? f.power * 1.15 : f.power * 0.25) * tired;
}

/**
 * One step. `reeling` is whether the handle is turning. Sets `f.result` to 'landed', 'snap' or
 * 'thrown' when the fight ends, and returns 'run' on the step a new run starts.
 */
export function stepFight(f, reeling, lineId, dt, random) {
  if (f.result) return null;
  f.time += dt;
  const strength = LINES[lineId].strength;
  const pull = fishPull(f);
  let tension;
  if (reeling) {
    if (f.mode === 'run') {
      tension = pull * FIGHT.reelRunFactor + FIGHT.reelLoad;
      f.depth = Math.min(f.bedFn(f.x) - 0.1, f.depth + 0.12 * dt);
    } else {
      tension = pull + FIGHT.reelLoad;
      f.depth -= RIG.reelSpeed * (1 - Math.min(0.75, pull / (strength * 1.6))) * dt;
    }
    f.stamina = Math.max(0, f.stamina - dt * (0.35 + pull));
  } else {
    if (f.mode === 'run') {
      tension = pull * FIGHT.rodGive;
      f.depth = Math.min(f.bedFn(f.x) - 0.1, f.depth + (0.35 + f.power * 0.45) * dt);
      f.stamina = Math.max(0, f.stamina - dt * pull * 0.5);
    } else {
      tension = pull * 0.4;
      f.stamina = Math.min(f.staminaMax, f.stamina + dt * 0.08);
    }
  }
  f.tension += (tension / strength - f.tension) * Math.min(1, dt * 10);

  if (f.tension > 1) f.strain += (f.tension - 1) * FIGHT.strainRate * dt;
  else f.strain = Math.max(0, f.strain - dt * 0.8);
  if (f.strain >= 1) f.result = 'snap';

  if (f.tension < FIGHT.slackTension) f.slackT += dt;
  else f.slackT = Math.max(0, f.slackT - dt * 2);
  if (f.slackT > FIGHT.slackLimit) f.result = 'thrown';

  if (f.depth <= FIGHT.landDepth) f.result = 'landed';

  // Side to side: a run pulls off at an angle, a tired fish shakes its head under the line.
  const swim = f.mode === 'run' ? f.runDir * 1.1 : Math.sin(f.time * 7) * 0.4;
  f.x = Math.max(-2.6, Math.min(2.6, f.x + swim * dt - f.x * dt * (reeling ? 0.9 : 0.2)));
  f.depth = Math.min(f.depth, f.bedFn(f.x) - 0.1);
  f.shake = f.mode === 'run' ? 1 : 0.35 + 0.35 * Math.sin(f.time * 11);

  f.modeT -= dt;
  if (f.modeT <= 0) {
    const fresh = f.stamina / f.staminaMax;
    if (f.mode === 'tire' && random.chance(0.15 + 0.8 * fresh)) {
      f.mode = 'run';
      f.modeT = random.range(0.7, 1.4 + fresh * 1.4);
      f.runDir = random.chance(0.5) ? 1 : -1;
      f.runs += 1;
      return 'run';
    }
    f.mode = 'tire';
    f.modeT = random.range(1.0, 2.4);
  }
  return null;
}
