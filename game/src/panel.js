// Right-hand log panel, top HUD, prompts and overlays.
// Panel occupies x 980..1280; scene keeps the left 980px.
import {
  W, H, SCENE_W, PANEL_X, PANEL_W, SPOTS, RODS, LINES, BAITS,
  phaseName, clockText,
} from './config.js';
import { hashNoise } from './random.js';
import { drawFish } from './fishart.js';
import { speciesById } from './species.js';
import { SHOP_ROWS, shopItem } from './world.js';
import { palette } from './render.js';

const INK = '#3a2a18';
const INK_SOFT = '#6e5638';
const PAPER = '#f7ead0';
const PAPER_HI = '#fdf6e2';
const ACCENT = '#b03a26';
const GOLD = '#c9932e';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function card(ctx, x, y, w, h, fill) {
  ctx.fillStyle = 'rgba(24,16,8,0.35)';
  rr(ctx, x, y + 3, w, h, 12); ctx.fill();
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, fill || PAPER_HI);
  g.addColorStop(1, fill || PAPER);
  ctx.fillStyle = g;
  rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(122,90,48,0.65)';
  ctx.lineWidth = 1.8;
  rr(ctx, x, y, w, h, 12); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x + 12, y + 1.6);
  ctx.lineTo(x + w - 12, y + 1.6);
  ctx.stroke();
}

function text(ctx, str, x, y, font, color, align) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function coinIcon(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, 1, x, y, r);
  g.addColorStop(0, '#ffe9a3');
  g.addColorStop(0.7, '#f2c14e');
  g.addColorStop(1, '#c9932e');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#9a6f1e';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r * 0.68, 0, Math.PI * 2); ctx.stroke();
  text(ctx, 'c', x, y + 1, 'bold ' + Math.round(r * 1.05) + 'px Georgia, serif', '#8a5f14', 'center');
}

