// CINDERLIGHT — audio: tiny WebAudio synth, no sound files, no network.
// One job: make bleeps for chop, pickup, craft, bite, howl and win.
let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch (e) {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted || !ensureAudio()) return;
  const t0 = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol || 0.12, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  chop() { tone(180, 0.09, 'square', 0.1, 90); },
  pickup() { tone(660, 0.1, 'sine', 0.12, 990); },
  craft() { tone(440, 0.12, 'triangle', 0.12, 660); tone(660, 0.14, 'triangle', 0.1, 880); },
  bite() { tone(140, 0.18, 'sawtooth', 0.14, 60); },
  howl() { tone(520, 0.7, 'sine', 0.07, 780); },
  hit() { tone(220, 0.08, 'square', 0.1, 160); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.12), i * 140)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'sine', 0.1), i * 160)); },
};

export function toggleMute() {
  muted = !muted;
  return muted;
}
