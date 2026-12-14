// DUSKLINE scene renderer — painterly lake, layered smooth ridges, low sun.
// Everything is procedural canvas art; texture comes from seeded hash noise
// and the decor arrays in state, so staged shots render identically.
//
// Revision notes (v4 painterly pass):
//  - Ridges are quadratic-smoothed through control points (never straight
//    segments), three depth layers with fog bands between them, soft radial
//    snow that melts into the far peaks, and a pine carpet on the near shore.
//  - The sun track is keyframed so the whole disc sits in open sky at golden
//    hour, clear of ridge and hero fish, with a glitter path on the water
//    running from under the disc toward the viewer.
//  - Clouds are kept out of the sun's disc, contours stay faint, and the
//    underwater school is a whisper, not a second cast of characters.
import { SCENE_W, H, SURFACE_Y, DOCK_Y, RODS } from './config.js';
import { hashNoise } from './random.js';
import { drawFish, mouthPos } from './fishart.js';
import { speciesById } from './species.js';

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mixHex(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
function rgba(hex, a) {
  const c = hexRgb(hex);
  return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
}
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;

// Colour script for the day: dawn rose -> midday blue -> golden hour -> night.
const KEYS = [
  { m: 360, skyTop: '#3d4a7d', skyMid: '#8d7bb0', skyLow: '#f2a56b', horizon: '#ffd9a0',
    sun: '#ffb36b', sunCore: '#ffe9c4', far: '#6d6a9e', mid: '#4c5583', near: '#2e3d5c',
    forest: '#22334e', wTop: '#7d86b3', wMid: '#4a5d8f', wDeep: '#27355e', cloud: '#e8c9c9',
    cloudShade: '#8d7bb0', fog: '#f6c9a8', star: 0.25, glow: 0.75 },
  { m: 540, skyTop: '#4a90c4', skyMid: '#8fc3e2', skyLow: '#d9edf2', horizon: '#fdf3d8',
    sun: '#ffd98a', sunCore: '#fff6da', far: '#7d9db8', mid: '#527a94', near: '#33566b',
    forest: '#274a52', wTop: '#7fb6c9', wMid: '#4a86a3', wDeep: '#27536e', cloud: '#ffffff',
    cloudShade: '#bcd6e4', fog: '#e8f2f0', star: 0, glow: 0.4 },
  { m: 780, skyTop: '#2f7fc2', skyMid: '#79bce4', skyLow: '#cdeef5', horizon: '#fff6dc',
    sun: '#ffe9a8', sunCore: '#fffbe8', far: '#6f9cba', mid: '#487b96', near: '#2c5a6b',
    forest: '#1f4a4a', wTop: '#6fb8cc', wMid: '#3d84a6', wDeep: '#1f4f6e', cloud: '#ffffff',
    cloudShade: '#a9cfe2', fog: '#eaf6f4', star: 0, glow: 0.35 },
  { m: 1020, skyTop: '#4a6fae', skyMid: '#93a8c9', skyLow: '#f4cf96', horizon: '#ffe3ae',
    sun: '#ffc46b', sunCore: '#fff0c8', far: '#6a76a3', mid: '#49598a', near: '#2c4066',
    forest: '#233a54', wTop: '#7d9bb8', wMid: '#4a6d96', wDeep: '#283f66', cloud: '#f6ddc4',
    cloudShade: '#93a0c2', fog: '#f4d9b8', star: 0, glow: 0.6 },
  { m: 1122, skyTop: '#353a72', skyMid: '#8a5f96', skyLow: '#ef7d54', horizon: '#ffc46b',
    sun: '#ff9e4f', sunCore: '#ffe9b8', far: '#5d5a8f', mid: '#41457a', near: '#27335c',
    forest: '#1d2c4a', wTop: '#8a6d96', wMid: '#4c4f83', wDeep: '#232c56', cloud: '#f2b28c',
    cloudShade: '#6d5a94', fog: '#f6b183', star: 0.12, glow: 1 },
  { m: 1170, skyTop: '#232650', skyMid: '#4c4478', skyLow: '#b45a6b', horizon: '#e88a5f',
    sun: '#ff8a4f', sunCore: '#ffd9a0', far: '#3f4070', mid: '#2c3060', near: '#1b2447',
    forest: '#152038', wTop: '#55497a', wMid: '#333a66', wDeep: '#1a2148', cloud: '#c98a8f',
    cloudShade: '#4c4478', fog: '#c98a7d', star: 0.55, glow: 0.8 },
  { m: 1200, skyTop: '#10142f', skyMid: '#232a52', skyLow: '#3d3a66', horizon: '#6b5570',
    sun: '#ff8a4f', sunCore: '#ffd9a0', far: '#272c52', mid: '#1c2145', near: '#121936',
    forest: '#0d1529', wTop: '#2c3460', wMid: '#1e2650', wDeep: '#11173a', cloud: '#3d4470',
    cloudShade: '#232a52', fog: '#4c4470', star: 1, glow: 0.25 },
];

export function palette(minutes) {
  const m = Math.max(KEYS[0].m, Math.min(KEYS[KEYS.length - 1].m, minutes));
  let i = 0;
  while (i < KEYS.length - 2 && m > KEYS[i + 1].m) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const t = clamp01((m - a.m) / (b.m - a.m));
  const out = { t: m };
  for (const k of Object.keys(a)) {
    if (k === 'm') continue;
    out[k] = typeof a[k] === 'number' ? lerp(a[k], b[k], t) : mixHex(a[k], b[k], t);
  }
  return out;
}

// Sun track: rises left, crosses high at midday, sets into the open gap
// right of the ridges so the whole disc stays visible at golden hour.
const SUN_X = [[360, 176], [540, 330], [780, 528], [1020, 724], [1122, 858], [1170, 884], [1200, 902]];
const SUN_Y = [[360, 356], [450, 238], [780, 96], [1020, 152], [1122, 184], [1170, 308], [1200, 452]];
function track(table, m) {
  if (m <= table[0][0]) return table[0][1];
  for (let i = 0; i < table.length - 1; i++) {
    if (m <= table[i + 1][0]) {
      const t = (m - table[i][0]) / (table[i + 1][0] - table[i][0]);
      return lerp(table[i][1], table[i + 1][1], t * t * (3 - 2 * t));
    }
  }
  return table[table.length - 1][1];
}
function sunPos(minutes) {
  return { x: track(SUN_X, minutes), y: track(SUN_Y, minutes) };
}

// Smooth ridge through control points (quadratic midpoint smoothing —
// no straight segments, no cardboard triangles).
function ridgePath(ctx, pts, baseY) {
  ctx.beginPath();
  ctx.moveTo(-30, baseY);
  ctx.lineTo(-30, pts[0][1]);
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    if (i === 0) ctx.lineTo(mx, my);
    ctx.quadraticCurveTo(x2, y2, i < pts.length - 2 ? (x2 + pts[i + 2][0]) / 2 : x2 + 40,
      i < pts.length - 2 ? (y2 + pts[i + 2][1]) / 2 : y2);
  }
  ctx.lineTo(SCENE_W + 30, baseY);
  ctx.closePath();
}

const FAR_RIDGE = [[-20, 300], [90, 218], [210, 258], [330, 168], [455, 238], [575, 182],
  [690, 252], [800, 286], [880, 306], [960, 272], [1010, 300]];
const MID_RIDGE = [[-20, 356], [110, 292], [240, 330], [370, 262], [500, 322], [625, 278],
  [745, 336], [855, 356], [950, 330], [1010, 356]];
const NEAR_RIDGE = [[-20, 404], [130, 362], [290, 392], [440, 352], [590, 390], [730, 366],
  [860, 398], [1010, 384]];

