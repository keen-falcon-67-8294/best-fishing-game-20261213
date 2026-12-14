// Stillwater Ledger — the world: one angler, one dock, one long day.
// Pure simulation with no DOM: main.js feeds it input and render.js draws it,
// so the whole catch loop can be stepped headlessly in a test.
//
// Phases: title → aim → charge → cast → wait → bite → fight → caught → aim…
// Panels (ledger log / dock shop / help) overlay any phase and pause the day.

import { SPECIES, UPGRADES, WATER_Y, CAST_MIN_X, CAST_MAX_X, ROD_TIP, statsFor, zoneAt } from './config.js';
import { makeRng, range, pickWeighted } from './random.js';

export const PHASE = {
  TITLE: 'title', AIM: 'aim', CHARGE: 'charge', CAST: 'cast',
  WAIT: 'wait', BITE: 'bite', FIGHT: 'fight', CAUGHT: 'caught', DAYOVER: 'dayover',
};

export function createWorld(seed = 20261213) {
  const rng = makeRng(seed);
  const state = {
    rng,
    time: 0,                 // animation clock, always runs
    phase: PHASE.TITLE,
    panel: null,             // null | 'log' | 'shop' | 'help'
    paused: false,
    muted: false,
    day: 1,
    dayT: 0.04,              // 0 dawn … 1 dusk
    coins: 12,
    upgrades: { rod: 0, bait: 0, creel: 0, lantern: 0 },
    creel: [],               // fish kept today, unsold: {speciesId, kg, value}
    log: {},                 // speciesId -> {count, bestKg}
    caughtToday: 0,
    earnedToday: 0,
    bestToday: null,         // {speciesId, kg}
    totalCaught: 0,
    power: 0,                // cast charge 0..1
    powerDir: 1,
    aimX: 880, aimY: WATER_Y,
    bobber: null,            // {x, y, vx, vy, landed}
    waitFish: null,          // the fish circling the bobber while waiting
    nibbleT: 0,
    biteT: 0,
    hooked: null,            // the fight: see hookFish
    catchCard: null,         // {speciesId, kg, value, isNew, isBest}
    shadows: [],             // ambient fish under the surface
    ripples: [],             // {x, y, r, alpha}
    particles: [],           // {x, y, vx, vy, life, kind}
    toasts: [],              // {text, t, colour}
    message: '',             // contextual hint line
    messageT: 0,
    leap: null,              // a fish arcing out of the water {x, y, vx, vy, speciesId, kg, t}
    events: [],              // sound cues for main.js: strings, drained each frame
  };
  for (let i = 0; i < 9; i++) state.shadows.push(spawnShadow(state, true));
  return state;
}

function stats(state) { return statsFor(state.upgrades); }
export function creelWorth(state) { return state.creel.reduce((s, f) => s + f.value, 0); }
export function speciesById(id) { return SPECIES.find((s) => s.id === id); }

function spawnShadow(state, anywhere = false) {
  const rng = state.rng;
  const species = SPECIES[Math.floor(rng() * 6)]; // ambient fish are the common ones
  return {
    speciesId: species.id,
    x: anywhere ? range(rng, 430, 1240) : (rng() < 0.5 ? 420 : 1260),
    y: range(rng, WATER_Y + 46, WATER_Y + 210),
    dir: rng() < 0.5 ? 1 : -1,
    speed: range(rng, 14, 38),
    size: range(rng, 0.5, 1.15),
    wobble: range(rng, 0, Math.PI * 2),
  };
}

function toast(state, text, colour = '#f7e8c3') {
  state.toasts.push({ text, t: 0, colour });
  if (state.toasts.length > 3) state.toasts.shift();
}

function say(state, text, seconds = 3.2) {
  state.message = text;
  state.messageT = seconds;
}

function splash(state, x, y, count, power = 1) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x: x + range(state.rng, -6, 6), y,
      vx: range(state.rng, -70, 70) * power,
      vy: range(state.rng, -190, -60) * power,
      life: range(state.rng, 0.35, 0.8), kind: 'drop',
    });
  }
  state.ripples.push({ x, y: y + 2, r: 4, alpha: 0.75 });
}

// ---- input actions -------------------------------------------------------

