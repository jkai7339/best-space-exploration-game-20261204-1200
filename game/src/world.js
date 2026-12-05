// The Reach: its worlds, hazards, resources and the ship's state. Everything
// the renderer draws and the log records comes from this one state object,
// built deterministically from a seed.
import { FUEL, HULL, PLANETS, SCAN, SHIP, SURVEY, WORLD } from './config.js';
import { clamp, distance, intBetween, makeRandom } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_SURVEYED = 1;
export const EVENT_BEACON = 2;
export const EVENT_WIN = 4;
export const EVENT_OVER = 8;
export const EVENT_FLARE = 16;

export const KIND_PLANET = 'planet';
export const KIND_NODE = 'node';
export const KIND_ASTEROID = 'asteroid';
export const KIND_ANOMALY = 'anomaly';

/** A fresh, empty state. Call reset() to fill it from the seed. */
export function createWorld(seed) {
  return {
    seed,
    time: 0,
    ship: { x: 0, y: 0, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false },
    fuel: FUEL.max,
    hull: HULL.max,
    cargo: { helium: 0, titanium: 0, xeno: 0, data: 0 },
    collected: 0,
    surveyed: 0,
    beaconFound: false,
    won: false,
    over: false,
    overReason: '',
    scanTarget: null,
    scanProgress: 0,
    waypoint: null,
    autopilot: false,
    docked: false,
    flareAt: 0,
    flareActive: false,
    flareWarned: false,
    log: [],
    planets: [],
    nodes: [],
    asteroids: [],
    anomalies: [],
    station: null,
    stars: [],
    particles: [],
    messages: [],
    best: 0,
  };
}

function addLog(state, text, kind) {
  state.log.unshift({ time: state.time, text, kind: kind || 'info' });
  if (state.log.length > 14) state.log.length = 14;
}

function burst(state, x, y, colour, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const v = (0.3 + Math.random() * 0.7) * speed;
    state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.6 + Math.random() * 0.5, max: 1, colour });
  }
  if (state.particles.length > 240) state.particles.splice(0, state.particles.length - 240);
}

/** Build the star system from the seed: planets on rings around the star. */
export function resetWorld(state) {
  const random = makeRandom(state.seed);
  state.time = 0;
  state.fuel = FUEL.max;
  state.hull = HULL.max;
  state.cargo = { helium: 0, titanium: 0, xeno: 0, data: 0 };
  state.collected = 0;
  state.surveyed = 0;
  state.beaconFound = false;
  state.won = false;
  state.over = false;
  state.overReason = '';
  state.scanTarget = null;
  state.scanProgress = 0;
  state.waypoint = null;
  state.autopilot = false;
  state.docked = false;
  state.flareAt = 95 + random() * 40;
  state.flareActive = false;
  state.flareWarned = false;
  state.log = [];
  state.particles = [];
  state.messages = [];

  const cx = WORLD.width / 2;
  const cy = WORLD.height / 2;
  // Background stars, in world space, drawn with parallax.
  state.stars = [];
  for (let i = 0; i < 420; i += 1) {
    state.stars.push({ x: random() * WORLD.width, y: random() * WORLD.height, r: 0.6 + random() * 1.7, tw: random() * Math.PI * 2, depth: 0.25 + random() * 0.55 });
  }
  // Planets on widening rings around the central star.
  state.planets = PLANETS.map((def, index) => {
    const ring = 300 + index * 105;
    const angle = random() * Math.PI * 2;
    return {
      ...def,
      kind: KIND_PLANET,
      x: cx + Math.cos(angle) * ring,
      y: cy + Math.sin(angle) * ring * 0.72,
      orbit: ring,
      angle,
      surveyed: false,
      ringed: index === 4,
      moons: index % 3 === 0 ? 1 : 0,
    };
  });
  // Home station orbits Vesper, the first world.
  const home = state.planets[0];
  state.station = { x: home.x + 150, y: home.y - 110, name: 'Wayfarer Station', angle: 0 };
  state.ship.x = state.station.x + 40;
  state.ship.y = state.station.y + 30;
  state.ship.vx = 0;
  state.ship.vy = 0;
  state.ship.angle = -Math.PI / 2;
  // Resource nodes drift in the gaps between worlds.
  state.nodes = [];
  const kinds = ['helium', 'titanium', 'xeno', 'data'];
  for (let i = 0; i < SURVEY.resourceNodes; i += 1) {
    state.nodes.push({
      kind: KIND_NODE,
      x: 220 + random() * (WORLD.width - 440),
      y: 220 + random() * (WORLD.height - 440),
      resource: kinds[i % kinds.length],
      amount: 3 + intBetween(random, 0, 4),
      active: true,
      phase: random() * Math.PI * 2,
    });
  }
  // The asteroid belt: a rough ring between the 4th and 6th worlds.
  state.asteroids = [];
  for (let i = 0; i < SURVEY.asteroids; i += 1) {
    const a = random() * Math.PI * 2;
    const r = 760 + random() * 130;
    state.asteroids.push({
      kind: KIND_ASTEROID,
      x: cx + Math.cos(a) * r,
      y: cy + Math.sin(a) * r * 0.72,
      radius: 9 + random() * 15,
      spin: (random() - 0.5) * 1.4,
      angle: random() * Math.PI * 2,
      vx: (random() - 0.5) * 12,
      vy: (random() - 0.5) * 12,
      cool: 0,
    });
  }
  // Three anomalies; one of them is the lost beacon.
  state.anomalies = [];
  const beaconIndex = intBetween(random, 0, 2);
  for (let i = 0; i < SURVEY.anomalies; i += 1) {
    const a = random() * Math.PI * 2;
    const r = 950 + random() * 260;
    state.anomalies.push({
      kind: KIND_ANOMALY,
      x: cx + Math.cos(a) * r,
      y: cy + Math.sin(a) * r * 0.72,
      isBeacon: i === beaconIndex,
      found: false,
      phase: random() * Math.PI * 2,
    });
  }
  addLog(state, 'Wayfarer Station: survey of the Aurelia Reach begins. 8 worlds await.', 'info');
  addLog(state, 'Fly with WASD / arrows. Click a world to fly to it; press E near it to scan.', 'info');
}

