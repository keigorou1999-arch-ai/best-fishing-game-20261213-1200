// A small seeded random source (mulberry32) so a seed always plays out the same lake.

/** Returns a function giving floats in [0, 1) from a 32-bit seed. */
export function createRandom(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (lo, hi) => lo + (hi - lo) * next();
  next.pick = (list) => list[Math.floor(next() * list.length)];
  next.chance = (p) => next() < p;
  return next;
}

/** Picks a key of `weights` ({ key: weight }) at random, or null when every weight is 0. */
export function pickWeighted(random, weights) {
  let total = 0;
  for (const key in weights) total += Math.max(0, weights[key]);
  if (total <= 0) return null;
  let roll = random() * total;
  for (const key in weights) {
    roll -= Math.max(0, weights[key]);
    if (roll < 0) return key;
  }
  return null;
}