export function press(state) {
  if (state.panel || state.paused) return;
  switch (state.phase) {
    case PHASE.TITLE:
      state.phase = PHASE.AIM;
      say(state, 'Hold mouse or Space to charge the cast, release to throw.');
      break;
    case PHASE.AIM:
      if (state.creel.length >= stats(state).creelCapacity) {
        say(state, 'Your creel is full — press B to sell at the dock shop.');
        state.events.push('denied');
        break;
      }
      state.phase = PHASE.CHARGE;
      state.power = 0;
      state.powerDir = 1;
      break;
    case PHASE.WAIT:
      reelInEmpty(state, 'You reel in an empty hook.');
      break;
    case PHASE.BITE:
      hookFish(state);
      break;
    case PHASE.CAUGHT:
      state.catchCard = null;
      state.phase = PHASE.AIM;
      break;
    case PHASE.DAYOVER:
      nextDay(state);
      break;
    default:
      break;
  }
}

export function release(state) {
  if (state.phase === PHASE.CHARGE && !state.panel && !state.paused) castLine(state);
}

function castLine(state) {
  const power = state.power;
  const targetX = CAST_MIN_X + power * (CAST_MAX_X - CAST_MIN_X);
  // A gentle lob: solve the arc from rod tip to the target on the surface.
  const flight = 0.75 + power * 0.55;
  const g = 900;
  state.bobber = {
    x: ROD_TIP.x, y: ROD_TIP.y,
    vx: (targetX - ROD_TIP.x) / flight,
    vy: (WATER_Y - ROD_TIP.y) / flight - 0.5 * g * flight,
    landed: false, targetX,
  };
  state.phase = PHASE.CAST;
  state.events.push('cast');
}

function reelInEmpty(state, text) {
  state.bobber = null;
  state.waitFish = null;
  state.phase = PHASE.AIM;
  say(state, text);
  state.events.push('reel');
}

// Choose what is down there: zone first, then rarity weighed by bait and dusk.
function rollSpecies(state, x) {
  const zone = zoneAt(x);
  const st = stats(state);
  const dusk = state.dayT > 0.78 ? 1.7 : 1; // the deep wakes up late
  const pool = SPECIES.filter((s) => Math.abs(s.zone - zone) <= 1);
  return pickWeighted(state.rng, pool, (s) => {
    let w = Math.pow(0.42, s.rarity - 1);
    if (s.zone === zone) w *= 2.4;
    if (s.rarity >= 3) w *= st.rarityBoost * (zone === 2 ? dusk : 1);
    return w;
  });
}

function landBobber(state) {
  const b = state.bobber;
  b.landed = true;
  b.y = WATER_Y;
  splash(state, b.x, WATER_Y, 10, 0.7);
  state.events.push('splash');
  state.phase = PHASE.WAIT;
  const species = rollSpecies(state, b.x);
  state.waitFish = {
    speciesId: species.id,
    x: b.x + range(state.rng, -260, 260),
    y: WATER_Y + range(state.rng, 55, 130),
    interest: 0,               // 0 far away … 1 committed
    nibbles: 0,
    commitAt: range(state.rng, 2.6, 6.5) / stats(state).biteSpeed,
    t: 0,
  };
  state.nibbleT = range(state.rng, 0.8, 1.6);
  say(state, 'The bobber settles. Watch it — strike the moment it plunges.', 4);
}

function hookFish(state) {
  const wf = state.waitFish;
  const species = speciesById(wf.speciesId);
  const kg = Math.round(range(state.rng, species.minKg, species.maxKg) * 100) / 100;
  const distance = Math.max(6, (state.bobber.x - ROD_TIP.x) / 26); // metres of line out
  state.hooked = {
    speciesId: species.id, kg,
    x: state.bobber.x, y: WATER_Y + 26,
    distance, startDistance: distance,
    tension: 34, strainT: 0, slackT: 0,
    stamina: 0.55 + species.fight * 0.9 + kg * 0.05,
    surgeT: range(state.rng, 1.6, 3.2), surging: 0,
    fightT: 0,
  };
  state.waitFish = null;
  state.phase = PHASE.FIGHT;
  splash(state, state.hooked.x, WATER_Y, 26, 1.25);
  state.events.push('hook');
  say(state, `Hooked! Hold to reel, ease off when the tension runs red.`, 3.6);
}

function loseFish(state, reason) {
  const h = state.hooked;
  if (h) splash(state, h.x, WATER_Y, 18, 1);
  state.hooked = null;
  state.bobber = null;
  state.phase = PHASE.AIM;
  say(state, reason, 3.6);
  state.events.push('escape');
  toast(state, 'It got away…', '#f0b8a0');
}

