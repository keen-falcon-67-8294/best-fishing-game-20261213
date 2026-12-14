// Stillwater Ledger — boot and main loop. ?seed=N fixes the lake's luck.
// ?shot=cover|fight|catch|ledger (with &seed=N) stages that scene instead
// of running the loop, paints it twice and sets window.__shotReady.

import { createWorld, update, PHASE } from './world.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';
import { ensureAudio, playCue, setMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261213;
const shot = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const state = createWorld(seed);
let holding = false;
let lastPhase = state.phase;

attachInput(canvas, state, {
  setHolding: (value) => { holding = value; },
  gesture: () => ensureAudio(state.muted),
  toggleMute: () => {
    state.muted = !state.muted;
    setMuted(state.muted);
  },
});

const STATUS_LINES = {
  [PHASE.TITLE]: 'Stillwater Ledger. Click or press Space to begin the day.',
  [PHASE.AIM]: 'Ready to cast. Hold mouse or Space to charge.',
  [PHASE.CHARGE]: 'Charging the cast. Release to throw.',
  [PHASE.CAST]: 'The bobber flies.',
  [PHASE.WAIT]: 'Waiting for a bite. Watch the bobber.',
  [PHASE.BITE]: 'Bite! Strike now!',
  [PHASE.FIGHT]: 'Fish on! Hold to reel, release to ease the tension.',
  [PHASE.CAUGHT]: 'Caught. The ledger has a new entry.',
  [PHASE.DAYOVER]: 'The day is over. Click for another dawn.',
};

function frame(now, previous) {
  const dt = Math.min(0.05, (now - previous) / 1000 || 0.016);
  update(state, dt, holding);
  for (const cue of state.events.splice(0)) playCue(cue);
  if (state.phase !== lastPhase) {
    lastPhase = state.phase;
    status.textContent = STATUS_LINES[state.phase] || '';
  }
  render(ctx, state);
  requestAnimationFrame((next) => frame(next, now));
}

if (shot) {
  stageShot(shot, state);
  render(ctx, state);
  render(ctx, state);
  window.__shotReady = true;
} else {
  status.textContent = STATUS_LINES[PHASE.TITLE];
  requestAnimationFrame((now) => frame(now, now));
}
