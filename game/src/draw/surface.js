// Everything on top of the ice: the snow and the clear ice under it, the hole, the shanty with its
// stove pipe, the angler on an upturned bucket with the short ice rod, a lantern after dusk, the
// day's catch laid out on the snow, and the hand scale a landed fish hangs from.

import { HOLE_X, ROWS, VIEW } from '../config.js';
import { mix } from '../clock.js';
import { SPECIES } from '../species.js';
import { drawFish, fishPixels } from './fish.js';

const ANGLER_X = 438;

/** Where the rod butt and tip are: lifted by the player, pulled by a bite or a fish, swept on a hook-set. */
export function rodGeometry({ lift, dip, slack, tension, sweep }) {
  const butt = { x: ANGLER_X + 26, y: 214 };
  const angle = -0.32 - lift * 0.42 - sweep * 0.75;
  const len = 74;
  const straight = { x: butt.x + Math.cos(angle) * len, y: butt.y + Math.sin(angle) * len };
  const bendDown = dip * 30 + Math.min(1.4, tension) * 26 - slack * 9;
  const tip = { x: straight.x - bendDown * 0.25, y: straight.y + bendDown };
  const ctrl = { x: butt.x + Math.cos(angle) * len * 0.6, y: butt.y + Math.sin(angle) * len * 0.6 };
  return { butt, tip, ctrl };
}

