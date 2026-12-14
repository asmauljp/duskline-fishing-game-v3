// DUSKLINE scene painter: a layered lake that changes with the clock.
// Sky, sun, three mountain ridges, pine shore, mist, water with a sun
// glitter path, dock and angler, and the fish on the line. Everything is
// procedural and seeded through state.decor, so staged shots are stable.
//
// Composition notes (v6 cover, fixer pass): the hero koi leaps in a true
// spine arc — head raised toward the rod tip at upper left on a taut
// line, back convex, belly hollowed — and its two-lobed vermilion-to-
// amber tail fan sweeps right over open water, well clear of the boat
// moored low at the right shore. The splash is droplets, foam and ripple
// rings at the exit point, never fountain arcs, and it stays right of
// the sun's glitter lane. The glitter lane runs unbroken from horizon to the
// bottom edge — lily pads and surface sparkles are kept out of that lane,
// and the koi's wavering reflection sits under the light. Clouds are thin
// cream-and-apricot strata so the indigo-to-amber sky gradient carries the
// drama instead of pink slabs. Foreground reeds frame both bottom
// corners, fireflies and lantern glow take over as the light fails.
import { SCENE_W, H, SURFACE_Y, DOCK_Y, RODS, BAITS } from './config.js';
import { drawFish, fishMouth } from './fishart.js';
import { speciesById } from './species.js';
import { hashNoise } from './random.js';

// Hero leap pose, shared by the fish, its reflection and the line so all
// three always agree on where the mouth is. The staged/live pose gives a
// centre and size; the arc itself lives here: centre lifted, body angle
// shallowed so the fish is not a straight diagonal, and a strong negative
// spine bend bowing the back up and hollowing the belly (see spineY in
// fishart.js). The head ends raised toward the rod tip, the tail fan
// trails right and slightly down, clear of the boat.
function heroPose(p) {
  return {
    x: p.x - 8,
    y: p.y - 26,
    angle: 0.28,
    bend: p.species.shape === 'koi' ? -0.12 : -0.07,
  };
}

// Palette keyframes across the fishing day (minutes since midnight).
const STOPS = [
  { m: 360, sky: ['#2c3a63', '#5d6fa8', '#e8b48a'], water: ['#3d5a7d', '#16283f'], far: '#54648f', near: '#33456e', shore: '#22334f', cloud: ['#f6e3c8', '#c9a58e'], sun: [72, 352], sunCol: '#ffb877', glow: 0.5, dark: 0.35 },
  { m: 430, sky: ['#3d5f96', '#7d9cc4', '#f0c9a0'], water: ['#456e96', '#1a3552'], far: '#617ca4', near: '#3b567e', shore: '#274234', cloud: ['#fdf0da', '#d8b294'], sun: [168, 292], sunCol: '#ffd9a0', glow: 0.42, dark: 0.18 },
  { m: 480, sky: ['#4a7ab5', '#8fb6d9', '#f2ddba'], water: ['#4d7fa8', '#1d3d5c'], far: '#6d8ab0', near: '#44648c', shore: '#2c4a3a', cloud: ['#ffffff', '#c8d6e4'], sun: [330, 182], sunCol: '#ffe9b8', glow: 0.35, dark: 0.05 },
  { m: 780, sky: ['#3f8fd2', '#8fd0f0', '#dff3fb'], water: ['#3f8fc4', '#17507e'], far: '#7aa8c8', near: '#4d7fa8', shore: '#2e6b46', cloud: ['#ffffff', '#d4e6f2'], sun: [468, 104], sunCol: '#fff6d8', glow: 0.3, dark: 0 },
  { m: 1020, sky: ['#4a6fb0', '#9db8d8', '#f7d9a0'], water: ['#47779f', '#1c3f63'], far: '#6d84ac', near: '#425d84', shore: '#2a4a3c', cloud: ['#fff4dc', '#e0b490'], sun: [622, 152], sunCol: '#ffd98a', glow: 0.45, dark: 0.08 },
  { m: 1122, sky: ['#2e2456', '#7a4a7d', '#f59a4e'], water: ['#4a4a7d', '#141c3d'], far: '#5d4a7d', near: '#3a2f5e', shore: '#241f42', cloud: ['#fff0d6', '#f2a65e'], sun: [745, 206], sunCol: '#ffb347', glow: 0.85, dark: 0.22 },
  { m: 1170, sky: ['#1d183e', '#4a2f5e', '#c65e3d'], water: ['#33355e', '#0f1430'], far: '#42335e', near: '#2a2148', shore: '#191430', cloud: ['#e8c9a8', '#b06a52'], sun: [792, 306], sunCol: '#ff8a3d', glow: 0.7, dark: 0.45 },
  { m: 1200, sky: ['#0d1029', '#1d2148', '#33355e'], water: ['#1d2447', '#0a0e24'], far: '#262b4f', near: '#181d3d', shore: '#10142c', cloud: ['#8a90b8', '#4a4f78'], sun: [760, 148], sunCol: '#e8ecf7', glow: 0.25, dark: 0.75 },
];

