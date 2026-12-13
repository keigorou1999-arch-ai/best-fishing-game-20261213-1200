// The four places on Hollow Pine Lake where you can drill a hole: the bed under each, what weed
// grows there and which fish live there. `bedAt(spot, x)` is the depth of the lake bed `x` metres
// from the hole, so the cross-section has a shape: flats, a rocky drop, a basin, a creek channel.

export const SPOTS = {
  flats: {
    name: 'Weed Flats',
    depth: 3.4,
    note: 'Cabbage weed under 3 m of water. Perch and bluegill all day, pike cruising under the ice.',
    map: { x: 0.28, y: 0.62 },
    weeds: 0.9,
    rocks: 0.1,
    fish: { perch: 1, bluegill: 0.9, pike: 0.55, walleye: 0.15 },
    bed: (x) => 3.4 + 0.25 * Math.sin(x * 0.7) + 0.12 * Math.sin(x * 2.1 + 1),
  },
  point: {
    name: 'Rock Point',
    depth: 7.8,
    note: 'A rock shelf that falls from 4 m to 11 m. Walleye ride the edge at dawn and dusk.',
    map: { x: 0.56, y: 0.36 },
    weeds: 0.15,
    rocks: 0.9,
    fish: { walleye: 1, perch: 0.6, pike: 0.3, burbot: 0.35 },
    bed: (x) => 7.8 + 3.2 * Math.tanh((x - 0.6) * 0.55) + 0.18 * Math.sin(x * 3.3),
  },
  basin: {
    name: 'Deep Basin',
    depth: 15.2,
    note: 'Soft mud at 15 m. Whitefish at midday, lake trout in the morning, burbot after dark.',
    map: { x: 0.72, y: 0.66 },
    weeds: 0,
    rocks: 0.15,
    fish: { whitefish: 1, laketrout: 0.75, burbot: 0.8, perch: 0.2 },
    bed: (x) => 15.2 + 0.4 * Math.sin(x * 0.35) - 0.006 * x * x,
  },
  creek: {
    name: 'Creek Mouth',
    depth: 5.2,
    note: 'Cold Alder Creek runs in here and keeps the ice thin. Walleye and burbot follow the current.',
    map: { x: 0.18, y: 0.28 },
    weeds: 0.35,
    rocks: 0.5,
    fish: { walleye: 0.85, burbot: 0.7, pike: 0.45, perch: 0.45 },
    bed: (x) => 5.2 + 1.1 * Math.exp(-((x + 0.4) * (x + 0.4)) / 5) - 0.04 * Math.abs(x),
  },
};

export const SPOT_ORDER = ['flats', 'point', 'basin', 'creek'];

/** Depth of the bed under `x` metres from the hole. */
export function bedAt(spotId, x) {
  return SPOTS[spotId].bed(x);
}

/** The deepest bed in view, for the vertical scale. */
export function deepestInView(spotId, halfWidth) {
  let deepest = 0;
  for (let x = -halfWidth; x <= halfWidth; x += 0.25) deepest = Math.max(deepest, bedAt(spotId, x));
  return deepest;
}
