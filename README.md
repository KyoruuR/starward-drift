# Starward Drift

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/KyoruuR/starward-drift/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/KyoruuR/starward-drift/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

An original 2D space exploration game for the browser: chart a procedural spiral galaxy of 26 star systems, scan and harvest planets, upgrade your ship at waystations, and recover the five lost Astra Relics.

Pilot the survey
ship *Wayfinder* through a procedurally generated spiral galaxy of 26 star
systems: fly with thrust and drift, scan planets to learn what they hold,
harvest their resources, fit upgrades at waystations, scoop fuel from
stars, dodge asteroids — and recover the five lost **Astra Relics** of the
First Cartographers to chart the way home.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

The game is plain static files under `game/` — no build step, no network
requests. `game/index.html` opens in any desktop browser.

## Controls

- **WASD / arrows** or **hold the mouse** — thrust (the ship drifts; plan your braking)
- **E** — start a scan beside a planet (stay in range while it completes)
- **F** — harvest a scanned planet, or dock at a waystation
- **1–4** — fit an upgrade while docked
- **M** — star map: click a system (or use arrows + Enter) to warp, fuel permitting
- **X** — convert 1 isotope into fuel

## The loop

Explore → scan → discover → harvest → upgrade → go further. Every planet
has a discovery waiting (glass-reed forests, listening-post ruins, seed
vaults…), recorded in the discovery log. Stars refuel you inside the
dashed ring — but hug one too closely and the hull cooks. Relics hide on
worlds spread across the spiral, so winning means really travelling:
charting new systems, managing fuel, and spending harvests on the engine,
scanner, survey rig and hull that let you reach the next one.

## Layout

- `game/index.html` — the page
- `game/src/config.js` — tuning, palette, planet types, discoveries, names
- `game/src/random.js` — seeded RNG (same seed, same galaxy)
- `game/src/world.js` — galaxy generation
- `game/src/game.js` — the simulation: flight, scanning, harvesting, warps, upgrades
- `game/src/render.js` — all canvas drawing, HUD and screens
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — WebAudio-synthesised sound, no audio files
- `game/src/shots.js` — deterministic `?shot=` scenes used for the screenshots
- `main.ts` — the make.fun hand-in program (copies `game/` + `screenshots/`, writes the dossier)
- `vendor/makefun-game.ts` — the make.fun kit library, unchanged

## Screenshots

`screenshots/` holds real renders of the game in a browser, staged
deterministically with `shots.json` (`?shot=start|play|map|end&seed=1`).

MIT licensed — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=v0h9d5k6&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
