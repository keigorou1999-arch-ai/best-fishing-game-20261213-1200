// The flasher: the round sonar ice anglers set on the snow beside the hole. Depth runs clockwise
// from the top; the bed shows as a wide red band, the lure as a thin green mark, and fish inside
// the transducer's cone as orange-to-red marks, stronger the bigger and closer they are.

import { ROWS } from '../config.js';

const CX = 334;
const CY = ROWS.snowTop - 50;
const R = 40;

const angleFor = (depth, range) => -Math.PI / 2 + (depth / range) * Math.PI * 2 * 0.94;

function mark(ctx, depth, range, width, colour, thick) {
  const a = angleFor(depth, range);
  const span = Math.max(0.035, width / range * Math.PI * 2 * 0.94);
  ctx.strokeStyle = colour;
  ctx.lineWidth = thick;
  ctx.beginPath();
  ctx.arc(CX, CY, R - 8, a - span / 2, a + span / 2);
  ctx.stroke();
}

/**
 * Draws the flasher for a bed at `bed` metres, the lure at `lureDepth` and `marks`: [{ depth,
 * strength 0..1 }] for fish in the cone (a hooked fish included).
 */
export function drawFlasher(ctx, { bed, lureDepth, lureIn, marks, light }) {
  const range = bed < 5.5 ? 6 : bed < 11 ? 12 : 18;
  // Case on the snow.
  ctx.fillStyle = light > 0.4 ? '#3f4a52' : '#232a30';
  ctx.beginPath();
  ctx.roundRect(CX - 30, CY + 26, 60, ROWS.snowTop - CY - 24, 4);
  ctx.fill();
  ctx.fillStyle = '#2b3338';
  ctx.beginPath();
  ctx.arc(CX, CY, R + 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0d1114';
  ctx.beginPath();
  ctx.arc(CX, CY, R, 0, Math.PI * 2);
  ctx.fill();
  // Depth ticks and numbers.
  ctx.strokeStyle = 'rgba(220,220,210,0.55)';
  ctx.lineWidth = 1;
  ctx.fillStyle = 'rgba(230,228,214,0.8)';
  ctx.font = '7px Menlo, monospace';
  ctx.textAlign = 'center';
  const step = range / 6;
  for (let d = 0; d <= range; d += step) {
    const a = angleFor(d, range);
    ctx.beginPath();
    ctx.moveTo(CX + Math.cos(a) * (R - 3), CY + Math.sin(a) * (R - 3));
    ctx.lineTo(CX + Math.cos(a) * R, CY + Math.sin(a) * R);
    ctx.stroke();
    if (Math.round(d / step) % 2 === 0 && d < range) ctx.fillText(String(Math.round(d)), CX + Math.cos(a) * (R - 15), CY + Math.sin(a) * (R - 15) + 2.5);
  }
  // Surface flicker at zero, the bed, then fish, then the lure on top.
  mark(ctx, 0.2, range, 0.5, '#d6533a', 4);
  mark(ctx, bed + 0.35, range, 0.9, '#d6533a', 6);
  for (const m of marks) {
    const colour = m.strength > 0.66 ? '#e04a2f' : m.strength > 0.33 ? '#e89a35' : '#9bc94a';
    mark(ctx, m.depth, range, 0.28 + m.strength * 0.3, colour, 5);
  }
  if (lureIn) mark(ctx, lureDepth, range, 0.2, '#b6e05a', 3);
  ctx.fillStyle = 'rgba(230,228,214,0.85)';
  ctx.font = '8px Menlo, monospace';
  ctx.fillText(`${range} m`, CX, CY + 4);
  ctx.textAlign = 'start';
  ctx.lineWidth = 1;
}
