// Stillwater Ledger — all drawing. A dawn-to-dusk lake painted in layers:
// sky, sun, far hills, pine shore, mist, water with a glitter path, fish
// shadows below the surface, the dock, the angler, the bending rod and line,
// then the ledger panels. Decorative placement comes from a fixed seed so
// every frame of the same moment looks the same.

import {
  W, H, WATER_Y, DOCK_X, DOCK_END, DOCK_Y, ANGLER_X, ROD_TIP,
  SPECIES, RARITY_NAMES, RARITY_COLOURS, UPGRADES, statsFor, zoneAt, ZONE_NAMES,
} from './config.js';
import { PHASE, creelWorth, speciesById } from './world.js';
import { makeRng, range } from './random.js';

const deco = makeRng(987123);
const CLOUDS = Array.from({ length: 7 }, () => ({
  x: range(deco, 0, W), y: range(deco, 36, 190), s: range(deco, 0.6, 1.5), v: range(deco, 2, 6),
}));
const PINES = Array.from({ length: 46 }, (_, i) => ({
  x: 380 + i * 20 + range(deco, -7, 7), h: range(deco, 44, 104), w: range(deco, 13, 22),
}));
const REEDS = Array.from({ length: 34 }, () => ({
  x: range(deco, 404, 560), h: range(deco, 40, 96), lean: range(deco, -7, 7),
}));
const LILIES = Array.from({ length: 12 }, () => ({
  x: range(deco, 470, 1240), y: range(deco, WATER_Y + 26, WATER_Y + 190), r: range(deco, 13, 30),
}));
const STARS = Array.from({ length: 70 }, () => ({
  x: range(deco, 0, W), y: range(deco, 8, 300), r: range(deco, 0.6, 1.8),
}));
const BIRDS = Array.from({ length: 5 }, (_, i) => ({ off: i * 47, y: 92 + i * 16, v: 13 + i * 2 }));

// Sky palettes keyed by dayT: dawn, morning, noon, afternoon, dusk.
const SKY = [
  { t: 0.0, top: '#2e4460', mid: '#c97b5a', low: '#f2b879', water: '#31556b', deep: '#16283a', sun: '#ffd9a0' },
  { t: 0.22, top: '#5d8fc0', mid: '#a8c8dd', low: '#f6ddae', water: '#3d6d84', deep: '#1c3648', sun: '#fff0c0' },
  { t: 0.5, top: '#4f93c9', mid: '#9fd0e8', low: '#dff2f2', water: '#3a7d94', deep: '#1d4256', sun: '#fff8d8' },
  { t: 0.78, top: '#5d7fb4', mid: '#d9a06b', low: '#f7c98a', water: '#38637c', deep: '#1a3247', sun: '#ffd9a0' },
  { t: 1.0, top: '#232c4e', mid: '#8a4f63', low: '#e88a5a', water: '#2c4a63', deep: '#122233', sun: '#ffb37a' },
];

