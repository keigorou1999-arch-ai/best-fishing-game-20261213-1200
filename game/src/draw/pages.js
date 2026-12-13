// The paper screens: the title over the dawn lake, the lake map you pick a hole from, the
// notebook (today's catch and field notes on how each fish bites), the evening ledger at Odda's
// Bait Shack with its shelf, and the season's end. Each returns the boxes that take a click.

import { SEASON_DAYS, VIEW } from '../config.js';
import { clockText } from '../clock.js';
import { SPECIES, SPECIES_ORDER } from '../species.js';
import { SPOTS, SPOT_ORDER } from '../lake.js';
import { LINES, LURES, SHOP_ITEMS } from '../gear.js';
import { dayTotals } from '../session.js';
import { drawFish, fishPixels } from './fish.js';

const PAPER = '#ece4d0';
const INK = '#2a2420';
const FADED = 'rgba(42,36,32,0.62)';
const RULE = 'rgba(80,110,140,0.18)';
const RED = '#a3301f';

function paper(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(20,16,12,0.25)';
  ctx.fillRect(x + 5, y + 6, w, h);
  ctx.fillStyle = PAPER;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = RULE;
  ctx.lineWidth = 1;
  for (let ry = y + 60; ry < y + h - 10; ry += 24) {
    ctx.beginPath();
    ctx.moveTo(x + 14, ry);
    ctx.lineTo(x + w - 14, ry);
    ctx.stroke();
  }
}

function text(ctx, s, x, y, font, colour = INK, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.fillText(s, x, y);
  ctx.textAlign = 'left';
}

/** Wraps `s` into lines of at most `width` pixels in the current font. */
function wrap(ctx, s, width) {
  const words = s.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width > width && line) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

function button(ctx, label, x, y, w, h, enabled = true) {
  ctx.strokeStyle = enabled ? INK : FADED;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, w, h);
  text(ctx, label, x + w / 2, y + h / 2 + 6, 'bold 17px Georgia, serif', enabled ? INK : FADED, 'center');
  ctx.lineWidth = 1;
}

export function drawTitle(ctx, best) {
  // The name on the open sky to the right of the shanty and the angler.
  text(ctx, 'Thin Line', 1230, 104, 'bold 76px Georgia, serif', '#1f242c', 'right');
  text(ctx, 'Ice fishing on Hollow Pine Lake', 1230, 142, 'italic 26px Georgia, serif', '#1f242c', 'right');
  // The how-to on a sheet of paper held up over the water.
  const X = 610;
  const Y = 380;
  paper(ctx, X, Y, 620, 250);
  const lines = [
    'Five winter days. Drill a hole, drop a jig, read the rod tip.',
    'Perch tap before they take. Walleye lift the jig and the line',
    'goes slack. Pike thump. Set the hook on the right sign, let it',
    'run, wind while it tires, and weigh it on the hand scale.',
    "At dusk Odda's Bait Shack pays by the kilo.",
  ];
  // Baselines sit on the sheet's rules (every 24 px from 60).
  lines.forEach((l, i) => text(ctx, l, X + 28, Y + 56 + i * 24, '18px Georgia, serif'));
  text(ctx, 'Click or press Enter to walk out onto the ice', X + 28, Y + 200, 'bold 19px Georgia, serif', RED);
  text(ctx, best > 0 ? `Best day so far: $${best.toFixed(2)}` : 'Space line out · mouse jig · click set · hold wind', X + 28, Y + 224, 'italic 15px Georgia, serif', FADED);
  return [{ id: 'start', x: 0, y: 0, w: VIEW.width, h: VIEW.height }];
}