/** Total resource units gathered (nodes plus survey yields). */
export function totalCargo(state) {
  return state.cargo.helium + state.cargo.titanium + state.cargo.xeno + state.cargo.data;
}

function nearestUnsurveyed(state) {
  let best = null;
  let bestD = Infinity;
  for (const p of state.planets) {
    if (p.surveyed) continue;
    const d = distance(state.ship.x, state.ship.y, p.x, p.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

function surveyPlanet(state, planet) {
  planet.surveyed = true;
  state.surveyed += 1;
  state.cargo[planet.yield] += planet.amount;
  state.collected += planet.amount;
  addLog(state, `Surveyed ${planet.name} (${planet.kind}): +${planet.amount} ${planet.yield}. ${planet.blurb}`, 'good');
  burst(state, planet.x, planet.y, '#7dffa8', 26, 120);
  state.messages.push({ text: `${planet.name} surveyed`, life: 2.4 });
  if (state.surveyed === PLANETS.length) {
    addLog(state, 'All 8 worlds surveyed. Find the lost beacon, then return home.', 'good');
  }
  return EVENT_SURVEYED;
}

function findAnomaly(state, anomaly) {
  anomaly.found = true;
  if (anomaly.isBeacon) {
    state.beaconFound = true;
    addLog(state, 'BEACON FOUND: the lost survey beacon, broadcasting on an old band. Return to Wayfarer Station.', 'good');
    burst(state, anomaly.x, anomaly.y, '#c07fff', 40, 160);
    state.messages.push({ text: 'Lost beacon found!', life: 3 });
    return EVENT_BEACON;
  }
  state.cargo.data += 6;
  state.collected += 6;
  addLog(state, 'Anomaly mapped: a derelict probe cache. +6 survey data.', 'good');
  burst(state, anomaly.x, anomaly.y, '#7fe7ff', 22, 110);
  return EVENT_SURVEYED;
}

/**
 * One fixed step. `drive` is {x, y} thrust (-1..1 each axis) from the keys,
 * `scanHeld` is the E key, `click` is a world point the player just clicked
 * (or null). Returns a bitmask of events for sound and screens.
 */
export function stepWorld(state, dt, drive, scanHeld, click) {
  if (state.won || state.over) return EVENT_NONE;
  state.time += dt;
  let events = EVENT_NONE;
  const ship = state.ship;

  // Solar flare: a timed hazard the log warns about in advance.
  if (!state.flareWarned && state.time > state.flareAt - 12) {
    state.flareWarned = true;
    addLog(state, 'WARNING: solar flare in 12s — shelter behind a planet or ride it out.', 'warn');
  }
  if (!state.flareActive && state.time > state.flareAt) {
    state.flareActive = true;
    events |= EVENT_FLARE;
    addLog(state, 'Solar flare sweeping the Reach — sensors dazzled, keep flying.', 'warn');
  }
  if (state.flareActive) {
    state.flareAt = state.time + 110 + Math.random() * 40;
    state.flareActive = false;
    state.flareWarned = false;
    state.hull = Math.max(1, state.hull - 0); // the flare itself is a warning beat; damage comes from exposure below
  }

  // Mouse click: a planet becomes a scan target, anything else a waypoint.
  if (click) {
    let hit = null;
    for (const p of state.planets) {
      if (distance(click.x, click.y, p.x, p.y) < p.radius + 26) { hit = p; break; }
    }
    if (hit) {
      state.waypoint = { x: hit.x, y: hit.y };
      state.autopilot = true;
      addLog(state, `Course set for ${hit.name}.`, 'info');
    } else {
      let nodeHit = null;
      for (const n of state.nodes) {
        if (n.active && distance(click.x, click.y, n.x, n.y) < 30) { nodeHit = n; break; }
      }
      if (nodeHit) {
        state.waypoint = { x: nodeHit.x, y: nodeHit.y };
        state.autopilot = true;
      } else {
        state.waypoint = { x: click.x, y: click.y };
        state.autopilot = true;
      }
    }
  }

  // Thrust: keys win over autopilot; autopilot steers to the waypoint.
  let ax = drive.x;
  let ay = drive.y;
  if ((ax !== 0 || ay !== 0)) state.autopilot = false;
  if (state.autopilot && state.waypoint) {
    const d = distance(ship.x, ship.y, state.waypoint.x, state.waypoint.y);
    if (d < 26) {
      state.autopilot = false;
      state.waypoint = null;
    } else {
      const a = Math.atan2(state.waypoint.y - ship.y, state.waypoint.x - ship.x);
      ax = Math.cos(a);
      ay = Math.sin(a);
    }
  }
  const mag = Math.hypot(ax, ay);
  if (mag > 0.01 && state.fuel > 0) {
    ax /= Math.max(1, mag);
    ay /= Math.max(1, mag);
    ship.vx += ax * SHIP.thrust * dt;
    ship.vy += ay * SHIP.thrust * dt;
    ship.angle = Math.atan2(ship.vy, ship.vx);
    ship.thrusting = true;
    state.fuel = Math.max(0, state.fuel - (state.autopilot ? FUEL.autopilotPerSecond : FUEL.thrustPerSecond) * dt);
    if (Math.random() < 0.5) {
      state.particles.push({
        x: ship.x - Math.cos(ship.angle) * 16, y: ship.y - Math.sin(ship.angle) * 16,
        vx: -Math.cos(ship.angle) * 90 + (Math.random() - 0.5) * 30,
        vy: -Math.sin(ship.angle) * 90 + (Math.random() - 0.5) * 30,
        life: 0.45, max: 0.45, colour: '#ffb347',
      });
    }
  } else {
    ship.thrusting = false;
  }
  // Drag and speed cap, then move.
  ship.vx *= Math.exp(-SHIP.drag * dt);
  ship.vy *= Math.exp(-SHIP.drag * dt);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx *= SHIP.maxSpeed / speed;
    ship.vy *= SHIP.maxSpeed / speed;
  }
  ship.x = clamp(ship.x + ship.vx * dt, 60, WORLD.width - 60);
  ship.y = clamp(ship.y + ship.vy * dt, 60, WORLD.height - 60);

  // Docked at the station: refuel and repair, and the win check lives here.
  const stationD = distance(ship.x, ship.y, state.station.x, state.station.y);
  state.docked = stationD < SHIP.dockRange;
  if (state.docked) {
    state.fuel = Math.min(FUEL.max, state.fuel + FUEL.stationRefillPerSecond * dt);
    state.hull = Math.min(HULL.max, state.hull + HULL.stationRepairPerSecond * dt);
    if (state.surveyed === PLANETS.length && state.beaconFound && state.collected >= SURVEY.resourceGoal) {
      state.won = true;
      state.best = Math.max(state.best, state.collected);
      addLog(state, 'Mission complete — the Reach is mapped and the beacon is home.', 'good');
      return events | EVENT_WIN;
    }
  }

  // Scanning: hold E (or keep the autopilot target) inside scan range.
  let target = null;
  for (const p of state.planets) {
    if (!p.surveyed && distance(ship.x, ship.y, p.x, p.y) < p.radius + SHIP.scanRange) { target = p; break; }
  }
  if (target && (scanHeld || state.autopilot)) {
    state.scanTarget = target;
    state.scanProgress += dt / SCAN.seconds;
    if (state.scanProgress >= 1) {
      state.scanProgress = 0;
      state.scanTarget = null;
      events |= surveyPlanet(state, target);
    }
  } else {
    state.scanTarget = target;
    state.scanProgress = Math.max(0, state.scanProgress - dt * 0.8);
  }

  // Resource nodes: fly through one to scoop it up.
  for (const n of state.nodes) {
    if (!n.active) continue;
    if (distance(ship.x, ship.y, n.x, n.y) < SHIP.collectRange) {
      n.active = false;
      state.cargo[n.resource] += n.amount;
      state.collected += n.amount;
      addLog(state, `Scooped ${n.amount} ${n.resource} from a drifting cache.`, 'info');
      burst(state, n.x, n.y, '#7fe7ff', 12, 80);
    }
  }

  // Anomalies: fly close to map one.
  for (const a of state.anomalies) {
    if (a.found) continue;
    if (distance(ship.x, ship.y, a.x, a.y) < 70) events |= findAnomaly(state, a);
  }

  // Asteroids drift, spin, and hurt on impact (with a per-rock cooldown).
  for (const rock of state.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.angle += rock.spin * dt;
    rock.cool = Math.max(0, rock.cool - dt);
    if (rock.x < 80 || rock.x > WORLD.width - 80) rock.vx *= -1;
    if (rock.y < 80 || rock.y > WORLD.height - 80) rock.vy *= -1;
    if (rock.cool <= 0 && distance(ship.x, ship.y, rock.x, rock.y) < rock.radius + SHIP.radius) {
      rock.cool = 1.2;
      state.hull -= HULL.asteroidHit;
      ship.vx += (ship.x - rock.x) * 2.2;
      ship.vy += (ship.y - rock.y) * 2.2;
      addLog(state, `Asteroid strike! Hull -${HULL.asteroidHit}.`, 'bad');
      burst(state, ship.x, ship.y, '#ff5d6c', 18, 130);
      if (state.hull <= 0) {
        state.hull = 0;
        state.over = true;
        state.overReason = 'Hull destroyed by an asteroid strike.';
        addLog(state, 'Signal lost. The Wayfarer is gone.', 'bad');
        return events | EVENT_OVER;
      }
    }
  }

  // Out of fuel, adrift far from the station: stranded.
  if (state.fuel <= 0 && !state.docked && speed < 12) {
    state.over = true;
    state.overReason = 'Out of fuel, adrift in the dark between worlds.';
    addLog(state, 'Fuel exhausted. The ship drifts, cold and silent.', 'bad');
    return events | EVENT_OVER;
  }

  // Particles and floating messages age out.
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const p = state.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.messages.length - 1; i >= 0; i -= 1) {
    state.messages[i].life -= dt;
    if (state.messages[i].life <= 0) state.messages.splice(i, 1);
  }
  return events;
}

/** Objectives, for the HUD checklist. */
export function objectives(state) {
  return [
    { label: `Survey all 8 worlds`, done: state.surveyed === PLANETS.length, progress: `${state.surveyed}/8` },
    { label: `Gather ${SURVEY.resourceGoal} resource units`, done: state.collected >= SURVEY.resourceGoal, progress: `${Math.min(state.collected, SURVEY.resourceGoal)}/${SURVEY.resourceGoal}` },
    { label: 'Find the lost beacon', done: state.beaconFound, progress: state.beaconFound ? '1/1' : '0/1' },
    { label: 'Return to Wayfarer Station', done: state.won, progress: state.won ? 'done' : '—' },
  ];
}

export { nearestUnsurveyed };