function lerp(a, b, t) { return a + (b - a) * t; }
function mixColour(c1, c2, t) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1); const b = p(c2);
  return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
}
function palette(dayT) {
  let i = 0;
  while (i < SKY.length - 2 && dayT > SKY[i + 1].t) i++;
  const a = SKY[i]; const b = SKY[i + 1];
  const t = Math.max(0, Math.min(1, (dayT - a.t) / (b.t - a.t)));
  const out = {};
  for (const k of ['top', 'mid', 'low', 'water', 'deep', 'sun']) out[k] = mixColour(a[k], b[k], t);
  return out;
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

function text(ctx, str, x, y, { size = 16, colour = '#f7e8c3', align = 'left', weight = 600, font = 'Georgia, serif', alpha = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
  ctx.restore();
}

// One fish, drawn facing +x, centred on (0,0). `len` is nose-to-tail pixels.
export function drawFish(ctx, species, len, { silhouette = false, flip = false, wiggle = 0 } = {}) {
  const hgt = len * 0.34;
  ctx.save();
  if (flip) ctx.scale(-1, 1);
  const body = silhouette ? 'rgba(10,26,38,0.55)' : species.body;
  const belly = silhouette ? 'rgba(10,26,38,0.55)' : species.belly;
  const fin = silhouette ? 'rgba(10,26,38,0.55)' : species.fin;
  const sway = Math.sin(wiggle) * len * 0.05;
  // Tail.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.34, 0);
  ctx.quadraticCurveTo(-len * 0.52, -hgt * 0.85 + sway, -len * 0.56, -hgt * 0.72 + sway);
  ctx.quadraticCurveTo(-len * 0.47, sway * 0.6, -len * 0.56, hgt * 0.72 + sway);
  ctx.quadraticCurveTo(-len * 0.52, hgt * 0.85 + sway, -len * 0.34, 0);
  ctx.fill();
  // Body.
  const grad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.72, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.28, -hgt * 0.62, -len * 0.05, -hgt * 0.52);
  ctx.quadraticCurveTo(-len * 0.36, -hgt * 0.34, -len * 0.4, 0);
  ctx.quadraticCurveTo(-len * 0.36, hgt * 0.34, -len * 0.05, hgt * 0.52);
  ctx.quadraticCurveTo(len * 0.28, hgt * 0.62, len * 0.5, 0);
  ctx.fill();
  if (!silhouette) {
    // Dorsal fin.
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.moveTo(len * 0.08, -hgt * 0.5);
    ctx.quadraticCurveTo(-len * 0.08, -hgt * 0.95, -len * 0.24, -hgt * 0.42);
    ctx.quadraticCurveTo(-len * 0.05, -hgt * 0.36, len * 0.08, -hgt * 0.5);
    ctx.fill();
    drawPattern(ctx, species, len, hgt);
    // Gill curve and eye.
    ctx.strokeStyle = 'rgba(30,30,30,0.28)';
    ctx.lineWidth = Math.max(1, len * 0.012);
    ctx.beginPath();
    ctx.arc(len * 0.24, 0, hgt * 0.42, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#17222b';
    ctx.beginPath();
    ctx.arc(len * 0.36, -hgt * 0.14, Math.max(1.6, len * 0.028), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(len * 0.37, -hgt * 0.19, Math.max(0.7, len * 0.011), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPattern(ctx, species, len, hgt) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.28, -hgt * 0.62, -len * 0.05, -hgt * 0.52);
  ctx.quadraticCurveTo(-len * 0.36, -hgt * 0.34, -len * 0.4, 0);
  ctx.quadraticCurveTo(-len * 0.36, hgt * 0.34, -len * 0.05, hgt * 0.52);
  ctx.quadraticCurveTo(len * 0.28, hgt * 0.62, len * 0.5, 0);
  ctx.clip();
  const rng = makeRng(species.id.length * 131 + 7);
  switch (species.pattern) {
    case 'bars':
      ctx.fillStyle = 'rgba(122,62,14,0.5)';
      for (let i = 0; i < 4; i++) ctx.fillRect(len * (0.22 - i * 0.17), -hgt, len * 0.07, hgt * 2);
      break;
    case 'stripe':
      ctx.fillStyle = 'rgba(240,250,250,0.65)';
      ctx.fillRect(-len * 0.45, -hgt * 0.1, len, hgt * 0.2);
      break;
    case 'speckle':
    case 'spots':
      ctx.fillStyle = species.pattern === 'spots' ? 'rgba(70,60,90,0.55)' : 'rgba(60,80,60,0.45)';
      for (let i = 0; i < 26; i++) {
        ctx.beginPath();
        ctx.arc(range(rng, -len * 0.36, len * 0.42), range(rng, -hgt * 0.42, hgt * 0.42), len * 0.018, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'scales':
      ctx.strokeStyle = 'rgba(90,50,16,0.4)';
      ctx.lineWidth = 1.4;
      for (let row = 0; row < 3; row++) {
        for (let i = 0; i < 6; i++) {
          ctx.beginPath();
          ctx.arc(len * (0.3 - i * 0.13) + (row % 2) * len * 0.06, -hgt * 0.3 + row * hgt * 0.3, len * 0.07, 0.2, Math.PI - 0.2);
          ctx.stroke();
        }
      }
      break;
    case 'whiskers':
      ctx.strokeStyle = 'rgba(230,230,240,0.8)';
      ctx.lineWidth = Math.max(1.2, len * 0.014);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(len * 0.46, hgt * 0.12 * s);
        ctx.quadraticCurveTo(len * 0.66, hgt * 0.3 * s, len * 0.72, hgt * 0.62 * s);
        ctx.stroke();
      }
      break;
    case 'moon':
      ctx.fillStyle = 'rgba(216,178,92,0.85)';
      ctx.beginPath(); ctx.arc(-len * 0.02, -hgt * 0.05, hgt * 0.34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = species.body;
      ctx.beginPath(); ctx.arc(len * 0.06, -hgt * 0.14, hgt * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(216,178,92,0.6)';
      ctx.beginPath(); ctx.arc(-len * 0.26, hgt * 0.16, hgt * 0.14, 0, Math.PI * 2); ctx.fill();
      break;
    case 'flames':
      ctx.fillStyle = 'rgba(216,110,32,0.55)';
      for (let i = 0; i < 5; i++) {
        const x = len * (0.3 - i * 0.16);
        ctx.beginPath();
        ctx.moveTo(x, hgt * 0.5);
        ctx.quadraticCurveTo(x - len * 0.05, 0, x, -hgt * 0.52);
        ctx.quadraticCurveTo(x + len * 0.06, 0, x + len * 0.05, hgt * 0.5);
        ctx.fill();
      }
      break;
    case 'glass':
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fillRect(-len * 0.45, -hgt * 0.42, len, hgt * 0.22);
      ctx.strokeStyle = 'rgba(90,140,140,0.6)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-len * 0.38, 0);
      ctx.lineTo(len * 0.44, 0);
      ctx.stroke();
      break;
    case 'lantern': {
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, len * 0.42);
      glow.addColorStop(0, 'rgba(255,220,120,0.95)');
      glow.addColorStop(1, 'rgba(255,180,60,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(-len * 0.5, -hgt, len, hgt * 2);
      ctx.strokeStyle = 'rgba(120,64,10,0.55)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.ellipse(len * (0.24 - i * 0.17), 0, len * 0.045, hgt * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

export function render(ctx, state) {
  const pal = palette(state.dayT);
  const t = state.time;
  drawSky(ctx, state, pal, t);
  drawShore(ctx, state, pal, t);
  drawWater(ctx, state, pal, t);
  drawUnderwater(ctx, state, t);
  drawDock(ctx, state, t);
  drawAnglerAndLine(ctx, state, t);
  drawEffects(ctx, state);
  drawHud(ctx, state);
  if (state.phase === PHASE.TITLE) drawTitle(ctx, state);
  if (state.phase === PHASE.CAUGHT && state.catchCard) drawCatchCard(ctx, state);
  if (state.phase === PHASE.DAYOVER) drawDayOver(ctx, state);
  if (state.panel === 'log') drawLedger(ctx, state);
  if (state.panel === 'shop') drawShop(ctx, state);
  if (state.panel === 'help') drawHelp(ctx, state);
  if (state.paused) {
    ctx.fillStyle = 'rgba(10,18,26,0.45)';
    ctx.fillRect(0, 0, W, H);
    text(ctx, 'Paused — press P to return to the water', W / 2, H / 2, { size: 26, align: 'center' });
  }
}

function sunPos(dayT) {
  const ang = Math.PI * (0.08 + dayT * 0.84);
  return { x: W / 2 - Math.cos(ang) * 520, y: WATER_Y - Math.sin(ang) * 330 - 24 };
}

function drawSky(ctx, state, pal, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(0.62, pal.mid);
  grad.addColorStop(1, pal.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y);
  // Stars fade in at the day's two ends.
  const starAlpha = Math.max(0, 0.75 - Math.sin(Math.PI * Math.min(1, Math.max(0, state.dayT))) * 1.1);
  if (starAlpha > 0.03) {
    ctx.fillStyle = '#ffffff';
    for (const s of STARS) {
      ctx.globalAlpha = starAlpha * (0.5 + 0.5 * Math.sin(t * 1.7 + s.x));
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  const sun = sunPos(state.dayT);
  const glow = ctx.createRadialGradient(sun.x, sun.y, 8, sun.x, sun.y, 190);
  glow.addColorStop(0, pal.sun);
  glow.addColorStop(0.25, 'rgba(255,214,150,0.5)');
  glow.addColorStop(1, 'rgba(255,214,150,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sun.x - 200, sun.y - 200, 400, 400);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sun.x, sun.y, 34, 0, Math.PI * 2); ctx.fill();
  // Clouds.
  ctx.fillStyle = 'rgba(255,250,240,0.72)';
  for (const c of CLOUDS) {
    const x = ((c.x + t * c.v) % (W + 320)) - 160;
    ctx.save();
    ctx.translate(x, c.y);
    ctx.scale(c.s, c.s * 0.55);
    for (const [dx, dy, r] of [[0, 0, 42], [38, 6, 32], [-40, 8, 30], [8, -14, 30]]) {
      ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  // Birds, far off.
  ctx.strokeStyle = 'rgba(30,44,58,0.75)';
  ctx.lineWidth = 2;
  for (const b of BIRDS) {
    const x = ((t * b.v + b.off * 9) % (W + 160)) - 80;
    const flap = Math.sin(t * 6 + b.off) * 4;
    ctx.beginPath();
    ctx.moveTo(x - 9, b.y + flap);
    ctx.quadraticCurveTo(x, b.y - 3, x + 1, b.y);
    ctx.quadraticCurveTo(x + 3, b.y - 3, x + 11, b.y + flap);
    ctx.stroke();
  }
}

function drawShore(ctx, state, pal, t) {
  // Far hills.
  ctx.fillStyle = mixColour('#5d7d8c', '#2c3e55', Math.abs(state.dayT - 0.5) * 1.1);
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.quadraticCurveTo(240, 300, 520, 372);
  ctx.quadraticCurveTo(760, 300, 1010, 366);
  ctx.quadraticCurveTo(1160, 330, W, 384);
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
  ctx.fill();
  // Pine shore on the right and behind the dock.
  ctx.fillStyle = mixColour('#2f5747', '#16283a', Math.abs(state.dayT - 0.5) * 0.9);
  ctx.beginPath();
  ctx.moveTo(360, WATER_Y);
  ctx.quadraticCurveTo(760, WATER_Y - 42, W, WATER_Y - 30);
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
  ctx.fill();
  for (const p of PINES) {
    const base = WATER_Y - 14 - Math.sin(p.x * 0.004) * 12;
    ctx.fillStyle = mixColour('#27503f', '#122433', Math.abs(state.dayT - 0.5) * 0.9);
    for (let tier = 0; tier < 3; tier++) {
      const w = p.w * (1 - tier * 0.26);
      const y = base - p.h * (tier / 3);
      ctx.beginPath();
      ctx.moveTo(p.x - w, y);
      ctx.lineTo(p.x, y - p.h * 0.46);
      ctx.lineTo(p.x + w, y);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Left headland behind the dock.
  ctx.fillStyle = mixColour('#33523f', '#182c33', Math.abs(state.dayT - 0.5) * 0.9);
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.lineTo(0, 356);
  ctx.quadraticCurveTo(150, 322, 330, 392);
  ctx.quadraticCurveTo(410, 420, 430, WATER_Y);
  ctx.closePath();
  ctx.fill();
  for (const [x, h] of [[52, 92], [112, 118], [176, 84], [238, 104]]) {
    const base = 392 - Math.abs(x - 160) * 0.12;
    ctx.fillStyle = mixColour('#22452f', '#10222b', Math.abs(state.dayT - 0.5) * 0.9);
    for (let tier = 0; tier < 3; tier++) {
      const w = 20 * (1 - tier * 0.26);
      const y = base - h * (tier / 3);
      ctx.beginPath();
      ctx.moveTo(x - w, y);
      ctx.lineTo(x, y - h * 0.46);
      ctx.lineTo(x + w, y);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Mist lying on the water, thickest at dawn and dusk.
  const mist = 0.34 - Math.sin(Math.PI * state.dayT) * 0.22;
  if (mist > 0.04) {
    const grad = ctx.createLinearGradient(0, WATER_Y - 46, 0, WATER_Y + 8);
    grad.addColorStop(0, 'rgba(240,246,244,0)');
    grad.addColorStop(1, `rgba(240,246,244,${mist})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, WATER_Y - 46, W, 54);
  }
}

function drawWater(ctx, state, pal, t) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, pal.water);
  grad.addColorStop(1, pal.deep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // Sun glitter path.
  const sun = sunPos(state.dayT);
  const rng = makeRng(4242);
  ctx.fillStyle = pal.sun;
  for (let i = 0; i < 90; i++) {
    const y = WATER_Y + 8 + rng() * (H - WATER_Y - 30);
    const spread = 26 + (y - WATER_Y) * 0.55;
    const x = sun.x + (rng() - 0.5) * 2 * spread + Math.sin(t * 2 + i * 1.7) * 7;
    const w = 6 + rng() * 26 * (0.4 + (y - WATER_Y) / (H - WATER_Y));
    ctx.globalAlpha = 0.10 + 0.16 * Math.abs(Math.sin(t * 1.6 + i * 2.3));
    ctx.fillRect(x - w / 2, y, w, 2.2);
  }
  ctx.globalAlpha = 1;
  // Rolling wave lines.
  ctx.strokeStyle = 'rgba(235,248,248,0.20)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 7; row++) {
    const y = WATER_Y + 16 + row * 34;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 26) {
      const yy = y + Math.sin(x * 0.016 + t * (0.9 + row * 0.13) + row * 1.9) * 3;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Surface line.
  ctx.strokeStyle = 'rgba(250,252,246,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 22) {
    const yy = WATER_Y + Math.sin(x * 0.02 + t * 1.5) * 1.8;
    if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
  }
  ctx.stroke();
  // Lily pads.
  for (const l of LILIES) {
    const bob = Math.sin(t * 1.2 + l.x) * 1.6;
    ctx.fillStyle = 'rgba(58,110,74,0.9)';
    ctx.beginPath();
    ctx.ellipse(l.x, l.y + bob, l.r, l.r * 0.34, 0, 0.35, Math.PI * 2 - 0.35);
    ctx.lineTo(l.x, l.y + bob);
    ctx.fill();
    ctx.fillStyle = 'rgba(140,190,140,0.5)';
    ctx.beginPath();
    ctx.ellipse(l.x - l.r * 0.2, l.y + bob - 2, l.r * 0.55, l.r * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (LILIES[2]) { // one pink bloom
    const l = LILIES[2];
    ctx.fillStyle = '#f2a7c3';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(l.x + Math.cos(a) * 6, l.y - 4 + Math.sin(a) * 3, 6, 3.4, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f7d774';
    ctx.beginPath(); ctx.arc(l.x, l.y - 4, 3.4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawUnderwater(ctx, state, t) {
  for (const s of state.shadows) {
    ctx.save();
    ctx.translate(s.x, s.y + Math.sin(s.wobble) * 4);
    drawFish(ctx, speciesById(s.speciesId), 74 * s.size, {
      silhouette: true, flip: s.dir < 0, wiggle: t * 5 + s.wobble * 3,
    });
    ctx.restore();
  }
  // The fish circling the bobber shows its colours as it commits.
  const wf = state.waitFish;
  if (wf && (state.phase === PHASE.WAIT || state.phase === PHASE.BITE)) {
    ctx.save();
    ctx.translate(wf.x, wf.y);
    ctx.globalAlpha = 0.45 + wf.interest * 0.55;
    drawFish(ctx, speciesById(wf.speciesId), 96, {
      silhouette: wf.interest < 0.55,
      flip: state.bobber && wf.x > state.bobber.x,
      wiggle: t * 7,
    });
    ctx.restore();
  }
  // Reeds at the near shore.
  ctx.strokeStyle = 'rgba(44,84,58,0.95)';
  ctx.lineWidth = 3;
  for (const r of REEDS) {
    const sway = Math.sin(t * 1.1 + r.x * 0.05) * 3;
    ctx.beginPath();
    ctx.moveTo(r.x, WATER_Y + 44);
    ctx.quadraticCurveTo(r.x + r.lean, WATER_Y + 44 - r.h * 0.6, r.x + r.lean + sway, WATER_Y + 44 - r.h);
    ctx.stroke();
    ctx.fillStyle = '#6b4a2a';
    ctx.beginPath();
    ctx.ellipse(r.x + r.lean + sway, WATER_Y + 44 - r.h, 3.4, 9, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDock(ctx, state, t) {
  // Posts.
  ctx.fillStyle = '#4a3626';
  for (const x of [DOCK_X + 18, 232, DOCK_END - 26]) {
    ctx.fillRect(x, DOCK_Y, 15, 150);
    ctx.fillStyle = 'rgba(255,255,255,0.13)';
    ctx.fillRect(x, WATER_Y + 6, 15, 3);
    ctx.fillStyle = '#4a3626';
  }
  // Planks.
  for (let i = 0; i < 9; i++) {
    const x = DOCK_X + i * 31;
    ctx.fillStyle = i % 2 ? '#7a5a3a' : '#86643f';
    ctx.fillRect(x, DOCK_Y, 29, 13);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(x, DOCK_Y + 11, 29, 2);
  }
  ctx.fillStyle = '#5d4430';
  ctx.fillRect(DOCK_X, DOCK_Y + 13, DOCK_END - DOCK_X, 9);
  // Creel basket on the dock, fuller as the catch grows.
  const bx = 150; const by = DOCK_Y;
  ctx.fillStyle = '#a87f4a';
  ctx.beginPath();
  ctx.moveTo(bx - 30, by);
  ctx.lineTo(bx + 30, by);
  ctx.lineTo(bx + 22, by - 38);
  ctx.lineTo(bx - 22, by - 38);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,28,0.65)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(bx - 30 + i * 2, by - i * 9.5);
    ctx.lineTo(bx + 30 - i * 2, by - i * 9.5);
    ctx.stroke();
  }
  if (state.creel.length > 0) {
    const top = state.creel[state.creel.length - 1];
    ctx.save();
    ctx.translate(bx + 4, by - 42);
    ctx.rotate(-0.5 + Math.sin(t * 2.4) * 0.06);
    drawFish(ctx, speciesById(top.speciesId), 62, { wiggle: t * 6 });
    ctx.restore();
  }
  // Shop sign post.
  ctx.fillStyle = '#4a3626';
  ctx.fillRect(214, DOCK_Y - 86, 7, 86);
  ctx.fillStyle = '#f2e3c2';
  roundRect(ctx, 176, DOCK_Y - 122, 84, 40, 6);
  ctx.fill();
  ctx.strokeStyle = '#8a6a3e';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'DOCK SHOP', 218, DOCK_Y - 108, { size: 13, colour: '#5d4430', align: 'center', weight: 700 });
  text(ctx, 'press B', 218, DOCK_Y - 92, { size: 11, colour: '#8a6a3e', align: 'center', weight: 500 });
  // Lantern on the end post, lit as dusk comes.
  const lx = DOCK_END - 18; const ly = DOCK_Y - 64;
  ctx.fillStyle = '#4a3626';
  ctx.fillRect(lx - 3, DOCK_Y - 58, 6, 58);
  const lit = Math.max(0, (state.dayT - 0.55) / 0.45);
  if (lit > 0.02) {
    const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 120);
    glow.addColorStop(0, `rgba(255,196,96,${0.55 * lit})`);
    glow.addColorStop(1, 'rgba(255,196,96,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 120, ly - 120, 240, 240);
  }
  ctx.fillStyle = lit > 0.1 ? '#ffd98a' : '#cbb98f';
  roundRect(ctx, lx - 9, ly - 13, 18, 26, 5);
  ctx.fill();
  ctx.strokeStyle = '#4a3626';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.beginPath(); ctx.moveTo(lx - 11, ly - 13); ctx.lineTo(lx, ly - 22); ctx.lineTo(lx + 11, ly - 13); ctx.stroke();
}

function rodTipFor(state) {
  // The rod bends toward the fish as tension climbs.
  let bend = 0;
  if (state.phase === PHASE.FIGHT && state.hooked) bend = state.hooked.tension / 118;
  if (state.phase === PHASE.CHARGE) bend = -state.power * 0.55;
  if (state.phase === PHASE.BITE) bend = 0.45;
  return { x: ROD_TIP.x + bend * 34, y: ROD_TIP.y + bend * 52, bend };
}

function drawAnglerAndLine(ctx, state, t) {
  const tip = rodTipFor(state);
  const hand = { x: ANGLER_X + 34, y: DOCK_Y - 96 };
  // Line first, so the angler stands in front of it.
  const lineTo = lineEnd(state, t);
  if (lineTo) {
    ctx.strokeStyle = 'rgba(250,250,244,0.9)';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    const sag = state.phase === PHASE.FIGHT ? 6 : 46;
    ctx.quadraticCurveTo((tip.x + lineTo.x) / 2, Math.max(tip.y, lineTo.y) + sag, lineTo.x, lineTo.y);
    ctx.stroke();
  }
  // Angler: boots, trousers, sweater, scarf, hat, arms to the rod.
  const ax = ANGLER_X; const ay = DOCK_Y;
  const bob = Math.sin(t * 1.4) * 1.4;
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(ax + 6, ay + 3, 34, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3c4a57';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax - 4, ay - 58 + bob); ctx.lineTo(ax - 10, ay - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 8, ay - 58 + bob); ctx.lineTo(ax + 18, ay - 4); ctx.stroke();
  ctx.fillStyle = '#2c2620';
  ctx.fillRect(ax - 20, ay - 8, 22, 8);
  ctx.fillRect(ax + 10, ay - 8, 24, 8);
  // Sweater body.
  ctx.fillStyle = '#b8542f';
  roundRect(ctx, ax - 19, ay - 122 + bob, 42, 68, 14);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,220,180,0.35)';
  ctx.fillRect(ax - 19, ay - 86 + bob, 42, 7);
  ctx.fillRect(ax - 19, ay - 70 + bob, 42, 7);
  // Arms reaching to the rod grip.
  ctx.strokeStyle = '#a34a29';
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(ax + 14, ay - 112 + bob); ctx.quadraticCurveTo(ax + 34, ay - 104, hand.x, hand.y + bob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 10, ay - 100 + bob); ctx.quadraticCurveTo(ax + 26, ay - 88, hand.x - 12, hand.y + 14 + bob); ctx.stroke();
  // Head, scarf, hat.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(ax + 4, ay - 140 + bob, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#31556b';
  roundRect(ctx, ax - 12, ay - 128 + bob, 34, 13, 6);
  ctx.fill();
  ctx.fillRect(ax - 14, ay - 118 + bob, 10, 26);
  ctx.fillStyle = '#d9a84e';
  ctx.beginPath(); ctx.ellipse(ax + 4, ay - 152 + bob, 27, 7, 0, 0, Math.PI * 2); ctx.fill();
  roundRect(ctx, ax - 13, ay - 172 + bob, 34, 22, 9);
  ctx.fill();
  ctx.fillStyle = '#b8542f';
  ctx.fillRect(ax - 13, ay - 158 + bob, 34, 6);
  // Rod: grip to bent tip.
  ctx.strokeStyle = '#6b4a2a';
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.moveTo(hand.x - 26, hand.y + 22 + bob);
  ctx.quadraticCurveTo(hand.x + 62, hand.y - 66 + bob + tip.bend * 18, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240,220,190,0.8)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(hand.x - 26, hand.y + 22 + bob);
  ctx.quadraticCurveTo(hand.x + 62, hand.y - 66 + bob + tip.bend * 18, tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#8a8f96';
  ctx.beginPath(); ctx.arc(hand.x - 6, hand.y + 16 + bob, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#565b61';
  ctx.beginPath(); ctx.arc(hand.x - 6, hand.y + 16 + bob, 3.4, 0, Math.PI * 2); ctx.fill();

  drawBobberAndFish(ctx, state, t);
  if (state.leap) {
    const l = state.leap;
    ctx.save();
    ctx.translate(l.x, l.y);
    ctx.rotate(Math.atan2(l.vy, l.vx) * 0.55);
    drawFish(ctx, speciesById(l.speciesId), 90 + l.kg * 14, { wiggle: t * 16 });
    ctx.restore();
  }
}

function lineEnd(state, t) {
  if (state.phase === PHASE.FIGHT && state.hooked) {
    return { x: state.hooked.x - 30, y: WATER_Y - 4 };
  }
  if (state.bobber) {
    const b = state.bobber;
    if (!b.landed) return { x: b.x, y: b.y };
    const dip = state.phase === PHASE.BITE ? 13 : Math.sin(t * 2.6) * 2.4;
    return { x: b.x, y: WATER_Y - 6 + dip };
  }
  return null;
}

function drawBobberAndFish(ctx, state, t) {
  const b = state.bobber;
  if (state.phase === PHASE.FIGHT && state.hooked) {
    const h = state.hooked;
    const species = speciesById(h.speciesId);
    // The fish at the surface, thrashing on the line.
    ctx.save();
    ctx.translate(h.x, WATER_Y - 8 + Math.sin(t * 9) * 5);
    ctx.rotate(Math.sin(t * 7) * 0.16 - 0.08);
    drawFish(ctx, species, 104 + h.kg * 13, { flip: true, wiggle: t * 18 });
    ctx.restore();
    // White water around it.
    ctx.fillStyle = 'rgba(245,252,250,0.75)';
    for (let i = 0; i < 7; i++) {
      const x = h.x - 56 + i * 18 + Math.sin(t * 11 + i * 2) * 4;
      ctx.beginPath();
      ctx.ellipse(x, WATER_Y + 3, 13, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (!b) return;
  const dip = b.landed
    ? (state.phase === PHASE.BITE ? 13 : Math.sin(t * 2.6) * 2.4 + (state.waitFish && state.waitFish.interest > 0.6 ? Math.sin(t * 9) * 2.2 : 0))
    : 0;
  const y = (b.landed ? WATER_Y - 6 : b.y) + dip;
  ctx.save();
  ctx.translate(b.x, y);
  ctx.rotate(b.landed ? Math.sin(t * 2.2) * 0.14 : 0.5);
  ctx.fillStyle = '#d63c2e';
  ctx.beginPath(); ctx.arc(0, 0, 8, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#f7f2e2';
  ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = 'rgba(40,40,40,0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#d63c2e';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, -17); ctx.stroke();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.arc(0, -18, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (state.phase === PHASE.BITE) {
    const pulse = 1 + Math.sin(t * 14) * 0.16;
    ctx.save();
    ctx.translate(b.x, WATER_Y - 58);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a5a14';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    text(ctx, '!', 0, 1, { size: 27, colour: '#5d3a08', align: 'center', weight: 800 });
    ctx.restore();
  }
}

function drawEffects(ctx, state) {
  for (const r of state.ripples) {
    ctx.strokeStyle = `rgba(240,250,248,${Math.max(0, r.alpha)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(245,252,252,0.92)';
  for (const p of state.particles) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Cast trajectory preview while charging.
  if (state.phase === PHASE.CHARGE) {
    const targetX = 500 + state.power * 715;
    ctx.fillStyle = 'rgba(255,246,220,0.85)';
    for (let i = 1; i <= 14; i++) {
      const f = i / 15;
      const x = ROD_TIP.x + (targetX - ROD_TIP.x) * f;
      const y = ROD_TIP.y + (WATER_Y - ROD_TIP.y) * f - Math.sin(f * Math.PI) * (90 + state.power * 130);
      ctx.globalAlpha = 0.25 + f * 0.6;
      ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(242,193,78,0.9)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(targetX, WATER_Y + 3, 26, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    text(ctx, ZONE_NAMES[zoneAt(targetX)], targetX, WATER_Y - 26, { size: 15, align: 'center', colour: '#ffe9b8' });
  }
}

function panel(ctx, x, y, w, h, title) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#f6ecd4';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#b08d57';
  ctx.lineWidth = 2.4;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(176,141,87,0.4)';
  ctx.lineWidth = 1.2;
  roundRect(ctx, x + 9, y + 9, w - 18, h - 18, 10);
  ctx.stroke();
  if (title) text(ctx, title, x + w / 2, y + 36, { size: 27, colour: '#4d3a20', align: 'center', weight: 700 });
}

function drawHud(ctx, state) {
  const st = statsFor(state.upgrades);
  // Top bar.
  ctx.fillStyle = 'rgba(13,26,38,0.8)';
  roundRect(ctx, 18, 14, 1244, 52, 13);
  ctx.fill();
  ctx.strokeStyle = 'rgba(247,232,195,0.25)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  text(ctx, `Day ${state.day}`, 42, 41, { size: 21, weight: 700 });
  // Day arc with the sun's progress.
  const arcX = 150; const arcW = 170;
  ctx.strokeStyle = 'rgba(247,232,195,0.4)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(arcX, 52);
  ctx.quadraticCurveTo(arcX + arcW / 2, 8, arcX + arcW, 52);
  ctx.stroke();
  const f = Math.min(1, state.dayT);
  const sx = arcX + arcW * f;
  const sy = 52 - Math.sin(f * Math.PI) * 30;
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.arc(sx, sy, 7, 0, Math.PI * 2); ctx.fill();
  const clock = state.dayT < 0.33 ? 'morning' : state.dayT < 0.66 ? 'midday' : state.dayT < 0.88 ? 'afternoon' : 'dusk';
  text(ctx, clock, arcX + arcW + 16, 41, { size: 16, colour: '#d9e6dd' });
  // Coins, creel, catch count, ledger progress.
  const items = [
    [`◉ ${state.coins} coins`, 560],
    [`Creel ${state.creel.length}/${st.creelCapacity} · worth ${creelWorth(state)}`, 700],
    [`Caught today ${state.caughtToday}`, 960],
    [`Ledger ${Object.keys(state.log).length}/${SPECIES.length}`, 1110],
  ];
  for (const [label, x] of items) text(ctx, label, x, 41, { size: 17 });
  // Hint line.
  const hint = state.messageT > 0 ? state.message : defaultHint(state);
  if (hint && state.phase !== PHASE.TITLE && !state.panel) {
    ctx.fillStyle = 'rgba(13,26,38,0.55)';
    const w = Math.min(980, 34 + hint.length * 8.6);
    roundRect(ctx, W / 2 - w / 2, H - 52, w, 38, 19);
    ctx.fill();
    text(ctx, hint, W / 2, H - 33, { size: 16.5, align: 'center', colour: '#f7e8c3' });
  }
  // Toasts.
  state.toasts.forEach((toastItem, i) => {
    const alpha = Math.min(1, (3.4 - toastItem.t) / 0.7, toastItem.t / 0.25 + 0.2);
    text(ctx, toastItem.text, W / 2, 104 + i * 30, {
      size: 20, align: 'center', colour: toastItem.colour, weight: 700, alpha,
    });
  });
  // Power meter while charging.
  if (state.phase === PHASE.CHARGE) {
    const x = ANGLER_X - 90; const y = 196; const w = 260;
    ctx.fillStyle = 'rgba(13,26,38,0.66)';
    roundRect(ctx, x - 12, y - 30, w + 24, 62, 12);
    ctx.fill();
    text(ctx, 'CAST POWER', x + w / 2, y - 13, { size: 13, align: 'center', colour: '#d9e6dd', weight: 700 });
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    roundRect(ctx, x, y, w, 16, 8);
    ctx.fill();
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#8fd0a8');
    grad.addColorStop(0.65, '#f2c14e');
    grad.addColorStop(1, '#e86a4e');
    ctx.fillStyle = grad;
    roundRect(ctx, x, y, Math.max(10, w * state.power), 16, 8);
    ctx.fill();
  }
  // Tension meter while fighting.
  if (state.phase === PHASE.FIGHT && state.hooked) {
    const h = state.hooked;
    const x = W / 2 - 230; const y = 128; const w = 460;
    ctx.fillStyle = 'rgba(13,26,38,0.7)';
    roundRect(ctx, x - 16, y - 44, w + 32, 104, 14);
    ctx.fill();
    const species = speciesById(h.speciesId);
    text(ctx, `${species.name} — ${h.distance.toFixed(1)} m of line out`, W / 2, y - 24,
      { size: 18, align: 'center', weight: 700 });
    // Zones: slack / safe / strain.
    const safe = st.safeTension;
    const zones = [[0, 14, '#7fb8e8'], [14, safe, '#8fd0a8'], [safe, 92, '#f2c14e'], [92, 118, '#e86a4e']];
    for (const [a, b, colour] of zones) {
      ctx.fillStyle = colour;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(x + (a / 118) * w, y, ((b - a) / 118) * w, 20);
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.strokeRect(x, y, w, 20);
    const nx = x + (h.tension / 118) * w;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(nx, y - 8);
    ctx.lineTo(nx - 8, y - 20);
    ctx.lineTo(nx + 8, y - 20);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(nx - 2, y - 4, 4, 28);
    text(ctx, 'slack', x + 24, y + 36, { size: 13, align: 'center', colour: '#bcd6ea' });
    text(ctx, 'hold to reel — keep the needle in the green', W / 2, y + 36,
      { size: 14.5, align: 'center', colour: '#e8f0e2' });
    text(ctx, 'snap!', x + w - 26, y + 36, { size: 13, align: 'center', colour: '#f0b8a0' });
    if (h.surging > 0) {
      text(ctx, 'SURGE!', W / 2, y + 60, { size: 17, align: 'center', colour: '#f2c14e', weight: 800 });
    }
  }
}

function defaultHint(state) {
  switch (state.phase) {
    case PHASE.AIM: return 'Hold mouse or Space to charge · L ledger · B shop · H help';
    case PHASE.CHARGE: return 'Release to cast — farther water, stranger fish';
    case PHASE.WAIT: return 'Wait for the plunge… click to reel in empty';
    case PHASE.BITE: return 'STRIKE! Click or Space, now!';
    case PHASE.FIGHT: return 'Hold to reel · release before the needle runs red';
    case PHASE.CAUGHT: return 'Click or Space to cast again';
    default: return '';
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10,20,32,0.34)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'STILLWATER', W / 2, 168, { size: 84, align: 'center', weight: 800, colour: '#fdf3d8' });
  text(ctx, 'L E D G E R', W / 2, 238, { size: 44, align: 'center', weight: 700, colour: '#f2c14e' });
  text(ctx, 'Cast from the dock. Hook the bite. Mind the tension.', W / 2, 296,
    { size: 21, align: 'center', colour: '#eef4ea' });
  text(ctx, 'Every fish you land is written into the ledger — fill all ten pages.', W / 2, 328,
    { size: 18, align: 'center', colour: '#d9e6dd' });
  const pulse = 0.72 + Math.sin(state.time * 2.6) * 0.28;
  text(ctx, 'Click or press Space to begin the day', W / 2, 400,
    { size: 22, align: 'center', colour: '#ffe9b8', weight: 700, alpha: pulse });
  text(ctx, 'Mouse + Space to fish · L ledger · B dock shop · P pause · M mute', W / 2, 668,
    { size: 16, align: 'center', colour: 'rgba(240,246,240,0.85)' });
}

function drawCatchCard(ctx, state) {
  const card = state.catchCard;
  const species = speciesById(card.speciesId);
  const x = W / 2 - 250; const y = 138; const w = 500; const h = 352;
  panel(ctx, x, y, w, h, card.isNew ? 'A new page in the ledger!' : 'Caught!');
  // Rarity ribbon.
  ctx.fillStyle = RARITY_COLOURS[species.rarity];
  roundRect(ctx, x + w / 2 - 74, y + 58, 148, 28, 14);
  ctx.fill();
  text(ctx, RARITY_NAMES[species.rarity].toUpperCase(), x + w / 2, y + 73,
    { size: 14, align: 'center', colour: '#26313c', weight: 800 });
  ctx.save();
  ctx.translate(x + w / 2, y + 158);
  drawFish(ctx, species, 300, { wiggle: state.time * 3 });
  ctx.restore();
  text(ctx, species.name, x + w / 2, y + 234, { size: 32, align: 'center', colour: '#4d3a20', weight: 700 });
  text(ctx, `${card.kg.toFixed(2)} kg · worth ${card.value} coins at the dock`, x + w / 2, y + 266,
    { size: 18, align: 'center', colour: '#6d5738' });
  text(ctx, `“${species.note}”`, x + w / 2, y + 294, { size: 15.5, align: 'center', colour: '#8a7350', weight: 500 });
  text(ctx, `Catch #${state.caughtToday} today · creel ${state.creel.length}/${statsFor(state.upgrades).creelCapacity}`,
    x + w / 2, y + h - 24, { size: 15, align: 'center', colour: '#6d5738', weight: 700 });
}

function drawDayOver(ctx, state) {
  ctx.fillStyle = 'rgba(10,16,30,0.5)';
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 280; const y = 140; const w = 560; const h = 400;
  panel(ctx, x, y, w, h, `Day ${state.day} — the dock bell rings`);
  const rows = [
    ['Fish caught today', `${state.caughtToday}`],
    ['Coins earned today', `${state.earnedToday}`],
    ['Best fish', state.bestToday
      ? `${speciesById(state.bestToday.speciesId).name}, ${state.bestToday.kg.toFixed(2)} kg` : '—'],
    ['Ledger pages filled', `${Object.keys(state.log).length} of ${SPECIES.length}`],
    ['Coins in your pocket', `${state.coins}`],
  ];
  rows.forEach(([label, value], i) => {
    const ry = y + 108 + i * 44;
    text(ctx, label, x + 64, ry, { size: 19, colour: '#6d5738' });
    text(ctx, value, x + w - 64, ry, { size: 19, colour: '#4d3a20', align: 'right', weight: 700 });
    ctx.strokeStyle = 'rgba(176,141,87,0.45)';
    ctx.beginPath(); ctx.moveTo(x + 56, ry + 20); ctx.lineTo(x + w - 56, ry + 20); ctx.stroke();
  });
  const done = Object.keys(state.log).length === SPECIES.length;
  text(ctx, done ? 'The ledger is complete. The lake is yours.' : 'Click or press Space for another dawn.',
    x + w / 2, y + h - 40, { size: 18, align: 'center', colour: '#6d5738', weight: 700 });
}

function drawLedger(ctx, state) {
  ctx.fillStyle = 'rgba(10,20,32,0.45)';
  ctx.fillRect(0, 0, W, H);
  const x = 150; const y = 92; const w = 980; const h = 556;
  panel(ctx, x, y, w, h, 'The Stillwater Ledger');
  text(ctx, `Day ${state.day} · caught today ${state.caughtToday} · creel worth ${creelWorth(state)} coins · pocket ${state.coins}`,
    x + w / 2, y + 66, { size: 16.5, align: 'center', colour: '#6d5738' });
  SPECIES.forEach((species, i) => {
    const col = i < 5 ? 0 : 1;
    const row = i % 5;
    const rx = x + 44 + col * 478;
    const ry = y + 104 + row * 82;
    const entry = state.log[species.id];
    ctx.fillStyle = entry ? 'rgba(255,252,240,0.75)' : 'rgba(120,110,90,0.14)';
    roundRect(ctx, rx, ry, 452, 70, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(176,141,87,0.5)';
    ctx.stroke();
    ctx.save();
    ctx.translate(rx + 84, ry + 36);
    drawFish(ctx, species, 128, { silhouette: !entry, wiggle: 1.2 });
    ctx.restore();
    if (entry) {
      text(ctx, species.name, rx + 168, ry + 22, { size: 19, colour: '#4d3a20', weight: 700 });
      text(ctx, `${RARITY_NAMES[species.rarity]} · caught ×${entry.count} · best ${entry.bestKg.toFixed(2)} kg`,
        rx + 168, ry + 46, { size: 14.5, colour: '#6d5738' });
    } else {
      text(ctx, '— not yet recorded —', rx + 168, ry + 22, { size: 17, colour: '#8a7350', weight: 600 });
      text(ctx, `${RARITY_NAMES[species.rarity]} · try ${ZONE_NAMES[species.zone]}`, rx + 168, ry + 46,
        { size: 14.5, colour: '#97835f' });
    }
  });
  text(ctx, 'Press L or Esc to close the ledger', x + w / 2, y + h - 24,
    { size: 15, align: 'center', colour: '#8a7350' });
}

function drawShop(ctx, state) {
  ctx.fillStyle = 'rgba(10,20,32,0.45)';
  ctx.fillRect(0, 0, W, H);
  const x = 190; const y = 92; const w = 900; const h = 556;
  panel(ctx, x, y, w, h, 'The Dock Shop');
  text(ctx, `Pocket: ${state.coins} coins · creel: ${state.creel.length} fish worth ${creelWorth(state)} coins`,
    x + w / 2, y + 66, { size: 17, align: 'center', colour: '#6d5738' });
  // Sell row.
  ctx.fillStyle = state.creel.length ? 'rgba(143,208,168,0.35)' : 'rgba(120,110,90,0.14)';
  roundRect(ctx, x + 48, y + 88, w - 96, 58, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,140,100,0.6)';
  ctx.stroke();
  text(ctx, 'Sell the whole creel', x + 76, y + 117, { size: 20, colour: '#33503c', weight: 700 });
  text(ctx, state.creel.length ? `+${creelWorth(state)} coins · press S` : 'the creel is empty',
    x + w - 76, y + 117, { size: 17, colour: '#33503c', align: 'right', weight: 700 });
  UPGRADES.forEach((up, i) => {
    const level = state.upgrades[up.id];
    const ry = y + 162 + i * 86;
    ctx.fillStyle = 'rgba(255,252,240,0.75)';
    roundRect(ctx, x + 48, ry, w - 96, 74, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(176,141,87,0.5)';
    ctx.stroke();
    text(ctx, `${i + 1}. ${up.name}`, x + 76, ry + 24, { size: 20, colour: '#4d3a20', weight: 700 });
    // Level pips.
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p < level ? '#d98e2b' : 'rgba(140,120,90,0.35)';
      ctx.beginPath(); ctx.arc(x + 300 + p * 22, ry + 24, 7, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, level >= 3 ? 'Fully improved. The dock keeper approves.' : up.blurb[level],
      x + 76, ry + 52, { size: 15, colour: '#6d5738' });
    if (level < 3) {
      const price = up.prices[level];
      const afford = state.coins >= price;
      ctx.fillStyle = afford ? '#d98e2b' : 'rgba(140,120,90,0.4)';
      roundRect(ctx, x + w - 196, ry + 16, 120, 42, 10);
      ctx.fill();
      text(ctx, `${price} coins`, x + w - 136, ry + 38, { size: 17, align: 'center', colour: '#fff8e8', weight: 800 });
    } else {
      text(ctx, 'MAX', x + w - 136, ry + 38, { size: 17, align: 'center', colour: '#8a7350', weight: 800 });
    }
  });
  text(ctx, 'Keys 1–4 buy · S sells the creel · B or Esc closes', x + w / 2, y + h - 24,
    { size: 15, align: 'center', colour: '#8a7350' });
}

function drawHelp(ctx, state) {
  ctx.fillStyle = 'rgba(10,20,32,0.5)';
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 330; const y = 110; const w = 660; const h = 500;
  panel(ctx, x, y, w, h, 'How to fish Stillwater');
  const lines = [
    ['Cast', 'Hold mouse or Space: the power meter sweeps and the dotted'],
    ['', 'arc shows where the bobber will land. Release to throw.'],
    ['Zones', 'The reeds hold small common fish; the deep far side hides'],
    ['', 'the rare ones — and they wake up properly at dusk.'],
    ['Bite', 'Fish circle and nibble first. When the bobber plunges and'],
    ['', 'the ! appears, click or press Space at once to hook it.'],
    ['Fight', 'Hold to reel the fish in; release to let tension fall.'],
    ['', 'Too much strain snaps the line, too much slack shakes it free.'],
    ['Ledger', 'Every species you land is recorded (L). Fill all ten pages.'],
    ['Shop', 'Sell the creel and buy better gear at the dock shop (B).'],
    ['Day', 'Dawn to dusk is one day. Unsold fish sell at the bell.'],
  ];
  lines.forEach(([head, body], i) => {
    const ry = y + 96 + i * 33;
    if (head) text(ctx, head, x + 56, ry, { size: 17, colour: '#4d3a20', weight: 700 });
    text(ctx, body, x + 150, ry, { size: 16.5, colour: '#5d4a30' });
  });
  text(ctx, 'P pause · M mute · H or Esc closes this page', x + w / 2, y + h - 30,
    { size: 15, align: 'center', colour: '#8a7350' });
}
