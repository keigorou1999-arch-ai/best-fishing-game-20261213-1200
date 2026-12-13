// The water column under the ice: its colour by depth and daylight, the light that falls through
// the hole, drifting specks, the lake bed (mud, rock, sand) and what grows or lies on it, and a
// depth scale down the side like a survey section.

import { HOLE_X, PX_PER_M_ACROSS, ROWS, VIEW } from '../config.js';
import { mix } from '../clock.js';
import { SPOTS, bedAt } from '../lake.js';

const specks = Array.from({ length: 70 }, (_, i) => ({ x: (i * 173) % VIEW.width, y: (i * 97) % 400, s: 1 + (i % 3) * 0.6, v: 4 + (i % 5) * 2 }));

export const xToScreen = (x) => HOLE_X + x * PX_PER_M_ACROSS;
export const screenToX = (px) => (px - HOLE_X) / PX_PER_M_ACROSS;

export function drawWater(ctx, spotId, light, depthToY, deepest, time) {
  const top = ROWS.waterTop;
  const g = ctx.createLinearGradient(0, top, 0, VIEW.height);
  const shallow = deepest < 6;
  g.addColorStop(0, mix(shallow ? '#55888c' : '#4a7a82', '#11262e', 1 - light));
  g.addColorStop(0.45, mix(shallow ? '#36646b' : '#244a54', '#0b1b22', 1 - light));
  g.addColorStop(1, mix(shallow ? '#24464c' : '#0f242b', '#060f14', 1 - light));
  ctx.fillStyle = g;
  ctx.fillRect(0, top, VIEW.width, VIEW.height - top);

  // Daylight comes through the ice itself as a pale band just under it.
  const under = ctx.createLinearGradient(0, top, 0, top + 46);
  under.addColorStop(0, `rgba(214,232,228,${(0.3 * light).toFixed(3)})`);
  under.addColorStop(1, 'rgba(214,232,228,0)');
  ctx.fillStyle = under;
  ctx.fillRect(0, top, VIEW.width, 46);

  // Light through the hole: a soft cone that fades with depth.
  if (light > 0.05) {
    const beam = ctx.createLinearGradient(0, top, 0, top + 300);
    beam.addColorStop(0, `rgba(222,236,226,${(0.26 * light).toFixed(3)})`);
    beam.addColorStop(1, 'rgba(222,236,226,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(HOLE_X - 12, top);
    ctx.lineTo(HOLE_X + 12, top);
    ctx.lineTo(HOLE_X + 70, top + 300);
    ctx.lineTo(HOLE_X - 50, top + 300);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = mix('rgba(210,226,220,0.35)', 'rgba(120,150,160,0.2)', 1 - light);
  for (const s of specks) {
    const y = top + ((s.y + time * s.v) % (VIEW.height - top));
    ctx.fillRect((s.x + Math.sin(time * 0.3 + s.y) * 6) % VIEW.width, y, s.s, s.s);
  }

  drawBed(ctx, spotId, light, depthToY, time);
  drawDepthScale(ctx, light, depthToY, deepest);
}

function drawBed(ctx, spotId, light, depthToY, time) {
  const spot = SPOTS[spotId];
  const pts = [];
  for (let px = -10; px <= VIEW.width + 10; px += 8) pts.push([px, depthToY(bedAt(spotId, (px - HOLE_X) / PX_PER_M_ACROSS))]);
  const g = ctx.createLinearGradient(0, Math.min(...pts.map((p) => p[1])), 0, VIEW.height);
  g.addColorStop(0, mix(spot.rocks > 0.5 ? '#5a5548' : '#5d5238', '#1c1a16', 1 - light * 0.8));
  g.addColorStop(1, mix('#2c281f', '#0c0b09', 1 - light * 0.8));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-10, VIEW.height);
  for (const p of pts) ctx.lineTo(p[0], p[1]);
  ctx.lineTo(VIEW.width + 10, VIEW.height);
  ctx.closePath();
  ctx.fill();
  // The bed's surface: a lighter skin of silt and sand, then old layers under it.
  ctx.strokeStyle = mix(spot.rocks > 0.5 ? '#8a836c' : '#8c7c58', '#2c2a22', 1 - light * 0.8);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1] + 1) : ctx.lineTo(p[0], p[1] + 1)));
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.strokeStyle = mix('rgba(30,26,18,0.35)', 'rgba(0,0,0,0.3)', 1 - light);
  for (const layer of [16, 38, 70]) {
    ctx.beginPath();
    pts.forEach((p, i) => {
      const y = p[1] + layer + Math.sin(p[0] * 0.02 + layer) * 4;
      if (i === 0) ctx.moveTo(p[0], y);
      else ctx.lineTo(p[0], y);
    });
    ctx.stroke();
  }

  // Rocks on the bed.
  for (let i = 0; i < 40 * spot.rocks; i += 1) {
    const px = (i * 211 + 40) % VIEW.width;
    const y = depthToY(bedAt(spotId, (px - HOLE_X) / PX_PER_M_ACROSS));
    const r = 5 + ((i * 37) % 13);
    ctx.fillStyle = mix(i % 2 ? '#6d6a5e' : '#59574e', '#1e1d1a', 1 - light * 0.8);
    ctx.beginPath();
    ctx.ellipse(px, y + 2, r * 1.4, r * 0.8, 0, Math.PI, 0);
    ctx.fill();
  }
  // Cabbage weed: stems that sway, broad leaves.
  for (let i = 0; i < 46 * spot.weeds; i += 1) {
    const px = (i * 127 + 15) % VIEW.width;
    if (Math.abs(px - HOLE_X) < 26) continue;
    const y = depthToY(bedAt(spotId, (px - HOLE_X) / PX_PER_M_ACROSS));
    const h = 40 + ((i * 53) % 70);
    const sway = Math.sin(time * 0.7 + i) * 6;
    ctx.strokeStyle = mix('#4f6a34', '#18200f', 1 - light * 0.8);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, y + 2);
    ctx.quadraticCurveTo(px + sway * 0.5, y - h * 0.5, px + sway, y - h);
    ctx.stroke();
    ctx.fillStyle = mix('#5b7a3a', '#1b2512', 1 - light * 0.8);
    for (let k = 1; k <= 4; k += 1) {
      const ly = y - (h * k) / 4.5;
      const lx = px + (sway * k) / 4;
      ctx.beginPath();
      ctx.ellipse(lx + (k % 2 ? 6 : -6), ly, 8, 3.5, k % 2 ? -0.5 : 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.lineWidth = 1;
}

function drawDepthScale(ctx, light, depthToY, deepest) {
  const step = deepest > 9 ? 3 : deepest > 5 ? 2 : 1;
  ctx.strokeStyle = light > 0.3 ? 'rgba(226,238,234,0.7)' : 'rgba(170,190,200,0.6)';
  ctx.fillStyle = ctx.strokeStyle;
  ctx.font = '12px Georgia, serif';
  ctx.beginPath();
  ctx.moveTo(VIEW.width - 22, ROWS.waterTop);
  ctx.lineTo(VIEW.width - 22, depthToY(deepest));
  for (let d = 0; d <= deepest; d += step) {
    const y = depthToY(d);
    ctx.moveTo(VIEW.width - 28, y);
    ctx.lineTo(VIEW.width - 22, y);
  }
  ctx.stroke();
  ctx.textAlign = 'right';
  for (let d = step; d <= deepest; d += step) ctx.fillText(`${d} m`, VIEW.width - 31, depthToY(d) + 4);
  ctx.textAlign = 'start';
}
