// Paints a fish side-on from its species' `look`: a body outline built from a height profile, a
// tail of the species' shape, its fins, its markings (perch bars, walleye saddles and glassy eye,
// pike bean spots and duck-bill snout, lake trout specks, burbot mottling and chin barbel,
// bluegill ear flap) and an eye. The same painter draws fish swimming, hanging and lying on snow.

import { SPECIES } from '../species.js';

/** Half-height of the body at t (0 = nose, 1 = tail root), as a share of the full height. */
function profile(t, look) {
  const head = look.snout === 'duck' ? 0.55 : look.head === 'small' ? 0.85 : 0.75;
  const k = Math.pow(Math.min(1, t / 0.42), head);
  const rise = Math.sin(Math.min(1, k) * Math.PI / 2);
  const fall = t > 0.42 ? 1 - Math.pow((t - 0.42) / 0.58, 1.35) * 0.78 : 1;
  return 0.5 * rise * fall;
}

function bodyPoints(len, h, look, bend) {
  const top = [];
  const bottom = [];
  const n = 18;
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    const x = len * 0.5 - t * len * 0.84;
    const sway = bend * Math.pow(t, 2.2) * len * 0.12;
    const p = profile(t, look) * h;
    top.push([x, sway - p * (look.snout === 'duck' && t < 0.2 ? 0.75 : 1)]);
    bottom.push([x, sway + p * 1.08]);
  }
  return { top, bottom, tailX: len * 0.5 - len * 0.84, tailY: bend * len * 0.12 };
}

function tracePath(ctx, pts) {
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i][0], pts[i][1]);
}

function drawTail(ctx, x, y, len, h, look, bend) {
  const span = len * 0.2;
  const tipY = h * (look.tail === 'deepfork' ? 0.62 : 0.5);
  const end = x - span;
  const tilt = bend * len * 0.05;
  ctx.beginPath();
  ctx.moveTo(x + 2, y - h * 0.08);
  if (look.tail === 'round') {
    ctx.bezierCurveTo(end - span * 0.2, y - tipY * 0.9 + tilt, end - span * 0.2, y + tipY * 0.9 + tilt, x + 2, y + h * 0.08);
  } else if (look.tail === 'square') {
    ctx.lineTo(end, y - tipY + tilt);
    ctx.quadraticCurveTo(end + span * 0.12, y + tilt, end, y + tipY + tilt);
    ctx.lineTo(x + 2, y + h * 0.08);
  } else {
    const notch = look.tail === 'deepfork' ? 0.55 : 0.35;
    ctx.quadraticCurveTo(end + span * 0.3, y - tipY * 0.5 + tilt, end - span * 0.05, y - tipY + tilt);
    ctx.lineTo(end + span * notch, y + tilt);
    ctx.lineTo(end - span * 0.05, y + tipY + tilt);
    ctx.quadraticCurveTo(end + span * 0.3, y + tipY * 0.5 + tilt, x + 2, y + h * 0.08);
  }
  ctx.closePath();
  ctx.fill();
}

function fin(ctx, pts) {
  ctx.beginPath();
  tracePath(ctx, pts);
  ctx.closePath();
  ctx.fill();
}

