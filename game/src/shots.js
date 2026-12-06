// Deterministic screenshot scenes behind ?shot=start|play|map|end.
// Each scene plays the real rules forward from a fresh galaxy with a
// simple pilot — steer toward the target with a damped velocity, hold
// the scan and harvest channels the way a player does — so every frame
// is what real play looks like, and the same seed gives the same frame.

import { SHIP, STEP, SYSTEM_SIZE } from './config.js';
import { SCREEN_MAP, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './game.js';

const CENTRE = SYSTEM_SIZE / 2;
const IDLE = { thrust: { x: 0, y: 0 }, scan: false, harvest: false };

/** Thrust that steers the ship toward (x, y) and brakes on arrival. */
function pilotThrust(game, x, y) {
  const { ship } = game;
  const dx = x - ship.x;
  const dy = y - ship.y;
  const dist = Math.hypot(dx, dy);
  const speed = Math.min(300, dist * 1.4);
  const wantX = dist > 4 ? (dx / dist) * speed : 0;
  const wantY = dist > 4 ? (dy / dist) * speed : 0;
  return {
    x: Math.max(-1, Math.min(1, (wantX - ship.vx) / 110)),
    y: Math.max(-1, Math.min(1, (wantY - ship.vy) / 110)),
  };
}

function flyTo(game, target, maxSeconds, channel = {}) {
  const steps = Math.floor(maxSeconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const { x, y } = typeof target === 'function' ? target() : target;
    const dist = Math.hypot(x - game.ship.x, y - game.ship.y);
    game.step(STEP, { thrust: pilotThrust(game, x, y), scan: !!channel.scan, harvest: !!channel.harvest });
    if (dist < 26 && Math.hypot(game.ship.vx, game.ship.vy) < 30 && !channel.scan && !channel.harvest) return true;
    if (channel.scan && !game.state.scanTarget && game.state.scanProgress === 0 && i > 30) return true;
    if (channel.harvest && !game.state.harvestTarget && game.state.harvestProgress === 0 && i > 30) return true;
  }
  return false;
}

function scoopFuel(game) {
  // Park in the scoop ring (outside the heat zone) until the tank is full.
  game.ship.x = CENTRE + 225;
  game.ship.y = CENTRE;
  game.ship.vx = 0;
  game.ship.vy = 0;
  for (let i = 0; i < 60 * 20 && game.ship.fuel < SHIP.maxFuel - 1; i += 1) {
    game.step(STEP, IDLE);
  }
}

function scanAndHarvest(game, planet) {
  flyTo(game, () => ({ x: planet.x, y: planet.y }), 40);
  game.startScan();
  flyTo(game, () => ({ x: planet.x, y: planet.y }), 12, { scan: true });
  if (!planet.scanned) return false;
  game.startHarvest();
  flyTo(game, () => ({ x: planet.x, y: planet.y }), 12, { harvest: true });
  return planet.harvested;
}

function nearestUnscanned(game) {
  let best = null;
  let bestDist = Infinity;
  for (const planet of game.system().planets) {
    if (planet.scanned) continue;
    const d = Math.hypot(planet.x - game.ship.x, planet.y - game.ship.y);
    if (d < bestDist) {
      bestDist = d;
      best = planet;
    }
  }
  return best;
}

/** Play forward: scan and harvest one world, then begin scanning another. */
function playExpedition(game, stopMidScan) {
  game.state.screen = SCREEN_PLAY;
  const first = nearestUnscanned(game);
  if (first) scanAndHarvest(game, first);
  const second = nearestUnscanned(game);
  if (second) {
    flyTo(game, () => ({ x: second.x, y: second.y }), 40);
    game.startScan();
    const channel = stopMidScan ? { scan: true } : {};
    const seconds = stopMidScan ? 1.15 : 0.4;
    for (let i = 0; i < Math.floor(seconds / STEP); i += 1) {
      game.step(STEP, { thrust: pilotThrust(game, second.x, second.y), ...channel, harvest: false });
    }
  }
}

/** Stage the named scene on `game` and leave it ready to draw. */
export function stageShot(name, game) {
  if (name === 'play') {
    playExpedition(game, true);
    game.state.screen = SCREEN_PLAY;
    return;
  }
  if (name === 'map') {
    playExpedition(game, false);
    const relicSystem = game.galaxy.systems.find(
      (s) => s.planets.some((p) => p.hasRelic && !p.harvested),
    );
    game.state.mapCursor = relicSystem ? relicSystem.id : game.state.systemId;
    game.state.screen = SCREEN_MAP;
    return;
  }
  if (name === 'end') {
    game.state.screen = SCREEN_PLAY;
    // Fly the whole relic hunt with the real rules: scoop, warp, scan,
    // harvest, until the win screen the game itself raises.
    for (let guard = 0; guard < 40 && game.state.relics < 5; guard += 1) {
      const target = game.galaxy.systems.find(
        (s) => s.planets.some((p) => p.hasRelic && !p.harvested),
      );
      if (!target) break;
      if (target.id !== game.state.systemId) {
        scoopFuel(game);
        while (game.ship.fuel < game.warpCost(target.id) && game.state.resources.isotopes > 0) {
          game.convertFuel();
        }
        if (!game.warpTo(target.id)) break;
      }
      const planet = target.planets.find((p) => p.hasRelic && !p.harvested);
      if (planet) scanAndHarvest(game, planet);
    }
    if (game.state.screen !== SCREEN_WIN) game.state.screen = SCREEN_WIN;
    return;
  }
  // start: the title over a living system, planets mid-orbit, with the
  // ship parked where the star and its inner worlds fill the backdrop.
  game.state.screen = SCREEN_TITLE;
  game.ship.x = CENTRE + 430;
  game.ship.y = CENTRE + 330;
  for (let i = 0; i < Math.floor(6 / STEP); i += 1) game.step(STEP, IDLE);
}
