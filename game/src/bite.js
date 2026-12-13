// How each species bites, as a short timeline of what the rod tip and the line do. The player
// reads the tip (pulled down = dip, sprung up with a sagging line = slack) and sets the hook. Each
// phase says whether a hook-set in it holds ('good') or pulls the bait away too soon ('early').

const phase = (label, dur, dip, slack, set, dipTo = dip) => ({ label, dur, dip, dipTo, slack, set });

/** Builds the phases of one bite of pattern `id`, with a little randomness in count and timing. */
const PATTERNS = {
  tap: (r) => {
    const out = [];
    const taps = 1 + Math.floor(r() * 2.2);
    for (let i = 0; i < taps; i += 1) {
      out.push(phase('tap', 0.13, 0.36, 0, 'early'));
      out.push(phase('', r.range(0.32, 0.62), 0.02, 0, 'early'));
    }
    out.push(phase('load', r.range(0.85, 1.2), 0.72, 0, 'good'));
    return out;
  },
  tick: (r) => {
    const out = [];
    const ticks = 2 + Math.floor(r() * 2);
    for (let i = 0; i < ticks; i += 1) {
      out.push(phase('tick', 0.08, 0.2, 0, 'early'));
      out.push(phase('', r.range(0.2, 0.36), 0.02, 0, 'early'));
    }
    out.push(phase('weight', r.range(0.55, 0.75), 0.46, 0, 'good'));
    return out;
  },
  lift: (r) => [phase('', r.range(0.15, 0.35), 0.08, 0, 'early'), phase('slack', r.range(0.65, 0.85), 0, 0.95, 'good')],
  soft: (r) => [phase('', r.range(0.25, 0.4), 0.05, 0, 'early'), phase('lift', r.range(0.55, 0.75), 0, 0.45, 'good')],
  thump: (r) => [phase('THUMP', 0.22, 1, 0, 'good'), phase('run', r.range(0.35, 0.5), 0.82, 0, 'good')],
  slam: (r) => [phase('SLAM', r.range(0.45, 0.6), 1, 0, 'good')],
  creep: (r) => [phase('creep', r.range(1.0, 1.5), 0.08, 0, 'early', 0.6), phase('folded', r.range(0.7, 0.95), 0.86, 0, 'good')],
};

/** A fresh bite of pattern `id`. */
export function createBite(id, random) {
  return { pattern: id, phases: PATTERNS[id](random), index: 0, t: 0, done: false };
}

/** Advances the bite by `dt`; marks it done once its last phase has passed. */
export function stepBite(bite, dt) {
  if (bite.done) return;
  bite.t += dt;
  while (!bite.done && bite.t >= bite.phases[bite.index].dur) {
    bite.t -= bite.phases[bite.index].dur;
    bite.index += 1;
    if (bite.index >= bite.phases.length) bite.done = true;
  }
}

/** What the tip and line show right now: { dip 0..1, slack 0..1, label, set }. */
export function biteSignal(bite) {
  if (bite.done) return { dip: 0, slack: 0, label: '', set: 'late' };
  const p = bite.phases[bite.index];
  const k = p.dur > 0 ? bite.t / p.dur : 1;
  const dip = p.dip + (p.dipTo - p.dip) * k;
  // A tap is sharp: up fast, down fast. A load or creep holds.
  const shaped = p.label === 'tap' || p.label === 'tick' ? dip * Math.sin(Math.PI * k) : dip;
  return { dip: shaped, slack: p.slack * Math.min(1, k * 4), label: p.label, set: p.set };
}

/** Whether a hook-set now holds: 'good', 'early' or 'late'. */
export function judgeSet(bite) {
  return biteSignal(bite).set;
}
