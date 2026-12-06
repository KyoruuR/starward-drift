// Starward Drift — the simulation: ship flight with thrust and drift,
// scanning and harvesting planets, fuel scooping at stars, asteroid
// hazards, waystation upgrades, warps between systems, the relic hunt
// that wins the game, and the discovery log that records it all.

import {
  FUEL_PER_ISOTOPE, HARVEST, RELICS_TO_WIN, SCAN, SHIP, SYSTEM_SIZE, WARP,
} from './config.js';
import { createGalaxy, updateSystemPositions } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_MAP = 'map';
export const SCREEN_STATION = 'station';
export const SCREEN_WIN = 'win';
export const SCREEN_OVER = 'over';

export const UPGRADES = [
  { id: 'engine', name: 'Ion Engine', desc: 'Stronger thrust, faster crossings', cost: { crystals: 3, data: 1 } },
  { id: 'scanner', name: 'Deep Scanner', desc: 'Scan planets from further away', cost: { crystals: 2, data: 2 } },
  { id: 'cargo', name: 'Survey Rig', desc: 'Harvests yield +1 of everything', cost: { biomass: 3, crystals: 2 } },
  { id: 'hull', name: 'Plated Hull', desc: '+40 max hull and a full repair', cost: { isotopes: 3, crystals: 2 } },
];

const CENTRE = SYSTEM_SIZE / 2;

