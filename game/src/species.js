// The seven fish of Hollow Pine Lake: where they hold, when they feed, what they take, how they
// bite, how hard they pull and what the bait shack pays for them. The bite id names a pattern in
// bite.js; `look` is what draw/fish.js paints.

/**
 * `hours`: feeding windows [from, to, level] in hours of the day; outside them the level is `base`.
 * `band`: the depth the fish holds, metres above the bed ("bed") or below the ice ("ice").
 * `lures`: how keen it is on each lure (1 is its favourite). `lineShy`: how much a heavy line puts it off.
 * `wary`: how easily hard jigging next to it spooks it. `pause`: seconds of stillness it wants before it bites.
 * `lowLight`: how well it sees a lure's flash in poor light (walleye and burbot hunt at dusk and after dark).
 */
export const SPECIES = {
  perch: {
    name: 'Yellow perch',
    latin: 'Perca flavescens',
    bite: 'tap',
    read: 'Taps once or twice, then the tip loads and stays down. Set on the load, not the taps.',
    band: { from: 'bed', lo: 0.1, hi: 1.4 },
    hours: [[8.5, 15.5, 1]],
    base: 0.35,
    lures: { teardrop: 1, spoon: 0.45, glow: 0.7 },
    lineShy: 0.3,
    wary: 0.25,
    pause: 0.5,
    notice: 2.6,
    kg: [0.12, 0.6, 0.22],
    power: 0.42,
    stamina: 1.2,
    pricePerKg: 7.5,
    look: { depth: 0.3, top: '#3f4a22', side: '#b6a548', belly: '#e8dcae', fin: '#d36a2c', tail: 'fork', pattern: 'bars' },
  },
  bluegill: {
    name: 'Bluegill',
    latin: 'Lepomis macrochirus',
    bite: 'tick',
    read: 'Tiny ticks, then a short steady weight. Set on the weight.',
    band: { from: 'bed', lo: 0.6, hi: 2.4 },
    hours: [[10, 14.5, 1]],
    base: 0.3,
    lures: { teardrop: 1, spoon: 0.15, glow: 0.5 },
    lineShy: 0.4,
    wary: 0.35,
    pause: 0.7,
    notice: 2.0,
    kg: [0.08, 0.35, 0.15],
    power: 0.36,
    stamina: 1.0,
    pricePerKg: 6,
    look: { depth: 0.5, top: '#2f4440', side: '#6f8a6a', belly: '#d9a35a', fin: '#55605a', tail: 'square', pattern: 'ear' },
  },
  walleye: {
    name: 'Walleye',
    latin: 'Sander vitreus',
    bite: 'lift',
    read: 'The tip springs up and the line goes slack as it lifts the jig. Set into the slack at once.',
    band: { from: 'bed', lo: 0.15, hi: 1.2 },
    hours: [[6.4, 8.6, 1], [16.4, 19.6, 1]],
    base: 0.18,
    lures: { teardrop: 0.45, spoon: 1, glow: 0.85 },
    lineShy: 0.25,
    wary: 0.45,
    pause: 1.1,
    notice: 3.4,
    lowLight: 0.9,
    kg: [0.6, 4.2, 1.4],
    power: 0.62,
    stamina: 2.2,
    pricePerKg: 9,
    look: { depth: 0.23, top: '#4b4a2a', side: '#a99a55', belly: '#e9e4cc', fin: '#8c8250', tail: 'fork', pattern: 'saddles', eye: 'glass' },
  },
  pike: {
    name: 'Northern pike',
    latin: 'Esox lucius',
    bite: 'thump',
    read: 'A hard thump and a run. Set straight away, then let it run before you wind.',
    band: { from: 'ice', lo: 0.6, hi: 3.0 },
    hours: [[8, 16, 1]],
    base: 0.3,
    lures: { teardrop: 0.25, spoon: 1, glow: 0.5 },
    lineShy: 0.05,
    wary: 0.1,
    pause: 0.25,
    notice: 4.2,
    kg: [1.2, 7.5, 2.6],
    power: 0.86,
    stamina: 2.6,
    pricePerKg: 4,
    look: { depth: 0.17, top: '#2c3d26', side: '#5f7a3e', belly: '#e4e2c0', fin: '#8a6a3a', tail: 'fork', pattern: 'beans', snout: 'duck' },
  },
  whitefish: {
    name: 'Lake whitefish',
    latin: 'Coregonus clupeaformis',
    bite: 'soft',
    read: 'A soft lift off the bottom; the line eases a little. Set on the lift, not later.',
    band: { from: 'bed', lo: 0.05, hi: 0.9 },
    hours: [[9.5, 15, 1]],
    base: 0.25,
    lures: { teardrop: 0.9, spoon: 0.35, glow: 0.6 },
    lineShy: 0.45,
    wary: 0.4,
    pause: 0.9,
    notice: 3.2,
    kg: [0.5, 2.4, 1.0],
    power: 0.5,
    stamina: 1.7,
    pricePerKg: 8,
    look: { depth: 0.24, top: '#56646a', side: '#b9c2c2', belly: '#eef0ec', fin: '#9aa3a0', tail: 'fork', pattern: 'plain', head: 'small' },
  },
  laketrout: {
    name: 'Lake trout',
    latin: 'Salvelinus namaycush',
    bite: 'slam',
    read: 'Slams the spoon on the drop and pulls. Set the moment the rod folds.',
    band: { from: 'ice', lo: 5, hi: 12 },
    hours: [[7, 12, 1]],
    base: 0.3,
    lures: { teardrop: 0.3, spoon: 1, glow: 0.6 },
    lineShy: 0.15,
    wary: 0.15,
    pause: 0.2,
    notice: 4.6,
    kg: [1.0, 6.0, 2.2],
    power: 0.78,
    stamina: 2.8,
    pricePerKg: 7,
    look: { depth: 0.22, top: '#3c4a4e', side: '#76858a', belly: '#e6e0d0', fin: '#c87a4a', tail: 'deepfork', pattern: 'specks' },
  },
  burbot: {
    name: 'Burbot',
    latin: 'Lota lota',
    bite: 'creep',
    read: 'A slow, heavy creep: the tip bends over little by little. Wait for it to fold, then set.',
    band: { from: 'bed', lo: 0, hi: 0.5 },
    hours: [[17.2, 24, 1], [0, 7, 1]],
    base: 0.04,
    lures: { teardrop: 0.35, spoon: 0.5, glow: 1 },
    lineShy: 0.1,
    wary: 0.1,
    pause: 1.4,
    notice: 2.2,
    lowLight: 1,
    kg: [0.6, 3.2, 1.2],
    power: 0.55,
    stamina: 2.0,
    pricePerKg: 5,
    look: { depth: 0.18, top: '#3a3424', side: '#7a6a42', belly: '#d8cfa8', fin: '#5a4e33', tail: 'round', pattern: 'mottle', barbel: true },
  },
};

