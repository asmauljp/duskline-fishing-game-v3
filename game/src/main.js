// DUSKLINE boot: canvas, game loop, action wiring, shot staging.
import { W, H, PANEL_X } from './config.js';
import { newState, update, startCharge, releaseCharge, setSpot, buyOrEquip, SHOP_ROWS } from './world.js';
import { drawScene } from './render.js';
import { drawPanel, drawHud, drawPrompts, drawOverlays, shopRowRects } from './panel.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';
import { setMuted, sfx } from './sound.js';

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed')) || 7;
const shot = params.get('shot');

let state = newState(seed);
let bestWorth = 0;
try {
  bestWorth = Number(window.localStorage.getItem('duskline-best')) || 0;
} catch (e) { bestWorth = 0; }

if (shot) {
  stageShot(state, shot);
} else {
  // Title backdrop: golden hour over Deep Pool.
  state.minutes = 18 * 60 + 24;
  state.spot = 1;
  state.t = 4;
}

function startDay() {
  const keepMuted = state.muted;
  state = newState(seed + Math.floor(state.t));
  state.screen = 'play';
  state.muted = keepMuted;
  sfx.click();
}

const actions = {
  press() {
    if (state.screen === 'title' || state.screen === 'dayend') return;
    startCharge(state);
  },
  release() {
    releaseCharge(state);
  },
  confirm() {
    if (state.screen === 'title' || state.screen === 'dayend') {
      try {
        if (state.dayWorth > bestWorth) {
          bestWorth = state.dayWorth;
          window.localStorage.setItem('duskline-best', String(bestWorth));
        }
      } catch (e) { /* storage unavailable */ }
      startDay();
    } else if (state.shopOpen) {
      const row = SHOP_ROWS[state.shopSel];
      buyOrEquip(state, row.kind, row.idx);
    }
  },
  spot(idx) {
    if (state.screen === 'play' && !state.shopOpen) setSpot(state, idx);
  },
  shop() {
    if (state.screen !== 'play') return;
    state.shopOpen = !state.shopOpen;
    sfx.click();
  },
  pause() {
    if (state.screen === 'play') {
      if (state.shopOpen) state.shopOpen = false;
      else state.paused = !state.paused;
      sfx.click();
    }
  },
  mute() {
    state.muted = !state.muted;
    setMuted(state.muted);
  },
  shopMove(dir) {
    if (!state.shopOpen) return;
    state.shopSel = (state.shopSel + dir + SHOP_ROWS.length) % SHOP_ROWS.length;
    sfx.click();
  },
  click(x, y) {
    if (state.screen === 'title' || state.screen === 'dayend') {
      actions.confirm();
      return true;
    }
    // tabs
    if (x >= PANEL_X && y >= 88 && y <= 122) {
      state.shopOpen = x >= PANEL_X + 154;
      sfx.click();
      return true;
    }
    if (state.shopOpen && x >= PANEL_X) {
      for (const rect of shopRowRects()) {
        if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) {
          state.shopSel = SHOP_ROWS.findIndex((r) => r.kind === rect.kind && r.idx === rect.idx);
          buyOrEquip(state, rect.kind, rect.idx);
          return true;
        }
      }
      return true;
    }
    // spot pills in the HUD
    if (y >= 11 && y <= 43 && x >= 252 && x < 636) {
      actions.spot(Math.floor((x - 252) / 128));
      return true;
    }
    return false;
  },
};

const input = attachInput(canvas, actions);

function frame() {
  drawScene(ctx, state);
  drawPanel(ctx, state);
  if (state.screen !== 'title') drawHud(ctx, state);
  drawPrompts(ctx, state);
  drawOverlays(ctx, state);
}

if (shot) {
  frame();
  window.__shotReady = true;
} else {
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(state, dt, input.isHolding());
    frame();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

// Exposed for automated play-testing.
window.__game = {
  get state() { return state; },
  actions,
};
