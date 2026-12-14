// DUSKLINE panel + HUD — wooden log board, tackle shop, spot guide.
// The panel is always filled: log rows first, then a spot-guide card that
// stretches to take whatever room the log leaves, so no shot shows bare wood.
//
// Revision notes (v4 painterly pass):
//  - The guide card adapts to the room the log leaves it: four species with
//    notes when the log is short (the bite shot), three compact rows when
//    the log is long (cover, dayend) — rows never overlap the tip line.
//  - HUD numbers get their own space; the coin purse lives in the panel
//    stats card, not squeezed against the day's-worth figure.
//  - Click geometry is contractual: tabs at y 88..122, spot pills at
//    x 252..636 / y 11..43, shop rows from shopRowRects().
import {
  W, H, SCENE_W, PANEL_X, PANEL_W, SPOTS, RODS, LINES, BAITS,
  DAY_START, DAY_END, phaseName, clockText,
} from './config.js';
import { hashNoise } from './random.js';
import { drawFish } from './fishart.js';
import { SPECIES, speciesById } from './species.js';
import { SHOP_ROWS, shopItem } from './world.js';
import { palette } from './render.js';

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Trebuchet MS", Verdana, sans-serif';
const INK = '#38281a';
const PARCH = '#f6e7c8';
const PARCH_D = '#e8d2a4';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function card(ctx, x, y, w, h, fill) {
  ctx.fillStyle = 'rgba(30,18,10,0.4)';
  rr(ctx, x + 2, y + 4, w, h, 10);
  ctx.fill();
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, fill || PARCH);
  g.addColorStop(1, PARCH_D);
  ctx.fillStyle = g;
  rr(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(122,84,44,0.65)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,252,240,0.5)';
  ctx.lineWidth = 1;
  rr(ctx, x + 3, y + 3, w - 6, h - 6, 8);
  ctx.stroke();
}
function text(ctx, str, x, y, font, color, align) {
  ctx.font = font;
  ctx.fillStyle = color || INK;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawWood(ctx, state) {
  const pal = palette(state.minutes);
  const g = ctx.createLinearGradient(PANEL_X, 0, W, 0);
  g.addColorStop(0, '#5d4028');
  g.addColorStop(0.12, '#7a5636');
  g.addColorStop(0.55, '#8a6544');
  g.addColorStop(1, '#66452c');
  ctx.fillStyle = g;
  ctx.fillRect(PANEL_X, 0, PANEL_W, H);
  // vertical planks
  for (let i = 0; i < 4; i++) {
    const x = PANEL_X + i * 75;
    ctx.fillStyle = i % 2 ? 'rgba(255,226,190,0.05)' : 'rgba(30,18,10,0.07)';
    ctx.fillRect(x, 0, 75, H);
    ctx.fillStyle = 'rgba(34,20,12,0.65)';
    ctx.fillRect(x, 0, 2.4, H);
    ctx.fillStyle = 'rgba(255,232,200,0.16)';
    ctx.fillRect(x + 2.4, 0, 1.6, H);
  }
  // grain strokes + knots
  ctx.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    const gx = PANEL_X + 8 + hashNoise(i * 1.93 + 5) * (PANEL_W - 16);
    const gy = hashNoise(i * 3.71 + 2) * H;
    const len = 40 + hashNoise(i * 5.13) * 110;
    ctx.strokeStyle = hashNoise(i * 7.7) > 0.5
      ? 'rgba(255,228,196,0.07)' : 'rgba(36,22,12,0.12)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.bezierCurveTo(gx + 4, gy + len * 0.35, gx - 4, gy + len * 0.7, gx + 2, gy + len);
    ctx.stroke();
  }
  for (const [kx, ky] of [[1036, 96], [1218, 452], [1072, 664], [1236, 150]]) {
    for (let r = 9; r > 1; r -= 2.4) {
      ctx.strokeStyle = 'rgba(44,28,16,' + (0.16 + (9 - r) * 0.05) + ')';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(kx, ky, r * 0.8, r * 1.25, 0.2, 0, 6.29);
      ctx.stroke();
    }
  }
  // warm light spilling from the scene onto the board edge
  const spill = ctx.createLinearGradient(PANEL_X, 0, PANEL_X + 46, 0);
  spill.addColorStop(0, 'rgba(255,190,110,' + 0.34 * pal.glow + ')');
  spill.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = spill;
  ctx.fillRect(PANEL_X, 0, 46, H);
  ctx.fillStyle = 'rgba(16,10,6,0.55)';
  ctx.fillRect(PANEL_X, 0, 3, H);
  // corner nails
  for (const [nx, ny] of [[994, 14], [1266, 14], [994, 706], [1266, 706]]) {
    const ng = ctx.createRadialGradient(nx - 1.5, ny - 1.5, 0.5, nx, ny, 5);
    ng.addColorStop(0, '#e8e2d2');
    ng.addColorStop(1, '#5c5348');
    ctx.fillStyle = ng;
    ctx.beginPath();
    ctx.arc(nx, ny, 4.6, 0, 6.29);
    ctx.fill();
  }
}

