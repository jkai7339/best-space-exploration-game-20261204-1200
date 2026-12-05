// The screenshot scenes behind ?shot=title|survey|anomaly|complete. Each one
// plays the real rules forward from a fresh world for a fixed number of
// steps, steered by a simple autopilot (fly to the nearest unsurveyed world,
// scan it, scoop caches on the way), so every frame is what a real game
// looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_OVER, EVENT_WIN, resetWorld, stepWorld } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const SAMPLE = STEP;

/** Steer toward `target` with keyboard-style thrust; returns {x, y}. */
function steerTo(state, target) {
  const dx = target.x - state.ship.x;
  const dy = target.y - state.ship.y;
  const d = Math.hypot(dx, dy);
  if (d < 30) return { x: 0, y: 0 };
  return { x: dx / d, y: dy / d };
}

/** The autopilot's current goal: nearest unsurveyed world, else the beacon. */
function goalFor(state) {
  let best = null;
  let bestD = Infinity;
  for (const p of state.planets) {
    if (p.surveyed) continue;
    const d = Math.hypot(p.x - state.ship.x, p.y - state.ship.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  if (best) return { x: best.x, y: best.y, scan: true };
  if (!state.beaconFound) {
    const a = state.anomalies.find((x) => x.isBeacon);
    if (a) return { x: a.x, y: a.y, scan: false };
  }
  return { x: state.station.x, y: state.station.y, scan: false };
}

/**
 * Run the autopilot for up to `seconds`, stopping early on win/over.
 * It flies home to refuel whenever fuel runs low, and waits docked until
 * the tanks are nearly full before resuming the survey.
 * Returns the events seen, so a scene can tell a survey from a wreck.
 */
export function runAutopilot(state, seconds) {
  let events = 0;
  let refuelling = false;
  const steps = Math.floor(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    if (state.fuel < 32) refuelling = true;
    if (refuelling && state.fuel > 92) refuelling = false;
    let goal;
    let scan = false;
    if (refuelling) {
      goal = { x: state.station.x, y: state.station.y, scan: false };
    } else {
      goal = goalFor(state);
      scan = goal.scan && Math.hypot(goal.x - state.ship.x, goal.y - state.ship.y) < 220;
    }
    const drive = steerTo(state, goal);
    events |= stepWorld(state, SAMPLE, drive, scan, null);
    if (events & (EVENT_WIN | EVENT_OVER)) break;
  }
  return events;
}

/**
 * Set `state` to the named scene (title, survey, anomaly or complete) and
 * return the screen to draw over it.
 */
export function stageShot(name, state) {
  resetWorld(state);
  if (name === 'title') {
    // A few seconds of drift so the title sits over a living system.
    for (let i = 0; i < 5 / SAMPLE; i += 1) stepWorld(state, SAMPLE, { x: 0, y: 0 }, false, null);
    return { screen: SCREEN_TITLE };
  }
  if (name === 'survey') {
    runAutopilot(state, 26);
    return { screen: state.over ? SCREEN_OVER : SCREEN_PLAY };
  }
  if (name === 'anomaly') {
    // Survey a couple of worlds first, then fly out to the nearest anomaly.
    runAutopilot(state, 18);
    const a = state.anomalies[0];
    for (let i = 0; i < 40 / SAMPLE; i += 1) {
      const drive = steerTo(state, a);
      const events = stepWorld(state, SAMPLE, drive, false, null);
      if (events & (EVENT_WIN | EVENT_OVER)) break;
      if (Math.hypot(a.x - state.ship.x, a.y - state.ship.y) < 90) break;
    }
    return { screen: state.over ? SCREEN_OVER : SCREEN_PLAY };
  }
  if (name === 'complete') {
    // Play the whole mission out: survey everything, find the beacon, dock.
    runAutopilot(state, 420);
    if (!state.won) {
      // The autopilot's docking pass: steer home until the win fires.
      for (let i = 0; i < 60 / SAMPLE; i += 1) {
        const drive = steerTo(state, state.station);
        const events = stepWorld(state, SAMPLE, drive, false, null);
        if (events & (EVENT_WIN | EVENT_OVER)) break;
      }
    }
    return { screen: state.won ? SCREEN_WIN : SCREEN_PLAY };
  }
  return { screen: SCREEN_TITLE };
}
