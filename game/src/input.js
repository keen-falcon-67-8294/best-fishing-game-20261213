// Stillwater Ledger — keyboard and mouse. Mouse hold / Space is the one
// fishing verb (charge, strike, reel); letters open the ledger and shop.

import { press, release, togglePanel, sellAll, buyUpgrade } from './world.js';
import { UPGRADES, W, H } from './config.js';

export function attachInput(canvas, state, hooks) {
  let mouseHeld = false;
  let spaceHeld = false;

  const syncHolding = () => hooks.setHolding(mouseHeld || spaceHeld);

  function toGame(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * W,
      y: ((event.clientY - rect.top) / rect.height) * H,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toGame(event);
    state.aimX = p.x;
    state.aimY = p.y;
  });
  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    hooks.gesture();
    mouseHeld = true;
    syncHolding();
    press(state);
  });
  window.addEventListener('pointerup', () => {
    if (!mouseHeld) return;
    mouseHeld = false;
    syncHolding();
    release(state);
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'spacebar') {
      event.preventDefault();
      if (event.repeat) return;
      hooks.gesture();
      spaceHeld = true;
      syncHolding();
      press(state);
      return;
    }
    if (event.repeat) return;
    hooks.gesture();
    switch (key) {
      case 'l': togglePanel(state, 'log'); break;
      case 'b': togglePanel(state, 'shop'); break;
      case 'h': togglePanel(state, 'help'); break;
      case 'escape': state.panel = null; break;
      case 'p': state.paused = !state.paused; break;
      case 'm': hooks.toggleMute(); break;
      case 's': if (state.panel === 'shop') sellAll(state); break;
      case '1': case '2': case '3': case '4':
        if (state.panel === 'shop') buyUpgrade(state, UPGRADES[Number(key) - 1].id);
        break;
      case 'enter': press(state); break;
      default: break;
    }
  });
  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'spacebar') {
      spaceHeld = false;
      syncHolding();
      release(state);
    }
  });
}