function drawHeader(ctx, state) {
  card(ctx, PANEL_X + 16, 14, PANEL_W - 32, 64);
  text(ctx, 'DUSKLINE', PANEL_X + 32, 38, '700 27px ' + SERIF, '#4a2e18');
  text(ctx, "Today's Log", PANEL_X + 33, 63, 'italic 600 15px ' + SERIF, '#7a5636');
  // little fish mark
  drawFish(ctx, speciesById('koi'), PANEL_X + PANEL_W - 58, 46, 74, -0.12, { detail: true });
}

function drawTabs(ctx, state) {
  const tabs = [
    { label: "Today's Log", x: PANEL_X + 16, active: !state.shopOpen },
    { label: 'Tackle Shop', x: PANEL_X + 154, active: state.shopOpen },
  ];
  for (const t of tabs) {
    const w = t.x === PANEL_X + 16 ? 134 : 130;
    if (t.active) {
      card(ctx, t.x, 88, w, 34);
      text(ctx, t.label, t.x + w / 2, 106, '700 16px ' + SANS, '#4a2e18', 'center');
    } else {
      ctx.fillStyle = 'rgba(40,26,16,0.55)';
      rr(ctx, t.x, 90, w, 32, 9);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,226,190,0.3)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      text(ctx, t.label, t.x + w / 2, 106, '600 16px ' + SANS, '#e8d2a4', 'center');
    }
  }
}

function drawStats(ctx, state) {
  card(ctx, PANEL_X + 16, 132, PANEL_W - 32, 66);
  text(ctx, 'Caught ' + state.caught, PANEL_X + 32, 154, '700 23px ' + SERIF, '#4a2e18');
  text(ctx, "Day's worth", PANEL_X + 32, 182, '600 15px ' + SANS, '#7a5636');
  text(ctx, state.dayWorth + ' coins', PANEL_X + PANEL_W - 32, 182,
    '700 19px ' + SANS, '#8f5a1e', 'right');
  // coin purse
  const cx = PANEL_X + PANEL_W - 112, cy = 152;
  const cg = ctx.createRadialGradient(cx - 4, cy - 5, 2, cx, cy, 15);
  cg.addColorStop(0, '#ffe9a8');
  cg.addColorStop(1, '#d99a2e');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(cx, cy, 14, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = '#8f5a1e';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '¢', cx, cy + 1, '700 17px ' + SERIF, '#7a4a12', 'center');
  text(ctx, String(state.coins), PANEL_X + PANEL_W - 32, 154,
    '700 21px ' + SANS, '#4a2e18', 'right');
}

function activeSpecies(state) {
  const dusk = state.minutes >= 17.5 * 60;
  const rareBonus = SPOTS[state.spot].rare + BAITS[state.gear.bait].rare;
  return SPECIES.filter((s) => !s.junk).map((s) => {
    let w = s.weight;
    if (s.dusk) w *= dusk ? 4.2 : 0.25;
    if (s.rare) w *= 1 + rareBonus * 14;
    return { sp: s, w };
  }).sort((a, b) => b.w - a.w).slice(0, 4);
}

