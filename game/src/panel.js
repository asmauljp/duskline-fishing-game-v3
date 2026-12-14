// Wooden side board (log + tackle shop), HUD strip and overlays.
import { W, H, SCENE_W, PANEL_X, PANEL_W, SPOTS, clockText, phaseName } from './config.js';
import { drawFish } from './fishart.js';
import { speciesById } from './species.js';
import { SHOP_ROWS, shopItem } from './world.js';
import { hashNoise } from './random.js';

const SERIF = 'Georgia, "Times New Roman", serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function woodBoard(ctx, x, y, w, h) {
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, '#6d4a2c');
  g.addColorStop(0.5, '#7d5734');
  g.addColorStop(1, '#5d3e24');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  // vertical planks
  const plankW = w / 4;
  for (let i = 0; i < 4; i++) {
    const px = x + i * plankW;
    ctx.fillStyle = 'rgba(255,220,170,' + (0.03 + hashNoise(i * 7) * 0.05) + ')';
    ctx.fillRect(px, y, plankW, h);
    ctx.fillStyle = 'rgba(30,18,10,0.65)';
    ctx.fillRect(px, y, 2.4, h);
    ctx.fillStyle = 'rgba(255,225,180,0.16)';
    ctx.fillRect(px + 2.4, y, 1.6, h);
    // grain
    ctx.strokeStyle = 'rgba(52,32,18,0.4)';
    ctx.lineWidth = 1.1;
    for (let gl = 0; gl < 7; gl++) {
      const gx = px + 7 + gl * (plankW / 7.4);
      ctx.beginPath();
      ctx.moveTo(gx, y);
      for (let yy = 0; yy <= h; yy += 46) {
        ctx.lineTo(gx + Math.sin(yy * 0.02 + i * 3 + gl * 1.7) * 2.6, y + yy);
      }
      ctx.stroke();
    }
    // knots
    for (let k = 0; k < 2; k++) {
      const kx = px + plankW * (0.3 + hashNoise(i * 13 + k * 7) * 0.45);
      const ky = y + h * (0.16 + hashNoise(i * 17 + k * 11) * 0.7);
      ctx.strokeStyle = 'rgba(46,28,15,0.7)';
      for (let ring = 3; ring >= 1; ring--) {
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(kx, ky, ring * 3.1, ring * 4.4, 0.2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#3c2716';
      ctx.beginPath(); ctx.ellipse(kx, ky, 2.4, 3.4, 0.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  // frame + nails
  ctx.strokeStyle = '#3e2817';
  ctx.lineWidth = 7;
  ctx.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7);
  ctx.strokeStyle = 'rgba(255,222,175,0.28)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(x + 9, y + 9, w - 18, h - 18);
  ctx.fillStyle = '#2c2c30';
  for (const [nx, ny] of [[16, 16], [w - 16, 16], [16, h - 16], [w - 16, h - 16], [w / 2, 16], [w / 2, h - 16]]) {
    ctx.beginPath(); ctx.arc(x + nx, y + ny, 4.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.arc(x + nx - 1.3, y + ny - 1.3, 1.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2c2c30';
  }
}

function carvedText(ctx, text, x, y, font, fill) {
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255,226,180,0.4)';
  ctx.fillText(text, x, y + 2);
  ctx.fillStyle = 'rgba(28,16,8,0.85)';
  ctx.fillText(text, x, y - 1.4);
  ctx.fillStyle = fill || '#f7e3bc';
  ctx.fillText(text, x, y);
}

function coinIcon(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.15, x, y, r);
  g.addColorStop(0, '#ffeeb0');
  g.addColorStop(0.7, '#f2c33c');
  g.addColorStop(1, '#c98f16');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#9a6c0e';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(x, y, r - 1, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r * 0.62, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#9a6c0e';
  ctx.font = '900 ' + Math.round(r * 1.05) + 'px ' + SERIF;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('c', x, y + 0.5);
}

export function drawPanel(ctx, state) {
  woodBoard(ctx, PANEL_X, 0, PANEL_W, H);
  const cx = PANEL_X + PANEL_W / 2;
  carvedText(ctx, 'DUSKLINE', cx, 42, '900 37px ' + SERIF, '#ffe9bb');
  ctx.fillStyle = 'rgba(247,227,188,0.75)';
  ctx.font = 'italic 14.5px ' + SERIF;
  ctx.textAlign = 'center';
  ctx.fillText('— one day on the lake —', cx, 70);

  // tabs
  const tabs = [{ label: "TODAY'S LOG", active: !state.shopOpen }, { label: 'TACKLE SHOP', active: state.shopOpen }];
  tabs.forEach((tab, i) => {
    const tx = PANEL_X + 18 + i * 136, ty = 88, tw = 128, th = 34;
    roundRect(ctx, tx, ty, tw, th, 7);
    const g = ctx.createLinearGradient(0, ty, 0, ty + th);
    if (tab.active) { g.addColorStop(0, '#a8743f'); g.addColorStop(1, '#8a5c30'); }
    else { g.addColorStop(0, 'rgba(70,46,26,0.85)'); g.addColorStop(1, 'rgba(56,36,20,0.85)'); }
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = tab.active ? '#e8c98a' : 'rgba(40,24,12,0.8)';
    ctx.lineWidth = tab.active ? 2.2 : 1.4;
    ctx.stroke();
    ctx.fillStyle = tab.active ? '#fff3d6' : 'rgba(240,220,190,0.62)';
    ctx.font = '900 14.5px ' + SERIF;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tab.label, tx + tw / 2, ty + th / 2 + 0.5);
  });

  if (state.shopOpen) drawShop(ctx, state);
  else drawLog(ctx, state);

  // day's worth plaque
  const py = 612;
  roundRect(ctx, PANEL_X + 20, py, PANEL_W - 40, 84, 10);
  const pg = ctx.createLinearGradient(0, py, 0, py + 84);
  pg.addColorStop(0, '#8a5c30');
  pg.addColorStop(0.5, '#75502a');
  pg.addColorStop(1, '#5f3f20');
  ctx.fillStyle = pg;
  ctx.fill();
  ctx.strokeStyle = '#e8c98a';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(40,24,12,0.6)';
  ctx.lineWidth = 1.2;
  roundRect(ctx, PANEL_X + 27, py + 7, PANEL_W - 54, 70, 7);
  ctx.stroke();
  carvedText(ctx, "DAY'S WORTH", cx, py + 24, '900 16px ' + SERIF, '#f7e3bc');
  coinIcon(ctx, cx - 58, py + 56, 15);
  carvedText(ctx, String(state.dayWorth), cx + 12, py + 57, '900 40px ' + SERIF, '#ffd94d');
}

function drawLog(ctx, state) {
  const x = PANEL_X + 18, w = PANEL_W - 36;
  if (state.log.length === 0) {
    ctx.fillStyle = 'rgba(247,227,188,0.8)';
    ctx.font = 'italic 16px ' + SERIF;
    ctx.textAlign = 'center';
    ctx.fillText('No catches yet.', PANEL_X + PANEL_W / 2, 210);
    ctx.fillText('The lake is waiting…', PANEL_X + PANEL_W / 2, 238);
    drawFish(ctx, speciesById('koi'), PANEL_X + PANEL_W / 2, 330, 150, -0.12, { alpha: 0.5, seed: 3 });
    return;
  }
  const rows = state.log.slice(-8);
  rows.forEach((entry, i) => {
    const y = 134 + i * 58;
    const isLast = i === rows.length - 1;
    roundRect(ctx, x, y, w, 51, 8);
    ctx.fillStyle = isLast ? 'rgba(255,214,140,0.30)' : 'rgba(43,27,15,0.42)';
    ctx.fill();
    ctx.strokeStyle = isLast ? 'rgba(255,220,150,0.85)' : 'rgba(255,222,175,0.20)';
    ctx.lineWidth = isLast ? 2 : 1.2;
    ctx.stroke();
    // species icon on a pale disc
    ctx.fillStyle = 'rgba(250,242,222,0.92)';
    ctx.beginPath(); ctx.arc(x + 30, y + 25.5, 21, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(90,60,35,0.5)';
    ctx.stroke();
    drawFish(ctx, speciesById(entry.speciesId), x + 30, y + 25.5, entry.speciesId === 'boot' || entry.speciesId === 'can' ? 30 : 40, -0.06, { seed: i + 2 });
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff3d6';
    ctx.font = '900 17px ' + SERIF;
    ctx.fillText(entry.name, x + 60, y + 17);
    ctx.fillStyle = 'rgba(247,227,188,0.85)';
    ctx.font = '15px ' + SERIF;
    ctx.fillText(entry.kg.toFixed(1) + ' kg', x + 60, y + 38);
    coinIcon(ctx, x + w - 52, y + 25.5, 10.5);
    ctx.fillStyle = '#ffd94d';
    ctx.font = '900 19px ' + SERIF;
    ctx.textAlign = 'right';
    ctx.fillText(String(entry.coins), x + w - 12, y + 26);
  });
  // Fill the board below the rows: equipped gear + best catch so far.
  const gy = 134 + rows.length * 58 + 6;
  if (gy < 556) {
    roundRect(ctx, x, gy, w, Math.min(112, 600 - gy), 8);
    ctx.fillStyle = 'rgba(43,27,15,0.42)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,222,175,0.20)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(247,227,188,0.7)';
    ctx.font = '900 11px ' + SERIF;
    ctx.fillText('ON THE LINE', x + 14, gy + 17);
    ctx.fillStyle = '#fff3d6';
    ctx.font = '700 15.5px ' + SERIF;
    const gearNames = [shopItem('rod', state.gear.rod).name.replace(' Rod', ''),
      shopItem('line', state.gear.line).name.replace(' Line', ''),
      shopItem('bait', state.gear.bait).name];
    ctx.fillText(gearNames.join('  ·  '), x + 14, gy + 40);
    if (state.best) {
      ctx.fillStyle = 'rgba(247,227,188,0.85)';
      ctx.font = 'italic 700 15px ' + SERIF;
      ctx.fillText('Best: ' + state.best.name + ' ' + state.best.kg.toFixed(1) + ' kg', x + 14, gy + 68);
      drawFish(ctx, speciesById(state.best.speciesId), x + w - 44, gy + 66, 62, -0.06, { seed: 5 });
    }
  }
}

export function shopRowRects() {
  return SHOP_ROWS.map((row, i) => ({
    ...row, x: PANEL_X + 16, y: 158 + i * 55, w: PANEL_W - 32, h: 49,
  }));
}

const SHOP_BLURB = {
  rod: ['A trusty starter', 'Longer, surer casts', 'Casts to the far shore'],
  line: ['Soft and stretchy', 'Holds through surges'],
  bait: ['Honest and wriggly', 'Glows for night fish', 'Tempts the rarest'],
};
const SHOP_LABEL = { rod: 'ROD', line: 'LINE', bait: 'BAIT' };

function drawShop(ctx, state) {
  const cx = PANEL_X + PANEL_W / 2;
  coinIcon(ctx, cx - 46, 141, 12);
  carvedText(ctx, state.coins + ' coins', cx + 16, 142, '900 20px ' + SERIF, '#ffd94d');
  for (const rect of shopRowRects()) {
    const item = shopItem(rect.kind, rect.idx);
    const owned = state.owned[rect.kind][rect.idx];
    const equipped = state.gear[rect.kind] === rect.idx;
    const selected = SHOP_ROWS[state.shopSel] === SHOP_ROWS[shopRowRects().indexOf(rect)];
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fillStyle = equipped ? 'rgba(255,214,140,0.32)' : 'rgba(43,27,15,0.45)';
    ctx.fill();
    ctx.strokeStyle = equipped ? '#ffd98f' : 'rgba(255,222,175,0.22)';
    ctx.lineWidth = equipped ? 2.2 : 1.2;
    ctx.stroke();
    // icon
    ctx.save();
    ctx.translate(rect.x + 27, rect.y + rect.h / 2);
    if (rect.kind === 'rod') {
      ctx.strokeStyle = item.color;
      ctx.lineWidth = 4.4;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-15, 13); ctx.quadraticCurveTo(2, -4, 17, -15); ctx.stroke();
      ctx.strokeStyle = 'rgba(245,248,255,0.9)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(17, -15); ctx.lineTo(13, 8); ctx.stroke();
      ctx.fillStyle = '#d93a2b';
      ctx.beginPath(); ctx.arc(13, 10, 3.6, 0, Math.PI * 2); ctx.fill();
    } else if (rect.kind === 'line') {
      ctx.strokeStyle = rect.idx === 0 ? '#e8dcc0' : '#7fd4c1';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(9, 9); ctx.quadraticCurveTo(18, 14, 15, 19); ctx.stroke();
    } else {
      ctx.fillStyle = item.color;
      ctx.beginPath(); ctx.ellipse(0, 2, 15, 7.5, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.ellipse(-5, -2, 6, 2.6, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d9d9d9';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(11, 8, 6, Math.PI * 0.8, Math.PI * 2.1); ctx.stroke();
    }
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(247,227,188,0.65)';
    ctx.font = '900 10.5px ' + SERIF;
    ctx.fillText(SHOP_LABEL[rect.kind] + ' · TIER ' + (rect.idx + 1), rect.x + 54, rect.y + 11);
    ctx.fillStyle = '#fff3d6';
    ctx.font = '900 16.5px ' + SERIF;
    ctx.fillText(item.name, rect.x + 54, rect.y + 27);
    ctx.fillStyle = 'rgba(247,227,188,0.78)';
    ctx.font = 'italic 12.5px ' + SERIF;
    ctx.fillText(SHOP_BLURB[rect.kind][rect.idx], rect.x + 54, rect.y + 42);
    ctx.textAlign = 'right';
    if (equipped) {
      ctx.fillStyle = '#b8e986';
      ctx.font = '900 13px ' + SERIF;
      ctx.fillText('✓ IN USE', rect.x + rect.w - 11, rect.y + 25);
    } else if (owned) {
      ctx.fillStyle = '#ffe9bb';
      ctx.font = '900 13px ' + SERIF;
      ctx.fillText('OWNED', rect.x + rect.w - 11, rect.y + 25);
    } else {
      coinIcon(ctx, rect.x + rect.w - 58, rect.y + 25, 10);
      ctx.fillStyle = state.coins >= item.price ? '#ffd94d' : 'rgba(255,160,140,0.9)';
      ctx.font = '900 19px ' + SERIF;
      ctx.fillText(String(item.price), rect.x + rect.w - 11, rect.y + 26);
    }
    void selected;
  }
}

// --- HUD -------------------------------------------------------------------
export function drawHud(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, 54);
  g.addColorStop(0, 'rgba(16,14,34,0.78)');
  g.addColorStop(1, 'rgba(16,14,34,0.42)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SCENE_W, 54);
  ctx.fillStyle = 'rgba(255,214,150,0.5)';
  ctx.fillRect(0, 54, SCENE_W, 1.6);
  ctx.textBaseline = 'middle';
  // clock + phase
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff3d6';
  ctx.font = '900 27px ' + SERIF;
  ctx.fillText(clockText(state.minutes), 20, 28);
  ctx.fillStyle = '#ffd98f';
  ctx.font = 'italic 700 17px ' + SERIF;
  ctx.fillText(phaseName(state.minutes), 130, 29);
  // day progress arc, clear of the clock digits
  const dayT = (state.minutes - 360) / 840;
  ctx.strokeStyle = 'rgba(255,240,210,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(112, 27, 10, Math.PI * 0.75, Math.PI * 2.25); ctx.stroke();
  ctx.strokeStyle = '#ffb84d';
  ctx.beginPath(); ctx.arc(112, 27, 10, Math.PI * 0.75, Math.PI * 0.75 + dayT * Math.PI * 1.5); ctx.stroke();
  // spot pills
  SPOTS.forEach((spot, i) => {
    const x = 252 + i * 128, y = 11, w = 120, h = 32;
    roundRect(ctx, x, y, w, h, 16);
    const active = state.spot === i;
    ctx.fillStyle = active ? 'rgba(255,184,77,0.92)' : 'rgba(30,34,58,0.66)';
    ctx.fill();
    ctx.strokeStyle = active ? '#ffe9bb' : 'rgba(255,240,210,0.4)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = active ? '#4a2c10' : 'rgba(255,243,214,0.88)';
    ctx.font = '900 14.5px ' + SERIF;
    ctx.textAlign = 'center';
    ctx.fillText(spot.key + ' ' + spot.name, x + w / 2, y + h / 2 + 0.5);
  });
  // caught + coins
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff3d6';
  ctx.font = '900 20px ' + SERIF;
  ctx.fillText('Caught ' + state.caught, 648, 28);
  coinIcon(ctx, 762, 27, 12);
  ctx.fillStyle = '#ffd94d';
  ctx.font = '900 22px ' + SERIF;
  ctx.fillText(String(state.coins), 790, 28);
  // tension gauge
  const tension = state.hooked ? state.hooked.tension
    : (state.displayTension == null ? 0.16 : state.displayTension);
  const gx = 846, gy = 22, gw = 118, gh = 15;
  ctx.fillStyle = 'rgba(255,243,214,0.9)';
  ctx.font = '900 10.5px ' + SERIF;
  ctx.textAlign = 'left';
  ctx.fillText('LINE TENSION', gx, gy - 12);
  roundRect(ctx, gx, gy + 3, gw, gh, 7);
  ctx.fillStyle = 'rgba(10,12,26,0.8)';
  ctx.fill();
  // zones: slack / green / danger
  const zones = [[0, 0.3, '#5b7fa6'], [0.3, 0.78, '#57b95e'], [0.78, 1, '#d9534a']];
  for (const [z0, z1, col] of zones) {
    ctx.fillStyle = col;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(gx + 2 + z0 * (gw - 4), gy + 5, (z1 - z0) * (gw - 4), gh - 4);
    ctx.globalAlpha = 1;
  }
  const tx = gx + 2 + Math.min(1, tension) * (gw - 4);
  ctx.fillStyle = tension > 0.92 ? '#ff5a4a' : '#ffffff';
  ctx.beginPath();
  ctx.moveTo(tx, gy + 2);
  ctx.lineTo(tx - 5, gy - 4);
  ctx.lineTo(tx + 5, gy - 4);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(tx - 1.6, gy + 3, 3.2, gh);
  ctx.strokeStyle = 'rgba(255,240,210,0.55)';
  ctx.lineWidth = 1.4;
  roundRect(ctx, gx, gy + 3, gw, gh, 7);
  ctx.stroke();
}

// --- prompts, meters, overlays ---------------------------------------------
export function drawPrompts(ctx, state) {
  ctx.textBaseline = 'middle';
  let prompt = '';
  if (state.screen === 'play' && !state.shopOpen && !state.paused) {
    if (state.phase === 'idle') prompt = 'Hold SPACE or mouse to charge your cast · 1/2/3 spot · S shop';
    else if (state.phase === 'charging') prompt = 'Release to cast!';
    else if (state.phase === 'waiting') prompt = 'Watch the bobber…';
    else if (state.phase === 'nibble') prompt = 'A nibble — don\'t strike yet…';
    else if (state.phase === 'bite') prompt = 'STRIKE! Press SPACE!';
    else if (state.phase === 'hooked') prompt = 'Hold to reel · keep tension in the green!';
    else if (state.phase === 'caught') prompt = '';
    else if (state.phase === 'message') prompt = '';
  }
  if (prompt) {
    ctx.font = '700 17px ' + SERIF;
    const w = ctx.measureText(prompt).width + 44;
    const x = SCENE_W / 2 - w / 2, y = H - 52;
    roundRect(ctx, x, y, w, 36, 18);
    ctx.fillStyle = state.phase === 'bite' ? 'rgba(150,52,20,0.88)' : 'rgba(16,16,36,0.72)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,222,175,0.55)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#fff3d6';
    ctx.textAlign = 'center';
    ctx.fillText(prompt, SCENE_W / 2, y + 19);
  }
  // cast power meter
  if (state.phase === 'charging') {
    const x = 330, y = 560, w = 320, h = 24;
    ctx.fillStyle = 'rgba(16,16,36,0.78)';
    roundRect(ctx, x - 12, y - 34, w + 24, 72, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,222,175,0.6)';
    ctx.stroke();
    ctx.fillStyle = '#fff3d6';
    ctx.font = '900 15px ' + SERIF;
    ctx.textAlign = 'left';
    ctx.fillText('CAST POWER', x, y - 18);
    roundRect(ctx, x, y, w, h, 9);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fill();
    const pg = ctx.createLinearGradient(x, 0, x + w, 0);
    pg.addColorStop(0, '#57b95e');
    pg.addColorStop(0.65, '#ffd94d');
    pg.addColorStop(1, '#ff7a3d');
    ctx.fillStyle = pg;
    roundRect(ctx, x + 2, y + 2, Math.max(8, (w - 4) * state.power), h - 4, 7);
    ctx.fill();
  }
  // reel progress
  if (state.phase === 'hooked' && state.hooked) {
    const x = 330, y = 612, w = 320, h = 17;
    ctx.font = '900 14px ' + SERIF;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff3d6';
    ctx.fillText('REELING IN', x, y - 13);
    roundRect(ctx, x, y, w, h, 8);
    ctx.fillStyle = 'rgba(10,12,26,0.75)';
    ctx.fill();
    ctx.fillStyle = '#7fd4c1';
    roundRect(ctx, x + 2, y + 2, Math.max(6, (w - 4) * state.hooked.progress), h - 4, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,210,0.6)';
    roundRect(ctx, x, y, w, h, 8);
    ctx.stroke();
  }
  // catch pop
  if (state.phase === 'caught' && state.caughtPose) {
    const p = state.caughtPose;
    const pop = Math.min(1, state.phaseT * 3.2);
    const scale = 0.7 + 0.3 * (1 - Math.pow(1 - pop, 3));
    ctx.save();
    ctx.translate(618, 128);
    ctx.scale(scale, scale);
    ctx.textAlign = 'center';
    ctx.font = '900 44px ' + SERIF;
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(60,32,12,0.9)';
    const title = p.species.name + '!';
    ctx.strokeText(title, 0, 0);
    const tg = ctx.createLinearGradient(0, -26, 0, 16);
    tg.addColorStop(0, '#fff7da');
    tg.addColorStop(1, '#ffb84d');
    ctx.fillStyle = tg;
    ctx.fillText(title, 0, 0);
    ctx.font = '900 24px ' + SERIF;
    ctx.lineWidth = 6;
    const sub = p.kg.toFixed(1) + ' kg  ·  +' + p.coins + ' coins';
    ctx.strokeText(sub, 0, 40);
    ctx.fillStyle = '#fff3d6';
    ctx.fillText(sub, 0, 40);
    ctx.restore();
  }
  // message
  if (state.phase === 'message' && state.message) {
    ctx.textAlign = 'center';
    ctx.font = '900 40px ' + SERIF;
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(40,24,40,0.9)';
    ctx.strokeText(state.message, SCENE_W / 2, 150);
    ctx.fillStyle = '#ffe9bb';
    ctx.fillText(state.message, SCENE_W / 2, 150);
    if (state.messageSub) {
      ctx.font = 'italic 700 19px ' + SERIF;
      ctx.lineWidth = 5;
      ctx.strokeText(state.messageSub, SCENE_W / 2, 188);
      ctx.fillStyle = '#fff3d6';
      ctx.fillText(state.messageSub, SCENE_W / 2, 188);
    }
  }
  if (state.muted) {
    ctx.fillStyle = 'rgba(255,243,214,0.85)';
    ctx.font = '700 14px ' + SERIF;
    ctx.textAlign = 'left';
    ctx.fillText('muted (M)', 20, H - 24);
  }
}

export function drawOverlays(ctx, state) {
  ctx.textBaseline = 'middle';
  if (state.screen === 'title') {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(20,16,44,0.34)');
    g.addColorStop(0.6, 'rgba(20,16,44,0.08)');
    g.addColorStop(1, 'rgba(20,16,44,0.42)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, SCENE_W, H);
    ctx.textAlign = 'center';
    ctx.font = '900 96px ' + SERIF;
    ctx.lineWidth = 14;
    ctx.strokeStyle = 'rgba(52,28,10,0.92)';
    ctx.strokeText('DUSKLINE', SCENE_W / 2, 168);
    const tg = ctx.createLinearGradient(0, 116, 0, 214);
    tg.addColorStop(0, '#fff7da');
    tg.addColorStop(0.55, '#ffd98f');
    tg.addColorStop(1, '#ff9a3d');
    ctx.fillStyle = tg;
    ctx.fillText('DUSKLINE', SCENE_W / 2, 168);
    ctx.font = 'italic 700 25px ' + SERIF;
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(40,24,40,0.85)';
    ctx.strokeText('one golden day on the lake', SCENE_W / 2, 232);
    ctx.fillStyle = '#fff3d6';
    ctx.fillText('one golden day on the lake', SCENE_W / 2, 232);
    const lines = [
      'Hold SPACE to charge · release to cast',
      'Strike on the big dip — then reel, keeping tension green',
      '1/2/3 change spot · S tackle shop · P pause · M mute',
    ];
    ctx.font = '700 19px ' + SERIF;
    lines.forEach((line, i) => {
      ctx.lineWidth = 5;
      ctx.strokeText(line, SCENE_W / 2, 548 + i * 32);
      ctx.fillStyle = '#fff3d6';
      ctx.fillText(line, SCENE_W / 2, 548 + i * 32);
    });
    const pulse = 0.72 + 0.28 * Math.sin(state.t * 3.4);
    ctx.globalAlpha = pulse;
    ctx.font = '900 27px ' + SERIF;
    ctx.lineWidth = 7;
    ctx.strokeText('Press ENTER to cast off', SCENE_W / 2, 668);
    ctx.fillStyle = '#ffd94d';
    ctx.fillText('Press ENTER to cast off', SCENE_W / 2, 668);
    ctx.globalAlpha = 1;
  }
  if (state.screen === 'dayend') {
    ctx.fillStyle = 'rgba(10,12,32,0.38)';
    ctx.fillRect(0, 0, SCENE_W, H);
    const w = 440, h = 262, x = SCENE_W / 2 - w / 2, y = 196;
    roundRect(ctx, x, y, w, h, 16);
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, 'rgba(66,44,26,0.96)');
    g.addColorStop(1, 'rgba(44,29,17,0.96)');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#e8c98a';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    carvedText(ctx, 'DAY 1 — DUSK FALLS', SCENE_W / 2, y + 42, '900 30px ' + SERIF, '#ffe9bb');
    ctx.strokeStyle = 'rgba(255,222,175,0.4)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x + 44, y + 70); ctx.lineTo(x + w - 44, y + 70); ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3d6';
    ctx.font = '700 23px ' + SERIF;
    const best = state.best ? state.best.name + ' ' + state.best.kg.toFixed(1) + ' kg' : '—';
    ctx.fillText(state.caught + ' fish  ·  worth ' + state.dayWorth + ' coins', SCENE_W / 2, y + 108);
    ctx.font = '700 21px ' + SERIF;
    ctx.fillText('best catch: ' + best, SCENE_W / 2, y + 146);
    if (state.best) {
      drawFish(ctx, speciesById(state.best.speciesId), SCENE_W / 2, y + 188, 104, -0.08, { seed: 6 });
    }
    ctx.fillStyle = '#ffd94d';
    ctx.font = '900 19px ' + SERIF;
    ctx.fillText('Press ENTER for another day', SCENE_W / 2, y + h - 24);
  }
  if (state.paused && state.screen === 'play') {
    ctx.fillStyle = 'rgba(12,12,32,0.5)';
    ctx.fillRect(0, 0, SCENE_W, H);
    ctx.textAlign = 'center';
    ctx.font = '900 54px ' + SERIF;
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(40,24,40,0.9)';
    ctx.strokeText('PAUSED', SCENE_W / 2, 320);
    ctx.fillStyle = '#ffe9bb';
    ctx.fillText('PAUSED', SCENE_W / 2, 320);
    ctx.font = '700 19px ' + SERIF;
    ctx.fillText('P or Esc to keep fishing', SCENE_W / 2, 368);
  }
  void W;
}
