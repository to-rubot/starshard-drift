// Small synthesized sound effects through WebAudio — no audio files, so
// the game stays fully self-contained. Sounds start only after the
// player's first click or keypress, as browsers require.

let context = null;
let master = null;

export function initAudio() {
  if (context) { if (context.state === 'suspended') context.resume(); return; }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return;
  context = new AudioCtor();
  master = context.createGain();
  master.gain.value = 0.16;
  master.connect(context.destination);
}

function blip(freqFrom, freqTo, duration, type, volume) {
  if (!context || !master) return;
  const now = context.currentTime;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), now + duration);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain).connect(master);
  osc.start(now);
  osc.stop(now + duration);
}

export function soundShoot()   { blip(880, 320, 0.07, 'square', 0.25); }
export function soundHit()     { blip(220, 90, 0.08, 'sawtooth', 0.3); }
export function soundExplode() { blip(340, 40, 0.28, 'sawtooth', 0.5); }
export function soundHurt()    { blip(160, 50, 0.4, 'sawtooth', 0.6); }
export function soundDash()    { blip(300, 900, 0.12, 'sine', 0.35); }
export function soundGraze()   { blip(1200, 1600, 0.06, 'sine', 0.3); }
export function soundPowerup() { blip(520, 1040, 0.16, 'triangle', 0.45); }

export function soundPickup(chain) {
  // The pickup pitch climbs with the chain, so a good streak is audible.
  const step = Math.min(chain, 16);
  const freq = 540 * Math.pow(1.059, step);
  blip(freq, freq * 1.35, 0.09, 'triangle', 0.4);
}