const TIPS = {
  bite: 'Strike on the dive, not the nibble.',
  nibble: 'Small dips are nibbles — hold your nerve.',
  waiting: 'Watch the bobber. The dive means strike.',
  hooked: 'Reel in the green, ease off in the red.',
  caught: 'Golden hour brings the Moon Koi up.',
  idle: 'Longer casts reach deeper, rarer water.',
};
function guideNote(sp, state) {
  if (sp.id === 'koi') return state.minutes >= 17.5 * 60 ? 'rising now!' : 'a dusk prize';
  if (sp.id === 'carp') return 'rare — lure helps';
  if (sp.id === 'catfish') return 'deep and stubborn';
  if (sp.id === 'pike') return 'fast, toothy';
  if (sp.id === 'trout') return 'loves first light';
  if (sp.id === 'bass') return 'fights hard';
  return 'biting well';
}

function drawGuide(ctx, state, y, h) {
  card(ctx, PANEL_X + 16, y, PANEL_W - 32, h, '#f2e2bc');
  const x = PANEL_X + 32;
  const spot = SPOTS[state.spot];
  text(ctx, 'Spot guide', x, y + 22, '700 18px ' + SERIF, '#4a2e18');
  text(ctx, spot.name, PANEL_X + PANEL_W - 32, y + 22, '600 15px ' + SANS, '#7a5636', 'right');
  text(ctx, phaseName(state.minutes) + ' · ' + clockText(state.minutes), x, y + 44,
    '600 14px ' + SANS, '#8a6a44');

  // day-progress meter, dawn to nightfall
  const mx = x, mw = PANEL_W - 64, my = y + 58;
  const mg = ctx.createLinearGradient(mx, 0, mx + mw, 0);
  mg.addColorStop(0, '#f2a56b');
  mg.addColorStop(0.35, '#79bce4');
  mg.addColorStop(0.78, '#ef7d54');
  mg.addColorStop(1, '#232a52');
  ctx.fillStyle = mg;
  rr(ctx, mx, my, mw, 10, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,32,0.55)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  const frac = Math.max(0, Math.min(1, (state.minutes - DAY_START) / (DAY_END - DAY_START)));
  const px = mx + frac * mw;
  ctx.fillStyle = '#fff6da';
  ctx.beginPath();
  ctx.arc(px, my + 5, 8, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = '#8f5a1e';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '06:00', mx, my + 22, '600 12px ' + SANS, '#8a6a44');
  text(ctx, '20:00', mx + mw, my + 22, '600 12px ' + SANS, '#8a6a44', 'right');

  // species active here, now — compact rows when the log leaves little room
  const compact = h < 270;
  const rows = activeSpecies(state).slice(0, compact ? 3 : 4);
  const listY = y + (compact ? 98 : 104);
  const avail = h - (compact ? 98 : 104) - 52;
  const rowH = avail / rows.length;
  rows.forEach(({ sp }, i) => {
    const ry = listY + i * rowH + rowH / 2;
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(150,110,60,0.1)';
      rr(ctx, x - 6, ry - rowH / 2 + 2, mw + 12, rowH - 4, 7);
      ctx.fill();
    }
    drawFish(ctx, sp, x + 30, ry, compact ? 46 : 52, -0.05, {});
    if (compact) {
      text(ctx, sp.name, x + 62, ry, '700 16px ' + SANS, '#4a2e18');
      text(ctx, guideNote(sp, state), x + mw, ry, 'italic 600 13px ' + SERIF, '#8a6a44', 'right');
    } else {
      text(ctx, sp.name, x + 64, ry - 8, '700 16px ' + SANS, '#4a2e18');
      text(ctx, guideNote(sp, state), x + 64, ry + 11, 'italic 600 13px ' + SERIF, '#8a6a44');
    }
  });

  // reading-the-bite tip pinned to the card foot
  const tip = TIPS[state.phase] || TIPS.idle;
  ctx.strokeStyle = 'rgba(150,110,60,0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x, y + h - 46);
  ctx.lineTo(x + mw, y + h - 46);
  ctx.stroke();
  text(ctx, '✦ ' + tip, x, y + h - 26, 'italic 600 14.5px ' + SERIF, '#6b4a2e');
}

