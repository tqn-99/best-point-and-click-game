// audio.js — the game's whole soundtrack in one file: short synthesized
// blips from the Web Audio API, no audio files to ship. Created lazily on
// the first user gesture, so it never blocks loading or autoplay policy.
'use strict';

let audioCtx = null;

function ensureAudio() {
  if (audioCtx) return audioCtx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  } catch (e) { audioCtx = null; }
  return audioCtx;
}

function tone(freq, dur, type, vol, when) {
  const ctx = ensureAudio();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume();
  const t0 = ctx.currentTime + (when || 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain); gain.connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function playBlip(freq, dur) { tone(freq || 600, dur || 0.05, 'sine', 0.10); }
function playStep() { tone(180, 0.05, 'triangle', 0.05); }
function playChime() { tone(660, 0.12, 'sine', 0.12); tone(880, 0.18, 'sine', 0.12, 0.09); }
function playLeverClunk() { tone(140, 0.16, 'square', 0.10); tone(90, 0.22, 'triangle', 0.12, 0.08); }
function playWinArpeggio() {
  [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.28, 'sine', 0.12, i * 0.13); });
}
