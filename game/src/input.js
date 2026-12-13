// Keyboard and mouse. Held controls are read every frame (rod-tip height, line out, reel, wind);
// one-shot actions (set the hook, open the map, clicks on pages) queue up until the loop takes them.
//
//   Mouse up/down or W/S  rod tip (jig)       Space (hold)        let line out
//   Left click / F        set the hook        Left button / Space  wind, while a fish is on
//   Right button / R      reel up             Wheel                small reel / drop steps
//   Q / E                 change lure / line   M map  L notebook  N head in  Esc pause

import { VIEW } from './config.js';

export function createInput(canvas) {
  const state = {
    mouseLift: 0.3,
    keyLift: null,
    mouseDown: false,
    rightDown: false,
    keys: new Set(),
    wheelReel: 0,
    wheelDrop: 0,
    pointer: { x: 0, y: 0 },
    queue: [],
  };

  const toCanvas = (event) => {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / VIEW.width, rect.height / VIEW.height);
    const ox = rect.left + (rect.width - VIEW.width * scale) / 2;
    const oy = rect.top + (rect.height - VIEW.height * scale) / 2;
    return { x: (event.clientX - ox) / scale, y: (event.clientY - oy) / scale };
  };

  canvas.addEventListener('mousemove', (event) => {
    const p = toCanvas(event);
    state.pointer = p;
    state.mouseLift = Math.min(1, Math.max(0, 1 - (p.y - 140) / 460));
    state.keyLift = null;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toCanvas(event);
    state.pointer = p;
    if (event.button === 0) {
      state.mouseDown = true;
      state.queue.push({ type: 'click', x: p.x, y: p.y });
    } else if (event.button === 2) state.rightDown = true;
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 0) state.mouseDown = false;
    else if (event.button === 2) state.rightDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      if (event.deltaY < 0) state.wheelReel = 0.25;
      else state.wheelDrop = 0.25;
    },
    { passive: false },
  );

  const ACTIONS = { KeyF: 'set', Enter: 'confirm', KeyM: 'map', KeyL: 'journal', KeyQ: 'lure', KeyE: 'line', KeyN: 'endday', Escape: 'pause', KeyP: 'pause' };
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    if (event.repeat) return;
    state.keys.add(event.code);
    if (ACTIONS[event.code]) state.queue.push({ type: ACTIONS[event.code] });
    if (event.code === 'Space') state.queue.push({ type: 'space' });
  });
  window.addEventListener('keyup', (event) => state.keys.delete(event.code));
  window.addEventListener('blur', () => {
    state.keys.clear();
    state.mouseDown = false;
    state.rightDown = false;
  });

  return {
    /** The held controls for this frame. */
    held(dt) {
      const k = state.keys;
      if (k.has('KeyW') || k.has('ArrowUp')) state.keyLift = Math.min(1, (state.keyLift ?? state.mouseLift) + dt * 3.2);
      else if (k.has('KeyS') || k.has('ArrowDown')) state.keyLift = Math.max(0, (state.keyLift ?? state.mouseLift) - dt * 3.2);
      state.wheelReel = Math.max(0, state.wheelReel - dt);
      state.wheelDrop = Math.max(0, state.wheelDrop - dt);
      const space = k.has('Space');
      return {
        lift: state.keyLift ?? state.mouseLift,
        drop: space || state.wheelDrop > 0,
        reel: state.rightDown || k.has('KeyR') || state.wheelReel > 0,
        wind: state.mouseDown || space || k.has('KeyR') || state.rightDown,
      };
    },
    /** One-shot actions since the last call. */
    take() {
      const out = state.queue;
      state.queue = [];
      return out;
    },
    pointer: () => state.pointer,
  };
}
