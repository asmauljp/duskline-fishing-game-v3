// DUSKLINE fish art — painterly procedural fish, one body plan per shape.
// Local space: head points +x, tail at -x, origin at body centre.
// opts: { flip, silhouette:'#hex', alpha, rim:'rgba(...)', detail:true }
//
// Revision notes (v4 painterly pass):
//  - The Moon Koi is the cover hero, so its vermilion patches are kept
//    deliberately separated: white flank must stay visible between them or
//    the fish reads as a plain red goldfish at thumbnail size.
//  - Every species shares the same light model (dark back, lit flank, pale
//    belly, warm rim along the spine) so log icons, guide icons, the
//    underwater school and the hero fish all belong to one painting.
//  - Silhouette mode skips pattern and detail entirely; it is used for the
//    shadow school and the hero fish's water reflection.
import { hashNoise } from './random.js';

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')';
}
function rgba(hex, a) {
  const c = hexRgb(hex);
  return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
}

const HEIGHT = { round: 0.44, koi: 0.35, bass: 0.38, catfish: 0.31, slim: 0.27, pike: 0.23 };

export function mouthPos(x, y, len, angle, flip) {
  const dir = flip ? -1 : 1;
  const lx = dir * len * 0.5, ly = len * 0.015;
  const c = Math.cos(angle), s = Math.sin(angle);
  return { x: x + lx * c - ly * s, y: y + lx * s + ly * c };
}

function bodyPath(ctx, L, Hh, shape) {
  const nose = shape === 'pike' ? 0.54 : 0.5;
  const ped = -0.36;
  ctx.beginPath();
  ctx.moveTo(L * nose, L * 0.01);
  ctx.bezierCurveTo(L * 0.34, -Hh * 0.62, L * 0.02, -Hh * 0.58, L * -0.2, -Hh * 0.34);
  ctx.bezierCurveTo(L * -0.3, -Hh * 0.2, L * ped, -Hh * 0.13, L * ped, -Hh * 0.1);
  ctx.lineTo(L * ped, Hh * 0.1);
  ctx.bezierCurveTo(L * -0.28, Hh * 0.3, L * -0.05, Hh * 0.56, L * 0.2, Hh * 0.5);
  ctx.bezierCurveTo(L * 0.38, Hh * 0.44, L * 0.47, Hh * 0.22, L * nose, L * 0.01);
  ctx.closePath();
}

function tailFin(ctx, L, Hh, sp, sil, hero) {
  // Hero koi keeps a shorter, broader flowing tail so the whole fish fits
  // the scene with its head turned back toward the angler.
  const flow = sp.shape === 'koi' ? (hero ? 1.08 : 1.35) : 1.0;
  const spread = Hh * (sp.shape === 'koi' ? (hero ? 1.02 : 0.95) : 0.78);
  ctx.beginPath();
  ctx.moveTo(-L * 0.34, -Hh * 0.08);
  ctx.bezierCurveTo(-L * 0.46, -spread * 0.75, -L * 0.56 * flow, -spread, -L * 0.62 * flow, -spread * 0.92);
  ctx.bezierCurveTo(-L * 0.52 * flow, -spread * 0.35, -L * 0.5 * flow, -Hh * 0.06, -L * 0.47 * flow, 0);
  ctx.bezierCurveTo(-L * 0.5 * flow, Hh * 0.06, -L * 0.52 * flow, spread * 0.35, -L * 0.62 * flow, spread * 0.92);
  ctx.bezierCurveTo(-L * 0.56 * flow, spread, -L * 0.46, spread * 0.75, -L * 0.34, Hh * 0.08);
  ctx.closePath();
  if (sil) { ctx.fillStyle = sil; ctx.fill(); return; }
  const g = ctx.createLinearGradient(-L * 0.62 * flow, 0, -L * 0.32, 0);
  g.addColorStop(0, rgba(sp.fin, sp.shape === 'koi' ? 0.55 : 0.85));
  g.addColorStop(1, rgba(sp.fin, 0.95));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = rgba(sp.accent, 0.35);
  ctx.lineWidth = Math.max(1, L * 0.006);
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-L * 0.35, 0);
    ctx.quadraticCurveTo(-L * 0.5 * flow, i * spread * 0.16, -L * 0.6 * flow, i * spread * 0.27);
    ctx.stroke();
  }
  if (sp.shape === 'koi') {
    ctx.beginPath();
    ctx.ellipse(-L * 0.4, -Hh * 0.05, L * 0.09, Hh * 0.2, 0.3, 0, 6.29);
    ctx.fillStyle = rgba(sp.accent, 0.5);
    ctx.fill();
  }
}

