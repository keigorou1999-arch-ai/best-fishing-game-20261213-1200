// The rod, line and lure under the hole. Line goes out while the bail is open and the lure sinks
// at its own rate; the reel winds it back; the rod tip lifts and drops the lure (jigging). Jigging
// makes flash that draws fish in; a still lure after a jig is what most fish bite.

import { RIG } from './config.js';

export function createRig() {
  return { lineOut: 0, lift: 0.3, liftVel: 0, flash: 0, still: 0, onBed: false, lureDepth: 0, swing: 0, dropping: false, reeling: false };
}

/**
 * Moves the rig one step. `wantLift` is the rod tip the player holds (0..1), `drop` and `reel` the
 * held controls; `bed` is the depth under the hole, `sink` the lure's sink speed and `flashPower`
 * how much a jig of this lure flashes.
 */
export function stepRig(rig, dt, { wantLift, drop, reel, bed, sink, flashPower }) {
  const prev = rig.lift;
  rig.lift += (wantLift - rig.lift) * Math.min(1, dt * 14);
  rig.liftVel = (rig.lift - prev) / dt;

  rig.dropping = drop && !reel;
  rig.reeling = reel;
  if (rig.dropping) rig.lineOut += sink * dt;
  if (reel) rig.lineOut = Math.max(0, rig.lineOut - RIG.reelSpeed * dt);

  const lifted = rig.lift * RIG.rodLiftMetres;
  const floor = bed - 0.04;
  if (rig.lineOut - lifted > floor) rig.lineOut = floor + lifted;
  rig.lureDepth = Math.max(0, rig.lineOut - lifted);
  rig.onBed = rig.lureDepth >= floor - 0.01 && rig.lineOut > 0.2;

  // Flash: what a fish a few metres off notices. A sharp lift flashes more than a slow one.
  const motion = Math.abs(rig.liftVel) + (rig.dropping ? sink * 0.8 : 0);
  rig.flash += (Math.min(2, motion * flashPower) - rig.flash) * Math.min(1, dt * (motion > rig.flash ? 6 : 0.9));

  const moving = Math.abs(rig.liftVel) > RIG.pauseStill || rig.dropping || reel;
  rig.still = moving ? 0 : rig.still + dt;
  // The lure's own swing after it moves: a spoon flutters for a moment after each drop of the tip.
  rig.swing = rig.swing * Math.pow(0.08, dt) + Math.max(0, -rig.liftVel) * dt * 2.5;
}

/** Sweeps the rod up for a hook-set: the lure jumps and flashes. */
export function sweepRig(rig) {
  rig.lineOut = Math.max(0, rig.lineOut - 0.35);
  rig.flash = Math.max(rig.flash, 1.2);
  rig.still = 0;
}
