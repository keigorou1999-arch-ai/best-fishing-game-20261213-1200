// Layout and tuning in one place. The scene is a cross-section of a frozen lake: sky on top, the
// snow and ice the angler sits on, then the water column under the hole down to the lake bed.
// Horizontal positions in the world are metres from the hole; depths are metres below the ice.

/** The canvas is drawn at this size and scaled to the window. */
export const VIEW = { width: 1280, height: 720 };

/** Fixed simulation step, seconds. */
export const STEP = 1 / 60;

/** Screen rows of the cross-section. */
export const ROWS = {
  snowTop: 252, // the top of the snow the angler sits on
  iceTop: 278, // snow ends, clear ice begins
  waterTop: 312, // the underside of the ice: depth 0
  bedMargin: 22, // room kept under the deepest point of the bed
};

/** Where the hole is, and how many pixels a metre is across. */
export const HOLE_X = 520;
export const PX_PER_M_ACROSS = 64;
/** Fish further than this from the hole swim out of the view and may be dropped. */
export const VIEW_HALF_M = 10.5;

/** The day: minutes after midnight. One real second is CLOCK_RATE game minutes. */
export const DAY_START = 6 * 60 + 30;
export const DAY_END = 19 * 60 + 30;
export const CLOCK_RATE = 2.4;
export const SEASON_DAYS = 5;

/** Walking to another spot and drilling it: game minutes, with the hand auger and the power auger. */
export const MOVE_MINUTES = 30;
export const MOVE_MINUTES_POWER = 10;

/** The rig. */
export const RIG = {
  rodLiftMetres: 0.55, // how far the rod tip lifts the lure at full lift
  reelSpeed: 0.95, // metres a second of line wound in while the handle turns
  pauseStill: 0.05, // rod-tip speed (lift units a second) under which the lure counts as still
};

/** The fight. Tension is in line-strength units: 1.0 is what the line holds before it starts to give. */
export const FIGHT = {
  reelLoad: 0.25, // tension the reel itself adds while winding
  reelRunFactor: 1.25, // winding against a running fish multiplies its pull
  rodGive: 0.55, // with the handle still, the rod and the drag pass on this much of a run
  strainRate: 2.2, // strain gained a second per unit of tension over 1.0
  slackLimit: 2.1, // seconds of slack line before a barbless hook falls out
  slackTension: 0.14,
  landDepth: 0.25,
};

export const BEST_KEY = 'hollow-pine-best-day';