function lakeOutline(ctx, cx, cy, rx, ry, k) {
  ctx.beginPath();
  for (let i = 0; i <= 64; i += 1) {
    const a = (i / 64) * Math.PI * 2;
    const r = 1 + 0.12 * Math.sin(a * 3 + 0.6) + 0.07 * Math.sin(a * 5 + 2) + 0.05 * Math.cos(a * 7);
    const x = cx + Math.cos(a) * rx * r * k;
    const y = cy + Math.sin(a) * ry * r * k;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function drawMap(ctx, session, pointer) {
  ctx.fillStyle = 'rgba(16,20,28,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const X = 120;
  const Y = 50;
  const W = 1040;
  const H = 620;
  paper(ctx, X, Y, W, H);
  text(ctx, 'Hollow Pine Lake', X + 34, Y + 46, 'bold 30px Georgia, serif');
  text(ctx, `Click a spot to walk there and drill. ${session.kit.auger ? '10 min with the power auger.' : '30 min with the hand auger.'}  M or Esc closes.`, X + 36, Y + 72, 'italic 16px Georgia, serif', FADED);
  const cx = X + 330;
  const cy = Y + 340;
  const rx = 270;
  const ry = 220;
  ctx.fillStyle = '#dfe3dc';
  lakeOutline(ctx, cx, cy, rx, ry, 1);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(60,90,110,0.45)';
  for (const k of [0.78, 0.58, 0.38, 0.2]) {
    lakeOutline(ctx, cx + 40 * (1 - k), cy + 26 * (1 - k), rx, ry, k);
    ctx.stroke();
  }
  text(ctx, 'Alder Creek', cx - rx - 20, cy - ry + 30, 'italic 13px Georgia, serif', FADED);
  ctx.strokeStyle = 'rgba(60,90,110,0.7)';
  ctx.beginPath();
  ctx.moveTo(cx - rx - 40, cy - ry + 40);
  ctx.quadraticCurveTo(cx - rx + 10, cy - ry + 70, cx - rx + 70, cy - ry + 92);
  ctx.stroke();
  text(ctx, 'Shanty HP 0214', cx - 60, cy + ry + 34, 'italic 13px Georgia, serif', FADED);

  const boxes = [];
  for (const id of SPOT_ORDER) {
    const s = SPOTS[id];
    const px = cx - rx + s.map.x * rx * 2;
    const py = cy - ry + s.map.y * ry * 2;
    const here = id === session.spot;
    const hot = Math.hypot(pointer.x - px, pointer.y - py) < 26;
    ctx.strokeStyle = here ? RED : INK;
    ctx.lineWidth = hot ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(px - 7, py - 7);
    ctx.lineTo(px + 7, py + 7);
    ctx.moveTo(px + 7, py - 7);
    ctx.lineTo(px - 7, py + 7);
    ctx.stroke();
    if (here) {
      ctx.beginPath();
      ctx.arc(px, py, 14, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.lineWidth = 1;
    text(ctx, `${s.name} · ${s.depth} m`, px + 14, py - 10, 'bold 15px Georgia, serif', here ? RED : INK);
    boxes.push({ id: `spot:${id}`, x: px - 26, y: py - 26, w: 52, h: 52 });
  }
  // The notes column: what each spot is known for.
  let y = Y + 100;
  for (const id of SPOT_ORDER) {
    const s = SPOTS[id];
    text(ctx, `${s.name}${id === session.spot ? '  (you are here)' : ''}`, X + 690, y, 'bold 17px Georgia, serif', id === session.spot ? RED : INK);
    ctx.font = '15px Georgia, serif';
    const lines = wrap(ctx, s.note, 310);
    lines.forEach((l, i) => text(ctx, l, X + 690, y + 22 + i * 19, '15px Georgia, serif', FADED));
    boxes.push({ id: `spot:${id}`, x: X + 680, y: y - 20, w: 330, h: 34 + lines.length * 19 });
    y += 46 + lines.length * 19 + 14;
  }
  return boxes;
}

function hoursText(id) {
  const hours = SPECIES[id].hours;
  // A window that runs through midnight reads as "after dusk and before dawn".
  if (hours.some(([, b]) => b >= 24) && hours.some(([a]) => a === 0)) {
    const evening = hours.find(([, b]) => b >= 24)[0];
    const morning = hours.find(([a]) => a === 0)[1];
    return `after ${clockText(evening * 60)} and before ${clockText(morning * 60)}`;
  }
  return hours.map(([a, b]) => `${clockText(a * 60)}–${clockText(b * 60)}`).join(' and ');
}

function whereText(id) {
  return SPOT_ORDER.filter((s) => (SPOTS[s].fish[id] ?? 0) >= 0.5).map((s) => SPOTS[s].name).join(', ');
}

function catchTable(ctx, entries, x, y, width) {
  const cols = [0, 56, 210, 280, 340, 480];
  ['time', 'fish', 'kg', 'cm', 'where, depth', '$'].forEach((h, i) => text(ctx, h, x + cols[i], y, 'italic 14px Georgia, serif', FADED));
  let row = y + 24;
  const shown = entries.slice(-14);
  for (const e of shown) {
    text(ctx, clockText(e.minute), x + cols[0], row, '15px Georgia, serif');
    text(ctx, SPECIES[e.id].name, x + cols[1], row, '15px Georgia, serif');
    text(ctx, e.kg.toFixed(2), x + cols[2], row, '15px Georgia, serif');
    text(ctx, String(e.cm), x + cols[3], row, '15px Georgia, serif');
    text(ctx, `${SPOTS[e.spot].name}, ${e.depth} m`, x + cols[4], row, '15px Georgia, serif');
    text(ctx, e.price.toFixed(2), x + width, row, '15px Georgia, serif', INK, 'right');
    row += 24;
  }
  if (entries.length > shown.length) text(ctx, `… and ${entries.length - shown.length} earlier`, x, row, 'italic 14px Georgia, serif', FADED);
  if (entries.length === 0) text(ctx, 'Nothing on the snow yet.', x, row, 'italic 15px Georgia, serif', FADED);
  return row;
}

export function drawNotebook(ctx, session) {
  ctx.fillStyle = 'rgba(16,20,28,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  paper(ctx, 50, 36, 580, 650);
  paper(ctx, 650, 36, 580, 650);
  text(ctx, `Day ${session.day}: the catch so far`, 80, 80, 'bold 24px Georgia, serif');
  const t = dayTotals(session.today);
  const end = catchTable(ctx, session.today, 80, 120, 520);
  text(ctx, `${t.count} fish, ${t.kg.toFixed(2)} kg, worth $${t.dollars.toFixed(2)}`, 80, Math.max(end + 16, 560), 'bold 17px Georgia, serif');
  const st = session.stats;
  text(ctx, `Bites ${st.bites} · hooked ${st.hooked} · set too early ${st.early} · too late ${st.late} · snapped ${st.snapped} · thrown ${st.thrown}`, 80, 640, 'italic 13px Georgia, serif', FADED);

  text(ctx, 'Field notes: how they bite', 680, 80, 'bold 24px Georgia, serif');
  let y = 112;
  for (const id of SPECIES_ORDER) {
    const s = SPECIES[id];
    const known = session.notes.has(id);
    drawFish(ctx, id, 712, y + 6, known ? 52 : 44, 1, { alpha: known ? 1 : 0.22 });
    text(ctx, known ? s.name : `${s.name} (not caught yet)`, 748, y, 'bold 15px Georgia, serif', known ? INK : FADED);
    text(ctx, s.latin, 748 + ctx.measureText(known ? s.name : `${s.name} (not caught yet)`).width + 10, y, 'italic 13px Georgia, serif', FADED);
    ctx.font = '13px Georgia, serif';
    const note = known ? s.read : `Heard at the shack: ${whereText(id)}; feeds ${hoursText(id)}.`;
    wrap(ctx, note, 450).slice(0, 2).forEach((l, i) => text(ctx, l, 748, y + 18 + i * 16, '13px Georgia, serif', known ? INK : FADED));
    y += 78;
  }
  text(ctx, 'L or Esc closes the notebook', 680, 668, 'italic 13px Georgia, serif', FADED);
  return [];
}

export function drawLedger(ctx, session, totals, message) {
  ctx.fillStyle = '#2b2a2e';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  paper(ctx, 40, 30, 610, 660);
  paper(ctx, 670, 30, 570, 660);
  text(ctx, `Day ${session.day} of ${SEASON_DAYS}: what the day was worth`, 70, 74, 'bold 24px Georgia, serif');
  const end = catchTable(ctx, session.today, 70, 112, 550);
  let y = Math.max(end + 14, 470);
  ctx.strokeStyle = INK;
  ctx.beginPath();
  ctx.moveTo(70, y - 16);
  ctx.lineTo(620, y - 16);
  ctx.stroke();
  text(ctx, `${totals.count} fish · ${totals.kg.toFixed(2)} kg`, 70, y + 4, 'bold 18px Georgia, serif');
  text(ctx, `sold for $${totals.dollars.toFixed(2)}`, 620, y + 4, 'bold 18px Georgia, serif', INK, 'right');
  if (totals.best) text(ctx, `Top sale: ${SPECIES[totals.best.id].name}, ${totals.best.kg.toFixed(2)} kg at ${SPOTS[totals.best.spot].name}, ${clockText(totals.best.minute)}`, 70, y + 32, 'italic 15px Georgia, serif', FADED);
  const st = session.stats;
  text(ctx, `Bites read: ${st.bites} · hooked ${st.hooked} · early ${st.early} · late ${st.late} · snapped ${st.snapped}`, 70, y + 56, 'italic 14px Georgia, serif', FADED);
  text(ctx, `Cash in the tin: $${session.money.toFixed(2)}`, 70, y + 96, 'bold 22px Georgia, serif', RED);

  text(ctx, "Odda's Bait Shack", 700, 74, 'bold 26px Georgia, serif');
  text(ctx, 'Open till the last truck leaves the ice', 702, 96, 'italic 14px Georgia, serif', FADED);
  const boxes = [];
  const kit = session.kit;
  y = 128;
  for (const item of SHOP_ITEMS) {
    const have = item.kind === 'upgrade' ? kit[item.id] : item.kind === 'daily' ? kit.thermos : kit.owned.has(item.id);
    const afford = session.money >= item.price;
    text(ctx, item.name, 700, y, 'bold 16px Georgia, serif', have ? FADED : INK);
    ctx.font = '13px Georgia, serif';
    wrap(ctx, item.blurb, 330).slice(0, 2).forEach((l, i) => text(ctx, l, 700, y + 18 + i * 16, '13px Georgia, serif', FADED));
    if (have) text(ctx, item.kind === 'daily' ? 'packed' : 'in the kit', 1200, y + 8, 'italic 15px Georgia, serif', FADED, 'right');
    else {
      button(ctx, `$${item.price}`, 1100, y - 14, 100, 30, afford);
      boxes.push({ id: `buy:${item.id}`, x: 1100, y: y - 14, w: 100, h: 30 });
    }
    y += 62;
  }
  text(ctx, `Lures: ${[...kit.owned].filter((i) => LURES[i]).map((i) => LURES[i].short).join(', ')}.  Lines: ${[...kit.owned].filter((i) => LINES[i]).map((i) => LINES[i].short).join(', ')}.`, 700, 586, 'italic 13px Georgia, serif', FADED);
  if (message) text(ctx, message, 700, 612, 'italic 15px Georgia, serif', RED);
  const last = session.day >= SEASON_DAYS;
  button(ctx, last ? 'Close the season' : `Walk out for day ${session.day + 1}`, 900, 632, 300, 38);
  boxes.push({ id: 'next', x: 900, y: 632, w: 300, h: 38 });
  return boxes;
}

export function drawSeasonEnd(ctx, session, best) {
  ctx.fillStyle = '#2b2a2e';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  paper(ctx, 190, 40, 900, 640);
  text(ctx, 'The season on Hollow Pine Lake', 230, 92, 'bold 30px Georgia, serif');
  let y = 140;
  ['day', 'fish', 'kg', 'sold', 'best fish'].forEach((h, i) => text(ctx, h, 230 + [0, 80, 160, 260, 380][i], y, 'italic 15px Georgia, serif', FADED));
  let all = [];
  for (const d of session.days) {
    y += 30;
    const t = d.totals;
    text(ctx, String(d.day), 230, y, '17px Georgia, serif');
    text(ctx, String(t.count), 310, y, '17px Georgia, serif');
    text(ctx, t.kg.toFixed(2), 390, y, '17px Georgia, serif');
    text(ctx, `$${t.dollars.toFixed(2)}`, 490, y, '17px Georgia, serif');
    text(ctx, t.best ? `${SPECIES[t.best.id].name}, ${t.best.kg.toFixed(2)} kg` : '-', 610, y, '17px Georgia, serif');
    all = all.concat(d.entries);
  }
  const total = dayTotals(all);
  y += 46;
  text(ctx, `${total.count} fish, ${total.kg.toFixed(2)} kg, $${total.dollars.toFixed(2)} at the shack. Cash left: $${session.money.toFixed(2)}.`, 230, y, 'bold 19px Georgia, serif');
  y += 30;
  text(ctx, `Species in the notebook: ${session.notes.size} of ${SPECIES_ORDER.length}.  Best day ever: $${best.toFixed(2)}.`, 230, y, 'italic 16px Georgia, serif', FADED);
  if (total.best) {
    const len = fishPixels(total.best.id, total.best.kg) * 2.4;
    drawFish(ctx, total.best.id, 640, y + 120, Math.min(420, len), 1, {});
    text(ctx, `The one for the wall: ${SPECIES[total.best.id].name}, ${total.best.kg.toFixed(2)} kg, ${total.best.cm} cm`, 640, y + 210, 'italic 17px Georgia, serif', INK, 'center');
  }
  button(ctx, 'Start a new season', 520, 620, 240, 38);
  return [{ id: 'restart', x: 520, y: 620, w: 240, h: 38 }];
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(16,20,28,0.5)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'Paused', VIEW.width / 2, VIEW.height / 2, 'bold 40px Georgia, serif', '#ece6d6', 'center');
  text(ctx, 'Esc or click to go on', VIEW.width / 2, VIEW.height / 2 + 34, 'italic 18px Georgia, serif', '#ece6d6', 'center');
  return [{ id: 'resume', x: 0, y: 0, w: VIEW.width, h: VIEW.height }];
}
