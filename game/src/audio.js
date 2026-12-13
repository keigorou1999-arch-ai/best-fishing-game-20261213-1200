// Every sound is made here with Web Audio, no sound files: wind over the ice, the lake ice
// booming as it settles, the reel's ratchet, the drag zipping on a run, a snapped line, the
// splash at the hole and the thud of a fish on snow. Starts on the first key or click.

export function createAudio() {
  let ctx = null;
  let master = null;
  let wind = null;
  let noise = null;
  let nextBoom = 12;
  let reelPhase = 0;

  function makeNoise() {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  function start() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    noise = makeNoise();
    // Wind: looped noise through a slow-moving band-pass.
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 420;
    band.Q.value = 0.6;
    const gain = ctx.createGain();
    gain.gain.value = 0.05;
    src.connect(band).connect(gain).connect(master);
    src.start();
    wind = { band, gain };
  }

  function burst(duration, type, freq, q, level, when = 0) {
    const t = ctx.currentTime + when;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(level, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    src.connect(f).connect(g).connect(master);
    src.start(t, Math.random());
    src.stop(t + duration + 0.05);
  }

  function tone(from, to, duration, type, level, when = 0) {
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + duration);
    const g = ctx.createGain();
    g.gain.setValueAtTime(level, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + duration + 0.05);
  }

  const SOUNDS = {
    sweep: () => burst(0.18, 'highpass', 1800, 0.7, 0.18),
    bite: () => tone(1400, 900, 0.05, 'triangle', 0.12),
    hooked: () => tone(110, 60, 0.25, 'sine', 0.5),
    run: () => {
      for (let i = 0; i < 14; i += 1) burst(0.02, 'bandpass', 3200, 4, 0.12, i * 0.035);
    },
    splash: () => burst(0.5, 'lowpass', 900, 0.8, 0.45),
    snap: () => tone(1900, 300, 0.22, 'sawtooth', 0.22),
    thrown: () => tone(500, 300, 0.12, 'triangle', 0.1),
    land: () => {
      burst(0.15, 'lowpass', 300, 1, 0.5);
      tone(620, 180, 0.4, 'sine', 0.12, 0.25);
    },
    auger: () => {
      for (let i = 0; i < 8; i += 1) burst(0.2, 'bandpass', 160 + i * 6, 3, 0.25, i * 0.17);
      burst(0.4, 'lowpass', 700, 1, 0.35, 1.4);
    },
  };

  return {
    start,
    /** Plays the named one-shot sounds. */
    play(names) {
      if (!ctx) return;
      for (const name of names) SOUNDS[name]?.();
    },
    /**
     * Per-frame bed: wind that rises after dark, the reel ratchet while winding (faster under more
     * tension) and now and then the ice booming somewhere out on the lake.
     */
    frame(dt, { winding, tension, light }) {
      if (!ctx) return;
      wind.gain.gain.value = 0.035 + 0.03 * (1 - light);
      wind.band.frequency.value = 330 + 160 * Math.sin(ctx.currentTime * 0.13);
      if (winding) {
        reelPhase += dt * (11 + 10 * Math.min(1.4, tension));
        if (reelPhase >= 1) {
          reelPhase -= 1;
          burst(0.012, 'bandpass', 2400, 6, 0.09);
        }
      }
      nextBoom -= dt;
      if (nextBoom <= 0) {
        nextBoom = 18 + Math.random() * 30;
        tone(240, 55, 1.6, 'sine', 0.16);
        burst(1.2, 'lowpass', 160, 2, 0.2);
      }
    },
  };
}
