// The fishing line from the rod tip down through the hole, and the lure on its end. A slack line
// sags; a loaded one pulls straight and warms in colour as the strain nears what it holds.

import { HOLE_X, ROWS } from '../config.js';

function lineColour(tension, light) {
  if (tension > 1) return '#c8442c';
  if (tension > 0.8) return '#d98a3a';
  return light > 0.4 ? 'rgba(245,245,238,0.85)' : 'rgba(200,210,214,0.8)';
}

/** Draws the line from `tip` to `end` (the lure or a hooked fish's mouth). */
export function drawLine(ctx, tip, end, { slack = 0, tension = 0, light = 1 }) {
  ctx.strokeStyle = lineColour(tension, light);
  ctx.lineWidth = tension > 0.8 ? 1.6 : 1.1;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  const entry = { x: HOLE_X + (end.x - HOLE_X) * 0.04, y: ROWS.waterTop };
  // Above the hole, slack line hangs in a loop off the tip.
  ctx.quadraticCurveTo(tip.x + 10 * slack, (tip.y + ROWS.snowTop) / 2 + 12 * slack, HOLE_X, ROWS.snowTop);
  ctx.lineTo(entry.x, entry.y);
  const midY = (entry.y + end.y) / 2;
  const bow = slack * 26 + (1 - Math.min(1, tension)) * 4;
  ctx.quadraticCurveTo((entry.x + end.x) / 2 + bow, midY, end.x, end.y);
  ctx.stroke();
  ctx.lineWidth = 1;
}

/** The lure at (x, y): a teardrop jig with its waxworm, a brass flutter spoon, or a glow jig. */
export function drawLure(ctx, lureId, x, y, { swing = 0, light = 1, time = 0 }) {
  ctx.save();
  ctx.translate(x, y);
  if (lureId === 'spoon') {
    ctx.rotate(Math.sin(time * 9) * Math.min(0.9, swing * 3) + 0.15);
    ctx.fillStyle = '#c9a44a';
    ctx.beginPath();
    ctx.ellipse(0, 7, 3.4, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,248,214,0.8)';
    ctx.fillRect(-1, 2, 1.5, 7);
    ctx.strokeStyle = '#555';
    ctx.beginPath();
    ctx.moveTo(0, 15);
    ctx.lineTo(0, 19);
    ctx.stroke();
  } else if (lureId === 'glow') {
    const glow = 0.4 + 0.6 * (1 - light);
    const halo = ctx.createRadialGradient(0, 3, 1, 0, 3, 22);
    halo.addColorStop(0, `rgba(196,240,170,${(0.55 * glow).toFixed(3)})`);
    halo.addColorStop(1, 'rgba(196,240,170,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(-24, -20, 48, 48);
    ctx.fillStyle = '#d8f3be';
    ctx.beginPath();
    ctx.arc(0, 3, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a8a59a';
    ctx.fillRect(-2, 6, 4, 5);
  } else {
    ctx.fillStyle = '#c8962e';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(4, 5, 0, 8);
    ctx.quadraticCurveTo(-4, 5, 0, 0);
    ctx.fill();
    ctx.fillStyle = '#efe6cf';
    ctx.beginPath();
    ctx.ellipse(1.5, 10, 2, 3.4, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