function landCatch(state) {
  const h = state.hooked;
  const species = speciesById(h.speciesId);
  const value = Math.max(1, Math.round(species.value * h.kg * (1 + (species.rarity - 1) * 0.12)));
  const entry = state.log[species.id];
  const isNew = !entry;
  const isBest = !entry || h.kg > entry.bestKg;
  state.log[species.id] = {
    count: (entry ? entry.count : 0) + 1,
    bestKg: Math.max(entry ? entry.bestKg : 0, h.kg),
  };
  state.creel.push({ speciesId: species.id, kg: h.kg, value });
  state.caughtToday += 1;
  state.totalCaught += 1;
  if (!state.bestToday || h.kg > state.bestToday.kg) state.bestToday = { speciesId: species.id, kg: h.kg };
  state.catchCard = { speciesId: species.id, kg: h.kg, value, isNew, isBest };
  // The fish arcs from the water to the dock in one pleased leap.
  state.leap = {
    x: h.x, y: WATER_Y - 6, speciesId: species.id, kg: h.kg, t: 0,
    vx: (352 - h.x) / 0.85, vy: -430,
  };
  splash(state, h.x, WATER_Y, 30, 1.4);
  state.hooked = null;
  state.bobber = null;
  state.phase = PHASE.CAUGHT;
  state.events.push('catch');
  if (isNew) toast(state, `New species in the ledger: ${species.name}!`, '#f2c14e');
  else if (isBest) toast(state, `Your biggest ${species.name} yet.`, '#a8e0b8');
}

// ---- shop & ledger -------------------------------------------------------

export function sellAll(state) {
  if (state.creel.length === 0) { say(state, 'Nothing in the creel to sell yet.'); return; }
  const worth = creelWorth(state);
  state.coins += worth;
  state.earnedToday += worth;
  toast(state, `Sold the catch for ${worth} coins.`, '#f2c14e');
  state.creel = [];
  state.events.push('coins');
}

export function buyUpgrade(state, id) {
  const up = UPGRADES.find((u) => u.id === id);
  const level = state.upgrades[id];
  if (!up || level >= 3) return;
  const price = up.prices[level];
  if (state.coins < price) {
    say(state, `The ${up.name} upgrade costs ${price} coins — you have ${state.coins}.`);
    state.events.push('denied');
    return;
  }
  state.coins -= price;
  state.upgrades[id] = level + 1;
  toast(state, `${up.name} improved to level ${level + 1}.`, '#a8e0b8');
  state.events.push('buy');
}

export function togglePanel(state, panel) {
  state.panel = state.panel === panel ? null : panel;
  if (state.panel) state.events.push('page');
}

function nextDay(state) {
  state.day += 1;
  state.dayT = 0.03;
  state.caughtToday = 0;
  state.earnedToday = 0;
  state.bestToday = null;
  state.phase = PHASE.AIM;
  say(state, `Day ${state.day}. The lake is glass again.`, 3.6);
}

function endDay(state) {
  // Whatever is still in the creel sells itself at the dock bell.
  if (state.creel.length > 0) {
    const worth = creelWorth(state);
    state.coins += worth;
    state.earnedToday += worth;
    state.creel = [];
  }
  state.bobber = null;
  state.waitFish = null;
  state.hooked = null;
  state.phase = PHASE.DAYOVER;
  state.events.push('bell');
}

// ---- simulation step -----------------------------------------------------

