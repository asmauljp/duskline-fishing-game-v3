// Scene renderer: layered lake diorama, palette driven by the clock.
// Everything is painted paths; decor comes seeded from world.makeDecor so
// staged screenshots are identical on every run.
import { SCENE_W, H, SURFACE_Y, DOCK_Y, RODS } from './config.js';
import { hashNoise } from './random.js';
import { drawFish, mouthPos } from './fishart.js';
import { speciesById } from './species.js';

// ---- palette ------------------------------------------------------------
const KEYS = [
  // min, skyTop, skyMid, skyBot, sun, waterTop, waterBot, mtnFar, mtnMid, mtnNear, trees, dark
  [360,  '#3d4a7a', '#8a7aa8', '#f2b98a', '#ffd9a0', '#5d7fa8', '#2c4468', '#8d94bd', '#6a74a3', '#47538a', '#33406e', 0.45],
  [480,  '#5d94c9', '#a8c8e4', '#f6e3bc', '#ffedb8', '#6fa8c4', '#35648c', '#93a8c4', '#6f8cae', '#4d6f92', '#3c5c46', 0.08],
  [780,  '#3f8fd2', '#8ec9ec', '#dff2f2', '#fff6d8', '#4fa3c9', '#256b96', '#8fb0cc', '#6390b4', '#42749c', '#2f5c3e', 0.0],
  [1020, '#4a7fc0', '#a8b8d8', '#f8d9a0', '#ffe9b0', '#5d94b8', '#2c5c84', '#8d9cc0', '#677fa8', '#465f8c', '#33543e', 0.05],
  [1122, '#4a3a72', '#9a5a7e', '#f59a56', '#ffb347', '#6a5a8c', '#2e2a56', '#7e6f9e', '#5d4f85', '#3e3468', '#2c2c4e', 0.38],
  [1170, '#2c2a52', '#5d4470', '#c96a5a', '#ff9a56', '#45406e', '#1e1c3e', '#554e7e', '#403a63', '#2a2748', '#1e2038', 0.72],
  [1200, '#141432', '#2c2c52', '#4a4468', '#e8ecf4', '#2c3454', '#12142c', '#34365c', '#272a4a', '#1a1c38', '#12142a', 1.0],
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')';
}

export function palette(minutes) {
  const m = Math.max(KEYS[0][0], Math.min(KEYS[KEYS.length - 1][0], minutes));
  let i = 0;
  while (i < KEYS.length - 2 && m > KEYS[i + 1][0]) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const t = (m - a[0]) / (b[0] - a[0]);
  const names = ['skyTop', 'skyMid', 'skyBot', 'sun', 'waterTop', 'waterBot', 'mtnFar', 'mtnMid', 'mtnNear', 'trees'];
  const p = { minutes: m, dark: a[11] + (b[11] - a[11]) * t };
  names.forEach((n, k) => { p[n] = mix(a[k + 1], b[k + 1], t); });
  // sun travels an arc; moon takes over after dusk
  const dayT = (m - 360) / (1200 - 360);
  p.sunX = 120 + dayT * 680;
  // artistic arc: the golden-hour sun still hangs over the far ridge
  p.sunY = 288 - Math.sin(Math.PI * Math.min(1, Math.max(0, (m - 330) / 900))) * 228;
  p.moonX = 838; p.moonY = 118;
  p.golden = Math.max(0, 1 - Math.abs(m - 1122) / 130);
  return p;
}

