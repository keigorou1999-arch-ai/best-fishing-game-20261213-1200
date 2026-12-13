// Composes one frame of the lake: sky, shanty, snow and ice, the water column with its bed and
// fish, the rod and line, the flasher, the catch on the snow, a landing on the scale, and the
// words on the sky. Also the vertical scale that maps depth in metres to screen rows.

import { HOLE_X, ROWS, VIEW, VIEW_HALF_M } from '../config.js';
import { daylight } from '../clock.js';
import { SPOTS, deepestInView } from '../lake.js';
import { biter } from '../school.js';
import { biteSignal } from '../bite.js';
import { bedHere, hourOf } from '../session.js';
import { drawSky } from './sky.js';
import { drawAngler, drawCatchOnSnow, drawHole, drawLanding, drawLantern, drawShanty, drawSnowAndIce, rodGeometry } from './surface.js';
import { drawWater, xToScreen } from './water.js';
import { drawFish, fishPixels } from './fish.js';
import { drawLine, drawLure } from './line.js';
import { drawFlasher } from './flasher.js';
import { drawCaption, drawHud, drawLineGauge, drawTipWord } from './hud.js';

/** Depth (m) to screen y for a spot: the deepest bed in view sits just above the bottom edge. */
export function depthScale(spotId) {
  const deepest = deepestInView(spotId, VIEW_HALF_M);
  const perMetre = (VIEW.height - ROWS.bedMargin - ROWS.waterTop) / deepest;
  return { deepest, perMetre, toY: (d) => ROWS.waterTop + d * perMetre };
}

/** Nose direction to { heading, angle } for drawFish, so a fish never swims upside down. */
function facing(theta) {
  return Math.cos(theta) >= 0 ? { heading: 1, angle: theta } : { heading: -1, angle: theta - Math.PI };
}

function darkAt(depth, deepest, light) {
  return Math.min(0.8, (depth / (deepest + 3)) * 0.55 + (1 - light) * 0.45);
}

export function drawScene(ctx, session, time, { hints = false, hud = true } = {}) {
  const hour = hourOf(session);
  const light = daylight(hour);
  const scale = depthScale(session.spot);
  const rig = session.rig;
  const fight = session.fight;

  drawSky(ctx, hour, time);
  drawSnowAndIce(ctx, light, SPOTS[session.spot].name);
  const stirring = session.fight ? 0.55 + 0.45 * session.fight.shake : 0;
  const biting = session.school.fish.find((f) => f.state === 'bite');
  const bitingSignal = biting ? biteSignal(biting.bite) : null;
  drawHole(ctx, light, Math.max(stirring, bitingSignal ? Math.min(1, bitingSignal.dip + bitingSignal.slack) * 0.8 : 0), time);
  drawWater(ctx, session.spot, light, scale.toY, scale.deepest, time);
  drawShanty(ctx, light, time);
  drawLantern(ctx, light);

  // The school.
  const fishOnLure = biter(session.school);
  for (const fish of session.school.fish) {
    const len = fishPixels(fish.id, fish.kg);
    let px = xToScreen(fish.x);
    const py = scale.toY(fish.depth);
    const heading = fish.heading >= 0 ? 1 : -1;
    if (fish.state === 'bite' || fish.state === 'inspect') px = HOLE_X - heading * (len / 2 + (fish.state === 'bite' ? 1 : 9));
    const bend = Math.sin(fish.phase * 2.4) * (fish.state === 'leave' ? 0.8 : 0.35);
    drawFish(ctx, fish.id, px, py, len, heading, { bend, alpha: fish.fade ?? 1, dark: darkAt(fish.depth, scale.deepest, light), seed: fish.uid * 13 });
  }

  const signal = fishOnLure ? biteSignal(fishOnLure.bite) : { dip: 0, slack: 0, label: '' };
  const rod = rodGeometry({
    lift: rig.lift,
    dip: signal.dip,
    slack: signal.slack,
    tension: fight ? fight.tension : 0,
    sweep: session.sweep,
  });

  // Line, and on its end the lure or the fish.
  if (fight) {
    const len = fishPixels(fight.id, fight.kg);
    const fx = xToScreen(fight.x);
    const fy = scale.toY(fight.depth);
    const towardHole = Math.atan2(ROWS.waterTop - fy, HOLE_X - fx);
    const theta = fight.mode === 'run' ? Math.atan2(0.5, fight.runDir) : towardHole + Math.sin(time * 9) * 0.25 * fight.shake;
    const { heading, angle } = facing(theta);
    const nose = { x: fx + Math.cos(theta) * len * 0.5, y: fy + Math.sin(theta) * len * 0.5 };
    drawLine(ctx, rod.tip, nose, { tension: fight.tension, light });
    drawFish(ctx, fight.id, fx, fy, len, heading, { angle, bend: Math.sin(time * 18) * fight.shake, dark: darkAt(fight.depth, scale.deepest, light) * 0.7 });
  } else if (!session.landing) {
    const lureY = scale.toY(rig.lureDepth);
    const lure = { x: HOLE_X, y: rig.lineOut > 0.02 ? lureY : ROWS.waterTop - 6 };
    drawLine(ctx, rod.tip, lure, { slack: signal.slack + (rig.onBed ? 0.4 : 0), light });
    drawLure(ctx, session.kit.lure, lure.x, lure.y, { swing: rig.swing, light, time });
  }

  drawAngler(ctx, light, rod, fight !== null || rig.reeling, time);
  drawCatchOnSnow(ctx, session.today, light);

  // The flasher sees what is in its cone under the hole.
  const marks = [];
  for (const fish of session.school.fish) {
    const cone = 0.35 + fish.depth * 0.18;
    if (Math.abs(fish.x) < cone) marks.push({ depth: fish.depth, strength: Math.min(1, fish.kg / 2 + 0.25 - Math.abs(fish.x) / cone * 0.3) });
  }
  if (fight) marks.push({ depth: fight.depth, strength: 1 });
  drawFlasher(ctx, { bed: bedHere(session), lureDepth: rig.lureDepth, lureIn: rig.lineOut > 0.05 && !fight, marks, light });

  if (session.landing) drawLanding(ctx, session.landing, light);
  if (!hud) return;
  drawHud(ctx, session, light, { hints });
  if (fight) drawLineGauge(ctx, fight, session.kit.line, light);
  drawTipWord(ctx, rod.tip, fight ? (fight.mode === 'run' ? 'run' : '') : signal.label, light, time);
  drawCaption(ctx, session.caption);

  if (session.moving) {
    const k = Math.min(1, session.moving.t / 0.5) * Math.min(1, (1.6 - session.moving.t) / 0.4);
    ctx.fillStyle = `rgba(236,230,214,${(0.92 * k).toFixed(3)})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.globalAlpha = k;
    ctx.fillStyle = '#2a2420';
    ctx.font = 'italic 28px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Walking out to ${SPOTS[session.moving.to].name}, drilling a new hole…`, VIEW.width / 2, VIEW.height / 2 - 8);
    ctx.font = '17px Georgia, serif';
    ctx.fillText(`${session.moving.cost} minutes ${session.kit.auger ? 'with the power auger' : 'with the hand auger'}`, VIEW.width / 2, VIEW.height / 2 + 24);
    ctx.textAlign = 'start';
    ctx.globalAlpha = 1;
  }
}