function drawLog(ctx, state) {
  drawStats(ctx, state);
  const entries = state.log.slice(-7);
  const y0 = 208;
  const rowH = entries.length > 6 ? 31 : 35;
  if (entries.length === 0) {
    card(ctx, PANEL_X + 16, y0, PANEL_W - 32, 54);
    text(ctx, 'Nothing yet — the lake is waiting.', PANEL_X + PANEL_W / 2, y0 + 27,
      'italic 600 15px ' + SERIF, '#7a5636', 'center');
  }
  entries.forEach((e, i) => {
    const y = y0 + i * rowH;
    const sp = speciesById(e.speciesId);
    const isBest = state.best && e === state.best;
    card(ctx, PANEL_X + 16, y, PANEL_W - 32, rowH - 5, isBest ? '#f8ecc9' : PARCH);
    drawFish(ctx, sp, PANEL_X + 56, y + (rowH - 5) / 2, 48, -0.04, {});
    text(ctx, e.name + (isBest ? ' ★' : ''), PANEL_X + 90, y + (rowH - 5) / 2,
      '700 16px ' + SANS, '#4a2e18');
    text(ctx, e.kg.toFixed(1) + ' kg', PANEL_X + 200, y + (rowH - 5) / 2,
      '600 15px ' + SANS, '#7a5636');
    text(ctx, '+' + e.coins, PANEL_X + PANEL_W - 32, y + (rowH - 5) / 2,
      '700 16px ' + SANS, '#8f5a1e', 'right');
  });
  const logBottom = y0 + Math.max(1, entries.length) * rowH + 4;
  const guideH = 640 - logBottom;
  if (guideH > 150) drawGuide(ctx, state, logBottom, guideH);
}

const SHOP_Y = 132;
const SHOP_ROW_H = 56;
export function shopRowRects() {
  return SHOP_ROWS.map((row, i) => ({
    kind: row.kind, idx: row.idx,
    x: PANEL_X + 16, y: SHOP_Y + i * SHOP_ROW_H,
    w: PANEL_W - 32, h: SHOP_ROW_H - 6,
  }));
}

function shopStat(kind, item) {
  if (kind === 'rod') return 'power ' + Math.round(item.power * 100) + '%';
  if (kind === 'line') return 'strength ' + Math.round(item.strength * 100) + '%';
  return item.rare > 0 ? 'rare fish +' + Math.round(item.rare * 100) + '%' : 'the honest classic';
}

function drawShopIcon(ctx, kind, item, cx, cy) {
  ctx.lineCap = 'round';
  if (kind === 'rod') {
    ctx.strokeStyle = item.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 20, cy + 14);
    ctx.quadraticCurveTo(cx + 2, cy - 8, cx + 22, cy - 16);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(90,60,32,0.7)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + 22, cy - 16);
    ctx.quadraticCurveTo(cx + 24, cy + 2, cx + 18, cy + 12);
    ctx.stroke();
    ctx.fillStyle = '#d93a2b';
    ctx.beginPath();
    ctx.arc(cx + 18, cy + 13, 4, 0, 6.29);
    ctx.fill();
  } else if (kind === 'line') {
    ctx.strokeStyle = '#8a6a44';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.ellipse(cx, cy + i * 6, 17, 6.5, 0, 0, 6.29);
      ctx.stroke();
    }
  } else {
    ctx.strokeStyle = item.color;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy + 8);
    ctx.bezierCurveTo(cx - 6, cy - 12, cx + 8, cy + 12, cx + 17, cy - 8);
    ctx.stroke();
    ctx.fillStyle = item.color;
    ctx.beginPath();
    ctx.arc(cx + 17, cy - 8, 4.6, 0, 6.29);
    ctx.fill();
  }
}