// ---- small helpers ------------------------------------------------------
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function glowDot(ctx, x, y, r, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ---- sky ----------------------------------------------------------------
function drawSky(ctx, state, p) {
  const g = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  g.addColorStop(0, p.skyTop);
  g.addColorStop(0.55, p.skyMid);
  g.addColorStop(1, p.skyBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SCENE_W, SURFACE_Y + 2);

  if (p.dark > 0.25) {
    for (const s of state.decor.stars) {
      const tw = 0.55 + 0.45 * Math.sin(state.t * 1.7 + s.tw);
      ctx.globalAlpha = (p.dark - 0.2) * tw;
      ctx.fillStyle = '#f4f6ff';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // sun / moon
  if (p.dark < 0.85) {
    glowDot(ctx, p.sunX, p.sunY, 150 + p.golden * 90, p.sun, 0.55);
    const sg = ctx.createRadialGradient(p.sunX - 12, p.sunY - 12, 4, p.sunX, p.sunY, 42);
    sg.addColorStop(0, '#fffbe8');
    sg.addColorStop(0.7, p.sun);
    sg.addColorStop(1, p.golden > 0.4 ? '#f07f3a' : p.sun);
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(p.sunX, p.sunY, 40, 0, Math.PI * 2); ctx.fill();
  }
  if (p.dark > 0.55) {
    glowDot(ctx, p.moonX, p.moonY, 105, '#cfd8f4', 0.5 * p.dark);
    ctx.fillStyle = '#e9edf8';
    ctx.beginPath(); ctx.arc(p.moonX, p.moonY, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(160,170,200,0.5)';
    for (const [dx, dy, r] of [[-9, -6, 6], [8, 4, 8], [-2, 12, 5], [13, -11, 4]]) {
      ctx.beginPath(); ctx.arc(p.moonX + dx, p.moonY + dy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath(); ctx.arc(p.moonX - 11, p.moonY - 12, 20, 0, Math.PI * 2); ctx.fill();
  }

  // clouds: soft layered puffs, tinted by the hour, lit from the sun
  // side. Each puff is a wide faint halo under a smaller body with a
  // thin shaded underside, at low alpha, so dusk clouds glow instead
  // of sitting on the sky as flat pink slabs.
  for (const c of state.decor.clouds) {
    const cx = ((c.x + state.t * c.v) % 1120) - 70;
    const base = p.dark > 0.6 ? 'rgba(62,64,102,' : p.golden > 0.35 ? 'rgba(252,216,192,' : 'rgba(255,252,248,';
    const shade = p.dark > 0.6 ? 'rgba(38,40,72,' : p.golden > 0.35 ? 'rgba(206,152,158,' : 'rgba(196,216,238,';
    for (let i = 0; i < c.puffs; i++) {
      const px = cx + (hashNoise(c.seed + i * 1.7) - 0.5) * 124 * c.s;
      const py = c.y * 0.82 + (hashNoise(c.seed + i * 2.9) - 0.5) * 30 * c.s;
      const pr = (9 + hashNoise(c.seed + i * 4.1) * 21) * c.s;
      const squash = 0.44 + hashNoise(c.seed + i * 5.3) * 0.18;
      ctx.fillStyle = base + '0.13)';
      ctx.beginPath(); ctx.ellipse(px, py, pr * 1.85, pr * squash * 1.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = shade + '0.16)';
      ctx.beginPath(); ctx.ellipse(px, py + pr * 0.30, pr * 1.35, pr * squash, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = base + '0.34)';
      ctx.beginPath(); ctx.ellipse(px, py, pr * 1.4, pr * squash, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = base + '0.22)';
      ctx.beginPath(); ctx.ellipse(px - pr * 0.35, py - pr * 0.22, pr * 0.85, pr * squash * 0.8, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  // birds: mixed sizes, some gliding with bodies, some distant chevrons
  ctx.strokeStyle = p.dark > 0.6 ? 'rgba(20,22,44,0.8)' : 'rgba(40,44,74,0.75)';
  ctx.lineCap = 'round';
  state.decor.birds.forEach((b, i) => {
    const bx = ((b.x + state.t * b.v) % 1080) - 50;
    const by = b.y + Math.sin(state.t * 0.9 + b.ph) * 7;
    const flap = Math.sin(state.t * 6 + b.ph) * 0.55;
    const w = 13 * b.s;
    ctx.lineWidth = 2.4 * b.s;
    ctx.beginPath();
    ctx.moveTo(bx - w, by - flap * w * 0.5);
    ctx.quadraticCurveTo(bx - w * 0.4, by + w * 0.22, bx, by);
    ctx.quadraticCurveTo(bx + w * 0.4, by + w * 0.22, bx + w, by - flap * w * 0.5);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.fillStyle = ctx.strokeStyle;
      ctx.beginPath(); ctx.ellipse(bx, by + 1.5, w * 0.34, w * 0.15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(bx - w * 0.3, by + 1);
      ctx.lineTo(bx - w * 0.62, by - w * 0.14);
      ctx.lineTo(bx - w * 0.58, by + w * 0.2);
      ctx.closePath(); ctx.fill();
    }
  });
}

// ---- mountains + far shore ---------------------------------------------
function ridge(ctx, peaks, baseY, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-20, baseY);
  for (const [x, y] of peaks) ctx.lineTo(x, y);
  ctx.lineTo(SCENE_W + 20, baseY);
  ctx.closePath(); ctx.fill();
}

function snowCaps(ctx, peaks, p) {
  ctx.fillStyle = p.dark > 0.6 ? 'rgba(210,218,240,0.75)' : 'rgba(255,252,246,0.92)';
  for (let i = 1; i < peaks.length - 1; i++) {
    const [x, y] = peaks[i];
    if (y > peaks[i - 1][1] - 26 || y > peaks[i + 1][1] - 26 || y > 196) continue;
    const w = 23 + hashNoise(i * 7.3) * 15;
    ctx.beginPath();
    ctx.moveTo(x - w, y + w * 0.72);
    ctx.lineTo(x, y);
    ctx.lineTo(x + w, y + w * 0.72);
    ctx.lineTo(x + w * 0.42, y + w * 0.52);
    ctx.lineTo(x + w * 0.1, y + w * 0.78);
    ctx.lineTo(x - w * 0.28, y + w * 0.5);
    ctx.lineTo(x - w * 0.55, y + w * 0.8);
    ctx.closePath(); ctx.fill();
  }
}

function pine(ctx, x, baseY, h, color) {
  const w = h * 0.36;
  ctx.fillStyle = color;
  ctx.fillRect(x - h * 0.03, baseY - h * 0.16, h * 0.06, h * 0.16);
  for (let tier = 0; tier < 3; tier++) {
    const ty = baseY - h * (0.12 + tier * 0.27);
    const tw = w * (1 - tier * 0.26);
    ctx.beginPath();
    ctx.moveTo(x - tw / 2, ty);
    ctx.lineTo(x, ty - h * 0.42);
    ctx.lineTo(x + tw / 2, ty);
    ctx.quadraticCurveTo(x, ty - h * 0.07, x - tw / 2, ty);
    ctx.closePath(); ctx.fill();
  }
}

function drawMountains(ctx, state, p) {
  const far = [[-20, 330], [90, 238], [190, 150], [300, 252], [415, 128], [520, 238],
    [625, 168], [730, 262], [835, 142], [930, 240], [1000, 300]];
  const mid = [[-20, 392], [70, 300], [185, 212], [300, 318], [430, 226], [545, 330],
    [660, 248], [775, 340], [880, 262], [1000, 356]];
  const near = [[-20, 440], [120, 356], [265, 404], [420, 338], [575, 410], [720, 352], [865, 412], [1000, 368]];
  ridge(ctx, far, SURFACE_Y + 4, p.mtnFar);
  snowCaps(ctx, far, p);
  // sunlit faces on the far range
  ctx.fillStyle = p.golden > 0.3 ? 'rgba(255,170,110,0.20)' : 'rgba(255,255,255,0.13)';
  for (let i = 1; i < far.length - 1; i++) {
    const [x, y] = far[i];
    if (y > 210) continue;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(far[i + 1][0], far[i + 1][1]);
    ctx.lineTo(x + 26, SURFACE_Y);
    ctx.closePath(); ctx.fill();
  }
  ridge(ctx, mid, SURFACE_Y + 4, p.mtnMid);
  snowCaps(ctx, mid, p);
  ridge(ctx, near, SURFACE_Y + 4, p.mtnNear);
  // pine silhouettes marching along the near ridge + far shore line
  for (const t of state.decor.trees) {
    const shore = t.x > 330;
    const baseY = shore ? SURFACE_Y + 3 : SURFACE_Y - 26 - hashNoise(t.x) * 34;
    pine(ctx, t.x, baseY, t.h * (shore ? 0.62 : 0.8), p.trees);
  }
  // mist band where mountains meet water
  const mist = ctx.createLinearGradient(0, SURFACE_Y - 46, 0, SURFACE_Y + 8);
  mist.addColorStop(0, 'rgba(255,240,225,0)');
  mist.addColorStop(1, 'rgba(255,240,225,' + (0.10 + p.golden * 0.16) + ')');
  ctx.fillStyle = mist;
  ctx.fillRect(0, SURFACE_Y - 46, SCENE_W, 54);
}

// ---- water --------------------------------------------------------------
function drawWater(ctx, state, p) {
  const g = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  g.addColorStop(0, p.waterTop);
  g.addColorStop(0.25, mix(p.waterTop.startsWith('#') ? p.waterTop : '#5d7fa8', '#2c4468', 0.35));
  g.addColorStop(1, p.waterBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, SURFACE_Y, SCENE_W, H - SURFACE_Y);

  // mountain reflections: soft vertical smears
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = p.mtnMid;
  for (let i = 0; i < 26; i++) {
    const x = hashNoise(i * 3.3) * SCENE_W;
    const w = 30 + hashNoise(i * 5.1) * 90;
    ctx.fillRect(x, SURFACE_Y + 2, w, 26 + hashNoise(i * 7.7) * 60);
  }
  ctx.restore();

  // sun / moon glitter path
  const gx = p.dark > 0.7 ? p.moonX : p.sunX;
  const gAlpha = p.dark > 0.7 ? 0.5 : 0.42 + p.golden * 0.62;
  for (let i = 0; i < 130; i++) {
    const fy = hashNoise(i * 1.93 + 3);
    const y = SURFACE_Y + 6 + fy * (H - SURFACE_Y - 20);
    const spread = 14 + fy * 88;
    const x = gx + (hashNoise(i * 2.71 + 8) - 0.5) * 2 * spread
      + Math.sin(state.t * 1.6 + i) * 4;
    const w = (6 + hashNoise(i * 4.3) * 26) * (0.5 + fy);
    ctx.globalAlpha = Math.min(1, gAlpha * (0.40 + 0.70 * hashNoise(i * 6.1 + Math.floor(state.t * 2))));
    ctx.fillStyle = p.dark > 0.7 ? '#dfe6fa' : p.golden > 0.3 ? '#ffbe5e' : '#fff3cf';
    rr(ctx, x - w / 2, y, w, 3.1, 1.5); ctx.fill();
    if (hashNoise(i * 8.3) > 0.72) {
      ctx.globalAlpha = Math.min(1, ctx.globalAlpha + 0.25);
      ctx.fillStyle = '#fff6da';
      rr(ctx, x - w * 0.22, y + 0.5, w * 0.44, 2.0, 1.0); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // ripple lines + sparkles
  ctx.strokeStyle = 'rgba(255,255,255,0.20)';
  ctx.lineWidth = 1.6;
  for (const s of state.decor.sparkles) {
    const a = 0.10 + 0.20 * (0.5 + 0.5 * Math.sin(state.t * s.sp + s.ph));
    ctx.globalAlpha = a;
    const drift = Math.sin(state.t * 0.7 + s.ph) * 6;
    ctx.beginPath();
    ctx.moveTo(s.x + drift, s.y);
    ctx.quadraticCurveTo(s.x + drift + s.w / 2, s.y - 2, s.x + drift + s.w, s.y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // underwater life: weeds, plankton, bubbles, fish silhouettes
  for (const w of state.decor.weeds) {
    ctx.strokeStyle = 'rgba(24,66,52,' + (0.35 + w.tone * 0.3) + ')';
    ctx.lineWidth = 3;
    for (let b = 0; b < w.blades; b++) {
      const bx = w.x + (b - w.blades / 2) * 7;
      const sway = Math.sin(state.t * 1.1 + w.sway + b) * 9;
      ctx.beginPath();
      ctx.moveTo(bx, H - 4);
      ctx.quadraticCurveTo(bx + sway * 0.4, H - w.h * 0.55, bx + sway, H - w.h);
      ctx.stroke();
    }
  }
  ctx.fillStyle = 'rgba(220,245,230,0.5)';
  for (const pl of state.decor.plankton) {
    ctx.globalAlpha = 0.16 + 0.3 * (0.5 + 0.5 * Math.sin(state.t * 1.4 + pl.ph));
    ctx.beginPath(); ctx.arc(pl.x, pl.y, pl.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(230,248,255,0.55)';
  ctx.lineWidth = 1.2;
  for (const b of state.decor.bubbles) {
    const by = SURFACE_Y + 26 + ((b.y - SURFACE_Y + state.t * b.v) % 250);
    ctx.beginPath(); ctx.arc(b.x + Math.sin(state.t * 2 + b.y) * 3, by, b.r, 0, Math.PI * 2); ctx.stroke();
  }
  for (const f of state.decor.school) {
    const fx = ((f.x + state.t * f.sp * f.dir) % 1060 + 1060) % 1060 - 40;
    const fy = f.y + Math.sin(state.t * 1.3 + f.ph) * 6;
    drawFish(ctx, speciesById(f.id), fx, fy, f.len * 0.82, f.dir > 0 ? 0.04 : Math.PI - 0.04,
      { silhouette: 'rgba(16,34,54,0.30)' });
  }

  // surface line highlight
  ctx.fillStyle = 'rgba(255,246,225,' + (0.35 + p.golden * 0.3) + ')';
  ctx.fillRect(0, SURFACE_Y - 1.5, SCENE_W, 3);
}

// ---- spot dressing ------------------------------------------------------
function reedClump(ctx, x, baseY, h, tone, t, seed) {
  const greens = ['#2e5c3a', '#3c7048', '#4d8552', '#6a9a58'];
  for (let i = 0; i < 7; i++) {
    const bx = x + (hashNoise(seed + i * 1.3) - 0.5) * 34;
    const bh = h * (0.7 + hashNoise(seed + i * 2.1) * 0.45);
    const lean = (hashNoise(seed + i * 3.7) - 0.5) * 26 + Math.sin(t * 1.2 + seed + i) * 3;
    ctx.strokeStyle = greens[Math.floor(tone * 3.99)];
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx, baseY);
    ctx.quadraticCurveTo(bx + lean * 0.3, baseY - bh * 0.6, bx + lean, baseY - bh);
    ctx.stroke();
    if (hashNoise(seed + i * 5.3) > 0.62) {
      // cattail head
      ctx.strokeStyle = '#7a5a34';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(bx + lean * 0.92, baseY - bh * 0.94);
      ctx.lineTo(bx + lean, baseY - bh * 1.06);
      ctx.stroke();
      ctx.strokeStyle = '#c9a86a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx + lean, baseY - bh * 1.06);
      ctx.lineTo(bx + lean + 2, baseY - bh * 1.16);
      ctx.stroke();
    }
  }
}

function drawSpotDressing(ctx, state, p) {
  const spot = state.spot;
  if (spot === 0) {
    // Reed Shallows: reed beds across the mid-water
    for (let i = 0; i < 9; i++) {
      const x = 400 + i * 68 + hashNoise(i * 3.1) * 30;
      reedClump(ctx, x, SURFACE_Y + 26, 96 + hashNoise(i * 5.7) * 46, hashNoise(i * 7.9), state.t, i * 13.7);
    }
    reedClump(ctx, 356, SURFACE_Y + 18, 74, 0.4, state.t, 91.2);
  } else if (spot === 2) {
    // Rocky Point: faceted boulders breaking the surface
    const rocks = [[452, 452, 96, 52], [566, 462, 74, 40], [668, 450, 112, 60],
      [788, 464, 82, 42], [884, 456, 66, 36], [392, 466, 54, 30]];
    for (const [x, y, w, h] of rocks) {
      const g = ctx.createLinearGradient(x, y - h, x, y + h * 0.4);
      g.addColorStop(0, p.dark > 0.6 ? '#4a4e66' : '#8d94a2');
      g.addColorStop(1, p.dark > 0.6 ? '#262a40' : '#565e6e');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x - w / 2, y + h * 0.32);
      ctx.lineTo(x - w * 0.34, y - h * 0.55);
      ctx.lineTo(x - w * 0.05, y - h);
      ctx.lineTo(x + w * 0.30, y - h * 0.72);
      ctx.lineTo(x + w / 2, y + h * 0.32);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.20)';
      ctx.beginPath();
      ctx.moveTo(x - w * 0.05, y - h);
      ctx.lineTo(x + w * 0.30, y - h * 0.72);
      ctx.lineTo(x + w * 0.12, y - h * 0.1);
      ctx.lineTo(x - w * 0.16, y - h * 0.34);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y + h * 0.36, w * 0.62, 7, 0, 0, Math.PI);
      ctx.stroke();
    }
  } else {
    // Deep Pool: a darker, deeper heart to the water
    const g = ctx.createRadialGradient(690, 560, 40, 690, 560, 330);
    g.addColorStop(0, 'rgba(10,22,48,0.42)');
    g.addColorStop(1, 'rgba(10,22,48,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(690, 560, 330, 150, 0, 0, Math.PI * 2); ctx.fill();
    reedClump(ctx, 946, SURFACE_Y + 30, 120, 0.3, state.t, 55.1);
    reedClump(ctx, 420, SURFACE_Y + 16, 62, 0.6, state.t, 77.4);
  }
  // lily pads with flowers
  for (const l of state.decor.lilies) {
    if (state.spot === 2 && l.x > 420 && l.x < 920 && l.y < SURFACE_Y + 40) continue;
    const bob = Math.sin(state.t * 1.5 + l.rot) * 1.6;
    ctx.save();
    ctx.translate(l.x, l.y + bob);
    ctx.rotate(l.rot);
    ctx.fillStyle = 'rgba(10,30,26,0.35)';
    ctx.beginPath(); ctx.ellipse(2, 4, l.r, l.r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    const lg = ctx.createRadialGradient(-l.r * 0.3, -l.r * 0.2, 2, 0, 0, l.r);
    lg.addColorStop(0, '#5d9a58');
    lg.addColorStop(1, '#2e5c3a');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, l.r, 0.5, Math.PI * 2 - 0.5);
    ctx.closePath();
    ctx.save(); ctx.scale(1, 0.46); ctx.fill(); ctx.restore();
    ctx.strokeStyle = 'rgba(220,245,210,0.35)';
    ctx.lineWidth = 1.4;
    for (let v = 0; v < 5; v++) {
      const a = 0.8 + v * 1.05;
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * l.r * 0.9, Math.sin(a) * l.r * 0.42);
      ctx.stroke();
    }
    if (l.flower) {
      for (let petal = 0; petal < 6; petal++) {
        const a = (petal / 6) * Math.PI * 2;
        ctx.fillStyle = petal % 2 ? '#f6c9d8' : '#fdf0f4';
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 6, Math.sin(a) * 3.4 - 3, 6.4, 4.2, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f2b93e';
      ctx.beginPath(); ctx.arc(0, -3, 3.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}

// ---- boat + lanterns ----------------------------------------------------
function lantern(ctx, x, y, s, p, t) {
  const lit = 0.25 + p.dark * 0.75 + p.golden * 0.45;
  glowDot(ctx, x, y, 66 * s, '#ffb85e', Math.min(1, lit) * 0.75);
  ctx.strokeStyle = '#2c2118';
  ctx.lineWidth = 2.4 * s;
  ctx.beginPath(); ctx.moveTo(x, y - 26 * s); ctx.lineTo(x, y - 15 * s); ctx.stroke();
  ctx.fillStyle = '#3a2c1e';
  ctx.beginPath();
  ctx.moveTo(x - 13 * s, y - 13 * s);
  ctx.lineTo(x + 13 * s, y - 13 * s);
  ctx.lineTo(x + 8 * s, y - 20 * s);
  ctx.lineTo(x - 8 * s, y - 20 * s);
  ctx.closePath(); ctx.fill();
  const fg = ctx.createRadialGradient(x, y, 1, x, y, 15 * s);
  fg.addColorStop(0, '#fff3cf');
  fg.addColorStop(0.55, '#ffc06a');
  fg.addColorStop(1, '#e07f2e');
  ctx.fillStyle = fg;
  rr(ctx, x - 10 * s, y - 13 * s, 20 * s, 26 * s, 4 * s); ctx.fill();
  ctx.strokeStyle = '#2c2118';
  ctx.lineWidth = 2.2 * s;
  rr(ctx, x - 10 * s, y - 13 * s, 20 * s, 26 * s, 4 * s); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 10 * s, y - 4 * s); ctx.lineTo(x + 10 * s, y - 4 * s);
  ctx.moveTo(x, y - 13 * s); ctx.lineTo(x, y + 13 * s);
  ctx.stroke();
  ctx.fillStyle = '#3a2c1e';
  ctx.fillRect(x - 11 * s, y + 13 * s, 22 * s, 4 * s);
  // flame flicker
  const fl = Math.sin(t * 11 + x) * 1.6 * s;
  ctx.fillStyle = 'rgba(255,250,230,0.95)';
  ctx.beginPath();
  ctx.ellipse(x + fl * 0.4, y + 2 * s, 3.4 * s, 6.4 * s, fl * 0.06, 0, Math.PI * 2);
  ctx.fill();
}

function lightStreak(ctx, x, y0, len, p, t) {
  const lit = 0.2 + p.dark * 0.8 + p.golden * 0.4;
  for (let i = 0; i < 16; i++) {
    const fy = i / 16;
    const y = y0 + fy * len;
    const w = (26 - fy * 12) * (0.7 + hashNoise(i * 3.9 + Math.floor(t * 3)) * 0.6);
    ctx.globalAlpha = Math.min(1, lit) * (1 - fy) * 0.5;
    ctx.fillStyle = '#ffb85e';
    rr(ctx, x - w / 2 + Math.sin(t * 2 + i * 1.7) * 3, y, w, 3, 1.5);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawBoat(ctx, state, p) {
  const bob = Math.sin(state.t * 1.4) * 2.4;
  const x = 902, y = SURFACE_Y + 26 + bob;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(state.t * 1.1) * 0.016);
  // hull reflection
  ctx.fillStyle = 'rgba(20,26,48,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 30, 62, 9, 0, 0, Math.PI * 2); ctx.fill();
  const hg = ctx.createLinearGradient(0, -16, 0, 26);
  hg.addColorStop(0, '#8a5f3a');
  hg.addColorStop(1, '#54381f');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.moveTo(-64, -14);
  ctx.quadraticCurveTo(-58, 16, -30, 24);
  ctx.lineTo(38, 24);
  ctx.quadraticCurveTo(62, 14, 68, -18);
  ctx.quadraticCurveTo(30, -8, 0, -8);
  ctx.quadraticCurveTo(-34, -8, -64, -14);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(40,24,12,0.6)';
  ctx.lineWidth = 2;
  for (const yy of [2, 12]) {
    ctx.beginPath();
    ctx.moveTo(-56, yy - 6);
    ctx.quadraticCurveTo(0, yy + 5, 58, yy - 8);
    ctx.stroke();
  }
  ctx.fillStyle = '#a87c4e';
  ctx.fillRect(-40, -12, 76, 6);
  ctx.fillRect(-14, -4, 10, 16); // seat block
  // coiled rope + oar
  ctx.strokeStyle = '#c9b18c';
  ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.ellipse(30, -10, 13, 5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(30, -13, 9, 3.6, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, -14); ctx.lineTo(-52, 16); ctx.stroke();
  ctx.fillStyle = '#96683e';
  ctx.beginPath(); ctx.ellipse(-56, 20, 13, 5.4, 0.6, 0, Math.PI * 2); ctx.fill();
  // stern lantern on a short post
  ctx.strokeStyle = '#4a3520';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(56, -14); ctx.lineTo(56, -52); ctx.stroke();
  ctx.restore();
  lantern(ctx, x + 56, y - 66, 0.82, p, state.t);
  lightStreak(ctx, x + 56, SURFACE_Y + 34, 120, p, state.t);
  // mooring rope toward the reeds
  ctx.strokeStyle = 'rgba(201,177,140,0.75)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x - 62, y - 12);
  ctx.quadraticCurveTo(x - 96, y + 14, x - 128, SURFACE_Y + 30);
  ctx.stroke();
}

// ---- dock + props -------------------------------------------------------
function drawDock(ctx, state, p) {
  const x0 = 8, x1 = 392, top = DOCK_Y;
  // posts + braces + reflections
  for (const px of [44, 150, 258, 366]) {
    const pg = ctx.createLinearGradient(px, 0, px + 20, 0);
    pg.addColorStop(0, '#6e4c2c');
    pg.addColorStop(0.5, '#8a6238');
    pg.addColorStop(1, '#4e3419');
    ctx.fillStyle = pg;
    ctx.fillRect(px, top + 8, 20, 128);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(px + 3, top + 8, 3, 128);
    // rope wrap near the waterline
    ctx.strokeStyle = '#c9b18c';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(px - 2, top + 34 + i * 6);
      ctx.lineTo(px + 22, top + 38 + i * 6);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(18,26,48,0.30)';
    ctx.fillRect(px + 2, top + 136, 16, 44);
    ctx.strokeStyle = 'rgba(255,255,255,0.30)';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(px + 10, top + 140, 24, 5, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.strokeStyle = '#5d3f22';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(58, top + 96); ctx.lineTo(152, top + 22); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(272, top + 96); ctx.lineTo(364, top + 22); ctx.stroke();

  // deck: individual planks with grain, gaps, nail heads, warm rim light
  const deckH = 20;
  for (let i = 0; i < 9; i++) {
    const px = x0 + i * ((x1 - x0) / 9);
    const pw = (x1 - x0) / 9 - 3;
    const tone = 0.88 + hashNoise(i * 4.7) * 0.24;
    const g = ctx.createLinearGradient(px, top, px, top + deckH);
    g.addColorStop(0, 'rgb(' + Math.round(168 * tone) + ',' + Math.round(118 * tone) + ',' + Math.round(72 * tone) + ')');
    g.addColorStop(1, 'rgb(' + Math.round(110 * tone) + ',' + Math.round(74 * tone) + ',' + Math.round(44 * tone) + ')');
    ctx.fillStyle = g;
    rr(ctx, px, top, pw, deckH, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(70,44,20,0.45)';
    ctx.lineWidth = 1.3;
    for (let grain = 0; grain < 2; grain++) {
      const gy = top + 6 + grain * 7 + hashNoise(i * 9 + grain) * 3;
      ctx.beginPath();
      ctx.moveTo(px + 4, gy);
      ctx.quadraticCurveTo(px + pw / 2, gy + (hashNoise(i + grain * 3) - 0.5) * 4, px + pw - 4, gy);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(46,30,16,0.8)';
    for (const nx of [px + 6, px + pw - 6]) {
      ctx.beginPath(); ctx.arc(nx, top + deckH / 2, 2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.fillStyle = p.golden > 0.3 ? 'rgba(255,190,120,0.55)' : 'rgba(255,255,255,0.35)';
  ctx.fillRect(x0, top, x1 - x0, 2.6);
  ctx.fillStyle = 'rgba(30,20,12,0.5)';
  ctx.fillRect(x0, top + deckH, x1 - x0, 5);

  // lantern post at the dock head
  ctx.fillStyle = '#4e3419';
  ctx.fillRect(34, top - 118, 9, 118);
  ctx.fillRect(34, top - 122, 34, 7);
  ctx.strokeStyle = '#4e3419';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(38, top - 84); ctx.lineTo(62, top - 116); ctx.stroke();
  lantern(ctx, 60, top - 92, 1.0, p, state.t);
  lightStreak(ctx, 60, SURFACE_Y + 30, 150, p, state.t);

  // tackle box: fully clear of the reeds, label facing the viewer
  const bx = 84, by = top - 56, bw = 78, bh = 56;
  ctx.fillStyle = 'rgba(20,14,8,0.35)';
  ctx.beginPath(); ctx.ellipse(bx + bw / 2, top + 3, bw * 0.56, 7, 0, 0, Math.PI * 2); ctx.fill();
  const bg = ctx.createLinearGradient(bx, by, bx, by + bh);
  bg.addColorStop(0, '#4d7050');
  bg.addColorStop(1, '#2e4a34');
  ctx.fillStyle = bg;
  rr(ctx, bx, by, bw, bh, 7); ctx.fill();
  ctx.fillStyle = '#5d8262';
  rr(ctx, bx - 3, by - 9, bw + 6, 18, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(18,30,20,0.7)';
  ctx.lineWidth = 2;
  rr(ctx, bx, by, bw, bh, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(bx, by + 12); ctx.lineTo(bx + bw, by + 12); ctx.stroke();
  // handle + latches
  ctx.strokeStyle = '#22382a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(bx + 18, by - 9);
  ctx.quadraticCurveTo(bx + bw / 2, by - 30, bx + bw - 18, by - 9);
  ctx.stroke();
  ctx.fillStyle = '#c9a86a';
  for (const lx of [bx + 12, bx + bw - 20]) {
    rr(ctx, lx, by + 4, 8, 15, 2); ctx.fill();
  }
  // label plate
  ctx.fillStyle = '#f3e5c4';
  rr(ctx, bx + 9, by + 22, bw - 18, 24, 4); ctx.fill();
  ctx.strokeStyle = '#8a6a3a';
  ctx.lineWidth = 1.6;
  rr(ctx, bx + 9, by + 22, bw - 18, 24, 4); ctx.stroke();
  ctx.fillStyle = '#4a3520';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TACKLE', bx + bw / 2, by + 35);

  // bucket with the morning's fish peeking out
  const kx = 296, ky = top;
  ctx.fillStyle = 'rgba(20,14,8,0.35)';
  ctx.beginPath(); ctx.ellipse(kx + 26, ky + 3, 34, 6, 0, 0, Math.PI * 2); ctx.fill();
  const kg = ctx.createLinearGradient(kx, ky - 44, kx + 52, ky);
  kg.addColorStop(0, '#7d99a8');
  kg.addColorStop(0.5, '#a8c2cc');
  kg.addColorStop(1, '#5d7a88');
  ctx.fillStyle = kg;
  ctx.beginPath();
  ctx.moveTo(kx, ky - 44);
  ctx.lineTo(kx + 52, ky - 44);
  ctx.lineTo(kx + 46, ky);
  ctx.lineTo(kx + 6, ky);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(40,58,68,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(kx + 2, ky - 30); ctx.lineTo(kx + 50, ky - 30); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(kx + 4, ky - 14); ctx.lineTo(kx + 48, ky - 14); ctx.stroke();
  ctx.fillStyle = '#3d6a7e';
  ctx.beginPath(); ctx.ellipse(kx + 26, ky - 44, 26, 6.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(200,235,245,0.75)';
  ctx.beginPath(); ctx.ellipse(kx + 20, ky - 45.5, 15, 3.6, 0, 0, Math.PI * 2); ctx.fill();
  drawFish(ctx, speciesById('perch'), kx + 24, ky - 52, 62, -0.55, {});
  ctx.strokeStyle = '#4a5c66';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(kx + 26, ky - 44, 27, Math.PI * 1.08, Math.PI * 1.72);
  ctx.stroke();

  // coiled spare line + creel basket by the angler's feet
  ctx.strokeStyle = '#c9b18c';
  ctx.lineWidth = 3.6;
  ctx.beginPath(); ctx.ellipse(196, top - 4, 17, 6, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(196, top - 8, 12, 4.4, 0, 0, Math.PI * 2); ctx.stroke();
}

// ---- angler -------------------------------------------------------------
function drawAngler(ctx, state, p, grip) {
  const feetY = DOCK_Y;
  const lean = state.phase === 'caught' ? -0.06 : state.phase === 'charging' ? 0.05 : 0;
  ctx.save();
  ctx.translate(228, feetY);
  ctx.rotate(lean);
  // soft shadow + reflection smear
  ctx.fillStyle = 'rgba(20,14,8,0.38)';
  ctx.beginPath(); ctx.ellipse(6, 3, 52, 8, 0, 0, Math.PI * 2); ctx.fill();

  const skin = '#e8b08a', skinShade = '#c98a5e';
  // legs: waders with folds, boots with soles and straps
  for (const [lx, bend] of [[-16, 0], [14, 4]]) {
    const lg = ctx.createLinearGradient(lx - 13, 0, lx + 13, 0);
    lg.addColorStop(0, '#4a5c46');
    lg.addColorStop(0.5, '#64785c');
    lg.addColorStop(1, '#3c4c3a');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(lx - 13, -96);
    ctx.quadraticCurveTo(lx - 15, -48, lx - 11 + bend, -16);
    ctx.lineTo(lx + 12 + bend, -16);
    ctx.quadraticCurveTo(lx + 14, -52, lx + 13, -96);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(30,40,28,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lx - 4, -88);
    ctx.quadraticCurveTo(lx - 6, -50, lx - 3 + bend, -20);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lx + 7, -84);
    ctx.quadraticCurveTo(lx + 9, -48, lx + 7 + bend, -20);
    ctx.stroke();
    // boot
    const bg2 = ctx.createLinearGradient(lx - 13, 0, lx + 22, 0);
    bg2.addColorStop(0, '#3a2c1e');
    bg2.addColorStop(0.55, '#5d4630');
    bg2.addColorStop(1, '#2e2114');
    ctx.fillStyle = bg2;
    ctx.beginPath();
    ctx.moveTo(lx - 12 + bend, -34);
    ctx.lineTo(lx + 12 + bend, -34);
    ctx.lineTo(lx + 12 + bend, -10);
    ctx.quadraticCurveTo(lx + 30 + bend, -8, lx + 31 + bend, -2);
    ctx.lineTo(lx + 31 + bend, 0);
    ctx.lineTo(lx - 12 + bend, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1e150c';
    ctx.fillRect(lx - 12 + bend, -4, 43, 4);
    ctx.fillStyle = '#c9a86a';
    ctx.fillRect(lx + 6 + bend, -28, 8, 6);
    ctx.fillStyle = 'rgba(255,220,170,0.35)';
    ctx.fillRect(lx - 9 + bend, -34, 4, 26);
  }

  // torso: shirt, fishing vest with pockets, scarf
  const tg = ctx.createLinearGradient(-30, -190, 34, -90);
  tg.addColorStop(0, '#a8542e');
  tg.addColorStop(1, '#7e3c20');
  ctx.fillStyle = tg;
  ctx.beginPath();
  ctx.moveTo(-27, -92);
  ctx.quadraticCurveTo(-33, -150, -22, -182);
  ctx.quadraticCurveTo(0, -194, 24, -184);
  ctx.quadraticCurveTo(34, -146, 29, -92);
  ctx.quadraticCurveTo(0, -84, -27, -92);
  ctx.closePath(); ctx.fill();
  const vg = ctx.createLinearGradient(-28, 0, 30, 0);
  vg.addColorStop(0, '#5d6e3e');
  vg.addColorStop(0.55, '#75854c');
  vg.addColorStop(1, '#48582e');
  ctx.fillStyle = vg;
  ctx.beginPath();
  ctx.moveTo(-27, -94);
  ctx.quadraticCurveTo(-31, -148, -21, -180);
  ctx.lineTo(2, -176);
  ctx.lineTo(4, -92);
  ctx.quadraticCurveTo(-12, -87, -27, -94);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(29, -94);
  ctx.quadraticCurveTo(33, -146, 24, -182);
  ctx.lineTo(9, -177);
  ctx.lineTo(8, -92);
  ctx.quadraticCurveTo(20, -88, 29, -94);
  ctx.closePath(); ctx.fill();
  // vest pockets with flaps + stitching
  for (const [px, py, pw, ph] of [[-24, -140, 20, 22], [10, -140, 18, 22], [-24, -110, 20, 18], [10, -110, 18, 18]]) {
    ctx.fillStyle = '#67784a';
    rr(ctx, px, py, pw, ph, 3); ctx.fill();
    ctx.fillStyle = '#55663c';
    rr(ctx, px, py, pw, 7, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(240,230,190,0.55)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 3]);
    rr(ctx, px + 2, py + 2, pw - 4, ph - 4, 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#c9a86a';
    ctx.beginPath(); ctx.arc(px + pw / 2, py + 3.5, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  // shirt folds + belt
  ctx.strokeStyle = 'rgba(90,40,18,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(6, -172); ctx.quadraticCurveTo(4, -140, 6, -112); ctx.stroke();
  ctx.fillStyle = '#4a3520';
  ctx.fillRect(-28, -98, 58, 9);
  ctx.fillStyle = '#c9a86a';
  rr(ctx, -4, -97, 13, 7, 2); ctx.fill();
  // scarf
  ctx.fillStyle = '#c94a34';
  ctx.beginPath();
  ctx.moveTo(-14, -186);
  ctx.quadraticCurveTo(2, -176, 18, -186);
  ctx.quadraticCurveTo(20, -172, 8, -168);
  ctx.quadraticCurveTo(-8, -166, -15, -174);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(10, -172);
  ctx.quadraticCurveTo(24, -158, 20, -138);
  ctx.quadraticCurveTo(13, -142, 9, -156);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(13, -160, 5, 18);

  // arms reaching to the rod grips (grip points in world space)
  const shoulder = { x: 16, y: -168 };
  const toLocal = (pt) => ({ x: pt.x - 228, y: pt.y - feetY });
  const handA = toLocal(grip.rear), handB = toLocal(grip.front);
  const elbowA = { x: 34, y: -118 }, elbowB = { x: 52, y: -140 };
  ctx.lineCap = 'round';
  for (const [elbow, hand, shade] of [[elbowA, handA, '#8a4626'], [elbowB, handB, '#a8542e']]) {
    ctx.strokeStyle = shade;
    ctx.lineWidth = 17;
    ctx.beginPath();
    ctx.moveTo(shoulder.x, shoulder.y);
    ctx.quadraticCurveTo(elbow.x, elbow.y, hand.x, hand.y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(70,32,14,0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(shoulder.x + 4, shoulder.y + 8);
    ctx.quadraticCurveTo(elbow.x + 3, elbow.y + 6, hand.x - 2, hand.y + 5);
    ctx.stroke();
    // cuff
    ctx.strokeStyle = '#e8d9b8';
    ctx.lineWidth = 18;
    const cxp = hand.x + (elbow.x - hand.x) * 0.16;
    const cyp = hand.y + (elbow.y - hand.y) * 0.16;
    ctx.beginPath(); ctx.moveTo(cxp, cyp); ctx.lineTo(hand.x, hand.y); ctx.stroke();
  }

  // head: profile-leaning face with nose, beard, eye, hat shadow
  const hx = 4, hy = -206;
  ctx.fillStyle = skinShade;
  ctx.fillRect(hx - 8, hy + 16, 16, 16); // neck
  const hg = ctx.createRadialGradient(hx - 6, hy - 8, 4, hx, hy, 30);
  hg.addColorStop(0, '#f2c49c');
  hg.addColorStop(1, skin);
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.ellipse(hx, hy, 21, 25, 0, 0, Math.PI * 2);
  ctx.fill();
  // nose
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.moveTo(hx + 16, hy - 4);
  ctx.quadraticCurveTo(hx + 27, hy + 3, hx + 24, hy + 8);
  ctx.quadraticCurveTo(hx + 18, hy + 10, hx + 15, hy + 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(160,100,64,0.5)';
  ctx.beginPath(); ctx.ellipse(hx + 20, hy + 8.5, 3.4, 2, 0, 0, Math.PI * 2); ctx.fill();
  // beard: layered shaded mass along jaw
  const beard = ctx.createLinearGradient(hx - 18, hy, hx + 22, hy + 30);
  beard.addColorStop(0, '#6e4a2e');
  beard.addColorStop(0.6, '#54381f');
  beard.addColorStop(1, '#3c2812');
  ctx.fillStyle = beard;
  ctx.beginPath();
  ctx.moveTo(hx - 19, hy - 2);
  ctx.quadraticCurveTo(hx - 20, hy + 20, hx - 6, hy + 29);
  ctx.quadraticCurveTo(hx + 8, hy + 34, hx + 18, hy + 24);
  ctx.quadraticCurveTo(hx + 24, hy + 16, hx + 20, hy + 10);
  ctx.quadraticCurveTo(hx + 12, hy + 15, hx + 4, hy + 13);
  ctx.quadraticCurveTo(hx - 8, hy + 11, hx - 13, hy + 4);
  ctx.quadraticCurveTo(hx - 17, hy + 1, hx - 19, hy - 2);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(220,190,150,0.35)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 6; i++) {
    const bx2 = hx - 13 + i * 6;
    ctx.beginPath();
    ctx.moveTo(bx2, hy + 13 + (i % 2) * 3);
    ctx.quadraticCurveTo(bx2 + 2, hy + 22, bx2 - 1, hy + 29 - Math.abs(i - 2.5) * 2);
    ctx.stroke();
  }
  // moustache + mouth hint
  ctx.fillStyle = '#4a3018';
  ctx.beginPath();
  ctx.ellipse(hx + 15, hy + 12, 8, 3.6, 0.25, 0, Math.PI * 2);
  ctx.fill();
  // ear
  ctx.fillStyle = skinShade;
  ctx.beginPath(); ctx.ellipse(hx - 13, hy + 2, 5, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(140,84,48,0.7)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(hx - 13, hy + 2, 3, -1, 1.6); ctx.stroke();
  // eye + brow + cheek
  ctx.fillStyle = '#fff8ec';
  ctx.beginPath(); ctx.ellipse(hx + 11, hy - 6, 5.4, 4.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2a1a12';
  ctx.beginPath(); ctx.arc(hx + 13, hy - 6, 2.7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(hx + 14, hy - 7.2, 1, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#4a3018';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(hx + 4, hy - 13);
  ctx.quadraticCurveTo(hx + 11, hy - 16, hx + 18, hy - 12);
  ctx.stroke();
  ctx.fillStyle = 'rgba(220,120,80,0.35)';
  ctx.beginPath(); ctx.ellipse(hx + 13, hy + 4, 6, 4, 0, 0, Math.PI * 2); ctx.fill();
  // hat: wide brim, crown, band, feather; shadow cast over the brow
  ctx.fillStyle = 'rgba(90,50,24,0.30)';
  ctx.beginPath(); ctx.ellipse(hx + 3, hy - 13, 20, 9, 0.06, 0, Math.PI); ctx.fill();
  const hatG = ctx.createLinearGradient(hx - 34, hy - 34, hx + 36, hy - 14);
  hatG.addColorStop(0, '#c9a05e');
  hatG.addColorStop(0.6, '#e0bc7c');
  hatG.addColorStop(1, '#a87c42');
  ctx.fillStyle = hatG;
  ctx.beginPath();
  ctx.ellipse(hx + 2, hy - 19, 37, 10.5, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,84,36,0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.ellipse(hx + 2, hy - 19, 30, 8, -0.05, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(hx + 2, hy - 19, 23, 6, -0.05, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = hatG;
  ctx.beginPath();
  ctx.moveTo(hx - 19, hy - 20);
  ctx.quadraticCurveTo(hx - 17, hy - 44, hx + 1, hy - 46);
  ctx.quadraticCurveTo(hx + 19, hy - 44, hx + 21, hy - 20);
  ctx.quadraticCurveTo(hx + 1, hy - 14, hx - 19, hy - 20);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a3a2a';
  ctx.beginPath();
  ctx.moveTo(hx - 19, hy - 26);
  ctx.quadraticCurveTo(hx + 1, hy - 20, hx + 21, hy - 26);
  ctx.lineTo(hx + 21, hy - 19);
  ctx.quadraticCurveTo(hx + 1, hy - 13, hx - 19, hy - 19);
  ctx.closePath(); ctx.fill();
  // feather
  ctx.save();
  ctx.translate(hx - 15, hy - 34);
  ctx.rotate(-0.5);
  const fg2 = ctx.createLinearGradient(0, 0, 0, -34);
  fg2.addColorStop(0, '#c94a34');
  fg2.addColorStop(1, '#f2a541');
  ctx.fillStyle = fg2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(9, -16, 3, -36);
  ctx.quadraticCurveTo(-5, -18, 0, 0);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,40,16,0.6)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(2, -18, 3, -35); ctx.stroke();
  ctx.restore();

  // hands wrapped on the grips (drawn last, over the rod butt area)
  for (const hand of [handA, handB]) {
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.ellipse(hand.x, hand.y, 10.5, 8.6, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(150,92,54,0.75)';
    ctx.lineWidth = 1.7;
    for (let f = 0; f < 3; f++) {
      ctx.beginPath();
      ctx.arc(hand.x - 3 + f * 4.4, hand.y - 3.4, 3.6, Math.PI * 0.9, Math.PI * 1.9);
      ctx.stroke();
    }
    ctx.fillStyle = skinShade;
    ctx.beginPath(); ctx.ellipse(hand.x + 6.5, hand.y + 4.5, 4.6, 3.4, 0.7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // faint reflection of the angler in the water below the dock
  ctx.save();
  ctx.globalAlpha = 0.13;
  ctx.translate(0, 2 * (SURFACE_Y + 96));
  ctx.scale(1, -1);
  ctx.fillStyle = '#2c2118';
  ctx.beginPath(); ctx.ellipse(232, DOCK_Y - 120, 34, 118, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ---- rod, line, bobber, hero -------------------------------------------
function rodGeometry(state) {
  const butt = { x: 262, y: 392 };
  let tip = { x: 452, y: 238 };
  if (state.phase === 'charging') tip = { x: 392 - state.power * 60, y: 196 - state.power * 30 };
  else if (state.phase === 'casting') tip = { x: 486, y: 252 };
  else if (state.phase === 'caught') tip = { x: 446, y: 226 };
  else if (state.phase === 'hooked') tip = { x: 458, y: 214 };
  else if (state.phase === 'bite') tip = { x: 456, y: 232 };
  const mid = {
    x: (butt.x + tip.x) / 2,
    y: (butt.y + tip.y) / 2 - (state.phase === 'caught' || state.phase === 'hooked' ? 26 : 8),
  };
  return { butt, tip, mid };
}

function drawRod(ctx, state, geo) {
  const rod = RODS[state.gear.rod];
  ctx.lineCap = 'round';
  // cork handle + reel
  ctx.strokeStyle = '#c9a06a';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(geo.butt.x - 26, geo.butt.y + 13);
  ctx.lineTo(geo.butt.x + 34, geo.butt.y - 17);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(120,84,40,0.6)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const t = i / 3;
    ctx.beginPath();
    ctx.moveTo(geo.butt.x - 18 + t * 44, geo.butt.y + 9 - t * 22);
    ctx.lineTo(geo.butt.x - 12 + t * 44, geo.butt.y + 17 - t * 22);
    ctx.stroke();
  }
  const reelX = geo.butt.x + 8, reelY = geo.butt.y + 16;
  ctx.fillStyle = '#8d99a2';
  ctx.beginPath(); ctx.arc(reelX, reelY, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d6a72';
  ctx.beginPath(); ctx.arc(reelX, reelY, 10.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e8e2d2';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.arc(reelX, reelY, 4 + i * 2.6, 0.4, Math.PI * 1.7); ctx.stroke();
  }
  ctx.strokeStyle = '#3c464e';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(reelX, reelY);
  ctx.lineTo(reelX + 16, reelY + 12);
  ctx.stroke();
  ctx.fillStyle = '#2e2114';
  ctx.beginPath(); ctx.arc(reelX + 18, reelY + 14, 4.6, 0, Math.PI * 2); ctx.fill();
  // blank with guides
  ctx.strokeStyle = rod.color;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(geo.butt.x + 26, geo.butt.y - 13);
  ctx.quadraticCurveTo(geo.mid.x, geo.mid.y, geo.tip.x, geo.tip.y);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(geo.butt.x + 26, geo.butt.y - 15.5);
  ctx.quadraticCurveTo(geo.mid.x, geo.mid.y - 2.5, geo.tip.x, geo.tip.y - 1.5);
  ctx.stroke();
  ctx.strokeStyle = '#d8dee2';
  ctx.lineWidth = 2;
  for (const t of [0.3, 0.55, 0.78, 0.95]) {
    const gx = (1 - t) * (1 - t) * (geo.butt.x + 26) + 2 * (1 - t) * t * geo.mid.x + t * t * geo.tip.x;
    const gy = (1 - t) * (1 - t) * (geo.butt.y - 13) + 2 * (1 - t) * t * geo.mid.y + t * t * geo.tip.y;
    ctx.beginPath(); ctx.arc(gx, gy + 5 - t * 2, 4.6 - t * 1.8, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawLineTo(ctx, tip, target, sag, taut) {
  ctx.strokeStyle = taut ? 'rgba(255,252,240,0.95)' : 'rgba(240,244,248,0.8)';
  ctx.lineWidth = taut ? 2.2 : 1.7;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, (tip.y + target.y) / 2 + sag, target.x, target.y);
  ctx.stroke();
  if (taut) {
    ctx.strokeStyle = 'rgba(60,50,40,0.35)';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y + 2);
    ctx.quadraticCurveTo((tip.x + target.x) / 2, (tip.y + target.y) / 2 + sag + 2, target.x, target.y + 2);
    ctx.stroke();
  }
}

function drawHook(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = '#e8edf0';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(0, 3);
  ctx.arc(-6, 3, 6, 0, Math.PI * 1.25);
  ctx.stroke();
  ctx.fillStyle = '#f2b93e';
  ctx.beginPath(); ctx.arc(0, -15, 4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#a87c1e';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(0, -15, 4, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

function splash(ctx, state, cx, cy, scale) {
  // foam crown + droplets, deterministic from hashNoise
  for (let i = 0; i < 46; i++) {
    const a = -Math.PI * (0.08 + hashNoise(i * 1.37) * 0.84);
    const dist = (26 + hashNoise(i * 2.53) * 120) * scale;
    const x = cx + Math.cos(a) * dist * 1.25;
    const y = cy + Math.sin(a) * dist * 0.72 - hashNoise(i * 3.91) * 26 * scale;
    const r = (2 + hashNoise(i * 4.77) * 5.4) * scale;
    ctx.fillStyle = i % 4 ? 'rgba(250,253,255,0.92)' : 'rgba(190,228,248,0.85)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    if (i % 3 === 0) {
      ctx.strokeStyle = 'rgba(240,250,255,0.55)';
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      ctx.moveTo(cx + (x - cx) * 0.55, cy - 4);
      ctx.quadraticCurveTo(x, y + 16 * scale, x, y);
      ctx.stroke();
    }
  }
  for (let ring = 0; ring < 3; ring++) {
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.65 - ring * 0.18) + ')';
    ctx.lineWidth = 3 - ring * 0.7;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 4, (86 + ring * 52) * scale, (15 + ring * 8) * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(252,254,255,0.85)';
  for (let i = 0; i < 16; i++) {
    const x = cx + (hashNoise(i * 6.3) - 0.5) * 230 * scale;
    const y = cy + 2 + hashNoise(i * 7.9) * 14 * scale;
    ctx.beginPath();
    ctx.ellipse(x, y, (9 + hashNoise(i * 8.7) * 15) * scale, 4.4 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBobber(ctx, state) {
  const b = state.bobber;
  const y = b.y + (b.dip || 0);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.ellipse(b.x, SURFACE_Y + 5, 30 + (b.dip || 0), 6.5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(b.x, SURFACE_Y + 5, 52 + (b.dip || 0) * 1.6, 9.5, 0, 0, Math.PI * 2); ctx.stroke();
  const g = ctx.createLinearGradient(b.x - 13, y - 13, b.x + 13, y + 13);
  g.addColorStop(0, '#ff7a5c');
  g.addColorStop(0.5, '#e03a2a');
  g.addColorStop(1, '#a81f14');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(b.x, y, 13.5, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#fdf6e9';
  ctx.beginPath(); ctx.arc(b.x, y, 13.5, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = 'rgba(90,30,20,0.55)';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(b.x, y, 13.5, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(b.x - 5, y - 7, 4.4, 3, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7e2418';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(b.x, y - 13); ctx.lineTo(b.x, y - 23); ctx.stroke();
  ctx.fillStyle = '#f2b93e';
  ctx.beginPath(); ctx.arc(b.x, y - 25, 3.8, 0, Math.PI * 2); ctx.fill();
  if (state.phase === 'bite') {
    splash(ctx, state, b.x, SURFACE_Y + 2, 0.42);
  }
}

function drawAction(ctx, state, p, geo) {
  const phase = state.phase;
  if (phase === 'caught' && state.caughtPose) {
    const pose = state.caughtPose;
    // reflection first, under the splash
    ctx.save();
    ctx.globalAlpha = 0.20;
    ctx.translate(0, 2 * (SURFACE_Y + 26));
    ctx.scale(1, -0.62);
    drawFish(ctx, pose.species, pose.x, pose.y, pose.len, -pose.angle, { flip: true });
    ctx.restore();
    drawFish(ctx, pose.species, pose.x, pose.y, pose.len, pose.angle, { flip: true });
    splash(ctx, state, pose.x + 52, SURFACE_Y + 4, 1.25);
    const mouth = mouthPos(pose.x, pose.y, pose.len, pose.angle, true);
    drawLineTo(ctx, geo.tip, { x: mouth.x, y: mouth.y - 14 }, 3, true);
    drawHook(ctx, mouth.x + 2, mouth.y - 2, -0.7);
    // sparkle motes around the hero
    for (let i = 0; i < 22; i++) {
      const x = pose.x - 190 + hashNoise(i * 2.9) * 400;
      const y = pose.y - 130 + hashNoise(i * 4.3) * 240;
      const r = 1.6 + hashNoise(i * 5.7) * 2.8;
      ctx.fillStyle = 'rgba(255,214,140,' + (0.35 + hashNoise(i * 7.1) * 0.5) + ')';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  } else if (phase === 'hooked' && state.hooked) {
    const h = state.hooked;
    const above = h.fishY < SURFACE_Y;
    if (above) splash(ctx, state, h.fishX, SURFACE_Y + 3, 0.8);
    drawFish(ctx, h.species, h.fishX, h.fishY, 150 + h.kg * 26, h.angle,
      above ? { flip: true } : { silhouette: 'rgba(20,40,64,0.55)' });
    const mouth = mouthPos(h.fishX, h.fishY, 150 + h.kg * 26, h.angle, above);
    drawLineTo(ctx, geo.tip, mouth, 6, true);
  } else if (phase === 'casting') {
    drawLineTo(ctx, geo.tip, { x: state.bobber.x, y: state.bobber.y }, 46, false);
    drawBobber(ctx, state);
  } else if (phase === 'waiting' || phase === 'nibble' || phase === 'bite') {
    drawLineTo(ctx, geo.tip, { x: state.bobber.x, y: state.bobber.y + (state.bobber.dip || 0) - 24 },
      phase === 'bite' ? 8 : 34, phase === 'bite');
    drawBobber(ctx, state);
  } else if (phase === 'charging') {
    drawLineTo(ctx, geo.tip, { x: geo.tip.x + 26, y: geo.tip.y + 66 + state.power * 30 }, 12, false);
    ctx.fillStyle = '#f2b93e';
    ctx.beginPath();
    ctx.arc(geo.tip.x + 26, geo.tip.y + 70 + state.power * 30, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // idle: lure dangling from the tip, gentle sway
    const sway = Math.sin(state.t * 1.6) * 7;
    drawLineTo(ctx, geo.tip, { x: geo.tip.x + 16 + sway, y: geo.tip.y + 88 }, 8, false);
    ctx.save();
    ctx.translate(geo.tip.x + 16 + sway, geo.tip.y + 96);
    ctx.rotate(Math.sin(state.t * 1.6) * 0.24);
    const bait = state.gear.bait;
    ctx.fillStyle = ['#c96f5a', '#b8e986', '#e8b93e'][bait];
    ctx.beginPath(); ctx.ellipse(0, 0, 6, 11, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d8dee2';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(-4, 12, 5.4, 0, Math.PI * 1.3); ctx.stroke();
    ctx.restore();
  }
  // ripples + particles from the world
  for (const r of state.ripples) {
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.55 * (1 - r.t / r.dur)) + ')';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.16, 0, 0, Math.PI * 2); ctx.stroke();
  }
  for (const pt of state.particles) {
    ctx.fillStyle = pt.kind === 'foam' ? 'rgba(252,254,255,0.9)' : 'rgba(190,228,248,0.85)';
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
  }
}

// ---- foreground ---------------------------------------------------------
function drawForeground(ctx, state, p) {
  // reed beds behind the dock (drawn before dock in caller order is not
  // possible here, so these frame the bottom corners only, clear of props)
  reedClump(ctx, 26, H + 6, 190, 0.15, state.t, 31.7);
  reedClump(ctx, 92, H + 6, 128, 0.35, state.t, 47.3);
  reedClump(ctx, 958, H + 6, 236, 0.2, state.t, 63.9);
  reedClump(ctx, 902, H + 6, 152, 0.5, state.t, 71.1);
  reedClump(ctx, 640, H + 6, 92, 0.65, state.t, 83.5);
  // big foreground lily pads bottom-centre
  for (const [x, y, r, fl] of [[470, 676, 44, true], [586, 700, 52, false], [356, 702, 40, true], [742, 688, 46, true]]) {
    ctx.save();
    ctx.translate(x, y + Math.sin(state.t * 1.3 + x) * 1.6);
    ctx.fillStyle = 'rgba(8,26,22,0.4)';
    ctx.beginPath(); ctx.ellipse(3, 6, r, r * 0.4, 0, 0, Math.PI * 2); ctx.fill();
    const lg = ctx.createRadialGradient(-r * 0.3, -6, 3, 0, 0, r);
    lg.addColorStop(0, '#6aa862');
    lg.addColorStop(1, '#2c5636');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r, 0.55, Math.PI * 2 - 0.55);
    ctx.closePath();
    ctx.save(); ctx.scale(1, 0.44); ctx.fill(); ctx.restore();
    ctx.strokeStyle = 'rgba(220,245,210,0.4)';
    ctx.lineWidth = 1.6;
    for (let v = 0; v < 6; v++) {
      const a = 0.8 + v * 0.95;
      ctx.beginPath(); ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.4);
      ctx.stroke();
    }
    if (fl) {
      for (let petal = 0; petal < 7; petal++) {
        const a = (petal / 7) * Math.PI * 2;
        ctx.fillStyle = petal % 2 ? '#f2b8cc' : '#fdf0f4';
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 9, Math.sin(a) * 5 - 5, 9.5, 6, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f2b93e';
      ctx.beginPath(); ctx.arc(0, -5, 5.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  // drifting dusk motes / fireflies
  const moteAlpha = 0.25 + p.golden * 0.55 + p.dark * 0.5;
  for (const f of state.decor.fireflies) {
    const x = f.x + Math.sin(state.t * 0.7 + f.ph) * 16;
    const y = f.y + Math.cos(state.t * 0.55 + f.ph * 1.7) * 11;
    const pulse = 0.5 + 0.5 * Math.sin(state.t * 2.2 + f.ph * 3);
    glowDot(ctx, x, y, 13, '#ffd98a', moteAlpha * pulse * 0.8);
    ctx.fillStyle = 'rgba(255,236,180,' + (moteAlpha * pulse) + ')';
    ctx.beginPath(); ctx.arc(x, y, f.r * 0.8, 0, Math.PI * 2); ctx.fill();
  }
  // vignette
  const v = ctx.createRadialGradient(SCENE_W / 2, H / 2, H * 0.42, SCENE_W / 2, H / 2, H * 0.95);
  v.addColorStop(0, 'rgba(10,8,24,0)');
  v.addColorStop(1, 'rgba(10,8,24,' + (0.16 + p.dark * 0.14) + ')');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, SCENE_W, H);
}

export function drawScene(ctx, state) {
  const p = palette(state.minutes);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, SCENE_W, H);
  ctx.clip();
  drawSky(ctx, state, p);
  drawMountains(ctx, state, p);
  drawWater(ctx, state, p);
  drawSpotDressing(ctx, state, p);
  // reeds behind the dock, clear of the tackle box sightline
  reedClump(ctx, 176, SURFACE_Y + 44, 108, 0.45, state.t, 19.3);
  reedClump(ctx, 404, SURFACE_Y + 40, 96, 0.3, state.t, 27.9);
  drawBoat(ctx, state, p);
  drawDock(ctx, state, p);
  const geo = rodGeometry(state);
  drawAngler(ctx, state, p, {
    rear: { x: geo.butt.x - 2, y: geo.butt.y + 2 },
    front: { x: geo.butt.x + 30, y: geo.butt.y - 14 },
  });
  drawRod(ctx, state, geo);
  drawAction(ctx, state, p, geo);
  drawForeground(ctx, state, p);
  ctx.restore();
}
