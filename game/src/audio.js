// Every sound Updrift makes, synthesized on the spot with the Web Audio API: no files, no network.
// The context is created on the first gesture (browsers refuse to start it before one) and each
// effect is a handful of oscillators and a short noise burst shaped by a gain envelope.

export function createAudio() {
  let ctx = null;
  let master = null;
  let noise = null;

  function unlock() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.34;
    master.connect(ctx.destination);
    // One second of white noise, reused by every percussive sound.
    const frames = ctx.sampleRate;
    noise = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < frames; i += 1) data[i] = Math.random() * 2 - 1;
    return ctx;
  }

  /** A shaped tone, `freq` hertz sliding to `to` over `dur` seconds. */
  function tone(freq, dur, { type = 'sine', gain = 0.2, to = freq, delay = 0 } = {}) {
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (to !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  /** A filtered noise burst: the crunch of stone giving way. */
  function burst(dur, { freq = 800, q = 1.2, gain = 0.25, delay = 0 } = {}) {
    if (!ctx || !noise) return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, freq * 0.45), t + dur);
    filter.Q.value = q;
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(amp).connect(master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  return {
    unlock,
    /** Mining a block: a short crunch that lowers in pitch. */
    dig() {
      burst(0.11, { freq: 620 + Math.random() * 220, q: 0.9, gain: 0.3 });
    },
    /** Setting a block: a hollow tick. */
    place() {
      tone(190, 0.07, { type: 'triangle', gain: 0.14 });
      burst(0.05, { freq: 1800, q: 2, gain: 0.12 });
    },
    /** A shard: a bright three-note lift, rising with each shard found. */
    shard(found) {
      const base = 520 + found * 34;
      tone(base, 0.16, { type: 'triangle', gain: 0.16 });
      tone(base * 1.5, 0.2, { type: 'sine', gain: 0.12, delay: 0.06 });
      tone(base * 2, 0.26, { type: 'sine', gain: 0.1, delay: 0.12 });
    },
    /** The drift is about to turn: two flat knocks. */
    warn() {
      tone(240, 0.1, { type: 'square', gain: 0.1 });
      tone(240, 0.1, { type: 'square', gain: 0.1, delay: 0.18 });
    },
    /** The drift turns: a wind that sweeps the other way. */
    turn(up) {
      burst(0.55, { freq: up ? 260 : 1500, q: 0.6, gain: 0.24 });
      tone(up ? 120 : 260, 0.5, { type: 'sine', gain: 0.14, to: up ? 320 : 90 });
    },
    /** Carried off into the sky. */
    lost() {
      tone(330, 0.5, { type: 'sine', gain: 0.16, to: 70 });
      tone(220, 0.7, { type: 'triangle', gain: 0.1, to: 50, delay: 0.1 });
    },
    /** All eight shards. */
    win() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.4, { type: 'triangle', gain: 0.13, delay: i * 0.11 }));
      tone(1567.98, 0.7, { type: 'sine', gain: 0.1, delay: 0.46 });
    },
  };
}
