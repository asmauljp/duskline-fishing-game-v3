// DUSKLINE furniture: the wooden log panel, HUD pills, prompts and the
// title / nightfall overlays. Parchment cards on dark timber, Georgia
// throughout, fish icons painted by the same hand as the hero.
import { W, H, PANEL_X, PANEL_W, SPOTS, RODS, LINES, BAITS, phaseName, clockText } from './config.js';
import { drawFish } from './fishart.js';
import { speciesById } from './species.js';
import { SHOP_ROWS, shopItem } from './world.js';
import { hashNoise } from './random.js';

const INK = '#3a2a1a';
const INK_SOFT = '#6e5638';
const GOLD = '#b8860b';
const SERIF = 'Georgia, "Times New Roman", serif';

function card(ctx, x, y, w, h, fill = '#f7ecd2') {
  ctx.save();
  ctx.shadowColor = 'rgba(20,12,6,0.45)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 3;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, fill);
  g.addColorStop(1, '#ecd9ae');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 11);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(122,90,48,0.65)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 11);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,252,240,0.7)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x + 2.5, y + 2.5, w - 5, h - 5, 9);
  ctx.stroke();
}

function text(ctx, str, x, y, font, color = INK, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function coinIcon(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, 1, x, y, r);
  g.addColorStop(0, '#ffe9a3');
  g.addColorStop(0.7, '#f2b63e');
  g.addColorStop(1, '#c98a1a');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#9a6a10';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(154,106,16,0.65)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(x, y, r * 0.72, 0, Math.PI * 2); ctx.stroke();
  text(ctx, 'c', x, y + 1, `700 ${r * 1.05}px ${SERIF}`, '#8a5f0c', 'center');
}

const GUIDE = [
  {
    rows: [['perch', 'biting well'], ['trout', 'loves first light'], ['catfish', 'deep & stubborn'], ['pike', 'fast, toothy']],
    note: 'Strike on the dive, not the nibble.',
  },
  {
    rows: [['perch', 'biting well'], ['trout', 'loves first light'], ['koi', 'rising now!']],
    note: 'Golden hour brings the Moon Koi up.',
  },
  {
    rows: [['bass', 'holds by the rocks'], ['pike', 'ambush water'], ['carp', 'rare & golden']],
    note: 'Cast tight to the boulders.',
  },
];