export function update(state, dt, holding) {
  state.time += dt;
  for (const t of state.toasts) t.t += dt;
  state.toasts = state.toasts.filter((t) => t.t < 3.4);
  if (state.messageT > 0) state.messageT -= dt;
  updateAmbient(state, dt);
  if (state.panel || state.paused) return;

  const st = stats(state);
  if (state.phase !== PHASE.TITLE && state.phase !== PHASE.DAYOVER) {
    state.dayT += dt / st.daySeconds;
    if (state.dayT >= 1) { endDay(state); return; }
  }

  switch (state.phase) {
    case PHASE.CHARGE: {
      state.power += state.powerDir * dt * 0.85;
      if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
      if (state.power <= 0.04) { state.power = 0.04; state.powerDir = 1; }
      break;
    }
    case PHASE.CAST: {
      const b = state.bobber;
      b.vy += 900 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y >= WATER_Y && b.vy > 0) { b.x = b.targetX; landBobber(state); }
      break;
    }
    case PHASE.WAIT: {
      const b = state.bobber;
      const wf = state.waitFish;
      wf.t += dt;
      wf.interest = Math.min(1, wf.t / wf.commitAt);
      // The fish spirals in toward the bobber as its interest grows.
      const orbit = 90 * (1 - wf.interest) + 16;
      const ang = state.time * (0.7 + wf.interest * 1.6);
      wf.x += ((b.x + Math.cos(ang) * orbit) - wf.x) * Math.min(1, dt * 1.8);
      wf.y += ((WATER_Y + 34 + Math.sin(ang * 1.3) * 16 * (1 - wf.interest)) - wf.y) * Math.min(1, dt * 1.8);
      state.nibbleT -= dt;
      if (state.nibbleT <= 0 && wf.interest > 0.35) {
        wf.nibbles += 1;
        state.nibbleT = range(state.rng, 0.7, 1.5);
        state.ripples.push({ x: b.x, y: WATER_Y + 2, r: 3, alpha: 0.55 });
        state.events.push('nibble');
        if (wf.nibbles === 1) say(state, 'Something is tasting the bait…', 2.2);
      }
      if (wf.t >= wf.commitAt) {
        state.phase = PHASE.BITE;
        state.biteT = st.biteWindow;
        splash(state, b.x, WATER_Y, 12, 0.8);
        state.events.push('bite');
      }
      break;
    }
    case PHASE.BITE: {
      state.biteT -= dt;
      if (state.biteT <= 0) {
        state.waitFish = null;
        reelInEmpty(state, 'Too slow — the bobber pops back up, bait gone.');
        state.events.push('escape');
      }
      break;
    }
    case PHASE.FIGHT: {
      const h = state.hooked;
      const species = speciesById(h.speciesId);
      h.fightT += dt;
      h.surgeT -= dt;
      if (h.surgeT <= 0 && h.surging <= 0 && h.stamina > 0.12) {
        h.surging = range(state.rng, 0.7, 1.3);
        h.surgeT = range(state.rng, 2.0, 3.6);
        splash(state, h.x, WATER_Y, 16, 1.1);
        state.events.push('surge');
        say(state, 'It surges — ease off the reel!', 1.6);
      }
      if (h.surging > 0) h.surging -= dt;
      const tired = 1 - Math.min(1, h.stamina) * 0.55; // a tired fish pulls less
      if (holding) {
        h.distance -= dt * (2.6 - species.fight * 1.1);
        h.tension += dt * (26 + species.fight * 30) * (h.surging > 0 ? 1.9 : 1) * tired;
        h.stamina -= dt * 0.16;
        if (Math.floor(h.fightT * 6) !== Math.floor((h.fightT - dt) * 6)) state.events.push('reelclick');
      } else {
        h.tension -= dt * 46;
        h.distance += dt * (h.surging > 0 ? 1.5 * species.fight + 0.4 : 0.22) * tired;
        h.stamina -= dt * (h.surging > 0 ? 0.1 : 0.025);
      }
      h.tension = Math.max(0, Math.min(118, h.tension));
      h.stamina = Math.max(0, h.stamina);
      h.distance = Math.min(h.startDistance + 4, h.distance);
      // Where the fish is on screen follows the line that is left out.
      h.x = ROD_TIP.x + h.distance * 26;
      h.y = WATER_Y + 18 + Math.sin(state.time * 3.1) * 10;
      if (state.rng() < dt * 2.2) splash(state, h.x, WATER_Y, 4, 0.6);
      if (h.tension > st.safeTension + 26) {
        h.strainT += dt;
        if (h.strainT > st.strainGrace) { loseFish(state, 'Snap! The line parts and the lake keeps its secret.'); break; }
      } else h.strainT = Math.max(0, h.strainT - dt * 2);
      if (h.tension < 4 && h.fightT > 1.2) {
        h.slackT += dt;
        if (h.slackT > 1.5) { loseFish(state, 'Slack line — it shakes the hook and is gone.'); break; }
      } else h.slackT = 0;
      if (h.distance <= 0.4) landCatch(state);
      break;
    }
    default:
      break;
  }

  if (state.leap) {
    const l = state.leap;
    l.t += dt;
    l.vy += 980 * dt;
    l.x += l.vx * dt;
    l.y += l.vy * dt;
    if (l.y > 430 && l.vy > 0) state.leap = null;
  }
}

function updateAmbient(state, dt) {
  for (const s of state.shadows) {
    s.x += s.dir * s.speed * dt;
    s.wobble += dt * 2.2;
    if (s.x < 400) s.dir = 1;
    if (s.x > 1265) s.dir = -1;
  }
  for (const r of state.ripples) { r.r += dt * 34; r.alpha -= dt * 0.5; }
  state.ripples = state.ripples.filter((r) => r.alpha > 0);
  for (const p of state.particles) {
    p.vy += 720 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0 && p.y < WATER_Y + 26);
  // A rising bubble or two from the deep, for company.
  if (state.rng() < dt * 0.7) {
    state.ripples.push({ x: range(state.rng, 520, 1220), y: WATER_Y + 2, r: 2, alpha: 0.3 });
  }
}