export function drawSnowAndIce(ctx, light, spotName) {
  const snow = mix('#eef0ee', '#7c8496', 1 - light);
  const shade = mix('#d3dbe0', '#646d82', 1 - light);
  ctx.fillStyle = snow;
  ctx.fillRect(0, ROWS.snowTop, VIEW.width, ROWS.iceTop - ROWS.snowTop);
  ctx.fillStyle = shade;
  for (let x = 0; x < VIEW.width; x += 46) {
    ctx.beginPath();
    ctx.ellipse(x + 20, ROWS.iceTop - 4, 38, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Boot prints from the shanty door out to the bucket.
  ctx.fillStyle = shade;
  for (let i = 0; i < 12; i += 1) {
    const x = 214 + i * 17;
    ctx.beginPath();
    ctx.ellipse(x, ROWS.snowTop + 6 + (i % 2) * 5, 5, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Clear ice: layered, with cracks and trapped bubbles.
  const ice = ctx.createLinearGradient(0, ROWS.iceTop, 0, ROWS.waterTop);
  ice.addColorStop(0, mix('#b9d2d6', '#4d6170', 1 - light));
  ice.addColorStop(1, mix('#7fa6ae', '#2b3e4a', 1 - light));
  ctx.fillStyle = ice;
  ctx.fillRect(0, ROWS.iceTop, VIEW.width, ROWS.waterTop - ROWS.iceTop);
  ctx.strokeStyle = mix('#e4eff0', '#6c8090', 1 - light);
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  for (let i = 0; i < 9; i += 1) {
    // Pressure cracks: a few jagged runs at odd angles, none alike.
    let x = (i * 151 + 47) % VIEW.width;
    let y = ROWS.iceTop + 3 + ((i * 7) % 9);
    ctx.moveTo(x, y);
    for (let k = 0; k < 4; k += 1) {
      x += ((i * 13 + k * 29) % 23) - 9;
      y += 3 + ((i + k * 5) % 6);
      ctx.lineTo(x, Math.min(ROWS.waterTop - 3, y));
    }
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = mix('rgba(240,248,250,0.7)', 'rgba(140,160,175,0.5)', 0);
  for (let i = 0; i < 40; i += 1) {
    const x = (i * 131 + 17) % VIEW.width;
    const y = ROWS.iceTop + 6 + ((i * 53) % 24);
    ctx.fillRect(x, y, 2, 2);
  }
  // Ice thickness note at the left edge, as a field sketch would have it.
  ctx.fillStyle = mix('#40525a', '#b8c2cc', 1 - light);
  ctx.font = 'italic 12px Georgia, serif';
  ctx.fillText(`ice 34 cm · ${spotName}`, 12, ROWS.waterTop - 10);
}

/** The hole through snow and ice. `stir` (0..1) is how hard the line is working the water in it. */
export function drawHole(ctx, light, stir = 0, time = 0) {
  const w = 24;
  ctx.fillStyle = mix('#24464f', '#0f1d24', 1 - light);
  ctx.fillRect(HOLE_X - w / 2, ROWS.snowTop + 2, w, ROWS.waterTop - ROWS.snowTop - 2);
  // The water stands in the hole a little below the snow; a bite or a fish rocks it.
  const level = ROWS.iceTop + 2;
  ctx.fillStyle = mix('#5f8f96', '#22414c', 1 - light);
  ctx.fillRect(HOLE_X - w / 2, level, w, 3);
  if (stir > 0.05) {
    ctx.strokeStyle = mix('#e8f2f2', '#9ab0b8', 1 - light);
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 3; i += 1) {
      const k = (time * 2.2 + i / 3) % 1;
      ctx.globalAlpha = stir * (1 - k);
      ctx.beginPath();
      ctx.ellipse(HOLE_X, level + 1, 3 + k * 9, 1 + k * 1.5, 0, Math.PI, 0);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = mix('#eef6f6', '#a0b4bc', 1 - light);
    for (let i = 0; i < Math.round(stir * 4); i += 1) {
      const k = (time * 3 + i * 0.27) % 1;
      ctx.fillRect(HOLE_X - 8 + i * 5, level - 3 - Math.sin(k * Math.PI) * 9 * stir, 2, 2);
    }
    ctx.lineWidth = 1;
  }
  // Auger shavings heaped either side of the hole.
  ctx.fillStyle = mix('#dfe7ea', '#737c90', 1 - light);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(HOLE_X + side * 26, ROWS.snowTop + 1, 16, 6, 0, Math.PI, 0);
    ctx.fill();
  }
  ctx.strokeStyle = mix('#9fb6bc', '#4b5868', 1 - light);
  ctx.beginPath();
  ctx.moveTo(HOLE_X - w / 2, ROWS.snowTop + 2);
  ctx.lineTo(HOLE_X - w / 2, ROWS.waterTop);
  ctx.moveTo(HOLE_X + w / 2, ROWS.snowTop + 2);
  ctx.lineTo(HOLE_X + w / 2, ROWS.waterTop);
  ctx.stroke();
}

export function drawShanty(ctx, light, time) {
  const x = 66;
  const base = ROWS.snowTop + 4;
  const wall = mix('#7a5236', '#2f241e', 1 - light);
  ctx.fillStyle = wall;
  ctx.fillRect(x, base - 82, 150, 82);
  ctx.strokeStyle = mix('#5d3e29', '#1d1612', 1 - light);
  ctx.lineWidth = 1;
  for (let i = 1; i < 10; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + i * 15, base - 82);
    ctx.lineTo(x + i * 15, base);
    ctx.stroke();
  }
  // Roof with snow on it.
  ctx.fillStyle = mix('#4a3b30', '#1a1512', 1 - light);
  ctx.beginPath();
  ctx.moveTo(x - 8, base - 80);
  ctx.lineTo(x + 75, base - 112);
  ctx.lineTo(x + 158, base - 80);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = mix('#f1f3f2', '#8a92a4', 1 - light);
  ctx.beginPath();
  ctx.moveTo(x - 10, base - 80);
  ctx.lineTo(x + 75, base - 114);
  ctx.lineTo(x + 160, base - 80);
  ctx.lineTo(x + 150, base - 84);
  ctx.lineTo(x + 75, base - 106);
  ctx.lineTo(x, base - 84);
  ctx.closePath();
  ctx.fill();
  // Window: lit from inside after dusk.
  const lit = 1 - light;
  ctx.fillStyle = mix('#5f6f78', '#f2b65e', Math.min(1, lit * 1.3));
  ctx.fillRect(x + 22, base - 62, 34, 26);
  ctx.strokeStyle = mix('#3b2a1e', '#1a120c', 1 - light);
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 22, base - 62, 34, 26);
  ctx.lineWidth = 1;
  // Door and registration plate.
  ctx.fillStyle = mix('#5b3c28', '#231a14', 1 - light);
  ctx.fillRect(x + 92, base - 66, 38, 66);
  ctx.fillStyle = mix('#ecebe2', '#8f8f88', 1 - light);
  ctx.fillRect(x + 20, base - 26, 56, 14);
  ctx.fillStyle = '#2a2a2a';
  ctx.font = 'bold 10px Menlo, monospace';
  ctx.fillText('HP 0214', x + 25, base - 15.5);
  // Stove pipe and smoke.
  ctx.fillStyle = '#3a3a3a';
  ctx.fillRect(x + 118, base - 118, 9, 22);
  for (let i = 0; i < 5; i += 1) {
    const k = (time * 0.25 + i / 5) % 1;
    ctx.fillStyle = `rgba(${light > 0.4 ? '200,204,208' : '120,124,140'},${(0.22 * (1 - k)).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x + 124 + k * 70 + Math.sin(k * 6 + i) * 3, base - 122 - k * 26, 3 + k * 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A lantern on the snow once the light goes. */
export function drawLantern(ctx, light) {
  if (light > 0.45) return;
  const a = Math.min(1, (0.45 - light) / 0.3);
  const x = 392;
  const y = ROWS.snowTop - 2;
  const glow = ctx.createRadialGradient(x, y - 10, 2, x, y - 10, 150);
  glow.addColorStop(0, `rgba(255,196,110,${(0.42 * a).toFixed(3)})`);
  glow.addColorStop(1, 'rgba(255,196,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 160, y - 160, 320, 200);
  ctx.fillStyle = '#2b2b2b';
  ctx.fillRect(x - 6, y - 20, 12, 3);
  ctx.fillRect(x - 5, y - 3, 10, 3);
  ctx.fillStyle = `rgba(255,214,140,${(0.6 + 0.4 * a).toFixed(3)})`;
  ctx.fillRect(x - 4, y - 17, 8, 14);
  ctx.strokeStyle = '#2b2b2b';
  ctx.beginPath();
  ctx.arc(x, y - 22, 4, Math.PI, 0);
  ctx.stroke();
}

export function drawAngler(ctx, light, rod, winding, time) {
  const x = ANGLER_X;
  const base = ROWS.snowTop + 3;
  const shade = (c, n) => mix(c, n, 1 - light);
  // Bucket.
  ctx.fillStyle = shade('#d7d3c6', '#6b6c72');
  ctx.beginPath();
  ctx.moveTo(x - 16, base - 32);
  ctx.lineTo(x + 16, base - 32);
  ctx.lineTo(x + 13, base);
  ctx.lineTo(x - 13, base);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = shade('#b9b4a5', '#55565c');
  ctx.fillRect(x - 17, base - 34, 34, 4);
  // Legs: thighs forward, shins down to boots on the snow.
  ctx.fillStyle = shade('#2d3342', '#191c26');
  ctx.beginPath();
  ctx.moveTo(x - 6, base - 40);
  ctx.lineTo(x + 26, base - 38);
  ctx.lineTo(x + 30, base - 6);
  ctx.lineTo(x + 20, base - 6);
  ctx.lineTo(x + 18, base - 28);
  ctx.lineTo(x - 6, base - 28);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = shade('#3b2f28', '#1b1512');
  ctx.fillRect(x + 16, base - 8, 18, 8);
  // Parka.
  ctx.fillStyle = shade('#8e4b32', '#3a2420');
  ctx.beginPath();
  ctx.moveTo(x - 12, base - 36);
  ctx.lineTo(x - 10, base - 78);
  ctx.quadraticCurveTo(x + 2, base - 86, x + 14, base - 78);
  ctx.lineTo(x + 16, base - 36);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = shade('#6f3a26', '#2a1a17');
  ctx.fillRect(x - 12, base - 46, 28, 5);
  // Head, hat with a fold and bobble.
  ctx.fillStyle = shade('#d6ad8a', '#6e5a50');
  ctx.beginPath();
  ctx.arc(x + 4, base - 92, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = shade('#c99a3b', '#5a4a26');
  ctx.beginPath();
  ctx.arc(x + 3, base - 96, 9.5, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(x - 7, base - 97, 20, 4);
  ctx.beginPath();
  ctx.arc(x + 3, base - 107, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // Arms out to the rod; the reel hand turns while winding.
  const crank = winding ? time * 14 : 0.6;
  const hand = { x: rod.butt.x + 6 + Math.cos(crank) * 4, y: rod.butt.y + 4 + Math.sin(crank) * 4 };
  ctx.strokeStyle = shade('#8e4b32', '#3a2420');
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 6, base - 72);
  ctx.lineTo(rod.butt.x - 2, rod.butt.y);
  ctx.moveTo(x + 8, base - 68);
  ctx.lineTo(hand.x, hand.y);
  ctx.stroke();
  // Rod: a cork handle, then the blank bending to the tip.
  ctx.lineWidth = 4;
  ctx.strokeStyle = shade('#b48a5a', '#4d3c2a');
  ctx.beginPath();
  ctx.moveTo(rod.butt.x - 8, rod.butt.y + 3);
  ctx.lineTo(rod.butt.x + 6, rod.butt.y - 2);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = shade('#2b2f33', '#101214');
  ctx.beginPath();
  ctx.moveTo(rod.butt.x + 4, rod.butt.y - 1);
  ctx.quadraticCurveTo(rod.ctrl.x, rod.ctrl.y, rod.tip.x, rod.tip.y);
  ctx.stroke();
  ctx.fillStyle = shade('#9aa0a4', '#3c4046');
  ctx.beginPath();
  ctx.arc(rod.butt.x + 6, rod.butt.y + 5, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineCap = 'butt';
  ctx.lineWidth = 1;
}

/** The day's catch laid out on the snow, right of the hole, newest nearest the hole. */
export function drawCatchOnSnow(ctx, entries, light) {
  let x = 694;
  let row = 0;
  for (let i = entries.length - 1; i >= 0; i -= 1) {
    const e = entries[i];
    const len = fishPixels(e.id, e.kg) * 0.62;
    if (x + len > VIEW.width - 12) {
      row += 1;
      x = 706 + row * 14;
      if (row > 2) break;
    }
    const y = ROWS.snowTop + 1 - row * 3 - len * SPECIES[e.id].look.depth * 0.38;
    drawFish(ctx, e.id, x + len / 2, y, len, i % 2 === 0 ? 1 : -1, { angle: (i % 3 - 1) * 0.04, dark: (1 - light) * 0.5, seed: i * 31 + 5 });
    x += len + 6;
  }
}

/**
 * The landing: the fish comes up through the hole (first 0.6 s), then hangs on the hand scale while
 * the needle settles on its weight, with the weight written large beside it.
 */
export function drawLanding(ctx, landing, light) {
  const f = landing.fight;
  const t = landing.t;
  const len = fishPixels(f.id, f.kg);
  if (t < 0.6) {
    const k = t / 0.6;
    const y = ROWS.waterTop + 30 - k * 110;
    drawFish(ctx, f.id, HOLE_X, y, len, 1, { angle: -Math.PI / 2, bend: Math.sin(t * 30) * 0.6 });
    ctx.fillStyle = 'rgba(220,235,240,0.8)';
    for (let i = 0; i < 6; i += 1) ctx.fillRect(HOLE_X - 18 + i * 7, ROWS.snowTop - 6 - ((i * 7 + t * 90) % 26), 3, 3);
    return;
  }
  const sx = 640;
  const sy = 92;
  const settle = Math.min(1, (t - 0.6) / 1.4);
  const wobble = Math.sin((t - 0.6) * 16) * (1 - settle) * 0.5;
  const shown = f.kg * (1 + wobble);
  // Scale: brass body, dial 0..8 kg, hook.
  ctx.fillStyle = '#b08a3e';
  ctx.fillRect(sx - 5, sy - 46, 10, 18);
  ctx.beginPath();
  ctx.arc(sx, sy, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f3ecd8';
  ctx.beginPath();
  ctx.arc(sx, sy, 23, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a3226';
  ctx.fillStyle = '#3a3226';
  ctx.font = '8px Georgia, serif';
  ctx.textAlign = 'center';
  for (let kg = 0; kg <= 8; kg += 1) {
    const a = -Math.PI * 0.75 + (kg / 8) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(sx + Math.cos(a) * 18, sy + Math.sin(a) * 18);
    ctx.lineTo(sx + Math.cos(a) * 22, sy + Math.sin(a) * 22);
    ctx.stroke();
    if (kg % 2 === 0) ctx.fillText(String(kg), sx + Math.cos(a) * 13, sy + Math.sin(a) * 13 + 3);
  }
  const na = -Math.PI * 0.75 + (Math.min(8.4, shown) / 8) * Math.PI * 1.5;
  ctx.strokeStyle = '#a3301f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(sx + Math.cos(na) * 20, sy + Math.sin(na) * 20);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#6b5a3a';
  ctx.beginPath();
  ctx.moveTo(sx, sy + 28);
  ctx.lineTo(sx, sy + 40);
  ctx.arc(sx + 4, sy + 40, 4, Math.PI, Math.PI * 0.2, true);
  ctx.stroke();
  drawFish(ctx, f.id, sx, sy + 44 + len / 2, len, 1, { angle: -Math.PI / 2, bend: Math.sin(t * 9) * 0.25 * (1 - settle) });
  // The weight, written large.
  const ink = light > 0.5 ? '#1f242c' : '#efe9da';
  ctx.textAlign = 'left';
  ctx.fillStyle = ink;
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(`${(settle < 1 ? shown : f.kg).toFixed(2)} kg`, sx + 42, sy + 6);
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillText(SPECIES[f.id].name, sx + 44, sy + 30);
  ctx.textAlign = 'start';
}