function spotGuide(ctx, state, x, y, w, h) {
  card(ctx, x, y, w, h);
  const spot = SPOTS[state.spot];
  text(ctx, 'Spot guide', x + 14, y + 20, `700 20px ${SERIF}`);
  text(ctx, spot.name, x + w - 14, y + 20, `700 16px ${SERIF}`, INK_SOFT, 'right');
  text(ctx, `${phaseName(state.minutes)} · ${clockText(state.minutes)}`, x + 14, y + 43, `italic 15px ${SERIF}`, INK_SOFT);
  // Day slider 06:00 to 20:00 with a sun marker.
  const sx = x + 16;
  const sw = w - 32;
  const sy = y + 63;
  const grad = ctx.createLinearGradient(sx, 0, sx + sw, 0);
  grad.addColorStop(0, '#7a4a7d');
  grad.addColorStop(0.25, '#8fd0f0');
  grad.addColorStop(0.55, '#ffe9a3');
  grad.addColorStop(0.85, '#f59a4e');
  grad.addColorStop(1, '#2e2456');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(sx, sy - 5, sw, 10, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,64,32,0.55)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  const frac = Math.max(0, Math.min(1, (state.minutes - 360) / 840));
  const mx = sx + frac * sw;
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath(); ctx.arc(mx, sy, 8.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = '#f2b63e';
  ctx.beginPath(); ctx.arc(mx, sy, 3.6, 0, Math.PI * 2); ctx.fill();
  text(ctx, '06:00', sx, sy + 17, `13px ${SERIF}`, INK_SOFT);
  text(ctx, '20:00', sx + sw, sy + 17, `13px ${SERIF}`, INK_SOFT, 'right');
  // Species rows with painted icons.
  const guide = GUIDE[state.spot];
  const step = guide.rows.length > 3 ? 27 : 32;
  let ry = y + 102;
  for (const [id, note] of guide.rows) {
    const sp = speciesById(id);
    drawFish(ctx, sp, x + 30, ry, 47, 0, { bend: 0.04 });
    text(ctx, sp.name, x + 60, ry, `700 16px ${SERIF}`);
    text(ctx, note, x + w - 14, ry, `italic 14.5px ${SERIF}`, INK_SOFT, 'right');
    ry += step;
  }
  text(ctx, `✦ ${guide.note}`, x + 14, y + h - 15, `italic 700 14.5px ${SERIF}`, '#8a5a1a');
}

function logRows(ctx, state, x, y, w, bottom) {
  const entries = state.log.slice(-7);
  if (entries.length === 0) {
    card(ctx, x, y, w, 64);
    text(ctx, 'No fish yet — the lake is waiting.', x + w / 2, y + 24, `italic 16px ${SERIF}`, INK_SOFT, 'center');
    text(ctx, 'Hold SPACE to cast.', x + w / 2, y + 46, `15px ${SERIF}`, INK_SOFT, 'center');
    return;
  }
  const rowH = Math.min(34, Math.floor((bottom - y) / entries.length) - 4);
  entries.forEach((entry, i) => {
    const ry = y + i * (rowH + 4);
    const isBest = state.screen === 'dayend' && state.best && entry === state.best;
    card(ctx, x, ry, w, rowH, isBest ? '#fdf3d0' : '#f7ecd2');
    const sp = speciesById(entry.speciesId);
    drawFish(ctx, sp, x + 28, ry + rowH / 2, 47, 0, { bend: 0.04 });
    const label = isBest ? `${entry.name} ★` : entry.name;
    text(ctx, label, x + 58, ry + rowH / 2 + 1, `700 16.5px ${SERIF}`);
    text(ctx, `${entry.kg.toFixed(1)} kg`, x + w - 58, ry + rowH / 2 + 1, `15.5px ${SERIF}`, INK_SOFT, 'right');
    text(ctx, `+${entry.coins}`, x + w - 13, ry + rowH / 2 + 1, `700 16.5px ${SERIF}`, GOLD, 'right');
  });
}

const SHOP_TOP = 130;
const SHOP_ROW_H = 52;
const SHOP_GAP = 5;

export function shopRowRects() {
  return SHOP_ROWS.map((row, i) => ({
    kind: row.kind,
    idx: row.idx,
    x: PANEL_X + 12,
    y: SHOP_TOP + i * (SHOP_ROW_H + SHOP_GAP),
    w: PANEL_W - 24,
    h: SHOP_ROW_H,
  }));
}

function shopIcon(ctx, kind, idx, x, y) {
  if (kind === 'rod') {
    ctx.strokeStyle = RODS[idx].color;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 24, y + 13);
    ctx.quadraticCurveTo(x + 2, y - 6, x + 26, y - 16);
    ctx.stroke();
    ctx.strokeStyle = '#8a5f36';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x - 26, y + 15);
    ctx.lineTo(x - 12, y + 8);
    ctx.stroke();
    ctx.fillStyle = '#d93a2b';
    ctx.beginPath(); ctx.arc(x + 26, y - 9, 4.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(90,70,50,0.7)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x + 26, y - 16); ctx.lineTo(x + 26, y - 13); ctx.stroke();
  } else if (kind === 'line') {
    ctx.strokeStyle = idx === 0 ? '#a9763f' : '#5e7d94';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(x, y - 8 + i * 8, 25 - i * 2, 6.4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    ctx.strokeStyle = BAITS[idx].color;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 24, y + 6);
    ctx.bezierCurveTo(x - 10, y - 12, x + 8, y + 12, x + 24, y - 6);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath(); ctx.arc(x + 17, y - 4, 2.6, 0, Math.PI * 2); ctx.fill();
  }
}