function drawRidge(ctx, pts, top, bottom, pal, opts) {
  const o = opts || {};
  ridgePath(ctx, pts, SURFACE_Y + 4);
  const g = ctx.createLinearGradient(0, top, 0, SURFACE_Y);
  g.addColorStop(0, o.color);
  g.addColorStop(0.55, mixHex(o.color, bottom, 0.45));
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.save();
  ridgePath(ctx, pts, SURFACE_Y + 4);
  ctx.clip();
  // sunlit slope wash from the sun side
  const sun = o.sun;
  const wash = ctx.createRadialGradient(sun.x, sun.y, 40, sun.x, sun.y, 760);
  wash.addColorStop(0, rgba(pal.sun, 0.34 * pal.glow));
  wash.addColorStop(1, rgba(pal.sun, 0));
  ctx.fillStyle = wash;
  ctx.fillRect(0, top - 40, SCENE_W, SURFACE_Y - top + 60);
  // fine slope texture: short soft strokes following the fall of the land
  ctx.lineCap = 'round';
  for (let i = 0; i < o.texture; i++) {
    const hx = hashNoise(o.seed + i * 1.37) * SCENE_W;
    const hy = top + hashNoise(o.seed + i * 2.91) * (SURFACE_Y - top);
    const len = 14 + hashNoise(o.seed + i * 4.3) * 34;
    const light = hashNoise(o.seed + i * 5.7) > 0.5;
    ctx.strokeStyle = light ? 'rgba(255,230,200,' + (0.05 + pal.glow * 0.05) + ')'
      : 'rgba(10,14,34,0.09)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.quadraticCurveTo(hx + len * 0.5, hy + len * 0.16, hx + len, hy + len * 0.3);
    ctx.stroke();
  }
  // faint contour lines echoing the ridge
  ctx.strokeStyle = 'rgba(255,240,220,0.032)';
  ctx.lineWidth = 1.6;
  for (const dy of [26, 54, 86]) {
    ctx.beginPath();
    const shifted = pts.map(([x, y]) => [x, y + dy]);
    ctx.moveTo(-30, shifted[0][1]);
    for (let i = 0; i < shifted.length - 1; i++) {
      const [x2, y2] = shifted[i + 1];
      const nx = i < shifted.length - 2 ? (x2 + shifted[i + 2][0]) / 2 : x2 + 40;
      const ny = i < shifted.length - 2 ? (y2 + shifted[i + 2][1]) / 2 : y2;
      ctx.quadraticCurveTo(x2, y2, nx, ny);
    }
    ctx.stroke();
  }
  ctx.restore();
  // rim light along the crest
  ctx.save();
  ridgePath(ctx, pts, SURFACE_Y + 4);
  ctx.clip();
  ctx.translate(0, 2.5);
  ridgePath(ctx, pts, SURFACE_Y + 4);
  ctx.strokeStyle = rgba(pal.sun, 0.5 * pal.glow + 0.08);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

function snowCaps(ctx, pal) {
  // soft snow melting into the two highest far peaks — radial falloff,
  // never a hard white triangle
  for (const [x, y, r] of [[330, 172, 74], [575, 186, 62], [90, 222, 48]]) {
    ctx.save();
    ridgePath(ctx, FAR_RIDGE, SURFACE_Y + 4);
    ctx.clip();
    const g = ctx.createRadialGradient(x, y - 6, 2, x, y - 6, r);
    g.addColorStop(0, 'rgba(255,248,238,' + (0.75 - pal.star * 0.3) + ')');
    g.addColorStop(0.55, 'rgba(255,240,228,' + (0.38 - pal.star * 0.15) + ')');
    g.addColorStop(1, 'rgba(255,240,228,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y + 8, r, r * 0.62, 0, 0, 6.29);
    ctx.fill();
    ctx.restore();
  }
}

function fogBand(ctx, y, h, color, alpha) {
  const g = ctx.createLinearGradient(0, y - h, 0, y + h);
  g.addColorStop(0, rgba(color, 0));
  g.addColorStop(0.5, rgba(color, alpha));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, y - h, SCENE_W, h * 2);
}

function pine(ctx, x, baseY, h, color, rim) {
  const w = h * 0.42;
  ctx.fillStyle = color;
  ctx.fillRect(x - h * 0.03, baseY - h * 0.16, h * 0.06, h * 0.16);
  for (let i = 0; i < 3; i++) {
    const ty = baseY - h * (0.12 + i * 0.27);
    const tw = w * (1 - i * 0.26);
    ctx.beginPath();
    ctx.moveTo(x - tw / 2, ty);
    ctx.quadraticCurveTo(x - tw * 0.18, ty - h * 0.2, x, ty - h * 0.34);
    ctx.quadraticCurveTo(x + tw * 0.18, ty - h * 0.2, x + tw / 2, ty);
    ctx.quadraticCurveTo(x, ty + h * 0.05, x - tw / 2, ty);
    ctx.closePath();
    ctx.fill();
  }
  if (rim) {
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, baseY - h * 0.98);
    ctx.quadraticCurveTo(x + w * 0.2, baseY - h * 0.6, x + w * 0.42, baseY - h * 0.14);
    ctx.stroke();
  }
}

