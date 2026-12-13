// Time of day on the lake: the clock text, how much light reaches the water, and the sky colours
// the renderer paints, blended between hand-picked keyframes from pre-dawn to night.

/** "07:42" from minutes after midnight. */
export function clockText(minute) {
  const m = Math.floor(minute) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** A name for the light at `hour`, as an angler would say it. */
export function lightName(hour) {
  if (hour < 7.3) return 'before sunrise';
  if (hour < 9) return 'morning light';
  if (hour < 14.5) return 'midday';
  if (hour < 16.7) return 'low sun';
  if (hour < 18) return 'dusk, sunset 16:40';
  return 'dark';
}

/** Daylight 0 (night) .. 1 (noon), from the hour. Sunrise is about 7:20 and sunset 16:40 in midwinter. */
export function daylight(hour) {
  if (hour < 6 || hour > 18.2) return 0;
  if (hour < 7.4) return (hour - 6) / 1.4 * 0.55;
  if (hour < 10) return 0.55 + (hour - 7.4) / 2.6 * 0.45;
  if (hour < 14.2) return 1;
  if (hour < 16.7) return 1 - (hour - 14.2) / 2.5 * 0.45;
  return Math.max(0, 0.55 - (hour - 16.7) / 1.5 * 0.55);
}

// Sky keyframes: hour, colour at the zenith, colour at the horizon, sun glow at the horizon.
const SKY = [
  [5.5, '#141b2b', '#2a3346', '#2a3346'],
  [6.6, '#26304a', '#5d5b6e', '#8a6a62'],
  [7.4, '#4d5f80', '#c9a08a', '#e7a879'],
  [8.6, '#7e98b4', '#d9c9b8', '#ecd2b0'],
  [12, '#8eaac4', '#dfe3e2', '#e9e6dc'],
  [15.2, '#8399b3', '#ddd3c4', '#e8c9a6'],
  [16.6, '#5a6a8c', '#d29c84', '#e58b5e'],
  [17.5, '#33395a', '#7d6273', '#a8605a'],
  [18.6, '#171d31', '#30334b', '#3a3550'],
  [24, '#0f1424', '#1d2336', '#1d2336'],
];

function hex(c) {
  return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
}

/** Mixes two #rrggbb colours: t = 0 gives a, 1 gives b. */
export function mix(a, b, t) {
  const p = hex(a);
  const q = hex(b);
  const r = p.map((v, i) => Math.round(v + (q[i] - v) * t));
  return `rgb(${r[0]},${r[1]},${r[2]})`;
}

/** Sky colours for `hour`: { zenith, horizon, glow } as css colours. */
export function skyColours(hour) {
  let i = 0;
  while (i < SKY.length - 2 && hour > SKY[i + 1][0]) i += 1;
  const a = SKY[i];
  const b = SKY[i + 1];
  const t = Math.min(1, Math.max(0, (hour - a[0]) / (b[0] - a[0])));
  return { zenith: mix(a[1], b[1], t), horizon: mix(a[2], b[2], t), glow: mix(a[3], b[3], t) };
}

/** Where the sun (or, at night, the moon) stands: x 0..1 across the sky and height 0..1 above the trees. */
export function sunPosition(hour) {
  const t = (hour - 7.3) / (16.7 - 7.3);
  return { x: 0.12 + 0.76 * t, height: Math.max(-0.2, Math.sin(Math.PI * Math.min(1, Math.max(0, t))) * 0.42), up: t > -0.05 && t < 1.05 };
}