function dorsalFin(ctx, L, Hh, sp, sil) {
  const tall = sp.shape === 'round' || sp.shape === 'bass' ? 0.34 : 0.24;
  ctx.beginPath();
  ctx.moveTo(L * 0.22, -Hh * 0.5);
  ctx.bezierCurveTo(L * 0.1, -Hh * (0.5 + tall), L * -0.12, -Hh * (0.48 + tall * 0.8), L * -0.26, -Hh * 0.3);
  ctx.bezierCurveTo(L * -0.1, -Hh * 0.44, L * 0.08, -Hh * 0.52, L * 0.22, -Hh * 0.5);
  ctx.closePath();
  ctx.fillStyle = sil || rgba(sp.fin, 0.88);
  ctx.fill();
  if (!sil) {
    ctx.strokeStyle = rgba(sp.accent, 0.3);
    ctx.lineWidth = Math.max(1, L * 0.005);
    for (let i = 0; i < 6; i++) {
      const fx = L * (0.18 - i * 0.075);
      ctx.beginPath();
      ctx.moveTo(fx, -Hh * 0.5);
      ctx.quadraticCurveTo(fx - L * 0.02, -Hh * 0.68, fx - L * 0.045, -Hh * (0.62 + tall * 0.5));
      ctx.stroke();
    }
  }
}

function sideFin(ctx, L, Hh, sp, sil, back, hero) {
  const bx = back ? -L * 0.08 : L * 0.16;
  const by = back ? Hh * 0.34 : Hh * 0.16;
  const fl = L * (sp.shape === 'koi' ? (hero && !back ? 0.34 : 0.24) : 0.17);
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.bezierCurveTo(bx - fl * 0.5, by + fl * 0.55, bx - fl * 1.05, by + fl * 0.8, bx - fl * 1.15, by + fl * 0.62);
  ctx.bezierCurveTo(bx - fl * 0.75, by + fl * 0.28, bx - fl * 0.35, by + fl * 0.1, bx, by);
  ctx.closePath();
  ctx.fillStyle = sil || rgba(sp.fin, back ? 0.75 : 0.92);
  ctx.fill();
  if (!sil && sp.shape === 'koi') {
    ctx.beginPath();
    ctx.ellipse(bx - fl * 0.35, by + fl * 0.3, fl * 0.3, fl * 0.16, 0.7, 0, 6.29);
    ctx.fillStyle = rgba(sp.accent, 0.45);
    ctx.fill();
  }
}