function shopRows(ctx, state, x, w) {
  const descs = {
    rod: (it) => `ROD · power ${Math.round(it.power * 100)}%`,
    line: (it) => `LINE · strength ${Math.round(it.strength * 100)}%`,
    bait: (it, idx) => (idx === 0 ? 'BAIT · the honest classic' : `BAIT · rare fish +${Math.round(it.rare * 100)}%`),
  };
  SHOP_ROWS.forEach((row, i) => {
    const ry = SHOP_TOP + i * (SHOP_ROW_H + SHOP_GAP);
    const item = shopItem(row.kind, row.idx);
    const owned = state.owned[row.kind][row.idx];
    const equipped = state.gear[row.kind] === row.idx;
    const selected = state.shopSel === i;
    card(ctx, x, ry, w, SHOP_ROW_H, selected ? '#fdf3d0' : '#f7ecd2');
    if (selected) {
      ctx.strokeStyle = '#d98a2e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(x + 1.5, ry + 1.5, w - 3, SHOP_ROW_H - 3, 10);
      ctx.stroke();
    }
    shopIcon(ctx, row.kind, row.idx, x + 36, ry + SHOP_ROW_H / 2);
    text(ctx, item.name, x + 72, ry + 19, `700 17px ${SERIF}`);
    text(ctx, descs[row.kind](item, row.idx), x + 72, ry + 40, `13.5px ${SERIF}`, INK_SOFT);
    if (equipped) {
      ctx.fillStyle = '#3d7d4e';
      ctx.beginPath();
      ctx.roundRect(x + w - 86, ry + 9, 76, 21, 10);
      ctx.fill();
      text(ctx, 'EQUIPPED', x + w - 48, ry + 20, `700 12.5px ${SERIF}`, '#f2f7e8', 'center');
    } else if (owned) {
      text(ctx, 'owned', x + w - 14, ry + 20, `italic 700 15px ${SERIF}`, '#3d7d4e', 'right');
    } else {
      const afford = state.coins >= item.price;
      text(ctx, `${item.price}¢`, x + w - 14, ry + 20, `700 19px ${SERIF}`, afford ? '#c0392b' : '#a08a70', 'right');
    }
  });
  const purseY = SHOP_TOP + SHOP_ROWS.length * (SHOP_ROW_H + SHOP_GAP) + 2;
  card(ctx, x, purseY, w, 46);
  coinIcon(ctx, x + 26, purseY + 23, 13);
  text(ctx, `Purse: ${state.coins} coins`, x + 48, purseY + 17, `700 17px ${SERIF}`);
  text(ctx, '↑↓ choose · ENTER buy / equip', x + 48, purseY + 35, `13px ${SERIF}`, INK_SOFT);
}

