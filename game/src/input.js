// Keyboard and mouse input. Held keys give a thrust vector; one-shot
// presses are queued as bit flags and taken once by the loop, so a press
// between two frames is never lost and never counted twice. The mouse can
// steer too: hold the button and the ship thrusts toward the pointer.

export const ACTION_CONFIRM = 1;
export const ACTION_SCAN = 2;
export const ACTION_HARVEST = 4;
export const ACTION_MAP = 8;
export const ACTION_CONVERT = 16;
export const ACTION_PAUSE = 32;

const CONFIRM = new Set(['Space', 'Enter']);
const SCAN = new Set(['KeyE']);
const HARVEST = new Set(['KeyF']);
const MAP = new Set(['KeyM', 'Tab']);
const CONVERT = new Set(['KeyX']);
const PAUSE = new Set(['KeyP', 'Escape']);
const UPGRADES = new Set(['Digit1', 'Digit2', 'Digit3', 'Digit4']);

export function createInput(canvas) {
  const held = new Set();
  let actions = 0;
  let upgradePick = 0;
  const pointer = { down: false, x: 0, y: 0 };

  window.addEventListener('keydown', (event) => {
    held.add(event.code);
    if (event.repeat) return;
    if (CONFIRM.has(event.code)) actions |= ACTION_CONFIRM;
    else if (SCAN.has(event.code)) actions |= ACTION_SCAN;
    else if (HARVEST.has(event.code)) actions |= ACTION_HARVEST;
    else if (MAP.has(event.code)) actions |= ACTION_MAP;
    else if (CONVERT.has(event.code)) actions |= ACTION_CONVERT;
    else if (PAUSE.has(event.code)) actions |= ACTION_PAUSE;
    else if (UPGRADES.has(event.code)) upgradePick = Number(event.code.slice(-1));
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => {
    held.clear();
    pointer.down = false;
  });

  const setPointer = (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    pointer.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  };
  canvas.addEventListener('pointerdown', (event) => {
    pointer.down = true;
    setPointer(event);
    actions |= ACTION_CONFIRM;
  });
  canvas.addEventListener('pointermove', setPointer);
  window.addEventListener('pointerup', () => {
    pointer.down = false;
  });

  return {
    /** Thrust direction from keys: {x, y} each in -1..1. */
    thrustVector() {
      const x = (held.has('ArrowRight') || held.has('KeyD') ? 1 : 0)
        - (held.has('ArrowLeft') || held.has('KeyA') ? 1 : 0);
      const y = (held.has('ArrowDown') || held.has('KeyS') ? 1 : 0)
        - (held.has('ArrowUp') || held.has('KeyW') ? 1 : 0);
      return { x, y };
    },
    scanHeld: () => held.has('KeyE'),
    harvestHeld: () => held.has('KeyF'),
    pointer,
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The upgrade number key (1-4) pressed since the last call, or 0. */
    takeUpgradePick() {
      const pick = upgradePick;
      upgradePick = 0;
      return pick;
    },
  };
}
