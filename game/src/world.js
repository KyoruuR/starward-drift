// Galaxy generation: star systems laid out on a map, each with one star,
// orbiting planets, an asteroid field, and sometimes a waystation.
// Everything is derived from one seed, so a galaxy is identical on every
// visit and in every screenshot scene.

import {
  DISCOVERIES, NAME_A, NAME_B, PLANET_SUFFIX, PLANET_TYPES, RELICS_TO_WIN,
  SYSTEM_SIZE, SYSTEMS_COUNT,
} from './config.js';
import { createRandom } from './random.js';

export const STAR_COLOURS = ['#ffd98f', '#ffb35c', '#9fd0ff', '#ffffff', '#ff9d7a'];

function makeName(random, used) {
  for (let tries = 0; tries < 40; tries += 1) {
    const name = random.pick(NAME_A) + random.pick(NAME_B);
    if (!used.has(name)) {
      used.add(name);
      return name;
    }
  }
  return `Star ${used.size}`;
}

/** Build one planet: orbit, type, its discovery and its harvest yield. */
function makePlanet(random, systemName, index, hasRelic) {
  const type = random.pick(PLANET_TYPES);
  const yieldMap = { ...type.yield };
  if (random.chance(0.35)) yieldMap.data = (yieldMap.data ?? 0) + 1;
  return {
    name: `${systemName} ${PLANET_SUFFIX[index % PLANET_SUFFIX.length]}`,
    type,
    orbit: 340 + index * 240 + random.range(-50, 70),
    angle: random.range(0, Math.PI * 2),
    orbitSpeed: random.range(0.008, 0.02) * (random.chance(0.25) ? -1 : 1),
    radius: random.range(26, 52),
    ring: random.chance(0.22),
    seed: random.int(1, 1_000_000_000),
    discovery: random.pick(DISCOVERIES),
    yield: yieldMap,
    hasRelic,
    scanned: false,
    harvested: false,
    x: 0,
    y: 0,
  };
}

/** Build the whole galaxy for `seed`: systems, planets, relics, stations. */
export function createGalaxy(seed) {
  const random = createRandom(seed * 7919 + 13);
  const used = new Set();
  const systems = [];

  for (let i = 0; i < SYSTEMS_COUNT; i += 1) {
    const name = makeName(random, used);
    // Lay systems on a loose spiral so the map reads as a journey outward.
    const arm = (i / SYSTEMS_COUNT) * Math.PI * 3.4;
    const dist = 90 + i * 46 + random.range(-24, 24);
    const mapX = 640 + Math.cos(arm) * dist * 1.55;
    const mapY = 360 + Math.sin(arm) * dist * 0.92;
    const planetCount = random.int(3, 5);
    const planets = [];
    for (let p = 0; p < planetCount; p += 1) planets.push(makePlanet(random, name, p, false));

    const asteroids = [];
    const beltCount = random.int(5, 11);
    for (let a = 0; a < beltCount; a += 1) {
      asteroids.push({
        x: random.range(200, SYSTEM_SIZE - 200),
        y: random.range(200, SYSTEM_SIZE - 200),
        vx: random.range(-14, 14),
        vy: random.range(-14, 14),
        radius: random.range(9, 24),
        seed: random.int(1, 1_000_000_000),
      });
    }

    systems.push({
      id: i,
      name,
      mapX,
      mapY,
      starColour: random.pick(STAR_COLOURS),
      starRadius: random.range(46, 66),
      planets,
      asteroids,
      station: i % 4 === 1
        ? { angle: random.range(0, Math.PI * 2), orbit: 560, x: 0, y: 0 }
        : null,
      charted: i === 0,
      visits: i === 0 ? 1 : 0,
    });
  }

  // Rescale the spiral so every system sits inside the star map's
  // margins — nothing worth warping to may hide off the edge of the map.
  const xs = systems.map((s) => s.mapX);
  const ys = systems.map((s) => s.mapY);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  for (const s of systems) {
    s.mapX = 90 + ((s.mapX - minX) / (maxX - minX || 1)) * 1100;
    s.mapY = 100 + ((s.mapY - minY) / (maxY - minY || 1)) * 530;
  }

  // Hide the relics on planets spread across the galaxy, never in the
  // home system, so winning means really travelling.
  const hosts = [];
  for (let i = 3; i < systems.length; i += 3) hosts.push(i);
  const relicRandom = createRandom(seed * 31 + 7);
  for (let r = 0; r < RELICS_TO_WIN; r += 1) {
    const system = systems[hosts[r % hosts.length]];
    const planet = system.planets[relicRandom.int(0, system.planets.length - 1)];
    planet.hasRelic = true;
    planet.discovery = 'a vault of the First Cartographers, sealed and humming';
  }

  return { systems, homeId: 0 };
}

/** Advance every planet and station in a system to time `t` (seconds). */
export function updateSystemPositions(system, t) {
  const cx = SYSTEM_SIZE / 2;
  const cy = SYSTEM_SIZE / 2;
  for (const planet of system.planets) {
    const a = planet.angle + t * planet.orbitSpeed;
    planet.x = cx + Math.cos(a) * planet.orbit;
    planet.y = cy + Math.sin(a) * planet.orbit;
  }
  if (system.station) {
    const a = system.station.angle + t * 0.03;
    system.station.x = cx + Math.cos(a) * system.station.orbit;
    system.station.y = cy + Math.sin(a) * system.station.orbit;
  }
}
