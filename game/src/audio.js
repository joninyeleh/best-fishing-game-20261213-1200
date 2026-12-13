// audio.js — every sound is synthesized with WebAudio: cast whoosh, bobber
// plip, bite alarm, reel clicks, splash, coin and catch jingle. No files,
// no network. The context starts on the first user gesture, as browsers ask.

import { G } from './state.js';

let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx || G.muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, vol, filterFreq, delay = 0) {
  if (!ctx || G.muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

export const sfx = {
  cast() { noise(0.35, 0.12, 1800); tone(520, 0.3, 'sine', 0.05, 980); },
  plip() { tone(740, 0.12, 'sine', 0.16, 320); noise(0.08, 0.06, 2400); },
  nibble() { tone(980, 0.07, 'sine', 0.1, 700); },
  bite() { tone(1180, 0.14, 'triangle', 0.22, 1500); tone(1180, 0.14, 'triangle', 0.2, 1500, 0.16); noise(0.2, 0.14, 1600); },
  hook() { tone(300, 0.16, 'triangle', 0.2, 640); noise(0.25, 0.16, 1200); },
  reelClick() { tone(1900, 0.03, 'square', 0.035); },
  splash(big = false) { noise(big ? 0.55 : 0.3, big ? 0.3 : 0.16, 900); tone(220, 0.25, 'sine', 0.08, 90); },
  snap() { tone(1400, 0.1, 'sawtooth', 0.14, 200); noise(0.15, 0.12, 3000); },
  coin() { tone(1320, 0.09, 'square', 0.08); tone(1760, 0.16, 'square', 0.08, null, 0.08); },
  buy() { sfx.coin(); tone(880, 0.2, 'triangle', 0.12, null, 0.05); },
  denied() { tone(220, 0.18, 'triangle', 0.14, 180); },
  catchJingle(rarity = 1) {
    const notes = [523, 659, 784, 1047, 1319];
    const count = 2 + rarity;
    for (let i = 0; i < count; i++) tone(notes[i], 0.28, 'triangle', 0.16, null, i * 0.11);
    noise(0.4, 0.1, 1000);
  },
  release() { tone(660, 0.3, 'sine', 0.12, 990); noise(0.3, 0.1, 1100, 0.1); },
  quest() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.3, 'triangle', 0.15, null, i * 0.12)); },
};
