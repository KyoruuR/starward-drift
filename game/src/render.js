// All drawing for Starward Drift: the starfield and nebulae, the star with
// its scoop ring, orbiting planets with craters and rings, the waystation,
// asteroids, the ship with its engine flame, HUD panels (hull, fuel,
// resources, relics), the discovery log, and the title / map / station /
// win / game-over screens.

import {
  FIELD, FONT, PALETTE, RELICS_TO_WIN, SHIP, SYSTEM_SIZE, WARP,
} from './config.js';
import {
  SCREEN_MAP, SCREEN_OVER, SCREEN_PLAY, SCREEN_STATION, SCREEN_TITLE,
  SCREEN_WIN, UPGRADES,
} from './game.js';
import { createRandom } from './random.js';

const CENTRE = SYSTEM_SIZE / 2;
const RESOURCE_KINDS = ['crystals', 'isotopes', 'biomass', 'data'];

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function bar(x, y, w, h, frac, colour, label) {
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = colour;
    ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 11px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(label, x, y - 4);
  }

  function drawWorld(game) {
    const { ship, state } = game;
    const system = game.system();
    const camX = Math.max(0, Math.min(SYSTEM_SIZE - FIELD.width, ship.x - FIELD.width / 2));
    const camY = Math.max(0, Math.min(SYSTEM_SIZE - FIELD.height, ship.y - FIELD.height / 2));
    const sx = (x) => x - camX;
    const sy = (y) => y - camY;

    ctx.fillStyle = PALETTE.space;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    // Nebula washes and two star layers, seeded by the system so each
    // system has its own sky.
    const sky = createRandom(system.id * 331 + 17);
    for (let i = 0; i < 5; i += 1) {
      const nx = sky.range(0, FIELD.width);
      const ny = sky.range(0, FIELD.height);
      const nr = sky.range(180, 420);
      const hue = ['rgba(64,40,120,0.20)', 'rgba(20,70,110,0.20)', 'rgba(110,40,80,0.16)'][i % 3];
      const grad = ctx.createRadialGradient(nx, ny, 0, nx, ny, nr);
      grad.addColorStop(0, hue);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(nx - nr, ny - nr, nr * 2, nr * 2);
    }
    for (let layer = 0; layer < 2; layer += 1) {
      const stars = createRandom(system.id * 977 + layer * 131 + 5);
      ctx.fillStyle = layer === 0 ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.9)';
      for (let i = 0; i < 130; i += 1) {
        const wx = stars.range(0, SYSTEM_SIZE);
        const wy = stars.range(0, SYSTEM_SIZE);
        const px = sx(wx * (layer === 0 ? 0.92 : 1));
        const py = sy(wy * (layer === 0 ? 0.92 : 1));
        if (px < -4 || py < -4 || px > FIELD.width + 4 || py > FIELD.height + 4) continue;
        ctx.fillRect(px, py, layer === 0 ? 1.4 : 2.2, layer === 0 ? 1.4 : 2.2);
      }
    }

    // Orbit paths.
    ctx.strokeStyle = 'rgba(140,170,230,0.13)';
    ctx.lineWidth = 1;
    for (const planet of system.planets) {
      ctx.beginPath();
      ctx.arc(sx(CENTRE), sy(CENTRE), planet.orbit, 0, Math.PI * 2);
      ctx.stroke();
    }

    // The star, with its fuel-scoop ring.
    const starX = sx(CENTRE);
    const starY = sy(CENTRE);
    const starGrad = ctx.createRadialGradient(starX, starY, 0, starX, starY, system.starRadius * 3.1);
    starGrad.addColorStop(0, '#ffffff');
    starGrad.addColorStop(0.25, system.starColour);
    starGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = starGrad;
    ctx.beginPath();
    ctx.arc(starX, starY, system.starRadius * 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,143,0.4)';
    ctx.setLineDash([8, 10]);
    ctx.beginPath();
    ctx.arc(starX, starY, SHIP.scoopRange, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${system.name} — scoop fuel inside the ring`, starX, starY + system.starRadius + 20);

    // Planets.
    for (const planet of system.planets) drawPlanet(planet, sx(planet.x), sy(planet.y), state);

    // Waystation.
    if (system.station) {
      const st = system.station;
      const px = sx(st.x);
      const py = sy(st.y);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(state.time * 0.4);
      ctx.fillStyle = '#c8d6ee';
      ctx.fillRect(-16, -5, 32, 10);
      ctx.fillRect(-5, -16, 10, 32);
      ctx.fillStyle = PALETTE.accent;
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = PALETTE.text;
      ctx.font = `600 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('Waystation — F to dock', px, py - 26);
    }

    // Asteroids.
    for (const rock of system.asteroids) {
      const px = sx(rock.x);
      const py = sy(rock.y);
      if (px < -40 || py < -40 || px > FIELD.width + 40 || py > FIELD.height + 40) continue;
      const rnd = createRandom(rock.seed);
      ctx.fillStyle = '#8a8fa3';
      ctx.beginPath();
      for (let v = 0; v < 7; v += 1) {
        const a = (v / 7) * Math.PI * 2;
        const r = rock.radius * (0.7 + rnd.next() * 0.5);
        const vx = px + Math.cos(a) * r;
        const vy = py + Math.sin(a) * r;
        if (v === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.closePath();
      ctx.fill();
    }

    // Scan beam and progress ring.
    if (state.scanTarget) {
      const planet = state.scanTarget;
      ctx.strokeStyle = 'rgba(106,224,217,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx(ship.x), sy(ship.y));
      ctx.lineTo(sx(planet.x), sy(planet.y));
      ctx.stroke();
      ctx.strokeStyle = PALETTE.accent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sx(planet.x), sy(planet.y), planet.radius + 14, -Math.PI / 2,
        -Math.PI / 2 + state.scanProgress * Math.PI * 2);
      ctx.stroke();
    }
    if (state.harvestTarget) {
      const planet = state.harvestTarget;
      ctx.strokeStyle = PALETTE.data;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sx(planet.x), sy(planet.y), planet.radius + 14, -Math.PI / 2,
        -Math.PI / 2 + state.harvestProgress * Math.PI * 2);
      ctx.stroke();
    }

    // Particles.
    for (const p of state.particles) {
      ctx.globalAlpha = 1 - p.age / p.life;
      ctx.fillStyle = p.colour;
      ctx.fillRect(sx(p.x) - p.size / 2, sy(p.y) - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;

    drawShip(sx(ship.x), sy(ship.y), ship, state);
  }

  function drawPlanet(planet, px, py, state) {
    if (px < -90 || py < -90 || px > FIELD.width + 90 || py > FIELD.height + 90) return;
    // Atmosphere glow.
    const glow = ctx.createRadialGradient(px, py, planet.radius * 0.6, px, py, planet.radius * 1.7);
    glow.addColorStop(0, planet.type.glow + '55');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(px, py, planet.radius * 1.7, 0, Math.PI * 2);
    ctx.fill();
    // Body with a lit side.
    const body = ctx.createRadialGradient(
      px - planet.radius * 0.4, py - planet.radius * 0.4, planet.radius * 0.2,
      px, py, planet.radius,
    );
    body.addColorStop(0, planet.type.glow);
    body.addColorStop(0.45, planet.type.base);
    body.addColorStop(1, planet.type.dark);
    ctx.fillStyle = planet.harvested ? '#5a5f6e' : body;
    ctx.beginPath();
    ctx.arc(px, py, planet.radius, 0, Math.PI * 2);
    ctx.fill();
    // Craters and bands from the planet's own seed.
    const rnd = createRandom(planet.seed);
    ctx.save();
    ctx.beginPath();
    ctx.arc(px, py, planet.radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let i = 0; i < 6; i += 1) {
      ctx.beginPath();
      ctx.arc(px + rnd.range(-0.6, 0.6) * planet.radius,
        py + rnd.range(-0.6, 0.6) * planet.radius,
        rnd.range(3, planet.radius * 0.24), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    for (let i = 0; i < 3; i += 1) {
      ctx.fillRect(px - planet.radius, py + rnd.range(-0.7, 0.7) * planet.radius,
        planet.radius * 2, planet.radius * 0.14);
    }
    ctx.restore();
    if (planet.ring) {
      ctx.strokeStyle = 'rgba(230,230,255,0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(px, py, planet.radius * 1.55, planet.radius * 0.42, -0.4, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Label and status mark.
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(planet.name, px, py - planet.radius - 14);
    ctx.font = `12px ${FONT}`;
    let mark;
    if (planet.harvested) mark = 'harvested';
    else if (planet.scanned && planet.hasRelic) mark = '✦ ANCIENT RELIC — F to harvest';
    else if (planet.scanned) mark = `${planet.type.name} world — F to harvest`;
    else mark = `${planet.type.name} world — hold E to scan`;
    ctx.fillStyle = planet.scanned && planet.hasRelic ? PALETTE.accent : PALETTE.muted;
    ctx.fillText(mark, px, py + planet.radius + 20);
  }

  function drawShip(px, py, ship, state) {
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(ship.angle);
    if (ship.thrusting) {
      const flame = 16 + Math.random() * 10;
      ctx.fillStyle = '#ffb35c';
      ctx.beginPath();
      ctx.moveTo(-12, -5);
      ctx.lineTo(-12 - flame, 0);
      ctx.lineTo(-12, 5);
      ctx.closePath();
      ctx.fill();
    }
    // The Wayfinder: a white dart with teal wings — one known silhouette.
    ctx.fillStyle = '#eaf2ff';
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-10, -8);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-10, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.accent;
    ctx.fillRect(-12, -13, 9, 5);
    ctx.fillRect(-12, 8, 9, 5);
    ctx.fillStyle = '#123a5c';
    ctx.beginPath();
    ctx.arc(6, 0, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (ship.hurtCooldown > 0.6) {
      ctx.strokeStyle = 'rgba(106,224,217,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 24 + Math.sin(state.time * 20) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawHud(game) {
    const { ship, state } = game;
    const system = game.system();
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(12, 12, 356, 118);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.strokeRect(12, 12, 356, 118);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 15px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${system.name} system`, 24, 36);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.fillText(`charted ${state.charted}/${game.galaxy.systems.length} · score ${game.score()}`, 24, 54);
    bar(24, 78, 150, 10, ship.hull / ship.maxHull, PALETTE.hull, `HULL ${Math.ceil(ship.hull)}/${ship.maxHull}`);
    bar(196, 78, 150, 10, ship.fuel / SHIP.maxFuel, PALETTE.fuel, `FUEL ${Math.floor(ship.fuel)}/${SHIP.maxFuel}`);
    // Resources row.
    let rx = 24;
    ctx.font = `600 13px ${FONT}`;
    for (const kind of RESOURCE_KINDS) {
      ctx.fillStyle = PALETTE[kind];
      ctx.beginPath();
      ctx.arc(rx + 5, 112, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.text;
      ctx.fillText(`${state.resources[kind]} ${kind}`, rx + 15, 117);
      rx += 88;
    }
    // Relics, top right.
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(FIELD.width - 232, 12, 220, 44);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.strokeRect(FIELD.width - 232, 12, 220, 44);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `700 16px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`✦ Astra Relics ${state.relics} / ${RELICS_TO_WIN}`, FIELD.width - 122, 40);

    drawLog(state);
    // Controls hint.
    ctx.fillStyle = 'rgba(147,167,201,0.9)';
    ctx.font = `12px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText('WASD / mouse — thrust · E — scan · F — harvest / dock · M — star map · X — isotopes → fuel',
      FIELD.width - 14, FIELD.height - 12);
    // Centre message.
    if (state.message && state.time - state.messageTime < 4.5) {
      ctx.fillStyle = PALETTE.panel;
      const w = ctx.measureText(state.message).width + 28;
      ctx.font = `600 14px ${FONT}`;
      const w2 = ctx.measureText(state.message).width + 28;
      ctx.fillRect((FIELD.width - w2) / 2, 66, w2, 30);
      ctx.fillStyle = PALETTE.warn;
      ctx.textAlign = 'center';
      ctx.fillText(state.message, FIELD.width / 2, 86);
      void w;
    }
  }

  function drawLog(state) {
    const x = 12;
    const w = 430;
    const entries = state.log.slice(0, 5);
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(x, FIELD.height - 148, w, 136);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.strokeRect(x, FIELD.height - 148, w, 136);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `700 12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('DISCOVERY LOG', x + 10, FIELD.height - 128);
    ctx.font = `12px ${FONT}`;
    let ly = FIELD.height - 110;
    for (const entry of entries) {
      ctx.fillStyle = PALETTE.text;
      const lines = wrapText(ctx, entry.text, w - 20).slice(0, 2);
      for (const line of lines) {
        ctx.fillText(line, x + 10, ly);
        ly += 15;
      }
      ly += 3;
      if (ly > FIELD.height - 18) break;
    }
  }

  function drawTitle(game) {
    drawWorld(game);
    ctx.fillStyle = 'rgba(4,6,16,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `800 64px ${FONT}`;
    ctx.fillText('STARWARD DRIFT', FIELD.width / 2, 210);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `20px ${FONT}`;
    ctx.fillText('Chart the spiral. Recover the five Astra Relics.', FIELD.width / 2, 252);
    ctx.font = `16px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    const lines = [
      'Fly with WASD, arrows, or hold the mouse to thrust toward the pointer.',
      'Hold E beside a planet to scan it, F to harvest what the survey found.',
      'Scoop fuel inside the dashed ring at each star — but do not hug the fire.',
      'Dock at waystations (F) to spend resources on upgrades. Press M for the star map.',
      'Asteroids bite. Isotopes burn: press X to turn one into fuel.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, FIELD.width / 2, 310 + i * 26));
    ctx.fillStyle = PALETTE.warn;
    ctx.font = `700 20px ${FONT}`;
    ctx.fillText('Click or press Enter to launch', FIELD.width / 2, 486);
    drawLog(game.state);
  }

  function drawMap(game) {
    const { state, ship } = game;
    ctx.fillStyle = '#05070f';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const bg = createRandom(99);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (let i = 0; i < 220; i += 1) ctx.fillRect(bg.range(0, FIELD.width), bg.range(0, FIELD.height), 1.6, 1.6);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `700 26px ${FONT}`;
    ctx.fillText('STAR MAP — click a system, or ← → and Enter', FIELD.width / 2, 44);
    ctx.strokeStyle = 'rgba(106,224,217,0.25)';
    ctx.beginPath();
    ctx.moveTo(game.system().mapX, game.system().mapY);
    for (const s of game.galaxy.systems) ctx.lineTo(s.mapX, s.mapY);
    ctx.stroke();
    for (const s of game.galaxy.systems) {
      const isCurrent = s.id === state.systemId;
      const isCursor = s.id === state.mapCursor;
      ctx.fillStyle = isCurrent ? '#ffffff' : s.starColour;
      ctx.beginPath();
      ctx.arc(s.mapX, s.mapY, isCurrent ? 10 : 7, 0, Math.PI * 2);
      ctx.fill();
      if (isCursor) {
        ctx.strokeStyle = PALETTE.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(s.mapX, s.mapY, 16, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = s.charted ? PALETTE.text : PALETTE.muted;
      ctx.font = `600 12px ${FONT}`;
      ctx.fillText(s.charted ? s.name : `${s.name} · uncharted`, s.mapX, s.mapY - 14);
      if (isCursor && !isCurrent) {
        ctx.fillStyle = PALETTE.warn;
        ctx.fillText(`warp ${game.warpCost(s.id)} fuel`, s.mapX, s.mapY + 30);
      }
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = `15px ${FONT}`;
    ctx.fillText(`Fuel ${Math.floor(ship.fuel)} · Systems charted ${state.charted}/${game.galaxy.systems.length} · Relics ${state.relics}/${RELICS_TO_WIN} · M or Esc closes the map`,
      FIELD.width / 2, FIELD.height - 22);
    drawLog(state);
  }

  function drawStation(game) {
    drawWorld(game);
    const { state } = game;
    ctx.fillStyle = 'rgba(4,6,16,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const x = 290;
    const y = 120;
    const w = 700;
    const h = 430;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.strokeRect(x, y, w, h);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `700 26px ${FONT}`;
    ctx.fillText(`${game.system().name} Waystation`, FIELD.width / 2, y + 44);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `14px ${FONT}`;
    const resText = RESOURCE_KINDS.map((k) => `${state.resources[k]} ${k}`).join('   ·   ');
    ctx.fillText(`Cargo: ${resText}`, FIELD.width / 2, y + 72);
    ctx.textAlign = 'left';
    UPGRADES.forEach((upgrade, i) => {
      const uy = y + 104 + i * 68;
      const level = state.levels[upgrade.id];
      const cost = Object.entries(upgrade.cost)
        .map(([k, v]) => `${v + level} ${k}`).join(' + ');
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(x + 24, uy - 24, w - 48, 56);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `700 16px ${FONT}`;
      ctx.fillText(`${i + 1}. ${upgrade.name}  ·  Mk ${level + 1}`, x + 40, uy);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `13px ${FONT}`;
      ctx.fillText(`${upgrade.desc}    Cost: ${cost}`, x + 40, uy + 20);
    });
    ctx.fillStyle = PALETTE.warn;
    ctx.font = `600 14px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('Press 1–4 to fit an upgrade · F or Esc to undock', FIELD.width / 2, y + h - 18);
  }

  function drawEnd(game, won) {
    drawWorld(game);
    ctx.fillStyle = won ? 'rgba(6,20,16,0.66)' : 'rgba(20,6,6,0.66)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = won ? PALETTE.accent : PALETTE.danger;
    ctx.font = `800 52px ${FONT}`;
    ctx.fillText(won ? 'THE WAY HOME IS CHARTED' : 'THE DRIFT CLAIMS ANOTHER', FIELD.width / 2, 250);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `19px ${FONT}`;
    ctx.fillText(won
      ? `All ${RELICS_TO_WIN} Astra Relics recovered. Final score ${game.score()}.`
      : `The expedition ends with score ${game.score()} — ${game.state.discoveries} discoveries logged.`,
    FIELD.width / 2, 296);
    ctx.font = `16px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(won ? 'Press Enter to keep exploring the spiral.' : 'Press Enter to launch a new expedition.',
      FIELD.width / 2, 336);
    drawLog(game.state);
  }

  return {
    draw(game) {
      const { state } = game;
      if (state.screen === SCREEN_TITLE) drawTitle(game);
      else if (state.screen === SCREEN_MAP) drawMap(game);
      else if (state.screen === SCREEN_STATION) drawStation(game);
      else if (state.screen === SCREEN_WIN) drawEnd(game, true);
      else if (state.screen === SCREEN_OVER) drawEnd(game, false);
      else {
        drawWorld(game);
        drawHud(game);
      }
      void WARP;
    },
  };
}