function pattern(ctx, L, Hh, sp) {
  ctx.save();
  bodyPath(ctx, L, Hh, sp.shape);
  ctx.clip();
  if (sp.shape === 'koi') {
    const patches = [
      [0.32, -0.22, 0.105, 0.24, -0.4], [0.02, -0.34, 0.12, 0.26, 0.2],
      [-0.2, -0.02, 0.1, 0.24, -0.2], [0.4, 0.2, 0.065, 0.15, 0.5],
      [-0.32, -0.2, 0.07, 0.16, 0.3], [0.16, 0.3, 0.075, 0.16, -0.5],
    ];
    for (const [px, py, rx, ry, rot] of patches) {
      ctx.beginPath();
      ctx.ellipse(L * px, Hh * py, L * rx, Hh * ry, rot, 0, 6.29);
      const g = ctx.createRadialGradient(L * px, Hh * py, 2, L * px, Hh * py, L * rx);
      g.addColorStop(0, rgba(sp.accent, 0.96));
      g.addColorStop(0.75, rgba(sp.accent, 0.9));
      g.addColorStop(1, rgba(sp.accent, 0.55));
      ctx.fillStyle = g;
      ctx.fill();
      for (let i = 0; i < 4; i++) {
        const a = hashNoise(px * 91 + i * 17) * 6.28;
        ctx.beginPath();
        ctx.ellipse(L * px + Math.cos(a) * L * rx * 0.85, Hh * py + Math.sin(a) * Hh * ry * 0.8,
          L * rx * 0.38, Hh * ry * 0.4, a, 0, 6.29);
        ctx.fillStyle = rgba(sp.accent, 0.8);
        ctx.fill();
      }
    }
  } else if (sp.id === 'perch') {
    ctx.fillStyle = rgba(sp.accent, 0.5);
    for (let i = 0; i < 5; i++) {
      const bx = L * (0.24 - i * 0.13);
      ctx.beginPath();
      ctx.moveTo(bx, -Hh * 0.55);
      ctx.quadraticCurveTo(bx - L * 0.05, 0, bx - L * 0.02, Hh * 0.5);
      ctx.lineTo(bx + L * 0.045, Hh * 0.5);
      ctx.quadraticCurveTo(bx + L * 0.02, 0, bx + L * 0.06, -Hh * 0.55);
      ctx.closePath();
      ctx.fill();
    }
  } else if (sp.id === 'trout') {
    ctx.beginPath();
    ctx.ellipse(L * 0.02, Hh * 0.02, L * 0.42, Hh * 0.16, 0, 0, 6.29);
    ctx.fillStyle = rgba(sp.accent, 0.55);
    ctx.fill();
    ctx.fillStyle = 'rgba(46,58,48,0.65)';
    for (let i = 0; i < 42; i++) {
      const sx = L * (hashNoise(i * 3.7 + 5) * 0.82 - 0.36);
      const sy = Hh * (hashNoise(i * 9.1 + 2) * 0.8 - 0.42);
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(1.2, L * 0.011), 0, 6.29);
      ctx.fill();
    }
  } else if (sp.id === 'pike') {
    ctx.fillStyle = rgba(sp.accent, 0.5);
    for (let i = 0; i < 30; i++) {
      const sx = L * (hashNoise(i * 5.3 + 8) * 0.8 - 0.34);
      const sy = Hh * (hashNoise(i * 7.9 + 1) * 0.66 - 0.36);
      ctx.beginPath();
      ctx.ellipse(sx, sy, L * 0.028, Hh * 0.07, 0.4, 0, 6.29);
      ctx.fill();
    }
  } else if (sp.id === 'bass') {
    ctx.beginPath();
    ctx.moveTo(L * 0.42, -Hh * 0.02);
    ctx.bezierCurveTo(L * 0.1, -Hh * 0.12, L * -0.15, -Hh * 0.06, L * -0.36, Hh * 0.02);
    ctx.lineTo(L * -0.36, Hh * 0.16);
    ctx.bezierCurveTo(L * -0.1, Hh * 0.08, L * 0.15, Hh * 0.1, L * 0.42, Hh * 0.12);
    ctx.closePath();
    ctx.fillStyle = 'rgba(52,60,34,0.55)';
    ctx.fill();
  } else if (sp.id === 'catfish') {
    ctx.fillStyle = rgba(sp.accent, 0.35);
    for (let i = 0; i < 22; i++) {
      const sx = L * (hashNoise(i * 4.1 + 3) * 0.78 - 0.34);
      const sy = Hh * (hashNoise(i * 6.7 + 9) * 0.7 - 0.38);
      ctx.beginPath();
      ctx.ellipse(sx, sy, L * 0.04, Hh * 0.1, hashNoise(i) * 2, 0, 6.29);
      ctx.fill();
    }
  } else if (sp.id === 'carp') {
    ctx.strokeStyle = rgba(sp.accent, 0.4);
    ctx.lineWidth = Math.max(1, L * 0.007);
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 9; c++) {
        ctx.beginPath();
        ctx.arc(L * (0.34 - c * 0.085) + (r % 2) * L * 0.04, Hh * (-0.36 + r * 0.18), L * 0.045, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.13)';
  ctx.lineWidth = Math.max(1, L * 0.005);
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 11; c++) {
      const sx = L * (0.36 - c * 0.07) + (r % 2) * L * 0.035;
      const sy = Hh * (-0.4 + r * 0.16);
      ctx.beginPath();
      ctx.arc(sx, sy, L * 0.037, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawBoot(ctx, L, sp, sil) {
  ctx.beginPath();
  ctx.moveTo(-L * 0.18, -L * 0.34);
  ctx.lineTo(L * 0.1, -L * 0.34);
  ctx.lineTo(L * 0.08, L * 0.1);
  ctx.bezierCurveTo(L * 0.3, L * 0.14, L * 0.44, L * 0.2, L * 0.44, L * 0.3);
  ctx.lineTo(L * 0.44, L * 0.38);
  ctx.lineTo(-L * 0.22, L * 0.38);
  ctx.lineTo(-L * 0.2, L * 0.28);
  ctx.closePath();
  ctx.fillStyle = sil || sp.body;
  ctx.fill();
  if (!sil) {
    ctx.fillStyle = sp.accent;
    ctx.fillRect(-L * 0.22, L * 0.3, L * 0.66, L * 0.08);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(-L * 0.14, -L * 0.32, L * 0.07, L * 0.6);
  }
}

function drawCan(ctx, L, sp, sil) {
  const w = L * 0.52, h = L * 0.72;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, L * 0.06);
  ctx.fillStyle = sil || sp.body;
  ctx.fill();
  if (!sil) {
    ctx.fillStyle = sp.accent;
    ctx.fillRect(-w / 2, -h * 0.12, w, h * 0.3);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(-w * 0.32, -h / 2, w * 0.16, h);
    ctx.strokeStyle = sp.fin;
    ctx.lineWidth = Math.max(1, L * 0.02);
    ctx.beginPath();
    ctx.ellipse(0, -h / 2, w / 2, L * 0.07, 0, 0, 6.29);
    ctx.stroke();
  }
}

export function drawFish(ctx, sp, x, y, len, angle, opts) {
  const o = opts || {};
  const sil = o.silhouette || null;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle || 0);
  if (o.flip) ctx.scale(-1, 1);
  if (o.alpha != null) ctx.globalAlpha = o.alpha;
  const L = len;
  if (sp.shape === 'boot') { drawBoot(ctx, L, sp, sil); ctx.restore(); return; }
  if (sp.shape === 'can') { drawCan(ctx, L, sp, sil); ctx.restore(); return; }
  const Hh = L * (HEIGHT[sp.shape] || 0.32);
  tailFin(ctx, L, Hh, sp, sil, o.hero);
  dorsalFin(ctx, L, Hh, sp, sil);
  sideFin(ctx, L, Hh, sp, sil, true, o.hero);
  bodyPath(ctx, L, Hh, sp.shape);
  if (sil) {
    ctx.fillStyle = sil;
    ctx.fill();
    ctx.restore();
    return;
  }
  const g = ctx.createLinearGradient(0, -Hh * 0.62, 0, Hh * 0.58);
  g.addColorStop(0, mix(sp.body, '#1c2438', 0.34));
  g.addColorStop(0.32, sp.body);
  g.addColorStop(0.62, mix(sp.body, sp.belly, 0.55));
  g.addColorStop(1, sp.belly);
  ctx.fillStyle = g;
  ctx.fill();
  if (o.detail !== false) pattern(ctx, L, Hh, sp);
  ctx.save();
  bodyPath(ctx, L, Hh, sp.shape);
  ctx.clip();
  const hl = ctx.createLinearGradient(0, -Hh * 0.62, 0, Hh * 0.1);
  hl.addColorStop(0, 'rgba(255,236,200,0.5)');
  hl.addColorStop(1, 'rgba(255,236,200,0)');
  ctx.fillStyle = hl;
  ctx.fillRect(-L * 0.55, -Hh * 0.65, L * 1.1, Hh * 0.8);
  const sh = ctx.createLinearGradient(0, Hh * 0.1, 0, Hh * 0.6);
  sh.addColorStop(0, 'rgba(20,26,48,0)');
  sh.addColorStop(1, 'rgba(20,26,48,0.28)');
  ctx.fillStyle = sh;
  ctx.fillRect(-L * 0.55, 0, L * 1.1, Hh * 0.62);
  ctx.restore();
  sideFin(ctx, L, Hh, sp, sil, false, o.hero);
  ctx.beginPath();
  ctx.moveTo(L * 0.3, -Hh * 0.42);
  ctx.bezierCurveTo(L * 0.2, -Hh * 0.1, L * 0.2, Hh * 0.18, L * 0.3, Hh * 0.44);
  ctx.strokeStyle = 'rgba(30,34,52,0.4)';
  ctx.lineWidth = Math.max(1.2, L * 0.009);
  ctx.stroke();
  if (sp.shape === 'catfish') {
    ctx.strokeStyle = 'rgba(40,30,20,0.85)';
    ctx.lineWidth = Math.max(1.2, L * 0.008);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.46, Hh * 0.08 * s);
      ctx.bezierCurveTo(L * 0.62, Hh * 0.3 * s, L * 0.7, Hh * 0.55 * s, L * 0.62, Hh * 0.85 * s);
      ctx.stroke();
    }
  }
  const ex = L * 0.37, ey = -Hh * 0.16, er = Math.max(1.8, L * 0.02);
  ctx.beginPath();
  ctx.arc(ex, ey, er * 1.35, 0, 6.29);
  ctx.fillStyle = 'rgba(255,250,235,0.9)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ex, ey, er, 0, 6.29);
  ctx.fillStyle = '#171a26';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ex + er * 0.35, ey - er * 0.35, er * 0.34, 0, 6.29);
  ctx.fillStyle = '#fff8e8';
  ctx.fill();
  if (o.openMouth) {
    // Gaping hero mouth at the very nose: dark oval, pale lips, koi barbels.
    // The line endpoint (mouthPos) sits on this oval, so hook meets mouth.
    ctx.save();
    ctx.translate(L * 0.495, L * 0.01);
    ctx.rotate(0.18);
    ctx.beginPath();
    ctx.ellipse(0, 0, L * 0.045, Hh * 0.17, 0, 0, 6.29);
    ctx.fillStyle = '#4a1620';
    ctx.fill();
    ctx.strokeStyle = '#fdf3e2';
    ctx.lineWidth = Math.max(2.4, L * 0.014);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-L * 0.012, Hh * 0.03, L * 0.024, Hh * 0.09, 0, 0, 6.29);
    ctx.fillStyle = '#8f2f3a';
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(253,243,226,0.95)';
    ctx.lineWidth = Math.max(2, L * 0.009);
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.485, Hh * 0.1 * s);
      ctx.bezierCurveTo(L * 0.55, Hh * 0.22 * s, L * 0.52, Hh * 0.42 * s,
        L * 0.44, Hh * 0.5 * s);
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(L * 0.5, L * 0.005);
    ctx.quadraticCurveTo(L * 0.44, Hh * 0.12, L * 0.4, Hh * 0.16);
    ctx.strokeStyle = 'rgba(40,30,34,0.75)';
    ctx.lineWidth = Math.max(1.4, L * 0.01);
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(L * 0.47, -Hh * 0.1);
  ctx.bezierCurveTo(L * 0.32, -Hh * 0.6, L * 0.02, -Hh * 0.57, L * -0.2, -Hh * 0.33);
  ctx.bezierCurveTo(L * -0.29, -Hh * 0.2, L * -0.35, -Hh * 0.13, L * -0.36, -Hh * 0.09);
  ctx.strokeStyle = o.rim || 'rgba(255,196,120,0.85)';
  ctx.lineWidth = Math.max(1.4, L * 0.013);
  ctx.stroke();
  ctx.restore();
}
