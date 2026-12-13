// The words on the sky, never on the water: day and clock, the hole, the tackle tied on, the
// day's tally, what the angler just said, the word for what the rod tip is doing, and the line
// gauge during a fight.

import { SEASON_DAYS, VIEW } from '../config.js';
import { clockText, lightName } from '../clock.js';
import { SPOTS } from '../lake.js';
import { LINES, LURES } from '../gear.js';
import { dayTotals, bedHere } from '../session.js';

const inkFor = (light) => (light > 0.5 ? '#1f242c' : '#ece6d6');
const softFor = (light) => (light > 0.5 ? 'rgba(31,36,44,0.72)' : 'rgba(236,230,214,0.75)');

export function drawHud(ctx, session, light, { hints }) {
  const ink = inkFor(light);
  const soft = softFor(light);
  ctx.fillStyle = ink;
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(`Day ${session.day} of ${SEASON_DAYS}`, 22, 38);
  ctx.font = '24px Georgia, serif';
  ctx.fillText(clockText(session.minute), 168, 38);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = soft;
  ctx.fillText(`${SPOTS[session.spot].name}, ${bedHere(session).toFixed(1)} m under the hole`, 22, 60);
  ctx.fillText(`${LURES[session.kit.lure].short} · ${LINES[session.kit.line].short}${session.kit.tungsten ? ' · tungsten' : ''}`, 22, 80);
  const left = Math.max(0, session.dayEnd - session.minute);
  const said = lightName(session.minute / 60);
  ctx.fillText(`${said[0].toUpperCase()}${said.slice(1)} · ${left < 90 ? `in at ${clockText(session.dayEnd)}, ${Math.ceil(left)} min left` : `out until ${clockText(session.dayEnd)}`}`, 22, 100);

  const t = dayTotals(session.today);
  ctx.textAlign = 'right';
  ctx.fillStyle = ink;
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(`${t.count} fish · ${t.kg.toFixed(2)} kg`, VIEW.width - 22, 38);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = soft;
  ctx.fillText(`worth $${t.dollars.toFixed(2)} at the shack · cash $${session.money.toFixed(2)}`, VIEW.width - 22, 60);
  if (t.best) ctx.fillText(`best: ${t.best.kg.toFixed(2)} kg ${t.best.id === 'laketrout' ? 'lake trout' : t.best.id}`, VIEW.width - 22, 80);
  ctx.textAlign = 'start';

  if (hints) {
    ctx.font = '13px Georgia, serif';
    ctx.fillStyle = soft;
    ctx.textAlign = 'right';
    const lines = [
      'Hold Space: let line out  ·  right button or R: reel up',
      'Mouse up and down: jig the rod tip, then hold it still',
      'Watch the tip. Click to set the hook; hold to wind',
      'Q lure · E line · M map · L notebook · N head in',
    ];
    lines.forEach((line, i) => ctx.fillText(line, VIEW.width - 22, 112 + i * 17));
    ctx.textAlign = 'start';
  }
}

/** What the angler says: a strip of paper over the sky. */
export function drawCaption(ctx, caption) {
  if (!caption) return;
  ctx.font = '17px Georgia, serif';
  const w = ctx.measureText(caption.text).width + 28;
  const x = 18;
  const y = 112;
  ctx.globalAlpha = Math.min(1, caption.t * 3);
  ctx.fillStyle = 'rgba(40,30,20,0.18)';
  ctx.fillRect(x + 3, y + 3, w, 30);
  ctx.fillStyle = '#efe7d3';
  ctx.fillRect(x, y, w, 30);
  ctx.fillStyle = '#2a2420';
  ctx.fillText(caption.text, x + 14, y + 20);
  ctx.globalAlpha = 1;
}

/** The word for what the tip is doing (tap, load, slack, THUMP), written beside it. */
export function drawTipWord(ctx, tip, label, light, time = 0) {
  if (!label) return;
  // Motion marks round the tip: short strokes for a tap, wide ones for a thump.
  const hard = label === label.toUpperCase();
  if (hard || label === 'tap' || label === 'tick' || label === 'run') {
    ctx.strokeStyle = inkFor(light);
    ctx.lineWidth = hard ? 2 : 1.4;
    const r = hard ? 14 : 9;
    for (let i = 0; i < 2; i += 1) {
      const rr = r + i * 6 + Math.sin(time * 30) * 1.5;
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, rr, -0.5, 0.5);
      ctx.moveTo(tip.x + Math.cos(Math.PI - 0.5) * rr, tip.y + Math.sin(Math.PI - 0.5) * rr);
      ctx.arc(tip.x, tip.y, rr, Math.PI - 0.5, Math.PI + 0.5);
      ctx.stroke();
    }
    ctx.lineWidth = 1;
  }
  ctx.fillStyle = inkFor(light);
  ctx.font = label === label.toUpperCase() ? 'bold 18px Georgia, serif' : 'italic 17px Georgia, serif';
  ctx.fillText(label === 'slack' || label === 'lift' ? `${label} ↑` : label, tip.x + 12, tip.y - 8);
}

/**
 * The line gauge during a fight: a half-dial over the angler from slack to the line's breaking
 * point, the needle at the tension, the strain built so far as a red fill, the fish's runs counted.
 */
export function drawLineGauge(ctx, fight, lineId, light) {
  const cx = 604;
  const cy = 180;
  const r = 34;
  const ink = inkFor(light);
  ctx.lineWidth = 6;
  const zones = [
    [0, 0.14, '#7b8794'],
    [0.14, 0.8, '#6f9a5a'],
    [0.8, 1, '#d39a3c'],
    [1, 1.4, '#c4452c'],
  ];
  for (const [a, b, colour] of zones) {
    ctx.strokeStyle = colour;
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI + (a / 1.4) * Math.PI, Math.PI + (b / 1.4) * Math.PI);
    ctx.stroke();
  }
  const na = Math.PI + (Math.min(1.4, fight.tension) / 1.4) * Math.PI;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(na) * (r + 4), cy + Math.sin(na) * (r + 4));
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.fillStyle = ink;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(LINES[lineId].short, cx, cy + 15);
  if (fight.strain > 0.02) {
    ctx.fillStyle = '#c4452c';
    ctx.fillRect(cx - 30, cy + 21, 60 * Math.min(1, fight.strain), 4);
    ctx.strokeStyle = ink;
    ctx.strokeRect(cx - 30, cy + 21, 60, 4);
  }
  ctx.font = 'italic 14px Georgia, serif';
  ctx.fillStyle = ink;
  ctx.fillText(fight.mode === 'run' ? 'it runs: ease off' : fight.tension < 0.2 ? 'slack: keep it tight' : 'it tires: wind', cx, cy - r - 10);
  ctx.textAlign = 'start';
}
