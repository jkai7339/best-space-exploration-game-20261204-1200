// Synthesised sound, no audio files: a tiny WebAudio kit for thrust, scans,
// pickups, alarms and the win fanfare. Created lazily on the first user
// gesture, so browsers' autoplay rules never block the game.
export function createAudio() {
  return { ctx: null, muted: false, thrustOsc: null, thrustGain: null };
}

function ensure(audio) {
  if (audio.ctx) return audio.ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  audio.ctx = new AC();
  return audio.ctx;
}

function blip(audio, freq, dur, type, gain, slideTo) {
  if (audio.muted) return;
  const ctx = ensure(audio);
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  g.gain.setValueAtTime(gain || 0.08, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur + 0.02);
}

export function playScan(audio) { blip(audio, 520, 0.5, 'sine', 0.07, 1040); }
export function playPickup(audio) { blip(audio, 880, 0.18, 'triangle', 0.08, 1320); }
export function playSurveyed(audio) {
  blip(audio, 660, 0.16, 'triangle', 0.09);
  setTimeout(() => blip(audio, 990, 0.22, 'triangle', 0.09), 130);
}
export function playBeacon(audio) {
  blip(audio, 440, 0.4, 'sine', 0.09, 880);
  setTimeout(() => blip(audio, 660, 0.5, 'sine', 0.09, 1320), 220);
}
export function playHit(audio) { blip(audio, 140, 0.25, 'sawtooth', 0.12, 60); }
export function playWin(audio) {
  [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(audio, f, 0.35, 'triangle', 0.09), i * 160));
}
export function playFlare(audio) { blip(audio, 220, 0.6, 'sawtooth', 0.06, 110); }
export function playClick(audio) { blip(audio, 700, 0.07, 'square', 0.04); }

/** A soft engine hum while thrusting; call every frame with the thrust flag. */
export function setThrust(audio, on) {
  const ctx = ensure(audio);
  if (!ctx || audio.muted) {
    if (audio.thrustOsc) { try { audio.thrustOsc.stop(); } catch { /* already stopped */ } audio.thrustOsc = null; }
    return;
  }
  if (on && !audio.thrustOsc) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(55, ctx.currentTime);
    g.gain.setValueAtTime(0.035, ctx.currentTime);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start();
    audio.thrustOsc = osc;
    audio.thrustGain = g;
  } else if (!on && audio.thrustOsc) {
    try { audio.thrustOsc.stop(); } catch { /* already stopped */ }
    audio.thrustOsc = null;
  }
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  if (audio.muted) setThrust(audio, false);
  return audio.muted;
}