// ---- panel --------------------------------------------------------------
function panelWood(ctx, p) {
  const g = ctx.createLinearGradient(PANEL_X, 0, W, 0);
  g.addColorStop(0, '#6e4c2c');
  g.addColorStop(0.5, '#7e5834');
  g.addColorStop(1, '#5d3f22');
  ctx.fillStyle = g;
  ctx.fillRect(PANEL_X, 0, PANEL_W, H);
  for (let i = 0; i < 5; i++) {
    const x = PANEL_X + i * 60;
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(x, 0, 2.4, H);
    ctx.strokeStyle = 'rgba(46,30,14,0.35)';
    ctx.lineWidth = 1.4;
    for (let grain = 0; grain < 3; grain++) {
      const gx = x + 12 + grain * 17 + hashNoise(i * 7 + grain) * 6;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.bezierCurveTo(gx + 4, H * 0.3, gx - 4, H * 0.62, gx + 2, H);
      ctx.stroke();
    }
    // knots
    const ky = 90 + hashNoise(i * 13.7) * 540;
    ctx.strokeStyle = 'rgba(46,30,14,0.5)';
    ctx.beginPath(); ctx.ellipse(x + 30, ky, 6, 9, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(x + 30, ky, 2.6, 4, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,214,150,' + (0.10 + p.golden * 0.14) + ')';
  ctx.fillRect(PANEL_X, 0, 3, H);
  ctx.fillStyle = 'rgba(20,12,6,0.45)';
  ctx.fillRect(PANEL_X + 3, 0, 2, H);
  // brass rivets
  for (const [rx, ry] of [[PANEL_X + 12, 12], [W - 12, 12], [PANEL_X + 12, H - 12], [W - 12, H - 12]]) {
    const rg = ctx.createRadialGradient(rx - 2, ry - 2, 1, rx, ry, 6);
    rg.addColorStop(0, '#ffe9a3');
    rg.addColorStop(1, '#9a6f1e');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(rx, ry, 5.4, 0, Math.PI * 2); ctx.fill();
  }
}

function header(ctx, state) {
  card(ctx, PANEL_X + 12, 12, PANEL_W - 24, 68);
  text(ctx, 'DUSKLINE', PANEL_X + 26, 38, 'bold 30px Georgia, serif', INK);
  text(ctx, state.shopOpen ? 'Tackle Shop' : "Today's Log", PANEL_X + 27, 64,
    'italic 16px Georgia, serif', INK_SOFT);
  drawFish(ctx, speciesById('koi'), PANEL_X + 224, 46, 80, -0.10, {});
  // tabs (click zones: y 88..122, shop from PANEL_X+154)
  const tabs = [["Today's Log", !state.shopOpen], ['Tackle Shop', state.shopOpen]];
  tabs.forEach(([label, active], i) => {
    const x = PANEL_X + 12 + i * 142;
    if (active) card(ctx, x, 88, 134, 34);
    else {
      ctx.fillStyle = 'rgba(36,24,12,0.72)';
      rr(ctx, x, 88, 134, 34, 10); ctx.fill();
      ctx.strokeStyle = 'rgba(240,220,180,0.4)';
      ctx.lineWidth = 1.4;
      rr(ctx, x, 88, 134, 34, 10); ctx.stroke();
    }
    text(ctx, label, x + 67, 106, 'bold 16.5px Georgia, serif',
      active ? INK : '#f0dcb4', 'center');
  });
}

function logView(ctx, state) {
  const x = PANEL_X + 12, w = PANEL_W - 24;
  card(ctx, x, 130, w, 62);
  text(ctx, 'Caught ' + state.caught, x + 16, 152, 'bold 27px Georgia, serif', INK);
  text(ctx, "Day's worth", x + 16, 177, 'bold 16px Georgia, serif', INK_SOFT);
  coinIcon(ctx, x + 168, 150, 15);
  text(ctx, String(state.dayWorth), x + w - 16, 151, 'bold 27px Georgia, serif', INK, 'right');
  text(ctx, state.dayWorth + ' coins', x + w - 16, 177, 'bold 17px Georgia, serif', GOLD, 'right');

  const entries = state.log.slice(-7);
  const rowH = entries.length > 6 ? 30 : 35;
  let y = 198;
  entries.forEach((e, i) => {
    const fresh = i === entries.length - 1 && state.phase === 'caught';
    card(ctx, x, y, w, rowH - 4, fresh ? '#ffeec4' : undefined);
    drawFish(ctx, speciesById(e.speciesId), x + 34, y + (rowH - 4) / 2, 47, -0.04, {});
    const star = e.speciesId === 'koi' || e.speciesId === 'carp' ? ' ★' : '';
    text(ctx, e.name + star, x + 68, y + (rowH - 4) / 2 + 1, 'bold 16.5px Georgia, serif', INK);
    text(ctx, e.kg.toFixed(1) + ' kg', x + w - 62, y + (rowH - 4) / 2 + 1,
      '15.5px Georgia, serif', INK_SOFT, 'right');
    text(ctx, '+' + e.coins, x + w - 14, y + (rowH - 4) / 2 + 1,
      'bold 16.5px Georgia, serif', GOLD, 'right');
    y += rowH;
  });
  if (entries.length === 0) {
    card(ctx, x, y, w, 54);
    text(ctx, 'No fish yet — cast into', x + w / 2, y + 19, 'italic 16px Georgia, serif', INK_SOFT, 'center');
    text(ctx, 'the golden water.', x + w / 2, y + 40, 'italic 16px Georgia, serif', INK_SOFT, 'center');
    y += 62;
  }
  return y;
}

const GUIDE = [
  { species: ['perch', 'trout', 'catfish', 'pike'],
    notes: ['biting well', 'loves first light', 'deep & stubborn', 'fast, toothy'],
    tip: 'Strike on the dive, not the nibble.' },
  { species: ['perch', 'trout', 'koi'],
    notes: ['biting well', 'loves first light', 'rising now!'],
    tip: 'Golden hour brings the Moon Koi up.' },
  { species: ['bass', 'pike', 'carp'],
    notes: ['hunts the rocks', 'fast, toothy', 'rare and golden'],
    tip: 'Longer casts reach deeper, rarer water.' },
];

function spotGuide(ctx, state, top) {
  const x = PANEL_X + 12, w = PANEL_W - 24;
  const guide = GUIDE[state.spot];
  const rows = guide.species.length;
  const h = 230 + (rows - 3) * 32;
  const y = Math.min(top + 6, H - 80 - h);
  card(ctx, x, y, w, h);
  text(ctx, 'Spot guide', x + 16, y + 24, 'bold 19px Georgia, serif', INK);
  text(ctx, SPOTS[state.spot].name, x + w - 16, y + 24, 'bold 16px Georgia, serif', INK_SOFT, 'right');
  text(ctx, phaseName(state.minutes) + ' · ' + clockText(state.minutes), x + 16, y + 48,
    '15.5px Georgia, serif', INK_SOFT);
  // day arc bar 06:00 -> 20:00
  const bx = x + 16, bw = w - 32, by = y + 66;
  const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  grad.addColorStop(0, '#f2b98a');
  grad.addColorStop(0.3, '#8ec9ec');
  grad.addColorStop(0.62, '#f8d9a0');
  grad.addColorStop(0.85, '#f59a56');
  grad.addColorStop(1, '#2c2c52');
  ctx.fillStyle = grad;
  rr(ctx, bx, by, bw, 11, 5.5); ctx.fill();
  ctx.strokeStyle = 'rgba(90,64,32,0.55)';
  ctx.lineWidth = 1.4;
  rr(ctx, bx, by, bw, 11, 5.5); ctx.stroke();
  const t = Math.max(0, Math.min(1, (state.minutes - 360) / 840));
  const mx = bx + t * bw;
  ctx.fillStyle = '#fffbe8';
  ctx.beginPath(); ctx.arc(mx, by + 5.5, 8.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5f14';
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(mx, by + 5.5, 8.6, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(mx, by + 5.5, 3.4, 0, Math.PI * 2); ctx.fill();
  text(ctx, '06:00', bx, by + 23, '13.5px Georgia, serif', INK_SOFT);
  text(ctx, '20:00', bx + bw, by + 23, '13.5px Georgia, serif', INK_SOFT, 'right');
  let ry = by + 52;
  guide.species.forEach((id, i) => {
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(201,147,46,0.10)';
      rr(ctx, x + 8, ry - 14, w - 16, 30, 8); ctx.fill();
    }
    drawFish(ctx, speciesById(id), x + 40, ry + 1, 50, -0.04, {});
    text(ctx, speciesById(id).name, x + 76, ry + 1, 'bold 16.5px Georgia, serif', INK);
    text(ctx, guide.notes[i], x + w - 14, ry + 1, 'italic 14.5px Georgia, serif', INK_SOFT, 'right');
    ry += 32;
  });
  text(ctx, '✦ ' + guide.tip, x + 16, y + h - 18, 'italic bold 14.5px Georgia, serif', '#8a5f14');
}

function shopLayout() {
  const x = PANEL_X + 12, w = PANEL_W - 24;
  return SHOP_ROWS.map((row, i) => ({
    x, y: 130 + i * 57, w, h: 52, kind: row.kind, idx: row.idx,
  }));
}
export function shopRowRects() {
  return shopLayout();
}

function shopIcon(ctx, kind, idx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = 'round';
  if (kind === 'rod') {
    ctx.strokeStyle = RODS[idx].color;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.moveTo(-24, 14);
    ctx.quadraticCurveTo(2, -6, 26, -17);
    ctx.stroke();
    ctx.fillStyle = '#e03a2a';
    ctx.beginPath(); ctx.arc(26, -8, 4.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(90,64,32,0.7)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(26, -17); ctx.lineTo(26, -12); ctx.stroke();
    ctx.fillStyle = '#c9a06a';
    ctx.fillRect(-28, 10, 13, 7);
  } else if (kind === 'line') {
    ctx.strokeStyle = '#8a6a3a';
    ctx.lineWidth = 3.4;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(0, -8 + i * 8, 24, 6.4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    ctx.strokeStyle = BAITS[idx].color;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-24, 8);
    ctx.bezierCurveTo(-10, -12, 8, 12, 24, -8);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.arc(14, -4, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function shopView(ctx, state) {
  const rects = shopLayout();
  rects.forEach((rect, i) => {
    const item = shopItem(rect.kind, rect.idx);
    const owned = state.owned[rect.kind][rect.idx];
    const equipped = state.gear[rect.kind] === rect.idx;
    const selected = state.shopSel === i;
    card(ctx, rect.x, rect.y, rect.w, rect.h, selected ? '#ffe9b8' : undefined);
    if (selected) {
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 3;
      rr(ctx, rect.x, rect.y, rect.w, rect.h, 12); ctx.stroke();
    }
    shopIcon(ctx, rect.kind, rect.idx, rect.x + 38, rect.y + 26);
    text(ctx, item.name, rect.x + 76, rect.y + 17, 'bold 17px Georgia, serif', INK);
    const detail = rect.kind === 'rod'
      ? 'ROD · power ' + Math.round(item.power * 100) + '%'
      : rect.kind === 'line'
        ? 'LINE · strength ' + Math.round(item.strength * 100) + '%'
        : 'BAIT · ' + (idx0(item) || 'the honest classic');
    text(ctx, detail, rect.x + 76, rect.y + 38, '14px Georgia, serif', INK_SOFT);
    if (equipped) {
      ctx.fillStyle = '#3c7048';
      rr(ctx, rect.x + rect.w - 86, rect.y + 15, 72, 22, 11); ctx.fill();
      text(ctx, 'EQUIPPED', rect.x + rect.w - 50, rect.y + 27, 'bold 12.5px Verdana, sans-serif', '#f2f8e8', 'center');
    } else if (owned) {
      text(ctx, 'owned', rect.x + rect.w - 16, rect.y + 26, 'italic bold 15.5px Georgia, serif', '#3c7048', 'right');
    } else {
      const afford = state.coins >= item.price;
      text(ctx, item.price + '¢', rect.x + rect.w - 16, rect.y + 26,
        'bold 19px Georgia, serif', afford ? ACCENT : '#a89880', 'right');
    }
  });
  const x = PANEL_X + 12, w = PANEL_W - 24;
  const y = 130 + 8 * 57 + 2;
  card(ctx, x, y, w, 50);
  text(ctx, 'Purse: ' + state.coins + ' coins', x + 16, y + 17, 'bold 17.5px Georgia, serif', INK);
  text(ctx, '↑↓ choose · ENTER buy / equip', x + 16, y + 38, '14px Georgia, serif', INK_SOFT);
}
function idx0(item) {
  if (item.rare != null && item.rare > 0) return 'rare fish +' + Math.round(item.rare * 100) + '%';
  return null;
}

function footer(ctx, state) {
  const x = PANEL_X + 12, w = PANEL_W - 24, y = H - 72;
  ctx.fillStyle = 'rgba(30,20,10,0.78)';
  rr(ctx, x, y, w, 60, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(240,220,180,0.35)';
  ctx.lineWidth = 1.4;
  rr(ctx, x, y, w, 60, 12); ctx.stroke();
  text(ctx, RODS[state.gear.rod].name + ' · ' + BAITS[state.gear.bait].name,
    x + 14, y + 19, 'bold 15.5px Georgia, serif', '#f7ead0');
  text(ctx, 'SPACE cast · 1–3 spots · S shop · M mute',
    x + 14, y + 42, '13.5px Verdana, sans-serif', '#d8c49c');
}

export function drawPanel(ctx, state) {
  const p = palette(state.minutes);
  panelWood(ctx, p);
  header(ctx, state);
  if (state.shopOpen) shopView(ctx, state);
  else {
    const y = logView(ctx, state);
    spotGuide(ctx, state, y);
  }
  footer(ctx, state);
}

// ---- HUD ----------------------------------------------------------------
function pill(ctx, x, y, w, h, active) {
  ctx.fillStyle = active ? 'rgba(247,234,208,0.96)' : 'rgba(24,22,48,0.62)';
  rr(ctx, x, y, w, h, h / 2); ctx.fill();
  ctx.strokeStyle = active ? 'rgba(138,95,20,0.8)' : 'rgba(240,230,210,0.45)';
  ctx.lineWidth = 1.6;
  rr(ctx, x, y, w, h, h / 2); ctx.stroke();
}

export function drawHud(ctx, state) {
  // clock + phase
  pill(ctx, 12, 11, 228, 34, false);
  text(ctx, clockText(state.minutes), 30, 29, 'bold 21px Georgia, serif', '#fdf6e2');
  text(ctx, phaseName(state.minutes), 102, 29, 'bold 16.5px Georgia, serif', '#f2d9a8');
  // spot pills (click zones x 252..636, each 128 wide)
  SPOTS.forEach((spot, i) => {
    const x = 252 + i * 128;
    const active = state.spot === i;
    pill(ctx, x, 11, 120, 34, active);
    text(ctx, spot.key + ' ' + spot.name.split(' ')[0], x + 60, 29,
      'bold 17px Georgia, serif', active ? INK : '#fdf6e2', 'center');
  });
  // caught + worth
  pill(ctx, 648, 11, 320, 34, false);
  text(ctx, 'Caught ' + state.caught, 668, 29, 'bold 20px Georgia, serif', '#fdf6e2');
  text(ctx, "Day's worth " + state.dayWorth, 948, 29, 'bold 19px Georgia, serif', '#ffd98a', 'right');

  // line tension
  const showTension = ['waiting', 'nibble', 'bite', 'hooked', 'caught'].includes(state.phase);
  if (showTension) {
    const tension = state.phase === 'hooked' && state.hooked
      ? state.hooked.tension
      : (state.displayTension != null ? state.displayTension : 0.3);
    ctx.fillStyle = 'rgba(24,22,48,0.62)';
    rr(ctx, 12, 52, 300, 42, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(240,230,210,0.4)';
    ctx.lineWidth = 1.4;
    rr(ctx, 12, 52, 300, 42, 12); ctx.stroke();
    text(ctx, 'Line tension', 24, 65, 'bold 14.5px Verdana, sans-serif', '#fdf6e2');
    const bx = 24, bw = 276, by = 76;
    const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    grad.addColorStop(0, '#7fb2d9');
    grad.addColorStop(0.45, '#58b368');
    grad.addColorStop(0.8, '#e8b93e');
    grad.addColorStop(1, '#e03a2a');
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    rr(ctx, bx, by, bw, 11, 5.5); ctx.fill();
    ctx.fillStyle = grad;
    rr(ctx, bx, by, bw * Math.max(0.03, Math.min(1, tension)), 11, 5.5); ctx.fill();
    const mx = bx + Math.max(0, Math.min(1, tension)) * bw;
    ctx.fillStyle = '#fffbe8';
    ctx.beginPath();
    ctx.moveTo(mx - 6, by - 7);
    ctx.lineTo(mx + 6, by - 7);
    ctx.lineTo(mx, by + 1);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(mx - 1.4, by, 2.8, 11);
  }
}

// ---- prompts ------------------------------------------------------------
function banner(ctx, cx, cy, str, font, fg, bg) {
  ctx.font = font;
  const w = ctx.measureText(str).width + 52;
  ctx.fillStyle = 'rgba(24,16,8,0.35)';
  rr(ctx, cx - w / 2, cy - 24 + 3, w, 48, 24); ctx.fill();
  ctx.fillStyle = bg;
  rr(ctx, cx - w / 2, cy - 24, w, 48, 24); ctx.fill();
  ctx.strokeStyle = 'rgba(122,90,48,0.8)';
  ctx.lineWidth = 2;
  rr(ctx, cx - w / 2, cy - 24, w, 48, 24); ctx.stroke();
  text(ctx, str, cx, cy + 1, font, fg, 'center');
}

export function drawPrompts(ctx, state) {
  if (state.screen !== 'play') return;
  const cx = SCENE_W / 2;
  if (state.phase === 'bite') {
    const b = state.bobber;
    // exclamation bubble over the bobber
    const bx = b.x + 44, by = 372;
    ctx.fillStyle = 'rgba(24,16,8,0.3)';
    ctx.beginPath(); ctx.arc(bx, by + 3, 30, 0, Math.PI * 2); ctx.fill();
    const g = ctx.createRadialGradient(bx - 9, by - 11, 4, bx, by, 31);
    g.addColorStop(0, '#ffe9a3');
    g.addColorStop(1, '#f09a2e');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(bx, by, 30, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(bx - 14, by + 24);
    ctx.lineTo(b.x + 6, 442);
    ctx.lineTo(bx + 10, by + 27);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#a86a14';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(bx, by, 30, 0, Math.PI * 2); ctx.stroke();
    text(ctx, '!', bx, by + 2, 'bold 42px Georgia, serif', '#5d3a08', 'center');
    banner(ctx, cx, 672, 'STRIKE! Press SPACE now!', 'bold 25px Georgia, serif', '#fdf6e2', '#a82c1c');
  } else if (state.phase === 'caught' && state.caughtPose) {
    const pose = state.caughtPose;
    const star = pose.species.id === 'koi' || pose.species.id === 'carp' ? '★ ' : '';
    banner(ctx, cx, 82,
      star + pose.species.name + ' · ' + pose.kg.toFixed(1) + ' kg · +' + pose.coins + ' coins',
      'bold 26px Georgia, serif', INK, PAPER_HI);
  } else if (state.phase === 'message' && state.message) {
    banner(ctx, cx, 672, state.message, 'bold 25px Georgia, serif', '#fdf6e2', 'rgba(36,32,64,0.92)');
    if (state.messageSub) {
      text(ctx, state.messageSub, cx, 706, 'italic bold 16.5px Georgia, serif', '#fdf6e2', 'center');
    }
  } else if (state.phase === 'charging') {
    const bx = cx - 170, bw = 340, by = 648;
    ctx.fillStyle = 'rgba(24,22,48,0.68)';
    rr(ctx, bx - 16, by - 34, bw + 32, 66, 16); ctx.fill();
    text(ctx, 'Cast power — release to throw!', cx, by - 16, 'bold 16.5px Georgia, serif', '#fdf6e2', 'center');
    const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    grad.addColorStop(0, '#58b368');
    grad.addColorStop(0.7, '#e8b93e');
    grad.addColorStop(1, '#e03a2a');
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    rr(ctx, bx, by, bw, 16, 8); ctx.fill();
    ctx.fillStyle = grad;
    rr(ctx, bx, by, bw * Math.max(0.03, state.power), 16, 8); ctx.fill();
  } else if (state.phase === 'hooked') {
    banner(ctx, cx, 672, 'HOLD to reel — ease off in the red!',
      'bold 22px Georgia, serif', '#fdf6e2', 'rgba(36,32,64,0.92)');
  } else if (state.phase === 'idle' && !state.shopOpen && state.caught === 0) {
    banner(ctx, cx, 672, 'Hold SPACE to cast', 'bold 23px Georgia, serif', INK, PAPER_HI);
  }
  if (state.paused) {
    ctx.fillStyle = 'rgba(16,14,36,0.55)';
    ctx.fillRect(0, 0, SCENE_W, H);
    banner(ctx, cx, H / 2, 'Paused — press P to resume', 'bold 26px Georgia, serif', INK, PAPER_HI);
  }
}

// ---- overlays -----------------------------------------------------------
export function drawOverlays(ctx, state) {
  const cx = SCENE_W / 2;
  if (state.screen === 'title') {
    ctx.fillStyle = 'rgba(20,16,44,0.30)';
    ctx.fillRect(0, 0, SCENE_W, H);
    text(ctx, 'DUSKLINE', cx, 168, 'bold 92px Georgia, serif', '#fdf6e2', 'center');
    ctx.strokeStyle = 'rgba(255,217,138,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 210, 216); ctx.lineTo(cx + 210, 216); ctx.stroke();
    text(ctx, 'one golden day on the lake', cx, 248, 'italic 27px Georgia, serif', '#ffe9c4', 'center');
    card(ctx, cx - 250, 292, 500, 150);
    const lines = [
      'Hold SPACE to charge a cast, release to throw.',
      'Strike the moment the bobber dives — the !',
      'Reel in the green, ease off in the red.',
      'Keys 1–3 change spot · S opens the tackle shop.',
    ];
    lines.forEach((line, i) => {
      text(ctx, line, cx, 326 + i * 30, '17.5px Georgia, serif', INK, 'center');
    });
    banner(ctx, cx, 512, 'ENTER — fish the day', 'bold 27px Georgia, serif', '#fdf6e2', '#a82c1c');
  } else if (state.screen === 'dayend') {
    // compact card: the moonlit lake stays visible around it
    const w = 452, h = 392, x = cx - w / 2, y = 128;
    ctx.fillStyle = 'rgba(12,10,32,0.34)';
    ctx.fillRect(0, 0, SCENE_W, H);
    card(ctx, x, y, w, h);
    text(ctx, 'Nightfall', cx, y + 52, 'bold 46px Georgia, serif', INK, 'center');
    text(ctx, 'the lake keeps its secrets till dawn', cx, y + 90,
      'italic 17.5px Georgia, serif', INK_SOFT, 'center');
    ctx.strokeStyle = 'rgba(160,124,70,0.6)';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(x + 44, y + 112); ctx.lineTo(x + w - 44, y + 112); ctx.stroke();
    text(ctx, 'Caught ' + state.caught, x + 48, y + 142, 'bold 24px Georgia, serif', INK);
    text(ctx, "Day's worth " + state.dayWorth + ' coins', x + w - 48, y + 142,
      'bold 22px Georgia, serif', GOLD, 'right');
    if (state.best) {
      text(ctx, 'Best of the day', cx, y + 172, 'bold 16px Georgia, serif', INK_SOFT, 'center');
      drawFish(ctx, speciesById(state.best.speciesId), cx, y + 248, 196, -0.06, {});
      text(ctx, state.best.name + ' · ' + state.best.kg.toFixed(1) + ' kg · +' + state.best.coins + ' coins',
        cx, y + 296, 'bold 20px Georgia, serif', INK, 'center');
    }
    banner(ctx, cx, y + h - 44, 'ENTER — fish another dawn',
      'bold 22px Georgia, serif', '#fdf6e2', '#a82c1c');
  }
}
