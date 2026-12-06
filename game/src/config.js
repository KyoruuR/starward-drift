// Starward Drift — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** One star system is a square of local space with its star at the centre. */
export const SYSTEM_SIZE = 3800;

export const SHIP = {
  radius: 13,
  thrust: 300,          // px/s^2 before engine upgrades
  thrustPerLevel: 45,
  drag: 0.55,           // velocity damping per second
  maxFuel: 100,
  fuelPerThrust: 1.5,   // fuel per second of full thrust
  maxHull: 100,
  scoopRange: 300,      // distance from a star that refuels
  scoopRate: 9,         // fuel per second while scooping
  scoopHeatRange: 150,  // closer than this the star burns the hull
  scoopHeatRate: 5,     // hull per second in the heat zone
};

export const SCAN = {
  rangePad: 190,        // scan starts within planet radius + this
  seconds: 2.2,
  rangePerLevel: 45,
};

export const HARVEST = { seconds: 1.6 };

/** Warp cost: fuel = base + per-map-unit distance, capped by the tank. */
export const WARP = { base: 6, perUnit: 0.055, maxCost: 55 };

export const RELICS_TO_WIN = 5;
export const SYSTEMS_COUNT = 26;

/** Converting isotopes to fuel with X: one isotope buys this much fuel. */
export const FUEL_PER_ISOTOPE = 22;

/** Planet kinds: colour story, what a scan finds, what a harvest yields. */
export const PLANET_TYPES = [
  { id: 'verdant', name: 'Verdant', base: '#3fae6a', dark: '#1d5c38', glow: '#8fe3ae', yield: { biomass: 3, crystals: 1 } },
  { id: 'desert', name: 'Desert', base: '#d9a45b', dark: '#8a5a24', glow: '#ffd98f', yield: { crystals: 2, isotopes: 1 } },
  { id: 'frost', name: 'Frost', base: '#a8d4e6', dark: '#4d7d99', glow: '#e6f7ff', yield: { isotopes: 2, crystals: 1 } },
  { id: 'ember', name: 'Ember', base: '#e06a4d', dark: '#7d2d1c', glow: '#ffb08f', yield: { isotopes: 3 } },
  { id: 'ocean', name: 'Ocean', base: '#3f7fd9', dark: '#1d4470', glow: '#8fc3ff', yield: { biomass: 2, data: 1 } },
  { id: 'crystal', name: 'Crystal', base: '#9a6ae0', dark: '#4d2d85', glow: '#d3b3ff', yield: { crystals: 4 } },
  { id: 'ruin', name: 'Ruined', base: '#9c8d7a', dark: '#54493a', glow: '#d9cbb3', yield: { data: 3 } },
  { id: 'garden', name: 'Garden', base: '#6ad97a', dark: '#2d7040', glow: '#b8ffc4', yield: { biomass: 4, data: 1 } },
];

/** What a scan can find on a planet, by flavour. One is picked per planet. */
export const DISCOVERIES = [
  'a forest of glass reeds that ring in the solar wind',
  'ruins of a listening post, its dish still turning',
  'a frozen lake with a warm current moving beneath it',
  'buried signal beacons repeating a patient countdown',
  'crystal caves that hum when the star flares',
  'a meadow of lantern-moths that follow the ship',
  'an ancient star chart carved into a cliff face',
  'a derelict seed vault, its cargo still viable',
  'geysers that spell slow patterns in vapour',
  'a choir of stone heads facing the sunrise',
  'salt flats mirror-bright enough to navigate by',
  'a crashed courier drone holding unsent letters',
];

/** Syllables for original system and planet names. */
export const NAME_A = ['Vel', 'Ora', 'Thi', 'Kel', 'Mir', 'Sov', 'Ari', 'Nym', 'Cal', 'Ith', 'Rho', 'Zev', 'Lun', 'Ost', 'Pyr', 'Hal'];
export const NAME_B = ['andra', 'eris', 'orum', 'essa', 'ith', 'ara', 'une', 'ova', 'ek', 'ira', 'oss', 'ade'];
export const PLANET_SUFFIX = ['Prime', 'Minor', 'Major', 'II', 'III', 'IV', 'V', 'VI'];

export const PALETTE = {
  space: '#070a18',
  panel: 'rgba(10, 16, 34, 0.82)',
  panelEdge: '#2d4a7a',
  text: '#eaf2ff',
  muted: '#93a7c9',
  accent: '#6ae0d9',
  warn: '#ffb35c',
  danger: '#ff6a6a',
  fuel: '#ffb35c',
  hull: '#6ae08a',
  crystals: '#7ad9ff',
  isotopes: '#ff8ae0',
  biomass: '#8aff9e',
  data: '#ffe98a',
};

export const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';

/** localStorage key for the best expedition score between visits. */
export const BEST_KEY = 'starward-drift.best';
