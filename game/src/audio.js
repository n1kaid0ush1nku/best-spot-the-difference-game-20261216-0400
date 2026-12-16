// audio.js — tiny WebAudio post-office sounds, all synthesized: a stamp
// thump for a find, a paper tear for a mistake, a little fanfare when a
// postcard is complete. Nothing is loaded; the context wakes on first input.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

/** Create/resume the context. Call from a user gesture. */
export function wakeAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

function tone(freq, at, dur, type = 'sine', gain = 0.16, slideTo = null) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(gain, t + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.05);
}

function noise(at, dur, gain = 0.1, freq = 900) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + at;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const amp = ctx.createGain(); amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t);
}

export const sfx = {
  click() { tone(660, 0, 0.07, 'triangle', 0.08); },
  find(chain = 0) {
    noise(0, 0.09, 0.12, 500);                       // the stamp lands
    const base = 523 * Math.pow(2, Math.min(chain, 6) / 12);
    tone(base, 0.02, 0.22, 'triangle', 0.16);
    tone(base * 1.5, 0.09, 0.26, 'triangle', 0.14);
  },
  mistake() { noise(0, 0.16, 0.1, 2400); tone(196, 0, 0.22, 'sawtooth', 0.05, 147); },
  hint() { tone(1180, 0, 0.3, 'sine', 0.1, 1760); tone(1560, 0.12, 0.3, 'sine', 0.08); },
  tick() { tone(990, 0, 0.05, 'square', 0.035); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.4, 'triangle', 0.16)); noise(0.5, 0.25, 0.06, 700); },
  lose() { [392, 349, 311, 262].forEach((f, i) => tone(f, i * 0.17, 0.34, 'triangle', 0.13)); },
};