function drawSky(ctx, state, pal, sun) {
  const g = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  g.addColorStop(0, pal.skyTop);
  g.addColorStop(0.42, pal.skyMid);
  g.addColorStop(0.74, pal.skyLow);
  g.addColorStop(1, pal.horizon);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SCENE_W, SURFACE_Y + 2);

  if (pal.star > 0.02) {
    for (const s of state.decor.stars) {
      const tw = 0.55 + 0.45 * Math.sin(state.t * 1.6 + s.tw);
      ctx.globalAlpha = pal.star * tw;
      ctx.fillStyle = '#fdf6e0';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, 6.29);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // layered sun glow, then the whole disc
  if (sun.y < SURFACE_Y + 30) {
    for (const [r, a] of [[300, 0.16], [190, 0.22], [110, 0.3]]) {
      const gg = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, r);
      gg.addColorStop(0, rgba(pal.sun, a * pal.glow));
      gg.addColorStop(1, rgba(pal.sun, 0));
      ctx.fillStyle = gg;
      ctx.fillRect(sun.x - r, sun.y - r, r * 2, r * 2);
    }
    const disc = ctx.createRadialGradient(sun.x - 10, sun.y - 12, 4, sun.x, sun.y, 44);
    disc.addColorStop(0, pal.sunCore);
    disc.addColorStop(0.72, pal.sun);
    disc.addColorStop(1, rgba(pal.sun, 0.92));
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, 41, 0, 6.29);
    ctx.fill();
  }

  // moon rises as the sun leaves
  const moonA = clamp01((state.minutes - 1140) / 60);
  if (moonA > 0) {
    const mx = 826, my = 118;
    const mg = ctx.createRadialGradient(mx, my, 4, mx, my, 90);
    mg.addColorStop(0, 'rgba(240,244,255,' + 0.35 * moonA + ')');
    mg.addColorStop(1, 'rgba(240,244,255,0)');
    ctx.fillStyle = mg;
    ctx.fillRect(mx - 90, my - 90, 180, 180);
    ctx.globalAlpha = moonA;
    ctx.fillStyle = '#f4f1e2';
    ctx.beginPath();
    ctx.arc(mx, my, 27, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = 'rgba(190,196,214,0.55)';
    for (const [cx, cy, cr] of [[-8, -6, 6], [7, 4, 4.5], [-2, 11, 3.5], [11, -11, 3]]) {
      ctx.beginPath();
      ctx.arc(mx + cx, my + cy, cr, 0, 6.29);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // clouds: stacked soft puffs, warm lit top, shaded belly
  for (const c of state.decor.clouds) {
    const cx = ((c.x + state.t * c.v) % 1140) - 80;
    const cy = c.y, s = c.s;
    for (let i = 0; i < c.puffs; i++) {
      const px = cx + (hashNoise(c.seed + i * 3.1) - 0.5) * 170 * s;
      const py = cy + (hashNoise(c.seed + i * 7.7) - 0.5) * 34 * s;
      const pr = (18 + hashNoise(c.seed + i * 5.3) * 24) * s;
      if (Math.hypot(px - sun.x, py - sun.y) < 105) continue; // keep the disc clear
      const cg = ctx.createRadialGradient(px, py - pr * 0.35, 2, px, py, pr);
      cg.addColorStop(0, rgba(pal.cloud, 0.62));
      cg.addColorStop(0.7, rgba(mixHex(pal.cloud, pal.cloudShade, 0.55), 0.4));
      cg.addColorStop(1, rgba(pal.cloudShade, 0));
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(px, py, pr * 1.5, pr * 0.62, 0, 0, 6.29);
      ctx.fill();
    }
  }

  // distant birds
  ctx.strokeStyle = 'rgba(30,32,54,' + (0.55 - pal.star * 0.4) + ')';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (const b of state.decor.birds) {
    const bx = ((b.x + state.t * b.v) % 1080) - 50;
    const flap = Math.sin(state.t * 6 + b.ph) * 4 * b.s;
    ctx.beginPath();
    ctx.moveTo(bx - 11 * b.s, b.y + flap);
    ctx.quadraticCurveTo(bx - 4 * b.s, b.y - 4 * b.s, bx, b.y);
    ctx.quadraticCurveTo(bx + 4 * b.s, b.y - 4 * b.s, bx + 11 * b.s, b.y + flap);
    ctx.stroke();
  }
}

function drawMountains(ctx, state, pal, sun) {
  drawRidge(ctx, FAR_RIDGE, 160, mixHex(pal.far, pal.near, 0.4), pal,
    { color: pal.far, sun, texture: 90, seed: 11 });
  snowCaps(ctx, pal);
  fogBand(ctx, 318, 34, pal.fog, 0.34);
  drawRidge(ctx, MID_RIDGE, 252, mixHex(pal.mid, pal.near, 0.5), pal,
    { color: pal.mid, sun, texture: 110, seed: 47 });
  fogBand(ctx, 384, 28, pal.fog, 0.26);
  drawRidge(ctx, NEAR_RIDGE, 344, pal.forest, pal,
    { color: pal.near, sun, texture: 130, seed: 83 });

  // pine forest carpeting the near shore, two depth rows
  const rim = rgba(pal.sun, 0.4 * pal.glow);
  for (let i = 0; i < 150; i++) {
    const x = hashNoise(i * 1.93 + 4) * (SCENE_W + 20) - 10;
    const row = hashNoise(i * 3.41 + 9);
    const baseY = 404 + row * 36;
    const h = 20 + hashNoise(i * 5.13) * 30 + row * 14;
    pine(ctx, x, baseY, h, mixHex(pal.forest, pal.near, row * 0.5), row > 0.72 ? rim : null);
  }
  for (const tr of state.decor.trees) {
    if (tr.x < 330) continue; // keep the dock clearing open
    pine(ctx, tr.x, SURFACE_Y + 3, tr.h * 0.72, mixHex(pal.forest, '#0e1a2c', tr.tone * 0.6),
      tr.tone > 0.6 ? rim : null);
  }
}

function drawWater(ctx, state, pal, sun) {
  const g = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  g.addColorStop(0, pal.wTop);
  g.addColorStop(0.3, pal.wMid);
  g.addColorStop(0.72, mixHex(pal.wMid, pal.wDeep, 0.65));
  g.addColorStop(1, pal.wDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, SURFACE_Y, SCENE_W, H - SURFACE_Y);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, SURFACE_Y, SCENE_W, H - SURFACE_Y);
  ctx.clip();

  // mirrored ridges, softened by distance
  ctx.save();
  ctx.translate(0, SURFACE_Y * 2 + 6);
  ctx.scale(1, -0.52);
  ctx.globalAlpha = 0.16;
  ridgePath(ctx, FAR_RIDGE, SURFACE_Y + 4);
  ctx.fillStyle = pal.far;
  ctx.fill();
  ctx.globalAlpha = 0.2;
  ridgePath(ctx, MID_RIDGE, SURFACE_Y + 4);
  ctx.fillStyle = pal.mid;
  ctx.fill();
  ctx.restore();

  // horizon light band
  const hb = ctx.createLinearGradient(0, SURFACE_Y, 0, SURFACE_Y + 46);
  hb.addColorStop(0, rgba(pal.horizon, 0.5 * pal.glow + 0.12));
  hb.addColorStop(1, rgba(pal.horizon, 0));
  ctx.fillStyle = hb;
  ctx.fillRect(0, SURFACE_Y, SCENE_W, 46);

  // sun glitter path running toward the viewer
  if (sun.y < SURFACE_Y) {
    for (let row = 0; row < 42; row++) {
      const yy = SURFACE_Y + 6 + row * 6.4;
      const spread = 26 + row * 4.6;
      const n = 3 + Math.floor(row / 6);
      for (let i = 0; i < n; i++) {
        const h1 = hashNoise(row * 31.7 + i * 7.3);
        const xx = sun.x + (h1 - 0.5) * 2 * spread;
        const w = 8 + hashNoise(row * 13.1 + i * 3.9) * (14 + row * 0.9);
        const tw = 0.5 + 0.5 * Math.sin(state.t * 2.4 + row * 1.7 + i * 2.9);
        ctx.strokeStyle = rgba(pal.sun, (0.16 + 0.5 * tw) * pal.glow * (1 - row / 58));
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(xx - w / 2, yy);
        ctx.lineTo(xx + w / 2, yy);
        ctx.stroke();
      }
    }
  }

  // general sparkle field
  ctx.lineCap = 'round';
  for (const s of state.decor.sparkles) {
    const tw = 0.5 + 0.5 * Math.sin(state.t * s.sp + s.ph);
    ctx.strokeStyle = 'rgba(255,240,214,' + (0.05 + 0.17 * tw * pal.glow) + ')';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(s.x - s.w / 2, s.y);
    ctx.lineTo(s.x + s.w / 2, s.y);
    ctx.stroke();
  }

  // underwater light shafts at golden hour
  if (pal.glow > 0.55) {
    ctx.fillStyle = rgba(pal.sun, 0.05);
    for (let i = 0; i < 5; i++) {
      const sx = 430 + i * 118;
      ctx.beginPath();
      ctx.moveTo(sx, SURFACE_Y);
      ctx.lineTo(sx + 54, SURFACE_Y);
      ctx.lineTo(sx + 130, H);
      ctx.lineTo(sx + 30, H);
      ctx.closePath();
      ctx.fill();
    }
  }

  // weed beds swaying below the surface
  for (const wd of state.decor.weeds) {
    const sway = Math.sin(state.t * 0.9 + wd.sway) * 7;
    ctx.strokeStyle = 'rgba(' + (24 + wd.tone * 30) + ',' + (86 + wd.tone * 40) + ',70,' +
      (0.34 - pal.star * 0.16) + ')';
    ctx.lineWidth = 3;
    for (let b = 0; b < wd.blades; b++) {
      const bx = wd.x + (b - wd.blades / 2) * 5;
      ctx.beginPath();
      ctx.moveTo(bx, H - 4);
      ctx.bezierCurveTo(bx + sway * 0.3, H - wd.h * 0.4, bx + sway, H - wd.h * 0.75,
        bx + sway * 1.4, H - wd.h);
      ctx.stroke();
    }
  }

  // shadow school cruising under the surface
  for (const f of state.decor.school) {
    const fx = f.x + Math.sin(state.t * 0.22 + f.ph) * 34 * f.dir;
    const fy = f.y + Math.sin(state.t * 0.8 + f.ph) * 5;
    drawFish(ctx, speciesById(f.id), fx, fy, f.len, Math.sin(state.t * 1.4 + f.ph) * 0.06,
      { flip: f.dir < 0, silhouette: mixHex(pal.wDeep, '#0a1226', 0.55), alpha: 0.24 - pal.star * 0.08, detail: false });
  }

  // plankton + rising bubbles
  ctx.fillStyle = 'rgba(255,246,220,' + (0.25 + pal.star * 0.3) + ')';
  for (const p of state.decor.plankton) {
    ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(state.t * 0.7 + p.ph));
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, 6.29);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(230,244,255,0.4)';
  ctx.lineWidth = 1.2;
  for (const b of state.decor.bubbles) {
    const by = SURFACE_Y + 26 + ((b.y - SURFACE_Y + state.t * b.v) % 250);
    ctx.beginPath();
    ctx.arc(b.x + Math.sin(state.t * 2 + b.y) * 3, by, b.r, 0, 6.29);
    ctx.stroke();
  }
  ctx.restore();

  // bright surface line
  const sl = ctx.createLinearGradient(0, 0, SCENE_W, 0);
  sl.addColorStop(0, rgba(pal.horizon, 0.25));
  sl.addColorStop(clamp01(sun.x / SCENE_W), rgba(pal.sun, 0.85 * pal.glow));
  sl.addColorStop(1, rgba(pal.horizon, 0.25));
  ctx.fillStyle = sl;
  ctx.fillRect(0, SURFACE_Y - 1, SCENE_W, 2.4);
}

