// Everything on screen: the star system, the ship, the HUD panels, the log,
// the minimap and the title / pause / end screens. One canvas, 1280x720.
import { FIELD, FONT, MONO, PALETTE, PLANETS, RESOURCES, SHIP, WORLD } from './config.js';
import { objectives } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_WIN = 'win';
export const SCREEN_OVER = 'over';

/** Camera: follows the ship, clamped to the world. */
export function cameraFor(state) {
  const x = Math.max(0, Math.min(WORLD.width - FIELD.width, state.ship.x - FIELD.width / 2));
  const y = Math.max(0, Math.min(WORLD.height - FIELD.height, state.ship.y - FIELD.height / 2));
  return { x, y };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, colour, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = colour;
  if (frac > 0.01) {
    roundRect(ctx, x + 1, y + 1, Math.max(4, (w - 2) * Math.min(1, frac)), h - 2, 3);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(0,0,0,0.8)';
  ctx.lineWidth = 3;
  ctx.strokeText(label, x + 6, y + h / 2 + 0.5);
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
}

function drawStarfield(ctx, state, cam) {
  const t = state.time;
  for (const s of state.stars) {
    const sx = s.x - cam.x * s.depth;
    const sy = s.y - cam.y * s.depth;
    if (sx < -4 || sx > FIELD.width + 4 || sy < -4 || sy > FIELD.height + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(t * 1.4 + s.tw);
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#dfe8ff';
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawNebula(ctx, cam) {
  const blobs = [
    { x: 500, y: 420, r: 520, c: PALETTE.nebulaA },
    { x: 2900, y: 1900, r: 620, c: PALETTE.nebulaB },
    { x: 3100, y: 500, r: 480, c: PALETTE.nebulaC },
    { x: 700, y: 2000, r: 460, c: PALETTE.nebulaB },
  ];
  for (const b of blobs) {
    const sx = b.x - cam.x;
    const sy = b.y - cam.y;
    if (sx < -b.r || sx > FIELD.width + b.r || sy < -b.r || sy > FIELD.height + b.r) continue;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, b.r);
    g.addColorStop(0, b.c + '55');
    g.addColorStop(1, b.c + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, b.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlanet(ctx, p, cam, time) {
  const sx = p.x - cam.x;
  const sy = p.y - cam.y;
  if (sx < -160 || sx > FIELD.width + 160 || sy < -160 || sy > FIELD.height + 160) return;
  // Orbit ring.
  ctx.strokeStyle = 'rgba(143,160,200,0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(WORLD.width / 2 - cam.x, WORLD.height / 2 - cam.y, p.orbit, p.orbit * 0.72, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Glow for unsurveyed worlds, soft halo for surveyed ones.
  ctx.beginPath();
  ctx.arc(sx, sy, p.radius + 12, 0, Math.PI * 2);
  ctx.fillStyle = p.surveyed ? 'rgba(125,255,168,0.07)' : `${p.colour}22`;
  ctx.fill();
  // Body with a terminator shade.
  const g = ctx.createRadialGradient(sx - p.radius * 0.35, sy - p.radius * 0.35, p.radius * 0.1, sx, sy, p.radius);
  g.addColorStop(0, p.colour);
  g.addColorStop(1, p.dark);
  ctx.beginPath();
  ctx.arc(sx, sy, p.radius, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  // Surface bands.
  ctx.save();
  ctx.beginPath();
  ctx.arc(sx, sy, p.radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = p.dark;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.ellipse(sx, sy - p.radius * 0.5 + i * p.radius * 0.45, p.radius * 1.1, p.radius * 0.16, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  // Rings on the ringed giant, moons on some worlds.
  if (p.ringed) {
    ctx.strokeStyle = 'rgba(220,190,130,0.75)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(sx, sy, p.radius * 1.7, p.radius * 0.45, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(220,190,130,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(sx, sy, p.radius * 1.95, p.radius * 0.55, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (p.moons) {
    const ma = time * 0.25;
    ctx.fillStyle = '#cfd8ea';
    ctx.beginPath();
    ctx.arc(sx + Math.cos(ma) * (p.radius + 26), sy + Math.sin(ma) * (p.radius + 26), 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Surveyed checkmark, unsurveyed pulse ring.
  if (p.surveyed) {
    ctx.fillStyle = PALETTE.good;
    ctx.font = `bold 20px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✓', sx + p.radius + 14, sy - p.radius - 6);
  } else {
    const pulse = 0.5 + 0.5 * Math.sin(time * 2.4);
    ctx.strokeStyle = `rgba(255,179,71,${0.25 + pulse * 0.4})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, p.radius + 8 + pulse * 5, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Name label.
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 14px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(p.name, sx, sy + p.radius + 10);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `11px ${FONT}`;
  ctx.fillText(p.surveyed ? 'surveyed' : p.kind, sx, sy + p.radius + 28);
}

function drawShip(ctx, state, cam) {
  const ship = state.ship;
  const sx = ship.x - cam.x;
  const sy = ship.y - cam.y;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 14 + Math.random() * 10;
    const g = ctx.createLinearGradient(-14, 0, -14 - flick - 12, 0);
    g.addColorStop(0, '#ffd97a');
    g.addColorStop(1, 'rgba(255,93,60,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-14 - flick - 10, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a sleek arrow with a cockpit and wing fins.
  ctx.fillStyle = PALETTE.ship;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -10);
  ctx.lineTo(-6, -4);
  ctx.lineTo(-14, -12);
  ctx.lineTo(-12, 0);
  ctx.lineTo(-14, 12);
  ctx.lineTo(-6, 4);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0a1a2e';
  ctx.beginPath();
  ctx.arc(6, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.shipTrim;
  ctx.fillRect(-12, -2, 4, 4);
  ctx.restore();
  // Scan ring while surveying (only once the scan has actually started).
  if (state.scanTarget && state.scanProgress > 0.02) {
    const p = state.scanTarget;
    const px = p.x - cam.x;
    const py = p.y - cam.y;
    ctx.strokeStyle = '#7dffa8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(px, py, p.radius + 16, -Math.PI / 2, -Math.PI / 2 + state.scanProgress * Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.good;
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`SCANNING ${p.name}… ${Math.floor(state.scanProgress * 100)}%`, px, py - p.radius - 26);
  }
  // Waypoint line.
  if (state.autopilot && state.waypoint) {
    const wx = state.waypoint.x - cam.x;
    const wy = state.waypoint.y - cam.y;
    ctx.strokeStyle = 'rgba(127,231,255,0.5)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(wx, wy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = PALETTE.ship;
    ctx.beginPath();
    ctx.arc(wx, wy, 8, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawHud(ctx, state) {
  // Top bar: resources.
  panel(ctx, 12, 10, 560, 52);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `bold 10px ${MONO}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('CARGO', 26, 28);
  let x = 26;
  ctx.font = `bold 15px ${FONT}`;
  for (const key of Object.keys(RESOURCES)) {
    const r = RESOURCES[key];
    ctx.fillStyle = r.colour;
    ctx.fillText(`${r.label} ${state.cargo[key]}`, x, 50);
    x += ctx.measureText(`${r.label} ${state.cargo[key]}`).width + 26;
  }
  // Fuel and hull.
  panel(ctx, 584, 10, 300, 52);
  bar(ctx, 596, 20, 276, 14, state.fuel / 100, PALETTE.fuel, `FUEL ${Math.ceil(state.fuel)}`);
  bar(ctx, 596, 40, 276, 14, state.hull / 100, state.hull > 30 ? PALETTE.hull : PALETTE.bad, `HULL ${Math.ceil(state.hull)}`);
  // Objectives.
  const list = objectives(state);
  panel(ctx, 896, 10, 372, 26 + list.length * 22);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `bold 10px ${MONO}`;
  ctx.textAlign = 'left';
  ctx.fillText('MISSION — SURVEY THE AURELIA REACH', 910, 28);
  list.forEach((o, i) => {
    const y = 48 + i * 22;
    ctx.fillStyle = o.done ? PALETTE.good : PALETTE.text;
    ctx.font = `13px ${FONT}`;
    ctx.fillText(`${o.done ? '✓' : '○'}  ${o.label}`, 910, y);
    ctx.fillStyle = PALETTE.muted;
    ctx.textAlign = 'right';
    ctx.fillText(o.progress, 1254, y);
    ctx.textAlign = 'left';
  });
  // Discovery log, bottom right.
  const logH = 34 + Math.min(state.log.length, 7) * 19;
  panel(ctx, 896, FIELD.height - 12 - logH, 372, logH);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `bold 10px ${MONO}`;
  ctx.fillText('DISCOVERY LOG', 910, FIELD.height - logH + 4);
  ctx.font = `12.5px ${FONT}`;
  state.log.slice(0, 7).forEach((entry, i) => {
    const y = FIELD.height - logH + 22 + i * 19;
    ctx.fillStyle = entry.kind === 'good' ? PALETTE.good : entry.kind === 'bad' ? PALETTE.bad : entry.kind === 'warn' ? PALETTE.warn : PALETTE.text;
    const mins = Math.floor(entry.time / 60);
    const secs = Math.floor(entry.time % 60).toString().padStart(2, '0');
    let text = `[${mins}:${secs}] ${entry.text}`;
    if (ctx.measureText(text).width > 344) {
      while (text.length > 4 && ctx.measureText(`${text}…`).width > 344) text = text.slice(0, -1);
      text += '…';
    }
    ctx.fillText(text, 910, y);
  });
  // Controls hint, bottom centre (clear of the minimap, bottom left).
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('WASD / arrows — fly · Click — set course · E — scan · P — pause · M — mute', 220, FIELD.height - 14);
  // Floating messages.
  ctx.textAlign = 'center';
  state.messages.forEach((m, i) => {
    ctx.globalAlpha = Math.min(1, m.life);
    ctx.fillStyle = PALETTE.good;
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText(m.text, FIELD.width / 2, 96 + i * 26);
    ctx.globalAlpha = 1;
  });
}

function drawMinimap(ctx, state, cam) {
  const w = 190;
  const h = 126;
  const x = 16;
  const y = FIELD.height - 150;
  panel(ctx, x, y, w, h);
  const sx = (wx) => x + 8 + (wx / WORLD.width) * (w - 16);
  const sy = (wy) => y + 8 + (wy / WORLD.height) * (h - 16);
  // Star.
  ctx.fillStyle = PALETTE.star;
  ctx.beginPath();
  ctx.arc(sx(WORLD.width / 2), sy(WORLD.height / 2), 4, 0, Math.PI * 2);
  ctx.fill();
  for (const p of state.planets) {
    ctx.fillStyle = p.surveyed ? PALETTE.good : p.colour;
    ctx.beginPath();
    ctx.arc(sx(p.x), sy(p.y), p.surveyed ? 3.5 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#7fe7ff';
  ctx.fillRect(sx(state.station.x) - 2, sy(state.station.y) - 2, 5, 5);
  for (const a of state.anomalies) {
    if (a.found) continue;
    ctx.fillStyle = '#c07fff';
    ctx.beginPath();
    ctx.arc(sx(a.x), sy(a.y), 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Viewport box.
  ctx.strokeStyle = 'rgba(232,240,255,0.6)';
  ctx.lineWidth = 1;
  ctx.strokeRect(sx(cam.x), sy(cam.y), (FIELD.width / WORLD.width) * (w - 16), (FIELD.height / WORLD.height) * (h - 16));
  // Ship.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx(state.ship.x), sy(state.ship.y), 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `bold 9px ${MONO}`;
  ctx.textAlign = 'left';
  ctx.fillText('AURELIA REACH', x + 4, y + h - 6);
}

function drawWorld(ctx, state, cam) {
  // Backdrop.
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, PALETTE.backdrop);
  g.addColorStop(1, PALETTE.deep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  drawNebula(ctx, cam);
  drawStarfield(ctx, state, cam);
  // Central star.
  const starX = WORLD.width / 2 - cam.x;
  const starY = WORLD.height / 2 - cam.y;
  const glow = ctx.createRadialGradient(starX, starY, 0, starX, starY, 150);
  glow.addColorStop(0, 'rgba(255,217,122,0.55)');
  glow.addColorStop(0.35, 'rgba(255,157,60,0.18)');
  glow.addColorStop(1, 'rgba(255,157,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(starX, starY, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.star;
  ctx.beginPath();
  ctx.arc(starX, starY, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath();
  ctx.arc(starX - 8, starY - 8, 18, 0, Math.PI * 2);
  ctx.fill();
  // Planets.
  for (const p of state.planets) drawPlanet(ctx, p, cam, state.time);
  // Home station.
  const stx = state.station.x - cam.x;
  const sty = state.station.y - cam.y;
  ctx.save();
  ctx.translate(stx, sty);
  ctx.rotate(state.time * 0.15);
  ctx.strokeStyle = '#c9d4e8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-30, 0);
  ctx.lineTo(30, 0);
  ctx.stroke();
  ctx.fillStyle = '#7fe7ff';
  ctx.fillRect(-4, -4, 8, 8);
  ctx.restore();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('Wayfarer Station', stx, sty + 40);
  // Resource nodes.
  for (const n of state.nodes) {
    if (!n.active) continue;
    const nx = n.x - cam.x;
    const ny = n.y - cam.y;
    if (nx < -20 || nx > FIELD.width + 20 || ny < -20 || ny > FIELD.height + 20) continue;
    const bob = Math.sin(state.time * 2 + n.phase) * 3;
    const colour = RESOURCES[n.resource].colour;
    const pulse = 0.5 + 0.5 * Math.sin(state.time * 3 + n.phase);
    ctx.strokeStyle = colour;
    ctx.globalAlpha = 0.35 + pulse * 0.4;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(nx, ny + bob, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = colour;
    ctx.save();
    ctx.translate(nx, ny + bob);
    ctx.rotate(n.phase);
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 0);
    ctx.lineTo(0, 7);
    ctx.lineTo(-5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Asteroids.
  for (const rock of state.asteroids) {
    const rx = rock.x - cam.x;
    const ry = rock.y - cam.y;
    if (rx < -40 || rx > FIELD.width + 40 || ry < -40 || ry > FIELD.height + 40) continue;
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(rock.angle);
    ctx.fillStyle = '#6b5a4a';
    ctx.beginPath();
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      const r = rock.radius * (0.8 + ((i * 37) % 10) / 40);
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.arc(-rock.radius * 0.25, -rock.radius * 0.2, rock.radius * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Anomalies: swirling violet rifts.
  for (const a of state.anomalies) {
    if (a.found) continue;
    const ax = a.x - cam.x;
    const ay = a.y - cam.y;
    if (ax < -60 || ax > FIELD.width + 60 || ay < -60 || ay > FIELD.height + 60) continue;
    const pulse = 0.6 + 0.4 * Math.sin(state.time * 2.5 + a.phase);
    const ag = ctx.createRadialGradient(ax, ay, 0, ax, ay, 44);
    ag.addColorStop(0, `rgba(192,127,255,${0.5 * pulse})`);
    ag.addColorStop(1, 'rgba(192,127,255,0)');
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.arc(ax, ay, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e8ccff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ax, ay, 18 + Math.sin(state.time * 3 + a.phase) * 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#e8ccff';
    ctx.font = 'bold 16px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('?', ax, ay + 5);
  }
  // Particles.
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x - cam.x, p.y - cam.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawShip(ctx, state, cam);
  drawMinimap(ctx, state, cam);
  drawHud(ctx, state);
}

function centred(ctx, lines, yStart) {
  ctx.textAlign = 'center';
  let y = yStart;
  lines.forEach((line) => {
    y += line.gap;
    ctx.fillStyle = line.colour || PALETTE.text;
    ctx.font = line.font || `16px ${FONT}`;
    ctx.fillText(line.text, FIELD.width / 2, y);
  });
}

export function render(ctx, state, screen) {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  const cam = cameraFor(state);
  if (screen === SCREEN_TITLE) {
    drawWorld(ctx, state, cam);
    ctx.fillStyle = 'rgba(3,5,12,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7fe7ff';
    ctx.font = `bold 13px ${MONO}`;
    ctx.fillText('A  S P A C E  E X P L O R A T I O N  G A M E', FIELD.width / 2, 148);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 74px ' + FONT;
    ctx.fillText('STELLAR DRIFT', FIELD.width / 2, 226);
    ctx.fillStyle = PALETTE.shipTrim;
    ctx.font = 'italic 21px ' + FONT;
    ctx.fillText('Survey of the Aurelia Reach', FIELD.width / 2, 262);
    centred(ctx, [
      { text: 'Eight worlds. One lost beacon. A ship, a scanner, and a long way home.', font: `16px ${FONT}`, colour: PALETTE.muted, gap: 30 },
      { text: '', gap: 22 },
      { text: 'WASD / ARROW KEYS — fly      CLICK — set course / pick a world', font: `15px ${FONT}`, gap: 28 },
      { text: 'E — scan a nearby world      P — pause      M — mute      R — restart', font: `15px ${FONT}`, gap: 28 },
      { text: '', gap: 26 },
      { text: '▶  PRESS ENTER OR CLICK TO LAUNCH', font: `bold 19px ${FONT}`, colour: PALETTE.good, gap: 30 },
      { text: state.best > 0 ? `Best survey yet: ${state.best} resource units` : 'No expeditions flown yet — be the first to map the Reach', font: `13px ${FONT}`, colour: PALETTE.muted, gap: 26 },
    ], 330);
    return;
  }
  drawWorld(ctx, state, cam);
  if (screen === SCREEN_PAUSE) {
    ctx.fillStyle = 'rgba(3,5,12,0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    centred(ctx, [
      { text: 'PAUSED', font: 'bold 52px ' + FONT, gap: 64 },
      { text: 'The Reach waits for no one — except right now.', font: `16px ${FONT}`, colour: PALETTE.muted, gap: 30 },
      { text: 'Press P or click to keep flying', font: `15px ${FONT}`, colour: PALETTE.good, gap: 28 },
    ], 300);
  } else if (screen === SCREEN_WIN) {
    ctx.fillStyle = 'rgba(3,8,4,0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    centred(ctx, [
      { text: '★  MISSION COMPLETE  ★', font: 'bold 46px ' + FONT, colour: PALETTE.good, gap: 58 },
      { text: 'All eight worlds surveyed. The lost beacon is home.', font: `18px ${FONT}`, gap: 32 },
      { text: `Resources gathered: ${state.collected} units   ·   Worlds surveyed: ${state.surveyed}/8   ·   Time: ${Math.floor(state.time / 60)}:${Math.floor(state.time % 60).toString().padStart(2, '0')}`, font: `16px ${FONT}`, colour: PALETTE.muted, gap: 30 },
      { text: `He-3 ${state.cargo.helium}  ·  Titanium ${state.cargo.titanium}  ·  Xenocrystals ${state.cargo.xeno}  ·  Data ${state.cargo.data}`, font: `16px ${FONT}`, gap: 30 },
      { text: 'Press R to fly the Reach again', font: `15px ${FONT}`, colour: PALETTE.good, gap: 30 },
    ], 250);
  } else if (screen === SCREEN_OVER) {
    ctx.fillStyle = 'rgba(12,3,5,0.66)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    centred(ctx, [
      { text: 'SIGNAL LOST', font: 'bold 52px ' + FONT, colour: PALETTE.bad, gap: 64 },
      { text: state.overReason, font: `18px ${FONT}`, gap: 32 },
      { text: `Worlds surveyed: ${state.surveyed}/8   ·   Resources: ${state.collected} units`, font: `16px ${FONT}`, colour: PALETTE.muted, gap: 30 },
      { text: 'Press R to launch a new expedition', font: `15px ${FONT}`, colour: PALETTE.good, gap: 30 },
    ], 280);
  }
}

export { PLANETS };
