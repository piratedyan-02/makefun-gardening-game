// Synthesised Web Audio effects — no asset files, no network.
let ctx = null;
let master = null;
let noiseBuf = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.4;
  master.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const data = noiseBuf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
}

function noise(dur, filterFreq, gainVal, when = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const filt = ctx.createBiquadFilter();
  filt.type = 'lowpass';
  filt.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gainVal, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filt);
  filt.connect(g);
  g.connect(master);
  src.start(t);
  src.stop(t + dur);
}

function tone(freq0, freq1, dur, type, gainVal, when = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(1, freq1), t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gainVal, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + dur);
}

export const sfx = {
  // soft pop when a seed goes into the soil
  plant() {
    tone(300, 520, 0.1, 'sine', 0.28);
    noise(0.08, 900, 0.1);
  },
  // watery swoosh from the can
  water() {
    noise(0.22, 2400, 0.22);
    noise(0.18, 1200, 0.14, 0.08);
  },
  // happy little arpeggio when a crop is picked
  harvest() {
    tone(523, 523, 0.1, 'triangle', 0.3);
    tone(659, 659, 0.1, 'triangle', 0.3, 0.09);
    tone(784, 784, 0.18, 'triangle', 0.32, 0.18);
  },
  // dry pluck when a weed comes out
  weed() {
    tone(180, 90, 0.12, 'square', 0.18);
    noise(0.06, 1500, 0.12);
  },
  // chime when the season turns
  season() {
    tone(392, 392, 0.14, 'triangle', 0.3);
    tone(523, 523, 0.14, 'triangle', 0.3, 0.12);
    tone(659, 659, 0.24, 'triangle', 0.3, 0.24);
  },
  start() {
    tone(330, 660, 0.25, 'triangle', 0.3);
    noise(0.3, 2000, 0.1, 0.05);
  },
  over() {
    tone(392, 392, 0.25, 'triangle', 0.3);
    tone(523, 523, 0.25, 'triangle', 0.3, 0.22);
    tone(659, 659, 0.25, 'triangle', 0.3, 0.44);
    tone(784, 784, 0.5, 'triangle', 0.3, 0.66);
  },
};
