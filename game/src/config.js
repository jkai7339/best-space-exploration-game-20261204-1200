// Stellar Drift — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size. The world itself
// is a 3600x2400 star system the camera pans across.
export const FIELD = { width: 1280, height: 720 };
export const WORLD = { width: 3600, height: 2400 };
export const STEP = 1 / 60;

export const SHIP = {
  radius: 14,
  thrust: 420,
  drag: 0.55,
  maxSpeed: 340,
  turn: 0, // the ship faces its velocity; no separate turning
  scanRange: 170,
  collectRange: 34,
  dockRange: 90,
};

export const FUEL = {
  max: 100,
  thrustPerSecond: 2.5,
  autopilotPerSecond: 2,
  stationRefillPerSecond: 40,
};

export const HULL = {
  max: 100,
  asteroidHit: 14,
  stationRepairPerSecond: 25,
};

// How many worlds, nodes and hazards the Reach holds.
export const SURVEY = {
  planets: 8,
  resourceNodes: 26,
  asteroids: 46,
  anomalies: 3,
  resourceGoal: 120,
};

export const SCAN = { seconds: 2.2 };

export const PALETTE = {
  backdrop: '#05070f',
  deep: '#0a0e22',
  nebulaA: '#1b2a6b',
  nebulaB: '#5b1b6b',
  nebulaC: '#0e4a5a',
  star: '#ffd97a',
  starGlow: '#ff9d3c',
  ship: '#7fe7ff',
  shipTrim: '#ffb347',
  panel: 'rgba(8, 14, 34, 0.82)',
  panelEdge: '#2b3d6e',
  text: '#e8f0ff',
  muted: '#8fa0c8',
  good: '#7dffa8',
  warn: '#ffb347',
  bad: '#ff5d6c',
  helium: '#7fe7ff',
  titanium: '#c9d4e8',
  xeno: '#c07fff',
  data: '#7dffa8',
  fuel: '#ffb347',
  hull: '#7dffa8',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const MONO = '"Cascadia Mono", "SF Mono", Consolas, monospace';

// Planet looks, in survey order. Each world gets its own palette, size and
// resource yield, so the map reads at a glance.
export const PLANETS = [
  { name: 'Vesper', kind: 'Desert world', colour: '#d9a05b', dark: '#8a5a2b', radius: 62, yield: 'helium', amount: 18, blurb: 'Dune seas hide helium-3 vents under the sand.' },
  { name: 'Kestrel', kind: 'Ocean world', colour: '#4fa8e0', dark: '#1d5a8a', radius: 54, yield: 'data', amount: 14, blurb: 'A listening post sleeps beneath the endless sea.' },
  { name: 'Tarn', kind: 'Volcanic world', colour: '#e05b3c', dark: '#7a2413', radius: 48, yield: 'titanium', amount: 20, blurb: 'Fresh lava flows expose rich titanium veins.' },
  { name: 'Ilyra', kind: 'Ice world', colour: '#bfe8ff', dark: '#5f8fb0', radius: 58, yield: 'helium', amount: 16, blurb: 'Frozen methane lakes glitter in the starlight.' },
  { name: 'Morvain', kind: 'Ringed giant', colour: '#c9a86a', dark: '#7a5a2b', radius: 84, yield: 'xeno', amount: 12, blurb: 'Xenocrystals grow in the shadow of its rings.' },
  { name: 'Sable', kind: 'Storm world', colour: '#8a7fd0', dark: '#453a7a', radius: 52, yield: 'data', amount: 14, blurb: 'Lightning archives old signals in the clouds.' },
  { name: 'Ostra', kind: 'Jungle world', colour: '#5fbf6a', dark: '#2b6b34', radius: 56, yield: 'titanium', amount: 18, blurb: 'Spore forests veil titanium-rich highlands.' },
  { name: 'Nyx', kind: 'Dark world', colour: '#6a6a8a', dark: '#2b2b44', radius: 46, yield: 'xeno', amount: 16, blurb: 'Something old and quiet orbits the far dark.' },
];

export const RESOURCES = {
  helium: { label: 'He-3', colour: '#7fe7ff', unit: 'units' },
  titanium: { label: 'Titanium', colour: '#c9d4e8', unit: 't' },
  xeno: { label: 'Xenocrystal', colour: '#c07fff', unit: 'shards' },
  data: { label: 'Survey data', colour: '#7dffa8', unit: 'records' },
};

export const BEST_KEY = 'stellar-drift.best';