function drawShop(ctx, state) {
  const rects = shopRowRects();
  rects.forEach((rect, i) => {
    const item = shopItem(rect.kind, rect.idx);
    const owned = state.owned[rect.kind][rect.idx];
    const equipped = state.gear[rect.kind] === rect.idx;
    const selected = state.shopSel === i;
    card(ctx, rect.x, rect.y, rect.w, rect.h, selected ? '#fbeec9' : PARCH);
    if (selected) {
      ctx.strokeStyle = '#d99a2e';
      ctx.lineWidth = 3;
      rr(ctx, rect.x - 1, rect.y - 1, rect.w + 2, rect.h + 2, 11);
      ctx.stroke();
    }
    drawShopIcon(ctx, rect.kind, item, rect.x + 34, rect.y + rect.h / 2);
    text(ctx, item.name, rect.x + 66, rect.y + 17, '700 16.5px ' + SANS, '#4a2e18');
    text(ctx, rect.kind.toUpperCase() + ' · ' + shopStat(rect.kind, item),
      rect.x + 66, rect.y + 37, '600 13px ' + SANS, '#8a6a44');
    if (equipped) {
      ctx.fillStyle = '#4d7a44';
      rr(ctx, rect.x + rect.w - 76, rect.y + 13, 62, 24, 12);
      ctx.fill();
      text(ctx, 'EQUIPPED', rect.x + rect.w - 45, rect.y + 26,
        '700 11.5px ' + SANS, '#f2f7e8', 'center');
    } else if (owned) {
      text(ctx, 'owned', rect.x + rect.w - 16, rect.y + 25,
        'italic 700 14px ' + SERIF, '#4d7a44', 'right');
    } else {
      const afford = state.coins >= item.price;
      text(ctx, item.price + '¢', rect.x + rect.w - 16, rect.y + 25,
        '700 18px ' + SANS, afford ? '#8f5a1e' : '#b0553f', 'right');
    }
  });
  const y = SHOP_Y + SHOP_ROWS.length * SHOP_ROW_H + 4;
  card(ctx, PANEL_X + 16, y, PANEL_W - 32, 640 - y, '#f2e2bc');
  text(ctx, 'Purse: ' + state.coins + ' coins', PANEL_X + 32, y + 22,
    '700 17px ' + SANS, '#4a2e18');
  text(ctx, '↑↓ choose · ENTER buy / equip', PANEL_X + 32, y + 46,
    '600 14px ' + SANS, '#7a5636');
  text(ctx, 'Better gear, rarer fish.', PANEL_X + 32, y + 68,
    'italic 600 14px ' + SERIF, '#8a6a44');
}

function drawFooter(ctx, state) {
  const y = 650;
  ctx.fillStyle = 'rgba(40,26,16,0.5)';
  rr(ctx, PANEL_X + 16, y, PANEL_W - 32, 56, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,226,190,0.28)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  text(ctx, RODS[state.gear.rod].name + ' · ' + BAITS[state.gear.bait].name,
    PANEL_X + 32, y + 18, '700 14.5px ' + SANS, '#f2e2bc');
  text(ctx, 'SPACE cast · 1–3 spots · S shop · M mute',
    PANEL_X + 32, y + 40, '600 13px ' + SANS, '#d9c49a');
}

export function drawPanel(ctx, state) {
  drawWood(ctx, state);
  drawHeader(ctx, state);
  drawTabs(ctx, state);
  if (state.shopOpen) drawShop(ctx, state);
  else drawLog(ctx, state);
  drawFooter(ctx, state);
}

