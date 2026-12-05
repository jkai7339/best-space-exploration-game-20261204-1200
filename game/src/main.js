// Stellar Drift — entry point. Owns the canvas, the fixed-step loop, the
// screens (title / play / pause / win / over) and the ?shot= staging used
// for the screenshots. The simulation lives in world.js, the drawing in
// render.js, the sound in audio.js.
import { BEST_KEY, FIELD, STEP } from './config.js';
import { attachInput, clearEdges, createInput } from './input.js';
import { createWorld, EVENT_BEACON, EVENT_FLARE, EVENT_OVER, EVENT_SURVEYED, EVENT_WIN, resetWorld, stepWorld } from './world.js';
import { render, SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN, cameraFor } from './render.js';
import { createAudio, playBeacon, playClick, playFlare, playHit, playPickup, playScan, playSurveyed, playWin, setThrust, toggleMute } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '7') || 7;
const shot = params.get('shot');

const state = createWorld(seed);
const input = createInput();
const audio = createAudio();
let screen = SCREEN_TITLE;
// Debug hook for the play-test driver (and curious players): read-only
// access to the live state and screen. The game never writes through it.
window.__game = { get state() { return state; }, get screen() { return screen; } };
let accumulator = 0;
let last = performance.now();
let hullBefore = state.hull;
let cargoBefore = 0;

try {
  state.best = Number(window.localStorage.getItem(BEST_KEY) || '0') || 0;
} catch { state.best = 0; }

function saveBest() {
  try { window.localStorage.setItem(BEST_KEY, String(state.best)); } catch { /* private mode */ }
}

/** Convert a logical 1280x720 point to world coordinates via the camera. */
function toWorld(x, y) {
  const cam = cameraFor(state);
  return { x: x + cam.x, y: y + cam.y };
}

attachInput(input, canvas, toWorld);

function resize() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.floor(FIELD.width * scale * window.devicePixelRatio);
  canvas.height = Math.floor(FIELD.height * scale * window.devicePixelRatio);
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
  ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function announce(text) {
  if (status) status.textContent = text;
}

function restart() {
  resetWorld(state);
  hullBefore = state.hull;
  cargoBefore = 0;
  screen = SCREEN_PLAY;
  announce('New expedition. Survey the eight worlds of the Aurelia Reach.');
}

function playEvents(events) {
  if (events & EVENT_SURVEYED) playSurveyed(audio);
  if (events & EVENT_BEACON) playBeacon(audio);
  if (events & EVENT_FLARE) playFlare(audio);
  if (events & EVENT_WIN) {
    playWin(audio);
    state.best = Math.max(state.best, state.collected);
    saveBest();
    screen = SCREEN_WIN;
    announce(`Mission complete. ${state.collected} resource units gathered.`);
  }
  if (events & EVENT_OVER) {
    playHit(audio);
    state.best = Math.max(state.best, state.collected);
    saveBest();
    screen = SCREEN_OVER;
    announce(state.overReason);
  }
}

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  accumulator += dt;
  let steps = 0;
  while (accumulator >= STEP && steps < 5) {
    accumulator -= STEP;
    steps += 1;
    tick();
  }
  if (steps === 5) accumulator = 0;
  render(ctx, state, screen);
  requestAnimationFrame(frame);
}

function tick() {
  // Title: any confirm or click launches.
  if (screen === SCREEN_TITLE) {
    if (input.pressed.has('confirm') || input.mouse.clicked) {
      playClick(audio);
      restart();
    }
    clearEdges(input);
    return;
  }
  if (screen === SCREEN_PAUSE) {
    if (input.pressed.has('pause') || input.mouse.clicked) screen = SCREEN_PLAY;
    if (input.pressed.has('restart')) restart();
    clearEdges(input);
    return;
  }
  if (screen === SCREEN_WIN || screen === SCREEN_OVER) {
    if (input.pressed.has('restart') || input.pressed.has('confirm')) restart();
    clearEdges(input);
    return;
  }
  // Playing.
  if (input.pressed.has('pause')) {
    screen = SCREEN_PAUSE;
    setThrust(audio, false);
    clearEdges(input);
    return;
  }
  if (input.pressed.has('mute')) {
    const muted = toggleMute(audio);
    announce(muted ? 'Sound off.' : 'Sound on.');
  }
  if (input.pressed.has('restart')) {
    restart();
    clearEdges(input);
    return;
  }
  const drive = {
    x: (input.held.has('right') ? 1 : 0) - (input.held.has('left') ? 1 : 0),
    y: (input.held.has('down') ? 1 : 0) - (input.held.has('up') ? 1 : 0),
  };
  const click = input.mouse.clicked ? { x: input.mouse.worldX, y: input.mouse.worldY } : null;
  if (click) playClick(audio);
  const wasScanning = state.scanTarget !== null;
  const events = stepWorld(state, STEP, drive, input.held.has('scan'), click);
  if (state.scanTarget && !wasScanning) playScan(audio);
  if (state.hull < hullBefore) playHit(audio);
  hullBefore = state.hull;
  const cargoNow = state.cargo.helium + state.cargo.titanium + state.cargo.xeno + state.cargo.data;
  if (cargoNow > cargoBefore) playPickup(audio);
  cargoBefore = cargoNow;
  setThrust(audio, state.ship.thrusting);
  playEvents(events);
  clearEdges(input);
}

// Screenshot staging: ?shot=title|survey|anomaly|complete&seed=N renders a
// real play-through frame and flags it ready for the capture driver.
if (shot) {
  const staged = stageShot(shot, state);
  screen = staged.screen;
  render(ctx, state, screen);
  window.__shotReady = true;
  window.__shotScreen = screen;
} else {
  resetWorld(state);
  window.__shotReady = true;
  requestAnimationFrame(frame);
}