export function createGame(seed, audio) {
  const galaxy = createGalaxy(seed);
  const ship = {
    x: CENTRE, y: CENTRE + 1050, vx: 0, vy: 0, angle: -Math.PI / 2,
    fuel: SHIP.maxFuel, hull: SHIP.maxHull, maxHull: SHIP.maxHull,
    thrusting: false, hurtCooldown: 0,
  };
  const state = {
    screen: SCREEN_TITLE,
    time: 0,
    systemId: galaxy.homeId,
    resources: { crystals: 0, isotopes: 0, biomass: 0, data: 0 },
    levels: { engine: 0, scanner: 0, cargo: 0, hull: 0 },
    relics: 0,
    charted: 1,
    discoveries: 0,
    scanTarget: null,
    scanProgress: 0,
    harvestTarget: null,
    harvestProgress: 0,
    mapCursor: galaxy.homeId,
    log: [],
    particles: [],
    message: '',
    messageTime: 0,
    won: false,
  };

  const system = () => galaxy.systems[state.systemId];

  function log(text) {
    state.log.unshift({ text, time: state.time });
    if (state.log.length > 30) state.log.pop();
  }

  function burst(x, y, colour, count, speed = 130) {
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.7);
      state.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: 0.5 + Math.random() * 0.5, age: 0, colour,
        size: 1.5 + Math.random() * 2.5,
      });
    }
  }

  function say(text) {
    state.message = text;
    state.messageTime = state.time;
  }

  log(`Expedition launched. Find the ${RELICS_TO_WIN} Astra Relics.`);
  log('The home system is charted. The rest is up to you.');

  function nearestPlanet(maxDist) {
    let best = null;
    let bestDist = maxDist;
    for (const planet of system().planets) {
      const d = Math.hypot(planet.x - ship.x, planet.y - ship.y) - planet.radius;
      if (d < bestDist) {
        bestDist = d;
        best = planet;
      }
    }
    return best;
  }

  function scanRange(planet) {
    return planet.radius + SCAN.rangePad + state.levels.scanner * SCAN.rangePerLevel;
  }

  function startScan() {
    const planet = nearestPlanet(1e9);
    if (!planet) return;
    const d = Math.hypot(planet.x - ship.x, planet.y - ship.y);
    if (d > scanRange(planet)) {
      say('Too far to scan — fly closer to a planet.');
      audio.denied();
      return;
    }
    if (planet.scanned) {
      say(`${planet.name} is already scanned.`);
      return;
    }
    state.scanTarget = planet;
    state.scanProgress = 0;
    audio.scanPing();
  }

  function finishScan(planet) {
    planet.scanned = true;
    state.discoveries += 1;
    const yieldText = Object.entries(planet.yield)
      .map(([k, v]) => `+${v} ${k}`).join(', ');
    log(`Scanned ${planet.name} (${planet.type.name}): ${planet.discovery}.`);
    log(`Survey of ${planet.name} promises ${yieldText}${planet.hasRelic ? ' — and something ancient' : ''}.`);
    say(`Scan complete: ${planet.name}. Press F alongside it to harvest.`);
    burst(planet.x, planet.y, planet.type.glow, 22, 110);
    audio.discovery();
  }

  function startHarvest() {
    const planet = nearestPlanet(1e9);
    const stationNear = system().station
      && Math.hypot(system().station.x - ship.x, system().station.y - ship.y) < 190;
    if (stationNear) {
      state.screen = SCREEN_STATION;
      audio.upgrade();
      return;
    }
    if (!planet) return;
    const d = Math.hypot(planet.x - ship.x, planet.y - ship.y);
    if (d > planet.radius + 170) {
      say('Too far to harvest — close with a scanned planet.');
      audio.denied();
      return;
    }
    if (!planet.scanned) {
      say('Scan it first (hold E) — harvesting blind wastes the yield.');
      audio.denied();
      return;
    }
    if (planet.harvested) {
      say(`${planet.name} has given all it can.`);
      return;
    }
    state.harvestTarget = planet;
    state.harvestProgress = 0;
  }

  function finishHarvest(planet) {
    planet.harvested = true;
    const bonus = state.levels.cargo;
    const gained = [];
    for (const [kind, amount] of Object.entries(planet.yield)) {
      const total = amount + bonus;
      state.resources[kind] += total;
      gained.push(`+${total} ${kind}`);
    }
    log(`Harvested ${planet.name}: ${gained.join(', ')}.`);
    burst(planet.x, planet.y, '#ffe98a', 26, 140);
    if (planet.hasRelic) {
      state.relics += 1;
      log(`RELIC RECOVERED — the Astra Relic of ${system().name} (${state.relics}/${RELICS_TO_WIN}).`);
      say(`Astra Relic recovered! ${state.relics} of ${RELICS_TO_WIN}.`);
      burst(ship.x, ship.y, '#6ae0d9', 40, 180);
      audio.relic();
      if (state.relics >= RELICS_TO_WIN && !state.won) {
        state.won = true;
        state.screen = SCREEN_WIN;
        log('All Astra Relics recovered. The way home is charted. You win!');
      }
    } else {
      say(`Harvest complete: ${gained.join(', ')}.`);
      audio.harvest();
    }
  }

  function warpCost(targetId) {
    const from = system();
    const to = galaxy.systems[targetId];
    const dist = Math.hypot(to.mapX - from.mapX, to.mapY - from.mapY);
    return Math.min(WARP.maxCost, Math.round(WARP.base + dist * WARP.perUnit));
  }

  function warpTo(targetId) {
    if (targetId === state.systemId) {
      state.screen = SCREEN_PLAY;
      return true;
    }
    const cost = warpCost(targetId);
    if (ship.fuel < cost) {
      say(`Warp needs ${cost} fuel — scoop at the star or convert isotopes (X).`);
      audio.denied();
      return false;
    }
    ship.fuel -= cost;
    state.systemId = targetId;
    const target = system();
    target.visits += 1;
    if (!target.charted) {
      target.charted = true;
      state.charted += 1;
      log(`Warped to ${target.name} — a new system charted (${state.charted}/${galaxy.systems.length}).`);
    } else {
      log(`Warped to ${target.name}.`);
    }
    ship.x = CENTRE;
    ship.y = CENTRE + 1050;
    ship.vx = 0;
    ship.vy = 0;
    updateSystemPositions(target, state.time);
    burst(ship.x, ship.y, '#6ae0d9', 34, 170);
    state.screen = SCREEN_PLAY;
    audio.warp();
    return true;
  }

  function buyUpgrade(index) {
    const upgrade = UPGRADES[index];
    if (!upgrade) return;
    const level = state.levels[upgrade.id];
    const cost = Object.fromEntries(
      Object.entries(upgrade.cost).map(([k, v]) => [k, v + level]),
    );
    for (const [kind, amount] of Object.entries(cost)) {
      if (state.resources[kind] < amount) {
        say(`Not enough ${kind} for ${upgrade.name} (needs ${amount}).`);
        audio.denied();
        return;
      }
    }
    for (const [kind, amount] of Object.entries(cost)) state.resources[kind] -= amount;
    state.levels[upgrade.id] += 1;
    if (upgrade.id === 'hull') {
      ship.maxHull += 40;
      ship.hull = ship.maxHull;
    }
    log(`Waystation fitted ${upgrade.name} Mk ${level + 2}.`);
    say(`${upgrade.name} upgraded to Mk ${level + 2}.`);
    audio.upgrade();
  }

  function convertFuel() {
    if (state.resources.isotopes < 1) {
      say('No isotopes to convert. Harvest an Ember or Frost world.');
      audio.denied();
      return;
    }
    if (ship.fuel >= SHIP.maxFuel) {
      say('Fuel tank is already full.');
      return;
    }
    state.resources.isotopes -= 1;
    ship.fuel = Math.min(SHIP.maxFuel, ship.fuel + FUEL_PER_ISOTOPE);
    log(`Converted 1 isotope into ${FUEL_PER_ISOTOPE} fuel.`);
    audio.harvest();
  }

  function score() {
    return state.discoveries * 120 + state.charted * 200 + state.relics * 600
      + (state.resources.crystals + state.resources.isotopes
        + state.resources.biomass + state.resources.data) * 15;
  }

  /** One fixed step. `input` = {thrust:{x,y}, scan, harvest} held states. */
  function step(dt, input) {
    state.time += dt;
    const sys = system();
    updateSystemPositions(sys, state.time);

    // Thrust and drift.
    const thrustPower = SHIP.thrust + state.levels.engine * SHIP.thrustPerLevel;
    let tx = input.thrust.x;
    let ty = input.thrust.y;
    const len = Math.hypot(tx, ty);
    if (len > 1) {
      tx /= len;
      ty /= len;
    }
    ship.thrusting = len > 0 && ship.fuel > 0;
    if (ship.thrusting) {
      ship.vx += tx * thrustPower * dt;
      ship.vy += ty * thrustPower * dt;
      ship.fuel = Math.max(0, ship.fuel - SHIP.fuelPerThrust * dt * len);
      ship.angle = Math.atan2(ty, tx);
      if (Math.random() < 0.35) {
        state.particles.push({
          x: ship.x - Math.cos(ship.angle) * 14, y: ship.y - Math.sin(ship.angle) * 14,
          vx: -tx * 90 + ship.vx * 0.4, vy: -ty * 90 + ship.vy * 0.4,
          life: 0.32, age: 0, colour: '#ffb35c', size: 2.2,
        });
      }
    }
    const drag = Math.max(0, 1 - SHIP.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    ship.x = Math.min(SYSTEM_SIZE - 30, Math.max(30, ship.x));
    ship.y = Math.min(SYSTEM_SIZE - 30, Math.max(30, ship.y));
    if (ship.hurtCooldown > 0) ship.hurtCooldown -= dt;

    // Star: scoop fuel close in, burn if reckless.
    const starDist = Math.hypot(ship.x - CENTRE, ship.y - CENTRE);
    if (starDist < SHIP.scoopRange && ship.fuel < SHIP.maxFuel) {
      ship.fuel = Math.min(SHIP.maxFuel, ship.fuel + SHIP.scoopRate * dt);
      if (Math.random() < 0.2) {
        state.particles.push({
          x: ship.x, y: ship.y, vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40,
          life: 0.4, age: 0, colour: '#ffd98f', size: 2,
        });
      }
    }
    if (starDist < SHIP.scoopHeatRange) {
      ship.hull -= SHIP.scoopHeatRate * dt;
      if (Math.random() < 0.3) say('Too close to the star — the hull is heating up!');
    }

    // Asteroids drift and bite.
    for (const rock of sys.asteroids) {
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      if (rock.x < 60 || rock.x > SYSTEM_SIZE - 60) rock.vx *= -1;
      if (rock.y < 60 || rock.y > SYSTEM_SIZE - 60) rock.vy *= -1;
      const d = Math.hypot(rock.x - ship.x, rock.y - ship.y);
      if (d < rock.radius + SHIP.radius && ship.hurtCooldown <= 0) {
        ship.hull -= 12;
        ship.hurtCooldown = 1.2;
        ship.vx += (ship.x - rock.x) * 2.2;
        ship.vy += (ship.y - rock.y) * 2.2;
        burst(ship.x, ship.y, '#ff6a6a', 18, 150);
        log('Hull struck by an asteroid! Plating holds — barely.');
        audio.hurt();
        say('Asteroid impact! Hull damaged.');
      }
    }

    // Scanning is a held channel that breaks if you drift away.
    if (state.scanTarget) {
      const planet = state.scanTarget;
      const d = Math.hypot(planet.x - ship.x, planet.y - ship.y);
      if (!input.scan || d > scanRange(planet) * 1.15) {
        state.scanTarget = null;
        state.scanProgress = 0;
      } else {
        state.scanProgress += dt / SCAN.seconds;
        if (Math.random() < 0.25) {
          state.particles.push({
            x: planet.x + (Math.random() - 0.5) * planet.radius * 2,
            y: planet.y + (Math.random() - 0.5) * planet.radius * 2,
            vx: 0, vy: -22, life: 0.5, age: 0, colour: '#6ae0d9', size: 2,
          });
        }
        if (state.scanProgress >= 1) {
          state.scanTarget = null;
          state.scanProgress = 0;
          finishScan(planet);
        }
      }
    }

    // Harvesting is a held channel too.
    if (state.harvestTarget) {
      const planet = state.harvestTarget;
      const d = Math.hypot(planet.x - ship.x, planet.y - ship.y);
      if (!input.harvest || d > planet.radius + 190) {
        state.harvestTarget = null;
        state.harvestProgress = 0;
      } else {
        state.harvestProgress += dt / HARVEST.seconds;
        if (state.harvestProgress >= 1) {
          state.harvestTarget = null;
          state.harvestProgress = 0;
          finishHarvest(planet);
        }
      }
    }

    // Particles age out.
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.age >= p.life) state.particles.splice(i, 1);
    }

    if (ship.hull <= 0 && state.screen === SCREEN_PLAY) {
      state.screen = SCREEN_OVER;
      burst(ship.x, ship.y, '#ff9d5c', 60, 220);
      log('The ship broke apart among the asteroids. Expedition lost.');
      audio.explode();
    }
  }

  return {
    galaxy, ship, state, system, log, say, burst,
    nearestPlanet, scanRange, startScan, startHarvest, warpCost, warpTo,
    buyUpgrade, convertFuel, score, step,
    /** Put the ship beside a planet (used by screenshot staging). */
    placeBeside(planet, gap = 120) {
      ship.x = planet.x + planet.radius + gap;
      ship.y = planet.y;
      ship.vx = 0;
      ship.vy = 0;
    },
  };
}