export function drawPanel(ctx, state) {
  const x = PANEL_X;
  // Timber backing: vertical planks, grain, brass rivets.
  const wood = ctx.createLinearGradient(x, 0, x + PANEL_W, 0);
  wood.addColorStop(0, '#5e3f22');
  wood.addColorStop(0.5, '#7d5527');
  wood.addColorStop(1, '#4e3520');
  ctx.fillStyle = wood;
  ctx.fillRect(x, 0, PANEL_W, H);
  ctx.strokeStyle = 'rgba(30,18,8,0.55)';
  ctx.lineWidth = 2;
  for (let px = x + 50; px < x + PANEL_W; px += 50) {
    ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, H); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,214,160,0.13)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 44; i++) {
    const gx = x + 8 + hashNoise(i * 3.1) * (PANEL_W - 16);
    const gy = hashNoise(i * 7.9) * H;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx + (hashNoise(i) - 0.5) * 7, gy + 42, gx, gy + 88);
    ctx.stroke();
  }
  ctx.fillStyle = '#c9a35e';
  for (let ry = 22; ry < H; ry += 92) {
    for (const rx of [x + 9, x + PANEL_W - 9]) {
      ctx.beginPath(); ctx.arc(rx, ry, 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(90,64,20,0.8)';
      ctx.beginPath(); ctx.arc(rx, ry, 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c9a35e';
    }
  }
  ctx.fillStyle = 'rgba(255,205,140,0.3)';
  ctx.fillRect(x, 0, 3, H);

  const innerX = x + 12;
  const innerW = PANEL_W - 24;
  // Header plaque.
  card(ctx, innerX, 10, innerW, 70);
  text(ctx, 'DUSKLINE', innerX + 14, 36, `900 31px ${SERIF}`, '#43301c');
  drawFish(ctx, speciesById('koi'), innerX + innerW - 44, 34, 78, 0, { bend: 0.05 });
  text(ctx, state.shopOpen ? 'Tackle Shop' : "Today's Log", innerX + 15, 63, `italic 16px ${SERIF}`, INK_SOFT);

  // Tabs.
  const tabY = 88;
  const tabH = 34;
  const tabs = [["Today's Log", !state.shopOpen, innerX, 142], ['Tackle Shop', state.shopOpen, innerX + 150, innerW - 150]];
  for (const [label, active, tx, tw] of tabs) {
    if (active) {
      card(ctx, tx, tabY, tw, tabH, '#fdf3d0');
      text(ctx, label, tx + tw / 2, tabY + tabH / 2 + 1, `700 17px ${SERIF}`, INK, 'center');
    } else {
      ctx.fillStyle = 'rgba(46,30,16,0.85)';
      ctx.beginPath();
      ctx.roundRect(tx, tabY, tw, tabH, 11);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,214,160,0.4)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      text(ctx, label, tx + tw / 2, tabY + tabH / 2 + 1, `700 17px ${SERIF}`, '#f0deb8', 'center');
    }
  }

  if (state.shopOpen) {
    shopRows(ctx, state, innerX, innerW);
  } else {
    // Summary card.
    card(ctx, innerX, 130, innerW, 66);
    text(ctx, `Caught ${state.caught}`, innerX + 14, 154, `900 27px ${SERIF}`);
    text(ctx, "Day's worth", innerX + 14, 180, `700 15.5px ${SERIF}`, INK_SOFT);
    coinIcon(ctx, innerX + innerW - 82, 152, 15);
    text(ctx, String(state.dayWorth), innerX + innerW - 14, 154, `900 29px ${SERIF}`, INK, 'right');
    text(ctx, `${state.dayWorth} coins`, innerX + innerW - 14, 180, `700 15.5px ${SERIF}`, GOLD, 'right');
    logRows(ctx, state, innerX, 202, innerW, 430);
    // Early in the day the log is short: fill the timber with the best
    // catch so far and a hint toward the evening prize.
    if (state.log.length > 0 && state.log.length < 5 && state.best) {
      const fy = 202 + state.log.length * 38 + 6;
      card(ctx, innerX, fy, innerW, 428 - fy);
      text(ctx, 'Best so far', innerX + 14, fy + 20, `700 16px ${SERIF}`, INK_SOFT);
      drawFish(ctx, speciesById(state.best.speciesId), innerX + 52, fy + 58, 84, 0, { bend: 0.05 });
      text(ctx, state.best.name, innerX + 104, fy + 48, `700 18px ${SERIF}`);
      text(ctx, `${state.best.kg.toFixed(1)} kg · +${state.best.coins} coins`, innerX + 104, fy + 72, `15px ${SERIF}`, INK_SOFT);
      text(ctx, '✦ The Moon Koi rises at golden hour.', innerX + 14, 428 - 16, `italic 700 14.5px ${SERIF}`, '#8a5a1a');
    }
    spotGuide(ctx, state, innerX, 436, innerW, 212);
  }

  // Footer: equipped gear and controls.
  ctx.fillStyle = 'rgba(34,22,12,0.92)';
  ctx.beginPath();
  ctx.roundRect(innerX, 656, innerW, 54, 11);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,160,0.35)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  text(ctx, `${RODS[state.gear.rod].name} · ${BAITS[state.gear.bait].name}`, innerX + 14, 675, `700 15.5px ${SERIF}`, '#f7ecd2');
  text(ctx, 'SPACE cast · 1–3 spots · S shop · M mute', innerX + 14, 696, `13.5px ${SERIF}`, '#d8c49a');
}

function pill(ctx, x, y, w, h, active) {
  ctx.save();
  ctx.shadowColor = 'rgba(10,8,30,0.5)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  if (active) {
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#fdf3d0');
    g.addColorStop(1, '#f0d9a0');
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = 'rgba(26,24,58,0.78)';
  }
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = active ? 'rgba(150,104,40,0.8)' : 'rgba(255,230,190,0.45)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.stroke();
}