function hexRgb(col) {
  if (col.startsWith('rgb')) return col.match(/\d+/g).map(Number);
  return [parseInt(col.slice(1, 3), 16), parseInt(col.slice(3, 5), 16), parseInt(col.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const A = hexRgb(a);
  const B = hexRgb(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
}
function paletteAt(minutes) {
  let i = 0;
  while (i < STOPS.length - 2 && minutes > STOPS[i + 1].m) i++;
  const a = STOPS[i];
  const b = STOPS[i + 1];
  const t = Math.max(0, Math.min(1, (minutes - a.m) / (b.m - a.m)));
  const L = (x, y) => x + (y - x) * t;
  return {
    sky: a.sky.map((c, k) => mix(c, b.sky[k], t)),
    water: a.water.map((c, k) => mix(c, b.water[k], t)),
    far: mix(a.far, b.far, t),
    near: mix(a.near, b.near, t),
    shore: mix(a.shore, b.shore, t),
    cloud: a.cloud.map((c, k) => mix(c, b.cloud[k], t)),
    sun: [L(a.sun[0], b.sun[0]), L(a.sun[1], b.sun[1])],
    sunCol: mix(a.sunCol, b.sunCol, t),
    glow: L(a.glow, b.glow),
    dark: L(a.dark, b.dark),
    night: minutes >= 1192,
    dusk: minutes >= 1040,
  };
}

function ridge(ctx, peaks, baseY, fill, snowAlpha) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(-20, baseY);
  for (const [x, y] of peaks) ctx.lineTo(x, y);
  ctx.lineTo(SCENE_W + 20, baseY);
  ctx.closePath();
  ctx.fill();
  // Shaded facet on the right flank of each summit.
  ctx.fillStyle = 'rgba(10,10,40,0.18)';
  for (let i = 1; i < peaks.length - 1; i++) {
    const [x, y] = peaks[i];
    const [nx, ny] = peaks[i + 1];
    if (ny < y + 30) continue;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (nx - x) * 0.42, y + (ny - y) * 0.42);
    ctx.lineTo(x + 14, baseY);
    ctx.lineTo(x, baseY);
    ctx.closePath();
    ctx.fill();
  }
  if (snowAlpha > 0) {
    ctx.fillStyle = `rgba(255,248,238,${snowAlpha})`;
    for (const [x, y] of peaks) {
      if (y > 300) continue;
      const w = 25 + hashNoise(x) * 16;
      ctx.beginPath();
      ctx.moveTo(x - w, y + w * 0.95);
      ctx.lineTo(x, y);
      ctx.lineTo(x + w, y + w * 0.95);
      ctx.lineTo(x + w * 0.45, y + w * 0.72);
      ctx.lineTo(x + w * 0.12, y + w * 1.05);
      ctx.lineTo(x - w * 0.3, y + w * 0.7);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function cloudBand(ctx, c, pal, t) {
  const drift = ((c.x + t * c.v) % 1160) - 90;
  const w = 118 * c.s;
  const h = 12.5 * c.s;
  // Warm strata: cream crown, apricot belly, soft translucent edges.
  for (let layer = 0; layer < 3; layer++) {
    const ly = c.y + layer * h * 0.62;
    const lw = w * (1 - layer * 0.16);
    const grad = ctx.createLinearGradient(0, ly - h, 0, ly + h);
    grad.addColorStop(0, pal.cloud[0]);
    grad.addColorStop(1, pal.cloud[1]);
    ctx.fillStyle = grad;
    ctx.globalAlpha = 0.17 + layer * 0.11;
    for (let p = 0; p < c.puffs; p++) {
      const px = drift + (p / (c.puffs - 1) - 0.5) * lw + (hashNoise(c.seed + p * 3 + layer) - 0.5) * 26;
      const pr = h * (0.85 + hashNoise(c.seed + p * 7) * 0.9) * (1 - Math.abs(p / (c.puffs - 1) - 0.5) * 0.55);
      ctx.beginPath();
      ctx.ellipse(px, ly + (hashNoise(c.seed + p) - 0.5) * 6, pr * 2.1, pr, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function pine(ctx, x, baseY, h, col) {
  ctx.fillStyle = col;
  ctx.fillRect(x - 1.6, baseY - h * 0.22, 3.2, h * 0.22);
  for (let tier = 0; tier < 3; tier++) {
    const tw = h * (0.34 - tier * 0.085);
    const ty = baseY - h * (0.16 + tier * 0.27);
    ctx.beginPath();
    ctx.moveTo(x - tw, ty);
    ctx.lineTo(x, ty - h * 0.42);
    ctx.lineTo(x + tw, ty);
    ctx.closePath();
    ctx.fill();
  }
}

function lantern(ctx, x, y, pal, t, seed) {
  const flicker = 0.85 + 0.15 * Math.sin(t * 7 + seed * 9);
  const strength = (0.25 + pal.dark * 1.15) * flicker;
  const glow = ctx.createRadialGradient(x, y, 2, x, y, 74);
  glow.addColorStop(0, `rgba(255,190,90,${0.5 * strength})`);
  glow.addColorStop(0.4, `rgba(255,160,70,${0.18 * strength})`);
  glow.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, 74, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e2118';
  ctx.beginPath();
  ctx.moveTo(x - 11, y - 13);
  ctx.lineTo(x, y - 21);
  ctx.lineTo(x + 11, y - 13);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(x - 9, y - 13, 18, 24);
  const glass = ctx.createLinearGradient(0, y - 11, 0, y + 9);
  glass.addColorStop(0, '#ffe9b0');
  glass.addColorStop(1, '#ff9a3d');
  ctx.fillStyle = glass;
  ctx.fillRect(x - 6, y - 10, 12, 18);
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath();
  ctx.ellipse(x, y - 1, 2.6, 5.2 * flicker, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2e2118';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(x - 9, y - 13, 18, 24);
  ctx.beginPath();
  ctx.moveTo(x, y - 13); ctx.lineTo(x, y + 11);
  ctx.stroke();
}

function glitterPath(ctx, pal, t) {
  if (pal.night) return;
  const cx = pal.sun[0];
  // The lane only forms when the sun rides low; at midday it dissolves.
  const warmth = pal.glow * Math.max(0, Math.min(1, (pal.sun[1] - 96) / 110));
  if (warmth < 0.16) return;
  // A firm vertical lane of light under the sun, widening toward the viewer.
  const lane = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  lane.addColorStop(0, `rgba(255,176,84,${0.34 * warmth})`);
  lane.addColorStop(0.5, `rgba(255,150,70,${0.16 * warmth})`);
  lane.addColorStop(1, 'rgba(255,140,60,0.03)');
  ctx.fillStyle = lane;
  ctx.beginPath();
  ctx.moveTo(cx - 34, SURFACE_Y);
  ctx.lineTo(cx + 34, SURFACE_Y);
  ctx.lineTo(cx + 118, H);
  ctx.lineTo(cx - 118, H);
  ctx.closePath();
  ctx.fill();
  for (let row = 0; row < 46; row++) {
    const fy = row / 46;
    const y = SURFACE_Y + 4 + fy * (H - SURFACE_Y - 10);
    const halfW = 30 + fy * 92;
    const dashes = 3 + Math.floor(fy * 4);
    for (let d = 0; d < dashes; d++) {
      const seed = row * 17.3 + d * 41.7;
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.7 + hashNoise(seed) * 6.28));
      const x = cx + (hashNoise(seed + 1) - 0.5) * 2 * halfW * (0.35 + 0.65 * hashNoise(seed + 2));
      const w = (6 + hashNoise(seed + 3) * 20) * (0.5 + fy * 0.9);
      ctx.fillStyle = `rgba(255,${196 + Math.floor(hashNoise(seed + 4) * 40)},110,${(0.18 + 0.52 * tw) * warmth})`;
      ctx.beginPath();
      ctx.ellipse(x, y, w, 1.6 + fy * 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function splashCrown(ctx, cx, cy, scale, t, seedBase) {
  // Natural splash where the fish broke the surface: a loose plume of
  // individual droplets (dense and coarse near the exit point, sparse
  // mist at the edges), foam clustered on the water, and thin ripple
  // rings spreading out. No stroked arcs — arcs read as a fountain.
  // The plume stays compact and right of the glitter lane so the sun's
  // path on the water is never covered.
  for (let i = 0; i < 150; i++) {
    const u = hashNoise(seedBase + i * 1.7) * 2 - 1; // -1..1 across plume
    const v = hashNoise(seedBase + i * 2.9); // 0 base .. 1 crown
    const height = (1 - Math.abs(u) * 0.72) * (34 + v * 82) * scale;
    const x = cx + u * 96 * scale + (hashNoise(seedBase + i * 3.7) - 0.5) * 22 * scale;
    const y = cy - height + (hashNoise(seedBase + i * 5.3) - 0.5) * 14 * scale;
    const r = (0.9 + hashNoise(seedBase + i * 4.1) * 2.6) * scale * (1.15 - v * 0.45);
    const alpha = 0.35 + (1 - Math.abs(u)) * 0.5;
    ctx.fillStyle = i % 4 === 0
      ? `rgba(255,246,230,${alpha})`
      : `rgba(220,238,255,${alpha * 0.9})`;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.78, r * 1.25, u * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }
  // Heavier drops just leaving the water at the exit point.
  for (let i = 0; i < 34; i++) {
    const u = hashNoise(seedBase + 400 + i * 2.3) * 2 - 1;
    const x = cx + u * 58 * scale;
    const y = cy - hashNoise(seedBase + 400 + i * 3.1) * 30 * scale;
    const r = (1.8 + hashNoise(seedBase + 400 + i * 4.7) * 2.4) * scale;
    ctx.fillStyle = 'rgba(238,248,255,0.92)';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.8, r * 1.3, u * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ripple rings on the surface, flattening as they spread.
  for (let ring = 0; ring < 3; ring++) {
    ctx.strokeStyle = `rgba(255,246,230,${0.34 - ring * 0.1})`;
    ctx.lineWidth = 2 - ring * 0.4;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 5 + ring * 3, (46 + ring * 28) * scale, (8 + ring * 5) * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Foam clustered at the exit point, thinning outward.
  for (let i = 0; i < 40; i++) {
    const a = hashNoise(seedBase + i * 8.9) * Math.PI * 2;
    const rx = (14 + Math.pow(hashNoise(seedBase + i * 5.1), 1.6) * 96) * scale;
    ctx.fillStyle = `rgba(255,252,244,${0.85 - rx / (150 * scale)})`;
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(a) * rx, cy + 3 + Math.abs(Math.sin(a)) * 11 * scale, (4 + hashNoise(i + seedBase) * 10) * scale, 2.4 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  void t;
}

function drawBoat(ctx, pal) {
  // Moored low at the right shore, shifted right and down so the hero's
  // tail fan and the splash sit over open water with clear air between
  // the lower lobe and the hull — no ambiguous overlap.
  const x = 848;
  const y = 514;
  ctx.save();
  // Reflection first, broken by the water.
  ctx.globalAlpha = 0.2;
  ctx.translate(0, (y + 34) * 2);
  ctx.scale(1, -0.8);
  hull(ctx, x, y);
  ctx.restore();
  ctx.save();
  hull(ctx, x, y);
  // Bench, oar resting across, coiled rope, stern lantern post.
  ctx.fillStyle = '#8a5f36';
  ctx.fillRect(x + 34, y - 8, 52, 7);
  ctx.strokeStyle = '#a9763f';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 18, y - 4);
  ctx.lineTo(x + 96, y + 14);
  ctx.stroke();
  ctx.fillStyle = '#c9a35e';
  ctx.beginPath(); ctx.ellipse(x + 98, y + 16, 13, 5, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#d8c49a';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(x + 24, y + 2, 11 - i * 3, 4.4 - i * 1.1, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = '#5e3f22';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(x + 6, y - 6);
  ctx.quadraticCurveTo(x - 26, y + 12, x - 44, y + 30);
  ctx.stroke();
  ctx.restore();
  void pal;
  function hull(c, hx, hy) {
    const g = c.createLinearGradient(0, hy - 14, 0, hy + 34);
    g.addColorStop(0, '#96683a');
    g.addColorStop(1, '#5e3f22');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(hx, hy - 12);
    c.lineTo(hx + 118, hy - 12);
    c.quadraticCurveTo(hx + 104, hy + 22, hx + 76, hy + 30);
    c.lineTo(hx + 30, hy + 30);
    c.quadraticCurveTo(hx + 8, hy + 18, hx, hy - 12);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(40,24,12,0.55)';
    c.lineWidth = 1.6;
    for (let i = 1; i <= 3; i++) {
      c.beginPath();
      c.moveTo(hx + 4, hy - 12 + i * 11);
      c.quadraticCurveTo(hx + 60, hy - 4 + i * 11, hx + 114, hy - 12 + i * 10);
      c.stroke();
    }
    c.fillStyle = '#b07f45';
    c.fillRect(hx - 3, hy - 16, 124, 7);
    c.fillStyle = '#7d5527';
    c.fillRect(hx - 3, hy - 10, 124, 3);
  }
}

function drawDock(ctx, pal, t) {
  const deckY = DOCK_Y;
  const x0 = 6;
  const x1 = 438;
  // Post reflections, wavering in the water.
  ctx.strokeStyle = 'rgba(30,20,16,0.4)';
  ctx.lineCap = 'round';
  for (const px of [34, 128, 222, 316, 408]) {
    for (let s = 0; s < 7; s++) {
      const ry = deckY + 34 + s * 26;
      ctx.lineWidth = 9 - s * 0.9;
      ctx.globalAlpha = 0.34 - s * 0.04;
      ctx.beginPath();
      ctx.moveTo(px + Math.sin(t * 1.4 + s + px) * 3, ry);
      ctx.lineTo(px + Math.sin(t * 1.4 + s + 1 + px) * 3, ry + 17);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  // Posts and cross braces.
  for (const px of [34, 128, 222, 316, 408]) {
    const g = ctx.createLinearGradient(px - 8, 0, px + 8, 0);
    g.addColorStop(0, '#4e3520');
    g.addColorStop(0.5, '#7d5836');
    g.addColorStop(1, '#3d2917');
    ctx.fillStyle = g;
    ctx.fillRect(px - 8, deckY + 8, 16, 196);
    ctx.fillStyle = 'rgba(255,220,170,0.25)';
    ctx.fillRect(px - 8, deckY + 8, 3, 196);
  }
  ctx.strokeStyle = '#54391f';
  ctx.lineWidth = 8;
  for (const [a, b] of [[34, 128], [128, 222], [222, 316], [316, 408]]) {
    ctx.beginPath();
    ctx.moveTo(a, deckY + 118);
    ctx.lineTo(b, deckY + 34);
    ctx.stroke();
  }
  // Deck planks with grain and nail heads.
  const deck = ctx.createLinearGradient(0, deckY - 6, 0, deckY + 26);
  deck.addColorStop(0, '#a9763f');
  deck.addColorStop(1, '#6e4a26');
  ctx.fillStyle = deck;
  ctx.fillRect(x0, deckY - 4, x1 - x0, 26);
  ctx.strokeStyle = 'rgba(50,32,16,0.6)';
  ctx.lineWidth = 1.6;
  for (let x = x0 + 36; x < x1; x += 36) {
    ctx.beginPath(); ctx.moveTo(x, deckY - 4); ctx.lineTo(x, deckY + 22); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(70,45,22,0.35)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 26; i++) {
    const gx = x0 + hashNoise(i * 3.7) * (x1 - x0 - 60);
    const gy = deckY + 2 + hashNoise(i * 9.3) * 16;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx + 26, gy + (hashNoise(i) - 0.5) * 4, gx + 52, gy);
    ctx.stroke();
  }
  ctx.fillStyle = '#3a2a1a';
  for (let x = x0 + 18; x < x1; x += 36) {
    ctx.beginPath(); ctx.arc(x, deckY + 3, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, deckY + 16, 1.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,205,140,0.35)';
  ctx.fillRect(x0, deckY - 4, x1 - x0, 3);
  // Lantern posts at both ends of the dock.
  for (const px of [44, 424]) {
    ctx.fillStyle = '#3d2917';
    ctx.fillRect(px - 3, deckY - 128, 6, 128);
    ctx.fillRect(px - 3, deckY - 128, px < 200 ? 26 : -20, 5);
  }
  lantern(ctx, 62, deckY - 104, pal, t, 1);
  lantern(ctx, 404, deckY - 104, pal, t, 2);
  // Rope coil and a cleat near the edge.
  ctx.strokeStyle = '#d8c49a';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(382, deckY - 8, 17 - i * 4.4, 6 - i * 1.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawTackleAndBucket(ctx, state) {
  const deckY = DOCK_Y;
  // Tackle box with a readable label.
  const bx = 78;
  const by = deckY - 74;
  const g = ctx.createLinearGradient(0, by, 0, deckY);
  g.addColorStop(0, '#4d7d5e');
  g.addColorStop(1, '#2f5240');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(bx, by, 104, 72, 9);
  ctx.fill();
  ctx.fillStyle = '#3d6a4e';
  ctx.beginPath();
  ctx.roundRect(bx, by, 104, 20, 9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(16,34,24,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(bx, by + 20); ctx.lineTo(bx + 104, by + 20); ctx.stroke();
  ctx.strokeStyle = '#22382c';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(bx + 52, by + 2, 24, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#c9a35e';
  ctx.fillRect(bx + 44, by + 14, 16, 13);
  ctx.fillStyle = '#f3e6c8';
  ctx.beginPath();
  ctx.roundRect(bx + 14, by + 34, 76, 28, 4);
  ctx.fill();
  ctx.fillStyle = '#33513f';
  ctx.font = '700 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TACKLE', bx + 52, by + 49);
  // Bucket with the day's catch tails flicking out.
  const ux = 292;
  const uy = deckY - 58;
  const tails = Math.min(3, state.log.length);
  for (let i = 0; i < tails; i++) {
    const sp = speciesById(state.log[state.log.length - 1 - i].speciesId);
    drawFish(ctx, sp, ux + 16 + i * 16, uy - 2 - (i % 2) * 5, 44, -1.25 + i * 0.3, { flip: i % 2 === 0, bend: 0.12 });
  }
  const bg = ctx.createLinearGradient(ux, 0, ux + 64, 0);
  bg.addColorStop(0, '#7d8a94');
  bg.addColorStop(0.4, '#c3ced6');
  bg.addColorStop(1, '#67737d');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(ux, uy);
  ctx.lineTo(ux + 64, uy);
  ctx.lineTo(ux + 56, deckY - 2);
  ctx.lineTo(ux + 8, deckY - 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(50,60,68,0.6)';
  ctx.lineWidth = 2;
  for (const fy of [0.3, 0.62]) {
    ctx.beginPath();
    ctx.moveTo(ux + 3, uy + 56 * fy);
    ctx.lineTo(ux + 61, uy + 56 * fy);
    ctx.stroke();
  }
  ctx.fillStyle = '#aebac2';
  ctx.beginPath();
  ctx.ellipse(ux + 32, uy, 33, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5e7d94';
  ctx.beginPath();
  ctx.ellipse(ux + 32, uy, 28, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#55636c';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(ux + 32, uy - 2, 30, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
}

// Rod geometry shared by the angler's arms and the line.
function rodPose(state) {
  const grip = { x: 262, y: 388 };
  let tip = { x: 452, y: 240 };
  let bend = 26;
  const phase = state.phase;
  if (phase === 'charging') {
    const p = state.power;
    tip = { x: 452 - p * 120, y: 240 - p * 46 };
    bend = 12 + p * 30;
  } else if (phase === 'casting') {
    tip = { x: 486, y: 252 };
    bend = 8;
  } else if (phase === 'hooked') {
    const ten = state.hooked ? state.hooked.tension : 0.5;
    tip = { x: 452 + ten * 26, y: 240 + ten * 44 };
    bend = 30 + ten * 46;
  } else if (phase === 'caught') {
    tip = { x: 458, y: 236 };
    bend = 52;
  } else if (phase === 'bite') {
    tip = { x: 456, y: 246 };
    bend = 34;
  }
  const mid = {
    x: (grip.x + tip.x) / 2 + 14,
    y: (grip.y + tip.y) / 2 - bend,
  };
  return { grip, tip, mid };
}

function drawAngler(ctx, state, pal) {
  const pose = rodPose(state);
  const deckY = DOCK_Y;
  const hipX = 228;
  const hipY = deckY - 104;
  const shoulderX = 232;
  const shoulderY = deckY - 176;
  // Soft contact shadow on the deck.
  ctx.fillStyle = 'rgba(20,12,8,0.35)';
  ctx.beginPath();
  ctx.ellipse(232, deckY - 2, 52, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineCap = 'round';
  // Legs: waders with a crease, boots planted apart.
  for (const [fx, kneeX] of [[206, 214], [252, 244]]) {
    ctx.strokeStyle = '#4a5a44';
    ctx.lineWidth = 21;
    ctx.beginPath();
    ctx.moveTo(hipX + (fx - 228) * 0.4, hipY);
    ctx.quadraticCurveTo(kneeX, deckY - 56, fx, deckY - 16);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,240,210,0.18)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(hipX + (fx - 228) * 0.4 - 5, hipY + 6);
    ctx.quadraticCurveTo(kneeX - 5, deckY - 56, fx - 5, deckY - 18);
    ctx.stroke();
    // Boot.
    ctx.fillStyle = '#33241a';
    ctx.beginPath();
    ctx.roundRect(fx - 11, deckY - 22, 24, 20, 4);
    ctx.fill();
    ctx.fillRect(fx - 11, deckY - 7, 34, 7);
  }
  // Torso: shirt, open vest with pockets and buttons.
  ctx.fillStyle = '#7d8a5e';
  ctx.beginPath();
  ctx.moveTo(shoulderX - 27, shoulderY);
  ctx.quadraticCurveTo(shoulderX - 31, hipY - 10, hipX - 24, hipY + 8);
  ctx.lineTo(hipX + 26, hipY + 8);
  ctx.quadraticCurveTo(shoulderX + 30, hipY - 16, shoulderX + 25, shoulderY);
  ctx.quadraticCurveTo(shoulderX, shoulderY - 12, shoulderX - 27, shoulderY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5e6e46';
  ctx.beginPath();
  ctx.moveTo(shoulderX - 27, shoulderY);
  ctx.quadraticCurveTo(shoulderX - 31, hipY - 10, hipX - 24, hipY + 8);
  ctx.lineTo(hipX - 2, hipY + 8);
  ctx.quadraticCurveTo(shoulderX - 8, shoulderY + 34, shoulderX - 6, shoulderY - 4);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(shoulderX + 25, shoulderY);
  ctx.quadraticCurveTo(shoulderX + 30, hipY - 16, hipX + 26, hipY + 8);
  ctx.lineTo(hipX + 8, hipY + 8);
  ctx.quadraticCurveTo(shoulderX + 12, shoulderY + 34, shoulderX + 10, shoulderY - 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4c5a38';
  for (const [px, py] of [[hipX - 19, hipY - 34], [hipX + 12, hipY - 34], [hipX - 19, hipY - 64], [hipX + 12, hipY - 64]]) {
    ctx.beginPath();
    ctx.roundRect(px, py, 15, 13, 2);
    ctx.fill();
    ctx.fillStyle = '#c9a35e';
    ctx.beginPath(); ctx.arc(px + 7.5, py + 4, 1.7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4c5a38';
  }
  // Belt.
  ctx.fillStyle = '#4e3520';
  ctx.fillRect(hipX - 25, hipY + 2, 52, 9);
  ctx.fillStyle = '#c9a35e';
  ctx.fillRect(hipX - 4, hipY + 3.5, 11, 6);
  // Scarf flowing behind the shoulder.
  ctx.fillStyle = '#b0512f';
  ctx.beginPath();
  ctx.moveTo(shoulderX - 8, shoulderY - 8);
  ctx.quadraticCurveTo(shoulderX - 44, shoulderY + 22, shoulderX - 38, shoulderY + 86);
  ctx.quadraticCurveTo(shoulderX - 24, shoulderY + 92, shoulderX - 18, shoulderY + 78);
  ctx.quadraticCurveTo(shoulderX - 22, shoulderY + 30, shoulderX + 2, shoulderY + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c95f38';
  ctx.beginPath();
  ctx.ellipse(shoulderX + 1, shoulderY - 6, 17, 9, 0.25, 0, Math.PI * 2);
  ctx.fill();
  // Arms reaching to the rod grip: upper arm, forearm, hands.
  const handA = { x: pose.grip.x - 6, y: pose.grip.y + 4 };
  const handB = { x: pose.grip.x + 26, y: pose.grip.y - 20 };
  for (const [hand, elbowX, elbowY] of [[handA, 238, deckY - 108], [handB, 252, deckY - 128]]) {
    ctx.strokeStyle = '#6e7d52';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(shoulderX + 14, shoulderY + 8);
    ctx.quadraticCurveTo(elbowX, elbowY, hand.x, hand.y);
    ctx.stroke();
    ctx.strokeStyle = '#c98a5e';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo((elbowX + hand.x) / 2 + 8, (elbowY + hand.y) / 2 + 4);
    ctx.lineTo(hand.x, hand.y);
    ctx.stroke();
  }
  // Head: beard, nose, ear, weathered skin.
  const headX = 238;
  const headY = deckY - 206;
  ctx.fillStyle = '#d99a68';
  ctx.beginPath();
  ctx.ellipse(headX, headY, 21, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5e4030';
  ctx.beginPath();
  ctx.moveTo(headX - 19, headY + 2);
  ctx.quadraticCurveTo(headX - 16, headY + 34, headX + 2, headY + 40);
  ctx.quadraticCurveTo(headX + 20, headY + 34, headX + 20, headY + 4);
  ctx.quadraticCurveTo(headX + 8, headY + 14, headX, headY + 13);
  ctx.quadraticCurveTo(headX - 10, headY + 14, headX - 19, headY + 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,220,200,0.35)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(headX - 12 + i * 6, headY + 16);
    ctx.quadraticCurveTo(headX - 10 + i * 6, headY + 28, headX - 8 + i * 6, headY + 36);
    ctx.stroke();
  }
  // Nose and moustache.
  ctx.fillStyle = '#e0a878';
  ctx.beginPath();
  ctx.ellipse(headX + 20, headY + 4, 6, 8, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4e3426';
  ctx.beginPath();
  ctx.ellipse(headX + 13, headY + 13, 11, 4.6, 0.25, 0, Math.PI * 2);
  ctx.fill();
  // Eye looking out at the fish.
  ctx.fillStyle = '#2a1a12';
  ctx.beginPath(); ctx.arc(headX + 11, headY - 4, 2.7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#4e3426';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(headX + 4, headY - 11);
  ctx.lineTo(headX + 17, headY - 9);
  ctx.stroke();
  ctx.fillStyle = '#c98a5e';
  ctx.beginPath(); ctx.ellipse(headX - 12, headY + 2, 5, 7, 0, 0, Math.PI * 2); ctx.fill();
  // Hat: wide brim, crown, band and a feather.
  ctx.fillStyle = '#c9a35e';
  ctx.beginPath();
  ctx.ellipse(headX + 2, headY - 17, 40, 10, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b8913f';
  ctx.beginPath();
  ctx.ellipse(headX + 2, headY - 14, 40, 9, -0.06, 0, Math.PI);
  ctx.fill();
  const crown = ctx.createLinearGradient(headX - 22, 0, headX + 24, 0);
  crown.addColorStop(0, '#d8b46a');
  crown.addColorStop(1, '#a87f34');
  ctx.fillStyle = crown;
  ctx.beginPath();
  ctx.moveTo(headX - 21, headY - 16);
  ctx.quadraticCurveTo(headX - 19, headY - 44, headX + 1, headY - 46);
  ctx.quadraticCurveTo(headX + 22, headY - 44, headX + 23, headY - 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7d3b26';
  ctx.fillRect(headX - 21, headY - 24, 44, 8);
  ctx.strokeStyle = '#b0512f';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(headX - 14, headY - 40);
  ctx.quadraticCurveTo(headX - 30, headY - 66, headX - 24, headY - 88);
  ctx.stroke();
  ctx.strokeStyle = '#d97b3f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(headX - 14, headY - 40);
  ctx.quadraticCurveTo(headX - 24, headY - 62, headX - 19, headY - 80);
  ctx.stroke();
  // Rod: cork grip, blank, guides, reel.
  const rod = RODS[state.gear.rod];
  ctx.strokeStyle = '#8a5f36';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(pose.grip.x - 34, pose.grip.y + 26);
  ctx.lineTo(pose.grip.x + 8, pose.grip.y - 4);
  ctx.stroke();
  ctx.strokeStyle = rod.color;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(pose.grip.x, pose.grip.y);
  ctx.quadraticCurveTo(pose.mid.x, pose.mid.y, pose.tip.x, pose.tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(pose.grip.x, pose.grip.y - 2);
  ctx.quadraticCurveTo(pose.mid.x, pose.mid.y - 2, pose.tip.x, pose.tip.y - 1);
  ctx.stroke();
  ctx.strokeStyle = '#d8d8d8';
  ctx.lineWidth = 1.8;
  for (const f of [0.3, 0.52, 0.72, 0.88, 1]) {
    const qx = (1 - f) * (1 - f) * pose.grip.x + 2 * (1 - f) * f * pose.mid.x + f * f * pose.tip.x;
    const qy = (1 - f) * (1 - f) * pose.grip.y + 2 * (1 - f) * f * pose.mid.y + f * f * pose.tip.y;
    ctx.beginPath(); ctx.arc(qx, qy + 5, 4.4 - f * 1.6, 0, Math.PI * 2); ctx.stroke();
  }
  // Reel under the grip.
  ctx.fillStyle = '#3a3f47';
  ctx.beginPath(); ctx.arc(pose.grip.x - 2, pose.grip.y + 17, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9a35e';
  ctx.beginPath(); ctx.arc(pose.grip.x - 2, pose.grip.y + 17, 5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3a3f47';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pose.grip.x - 2, pose.grip.y + 17);
  ctx.lineTo(pose.grip.x + 12, pose.grip.y + 26);
  ctx.stroke();
  // Hands over the grip.
  for (const hand of [handA, handB]) {
    ctx.fillStyle = '#d99a68';
    ctx.beginPath(); ctx.arc(hand.x, hand.y, 8.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(120,70,40,0.55)';
    ctx.lineWidth = 1.6;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.arc(hand.x + i * 4.4, hand.y + 2, 3.4, Math.PI * 0.1, Math.PI * 0.9);
      ctx.stroke();
    }
  }
  void pal;
  return pose;
}

function drawLineAndBobber(ctx, state, pose) {
  const phase = state.phase;
  const tip = pose.tip;
  ctx.lineCap = 'round';
  const lineTo = (x, y, sag, alpha = 0.92) => {
    ctx.strokeStyle = `rgba(255,250,238,${alpha})`;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + x) / 2, (tip.y + y) / 2 + sag, x, y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(30,30,60,0.35)';
    ctx.lineWidth = 3.4;
    ctx.globalCompositeOperation = 'destination-over';
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + x) / 2, (tip.y + y) / 2 + sag, x, y);
    ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
  };
  if (phase === 'caught' && state.caughtPose) {
    const p = state.caughtPose;
    const hp = heroPose(p);
    const mouth = fishMouth(p.len, hp.x, hp.y, hp.angle, true, hp.bend);
    lineTo(mouth.x, mouth.y, 1); // taut: straight from rod tip to lip
    // Hook glint at the lip.
    ctx.strokeStyle = '#e8e8e8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(mouth.x + 3, mouth.y + 4, 6, Math.PI * 0.2, Math.PI * 1.5);
    ctx.stroke();
    return;
  }
  if (phase === 'hooked' && state.hooked) {
    const h = state.hooked;
    const len = 150 + h.kg * 34;
    const mouth = fishMouth(len, h.fishX, h.fishY, h.angle, true, 0.05);
    lineTo(mouth.x, mouth.y, 6);
    return;
  }
  if (phase === 'charging' || (phase === 'idle' && state.shopOpen)) {
    // Lure dangling from the tip, swaying.
    const sway = Math.sin(state.t * 2.1) * 7;
    const lx = tip.x + 16 + sway;
    const ly = tip.y + 74;
    lineTo(lx, ly, 4);
    const bait = BAITS[state.gear.bait];
    ctx.save();
    ctx.translate(lx, ly + 10);
    ctx.rotate(0.5 + Math.sin(state.t * 2.1) * 0.14);
    ctx.fillStyle = bait.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.arc(-2, -8, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#d8d8d8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(lx - 3, ly + 26, 5.4, Math.PI * 0.9, Math.PI * 2.15);
    ctx.stroke();
    return;
  }
  const b = state.bobber;
  const by = phase === 'casting' ? b.y : SURFACE_Y + (b.dip || 0);
  lineTo(b.x, by - 8, phase === 'casting' ? 16 : 42);
  // Bobber: red cap, white belly, stem.
  ctx.save();
  ctx.translate(b.x, by);
  ctx.rotate(Math.sin(state.t * 2.4) * 0.12);
  ctx.fillStyle = 'rgba(20,30,50,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 9, 17, 4.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f7f2e6';
  ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d93a2b';
  ctx.beginPath(); ctx.arc(0, 0, 11, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath(); ctx.arc(-4, -5, 3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a2a1e';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(0, -19); ctx.stroke();
  ctx.restore();
  if (phase === 'bite') {
    const bob = Math.sin(state.t * 9) * 4;
    const bx = b.x + 44;
    const byy = SURFACE_Y - 92 + bob;
    const g = ctx.createRadialGradient(bx - 8, byy - 12, 4, bx, byy, 34);
    g.addColorStop(0, '#ffd98a');
    g.addColorStop(1, '#f08a2e');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(bx, byy, 30, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#a85a1a';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx - 12, byy + 24);
    ctx.lineTo(b.x + 8, SURFACE_Y - 16);
    ctx.lineTo(bx + 8, byy + 27);
    ctx.closePath();
    ctx.fillStyle = '#f08a2e';
    ctx.fill();
    ctx.fillStyle = '#4a2408';
    ctx.font = '900 42px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', bx, byy + 2);
  }
}

function foregroundReeds(ctx, state, pal) {
  const t = state.t;
  const col = pal.night ? '#0c1226' : mix(pal.shore, '#101c14', 0.45);
  ctx.lineCap = 'round';
  const clusters = [
    { x0: -8, n: 15, hMax: 250 },
    { x0: 918, n: 11, hMax: 222 },
    { x0: 70, n: 6, hMax: 130 },
  ];
  for (const cl of clusters) {
    for (let i = 0; i < cl.n; i++) {
      const seed = cl.x0 + i * 13.7;
      const x = cl.x0 + hashNoise(seed) * 96;
      const h = cl.hMax * (0.55 + hashNoise(seed + 1) * 0.45);
      const lean = (hashNoise(seed + 2) - 0.5) * 44 + Math.sin(t * 0.9 + seed) * 4;
      ctx.strokeStyle = col;
      ctx.lineWidth = 3.4 + hashNoise(seed + 3) * 2.4;
      ctx.beginPath();
      ctx.moveTo(x, H + 6);
      ctx.quadraticCurveTo(x + lean * 0.3, H - h * 0.6, x + lean, H - h);
      ctx.stroke();
      if (hashNoise(seed + 4) > 0.55) {
        // Cattail head.
        ctx.fillStyle = pal.night ? '#141021' : '#4e3520';
        ctx.beginPath();
        ctx.ellipse(x + lean, H - h - 12, 5.4, 19, lean * 0.006, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + lean, H - h - 30);
        ctx.lineTo(x + lean + 2, H - h - 46);
        ctx.stroke();
      } else if (hashNoise(seed + 5) > 0.6) {
        // Seed plume.
        ctx.strokeStyle = pal.dusk ? 'rgba(240,200,150,0.75)' : 'rgba(220,230,200,0.7)';
        ctx.lineWidth = 2;
        for (let f = -2; f <= 2; f++) {
          ctx.beginPath();
          ctx.moveTo(x + lean, H - h);
          ctx.quadraticCurveTo(x + lean + f * 7, H - h - 20, x + lean + f * 11, H - h - 34);
          ctx.stroke();
        }
      }
    }
  }
}

export function drawScene(ctx, state) {
  const pal = paletteAt(state.minutes);
  const t = state.t;
  const decor = state.decor;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, SCENE_W, H);
  ctx.clip();

  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, SURFACE_Y + 30);
  sky.addColorStop(0, pal.sky[0]);
  sky.addColorStop(0.55, pal.sky[1]);
  sky.addColorStop(1, pal.sky[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, SCENE_W, SURFACE_Y + 30);

  // Stars fading in with the dark.
  if (pal.dark > 0.12) {
    for (const s of decor.stars) {
      const tw = 0.5 + 0.5 * Math.sin(t * 1.8 + s.tw);
      ctx.fillStyle = `rgba(255,250,235,${(pal.dark - 0.1) * (0.35 + 0.65 * tw)})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Sun or moon with a layered halo.
  const [sunX, sunY] = pal.sun;
  const halo = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 230);
  halo.addColorStop(0, pal.night ? 'rgba(220,228,250,0.4)' : `rgba(255,178,92,${0.55 * pal.glow})`);
  halo.addColorStop(0.35, pal.night ? 'rgba(190,200,240,0.14)' : `rgba(255,150,80,${0.22 * pal.glow})`);
  halo.addColorStop(1, 'rgba(255,140,70,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(sunX, sunY, 230, 0, Math.PI * 2); ctx.fill();
  if (pal.night) {
    ctx.fillStyle = '#eef1fa';
    ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(180,190,215,0.55)';
    for (const [dx, dy, r] of [[-11, -6, 7], [9, 10, 5.4], [13, -13, 4.2], [-4, 15, 4.6]]) {
      ctx.beginPath(); ctx.arc(sunX + dx, sunY + dy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.arc(sunX - 12, sunY - 13, 9, 0, Math.PI * 2); ctx.fill();
  } else {
    const disc = ctx.createRadialGradient(sunX - 12, sunY - 14, 4, sunX, sunY, 46);
    disc.addColorStop(0, '#fff3cf');
    disc.addColorStop(0.55, pal.sunCol);
    disc.addColorStop(1, mix(pal.sunCol, '#e86a2e', 0.55));
    ctx.fillStyle = disc;
    ctx.beginPath(); ctx.arc(sunX, sunY, 44, 0, Math.PI * 2); ctx.fill();
  }

  // Clouds drift in warm strata, never covering the sun's face.
  for (const c of decor.clouds) {
    if (Math.abs(c.x - sunX) < 120 && Math.abs(c.y - sunY) < 70) continue;
    cloudBand(ctx, c, pal, t);
  }

  // Birds crossing the evening sky.
  if (!pal.night) {
    ctx.strokeStyle = pal.dusk ? 'rgba(30,22,48,0.85)' : 'rgba(40,60,80,0.7)';
    ctx.lineCap = 'round';
    for (const b of decor.birds) {
      const bx = ((b.x + t * b.v) % 1080) - 50;
      const by = b.y + Math.sin(t * 0.7 + b.ph) * 7;
      if (Math.abs(bx - sunX) < 78 && Math.abs(by - sunY) < 62) continue;
      const flap = Math.sin(t * 6 + b.ph) * 5 * b.s;
      ctx.lineWidth = 2.4 * b.s;
      ctx.beginPath();
      ctx.moveTo(bx - 13 * b.s, by + flap);
      ctx.quadraticCurveTo(bx - 5 * b.s, by - 4 * b.s, bx, by);
      ctx.quadraticCurveTo(bx + 5 * b.s, by - 4 * b.s, bx + 13 * b.s, by + flap);
      ctx.stroke();
    }
  }

  // Three mountain ridges, far to near.
  ridge(ctx, [[-20, 430], [90, 300], [190, 372], [320, 218], [430, 340], [560, 252], [680, 362], [800, 238], [905, 348], [1000, 300]], SURFACE_Y + 6, pal.far, 0.75);
  ridge(ctx, [[-20, 446], [130, 330], [250, 408], [395, 268], [520, 392], [655, 300], [770, 410], [890, 322], [1000, 396]], SURFACE_Y + 8, pal.near, 0.9);

  // Pine shore and a breath of mist at the mountains' feet.
  ctx.fillStyle = pal.shore;
  ctx.beginPath();
  ctx.moveTo(0, SURFACE_Y + 4);
  for (let x = 0; x <= SCENE_W; x += 40) {
    ctx.lineTo(x, SURFACE_Y - 8 - hashNoise(x * 0.7) * 13);
  }
  ctx.lineTo(SCENE_W, SURFACE_Y + 10);
  ctx.closePath();
  ctx.fill();
  for (const tr of decor.trees) {
    pine(ctx, tr.x, SURFACE_Y - 2, tr.h * 0.72, mix(pal.shore, '#0e1c12', tr.tone * 0.55));
  }
  const mist = ctx.createLinearGradient(0, SURFACE_Y - 64, 0, SURFACE_Y + 16);
  mist.addColorStop(0, 'rgba(255,236,214,0)');
  mist.addColorStop(0.75, `rgba(255,236,214,${pal.dusk ? 0.2 : 0.12})`);
  mist.addColorStop(1, 'rgba(255,236,214,0)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, SURFACE_Y - 64, SCENE_W, 80);

  // Water body.
  const water = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  water.addColorStop(0, pal.water[0]);
  water.addColorStop(0.35, mix(pal.water[0], pal.water[1], 0.55));
  water.addColorStop(1, pal.water[1]);
  ctx.fillStyle = water;
  ctx.fillRect(0, SURFACE_Y, SCENE_W, H - SURFACE_Y);
  // Sky reflection sheen near the surface.
  const sheen = ctx.createLinearGradient(0, SURFACE_Y, 0, SURFACE_Y + 90);
  sheen.addColorStop(0, pal.night ? 'rgba(190,200,240,0.14)' : `rgba(255,190,120,${0.2 * pal.glow + 0.05})`);
  sheen.addColorStop(1, 'rgba(255,190,120,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, SURFACE_Y, SCENE_W, 90);
  ctx.fillStyle = 'rgba(255,244,224,0.5)';
  ctx.fillRect(0, SURFACE_Y - 1, SCENE_W, 2);

  // Underwater life: weed beds, a drifting school, plankton, bubbles.
  for (const w of decor.weeds) {
    ctx.strokeStyle = `rgba(24,${70 + Math.floor(w.tone * 40)},52,0.5)`;
    ctx.lineCap = 'round';
    for (let blade = 0; blade < w.blades; blade++) {
      const bx = w.x + (blade - w.blades / 2) * 5;
      const sway = Math.sin(t * 0.8 + w.sway + blade) * 9;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bx, H - 4);
      ctx.quadraticCurveTo(bx + sway * 0.4, H - w.h * 0.6, bx + sway, H - w.h);
      ctx.stroke();
    }
  }
  for (const f of decor.school) {
    const fx = f.x + Math.sin(t * 0.14 * f.sp * 0.1 + f.ph) * 46 * f.dir;
    const fy = f.y + Math.sin(t * 0.8 + f.ph) * 6;
    drawFish(ctx, speciesById(f.id), fx, fy, f.len, f.dir > 0 ? 0.04 : -0.04, {
      flip: f.dir < 0, bend: 0.05, alpha: 0.34, tint: pal.night ? '#2a3462' : '#1d3d54',
    });
  }
  for (const p of decor.plankton) {
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.3 + p.ph));
    ctx.fillStyle = `rgba(210,240,220,${0.16 * tw})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  for (const b of decor.bubbles) {
    const by = SURFACE_Y + 24 + ((b.y - SURFACE_Y + t * b.v) % 252);
    ctx.strokeStyle = 'rgba(220,242,255,0.4)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(b.x + Math.sin(t * 2 + b.y) * 3, by, b.r, 0, Math.PI * 2); ctx.stroke();
  }

  // Surface sparkles everywhere except inside the glitter lane.
  for (const s of decor.sparkles) {
    if (!pal.night && Math.abs(s.x - sunX) < 130 && s.y > SURFACE_Y) continue;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * s.sp + s.ph));
    ctx.fillStyle = pal.night
      ? `rgba(205,218,250,${0.28 * tw})`
      : `rgba(255,226,180,${(0.14 + 0.3 * pal.glow) * tw})`;
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, s.w * 0.5, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Midground reeds by spot: thick at Reed Shallows, sparse at Deep Pool.
  const reedDensity = [1, 0.42, 0.6][state.spot] ?? 0.6;
  for (let i = 0; i < decor.reeds.length; i++) {
    if (hashNoise(i * 3.3) > reedDensity) continue;
    const r = decor.reeds[i];
    if (r.x < 452) continue; // keep the dock water clear
    const sway = Math.sin(t * 1.1 + r.x * 0.05) * 4;
    ctx.strokeStyle = mix(pal.shore, '#2e5a38', 0.4 + r.tone * 0.4);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(r.x, SURFACE_Y + 26);
    ctx.quadraticCurveTo(r.x + r.lean * 0.4, SURFACE_Y + 26 - r.h * 0.6, r.x + r.lean + sway, SURFACE_Y + 26 - r.h);
    ctx.stroke();
    if (r.head) {
      ctx.fillStyle = '#5e4030';
      ctx.beginPath();
      ctx.ellipse(r.x + r.lean + sway, SURFACE_Y + 18 - r.h, 4.4, 14, r.lean * 0.01, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Rocky Point boulders shoulder out of the water.
  if (state.spot === 2) {
    for (const r of decor.rocks) {
      if (r.x < 460 || hashNoise(r.seed) > 0.72) continue;
      const g = ctx.createLinearGradient(r.x, r.y - r.h, r.x, r.y + r.h);
      g.addColorStop(0, '#8d99a6');
      g.addColorStop(1, '#4c5866');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(r.x - r.w / 2, r.y + 12);
      ctx.lineTo(r.x - r.w * 0.28, r.y - r.h * 0.72);
      ctx.lineTo(r.x + r.w * 0.08, r.y - r.h);
      ctx.lineTo(r.x + r.w * 0.38, r.y - r.h * 0.5);
      ctx.lineTo(r.x + r.w / 2, r.y + 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.moveTo(r.x - r.w * 0.28, r.y - r.h * 0.72);
      ctx.lineTo(r.x + r.w * 0.08, r.y - r.h);
      ctx.lineTo(r.x + r.w * 0.16, r.y - r.h * 0.3);
      ctx.lineTo(r.x - r.w * 0.1, r.y - r.h * 0.2);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Lily pads, kept out of the glitter lane so the light runs unbroken.
  for (const l of decor.lilies) {
    if (!pal.night && Math.abs(l.x - sunX) < 128) continue;
    if (l.x < 452) continue;
    ctx.fillStyle = 'rgba(18,36,30,0.4)';
    ctx.beginPath(); ctx.ellipse(l.x, l.y + 5, l.r * 1.04, l.r * 0.4, 0, 0, Math.PI * 2); ctx.fill();
    const g = ctx.createRadialGradient(l.x - l.r * 0.3, l.y - 4, 2, l.x, l.y, l.r);
    g.addColorStop(0, pal.night ? '#2c4a3c' : '#4d8a52');
    g.addColorStop(1, pal.night ? '#1a2f28' : '#2e5f3a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(l.x, l.y, l.r, l.r * 0.42, 0, l.rot + 0.35, l.rot + Math.PI * 2 - 0.35);
    ctx.lineTo(l.x, l.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(220,245,210,0.35)';
    ctx.lineWidth = 1.2;
    for (let v = 0; v < 5; v++) {
      const a = l.rot + 0.6 + v * 1.15;
      ctx.beginPath();
      ctx.moveTo(l.x, l.y);
      ctx.lineTo(l.x + Math.cos(a) * l.r * 0.92, l.y + Math.sin(a) * l.r * 0.38);
      ctx.stroke();
    }
    if (l.flower) {
      for (let p = 0; p < 6; p++) {
        const a = (p / 6) * Math.PI * 2;
        ctx.fillStyle = p % 2 ? '#f7c8d8' : '#fdf0f4';
        ctx.beginPath();
        ctx.ellipse(l.x + Math.cos(a) * 6.4, l.y - 4 + Math.sin(a) * 3, 6.4, 4, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f2b63e';
      ctx.beginPath(); ctx.arc(l.x, l.y - 4, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  }

  // The hero's reflection, wavering under the leap.
  if (state.phase === 'caught' && state.caughtPose) {
    const p = state.caughtPose;
    const hp = heroPose(p);
    ctx.save();
    ctx.translate(0, (SURFACE_Y + 8) * 2);
    ctx.scale(1, -0.62);
    drawFish(ctx, p.species, hp.x, hp.y, p.len, hp.angle, { flip: true, bend: hp.bend, alpha: 0.1, hero: true });
    ctx.restore();
    // Water slices break the mirror image into shimmer.
    ctx.fillStyle = pal.water[1];
    for (let i = 0; i < 9; i++) {
      const ry = SURFACE_Y + 26 + i * 26;
      ctx.globalAlpha = 0.16 + hashNoise(i * 7.1) * 0.14;
      ctx.fillRect(430 + hashNoise(i * 3.9) * 60, ry, 470, 5 + hashNoise(i) * 5);
    }
    ctx.globalAlpha = 1;
  }

  // Sun glitter over the reflection, then the boat riding in front of it.
  glitterPath(ctx, pal, t);
  if (state.spot !== 0) drawBoat(ctx, pal);

  // Ripples from bobber, bite and splash.
  for (const r of state.ripples) {
    const fade = 1 - r.t / r.dur;
    for (let ring = 0; ring < 3; ring++) {
      ctx.strokeStyle = `rgba(255,246,230,${0.4 * fade * (1 - ring * 0.28)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, Math.max(2, r.r - ring * 17), Math.max(1, (r.r - ring * 17) * 0.24), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Dock, tackle, bucket, angler.
  drawDock(ctx, pal, t);
  drawTackleAndBucket(ctx, state);
  const pose = drawAngler(ctx, state, pal);

  // Far-shore lantern on the right.
  ctx.fillStyle = '#2e2118';
  ctx.fillRect(948, SURFACE_Y - 66, 5, 74);
  lantern(ctx, 950, SURFACE_Y - 78, pal, t, 3);

  // Fish on the line.
  if (state.phase === 'hooked' && state.hooked) {
    const h = state.hooked;
    const len = 150 + h.kg * 34;
    if (h.fishY < SURFACE_Y + 6) splashCrown(ctx, h.fishX, SURFACE_Y + 2, 0.55, t, 31);
    drawFish(ctx, h.species, h.fishX, h.fishY, len, h.angle, { flip: true, bend: 0.05, hero: true });
  }
  if (state.phase === 'caught' && state.caughtPose) {
    const p = state.caughtPose;
    const hp = heroPose(p);
    // Splash at the exit point under the tail, right of the glitter lane.
    splashCrown(ctx, 852, SURFACE_Y + 4, 1.0, t, 7);
    splashCrown(ctx, 914, SURFACE_Y + 8, 0.55, t, 53);
    // Droplets raining off the hollow of the belly arc.
    for (let i = 0; i < 34; i++) {
      const bx = hp.x - 46 + hashNoise(i * 5.7) * 216;
      const by = hp.y + 52 + hashNoise(i * 8.1) * 72;
      ctx.fillStyle = 'rgba(225,242,255,0.75)';
      ctx.beginPath();
      ctx.ellipse(bx, by, 1.8, 3.4, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    drawFish(ctx, p.species, hp.x, hp.y, p.len, hp.angle, { flip: true, bend: hp.bend, hero: true });
    // Sparkle motes around the hero at golden hour.
    if (pal.dusk && !pal.night) {
      for (let i = 0; i < 22; i++) {
        const sx = 470 + hashNoise(i * 4.9) * 470;
        const sy = 190 + hashNoise(i * 6.7) * 250;
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i * 1.7));
        ctx.fillStyle = `rgba(255,214,140,${0.5 * tw})`;
        ctx.beginPath(); ctx.arc(sx, sy, 1.6 + hashNoise(i) * 1.6, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  drawLineAndBobber(ctx, state, pose);

  // Live particles from casts and splashes.
  for (const p of state.particles) {
    const fade = 1 - p.t / p.life;
    ctx.fillStyle = p.kind === 'foam' ? `rgba(255,250,240,${0.9 * fade})` : `rgba(215,238,255,${0.8 * fade})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }

  // Fireflies once the light goes.
  if (state.minutes >= 1050) {
    for (const f of decor.fireflies) {
      const fx = f.x + Math.sin(t * 0.6 + f.ph) * 22;
      const fy = f.y + Math.cos(t * 0.45 + f.ph * 2) * 13;
      const pulse = Math.max(0, Math.sin(t * 1.6 + f.ph * 3));
      if (pulse < 0.25) continue;
      const g = ctx.createRadialGradient(fx, fy, 0.5, fx, fy, 13);
      g.addColorStop(0, `rgba(255,240,160,${0.85 * pulse})`);
      g.addColorStop(1, 'rgba(255,240,160,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(fx, fy, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(255,248,200,${pulse})`;
      ctx.beginPath(); ctx.arc(fx, fy, f.r * 0.7, 0, Math.PI * 2); ctx.fill();
    }
  }

  foregroundReeds(ctx, state, pal);

  // Gentle vignette to seat the scene.
  const vig = ctx.createRadialGradient(490, 360, 330, 490, 360, 760);
  vig.addColorStop(0, 'rgba(10,8,30,0)');
  vig.addColorStop(1, `rgba(10,8,30,${0.16 + pal.dark * 0.22})`);
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, SCENE_W, H);

  ctx.restore();
}