function hudPill(ctx, x, y, w, h, active) {
  ctx.fillStyle = active ? 'rgba(246,231,200,0.94)' : 'rgba(24,26,48,0.58)';
  rr(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.strokeStyle = active ? 'rgba(143,90,30,0.8)' : 'rgba(255,240,214,0.35)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

export function drawHud(ctx, state) {
  // clock + phase
  hudPill(ctx, 14, 11, 230, 32, false);
  text(ctx, clockText(state.minutes), 30, 28, '700 20px ' + SANS, '#fdf3da');
  text(ctx, phaseName(state.minutes), 98, 28, '600 16px ' + SANS, '#f2d9ae');
  // spot pills (click targets live at x 252..636, y 11..43)
  SPOTS.forEach((spot, i) => {
    const x = 252 + i * 128;
    const active = state.spot === i;
    hudPill(ctx, x, 11, 122, 32, active);
    text(ctx, spot.key + ' ' + spot.name.replace(' Shallows', '').replace(' Pool', '').replace(' Point', ''),
      x + 61, 28, '700 16px ' + SANS, active ? '#4a2e18' : '#fdf3da', 'center');
  });
  // caught + coins
  hudPill(ctx, 648, 11, 318, 32, false);
  text(ctx, 'Caught ' + state.caught, 668, 28, '700 19px ' + SANS, '#fdf3da');
  text(ctx, "Day's worth " + state.dayWorth, 948, 28, '700 19px ' + SANS, '#ffd98a', 'right');

  // tension meter while a fish is on (or freshly landed)
  const tension = state.displayTension != null ? state.displayTension
    : (state.hooked ? state.hooked.tension : null);
  if (tension != null && ['hooked', 'caught', 'bite'].includes(state.phase)) {
    const x = 14, y = 72, w = 320, h = 16;
    ctx.fillStyle = 'rgba(24,26,48,0.62)';
    rr(ctx, x - 6, y - 22, w + 12, 52, 10);
    ctx.fill();
    text(ctx, 'Line tension', x, y - 10, '700 14px ' + SANS, '#fdf3da');
    const zones = [[0, 0.3, '#7d94b8'], [0.3, 0.92, '#69a85c'], [0.92, 1, '#d95f43']];
    for (const [a, b, col] of zones) {
      ctx.fillStyle = col;
      ctx.fillRect(x + a * w, y, (b - a) * w, h);
    }
    ctx.strokeStyle = 'rgba(255,246,226,0.7)';
    ctx.lineWidth = 1.6;
    rr(ctx, x, y, w, h, 5);
    ctx.stroke();
    const px = x + Math.max(0, Math.min(1, tension)) * w;
    ctx.fillStyle = '#fff6da';
    ctx.beginPath();
    ctx.moveTo(px, y - 5);
    ctx.lineTo(px - 7, y - 14);
    ctx.lineTo(px + 7, y - 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(px - 1.6, y - 4, 3.2, h + 8);
  }

  // cast power while charging
  if (state.phase === 'charging') {
    const x = 330, y = 636, w = 320, h = 18;
    ctx.fillStyle = 'rgba(24,26,48,0.62)';
    rr(ctx, x - 8, y - 28, w + 16, 58, 10);
    ctx.fill();
    text(ctx, 'Cast power', x, y - 14, '700 14px ' + SANS, '#fdf3da');
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, '#69a85c');
    g.addColorStop(0.7, '#f2c14e');
    g.addColorStop(1, '#d95f43');
    ctx.fillStyle = 'rgba(255,246,226,0.22)';
    rr(ctx, x, y, w, h, 6);
    ctx.fill();
    ctx.fillStyle = g;
    rr(ctx, x, y, Math.max(10, state.power * w), h, 6);
    ctx.fill();
  }
}

const PROMPTS = {
  idle: 'Hold SPACE to charge your cast',
  charging: 'Release to throw!',
  casting: '',
  waiting: 'Watch the bobber…',
  nibble: 'A nibble… wait for the dive',
  bite: 'STRIKE! Press SPACE now!',
  hooked: 'Hold to reel — ease off in the red',
  message: '',
  caught: '',
};

export function drawPrompts(ctx, state) {
  if (state.screen !== 'play' || state.shopOpen) return;
  if (state.phase === 'caught' && state.caughtPose) {
    const p = state.caughtPose;
    const label = p.species.name + ' · ' + p.kg.toFixed(1) + ' kg · +' + p.coins + ' coins';
    ctx.font = '700 24px ' + SERIF;
    const w = ctx.measureText(label).width + 56;
    const x = SCENE_W / 2 - w / 2, y = 56;
    card(ctx, x, y, w, 46, '#fbeec9');
    text(ctx, '★ ' + label, SCENE_W / 2, y + 24, '700 24px ' + SERIF, '#4a2e18', 'center');
    return;
  }
  if (state.phase === 'message' && state.message) {
    const w = 430, x = SCENE_W / 2 - w / 2, y = 56;
    card(ctx, x, y, w, 64);
    text(ctx, state.message, SCENE_W / 2, y + 24, '700 23px ' + SERIF, '#4a2e18', 'center');
    text(ctx, state.messageSub, SCENE_W / 2, y + 48, '600 15px ' + SANS, '#7a5636', 'center');
    return;
  }
  const label = PROMPTS[state.phase];
  if (!label) return;
  ctx.font = '700 19px ' + SANS;
  const w = ctx.measureText(label).width + 48;
  const x = SCENE_W / 2 - w / 2, y = H - 58;
  ctx.fillStyle = state.phase === 'bite' ? 'rgba(143,31,22,0.88)' : 'rgba(24,26,48,0.68)';
  rr(ctx, x, y, w, 40, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,214,0.45)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  text(ctx, label, SCENE_W / 2, y + 21, '700 19px ' + SANS, '#fdf3da', 'center');
}

export function drawOverlays(ctx, state) {
  if (state.paused && state.screen === 'play') {
    ctx.fillStyle = 'rgba(14,14,34,0.55)';
    ctx.fillRect(0, 0, SCENE_W, H);
    card(ctx, SCENE_W / 2 - 190, 286, 380, 130);
    text(ctx, 'Paused', SCENE_W / 2, 330, '700 36px ' + SERIF, '#4a2e18', 'center');
    text(ctx, 'P or Esc to return to the lake', SCENE_W / 2, 372,
      '600 16px ' + SANS, '#7a5636', 'center');
    return;
  }
  if (state.screen === 'title') {
    const g = ctx.createLinearGradient(0, 120, 0, 560);
    g.addColorStop(0, 'rgba(16,16,40,0)');
    g.addColorStop(0.5, 'rgba(16,16,40,0.42)');
    g.addColorStop(1, 'rgba(16,16,40,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 120, SCENE_W, 440);
    ctx.save();
    ctx.shadowColor = 'rgba(20,10,20,0.65)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 4;
    text(ctx, 'DUSKLINE', SCENE_W / 2, 238, '700 92px ' + SERIF, '#fdf3da', 'center');
    ctx.restore();
    text(ctx, 'one golden day on the lake', SCENE_W / 2, 296,
      'italic 600 26px ' + SERIF, '#ffd98a', 'center');
    card(ctx, SCENE_W / 2 - 300, 336, 600, 158);
    const lines = [
      'Hold SPACE to charge, release to cast.',
      'Nibbles tease — strike when the bobber dives with a !',
      'Hold to reel, ease off before the line snaps.',
      'Fill the log before nightfall at 20:00.',
    ];
    lines.forEach((line, i) => {
      text(ctx, line, SCENE_W / 2, 368 + i * 30, '600 18px ' + SANS, '#4a2e18', 'center');
    });
    ctx.fillStyle = 'rgba(143,31,22,0.92)';
    rr(ctx, SCENE_W / 2 - 170, 522, 340, 52, 26);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,214,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, 'Press ENTER to fish', SCENE_W / 2, 549, '700 21px ' + SANS, '#fdf3da', 'center');
    return;
  }
  if (state.screen === 'dayend') {
    ctx.fillStyle = 'rgba(10,12,32,0.45)';
    ctx.fillRect(0, 0, SCENE_W, H);
    const w = 560, x = SCENE_W / 2 - w / 2, y = 118;
    card(ctx, x, y, w, 452, '#f8ecc9');
    text(ctx, 'Nightfall', SCENE_W / 2, y + 52, '700 46px ' + SERIF, '#4a2e18', 'center');
    text(ctx, 'the lake keeps its secrets till dawn', SCENE_W / 2, y + 92,
      'italic 600 18px ' + SERIF, '#7a5636', 'center');
    ctx.strokeStyle = 'rgba(150,110,60,0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x + 60, y + 118);
    ctx.lineTo(x + w - 60, y + 118);
    ctx.stroke();
    text(ctx, 'Caught ' + state.caught, x + 70, y + 158, '700 24px ' + SERIF, '#4a2e18');
    text(ctx, "Day's worth " + state.dayWorth + ' coins', x + w - 70, y + 158,
      '700 24px ' + SERIF, '#8f5a1e', 'right');
    if (state.best) {
      const sp = speciesById(state.best.speciesId);
      text(ctx, 'Best of the day', SCENE_W / 2, y + 202, '700 16px ' + SANS, '#8a6a44', 'center');
      drawFish(ctx, sp, SCENE_W / 2, y + 262, 250, -0.08, {});
      text(ctx, sp.name + ' · ' + state.best.kg.toFixed(1) + ' kg · +' + state.best.coins + ' coins',
        SCENE_W / 2, y + 330, '700 21px ' + SERIF, '#4a2e18', 'center');
    }
    ctx.fillStyle = 'rgba(143,31,22,0.92)';
    rr(ctx, SCENE_W / 2 - 190, y + 368, 380, 52, 26);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,214,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, 'ENTER — fish another dawn', SCENE_W / 2, y + 395,
      '700 20px ' + SANS, '#fdf3da', 'center');
  }
}