export const SPECIES_ORDER = ['perch', 'bluegill', 'walleye', 'pike', 'whitefish', 'laketrout', 'burbot'];

/** How hard `id` is feeding at `hour` (0..1). */
export function activity(id, hour) {
  const s = SPECIES[id];
  let level = s.base;
  for (const [from, to, peak] of s.hours) {
    if (hour < from || hour > to) continue;
    // Ramp up over the first half hour and down over the last, so a window has edges you can feel.
    const edge = Math.min(hour - from, to - hour);
    level = Math.max(level, s.base + (peak - s.base) * Math.min(1, edge / 0.5));
  }
  return level;
}

/** A weight in kg for one fish of `id`: most near the typical size, a few big ones. */
export function rollWeight(id, random) {
  const [lo, hi, typical] = SPECIES[id].kg;
  const u = random();
  const skew = u < 0.85 ? typical * (0.6 + 0.8 * random()) : typical + (hi - typical) * Math.pow(random(), 0.7);
  return Math.round(Math.min(hi, Math.max(lo, skew)) * 100) / 100;
}

/** Length in cm from weight, the rough cube-root rule with a per-species build. */
export function lengthCm(id, kg) {
  const build = { perch: 38, bluegill: 30, walleye: 44, pike: 52, whitefish: 42, laketrout: 45, burbot: 50 }[id] ?? 40;
  return Math.round(build * Math.cbrt(kg) * 10) / 10;
}

/** What the shack pays for a fish, dollars. */
export function priceOf(id, kg) {
  return Math.round(SPECIES[id].pricePerKg * kg * 100) / 100;
}