function drawShoreLife(ctx, state, pal) {
  const spot = state.spot;
  // rocks along the waterline (dense at Rocky Point)
  for (const r of state.decor.rocks) {
    if (spot !== 2 && hashNoise(r.seed) > 0.55) continue;
    if (r.x < 330 && spot !== 2) continue;
    const g = ctx.createLinearGradient(r.x, r.y - r.h, r.x, r.y + r.h * 0.4);
    g.addColorStop(0, mixHex('#7d8494', pal.sun, 0.22 * pal.glow));
    g.addColorStop(1, '#3c4254');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(r.x - r.w / 2, r.y + 4);
    ctx.quadraticCurveTo(r.x - r.w * 0.3, r.y - r.h, r.x - r.w * 0.05, r.y - r.h * 0.92);
    ctx.quadraticCurveTo(r.x + r.w * 0.28, r.y - r.h * 0.8, r.x + r.w / 2, r.y + 4);
    ctx.quadraticCurveTo(r.x, r.y + r.h * 0.3, r.x - r.w / 2, r.y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba(pal.sun, 0.45 * pal.glow);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(r.x - r.w * 0.3, r.y - r.h * 0.86);
    ctx.quadraticCurveTo(r.x, r.y - r.h * 1.02, r.x + r.w * 0.3, r.y - r.h * 0.72);
    ctx.stroke();
  }

  // lily pads with the odd flower (dense in the Reed Shallows)
  for (const l of state.decor.lilies) {
    if (spot === 1 && hashNoise(l.rot * 10) > 0.45) continue;
    ctx.save();
    ctx.translate(l.x, l.y + Math.sin(state.t * 1.1 + l.rot) * 1.6);
    ctx.rotate(l.rot * 0.2);
    const g = ctx.createRadialGradient(-l.r * 0.3, -l.r * 0.2, 2, 0, 0, l.r);
    g.addColorStop(0, mixHex('#5d9c5f', pal.sun, 0.2 * pal.glow));
    g.addColorStop(1, '#2c5a44');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.ellipse(0, 0, l.r, l.r * 0.42, 0, 0.32, 6.29 - 0.32);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(220,255,220,0.25)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, l.r * 0.72, l.r * 0.3, 0, 0.4, 6.29 - 0.4);
    ctx.stroke();
    if (l.flower) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 6.28;
        ctx.fillStyle = i % 2 ? '#f6c9d4' : '#fdf0f2';
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 5, -3 + Math.sin(a) * 2.4, 6, 3.4, a, 0, 6.29);
        ctx.fill();
      }
      ctx.fillStyle = '#f2c14e';
      ctx.beginPath();
      ctx.arc(0, -3, 3, 0, 6.29);
      ctx.fill();
    }
    ctx.restore();
  }

  // reed fringe: tall at the frame edges, sparse mid-lake
  const reedColor = mixHex('#3d6b4a', pal.near, 0.35);
  for (const r of state.decor.reeds) {
    const edge = r.x < 300 || r.x > 830;
    if (!edge && spot !== 0) continue;
    if (!edge && hashNoise(r.x) > 0.4) continue;
    const h = r.h * (edge ? 1.15 : 0.7);
    const sway = Math.sin(state.t * 1.2 + r.x * 0.05) * 4;
    for (let b = -1; b <= 1; b++) {
      const bx = r.x + b * 6;
      const lean = r.lean + sway + b * 7;
      ctx.strokeStyle = b === 0 ? reedColor : mixHex(reedColor, '#16283c', 0.4);
      ctx.lineWidth = b === 0 ? 3.4 : 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx, SURFACE_Y + 16);
      ctx.quadraticCurveTo(bx + lean * 0.4, SURFACE_Y + 16 - h * 0.6, bx + lean, SURFACE_Y + 16 - h);
      ctx.stroke();
      if (b === 0 && r.head) {
        ctx.fillStyle = mixHex('#6b4a2e', pal.sun, 0.18 * pal.glow);
        ctx.beginPath();
        ctx.ellipse(bx + lean * 0.94, SURFACE_Y + 22 - h, 4.4, 13, lean * 0.012, 0, 6.29);
        ctx.fill();
      }
    }
  }
}

function rodPose(state) {
  const hands = { x: 262, y: 372 };
  let tip = { x: 438, y: 212 };
  const ph = state.phase;
  if (ph === 'charging') {
    const p = state.power;
    tip = { x: 438 - p * 150, y: 212 - p * 66 };
  } else if (ph === 'casting') {
    tip = { x: 462, y: 196 };
  } else if (ph === 'hooked' || ph === 'caught') {
    const bend = state.displayTension != null ? state.displayTension
      : (state.hooked ? state.hooked.tension : 0.5);
    // Tip stays high and left of the hero mouth so the taut line reads as
    // one clear diagonal from rod tip straight into the koi's mouth.
    tip = { x: 436 + bend * 12, y: 208 + bend * 34 };
  } else if (ph === 'bite') {
    tip = { x: 444, y: 224 };
  } else {
    tip = { x: 438, y: 212 + Math.sin(state.t * 1.3) * 3 };
  }
  return { hands, tip };
}

export function rodTip(state) {
  return rodPose(state).tip;
}

