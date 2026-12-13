// Boot and the one loop. Input is read every frame, the season advances in fixed 1/60 s steps,
// and the frame is drawn at 1280x720 and letterboxed to the window. Screens: title, play, map,
// notebook, pause, ledger (the evening at the shack) and the season's end.
//
// ?seed=N fixes the lake's luck. ?shot=cover|bite|land|ledger stages that scene from shots.js
// instead of running the loop, draws it twice and sets window.__shotReady for a screenshot.

import { BEST_KEY, DAY_START, STEP, VIEW } from './config.js';
import { createRandom } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { bedHere, buy, closeDay, createSession, cycleGear, moveTo, nextDay, say, setHook, stepSession } from './session.js';
import { biteSignal } from './bite.js';
import { drawScene } from './draw/scene.js';
import { drawLedger, drawMap, drawNotebook, drawPause, drawSeasonEnd, drawTitle } from './draw/pages.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

/** Sizes the canvas to the window and sets the transform that draws 1280x720 letterboxed in it. */
function frameTransform() {
  const dpr = window.devicePixelRatio || 1;
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const s = Math.min(w / VIEW.width, h / VIEW.height);
  ctx.restore();
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#15181d';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(s * dpr, 0, 0, s * dpr, ((w - VIEW.width * s) / 2) * dpr, ((h - VIEW.height * s) / 2) * dpr);
  ctx.beginPath();
  ctx.rect(0, 0, VIEW.width, VIEW.height);
  ctx.clip();
}

function readBest() {
  try {
    return Number.parseFloat(window.localStorage.getItem(BEST_KEY) ?? '0') || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best day then lasts this visit only.
  }
}

const hit = (boxes, x, y) => boxes.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) ?? null;

function runShot(name) {
  const staged = stageShot(name, seed);
  let painted = 0;
  function paint() {
    frameTransform();
    drawScene(ctx, staged.session, staged.time, { hints: staged.hints, hud: staged.hud !== false });
    if (staged.page === 'ledger') drawLedger(ctx, staged.session, staged.totals, staged.message);
    if (staged.page === 'title') drawTitle(ctx, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  const audio = createAudio();
  let session = createSession(createRandom(seed));
  session.minute = DAY_START + 70;
  let screen = 'title';
  let boxes = [];
  let totals = null;
  let shopMessage = '';
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let time = 0;
  let playedSeconds = 0;

  function begin() {
    session = createSession(createRandom(seed + Math.floor(time * 1000)));
    screen = 'play';
    playedSeconds = 0;
    say(session, 'Day 1 at Weed Flats. Hold Space to let the jig down.', 4);
    // Play-test starts: ?debug&minute=990&spot=point&lure=spoon&line=8lb
    if (params.has('debug')) {
      if (params.get('minute')) session.minute = Number(params.get('minute'));
      if (params.get('spot')) session.spot = params.get('spot');
      for (const key of ['lure', 'line']) {
        const id = params.get(key);
        if (id) {
          session.kit.owned.add(id);
          session.kit[key] = id;
        }
      }
    }
  }

  // ?debug exposes a read-only probe for automated play-tests.
  if (params.has('debug')) {
    window.__probe = () => {
      const f = session.school.fish.find((x) => x.state === 'bite');
      return {
        screen,
        minute: session.minute,
        bite: f ? biteSignal(f.bite) : null,
        fight: session.fight ? { mode: session.fight.mode, tension: session.fight.tension, depth: session.fight.depth, strain: session.fight.strain } : null,
        landing: session.landing !== null,
        lure: session.rig.lureDepth,
        bed: bedHere(session),
        fish: session.school.fish.map((x) => `${x.id}:${x.state}`),
        today: session.today.length,
        stats: session.stats,
        caption: session.caption?.text ?? '',
      };
    };
  }

  function handle(action) {
    if (action.type !== 'click' || screen !== 'play') audio.start();
    if (action.type === 'click') audio.start();
    if (screen === 'title') {
      if (action.type === 'click' || action.type === 'confirm' || action.type === 'space') begin();
      return;
    }
    if (screen === 'pause') {
      if (action.type === 'pause' || action.type === 'click' || action.type === 'confirm') screen = 'play';
      return;
    }
    if (screen === 'map') {
      if (action.type === 'map' || action.type === 'pause') screen = 'play';
      else if (action.type === 'click') {
        const b = hit(boxes, action.x, action.y);
        if (b && b.id.startsWith('spot:')) {
          moveTo(session, b.id.slice(5));
          screen = 'play';
        }
      }
      return;
    }
    if (screen === 'notebook') {
      if (action.type === 'journal' || action.type === 'pause' || action.type === 'click') screen = 'play';
      return;
    }
    if (screen === 'ledger') {
      if (action.type === 'click') {
        const b = hit(boxes, action.x, action.y);
        if (b && b.id.startsWith('buy:')) shopMessage = buy(session, b.id.slice(4));
        else if (b && b.id === 'next') {
          shopMessage = '';
          if (nextDay(session)) screen = 'play';
          else screen = 'season';
        }
      }
      return;
    }
    if (screen === 'season') {
      if (action.type === 'click' && hit(boxes, action.x, action.y)) begin();
      return;
    }
    // Play.
    if (action.type === 'click' || action.type === 'set') setHook(session);
    else if (action.type === 'map' && !session.fight && !session.landing) screen = 'map';
    else if (action.type === 'journal') screen = 'notebook';
    else if (action.type === 'pause') screen = 'pause';
    else if (action.type === 'lure') cycleGear(session, 'lure');
    else if (action.type === 'line') cycleGear(session, 'line');
    else if (action.type === 'endday' && !session.fight && !session.landing) session.minute = session.dayEnd;
  }

  function endDay() {
    totals = closeDay(session);
    if (totals.dollars > best) {
      best = totals.dollars;
      saveBest(best);
    }
    screen = 'ledger';
    status.textContent = `Day ${session.day} over: ${totals.count} fish, ${totals.kg.toFixed(2)} kilograms, sold for ${totals.dollars.toFixed(2)} dollars.`;
  }

  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    time += elapsed;
    for (const action of input.take()) handle(action);
    const held = input.held(elapsed);

    if (screen === 'play') {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        playedSeconds += STEP;
        const result = stepSession(session, held, STEP);
        audio.play(session.events);
        if (result === 'dayover') {
          endDay();
          break;
        }
      }
    } else accumulator = 0;
    audio.frame(elapsed, { winding: screen === 'play' && (held.wind && session.fight !== null || held.reel), tension: session.fight?.tension ?? 0.3, light: 1 });

    frameTransform();
    if (screen === 'ledger' || screen === 'season') {
      boxes = screen === 'ledger' ? drawLedger(ctx, session, totals, shopMessage) : drawSeasonEnd(ctx, session, best);
    } else {
      drawScene(ctx, session, time, { hints: screen === 'play' && session.day === 1 && playedSeconds < 75, hud: screen !== 'title' });
      if (screen === 'title') boxes = drawTitle(ctx, best);
      else if (screen === 'map') boxes = drawMap(ctx, session, input.pointer());
      else if (screen === 'notebook') boxes = drawNotebook(ctx, session);
      else if (screen === 'pause') boxes = drawPause(ctx);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
