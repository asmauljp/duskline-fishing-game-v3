// Tiny WebAudio synth: oscillator blips and filtered noise splashes. No assets.
let ctx = null;
let muted = false;
// Deterministic noise source (no unseeded randomness anywhere in the game).
let noiseSeed = 22222;
function noiseRand() {
  noiseSeed = (noiseSeed * 1103515245 + 12345) & 0x7fffffff;
  return noiseSeed / 0x7fffffff;
}

export function setMuted(v) { muted = v; }
export function isMuted() { return muted; }

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch (e) { ctx = null; }
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = ensure(); if (!ac) return;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  g.gain.setValueAtTime(gain || 0.08, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  o.connect(g).connect(ac.destination);
  o.start(); o.stop(ac.currentTime + dur + 0.02);
}

function noise(dur, gain, freq) {
  if (muted) return;
  const ac = ensure(); if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (noiseRand() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buf;
  const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq || 900;
  const g = ac.createGain(); g.gain.value = gain || 0.12;
  src.connect(f).connect(g).connect(ac.destination);
  src.start();
}

export const sfx = {
  cast() { noise(0.25, 0.05, 2400); tone(520, 0.18, 'sine', 0.03, 880); },
  plop() { noise(0.18, 0.14, 700); tone(220, 0.14, 'sine', 0.06, 90); },
  nibble() { tone(740, 0.07, 'triangle', 0.045); },
  bite() { tone(980, 0.12, 'square', 0.05, 1320); noise(0.2, 0.12, 1000); },
  hook() { tone(660, 0.1, 'triangle', 0.07, 990); },
  reel() { tone(300 + noiseRand() * 120, 0.05, 'square', 0.018); },
  splash() { noise(0.45, 0.16, 850); },
  catchJingle() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.07), i * 95)); },
  snap() { noise(0.12, 0.18, 3200); tone(1400, 0.16, 'sawtooth', 0.05, 300); },
  coin() { tone(1320, 0.09, 'square', 0.04); setTimeout(() => tone(1760, 0.14, 'square', 0.04), 70); },
  buy() { tone(880, 0.1, 'triangle', 0.06); setTimeout(() => tone(1174, 0.16, 'triangle', 0.06), 80); },
  denied() { tone(196, 0.18, 'square', 0.05, 147); },
  click() { tone(600, 0.05, 'triangle', 0.04); },
};