function drawDock(ctx, state, pal) {
  // posts dropping into the water
  for (const px of [36, 150, 262, 338]) {
    const g = ctx.createLinearGradient(px, DOCK_Y, px + 20, DOCK_Y);
    g.addColorStop(0, '#4a3626');
    g.addColorStop(0.5, '#6b4e33');
    g.addColorStop(1, '#38281b');
    ctx.fillStyle = g;
    ctx.fillRect(px, DOCK_Y - 6, 20, 118);
    ctx.strokeStyle = 'rgba(255,240,214,0.28)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(px + 10, SURFACE_Y + 42, 26, 5, 0, 0, 6.29);
    ctx.stroke();
    // post cap + wobbly reflection streak below the waterline
    ctx.fillStyle = '#2e2118';
    ctx.fillRect(px - 2, DOCK_Y - 12, 24, 7);
    ctx.fillStyle = 'rgba(30,24,34,0.32)';
    for (let i = 0; i < 5; i++) {
      ctx.fillRect(px + 2 + Math.sin(i * 2.1 + px) * 3, SURFACE_Y + 48 + i * 13, 15 - i * 2, 5);
    }
  }
  // cross braces between posts + dock shadow pooling on the water
  ctx.strokeStyle = 'rgba(52,36,24,0.85)';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  for (const [x1, x2] of [[46, 160], [160, 272], [272, 348]]) {
    ctx.beginPath();
    ctx.moveTo(x1, DOCK_Y + 62);
    ctx.lineTo(x2, DOCK_Y + 6);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(16,18,38,0.3)';
  ctx.beginPath();
  ctx.ellipse(180, SURFACE_Y + 92, 210, 26, 0.04, 0, 6.29);
  ctx.fill();
  // deck in gentle perspective
  const deck = ctx.createLinearGradient(0, DOCK_Y - 14, 0, DOCK_Y + 44);
  deck.addColorStop(0, mixHex('#8a6544', pal.sun, 0.16 * pal.glow));
  deck.addColorStop(1, '#543c28');
  ctx.fillStyle = deck;
  ctx.beginPath();
  ctx.moveTo(-10, DOCK_Y + 34);
  ctx.lineTo(356, DOCK_Y - 12);
  ctx.lineTo(372, DOCK_Y + 6);
  ctx.lineTo(30, DOCK_Y + 58);
  ctx.lineTo(-10, DOCK_Y + 52);
  ctx.closePath();
  ctx.fill();
  // plank seams + grain
  ctx.strokeStyle = 'rgba(40,26,16,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    ctx.beginPath();
    ctx.moveTo(lerp(-6, 30, t), lerp(DOCK_Y + 36, DOCK_Y + 56, t));
    ctx.lineTo(lerp(356, 372, t), lerp(DOCK_Y - 10, DOCK_Y + 6, t));
    ctx.stroke();
  }
  for (let i = 0; i < 26; i++) {
    const gx = hashNoise(i * 3.3) * 340;
    const gy = DOCK_Y - 4 + hashNoise(i * 7.1) * 44 - gx * 0.1;
    ctx.strokeStyle = 'rgba(255,226,190,' + (0.06 + hashNoise(i) * 0.08) + ')';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + 22 + hashNoise(i * 9) * 30, gy - 3);
    ctx.stroke();
  }
  // warm rim along the deck edge
  ctx.strokeStyle = rgba(pal.sun, 0.55 * pal.glow + 0.1);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-8, DOCK_Y + 34);
  ctx.lineTo(356, DOCK_Y - 12);
  ctx.stroke();

  // green tackle box with brass latches and a stencilled label
  const tg = ctx.createLinearGradient(92, DOCK_Y - 46, 92, DOCK_Y);
  tg.addColorStop(0, mixHex('#4e7050', pal.sun, 0.2 * pal.glow));
  tg.addColorStop(1, '#2e4a34');
  ctx.fillStyle = tg;
  ctx.beginPath();
  ctx.roundRect(92, DOCK_Y - 38, 68, 38, 5);
  ctx.fill();
  ctx.fillStyle = mixHex('#5d8260', pal.sun, 0.22 * pal.glow);
  ctx.beginPath();
  ctx.roundRect(92, DOCK_Y - 48, 68, 16, 5);
  ctx.fill();
  ctx.strokeStyle = '#1e3324';
  ctx.lineWidth = 2;
  ctx.strokeRect(97, DOCK_Y - 29, 58, 24);
  ctx.fillStyle = '#e8dcc0';
  ctx.font = '700 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TACKLE', 126, DOCK_Y - 17);
  ctx.fillStyle = '#e8c96b';
  ctx.fillRect(104, DOCK_Y - 36, 8, 10);
  ctx.fillRect(140, DOCK_Y - 36, 8, 10);
  ctx.strokeStyle = '#2c2620';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.arc(126, DOCK_Y - 48, 14, Math.PI, 0);
  ctx.stroke();
  // bucket of caught fish, one tail still flipping out of the top
  const bk = ctx.createLinearGradient(288, DOCK_Y - 36, 330, DOCK_Y);
  bk.addColorStop(0, '#93a5ae');
  bk.addColorStop(0.5, '#667985');
  bk.addColorStop(1, '#46555f');
  ctx.fillStyle = bk;
  ctx.beginPath();
  ctx.moveTo(288, DOCK_Y - 34);
  ctx.lineTo(332, DOCK_Y - 34);
  ctx.lineTo(326, DOCK_Y + 4);
  ctx.lineTo(294, DOCK_Y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,40,48,0.6)';
  ctx.lineWidth = 2;
  for (const ry of [-22, -8]) {
    ctx.beginPath();
    ctx.moveTo(290, DOCK_Y + ry);
    ctx.lineTo(330, DOCK_Y + ry);
    ctx.stroke();
  }
  ctx.fillStyle = '#2c4450';
  ctx.beginPath();
  ctx.ellipse(310, DOCK_Y - 34, 22, 5.4, 0, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = 'rgba(190,228,240,0.75)';
  ctx.beginPath();
  ctx.ellipse(310, DOCK_Y - 35, 18, 3.8, 0, 0, 6.29);
  ctx.fill();
  drawFish(ctx, speciesById('perch'), 308, DOCK_Y - 42, 50, 1.15, { detail: true });
  ctx.strokeStyle = '#39424e';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(310, DOCK_Y - 34, 21, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  // coiled rope + bait jar beside the angler's boots
  ctx.strokeStyle = '#c9a86b';
  ctx.lineWidth = 3.4;
  for (const rr of [15, 10, 5.5]) {
    ctx.beginPath();
    ctx.ellipse(186, DOCK_Y + 8, rr, rr * 0.36, 0, 0, 6.29);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(220,238,240,0.55)';
  ctx.beginPath();
  ctx.roundRect(204, DOCK_Y - 18, 18, 22, 4);
  ctx.fill();
  ctx.fillStyle = '#a83a2e';
  ctx.fillRect(203, DOCK_Y - 22, 20, 6);
  ctx.fillStyle = '#7d5a3a';
  ctx.beginPath();
  ctx.ellipse(213, DOCK_Y - 4, 6, 4, 0.4, 0, 6.29);
  ctx.fill();

  // lantern on the near post, lit as the light goes
  const lit = clamp01((state.minutes - 1020) / 90);
  const lx = 52, ly = DOCK_Y - 62;
  ctx.strokeStyle = '#2c2620';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(lx, DOCK_Y - 6);
  ctx.lineTo(lx, ly + 20);
  ctx.stroke();
  if (lit > 0) {
    const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 86);
    lg.addColorStop(0, 'rgba(255,196,110,' + 0.5 * lit + ')');
    lg.addColorStop(1, 'rgba(255,196,110,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(lx - 86, ly - 86, 172, 172);
  }
  ctx.fillStyle = lit > 0.3 ? '#ffe3a0' : '#8a94a0';
  ctx.beginPath();
  ctx.roundRect(lx - 12, ly - 16, 24, 32, 5);
  ctx.fill();
  if (lit > 0.3) {
    ctx.fillStyle = '#fff6da';
    ctx.beginPath();
    ctx.ellipse(lx, ly + 2, 5, 9, 0, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#f28c3a';
    ctx.beginPath();
    ctx.ellipse(lx, ly + 6, 2.8, 5, 0, 0, 6.29);
    ctx.fill();
  }
  ctx.strokeStyle = '#2c2620';
  ctx.lineWidth = 3;
  ctx.strokeRect(lx - 12, ly - 16, 24, 32);
  ctx.beginPath();
  ctx.moveTo(lx, ly - 16);
  ctx.lineTo(lx, ly + 16);
  ctx.stroke();
  ctx.fillStyle = '#2c2620';
  ctx.beginPath();
  ctx.moveTo(lx - 17, ly - 16);
  ctx.lineTo(lx, ly - 32);
  ctx.lineTo(lx + 17, ly - 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(lx - 14, ly + 16, 28, 6);
}

function drawAngler(ctx, state, pal, pose) {
  const lean = state.phase === 'caught' || state.phase === 'hooked' ? -0.07
    : state.phase === 'charging' ? 0.05 : -0.02;
  ctx.save();
  ctx.translate(228, DOCK_Y - 8);
  ctx.rotate(lean);
  // soft shadow on the deck
  ctx.fillStyle = 'rgba(20,14,10,0.35)';
  ctx.beginPath();
  ctx.ellipse(6, 6, 52, 9, 0, 0, 6.29);
  ctx.fill();
  // wader legs: slate trousers, darker knee shading, tall rubber boots
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#46586e';
  ctx.lineWidth = 19;
  ctx.beginPath();
  ctx.moveTo(-6, -82);
  ctx.quadraticCurveTo(-14, -48, -17, -14);
  ctx.stroke();
  ctx.strokeStyle = '#3d4f63';
  ctx.beginPath();
  ctx.moveTo(10, -82);
  ctx.quadraticCurveTo(20, -50, 27, -16);
  ctx.stroke();
  ctx.strokeStyle = rgba(pal.sun, 0.5 * pal.glow);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(19, -78);
  ctx.quadraticCurveTo(28, -48, 34, -20);
  ctx.stroke();
  for (const bx of [-27, 17]) {
    const bg = ctx.createLinearGradient(bx, -34, bx + 24, -34);
    bg.addColorStop(0, '#3a4a3a');
    bg.addColorStop(0.55, '#2c3a2e');
    bg.addColorStop(1, '#1e2a20');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(bx, -36, 22, 30, 5);
    ctx.fill();
    ctx.fillStyle = '#243024';
    ctx.beginPath();
    ctx.roundRect(bx - 2, -13, 36, 13, 5);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,226,180,0.35)';
    ctx.fillRect(bx + 3, -34, 4, 24);
  }
  // rust shirt under a two-tone green fishing vest
  const jg = ctx.createLinearGradient(-24, -168, 30, -70);
  jg.addColorStop(0, mixHex('#c95f3a', pal.sun, 0.22 * pal.glow));
  jg.addColorStop(0.55, '#a84a30');
  jg.addColorStop(1, '#7d3626');
  ctx.fillStyle = jg;
  ctx.beginPath();
  ctx.moveTo(-22, -162);
  ctx.bezierCurveTo(4, -178, 28, -168, 32, -140);
  ctx.bezierCurveTo(36, -112, 30, -88, 24, -70);
  ctx.lineTo(-18, -68);
  ctx.bezierCurveTo(-26, -104, -28, -136, -22, -162);
  ctx.closePath();
  ctx.fill();
  const vg = ctx.createLinearGradient(-24, -166, 32, -72);
  vg.addColorStop(0, mixHex('#5d7d43', pal.sun, 0.28 * pal.glow));
  vg.addColorStop(0.55, '#47643a');
  vg.addColorStop(1, '#31492c');
  ctx.fillStyle = vg;
  ctx.beginPath();
  ctx.moveTo(-22, -160);
  ctx.bezierCurveTo(-6, -170, 2, -168, 4, -150);
  ctx.lineTo(2, -70);
  ctx.lineTo(-18, -68);
  ctx.bezierCurveTo(-26, -102, -28, -134, -22, -160);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(32, -140);
  ctx.bezierCurveTo(36, -112, 30, -88, 24, -70);
  ctx.lineTo(12, -70);
  ctx.lineTo(14, -152);
  ctx.bezierCurveTo(22, -158, 30, -152, 32, -140);
  ctx.closePath();
  ctx.fill();
  // vest pockets with flaps, zipper teeth, lure pinned to the chest
  for (const [px, py] of [[-20, -126], [-19, -98], [13, -122], [12, -94]]) {
    ctx.fillStyle = 'rgba(24,38,22,0.55)';
    ctx.beginPath();
    ctx.roundRect(px, py, 19, 20, 3);
    ctx.fill();
    ctx.fillStyle = mixHex('#6b8c4e', pal.sun, 0.2 * pal.glow);
    ctx.beginPath();
    ctx.roundRect(px - 1, py - 4, 21, 8, 3);
    ctx.fill();
    ctx.fillStyle = '#d9c98a';
    ctx.beginPath();
    ctx.arc(px + 9.5, py, 2, 0, 6.29);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(230,224,196,0.8)';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(8, -154);
  ctx.lineTo(7, -72);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#e8b93e';
  ctx.beginPath();
  ctx.ellipse(-8, -140, 7, 3.6, 0.7, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#d93a2b';
  ctx.beginPath();
  ctx.arc(-13, -144, 2.6, 0, 6.29);
  ctx.fill();
  // belt with brass buckle
  ctx.fillStyle = '#3a2a1c';
  ctx.fillRect(-19, -80, 45, 9);
  ctx.strokeStyle = '#e8c96b';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(0, -79, 11, 7);
  // scarf
  ctx.strokeStyle = '#e8b93e';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-8, -164);
  ctx.quadraticCurveTo(10, -156, 22, -164);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(14, -160);
  ctx.quadraticCurveTo(26, -138, 20, -118 + Math.sin(state.t * 2.2) * 3);
  ctx.stroke();
  // profile head facing the fish: nose, brow, eye, grin, ear, stubble jaw
  const fg = ctx.createLinearGradient(-12, -200, 26, -164);
  fg.addColorStop(0, mixHex('#f0c096', pal.sun, 0.18 * pal.glow));
  fg.addColorStop(1, '#cf8f62');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(-10, -196);
  ctx.bezierCurveTo(6, -204, 20, -198, 22, -188);
  ctx.lineTo(27, -180);
  ctx.quadraticCurveTo(22, -176, 21, -173);
  ctx.bezierCurveTo(24, -166, 18, -160, 8, -159);
  ctx.bezierCurveTo(-4, -158, -12, -166, -13, -180);
  ctx.bezierCurveTo(-14, -188, -13, -193, -10, -196);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(90,52,34,0.55)';
  ctx.beginPath();
  ctx.ellipse(10, -164, 11, 6, 0.25, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.ellipse(1, -181, 4.6, 6, 0, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,70,44,0.7)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(1, -181, 2.6, -0.6, 2.2);
  ctx.stroke();
  ctx.fillStyle = '#241a14';
  ctx.beginPath();
  ctx.arc(15, -186, 2.5, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = '#4a3421';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(10, -192);
  ctx.quadraticCurveTo(16, -194, 20, -191);
  ctx.stroke();
  ctx.strokeStyle = '#7d4630';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(14, -170, 6, 0.25, 1.65);
  ctx.stroke();
  ctx.fillStyle = 'rgba(240,140,100,0.5)';
  ctx.beginPath();
  ctx.ellipse(12, -176, 5.4, 3.4, 0.2, 0, 6.29);
  ctx.fill();
  // hair tuft under the hat at the back
  ctx.fillStyle = '#4a3421';
  ctx.beginPath();
  ctx.ellipse(-9, -186, 6, 10, 0.25, 0, 6.29);
  ctx.fill();
  // wide-brim hat: shaded underside, lit crown, red band, feather
  ctx.fillStyle = '#8a6234';
  ctx.beginPath();
  ctx.ellipse(5, -193, 37, 8.6, -0.07, 0, 6.29);
  ctx.fill();
  const hg = ctx.createLinearGradient(-30, -220, 38, -192);
  hg.addColorStop(0, mixHex('#e0b269', pal.sun, 0.3 * pal.glow));
  hg.addColorStop(1, '#a87c3e');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.ellipse(5, -196, 37, 8, -0.07, 0, 6.29);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-15, -196);
  ctx.bezierCurveTo(-13, -222, 23, -222, 25, -196);
  ctx.quadraticCurveTo(5, -190, -15, -196);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(122,84,40,0.55)';
  ctx.lineWidth = 1.6;
  for (const rx of [-8, 2, 12]) {
    ctx.beginPath();
    ctx.moveTo(rx, -218);
    ctx.quadraticCurveTo(rx + 2, -206, rx + 3, -197);
    ctx.stroke();
  }
  ctx.fillStyle = '#a83a2e';
  ctx.beginPath();
  ctx.moveTo(-15, -201);
  ctx.quadraticCurveTo(5, -195, 25, -201);
  ctx.lineTo(25, -194);
  ctx.quadraticCurveTo(5, -188, -15, -194);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5d7d43';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(-12, -202);
  ctx.quadraticCurveTo(-22, -220, -15, -234);
  ctx.stroke();
  ctx.strokeStyle = '#e8b93e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-13, -206);
  ctx.quadraticCurveTo(-20, -220, -15, -232);
  ctx.stroke();
  // arms reaching to the rod grip (pose.hands in scene space)
  const hx = pose.hands.x - 228, hy = pose.hands.y - (DOCK_Y - 8);
  ctx.strokeStyle = '#7d3626';
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(4, -140);
  ctx.quadraticCurveTo(24, -110, hx - 16, hy + 12);
  ctx.stroke();
  ctx.strokeStyle = mixHex('#b5502f', pal.sun, 0.2 * pal.glow);
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(20, -150);
  ctx.quadraticCurveTo(40, -126, hx, hy + 4);
  ctx.stroke();
  ctx.strokeStyle = rgba(pal.sun, 0.55 * pal.glow);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(24, -154);
  ctx.quadraticCurveTo(42, -130, hx + 2, hy - 1);
  ctx.stroke();
  // rolled cuffs, then hands wrapped on the cork grip
  ctx.strokeStyle = '#e8dcc0';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(hx - 9, hy + 1);
  ctx.lineTo(hx - 4, hy + 5);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(hx - 24, hy + 9);
  ctx.lineTo(hx - 19, hy + 13);
  ctx.stroke();
  ctx.fillStyle = '#eebd94';
  ctx.beginPath();
  ctx.ellipse(hx, hy + 4, 9, 7.4, 0.5, 0, 6.29);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(hx - 16, hy + 12, 8.4, 7, 0.5, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,86,52,0.8)';
  ctx.lineWidth = 1.7;
  for (const fx of [-4, 0, 4]) {
    ctx.beginPath();
    ctx.moveTo(hx + fx, hy - 1);
    ctx.quadraticCurveTo(hx + fx + 2, hy + 4, hx + fx, hy + 9);
    ctx.stroke();
  }
  // rim light down the sun side
  ctx.strokeStyle = rgba(pal.sun, 0.65 * pal.glow + 0.1);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(28, -196);
  ctx.bezierCurveTo(34, -160, 34, -112, 24, -76);
  ctx.stroke();
  ctx.restore();
}

function drawRodAndLine(ctx, state, pal, pose) {
  const rod = RODS[state.gear.rod];
  const { hands, tip } = pose;
  // rod blank, bent under load
  const midX = (hands.x + tip.x) / 2 + 14;
  const midY = (hands.y + tip.y) / 2 - 20;
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(20,16,14,0.45)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(hands.x - 26, hands.y + 16);
  ctx.quadraticCurveTo(midX, midY, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = rod.color;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(hands.x - 26, hands.y + 16);
  ctx.quadraticCurveTo(midX, midY, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = rgba(pal.sun, 0.5 * pal.glow);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(hands.x - 24, hands.y + 13);
  ctx.quadraticCurveTo(midX, midY - 3, tip.x, tip.y - 2);
  ctx.stroke();
  // cork grip + reel
  ctx.strokeStyle = '#c9a06b';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(hands.x - 30, hands.y + 18);
  ctx.lineTo(hands.x + 14, hands.y - 6);
  ctx.stroke();
  // spinning reel: body, spool with wound line, bail arm, crank handle
  ctx.fillStyle = '#2e3742';
  ctx.beginPath();
  ctx.roundRect(hands.x - 14, hands.y + 4, 24, 26, 6);
  ctx.fill();
  ctx.fillStyle = '#c9d2da';
  ctx.beginPath();
  ctx.arc(hands.x - 2, hands.y + 17, 10.5, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#e8b93e';
  ctx.beginPath();
  ctx.arc(hands.x - 2, hands.y + 17, 7, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#39424e';
  ctx.beginPath();
  ctx.arc(hands.x - 2, hands.y + 17, 3.2, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = '#dfe7ee';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(hands.x - 2, hands.y + 15, 13.5, -0.4, 2.5);
  ctx.stroke();
  ctx.strokeStyle = '#2e3742';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(hands.x + 8, hands.y + 24);
  ctx.lineTo(hands.x + 20, hands.y + 34);
  ctx.stroke();
  ctx.fillStyle = '#8a5a34';
  ctx.beginPath();
  ctx.ellipse(hands.x + 23, hands.y + 36, 7, 4.4, 0.7, 0, 6.29);
  ctx.fill();
  // guides
  ctx.strokeStyle = 'rgba(220,228,236,0.85)';
  ctx.lineWidth = 1.6;
  for (const t of [0.45, 0.68, 0.86, 1]) {
    const gx = (1 - t) * (1 - t) * (hands.x - 26) + 2 * (1 - t) * t * midX + t * t * tip.x;
    const gy = (1 - t) * (1 - t) * (hands.y + 16) + 2 * (1 - t) * t * midY + t * t * tip.y;
    ctx.beginPath();
    ctx.arc(gx, gy + 4, 4.4 - t * 1.6, 0, 6.29);
    ctx.stroke();
  }

  // where the line ends
  let target = null, taut = false;
  const ph = state.phase;
  if (ph === 'caught' && state.caughtPose) {
    const p = state.caughtPose;
    target = mouthPos(p.x, p.y, p.len, p.angle, true);
    taut = true;
  } else if (ph === 'hooked' && state.hooked) {
    const h = state.hooked;
    target = mouthPos(h.fishX, h.fishY, 150 + h.kg * 30, h.angle, false);
    taut = true;
  } else if (ph !== 'charging') {
    target = { x: state.bobber.x, y: state.bobber.y + state.bobber.dip };
  }
  if (target) {
    const sag = taut ? 0 : 46 + Math.abs(target.x - tip.x) * 0.06;
    // Taut line is a dead-straight, double-stroked diagonal: dark casing
    // plus a bright core, thick enough to survive a 768px thumbnail.
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(20,22,42,0.72)';
    ctx.lineWidth = taut ? 5 : 2.8;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    if (taut) ctx.lineTo(target.x, target.y);
    else ctx.quadraticCurveTo((tip.x + target.x) / 2, (tip.y + target.y) / 2 + sag, target.x, target.y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,253,242,0.98)';
    ctx.lineWidth = taut ? 2.7 : 1.5;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    if (taut) ctx.lineTo(target.x, target.y);
    else ctx.quadraticCurveTo((tip.x + target.x) / 2, (tip.y + target.y) / 2 + sag, target.x, target.y);
    ctx.stroke();
    if (ph === 'caught') {
      // gold lure bead + hook ring exactly on the mouth: the full stop
      // that proves the line ends in the fish.
      ctx.fillStyle = '#f2c14e';
      ctx.beginPath();
      ctx.arc(target.x, target.y, 6.4, 0, 6.29);
      ctx.fill();
      ctx.strokeStyle = '#7d4a10';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#fff3cf';
      ctx.beginPath();
      ctx.arc(target.x - 2, target.y - 2.2, 2, 0, 6.29);
      ctx.fill();
      ctx.strokeStyle = '#eef3f7';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(target.x + 3, target.y + 8, 6, 0.4, 4.4);
      ctx.stroke();
    }
  }
  return target;
}

function drawBobber(ctx, state, pal) {
  const ph = state.phase;
  if (ph === 'caught' || ph === 'hooked' || ph === 'charging') return;
  const b = state.bobber;
  const y = b.y + b.dip + (ph === 'idle' ? Math.sin(state.t * 1.8) * 2 : 0);
  // ripple rings
  ctx.strokeStyle = 'rgba(255,244,220,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const rr = 16 + i * 15 + Math.sin(state.t * 2.4 - i) * 3;
    ctx.globalAlpha = 0.55 - i * 0.16;
    ctx.beginPath();
    ctx.ellipse(b.x, SURFACE_Y + 5, rr, rr * 0.26, 0, 0, 6.29);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // stem + body
  ctx.strokeStyle = '#e8e2d2';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(b.x, y - 4);
  ctx.lineTo(b.x, y - 22);
  ctx.stroke();
  const g = ctx.createRadialGradient(b.x - 4, y - 5, 2, b.x, y, 13);
  g.addColorStop(0, '#ff8a6b');
  g.addColorStop(0.55, '#d93a2b');
  g.addColorStop(1, '#8f1f16');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(b.x, y, 12, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#fdf6e9';
  ctx.beginPath();
  ctx.arc(b.x, y, 12, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(b.x - 4, y - 6, 3.2, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#d93a2b';
  ctx.beginPath();
  ctx.arc(b.x, y - 23, 4.4, 0, 6.29);
  ctx.fill();

  if (ph === 'bite') {
    // the strike signal: a bold badge, no blinking
    const bx = b.x + 34, by = y - 74;
    ctx.fillStyle = 'rgba(24,22,44,0.55)';
    ctx.beginPath();
    ctx.arc(bx + 3, by + 5, 27, 0, 6.29);
    ctx.fill();
    const bg = ctx.createRadialGradient(bx - 8, by - 10, 4, bx, by, 28);
    bg.addColorStop(0, '#ffe9a8');
    bg.addColorStop(1, '#f2a541');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(bx, by, 27, 0, 6.29);
    ctx.fill();
    ctx.strokeStyle = '#8f5a1e';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#5c3410';
    ctx.font = '900 40px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', bx, by + 2);
    ctx.beginPath();
    ctx.moveTo(bx - 14, by + 22);
    ctx.lineTo(b.x + 8, y - 26);
    ctx.lineTo(bx + 8, by + 25);
    ctx.closePath();
    ctx.fillStyle = '#f2a541';
    ctx.fill();
  }
}

function splashAt(ctx, cx, cy, scale, seed, pal) {
  // bright foam collar, layered so the entry point glows against the water
  for (let i = 0; i < 22; i++) {
    const fx = cx + (hashNoise(seed + i * 3.7) - 0.5) * 250 * scale;
    const fw = (18 + hashNoise(seed + i * 6.1) * 54) * scale;
    ctx.fillStyle = 'rgba(255,252,242,' + (0.2 + hashNoise(seed + i) * 0.38) + ')';
    ctx.beginPath();
    ctx.ellipse(fx, cy + hashNoise(seed + i * 8.3) * 14 * scale, fw, fw * 0.2, 0, 0, 6.29);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,252,242,0.65)';
  ctx.lineWidth = 3;
  for (const rr of [70, 118, 168]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy + 6, rr * scale, rr * 0.2 * scale, 0, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }
  // tall crown jets: thick white core over a soft sunlit halo stroke
  ctx.lineCap = 'round';
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < 13; i++) {
      const a = -Math.PI * (0.08 + hashNoise(seed + i * 4.9) * 0.84);
      const len = (58 + hashNoise(seed + i * 2.3) * 118) * scale;
      const sx = cx + (hashNoise(seed + i * 7.7) - 0.5) * 110 * scale;
      ctx.strokeStyle = pass === 0 ? rgba(pal.sun, 0.35) : 'rgba(255,252,242,0.92)';
      ctx.lineWidth = (pass === 0 ? 7 : 3.2) + hashNoise(seed + i) * 2.6;
      ctx.beginPath();
      ctx.moveTo(sx, cy);
      ctx.quadraticCurveTo(sx + Math.cos(a) * len * 0.5, cy + Math.sin(a) * len * 1.08,
        sx + Math.cos(a) * len * 1.22, cy + Math.sin(a) * len * 0.3);
      ctx.stroke();
    }
  }
  // droplets flying wide and high, sunlit, some elongated mid-flight
  for (let i = 0; i < 120; i++) {
    const a = -Math.PI * (0.03 + hashNoise(seed + i * 1.31) * 0.94);
    const dist = (30 + hashNoise(seed + i * 2.17) * 190) * scale;
    const dx = cx + Math.cos(a) * dist * 1.3;
    const dy = cy + Math.sin(a) * dist * 0.9 + dist * dist * 0.0011 * scale;
    const r = 1.6 + hashNoise(seed + i * 3.53) * 4.2;
    ctx.fillStyle = hashNoise(seed + i * 5.9) > 0.4
      ? 'rgba(255,253,246,0.96)' : rgba(pal.sun, 0.9);
    ctx.beginPath();
    ctx.ellipse(dx, dy, r * 0.75, r * 1.25, Math.cos(a) * 0.5, 0, 6.29);
    ctx.fill();
  }
}

function drawRipplesParticles(ctx, state) {
  for (const r of state.ripples) {
    const a = 0.55 * (1 - r.t / r.dur);
    ctx.strokeStyle = 'rgba(255,246,226,' + a + ')';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.24, 0, 0, 6.29);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,246,226,' + a * 0.55 + ')';
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r * 0.68, r.r * 0.16, 0, 0, 6.29);
    ctx.stroke();
  }
  for (const p of state.particles) {
    const a = 1 - p.t / p.life;
    ctx.fillStyle = p.kind === 'foam'
      ? 'rgba(255,250,238,' + a * 0.9 + ')' : 'rgba(220,240,255,' + a * 0.9 + ')';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, 6.29);
    ctx.fill();
  }
}

function drawHeroFish(ctx, state, pal) {
  if (state.phase === 'caught' && state.caughtPose) {
    const p = state.caughtPose;
    // Flipped so the head turns back toward the angler, mouth up-left on
    // the line, body arcing down-right, tail still leaving the water.
    const angle = p.angle;
    ctx.fillStyle = 'rgba(14,18,40,0.34)';
    ctx.beginPath();
    ctx.ellipse(p.x + 30, SURFACE_Y + 36, p.len * 0.44, 17, 0, 0, 6.29);
    ctx.fill();
    drawFish(ctx, p.species, p.x + 14, SURFACE_Y + 44, p.len * 0.9, 0.05,
      { flip: true, silhouette: mixHex(pal.wDeep, '#0a1226', 0.4), alpha: 0.28, detail: false });
    splashAt(ctx, p.x + p.len * 0.34, SURFACE_Y + 6, 1.45, 31, pal);
    splashAt(ctx, p.x - p.len * 0.02, SURFACE_Y + 9, 0.95, 77, pal);
    drawFish(ctx, p.species, p.x, p.y, p.len, angle,
      { flip: true, hero: true, openMouth: true, rim: rgba(pal.sun, 0.95) });
    // sheets of droplets trailing off belly, fins and tail
    for (let i = 0; i < 46; i++) {
      const t = hashNoise(i * 2.71 + 6);
      const dx = p.x - p.len * 0.34 + t * p.len * 0.95;
      const dy = p.y + 6 + t * 74 + hashNoise(i * 4.13) * 62;
      ctx.fillStyle = 'rgba(255,252,242,' + (0.55 + hashNoise(i) * 0.45) + ')';
      ctx.beginPath();
      ctx.ellipse(dx, dy, 1.5 + hashNoise(i * 6.7) * 2.2, 2.4 + hashNoise(i * 6.7) * 3.4, 0.3, 0, 6.29);
      ctx.fill();
    }
  } else if (state.phase === 'hooked' && state.hooked) {
    const h = state.hooked;
    const len = 150 + h.kg * 30;
    if (h.fishY < SURFACE_Y + 10) splashAt(ctx, h.fishX, SURFACE_Y + 5, 0.55, 53, pal);
    drawFish(ctx, h.species, h.fishX, h.fishY, len, h.angle,
      { alpha: h.fishY > SURFACE_Y + 26 ? 0.82 : 1, rim: rgba(pal.sun, 0.8) });
  }
}

function drawForeground(ctx, state, pal) {
  // mid-distance reed bed across the bottom: warm green, sun-rimmed,
  // tallest toward the edges so the splash stays the centre of attention
  for (let i = 0; i < 90; i++) {
    const bx = hashNoise(i * 2.39 + 14) * SCENE_W;
    const edgeBoost = Math.abs(bx - SCENE_W / 2) / (SCENE_W / 2);
    // keep the dock, tackle box and lantern clear of the mid reed bed
    const dockClear = bx < 380 ? 0.42 : 1;
    const h = (52 + hashNoise(i * 3.83 + 5) * 78 + edgeBoost * edgeBoost * 92) * dockClear;
    const lean = (hashNoise(i * 5.17) - 0.5) * 34 + Math.sin(state.t * 1.15 + i * 0.7) * 4;
    ctx.strokeStyle = mixHex('#2e5a42', pal.sun, 0.14 * pal.glow + hashNoise(i * 7.1) * 0.1);
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx, H + 6);
    ctx.quadraticCurveTo(bx + lean * 0.3, H - h * 0.6, bx + lean, H - h);
    ctx.stroke();
    ctx.strokeStyle = rgba(pal.sun, 0.4 * pal.glow);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(bx + 2, H + 6);
    ctx.quadraticCurveTo(bx + lean * 0.3 + 2, H - h * 0.6, bx + lean + 2, H - h);
    ctx.stroke();
    if (hashNoise(i * 8.93 + 3) > 0.68) {
      ctx.fillStyle = mixHex('#6b4a2e', pal.sun, 0.22 * pal.glow);
      ctx.beginPath();
      ctx.ellipse(bx + lean * 0.97, H - h + 15, 4.8, 15, lean * 0.013, 0, 6.29);
      ctx.fill();
      ctx.strokeStyle = 'rgba(232,214,170,0.8)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(bx + lean, H - h + 2);
      ctx.lineTo(bx + lean + 3, H - h - 12);
      ctx.stroke();
    }
  }
  // foreground lily pads with flowers, low in the frame
  for (let i = 0; i < 9; i++) {
    const lx2 = 90 + hashNoise(i * 4.71 + 21) * 820;
    const ly2 = H - 26 - hashNoise(i * 6.13 + 9) * 74;
    const r = 24 + hashNoise(i * 3.29) * 22;
    ctx.save();
    ctx.translate(lx2, ly2 + Math.sin(state.t * 1.05 + i * 1.7) * 1.8);
    ctx.rotate((hashNoise(i * 9.7) - 0.5) * 0.7);
    const lg2 = ctx.createRadialGradient(-r * 0.3, -r * 0.16, 2, 0, 0, r);
    lg2.addColorStop(0, mixHex('#6fae63', pal.sun, 0.24 * pal.glow));
    lg2.addColorStop(1, '#2c5a44');
    ctx.fillStyle = lg2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.ellipse(0, 0, r, r * 0.4, 0, 0.34, 6.29 - 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(226,255,222,0.35)';
    ctx.lineWidth = 1.6;
    for (let v = 0; v < 5; v++) {
      const a = 0.6 + v * 1.05;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r * 0.88, Math.sin(a) * r * 0.34);
      ctx.stroke();
    }
    if (i % 3 === 0) {
      for (let pt = 0; pt < 7; pt++) {
        const a = (pt / 7) * 6.28;
        ctx.fillStyle = pt % 2 ? '#f6b8c8' : '#fdf0f2';
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 7, -5 + Math.sin(a) * 3.2, 8, 4.4, a, 0, 6.29);
        ctx.fill();
      }
      ctx.fillStyle = '#f2c14e';
      ctx.beginPath();
      ctx.arc(0, -5, 4, 0, 6.29);
      ctx.fill();
    }
    ctx.restore();
  }
  // near reeds framing the bottom corners, darkest and largest
  for (const side of [0, 1]) {
    for (let i = 0; i < 22; i++) {
      const bx = side === 0 ? hashNoise(i * 3.17 + 2) * 150 - 16
        : SCENE_W - hashNoise(i * 4.29 + 8) * 150 + 16;
      const h = 120 + hashNoise(i * 5.71 + side * 20) * 190;
      const lean = (side === 0 ? 1 : -1) * (8 + hashNoise(i * 7.3) * 26)
        + Math.sin(state.t * 1.1 + i) * 4;
      ctx.strokeStyle = mixHex('#1d3a34', pal.near, 0.3);
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx, H + 6);
      ctx.quadraticCurveTo(bx + lean * 0.3, H - h * 0.6, bx + lean, H - h);
      ctx.stroke();
      ctx.strokeStyle = rgba(pal.sun, 0.34 * pal.glow);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(bx + 2.4, H + 6);
      ctx.quadraticCurveTo(bx + lean * 0.3 + 2.4, H - h * 0.6, bx + lean + 2.4, H - h);
      ctx.stroke();
      if (hashNoise(i * 9.1 + side) > 0.62) {
        ctx.fillStyle = '#4a3421';
        ctx.beginPath();
        ctx.ellipse(bx + lean * 0.96, H - h + 16, 5.4, 17, lean * 0.014, 0, 6.29);
        ctx.fill();
      }
    }
  }
  // fireflies as dusk settles
  const ff = clamp01((state.minutes - 1080) / 90);
  if (ff > 0) {
    for (const f of state.decor.fireflies) {
      const fx = f.x + Math.sin(state.t * 0.6 + f.ph) * 16;
      const fy = f.y + Math.cos(state.t * 0.8 + f.ph * 2) * 10;
      const a = ff * (0.35 + 0.65 * Math.abs(Math.sin(state.t * 1.4 + f.ph)));
      const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, 13);
      g.addColorStop(0, 'rgba(255,230,150,' + a + ')');
      g.addColorStop(1, 'rgba(255,230,150,0)');
      ctx.fillStyle = g;
      ctx.fillRect(fx - 13, fy - 13, 26, 26);
    }
  }
}

function grainAndVignette(ctx) {
  // deterministic painterly grain over the scene only
  for (let i = 0; i < 1100; i++) {
    const x = hashNoise(i * 1.71 + 3) * SCENE_W;
    const y = hashNoise(i * 2.93 + 7) * H;
    ctx.fillStyle = hashNoise(i * 4.37) > 0.5
      ? 'rgba(255,246,230,0.035)' : 'rgba(10,12,30,0.045)';
    ctx.fillRect(x, y, 1.7, 1.7);
  }
  const v = ctx.createRadialGradient(SCENE_W / 2, H * 0.46, H * 0.42, SCENE_W / 2, H * 0.52, H * 0.95);
  v.addColorStop(0, 'rgba(12,10,30,0)');
  v.addColorStop(1, 'rgba(12,10,30,0.3)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, SCENE_W, H);
}

export function drawScene(ctx, state) {
  const pal = palette(state.minutes);
  const sun = sunPos(state.minutes);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, SCENE_W, H);
  ctx.clip();
  drawSky(ctx, state, pal, sun);
  drawMountains(ctx, state, pal, sun);
  drawWater(ctx, state, pal, sun);
  drawShoreLife(ctx, state, pal);
  drawRipplesParticles(ctx, state);
  drawDock(ctx, state, pal);
  const pose = rodPose(state);
  drawAngler(ctx, state, pal, pose);
  drawHeroFish(ctx, state, pal);
  drawRodAndLine(ctx, state, pal, pose);
  drawBobber(ctx, state, pal);
  drawForeground(ctx, state, pal);
  grainAndVignette(ctx);
  ctx.restore();
}
