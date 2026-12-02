// audio.js — tiny WebAudio garden sounds, made in code: a soft plip for
// planting, a splash for watering, a happy arpeggio for the market stall.
// No audio files, and nothing plays until the player first clicks.

let ctx = null;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, at, dur, type = 'sine', gain = 0.08) {
  const ac = ensureCtx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t0 = ac.currentTime + at;
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur);
}

export const sfx = {
  plant() {
    tone(392, 0, 0.12, 'triangle');
    tone(523, 0.07, 0.14, 'triangle');
  },
  water() {
    tone(740, 0, 0.09, 'sine', 0.05);
    tone(659, 0.06, 0.09, 'sine', 0.05);
    tone(587, 0.12, 0.12, 'sine', 0.05);
  },
  harvest() {
    tone(523, 0, 0.1, 'triangle');
    tone(659, 0.06, 0.1, 'triangle');
    tone(784, 0.12, 0.16, 'triangle');
  },
  coin() {
    tone(988, 0, 0.09, 'square', 0.045);
    tone(1319, 0.07, 0.18, 'square', 0.045);
  },
  thud() {
    tone(146, 0, 0.14, 'sine', 0.09);
  },
  dawn() {
    tone(440, 0, 0.14, 'sine', 0.05);
    tone(554, 0.1, 0.14, 'sine', 0.05);
    tone(659, 0.2, 0.22, 'sine', 0.05);
  },
};
