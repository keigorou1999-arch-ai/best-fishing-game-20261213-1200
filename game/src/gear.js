// What the angler carries and what Odda's Bait Shack sells. Each piece changes the cast: a lure's
// sink rate, how far its flash reaches and who wants it; a line's strength against how many fish
// see it; the auger's walk-and-drill time; a thermos for one more hour on the ice.

export const LURES = {
  teardrop: { name: 'Teardrop jig + waxworm', short: 'Teardrop jig', sink: 0.9, flash: 0.55, glow: 0, price: 0 },
  spoon: { name: 'Brass flutter spoon', short: 'Flutter spoon', sink: 1.7, flash: 1.45, glow: 0, price: 16 },
  glow: { name: 'Glow jig + minnow head', short: 'Glow jig', sink: 1.05, flash: 0.75, glow: 1, price: 12 },
};

export const LINES = {
  '2lb': { name: '2 lb fluorocarbon', short: '2 lb line', strength: 0.62, shy: -0.25, price: 6 },
  '4lb': { name: '4 lb mono', short: '4 lb line', strength: 1, shy: 0, price: 0 },
  '8lb': { name: '8 lb braid', short: '8 lb line', strength: 1.9, shy: 1, price: 14 },
};

/** Everything the shack sells, in shelf order. `kind` says how buying it changes the kit. */
export const SHOP_ITEMS = [
  { id: 'spoon', kind: 'lure', name: LURES.spoon.name, price: 16, blurb: 'Sinks twice as fast and flashes far. Walleye, pike and lake trout come to it.' },
  { id: 'glow', kind: 'lure', name: LURES.glow.name, price: 12, blurb: 'Charges in daylight, shines after dusk. Burbot hunt by it.' },
  { id: '8lb', kind: 'line', name: LINES['8lb'].name, price: 14, blurb: 'Holds a 6 kg pike. Shy perch, walleye and whitefish see it and turn away.' },
  { id: '2lb', kind: 'line', name: LINES['2lb'].name, price: 6, blurb: 'Near invisible: more bites from shy fish. Snaps if you wind against a run.' },
  { id: 'tungsten', kind: 'upgrade', name: 'Tungsten jig heads', price: 9, blurb: 'Every lure sinks 1.7 times faster. Reach 15 m before the school moves on.' },
  { id: 'auger', kind: 'upgrade', name: 'Power auger', price: 30, blurb: 'Moving to a new hole takes 10 minutes, not 30.' },
  { id: 'thermos', kind: 'daily', name: 'Thermos of coffee', price: 3, blurb: 'Stay out one hour past dusk tomorrow: 20:30, burbot time.' },
];

/** The kit a season starts with. */
export function startingKit() {
  return {
    owned: new Set(['teardrop', '4lb']),
    lure: 'teardrop',
    line: '4lb',
    tungsten: false,
    auger: false,
    thermos: false,
  };
}

/** Sink speed of the lure on the line, metres a second. */
export function sinkSpeed(kit) {
  return LURES[kit.lure].sink * (kit.tungsten ? 1.7 : 1); // tungsten: see SHOP_ITEMS
}

/** The next owned lure or line after the one in use, for the cycle keys. */
export function nextOwned(kit, table, current) {
  const ids = Object.keys(table).filter((id) => kit.owned.has(id));
  const at = ids.indexOf(current);
  return ids[(at + 1) % ids.length];
}
