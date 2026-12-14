// Stillwater Ledger — the screenshot scenes behind ?shot=cover|fight|catch|ledger.
// Each stages a real game state (the same fields play produces) at a fixed
// clock, so the frame is a true render of the game's own code and the same
// seed always gives the same picture: the title over a dawn lake with the
// line already out, a fish thrashing on the line mid-fight, the catch card,
// and the ledger at dusk showing what the day was worth.

import { WATER_Y } from './config.js';
import { PHASE } from './world.js';

function giveProgress(state, { coins, caughtToday, creel, log }) {
  state.coins = coins;
  state.caughtToday = caughtToday;
  state.totalCaught = caughtToday + 11;
  state.creel = creel;
  state.log = log;
}

const LEDGER_SO_FAR = {
  minnow: { count: 6, bestKg: 0.24 },
  perch: { count: 5, bestKg: 0.81 },
  dace: { count: 3, bestKg: 0.62 },
  bream: { count: 2, bestKg: 1.9 },
  trout: { count: 2, bestKg: 2.31 },
  catfish: { count: 1, bestKg: 3.8 },
  koi: { count: 1, bestKg: 2.84 },
};

function splashAt(state, x, count, spread = 46) {
  for (let i = 0; i < count; i++) {
    const f = i / Math.max(1, count - 1);
    state.particles.push({
      x: x - spread + f * spread * 2,
      y: WATER_Y - 6 - Math.sin(f * Math.PI) * 44 - (i % 3) * 7,
      vx: 0, vy: 0, life: 1, kind: 'drop',
    });
  }
  state.ripples.push({ x, y: WATER_Y + 3, r: 30, alpha: 0.65 });
  state.ripples.push({ x, y: WATER_Y + 3, r: 58, alpha: 0.4 });
}

export function stageShot(name, state) {
  state.panel = null;
  state.toasts = [];
  state.message = '';
  state.messageT = 0;
  if (name === 'fight') {
    state.time = 41.3;
    state.day = 2;
    state.dayT = 0.44;
    state.phase = PHASE.FIGHT;
    giveProgress(state, {
      coins: 132, caughtToday: 5,
      creel: [
        { speciesId: 'perch', kg: 0.74, value: 8 },
        { speciesId: 'bream', kg: 1.9, value: 32 },
        { speciesId: 'trout', kg: 2.31, value: 53 },
      ],
      log: { ...LEDGER_SO_FAR },
    });
    state.upgrades = { rod: 1, bait: 1, creel: 1, lantern: 0 };
    state.bobber = { x: 902, y: WATER_Y, vx: 0, vy: 0, landed: true, targetX: 902 };
    state.hooked = {
      speciesId: 'koi', kg: 2.84, x: 902, y: WATER_Y + 18,
      distance: 17.3, startDistance: 24, tension: 58,
      strainT: 0, slackT: 0, stamina: 0.62, surgeT: 2, surging: 0, fightT: 6.2,
    };
    splashAt(state, 902, 16, 62);
    return;
  }
  if (name === 'catch') {
    state.time = 73.8;
    state.day = 2;
    state.dayT = 0.7;
    state.phase = PHASE.CAUGHT;
    giveProgress(state, {
      coins: 186, caughtToday: 7,
      creel: [
        { speciesId: 'perch', kg: 0.74, value: 8 },
        { speciesId: 'trout', kg: 2.31, value: 53 },
        { speciesId: 'koi', kg: 2.84, value: 157 },
        { speciesId: 'pike', kg: 3.42, value: 164 },
      ],
      log: { ...LEDGER_SO_FAR, pike: { count: 1, bestKg: 3.42 } },
    });
    state.upgrades = { rod: 1, bait: 1, creel: 1, lantern: 1 };
    state.catchCard = { speciesId: 'pike', kg: 3.42, value: 164, isNew: true, isBest: true };
    state.leap = { x: 560, y: 356, speciesId: 'pike', kg: 3.42, t: 0.4, vx: -240, vy: -60 };
    state.toasts = [{ text: 'New species in the ledger: Ember Pike!', t: 0.8, colour: '#f2c14e' }];
    splashAt(state, 640, 12, 50);
    return;
  }
  if (name === 'ledger') {
    state.time = 118.2;
    state.day = 3;
    state.dayT = 0.9;
    state.phase = PHASE.AIM;
    state.panel = 'log';
    giveProgress(state, {
      coins: 214, caughtToday: 9,
      creel: [
        { speciesId: 'bream', kg: 2.1, value: 36 },
        { speciesId: 'catfish', kg: 3.8, value: 76 },
        { speciesId: 'koi', kg: 2.84, value: 157 },
        { speciesId: 'eel', kg: 0.92, value: 94 },
      ],
      log: { ...LEDGER_SO_FAR, pike: { count: 1, bestKg: 3.42 }, eel: { count: 1, bestKg: 0.92 } },
    });
    state.upgrades = { rod: 2, bait: 1, creel: 1, lantern: 1 };
    state.bobber = { x: 1046, y: WATER_Y, vx: 0, vy: 0, landed: true, targetX: 1046 };
    return;
  }
  // cover: the title over a dawn lake, line already out, a fish rising.
  state.time = 12.6;
  state.day = 1;
  state.dayT = 0.07;
  state.phase = PHASE.TITLE;
  giveProgress(state, {
    coins: 86, caughtToday: 4,
    creel: [
      { speciesId: 'perch', kg: 0.66, value: 7 },
      { speciesId: 'dace', kg: 0.5, value: 5 },
      { speciesId: 'trout', kg: 1.84, value: 42 },
    ],
    log: {
      minnow: { count: 4, bestKg: 0.21 },
      perch: { count: 3, bestKg: 0.74 },
      dace: { count: 2, bestKg: 0.55 },
      trout: { count: 1, bestKg: 1.84 },
    },
  });
  state.bobber = { x: 928, y: WATER_Y, vx: 0, vy: 0, landed: true, targetX: 928 };
  state.waitFish = {
    speciesId: 'koi', x: 884, y: WATER_Y + 40, interest: 0.82,
    nibbles: 2, commitAt: 5, t: 4.1,
  };
  state.leap = { x: 1012, y: 372, speciesId: 'trout', kg: 1.6, t: 0.3, vx: 150, vy: -120 };
  splashAt(state, 982, 10, 40);
  state.ripples.push({ x: 928, y: WATER_Y + 3, r: 20, alpha: 0.6 });
}
