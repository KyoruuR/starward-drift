// Boot and the fixed-step loop: screens (title, flight, star map,
// waystation, win, game over), held-key and mouse thrust, one-shot
// actions, and the ?shot= staging used for the entry's screenshots.

import { BEST_KEY, FIELD, STEP, SYSTEM_SIZE } from './config.js';
import { createAudio } from './audio.js';
import {
  createGame, SCREEN_MAP, SCREEN_OVER, SCREEN_PLAY, SCREEN_STATION,
  SCREEN_TITLE, SCREEN_WIN,
} from './game.js';
import {
  ACTION_CONFIRM, ACTION_CONVERT, ACTION_HARVEST, ACTION_MAP, ACTION_PAUSE,
  ACTION_SCAN, createInput,
} from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? '1') || 1;
const shotName = params.get('shot');

const audio = createAudio();
let game = createGame(seed, audio);
const input = createInput(canvas);
const renderer = createRenderer(canvas);

let best = Number(localStorage.getItem(BEST_KEY) ?? '0') || 0;

function newExpedition() {
  game = createGame(seed + Math.floor(Math.random() * 100000), audio);
  game.state.screen = SCREEN_PLAY;
  audio.startPad();
}

function shipScreenPos() {
  const camX = Math.max(0, Math.min(SYSTEM_SIZE - FIELD.width, game.ship.x - FIELD.width / 2));
  const camY = Math.max(0, Math.min(SYSTEM_SIZE - FIELD.height, game.ship.y - FIELD.height / 2));
  return { x: game.ship.x - camX, y: game.ship.y - camY };
}

function handleActions(actions) {
  const { state } = game;
  if (state.screen === SCREEN_TITLE) {
    if (actions & ACTION_CONFIRM) {
      state.screen = SCREEN_PLAY;
      audio.unlock();
      audio.startPad();
    }
    return;
  }
  if (state.screen === SCREEN_WIN || state.screen === SCREEN_OVER) {
    if (actions & ACTION_CONFIRM) {
      if (state.screen === SCREEN_WIN) state.screen = SCREEN_PLAY;
      else newExpedition();
    }
    return;
  }
  if (state.screen === SCREEN_MAP) {
    if (actions & (ACTION_MAP | ACTION_PAUSE)) {
      state.screen = SCREEN_PLAY;
      return;
    }
    if (actions & ACTION_CONFIRM) {
      // A click picks the system under the pointer; Enter warps to the cursor.
      const { pointer } = input;
      let picked = state.mapCursor;
      for (const s of game.galaxy.systems) {
        if (Math.hypot(s.mapX - pointer.x, s.mapY - pointer.y) < 26) picked = s.id;
      }
      game.warpTo(picked);
    }
    return;
  }
  if (state.screen === SCREEN_STATION) {
    const pick = input.takeUpgradePick();
    if (pick >= 1 && pick <= 4) game.buyUpgrade(pick - 1);
    if (actions & (ACTION_HARVEST | ACTION_PAUSE)) state.screen = SCREEN_PLAY;
    return;
  }
  // Flight.
  if (actions & ACTION_MAP) {
    state.screen = SCREEN_MAP;
    state.mapCursor = state.systemId;
    return;
  }
  if (actions & ACTION_SCAN) game.startScan();
  if (actions & ACTION_HARVEST) game.startHarvest();
  if (actions & ACTION_CONVERT) game.convertFuel();
}

function currentInput() {
  const thrust = input.thrustVector();
  if (input.pointer.down && game.state.screen === SCREEN_PLAY) {
    const pos = shipScreenPos();
    const dx = input.pointer.x - pos.x;
    const dy = input.pointer.y - pos.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 24) {
      thrust.x = dx / dist;
      thrust.y = dy / dist;
    }
  }
  return {
    thrust,
    scan: input.scanHeld() || !!game.state.scanTarget,
    harvest: input.harvestHeld() || !!game.state.harvestTarget,
  };
}

if (shotName) {
  stageShot(shotName, game);
  renderer.draw(game);
  window.__shotReady = true;
  window.__game = game;
} else {
  let last = performance.now();
  let accumulator = 0;
  const frame = (now) => {
    accumulator += Math.min(0.25, (now - last) / 1000);
    last = now;
    handleActions(input.takeActions());
    // The star map cursor follows the arrow keys while the map is open.
    if (game.state.screen === SCREEN_MAP) {
      const move = input.thrustVector();
      if (move.x !== 0 || move.y !== 0) {
        let bestId = game.state.mapCursor;
        let bestScore = -Infinity;
        const from = game.galaxy.systems[game.state.mapCursor];
        for (const s of game.galaxy.systems) {
          if (s.id === from.id) continue;
          const dx = s.mapX - from.mapX;
          const dy = s.mapY - from.mapY;
          const align = (dx * move.x + dy * move.y) / (Math.hypot(dx, dy) || 1);
          const scoreNow = align * 1000 - Math.hypot(dx, dy);
          if (align > 0.3 && scoreNow > bestScore) {
            bestScore = scoreNow;
            bestId = s.id;
          }
        }
        game.state.mapCursor = bestId;
        input.thrustVector(); // consume nothing; keys are state, not events
        accumulator = Math.min(accumulator, STEP);
      }
    }
    while (accumulator >= STEP) {
      if (game.state.screen === SCREEN_PLAY || game.state.screen === SCREEN_TITLE) {
        game.step(STEP, currentInput());
      } else {
        game.state.time += STEP;
      }
      accumulator -= STEP;
    }
    if (game.score() > best) {
      best = game.score();
      localStorage.setItem(BEST_KEY, String(best));
    }
    renderer.draw(game);
    window.__game = game;
    status.textContent = `${game.system().name} system. Hull ${Math.ceil(game.ship.hull)}, fuel ${Math.floor(game.ship.fuel)}, relics ${game.state.relics} of 5.`;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  window.__game = game;
}