function markings(ctx, len, h, look, body, seed) {
  const at = (t) => body.top[Math.round(t * 18)];
  ctx.save();
  if (look.pattern === 'bars') {
    ctx.fillStyle = 'rgba(38,44,20,0.55)';
    for (let i = 0; i < 6; i += 1) {
      const p = at(0.24 + i * 0.1);
      ctx.beginPath();
      ctx.moveTo(p[0] - len * 0.025, p[1]);
      ctx.lineTo(p[0] + len * 0.025, p[1]);
      ctx.lineTo(p[0] + len * 0.008, p[1] + h * 0.72);
      ctx.lineTo(p[0] - len * 0.008, p[1] + h * 0.72);
      ctx.fill();
    }
  } else if (look.pattern === 'saddles') {
    ctx.fillStyle = 'rgba(40,36,18,0.5)';
    for (let i = 0; i < 5; i += 1) {
      const p = at(0.28 + i * 0.12);
      ctx.beginPath();
      ctx.ellipse(p[0], p[1] + h * 0.14, len * 0.04, h * 0.2, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (look.pattern === 'beans') {
    ctx.fillStyle = 'rgba(226,226,170,0.72)';
    for (let row = 0; row < 3; row += 1) {
      for (let i = 0; i < 9; i += 1) {
        const p = at(0.2 + i * 0.07 + (row % 2) * 0.035);
        ctx.beginPath();
        ctx.ellipse(p[0], p[1] + h * (0.2 + row * 0.18), len * 0.014, h * 0.05, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (look.pattern === 'specks') {
    ctx.fillStyle = 'rgba(232,232,222,0.75)';
    let s = seed;
    for (let i = 0; i < 38; i += 1) {
      s = (s * 9301 + 49297) % 233280;
      const t = 0.12 + (s / 233280) * 0.75;
      s = (s * 9301 + 49297) % 233280;
      const p = at(t);
      ctx.beginPath();
      ctx.arc(p[0], p[1] + h * (0.08 + (s / 233280) * 0.5), Math.max(0.8, len * 0.008), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (look.pattern === 'mottle') {
    ctx.fillStyle = 'rgba(42,34,20,0.55)';
    let s = seed;
    for (let i = 0; i < 22; i += 1) {
      s = (s * 9301 + 49297) % 233280;
      const t = 0.1 + (s / 233280) * 0.8;
      s = (s * 9301 + 49297) % 233280;
      const p = at(t);
      ctx.beginPath();
      ctx.ellipse(p[0], p[1] + h * (0.1 + (s / 233280) * 0.7), len * 0.025, h * 0.09, s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (look.pattern === 'ear') {
    ctx.fillStyle = 'rgba(40,52,60,0.3)';
    for (let i = 0; i < 6; i += 1) {
      const p = at(0.3 + i * 0.09);
      ctx.fillRect(p[0] - len * 0.015, p[1], len * 0.03, h * 0.8);
    }
    const g = at(0.2);
    ctx.fillStyle = '#1d2228';
    ctx.beginPath();
    ctx.ellipse(g[0], g[1] + h * 0.42, len * 0.03, h * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // A plain silver fish: a lateral line and a sheen.
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(-len * 0.3, -h * 0.02, len * 0.6, h * 0.08);
  }
  ctx.restore();
}

/**
 * Draws species `id` centred at (x, y), `len` pixels long, facing `heading` (+1 right, -1 left).
 * `opts`: bend (tail sway -1..1), angle (radians), alpha, dark (0..1 water darkening), seed.
 */
export function drawFish(ctx, id, x, y, len, heading, opts = {}) {
  const look = SPECIES[id].look;
  const h = len * look.depth;
  const bend = opts.bend ?? 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(opts.angle ?? 0);
  ctx.scale(heading < 0 ? -1 : 1, 1);
  ctx.globalAlpha = opts.alpha ?? 1;
  // Under water the fish takes on the water's dark with depth and night.
  if (opts.dark) ctx.filter = `brightness(${(1 - Math.min(0.8, opts.dark) * 0.75).toFixed(2)}) saturate(${(1 - Math.min(0.8, opts.dark) * 0.5).toFixed(2)})`;
  const body = bodyPoints(len, h, look, bend);

  // Fins behind the body.
  ctx.fillStyle = look.fin;
  const d1 = body.top[look.pattern === 'bars' ? 5 : 7];
  const d2 = body.top[look.pattern === 'bars' ? 10 : 11];
  if (id === 'burbot') {
    fin(ctx, [body.top[8], [body.top[9][0], body.top[9][1] - h * 0.18], [body.top[16][0], body.top[16][1] - h * 0.16], body.top[17]]);
    fin(ctx, [body.bottom[9], [body.bottom[10][0], body.bottom[10][1] + h * 0.16], [body.bottom[16][0], body.bottom[16][1] + h * 0.14], body.bottom[17]]);
  } else if (id === 'pike') {
    fin(ctx, [body.top[13], [body.top[14][0], body.top[14][1] - h * 0.5], body.top[16]]);
    fin(ctx, [body.bottom[13], [body.bottom[14][0], body.bottom[14][1] + h * 0.45], body.bottom[16]]);
  } else {
    fin(ctx, [d1, [d1[0] - len * 0.04, d1[1] - h * (look.pattern === 'bars' ? 0.55 : 0.45)], [d2[0], d2[1] - h * 0.18], d2]);
    if (look.pattern === 'bars' || id === 'walleye') {
      const s1 = body.top[11];
      const s2 = body.top[14];
      fin(ctx, [s1, [s1[0] - len * 0.03, s1[1] - h * 0.38], [s2[0], s2[1] - h * 0.2], s2]);
    }
    if (id === 'whitefish' || id === 'laketrout') {
      const a = body.top[15];
      fin(ctx, [a, [a[0] - len * 0.02, a[1] - h * 0.22], body.top[16]]);
    }
    const a1 = body.bottom[11];
    const a2 = body.bottom[14];
    fin(ctx, [a1, [a1[0] - len * 0.03, a1[1] + h * 0.35], a2]);
  }
  drawTail(ctx, body.tailX, body.tailY, len, h, look, bend);

  // Body with a top-to-belly fill.
  ctx.beginPath();
  tracePath(ctx, body.top);
  for (let i = body.bottom.length - 1; i >= 0; i -= 1) ctx.lineTo(body.bottom[i][0], body.bottom[i][1]);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, look.top);
  grad.addColorStop(0.45, look.side);
  grad.addColorStop(1, look.belly);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.save();
  ctx.clip();
  markings(ctx, len, h, look, body, opts.seed ?? 7);
  ctx.restore();
  ctx.strokeStyle = 'rgba(20,22,18,0.55)';
  ctx.lineWidth = Math.max(0.6, len / 120);
  ctx.stroke();

  // Pectoral fin, gill line, eye, mouth.
  const gill = body.top[4];
  ctx.fillStyle = look.fin;
  fin(ctx, [[gill[0] - len * 0.03, gill[1] + h * 0.55], [gill[0] - len * 0.13, gill[1] + h * 0.72], [gill[0] - len * 0.1, gill[1] + h * 0.5]]);
  ctx.strokeStyle = 'rgba(30,30,24,0.45)';
  ctx.beginPath();
  ctx.moveTo(gill[0], gill[1] + h * 0.12);
  ctx.quadraticCurveTo(gill[0] - len * 0.03, gill[1] + h * 0.4, gill[0] + len * 0.01, gill[1] + h * 0.72);
  ctx.stroke();
  if (id === 'pike' || id === 'burbot') {
    const m = body.top[1];
    ctx.beginPath();
    ctx.moveTo(m[0] + len * 0.02, m[1] + h * 0.2);
    ctx.lineTo(m[0] - len * 0.08, m[1] + h * 0.26);
    ctx.stroke();
  }
  if (look.barbel) {
    const c = body.bottom[1];
    ctx.beginPath();
    ctx.moveTo(c[0], c[1]);
    ctx.quadraticCurveTo(c[0] - len * 0.01, c[1] + h * 0.25, c[0] - len * 0.03, c[1] + h * 0.3);
    ctx.stroke();
  }
  const e = body.top[look.snout === 'duck' ? 3 : 2];
  const er = Math.max(1.2, len * (look.eye === 'glass' ? 0.035 : 0.028));
  ctx.fillStyle = look.eye === 'glass' ? '#d9dcc6' : '#e6d49a';
  ctx.beginPath();
  ctx.arc(e[0] - len * 0.01, e[1] + h * 0.3, er, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = look.eye === 'glass' ? 'rgba(60,64,58,0.7)' : '#121212';
  ctx.beginPath();
  ctx.arc(e[0] - len * 0.005, e[1] + h * 0.3, er * 0.55, 0, Math.PI * 2);
  ctx.fill();
  if (look.eye === 'glass') {
    ctx.fillStyle = 'rgba(255,255,240,0.9)';
    ctx.beginPath();
    ctx.arc(e[0] - len * 0.002, e[1] + h * 0.27, er * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/** Length on screen for a fish of `kg`: big fish read big, small ones stay visible. */
export function fishPixels(id, kg) {
  const base = { perch: 66, bluegill: 56, walleye: 92, pike: 118, whitefish: 82, laketrout: 98, burbot: 96 }[id] ?? 76;
  return base * Math.pow(Math.max(0.08, kg) / SPECIES[id].kg[2], 0.33);
}
