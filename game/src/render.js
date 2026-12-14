// Scene renderer: layered sky, mountains, forest, water, dock and angler.
// The cover frame is the product — every band of the frame carries detail.
import { SCENE_W, H, SURFACE_Y, DOCK_Y, SPOTS, RODS, BAITS } from './config.js';
import { drawFish, mouthPos } from './fishart.js';
import { speciesById } from './species.js';
import { hashNoise } from './random.js';

// --- palette keyframes across the day -------------------------------------
const KEYS = [
  { h: 6.0, sky: ['#3d4a7a', '#c96f7e', '#f7b267'], sun: '#ffd9a0', water: ['#7e6a8a', '#2e3a5c'], mtn: ['#8d7fa8', '#5d5480', '#3c3a5e'], glow: 0.55 },
  { h: 7.5, sky: ['#5f87b8', '#d99a8a', '#ffd9a3'], sun: '#ffe7b8', water: ['#6d87a0', '#2c4a63'], mtn: ['#93a3bd', '#647696', '#42506e'], glow: 0.45 },
  { h: 10.0, sky: ['#3f7fc4', '#7db8dd', '#cfeaf2'], sun: '#fff3cf', water: ['#4d93b5', '#1f5673'], mtn: ['#8fb0c4', '#5f86a3', '#3d5f7d'], glow: 0.3 },
  { h: 13.0, sky: ['#3574bd', '#74b4de', '#d8f0f4'], sun: '#fff7da', water: ['#4390b4', '#1b506e'], mtn: ['#8dafc6', '#5c85a4', '#3a5d7c'], glow: 0.28 },
  { h: 16.0, sky: ['#4a76b0', '#93b4c9', '#f2ddae'], sun: '#ffedb5', water: ['#4d84a3', '#214e66'], mtn: ['#8d9fb8', '#5f7694', '#3f5470'], glow: 0.38 },
  { h: 17.8, sky: ['#56549c', '#d9825f', '#ffc46b'], sun: '#ffd27a', water: ['#7d6a86', '#2b3f5e'], mtn: ['#9a7fa5', '#67597f', '#403a5c'], glow: 0.7 },
  { h: 18.7, sky: ['#463a78', '#c95f4e', '#ffab4a'], sun: '#ffb84d', water: ['#8a5f6d', '#26365a'], mtn: ['#8d6d94', '#5d4c72', '#38304f'], glow: 0.9 },
  { h: 19.4, sky: ['#2c2c5c', '#7a4a6e', '#e07a4a'], sun: '#ff9a3d', water: ['#5c4a6e', '#1d2c4e'], mtn: ['#6d5a84', '#463c60', '#2a2745'], glow: 0.65 },
  { h: 20.0, sky: ['#101736', '#26305e', '#4a4470'], sun: '#f4ecd8', water: ['#2c3a63', '#101d3d'], mtn: ['#3d4470', '#2a2f52', '#1a1e38'], glow: 0.25 },
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function lerpColor(a, b, t) {
  const ca = hexRgb(a), cb = hexRgb(b);
  return 'rgb(' + ca.map((v, i) => Math.round(v + (cb[i] - v) * t)).join(',') + ')';
}
export function palette(minutes) {
  const h = minutes / 60;
  let i = 0;
  while (i < KEYS.length - 2 && h > KEYS[i + 1].h) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const t = Math.max(0, Math.min(1, (h - a.h) / (b.h - a.h)));
  return {
    sky: a.sky.map((c, j) => lerpColor(c, b.sky[j], t)),
    sun: lerpColor(a.sun, b.sun, t),
    water: a.water.map((c, j) => lerpColor(c, b.water[j], t)),
    mtn: a.mtn.map((c, j) => lerpColor(c, b.mtn[j], t)),
    glow: a.glow + (b.glow - a.glow) * t,
    hour: h,
    night: Math.max(0, Math.min(1, (h - 19.2) / 0.7)),
    dusk: Math.max(0, 1 - Math.abs(h - 18.6) / 1.6),
  };
}

function sunPos(pal) {
  const t = Math.max(0, Math.min(1, (pal.hour - 6) / 14));
  const x = 130 + t * 700;
  const y = 392 - Math.sin(t * Math.PI) * 300;
  return { x, y, t };
}

// --- sky -------------------------------------------------------------------
function drawSky(ctx, state, pal) {
  const g = ctx.createLinearGradient(0, 0, 0, SURFACE_Y + 10);
  g.addColorStop(0, pal.sky[0]);
  g.addColorStop(0.55, pal.sky[1]);
  g.addColorStop(1, pal.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SCENE_W, SURFACE_Y + 10);
  // stars fade in at night
  if (pal.night > 0.03) {
    for (const s of state.decor.stars) {
      const tw = 0.55 + 0.45 * Math.sin(state.t * 2 + s.tw);
      ctx.globalAlpha = pal.night * tw;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  const sun = sunPos(pal);
  if (pal.hour < 19.75) {
    // radial glow + halo rings + disc
    const glowR = 240 + pal.glow * 180;
    const rg = ctx.createRadialGradient(sun.x, sun.y, 8, sun.x, sun.y, glowR);
    rg.addColorStop(0, 'rgba(255,214,140,' + (0.55 * pal.glow + 0.18) + ')');
    rg.addColorStop(0.35, 'rgba(255,170,90,' + 0.28 * pal.glow + ')');
    rg.addColorStop(1, 'rgba(255,150,80,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(sun.x - glowR, sun.y - glowR, glowR * 2, glowR * 2);
    // soft rays
    ctx.save();
    ctx.translate(sun.x, sun.y);
    ctx.globalAlpha = 0.05 + pal.glow * 0.07;
    ctx.fillStyle = '#ffe9bb';
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.35;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a - 0.045) * 430, Math.sin(a - 0.045) * 430);
      ctx.lineTo(Math.cos(a + 0.045) * 430, Math.sin(a + 0.045) * 430);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    const disc = ctx.createRadialGradient(sun.x - 8, sun.y - 8, 4, sun.x, sun.y, 40);
    disc.addColorStop(0, '#fffbe8');
    disc.addColorStop(0.7, pal.sun);
    disc.addColorStop(1, 'rgba(255,170,80,0.9)');
    ctx.fillStyle = disc;
    ctx.beginPath(); ctx.arc(sun.x, sun.y, 38, 0, Math.PI * 2); ctx.fill();
  } else {
    // moon with craters + glow
    const mx = 790, my = 108;
    const rg = ctx.createRadialGradient(mx, my, 10, mx, my, 190);
    rg.addColorStop(0, 'rgba(220,230,255,0.4)');
    rg.addColorStop(1, 'rgba(220,230,255,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(mx - 190, my - 190, 380, 380);
    ctx.fillStyle = '#f2ecd9';
    ctx.beginPath(); ctx.arc(mx, my, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(190,185,165,0.55)';
    for (const [cx, cy, cr] of [[-11, -7, 7], [9, 4, 5.5], [-3, 13, 4.5], [14, -13, 4]]) {
      ctx.beginPath(); ctx.arc(mx + cx, my + cy, cr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(mx, my, 36, 0, Math.PI * 2); ctx.stroke();
  }
  drawClouds(ctx, state, pal);
  // birds
  ctx.strokeStyle = 'rgba(35,30,55,' + (0.75 - pal.night * 0.55) + ')';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (const b of state.decor.birds) {
    const x = ((b.x + state.t * b.v) % 1060) - 40;
    const y = b.y + Math.sin(state.t * 0.9 + b.ph) * 7;
    const flap = Math.sin(state.t * 7 + b.ph) * 5 * b.s;
    ctx.beginPath();
    ctx.moveTo(x - 11 * b.s, y + flap);
    ctx.quadraticCurveTo(x - 4 * b.s, y - 4 * b.s, x, y);
    ctx.quadraticCurveTo(x + 4 * b.s, y - 4 * b.s, x + 11 * b.s, y + flap);
    ctx.stroke();
  }
}

function drawClouds(ctx, state, pal) {
  for (const c of state.decor.clouds) {
    const x = ((c.x + state.t * c.v) % 1180) - 100;
    const y = c.y * 0.82;
    const s = c.s * 0.62;
    // shaded base, lit top: stacked puffs, never a single ellipse
    for (let layer = 0; layer < 2; layer++) {
      for (let i = 0; i < c.puffs; i++) {
        const px = x + (i - c.puffs / 2) * 34 * s + (hashNoise(c.seed + i) - 0.5) * 16 * s;
        const py = y + Math.sin(i * 1.7 + c.seed) * 7 * s + layer * 8 * s;
        const r = (26 + hashNoise(c.seed + i * 3.1) * 20) * s * (1 - Math.abs(i - c.puffs / 2) / (c.puffs * 1.5));
        const g = ctx.createRadialGradient(px, py - r * 0.3, r * 0.15, px, py, r * 1.25);
        if (layer === 0) {
          g.addColorStop(0, 'rgba(90,70,110,' + (0.26 + pal.dusk * 0.16) + ')');
          g.addColorStop(1, 'rgba(90,70,110,0)');
        } else {
          const warm = pal.dusk > 0.35 || pal.hour < 8;
          const nightDim = 1 - pal.night * 0.55;
          g.addColorStop(0, warm ? 'rgba(255,205,170,' + 0.72 * nightDim + ')' : 'rgba(255,255,255,' + 0.8 * nightDim + ')');
          g.addColorStop(0.7, warm ? 'rgba(248,180,160,' + 0.42 * nightDim + ')' : 'rgba(240,248,255,' + 0.48 * nightDim + ')');
          g.addColorStop(1, 'rgba(255,255,255,0)');
        }
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(px, py, r * 1.45, r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
}

// --- land ------------------------------------------------------------------
function mountainLayer(ctx, baseY, amp, color, seed, snow) {
  ctx.beginPath();
  ctx.moveTo(-20, SURFACE_Y + 6);
  let x = -20;
  let i = 0;
  const peaks = [];
  while (x < SCENE_W + 40) {
    const w = 110 + hashNoise(seed + i * 1.7) * 170;
    const peakY = baseY - amp * (0.45 + hashNoise(seed + i * 2.9) * 0.75);
    peaks.push({ x: x + w / 2, y: peakY, w });
    // jagged ridge: shoulder points break the perfect triangle silhouette
    ctx.lineTo(x + w * 0.22, peakY + amp * (0.22 + hashNoise(seed + i * 5.3) * 0.2));
    ctx.lineTo(x + w * 0.38, peakY + amp * (0.08 + hashNoise(seed + i * 6.1) * 0.12));
    ctx.lineTo(x + w / 2, peakY);
    ctx.lineTo(x + w * 0.66, peakY + amp * (0.14 + hashNoise(seed + i * 7.7) * 0.18));
    ctx.lineTo(x + w * 0.82, peakY + amp * (0.3 + hashNoise(seed + i * 8.9) * 0.2));
    ctx.lineTo(x + w, baseY - amp * 0.12 * hashNoise(seed + i * 4.3));
    x += w; i++;
  }
  ctx.lineTo(SCENE_W + 20, SURFACE_Y + 6);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, baseY - amp, 0, SURFACE_Y);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(30,32,60,0.55)');
  ctx.fillStyle = g;
  ctx.globalAlpha = 0.92;
  ctx.fill();
  ctx.globalAlpha = 1;
  if (snow) {
    ctx.fillStyle = 'rgba(255,244,230,0.85)';
    for (const p of peaks) {
      if (p.y > baseY - amp * 0.82) continue;
      ctx.beginPath();
      ctx.moveTo(p.x - p.w * 0.085, p.y + amp * 0.11);
      ctx.lineTo(p.x, p.y);
      ctx.lineTo(p.x + p.w * 0.085, p.y + amp * 0.11);
      ctx.lineTo(p.x + p.w * 0.03, p.y + amp * 0.075);
      ctx.lineTo(p.x - p.w * 0.02, p.y + amp * 0.13);
      ctx.closePath(); ctx.fill();
    }
  }
}

function pine(ctx, x, baseY, h, w, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - w * 0.05, baseY - h * 0.14, w * 0.1, h * 0.14);
  for (let tier = 0; tier < 4; tier++) {
    const ty = baseY - h * (0.12 + tier * 0.22);
    const tw = w * (1 - tier * 0.21);
    ctx.beginPath();
    ctx.moveTo(x - tw / 2, ty);
    ctx.lineTo(x, ty - h * 0.34);
    ctx.lineTo(x + tw / 2, ty);
    ctx.quadraticCurveTo(x, ty - h * 0.07, x - tw / 2, ty);
    ctx.closePath(); ctx.fill();
  }
}

function drawLand(ctx, state, pal) {
  mountainLayer(ctx, SURFACE_Y - 66, 215, pal.mtn[0], 11, true);
  // haze between layers
  let hz = ctx.createLinearGradient(0, SURFACE_Y - 170, 0, SURFACE_Y - 40);
  hz.addColorStop(0, 'rgba(255,220,190,0)');
  hz.addColorStop(1, 'rgba(255,220,190,' + (0.16 + pal.dusk * 0.18) + ')');
  ctx.fillStyle = hz;
  ctx.fillRect(0, SURFACE_Y - 170, SCENE_W, 130);
  mountainLayer(ctx, SURFACE_Y - 30, 150, pal.mtn[1], 47, false);
  mountainLayer(ctx, SURFACE_Y - 4, 92, pal.mtn[2], 83, false);
  // pine forest silhouette along the shore, varied sizes
  const sorted = [...state.decor.trees].sort((a, b) => a.h - b.h);
  for (const tr of sorted) {
    const baseY = SURFACE_Y + 4 - tr.tone * 16;
    const shade = 0.55 + tr.tone * 0.45;
    const col = pal.night > 0.5
      ? 'rgb(' + Math.round(16 * shade) + ',' + Math.round(26 * shade) + ',' + Math.round(34 * shade) + ')'
      : 'rgb(' + Math.round(30 * shade + pal.dusk * 26) + ',' + Math.round(58 * shade) + ',' + Math.round(52 * shade) + ')';
    pine(ctx, tr.x, baseY, tr.h * 1.4, tr.w * 1.25, col);
  }
  // shore line
  ctx.fillStyle = 'rgba(24,30,44,0.85)';
  ctx.fillRect(0, SURFACE_Y - 3, SCENE_W, 7);
  // mist band over the water
  const mist = ctx.createLinearGradient(0, SURFACE_Y - 26, 0, SURFACE_Y + 30);
  mist.addColorStop(0, 'rgba(255,235,215,0)');
  mist.addColorStop(0.55, 'rgba(255,235,215,' + (0.14 + pal.dusk * 0.14 + (pal.hour < 8 ? 0.16 : 0)) + ')');
  mist.addColorStop(1, 'rgba(255,235,215,0)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, SURFACE_Y - 26, SCENE_W, 56);
}

// --- water -----------------------------------------------------------------
function drawWater(ctx, state, pal) {
  const spot = SPOTS[state.spot];
  const g = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  g.addColorStop(0, pal.water[0]);
  g.addColorStop(0.25, pal.water[1]);
  g.addColorStop(1, '#0a1626');
  ctx.fillStyle = g;
  ctx.fillRect(0, SURFACE_Y, SCENE_W, H - SURFACE_Y);
  // warm sky reflection wash near the surface
  const wash = ctx.createLinearGradient(0, SURFACE_Y, 0, SURFACE_Y + 90);
  wash.addColorStop(0, 'rgba(255,190,120,' + (0.10 + pal.dusk * 0.3) + ')');
  wash.addColorStop(1, 'rgba(255,190,120,0)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, SURFACE_Y, SCENE_W, 90);
  // slanted god rays under the surface
  ctx.save();
  ctx.beginPath(); ctx.rect(0, SURFACE_Y, SCENE_W, H - SURFACE_Y); ctx.clip();
  ctx.globalAlpha = 0.05 + (1 - pal.night) * 0.06;
  ctx.fillStyle = '#ffe9c0';
  for (let i = 0; i < 7; i++) {
    const rx = 90 + i * 135 + Math.sin(state.t * 0.24 + i * 1.9) * 16;
    ctx.beginPath();
    ctx.moveTo(rx, SURFACE_Y);
    ctx.lineTo(rx + 44, SURFACE_Y);
    ctx.lineTo(rx - 70, H);
    ctx.lineTo(rx - 150, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
  // sun / moon glitter path
  const sun = sunPos(pal);
  const pathX = pal.hour >= 19.75 ? 790 : sun.x;
  const pathStrength = pal.hour >= 19.75 ? 0.75 : 0.35 + pal.glow * 0.65;
  for (const s of state.decor.sparkles) {
    const depth = (s.y - SURFACE_Y) / (H - SURFACE_Y);
    const spread = 46 + depth * 210;
    const dx = Math.abs(s.x - pathX);
    const inPath = Math.max(0, 1 - dx / spread);
    const tw = 0.5 + 0.5 * Math.sin(state.t * s.sp * 2.4 + s.ph);
    const a = (0.10 + inPath * inPath * 1.05 * pathStrength) * (0.4 + tw * 0.6) * (1 - depth * 0.4);
    if (a < 0.02) continue;
    ctx.globalAlpha = Math.min(1, a);
    ctx.fillStyle = pal.night > 0.6 ? '#dfe9ff' : (inPath > 0.4 ? '#ffd98f' : '#cfe6f2');
    const w = s.w * (0.5 + depth) * (0.6 + tw * 0.7);
    ctx.fillRect(s.x - w / 2, s.y, w, depth > 0.5 ? 2.4 : 1.8);
  }
  ctx.globalAlpha = 1;
  // gentle surface ripple lines
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 26; i++) {
    const y = SURFACE_Y + 8 + i * 10.5;
    const off = Math.sin(state.t * 0.8 + i * 1.4) * 22;
    ctx.beginPath();
    for (let x = 0; x <= SCENE_W; x += 46) {
      const yy = y + Math.sin((x + off) * 0.02 + i) * 1.7;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.globalAlpha = 0.5 - i * 0.016;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  drawUnderwater(ctx, state, pal, spot);
  // lily pads
  if (spot.id !== 'rocky') {
    for (const l of state.decor.lilies) {
      ctx.save();
      ctx.translate(l.x, l.y);
      ctx.rotate(l.rot);
      ctx.scale(0.78, 0.78);
      ctx.fillStyle = pal.night > 0.5 ? '#1d3d33' : '#2f7a4d';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, l.r, 0.35, Math.PI * 2 - 0.35);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(180,240,190,0.35)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 5; i++) {
        const a = 0.6 + i * 1.1;
        ctx.beginPath(); ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * l.r * 0.9, Math.sin(a) * l.r * 0.9); ctx.stroke();
      }
      if (l.flower) {
        ctx.fillStyle = '#f6b8d0';
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(Math.cos(a) * 6, Math.sin(a) * 4 - 3, 6.5, 3.6, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#ffd94d';
        ctx.beginPath(); ctx.arc(0, -3, 3.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }
  // rocks at Rocky Point (and a few elsewhere)
  const rocks = spot.id === 'rocky' ? state.decor.rocks : state.decor.rocks.slice(0, 5);
  for (const r of rocks) drawRock(ctx, r, pal);
}

function drawRock(ctx, r, pal) {
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.beginPath();
  const pts = 7;
  for (let i = 0; i <= pts; i++) {
    const a = Math.PI + (i / pts) * Math.PI;
    const rr = 0.75 + hashNoise(r.seed + i * 2.3) * 0.4;
    const x = Math.cos(a) * r.w * 0.5 * rr;
    const y = Math.sin(a) * r.h * rr;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.lineTo(r.w * 0.5, 8); ctx.lineTo(-r.w * 0.5, 8);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, -r.h, 0, 8);
  g.addColorStop(0, pal.night > 0.5 ? '#4a5266' : '#8b93a0');
  g.addColorStop(1, '#3c4250');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,180,' + (0.12 + pal.dusk * 0.3) + ')';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-r.w * 0.42, -r.h * 0.35);
  ctx.quadraticCurveTo(0, -r.h * 1.02, r.w * 0.4, -r.h * 0.4);
  ctx.stroke();
  ctx.restore();
}

function drawUnderwater(ctx, state, pal, spot) {
  // fish school silhouettes
  for (const f of state.decor.school) {
    const span = 1060;
    let x = (f.x + state.t * f.sp * f.dir) % span;
    if (x < -60) x += span;
    const y = f.y + Math.sin(state.t * 1.3 + f.ph) * 9;
    const alpha = 0.16 + spot.depth * 0.22;
    drawFish(ctx, speciesById(f.id), x, y, f.len, f.dir > 0 ? 0.04 : Math.PI - 0.04,
      { silhouette: 'rgba(10,26,40,' + alpha + ')' });
  }
  // weed beds, layered tones
  for (const wd of state.decor.weeds) {
    const baseY = H + 6;
    for (let bl = 0; bl < wd.blades; bl++) {
      const bx = wd.x + (bl - wd.blades / 2) * 7;
      const sway = Math.sin(state.t * 1.1 + wd.sway + bl) * 13;
      const h = wd.h * (0.7 + hashNoise(wd.x + bl * 7) * 0.55);
      ctx.strokeStyle = wd.tone > 0.5 ? 'rgba(28,92,64,0.75)' : 'rgba(16,62,52,0.8)';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx, baseY);
      ctx.bezierCurveTo(bx + sway * 0.3, baseY - h * 0.4, bx + sway, baseY - h * 0.75, bx + sway * 1.25, baseY - h);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(90,180,120,0.35)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(bx + 2, baseY);
      ctx.bezierCurveTo(bx + 2 + sway * 0.3, baseY - h * 0.4, bx + 2 + sway, baseY - h * 0.75, bx + 2 + sway * 1.25, baseY - h);
      ctx.stroke();
    }
  }
  // bottom stones
  for (let i = 0; i < 18; i++) {
    const x = hashNoise(i * 3.3) * SCENE_W;
    const w = 30 + hashNoise(i * 5.1) * 80;
    ctx.fillStyle = 'rgba(18,30,44,0.8)';
    ctx.beginPath();
    ctx.ellipse(x, H - 4, w, 13 + hashNoise(i * 7.7) * 15, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  // bubbles + plankton
  for (const b of state.decor.bubbles) {
    const y = H - ((H - b.y + state.t * b.v) % (H - SURFACE_Y - 24));
    ctx.strokeStyle = 'rgba(210,240,255,0.5)';
    ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.arc(b.x + Math.sin(state.t * 2 + b.y) * 3, y, b.r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath(); ctx.arc(b.x - b.r * 0.3, y - b.r * 0.3, b.r * 0.28, 0, Math.PI * 2); ctx.fill();
  }
  for (const p of state.decor.plankton) {
    const a = 0.14 + 0.2 * (0.5 + 0.5 * Math.sin(state.t * 1.6 + p.ph));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#ffe9bb';
    ctx.beginPath();
    ctx.arc(p.x + Math.sin(state.t * 0.5 + p.ph) * 8, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// --- dock + angler ---------------------------------------------------------
export function rodTip(state) {
  const bend = state.phase === 'hooked' ? 46 : state.phase === 'caught' ? 34
    : state.phase === 'charging' ? -30 - state.power * 46 : 0;
  return { x: 392 - bend * 0.55, y: 252 + bend };
}

function drawDock(ctx, state, pal) {
  // posts + cross braces in the water
  ctx.fillStyle = '#4a3524';
  for (const px of [36, 150, 264, 356]) {
    ctx.fillRect(px, DOCK_Y, 15, 150);
    ctx.fillStyle = 'rgba(255,200,150,0.14)';
    ctx.fillRect(px, DOCK_Y, 4, 150);
    ctx.fillStyle = '#4a3524';
  }
  ctx.strokeStyle = 'rgba(58,40,26,0.9)';
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(44, DOCK_Y + 96); ctx.lineTo(158, DOCK_Y + 18); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(272, DOCK_Y + 96); ctx.lineTo(362, DOCK_Y + 18); ctx.stroke();
  // soft shadow on water
  ctx.fillStyle = 'rgba(8,16,30,0.35)';
  ctx.beginPath(); ctx.ellipse(205, DOCK_Y + 66, 215, 17, 0, 0, Math.PI * 2); ctx.fill();
  // planks with grain
  for (let i = 0; i < 9; i++) {
    const x = 8 + i * 43;
    const tone = 0.9 + hashNoise(i * 3.7) * 0.25;
    ctx.fillStyle = 'rgb(' + Math.round(122 * tone) + ',' + Math.round(88 * tone) + ',' + Math.round(56 * tone) + ')';
    ctx.fillRect(x, DOCK_Y - 13, 40, 15);
    ctx.strokeStyle = 'rgba(70,46,28,0.55)';
    ctx.lineWidth = 1;
    for (let gl = 0; gl < 3; gl++) {
      ctx.beginPath();
      ctx.moveTo(x + 3, DOCK_Y - 9 + gl * 4.4);
      ctx.bezierCurveTo(x + 14, DOCK_Y - 10 + gl * 4.4, x + 26, DOCK_Y - 8 + gl * 4.4, x + 37, DOCK_Y - 9 + gl * 4.4);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,214,170,' + (0.10 + pal.dusk * 0.16) + ')';
    ctx.fillRect(x, DOCK_Y - 13, 40, 3);
  }
  ctx.fillStyle = '#5d4128';
  ctx.fillRect(4, DOCK_Y + 2, 392, 9);
  // rope coil + cleat
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(352, DOCK_Y - 16 - i * 3, 21 - i * 4, 6.5 - i, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // tackle box
  ctx.save();
  ctx.translate(96, DOCK_Y - 13);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 2, 40, 7, 0, 0, Math.PI * 2); ctx.fill();
  const tg = ctx.createLinearGradient(0, -44, 0, 0);
  tg.addColorStop(0, '#3f7a5e'); tg.addColorStop(1, '#26503c');
  ctx.fillStyle = tg;
  ctx.fillRect(-36, -34, 72, 34);
  ctx.fillStyle = '#35684f';
  ctx.fillRect(-38, -44, 76, 13);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(-36, -34, 72, 34);
  ctx.strokeStyle = '#d9c58f';
  ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(0, -44, 13, Math.PI, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#e8c96a';
  ctx.fillRect(-7, -36, 14, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = 'bold 10px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('TACKLE', 0, -12);
  ctx.restore();
  // bucket with a fish tail sticking out
  ctx.save();
  ctx.translate(300, DOCK_Y - 13);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 2, 30, 6, 0, 0, Math.PI * 2); ctx.fill();
  drawFish(ctx, speciesById('trout'), 4, -46, 62, -1.15, { seed: 4 });
  const bg = ctx.createLinearGradient(-24, 0, 24, 0);
  bg.addColorStop(0, '#7c8891'); bg.addColorStop(0.4, '#c3ccd2'); bg.addColorStop(1, '#6d7880');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(-25, -38); ctx.lineTo(25, -38); ctx.lineTo(19, 0); ctx.lineTo(-19, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9fb4bd';
  ctx.beginPath(); ctx.ellipse(0, -38, 25, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(90,160,190,0.85)';
  ctx.beginPath(); ctx.ellipse(0, -38, 21, 4.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(60,70,78,0.8)';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(0, -38, 24, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  ctx.restore();
  drawLantern(ctx, state, pal, 44, DOCK_Y - 13);
}

function drawLantern(ctx, state, pal, x, baseY) {
  const lit = pal.hour > 17.2 || pal.hour < 7.6;
  const flicker = 0.9 + Math.sin(state.t * 11) * 0.06 + Math.sin(state.t * 23.7) * 0.04;
  if (lit) {
    const rg = ctx.createRadialGradient(x, baseY - 30, 4, x, baseY - 30, 130 * flicker);
    rg.addColorStop(0, 'rgba(255,190,90,0.55)');
    rg.addColorStop(0.4, 'rgba(255,160,70,0.20)');
    rg.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - 140, baseY - 170, 280, 280);
    // reflection streak on the water
    for (let i = 0; i < 16; i++) {
      const yy = SURFACE_Y + 16 + i * 11;
      const w = 12 + hashNoise(i * 4.1 + Math.floor(state.t * 3)) * 30;
      ctx.globalAlpha = 0.4 * (1 - i / 17) * flicker;
      ctx.fillStyle = '#ffb84d';
      ctx.fillRect(x - w / 2 + Math.sin(state.t * 2 + i) * 5, yy, w, 2.6);
    }
    ctx.globalAlpha = 1;
  }
  ctx.save();
  ctx.translate(x, baseY);
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath(); ctx.ellipse(0, 2, 19, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e2a33';
  ctx.fillRect(-13, -6, 26, 7);
  ctx.beginPath();
  ctx.moveTo(-15, -46); ctx.lineTo(15, -46); ctx.lineTo(7, -58); ctx.lineTo(-7, -58);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#2e2a33';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, -58, 8, Math.PI, Math.PI * 2); ctx.stroke();
  const glass = ctx.createLinearGradient(0, -46, 0, -6);
  if (lit) { glass.addColorStop(0, '#ffe9b0'); glass.addColorStop(1, '#ff9a3d'); }
  else { glass.addColorStop(0, '#cfe0e8'); glass.addColorStop(1, '#8fa8b4'); }
  ctx.fillStyle = glass;
  ctx.fillRect(-11, -45, 22, 38);
  if (lit) {
    ctx.fillStyle = '#fff7da';
    ctx.beginPath();
    ctx.ellipse(0, -24, 4.6 * flicker, 10 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(30,26,34,0.9)';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(-11, -45, 22, 38);
  ctx.beginPath(); ctx.moveTo(0, -45); ctx.lineTo(0, -7); ctx.stroke();
  ctx.restore();
}

function drawAngler(ctx, state, pal) {
  const x = 212, feet = DOCK_Y - 13;
  const lean = state.phase === 'hooked' || state.phase === 'caught' ? -0.09
    : state.phase === 'charging' ? -0.05 - state.power * 0.08 : 0.015;
  const bob = Math.sin(state.t * 1.8) * 1.6;
  ctx.save();
  ctx.translate(x, feet + bob * 0.3);
  // ground shadow
  ctx.fillStyle = 'rgba(20,12,8,0.4)';
  ctx.beginPath(); ctx.ellipse(6, 3, 52, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(lean);
  // legs + boots
  ctx.strokeStyle = '#4c5a68';
  ctx.lineWidth = 17;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -86); ctx.lineTo(-17, -16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(9, -86); ctx.lineTo(24, -16); ctx.stroke();
  ctx.fillStyle = '#3a2c20';
  for (const bx of [-17, 24]) {
    ctx.beginPath();
    ctx.moveTo(bx - 10, -22); ctx.lineTo(bx + 9, -22); ctx.lineTo(bx + 15, -4);
    ctx.lineTo(bx + 15, 0); ctx.lineTo(bx - 10, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,210,160,0.25)';
    ctx.fillRect(bx - 10, -22, 19, 3.4);
    ctx.fillStyle = '#3a2c20';
  }
  // torso: shirt + fishing vest with pockets
  const vest = ctx.createLinearGradient(-26, -168, 30, -80);
  vest.addColorStop(0, '#7a8455'); vest.addColorStop(1, '#55613c');
  ctx.fillStyle = '#c96f4a';
  ctx.beginPath();
  ctx.moveTo(-24, -86);
  ctx.bezierCurveTo(-30, -130, -26, -156, -14, -168);
  ctx.lineTo(20, -168);
  ctx.bezierCurveTo(30, -150, 30, -112, 24, -86);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = vest;
  ctx.beginPath();
  ctx.moveTo(-25, -88);
  ctx.bezierCurveTo(-31, -128, -27, -154, -15, -166);
  ctx.lineTo(-2, -166);
  ctx.lineTo(-4, -88);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(25, -88);
  ctx.bezierCurveTo(31, -128, 27, -154, 19, -166);
  ctx.lineTo(7, -166);
  ctx.lineTo(5, -88);
  ctx.closePath(); ctx.fill();
  // vest pockets + lure pins
  ctx.fillStyle = 'rgba(40,48,28,0.55)';
  for (const [px, py] of [[-21, -132], [-20, -104], [11, -132], [10, -104]]) {
    ctx.fillRect(px, py, 15, 17);
    ctx.fillStyle = 'rgba(255,230,180,0.5)';
    ctx.fillRect(px, py, 15, 3);
    ctx.fillStyle = 'rgba(40,48,28,0.55)';
  }
  ctx.fillStyle = '#e8b93e';
  ctx.beginPath(); ctx.arc(-13, -146, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d93a2b';
  ctx.beginPath(); ctx.arc(17, -146, 3.4, 0, Math.PI * 2); ctx.fill();
  // belt
  ctx.fillStyle = '#4a3524';
  ctx.fillRect(-25, -92, 51, 8);
  ctx.fillStyle = '#d9b95c';
  ctx.fillRect(-3, -91, 11, 6);
  // head, beard, hat
  ctx.fillStyle = '#e8b58c';
  ctx.beginPath(); ctx.arc(3, -184, 19, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6a52';
  ctx.beginPath();
  ctx.arc(8, -172, 14, 0.15, Math.PI * 0.95);
  ctx.bezierCurveTo(16, -156, 2, -152, -4, -160);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8b58c';
  ctx.beginPath(); ctx.ellipse(17, -180, 5.5, 4, 0.3, 0, Math.PI * 2); ctx.fill(); // nose
  ctx.fillStyle = '#2c2018';
  ctx.beginPath(); ctx.arc(13, -188, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath(); ctx.arc(13.9, -189, 0.9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,40,0.8)';
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(7, -194); ctx.lineTo(17, -195); ctx.stroke();
  // wide-brim hat with band + feather
  ctx.fillStyle = '#a87f4c';
  ctx.beginPath(); ctx.ellipse(2, -198, 34, 8.5, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b98f56';
  ctx.beginPath();
  ctx.moveTo(-19, -198);
  ctx.bezierCurveTo(-18, -222, -6, -230, 3, -230);
  ctx.bezierCurveTo(16, -230, 24, -218, 23, -198);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a4a35';
  ctx.fillRect(-19, -206, 42, 8);
  ctx.strokeStyle = '#4d8a5e';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(19, -204);
  ctx.quadraticCurveTo(34, -222, 30, -238);
  ctx.stroke();
  ctx.fillStyle = '#6fae7e';
  ctx.beginPath(); ctx.ellipse(31, -232, 4, 9, 0.5, 0, Math.PI * 2); ctx.fill();
  // warm rim light on the sun side
  ctx.strokeStyle = 'rgba(255,190,110,' + (0.25 + pal.dusk * 0.55) + ')';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(24, -196);
  ctx.bezierCurveTo(31, -150, 30, -112, 25, -88);
  ctx.stroke();
  ctx.restore();

  // arms + rod (world space so the tip math stays simple)
  const tip = rodTip(state);
  const handBack = { x: x + 26, y: feet - 128 + bob * 0.3 };
  const handFront = { x: x + 58, y: feet - 142 + bob * 0.3 };
  const butt = { x: x + 8, y: feet - 112 };
  // back arm
  ctx.strokeStyle = '#c96f4a';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 14, feet - 156);
  ctx.quadraticCurveTo(x + 34, feet - 138, handBack.x, handBack.y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 16, feet - 158);
  ctx.quadraticCurveTo(x + 48, feet - 156, handFront.x, handFront.y);
  ctx.stroke();
  // rod: tapered, bent, with guide rings + reel; colour shows the tier
  const rod = RODS[state.gear.rod];
  const ctrl = { x: (butt.x + tip.x) / 2 + 26, y: (butt.y + tip.y) / 2 - 34 };
  for (let seg = 0; seg < 16; seg++) {
    const t0 = seg / 16, t1 = (seg + 1) / 16;
    const p0 = quadPoint(butt, ctrl, tip, t0);
    const p1 = quadPoint(butt, ctrl, tip, t1);
    ctx.strokeStyle = rod.color;
    ctx.lineWidth = 6.5 - seg * 0.32;
    ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,220,170,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(butt.x, butt.y - 2);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y - 2, tip.x, tip.y - 1);
  ctx.stroke();
  for (const gt of [0.42, 0.62, 0.8, 0.93]) {
    const p = quadPoint(butt, ctrl, tip, gt);
    ctx.strokeStyle = '#d9d9d9';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(p.x, p.y + 5, 4.6 - gt * 2, 0, Math.PI * 2); ctx.stroke();
  }
  // grip + reel
  ctx.strokeStyle = '#5d4128';
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(butt.x - 8, butt.y + 7); ctx.lineTo(handFront.x - 6, handFront.y + 4); ctx.stroke();
  ctx.save();
  ctx.translate(handBack.x + 8, handBack.y + 14);
  ctx.fillStyle = '#33383f';
  ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9a84c';
  ctx.beginPath(); ctx.arc(0, 0, 8.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2ecd9';
  ctx.beginPath(); ctx.arc(0, 0, 4.6, 0, Math.PI * 2); ctx.fill();
  const crankA = state.phase === 'hooked' ? state.t * 9 : 0.8;
  ctx.strokeStyle = '#22262c';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(crankA) * 15, Math.sin(crankA) * 15);
  ctx.stroke();
  ctx.fillStyle = '#8a5a35';
  ctx.beginPath(); ctx.arc(Math.cos(crankA) * 16, Math.sin(crankA) * 16, 4.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // hands over the grip
  ctx.fillStyle = '#e8b58c';
  ctx.beginPath(); ctx.arc(handBack.x, handBack.y, 8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(handFront.x, handFront.y, 8, 0, Math.PI * 2); ctx.fill();
  return tip;
}

function quadPoint(a, c, b, t) {
  const u = 1 - t;
  return {
    x: u * u * a.x + 2 * u * t * c.x + t * t * b.x,
    y: u * u * a.y + 2 * u * t * c.y + t * t * b.y,
  };
}

// --- line, bobber, splash --------------------------------------------------
function drawLine(ctx, tip, target, taut) {
  ctx.strokeStyle = 'rgba(245,248,255,0.92)';
  ctx.lineWidth = taut ? 2 : 1.5;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  if (taut) ctx.lineTo(target.x, target.y);
  else {
    const mx = (tip.x + target.x) / 2;
    const my = Math.max(tip.y, target.y) + 34;
    ctx.quadraticCurveTo(mx, my, target.x, target.y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(40,50,80,0.35)';
  ctx.lineWidth = 3.4;
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y + 1.6);
  if (taut) ctx.lineTo(target.x, target.y + 1.6);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawBobber(ctx, state, x, y) {
  const bait = BAITS[state.gear.bait];
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(10,20,36,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 7, 15, 4, 0, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createRadialGradient(-4, -6, 2, 0, 0, 13);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.45, '#f4f0e6');
  g.addColorStop(0.52, '#d93a2b');
  g.addColorStop(1, '#a82318');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(80,30,20,0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(0, -24); ctx.stroke();
  ctx.fillStyle = bait.color;
  ctx.beginPath(); ctx.arc(0, -27, 5, 0, Math.PI * 2); ctx.fill();
  if (state.gear.bait === 1) {
    const rg = ctx.createRadialGradient(0, -27, 2, 0, -27, 26);
    rg.addColorStop(0, 'rgba(184,233,134,0.75)');
    rg.addColorStop(1, 'rgba(184,233,134,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(0, -27, 26, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawSplashCrown(ctx, state, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // foam base
  for (let i = 0; i < 22; i++) {
    const fx = (hashNoise(i * 3.9 + x) - 0.5) * 230;
    const fy = (hashNoise(i * 7.3 + x) - 0.5) * 22;
    const r = 9 + hashNoise(i * 5.7) * 20;
    ctx.fillStyle = 'rgba(250,252,255,' + (0.5 + hashNoise(i) * 0.45) + ')';
    ctx.beginPath(); ctx.ellipse(fx, fy, r, r * 0.36, 0, 0, Math.PI * 2); ctx.fill();
  }
  // crown arcs
  ctx.strokeStyle = 'rgba(252,254,255,0.92)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 13; i++) {
    const t = i / 12;
    const dir = (t - 0.5) * 2;
    const hgt = (1 - Math.abs(dir)) * 92 + 34;
    ctx.lineWidth = 4.6 - Math.abs(dir) * 2;
    ctx.beginPath();
    ctx.moveTo(dir * 34, 0);
    ctx.quadraticCurveTo(dir * 88, -hgt * 0.75, dir * 128, -hgt * 0.32);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.arc(dir * 130, -hgt * 0.3, 4.4, 0, Math.PI * 2); ctx.fill();
  }
  // airborne droplets following the leap arc
  for (let i = 0; i < 54; i++) {
    const t = hashNoise(i * 1.37 + x * 0.01);
    const dx = (t - 0.5) * 330;
    const dy = -Math.sin(t * Math.PI) * (70 + hashNoise(i * 2.9) * 120) - hashNoise(i * 4.3) * 26;
    ctx.fillStyle = 'rgba(245,250,255,' + (0.55 + hashNoise(i * 6.1) * 0.45) + ')';
    ctx.beginPath();
    ctx.ellipse(dx, dy, 2 + hashNoise(i * 8.3) * 3.4, 3 + hashNoise(i * 9.7) * 5, dx * 0.004, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRipplesParticles(ctx, state) {
  for (const r of state.ripples) {
    const a = 0.65 * (1 - r.t / r.dur);
    ctx.strokeStyle = 'rgba(240,248,255,' + a + ')';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.24, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(240,248,255,' + a * 0.6 + ')';
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r * 0.66, r.r * 0.16, 0, 0, Math.PI * 2); ctx.stroke();
  }
  for (const p of state.particles) {
    const a = 1 - p.t / p.life;
    ctx.fillStyle = p.kind === 'foam'
      ? 'rgba(252,254,255,' + a * 0.95 + ')'
      : 'rgba(220,240,255,' + a * 0.9 + ')';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.r * 0.75, p.r * 1.25, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// foreground reeds framing the lower corners (silhouette)
function drawForegroundReeds(ctx, state, pal) {
  const spot = SPOTS[state.spot];
  const density = spot.id === 'reed' ? 1 : spot.id === 'deep' ? 0.55 : 0.4;
  const dark = pal.night > 0.5 ? 'rgba(8,14,22,0.96)' : 'rgba(22,42,34,0.94)';
  const rim = 'rgba(255,190,110,' + (0.16 + pal.dusk * 0.4) + ')';
  const drawBlade = (x, h, lean, w, head) => {
    const sway = Math.sin(state.t * 1.2 + x * 0.05) * 5;
    ctx.strokeStyle = dark;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, H + 6);
    ctx.bezierCurveTo(x + lean * 0.3, H - h * 0.45, x + lean + sway, H - h * 0.8, x + lean * 1.4 + sway, H - h);
    ctx.stroke();
    ctx.strokeStyle = rim;
    ctx.lineWidth = Math.max(1, w * 0.32);
    ctx.beginPath();
    ctx.moveTo(x + w * 0.4, H + 6);
    ctx.bezierCurveTo(x + w * 0.4 + lean * 0.3, H - h * 0.45, x + w * 0.4 + lean + sway, H - h * 0.8, x + w * 0.4 + lean * 1.4 + sway, H - h);
    ctx.stroke();
    if (head) {
      ctx.fillStyle = pal.night > 0.5 ? '#14100c' : '#5d4128';
      ctx.save();
      ctx.translate(x + lean * 1.32 + sway, H - h + 16);
      ctx.rotate(lean * 0.012);
      ctx.beginPath(); ctx.ellipse(0, 0, 6, 21, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  };
  const n = Math.floor(state.decor.reeds.length * density);
  for (let i = 0; i < n; i++) {
    const r = state.decor.reeds[i];
    // cluster toward the corners, sparse in the middle
    const cornerBias = Math.pow(Math.abs(r.x / SCENE_W - 0.5) * 2, 1.6);
    if (cornerBias < 0.24 && i % 3 !== 0) continue;
    const h = r.h * (0.75 + cornerBias * 0.85);
    drawBlade(r.x, h, r.lean, 4.6 + cornerBias * 3.4, r.head);
  }
  // big corner blades
  for (let i = 0; i < 12; i++) {
    drawBlade(6 + i * 13 + hashNoise(i * 3) * 8, 210 + hashNoise(i * 7) * 150, 16 + hashNoise(i) * 26, 7, i % 3 === 0);
    drawBlade(SCENE_W - 8 - i * 13 - hashNoise(i * 5) * 8, 190 + hashNoise(i * 11) * 160, -18 - hashNoise(i * 2) * 24, 7, i % 4 === 0);
  }
}

// --- main scene ------------------------------------------------------------
export function drawScene(ctx, state) {
  const pal = palette(state.minutes);
  drawSky(ctx, state, pal);
  drawLand(ctx, state, pal);
  drawWater(ctx, state, pal);

  const b = state.bobber;
  // shadow fish under the bobber while waiting / biting
  if (['waiting', 'nibble', 'bite'].includes(state.phase)) {
    const approach = state.phase === 'bite' ? 0.92 : state.phase === 'nibble' ? 0.7 : 0.4;
    drawFish(ctx, speciesById('bass'), b.x - 66 + approach * 46, SURFACE_Y + 52, 128, 0.1,
      { silhouette: 'rgba(8,22,36,' + (0.34 + approach * 0.3) + ')' });
    ctx.strokeStyle = 'rgba(240,248,255,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(b.x, SURFACE_Y + 5, 34 + Math.sin(state.t * 3) * 6, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawDock(ctx, state, pal);
  const tip = drawAngler(ctx, state, pal);

  // line + bobber / fish by phase
  if (state.phase === 'casting') {
    drawLine(ctx, tip, { x: b.x, y: b.y }, false);
    drawBobber(ctx, state, b.x, b.y);
  } else if (['waiting', 'nibble', 'bite'].includes(state.phase)) {
    const by = SURFACE_Y + (b.dip || 0);
    drawLine(ctx, tip, { x: b.x, y: by - 18 }, state.phase === 'bite');
    if (state.phase !== 'bite') drawBobber(ctx, state, b.x, by);
    else {
      drawBobber(ctx, state, b.x, by);
      drawSplashCrown(ctx, state, b.x, SURFACE_Y + 2, 0.62);
      // big !
      const pulse = 1 + Math.sin(state.t * 14) * 0.09;
      ctx.save();
      ctx.translate(b.x + 44, SURFACE_Y - 96);
      ctx.scale(pulse, pulse);
      ctx.font = '900 84px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 10;
      ctx.strokeStyle = 'rgba(90,30,10,0.9)';
      ctx.strokeText('!', 0, 0);
      ctx.fillStyle = '#ffd94d';
      ctx.fillText('!', 0, 0);
      ctx.restore();
    }
  } else if (state.phase === 'hooked' && state.hooked) {
    const h = state.hooked;
    const len = h.species.junk ? 110 : 170 + h.kg * 36;
    const mouth = mouthPos(h.fishX, h.fishY, len, Math.abs(h.angle), true);
    drawLine(ctx, tip, mouth, true);
    if (h.fishY < SURFACE_Y + 6) drawSplashCrown(ctx, state, h.fishX + 40, SURFACE_Y + 2, 0.8);
    drawFish(ctx, h.species, h.fishX, h.fishY, len, Math.abs(h.angle),
      { flip: true, rim: 'rgba(255,190,110,0.85)', seed: 5, bend: Math.sin(state.t * 6) * 0.3 });
  } else if (state.phase === 'caught' && state.caughtPose) {
    const p = state.caughtPose;
    const angle = Math.abs(p.angle);
    const mouth = mouthPos(p.x, p.y, p.len, angle, true);
    drawSplashCrown(ctx, state, p.x + p.len * 0.42, SURFACE_Y + 3, p.len / 300);
    drawSplashCrown(ctx, state, p.x - 30, SURFACE_Y + 5, p.len / 420);
    // expanding rings under the leap
    ctx.strokeStyle = 'rgba(245,250,255,0.55)';
    ctx.lineWidth = 2.6;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(p.x + 60, SURFACE_Y + 8, 90 + i * 58, 15 + i * 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawLine(ctx, tip, mouth, true);
    // soft shadow of the hero on the water
    ctx.fillStyle = 'rgba(10,18,34,0.30)';
    ctx.beginPath();
    ctx.ellipse(p.x + 26, SURFACE_Y + 30, p.len * 0.46, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    drawFish(ctx, p.species, p.x, p.y, p.len, angle,
      { flip: true, rim: 'rgba(255,196,100,0.95)', seed: 9, bend: 0.22 });
    // hook glint at the mouth
    ctx.strokeStyle = '#e8eef2';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(mouth.x - 4, mouth.y + 7, 8, Math.PI * 0.9, Math.PI * 2.15);
    ctx.stroke();
  } else if (state.phase === 'idle' || state.phase === 'charging' || state.phase === 'message') {
    // relaxed line resting on the water (shop / title backdrop)
    const rest = { x: 618, y: SURFACE_Y + Math.sin(state.t * 2) * 2.4 };
    drawLine(ctx, tip, { x: rest.x, y: rest.y - 16 }, false);
    drawBobber(ctx, state, rest.x, rest.y);
    ctx.strokeStyle = 'rgba(240,248,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(rest.x, SURFACE_Y + 5, 40 + Math.sin(state.t * 2.4) * 7, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawRipplesParticles(ctx, state);
  drawForegroundReeds(ctx, state, pal);

  // fireflies / drifting motes at dusk and night
  const moteA = Math.max(pal.dusk * 0.8, pal.night);
  if (moteA > 0.08) {
    for (const f of state.decor.fireflies) {
      const x = f.x + Math.sin(state.t * 0.7 + f.ph) * 26;
      const y = f.y + Math.cos(state.t * 0.9 + f.ph * 1.7) * 16;
      const a = moteA * (0.35 + 0.65 * Math.abs(Math.sin(state.t * 1.8 + f.ph)));
      const rg = ctx.createRadialGradient(x, y, 0.5, x, y, 11);
      rg.addColorStop(0, 'rgba(255,240,170,' + a + ')');
      rg.addColorStop(1, 'rgba(255,240,170,0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,250,205,' + a + ')';
      ctx.beginPath(); ctx.arc(x, y, f.r * 0.6, 0, Math.PI * 2); ctx.fill();
    }
  }

  // warm colour grade + vignette
  if (pal.dusk > 0.05) {
    ctx.fillStyle = 'rgba(255,140,60,' + pal.dusk * 0.07 + ')';
    ctx.fillRect(0, 0, SCENE_W, H);
  }
  const vg = ctx.createRadialGradient(SCENE_W / 2, H / 2, H * 0.42, SCENE_W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, 'rgba(10,8,24,0)');
  vg.addColorStop(1, 'rgba(10,8,24,0.42)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, SCENE_W, H);
  return pal;
}
