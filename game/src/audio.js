// All sound is synthesised with WebAudio: short blips, chimes and a little
// fanfare. No audio files, no network. The context is created lazily on the
// first user gesture (browsers block audio before one); in a headless run it
// simply stays silent.
let context = null;
let muted = false;

function ensureContext() {
  if (context !== null) return context;
  try {
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
  } catch {
    context = null;
  }
  return context;
}

function tone(freq, start, duration, type, volume) {
  const ctx = ensureContext();
  if (ctx === null || muted) return;
  if (ctx.state === 'suspended') void ctx.resume();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + duration + 0.05);
}

export function createAudio() {
  return {
    unlock() {
      ensureContext();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    click() {
      tone(660, 0, 0.07, 'triangle', 0.12);
    },
    hover() {
      tone(880, 0, 0.04, 'sine', 0.05);
    },
    locked() {
      tone(140, 0, 0.16, 'square', 0.1);
      tone(110, 0.1, 0.2, 'square', 0.08);
    },
    light() {
      // A rising three-note chime when a lamp catches.
      tone(523.25, 0, 0.22, 'sine', 0.14);
      tone(659.25, 0.09, 0.22, 'sine', 0.14);
      tone(783.99, 0.18, 0.4, 'sine', 0.16);
    },
    key() {
      tone(1046.5, 0, 0.12, 'triangle', 0.12);
      tone(1318.5, 0.08, 0.2, 'triangle', 0.1);
    },
    win() {
      // A small fanfare for all three lights.
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
      notes.forEach((freq, index) => tone(freq, index * 0.13, 0.3, 'triangle', 0.14));
    },
  };
}