export function drawHud(ctx, state) {
  const y = 11;
  const h = 36;
  pill(ctx, 10, y, 232, h, false);
  text(ctx, clockText(state.minutes), 26, y + h / 2 + 1, `900 21px ${SERIF}`, '#fdf3d0');
  text(ctx, phaseName(state.minutes), 98, y + h / 2 + 1, `700 17px ${SERIF}`, '#f2c98a');
  SPOTS.forEach((spot, i) => {
    const px = 252 + i * 128;
    const active = state.spot === i;
    pill(ctx, px, y, 118, h, active);
    const short = spot.name.split(' ')[0];
    text(ctx, `${spot.key} ${short}`, px + 59, y + h / 2 + 1, `700 18px ${SERIF}`, active ? INK : '#f0deb8', 'center');
  });
  pill(ctx, 640, y, 330, h, false);
  text(ctx, `Caught ${state.caught}`, 660, y + h / 2 + 1, `900 20px ${SERIF}`, '#fdf3d0');
  text(ctx, `Day's worth ${state.dayWorth}`, 952, y + h / 2 + 1, `700 18.5px ${SERIF}`, '#f2c98a', 'right');

  // Line tension gauge under the clock.
  if (state.screen === 'play') {
    const tension = state.displayTension ?? (state.hooked ? state.hooked.tension : state.phase === 'caught' ? 0.58 : 0.16);
    const gx = 10;
    const gy = 54;
    const gw = 302;
    ctx.fillStyle = 'rgba(26,24,58,0.72)';
    ctx.beginPath();
    ctx.roundRect(gx, gy, gw, 38, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,230,190,0.35)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    text(ctx, 'Line tension', gx + 12, gy + 12, `700 13.5px ${SERIF}`, '#f0deb8');
    const bx = gx + 12;
    const bw = gw - 24;
    const by = gy + 23;
    const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    grad.addColorStop(0, '#5e9fd8');
    grad.addColorStop(0.45, '#5ec46e');
    grad.addColorStop(0.78, '#f2b63e');
    grad.addColorStop(1, '#e03a20');
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, 9, 4.5);
    ctx.fill();
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(bx, by, Math.max(9, bw * Math.min(1, tension)), 9, 4.5);
    ctx.fill();
    const mx = bx + bw * Math.min(1, tension);
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath();
    ctx.moveTo(mx - 6, by - 7);
    ctx.lineTo(mx + 6, by - 7);
    ctx.lineTo(mx, by + 1);
    ctx.closePath();
    ctx.fill();
  }
}

function banner(ctx, str, y, fontPx, fill, ink) {
  ctx.font = `900 ${fontPx}px ${SERIF}`;
  const w = ctx.measureText(str).width + 64;
  const x = 490 - w / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(10,8,30,0.55)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  const g = ctx.createLinearGradient(0, y, 0, y + fontPx + 26);
  g.addColorStop(0, fill);
  g.addColorStop(1, '#ecd9ae');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x, y, w, fontPx + 26, (fontPx + 26) / 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(122,90,48,0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, fontPx + 26, (fontPx + 26) / 2);
  ctx.stroke();
  text(ctx, str, 490, y + (fontPx + 26) / 2 + 1, `900 ${fontPx}px ${SERIF}`, ink, 'center');
}

function hintPill(ctx, str) {
  ctx.font = `700 17px ${SERIF}`;
  const w = ctx.measureText(str).width + 44;
  const x = 490 - w / 2;
  const y = H - 52;
  ctx.fillStyle = 'rgba(26,24,58,0.8)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 38, 19);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,230,190,0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, str, 490, y + 20, `700 17px ${SERIF}`, '#fdf3d0', 'center');
}

export function drawPrompts(ctx, state) {
  if (state.screen !== 'play' || state.shopOpen || state.paused) return;
  if (state.phase === 'caught' && state.caughtPose) {
    const p = state.caughtPose;
    banner(ctx, `★ ${p.species.name} · ${p.kg.toFixed(1)} kg · +${p.coins} coins`, 62, 27, '#fdf6e0', INK);
    return;
  }
  if (state.phase === 'bite') {
    const pulse = 1 + Math.sin(state.t * 10) * 0.02;
    ctx.save();
    ctx.translate(490, H - 58);
    ctx.scale(pulse, pulse);
    ctx.translate(-490, -(H - 58));
    banner(ctx, 'STRIKE! Press SPACE now!', H - 86, 27, '#f7d9c8', '#8a2412');
    ctx.restore();
    return;
  }
  if (state.phase === 'message') {
    banner(ctx, state.message, 120, 30, '#fdf6e0', INK);
    if (state.messageSub) hintPill(ctx, state.messageSub);
    return;
  }
  if (state.phase === 'charging') {
    const w = 340;
    const x = 490 - w / 2;
    const y = H - 62;
    ctx.fillStyle = 'rgba(26,24,58,0.82)';
    ctx.beginPath();
    ctx.roundRect(x - 14, y - 30, w + 28, 62, 14);
    ctx.fill();
    text(ctx, 'CAST POWER — release to throw!', 490, y - 14, `700 15px ${SERIF}`, '#f0deb8', 'center');
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#5ec46e');
    grad.addColorStop(0.7, '#f2b63e');
    grad.addColorStop(1, '#e03a20');
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.roundRect(x, y, w, 14, 7); ctx.fill();
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.roundRect(x, y, Math.max(14, w * state.power), 14, 7); ctx.fill();
    return;
  }
  const hints = {
    idle: 'Hold SPACE to charge your cast',
    casting: '',
    waiting: 'Watch the bobber… small dips are nibbles',
    nibble: 'Easy… that is just a nibble',
    hooked: 'Hold to reel — ease off when the line runs red!',
  };
  const hint = hints[state.phase];
  if (hint) hintPill(ctx, hint);
}

