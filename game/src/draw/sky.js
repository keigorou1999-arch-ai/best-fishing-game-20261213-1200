// The sky over Hollow Pine Lake and the far shore: the time-of-day sky, the low winter sun or the
// moon and stars, two bands of hills and the spruce line along the shore.

import { ROWS, VIEW } from '../config.js';
import { daylight, mix, skyColours, sunPosition } from '../clock.js';
import { createRandom } from '../random.js';

const shore = (() => {
  const r = createRandom(4242);
  const far = [];
  for (let x = -10; x < VIEW.width + 20; x += r.range(7, 13)) far.push({ x, h: r.range(14, 30) });
  const near = [];
  for (let x = -10; x < VIEW.width + 20; x += r.range(9, 18)) near.push({ x, h: r.range(22, 50), w: r.range(0.8, 1.15) });
  const stars = [];
  for (let i = 0; i < 90; i += 1) stars.push({ x: r() * VIEW.width, y: r() * 170, s: r.range(0.5, 1.6), tw: r() * 6 });
  return { far, near, stars };
})();

function spruce(ctx, x, base, h, w) {
  const tiers = 5;
  ctx.beginPath();
  ctx.moveTo(x, base - h);
  for (let i = 1; i <= tiers; i += 1) {
    const y = base - h + (h * i) / tiers;
    const half = (h * 0.2 + (h * 0.13 * i) / tiers) * w;
    ctx.lineTo(x + half, y);
    ctx.lineTo(x + half * 0.35, y - h * 0.05);
  }
  ctx.lineTo(x + 1.2, base);
  ctx.lineTo(x - 1.2, base);
  for (let i = tiers; i >= 1; i -= 1) {
    const y = base - h + (h * i) / tiers;
    const half = (h * 0.2 + (h * 0.13 * i) / tiers) * w;
    ctx.lineTo(x - half * 0.35, y - h * 0.05);
    ctx.lineTo(x - half, y);
  }
  ctx.closePath();
  ctx.fill();
}

/** Paints the sky and far shore for `hour`, down to the snow line. `time` animates the stars. */
export function drawSky(ctx, hour, time) {
  const c = skyColours(hour);
  const light = daylight(hour);
  const g = ctx.createLinearGradient(0, 0, 0, ROWS.snowTop);
  g.addColorStop(0, c.zenith);
  g.addColorStop(0.78, c.horizon);
  g.addColorStop(1, c.horizon);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, ROWS.snowTop);

  if (light < 0.35) {
    const a = (0.35 - light) / 0.35;
    for (const s of shore.stars) {
      ctx.fillStyle = `rgba(236,232,214,${(a * (0.5 + 0.5 * Math.sin(time * 1.3 + s.tw))).toFixed(3)})`;
      ctx.fillRect(s.x, s.y, s.s, s.s);
    }
  }

  const sun = sunPosition(hour);
  const horizon = ROWS.snowTop - 40;
  if (sun.up && sun.height > -0.1) {
    const sx = sun.x * VIEW.width;
    const sy = horizon - sun.height * 300;
    const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 190);
    glow.addColorStop(0, c.glow);
    // Fade to the glow's own colour at zero alpha: fading to transparent black would smudge it grey.
    glow.addColorStop(1, c.glow.replace('rgb(', 'rgba(').replace(')', ',0)'));
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 200, sy - 200, 400, 400);
    ctx.globalAlpha = 1;
    ctx.fillStyle = mix('#fff4dc', '#f2b27a', 1 - Math.min(1, sun.height * 3));
    ctx.beginPath();
    ctx.arc(sx, sy, 15, 0, Math.PI * 2);
    ctx.fill();
  } else if (light < 0.2) {
    ctx.fillStyle = '#e8e4d2';
    ctx.beginPath();
    ctx.arc(1030, 70, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = skyColours(hour).zenith;
    ctx.beginPath();
    ctx.arc(1036, 66, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hills: the far one hazy, the near one darker.
  const haze = mix('#6f7c8c', '#27304a', 1 - light);
  ctx.fillStyle = haze;
  ctx.beginPath();
  ctx.moveTo(0, horizon + 8);
  for (let x = 0; x <= VIEW.width; x += 40) ctx.lineTo(x, horizon - 10 - 18 * Math.sin(x * 0.004 + 1) - 8 * Math.sin(x * 0.013));
  ctx.lineTo(VIEW.width, horizon + 12);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = mix('#4f5d68', '#1b2232', 1 - light);
  for (const t of shore.far) spruce(ctx, t.x, horizon + 14, t.h, 0.9);
  ctx.fillRect(0, horizon + 10, VIEW.width, 8);
  ctx.fillStyle = mix('#2f3d3c', '#121822', 1 - light);
  for (const t of shore.near) if (t.x < 300 || t.x > 860) spruce(ctx, t.x, horizon + 24, t.h, t.w);
  ctx.fillRect(0, horizon + 20, 300, 6);
  ctx.fillRect(860, horizon + 20, VIEW.width - 860, 6);
  // The lake surface beyond the angler: flat snow-covered ice reaching to the shore.
  ctx.fillStyle = mix('#d9dee0', '#5a6274', 1 - light);
  ctx.fillRect(0, horizon + 18, VIEW.width, ROWS.snowTop - horizon - 18);
  ctx.fillStyle = mix('#c8d0d6', '#4a5266', 1 - light);
  ctx.fillRect(0, horizon + 18, VIEW.width, 3);
}