export function drawOverlays(ctx, state) {
  if (state.paused && state.screen === 'play') {
    ctx.fillStyle = 'rgba(14,12,36,0.55)';
    ctx.fillRect(0, 0, PANEL_X, H);
    banner(ctx, 'Paused — press P to fish on', 300, 28, '#fdf6e0', INK);
    return;
  }
  if (state.screen === 'title') {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, 'rgba(16,13,42,0.42)');
    grad.addColorStop(0.55, 'rgba(16,13,42,0.08)');
    grad.addColorStop(1, 'rgba(16,13,42,0.5)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, PANEL_X, H);
    ctx.save();
    ctx.shadowColor = 'rgba(10,8,30,0.8)';
    ctx.shadowBlur = 18;
    text(ctx, 'DUSKLINE', 490, 168, `900 92px ${SERIF}`, '#fdf3d0', 'center');
    ctx.restore();
    text(ctx, 'one golden day on the lake', 490, 222, `italic 27px ${SERIF}`, '#f2c98a', 'center');
    drawFish(ctx, speciesById('koi'), 490, 292, 230, 0, { bend: 0.05, hero: true });
    const lines = [
      'Hold SPACE to cast · strike when the bobber dives',
      'Hold to reel, ease off in the red · 1–3 spots · S shop',
      'Every catch is logged and weighed before nightfall',
    ];
    lines.forEach((line, i) => {
      text(ctx, line, 490, 392 + i * 32, `700 19px ${SERIF}`, '#fdf6e0', 'center');
    });
    banner(ctx, 'ENTER — start fishing at dawn', 520, 26, '#fdf6e0', INK);
    return;
  }
  if (state.screen === 'dayend') {
    ctx.fillStyle = 'rgba(10,9,30,0.38)';
    ctx.fillRect(0, 0, PANEL_X, H);
    const x = 232;
    const y = 116;
    const w = 516;
    const h = 452;
    card(ctx, x, y, w, h, '#fdf6e0');
    text(ctx, 'Nightfall', 490, y + 58, `900 54px ${SERIF}`, '#43301c', 'center');
    text(ctx, 'the lake keeps its secrets till dawn', 490, y + 100, `italic 19px ${SERIF}`, INK_SOFT, 'center');
    ctx.strokeStyle = 'rgba(150,104,40,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 52, y + 126);
    ctx.lineTo(x + w - 52, y + 126);
    ctx.stroke();
    text(ctx, `Caught ${state.caught}`, x + 64, y + 160, `900 27px ${SERIF}`);
    text(ctx, `Day's worth ${state.dayWorth} coins`, x + w - 64, y + 160, `900 25px ${SERIF}`, GOLD, 'right');
    if (state.best) {
      text(ctx, 'Best of the day', 490, y + 198, `700 17px ${SERIF}`, INK_SOFT, 'center');
      drawFish(ctx, speciesById(state.best.speciesId), 490, y + 258, 240, 0, { bend: 0.05, hero: true });
      text(ctx, `${state.best.name} · ${state.best.kg.toFixed(1)} kg · +${state.best.coins} coins`, 490, y + 324, `700 21px ${SERIF}`, INK, 'center');
    }
    // ENTER button.
    const bw = 392;
    const bx = 490 - bw / 2;
    const by = y + h - 82;
    const g = ctx.createLinearGradient(0, by, 0, by + 56);
    g.addColorStop(0, '#c94a2e');
    g.addColorStop(1, '#9a2f1a');
    ctx.save();
    ctx.shadowColor = 'rgba(60,20,10,0.5)';
    ctx.shadowBlur = 9;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, 56, 28);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,220,180,0.7)';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, 'ENTER — fish another dawn', 490, by + 29, `900 23px ${SERIF}`, '#fdf6e0', 'center');
  }
  void W;
}
