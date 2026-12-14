// Procedural fish art. Every species gets its own body plan, pattern and fins.
// Local space: origin at body centre, head toward +x, length = len px.
//
// Art notes (v3 pass): the Moon Koi is the cover hero, so it gets the slimmest
// body plan, the longest flowing tail and dorsal fin, soft organic red patches
// (smoothed blobs, never hard polygons) and a big readable eye. Silhouette
// mode reuses the same body path for the underwater school and the shadow
// fish under the bobber, so shapes stay consistent at every size.
import { hashNoise } from './random.js';

function bodyPath(ctx, L, Hh, shape) {
  const hl = L / 2;
  ctx.beginPath();
  if (shape === 'pike') {
    ctx.moveTo(hl, 2);
    ctx.bezierCurveTo(hl * 0.55, -Hh * 0.62, -hl * 0.2, -Hh * 0.55, -hl * 0.82, -Hh * 0.18);
    ctx.bezierCurveTo(-hl * 0.2, Hh * 0.5, hl * 0.5, Hh * 0.55, hl, 2);
  } else if (shape === 'catfish') {
    ctx.moveTo(hl, 0);
    ctx.bezierCurveTo(hl * 0.9, -Hh * 0.85, hl * 0.25, -Hh * 0.95, -hl * 0.15, -Hh * 0.7);
    ctx.bezierCurveTo(-hl * 0.6, -Hh * 0.4, -hl * 0.85, -Hh * 0.15, -hl * 0.9, 0);
    ctx.bezierCurveTo(-hl * 0.85, Hh * 0.2, -hl * 0.5, Hh * 0.55, -hl * 0.1, Hh * 0.8);
    ctx.bezierCurveTo(hl * 0.35, Hh * 0.95, hl * 0.9, Hh * 0.8, hl, 0);
  } else if (shape === 'bass') {
    ctx.moveTo(hl, Hh * 0.1);
    ctx.bezierCurveTo(hl * 0.75, -Hh * 0.95, hl * 0.1, -Hh * 1.05, -hl * 0.45, -Hh * 0.6);
    ctx.bezierCurveTo(-hl * 0.8, -Hh * 0.3, -hl * 0.9, -Hh * 0.1, -hl * 0.9, 0);
    ctx.bezierCurveTo(-hl * 0.9, Hh * 0.25, -hl * 0.55, Hh * 0.7, -hl * 0.05, Hh * 0.9);
    ctx.bezierCurveTo(hl * 0.45, Hh * 1.0, hl * 0.85, Hh * 0.65, hl, Hh * 0.1);
  } else if (shape === 'round') {
    ctx.moveTo(hl, 0);
    ctx.bezierCurveTo(hl * 0.8, -Hh * 1.15, hl * 0.05, -Hh * 1.25, -hl * 0.5, -Hh * 0.75);
    ctx.bezierCurveTo(-hl * 0.85, -Hh * 0.4, -hl * 0.92, -Hh * 0.12, -hl * 0.92, 0);
    ctx.bezierCurveTo(-hl * 0.92, Hh * 0.3, -hl * 0.6, Hh * 0.85, -hl * 0.1, Hh * 1.1);
    ctx.bezierCurveTo(hl * 0.4, Hh * 1.25, hl * 0.85, Hh * 0.75, hl, 0);
  } else { // slim / koi
    ctx.moveTo(hl, 0);
    ctx.bezierCurveTo(hl * 0.72, -Hh * 0.92, hl * 0.05, -Hh * 1.0, -hl * 0.48, -Hh * 0.58);
    ctx.bezierCurveTo(-hl * 0.8, -Hh * 0.32, -hl * 0.92, -Hh * 0.1, -hl * 0.94, 0);
    ctx.bezierCurveTo(-hl * 0.92, Hh * 0.22, -hl * 0.6, Hh * 0.66, -hl * 0.08, Hh * 0.88);
    ctx.bezierCurveTo(hl * 0.42, Hh * 1.0, hl * 0.82, Hh * 0.6, hl, 0);
  }
  ctx.closePath();
}

function tailFin(ctx, L, Hh, sp, flow) {
  const x = -L * 0.46;
  const spread = Hh * (flow ? 2.9 : 1.45);
  const reach = L * (flow ? 0.40 : 0.22);
  for (let layer = 0; layer < 3; layer++) {
    const s = 1 - layer * 0.22;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x - reach * 0.55, -spread * 0.35 * s, x - reach, -spread * s, x - reach * 1.02, -spread * 1.02 * s);
    ctx.bezierCurveTo(x - reach * 0.62, -spread * 0.18 * s, x - reach * 0.58, spread * 0.18 * s, x - reach * 1.02, spread * 1.02 * s);
    ctx.bezierCurveTo(x - reach, spread * s, x - reach * 0.55, spread * 0.35 * s, x, 0);
    ctx.closePath();
    ctx.fillStyle = sp.fin;
    ctx.globalAlpha *= layer === 0 ? 0.55 : 0.8;
    ctx.fill();
    ctx.globalAlpha /= layer === 0 ? 0.55 : 0.8;
  }
  // fin rays
  ctx.strokeStyle = 'rgba(60,40,20,0.25)';
  ctx.lineWidth = Math.max(1, L * 0.004);
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(x - reach * 0.6, i * spread * 0.22, x - reach * 0.98, i * spread * 0.3);
    ctx.stroke();
  }
}

function dorsalFin(ctx, L, Hh, sp, flow) {
  ctx.beginPath();
  const x0 = L * 0.18, x1 = -L * 0.34;
  ctx.moveTo(x0, -Hh * 0.82);
  ctx.bezierCurveTo(L * 0.02, -Hh * (flow ? 1.9 : 1.55), -L * 0.2, -Hh * (flow ? 1.75 : 1.4), x1, -Hh * 0.5);
  ctx.bezierCurveTo(-L * 0.12, -Hh * 0.78, L * 0.05, -Hh * 0.85, x0, -Hh * 0.82);
  ctx.closePath();
  ctx.globalAlpha *= 0.72;
  ctx.fillStyle = sp.fin;
  ctx.fill();
  ctx.globalAlpha /= 0.72;
  ctx.strokeStyle = 'rgba(60,40,20,0.28)';
  ctx.lineWidth = Math.max(1, L * 0.004);
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    ctx.beginPath();
    ctx.moveTo(x0 + (x1 - x0) * t, -Hh * (0.82 - t * 0.3));
    ctx.quadraticCurveTo(x0 + (x1 - x0) * t - L * 0.03, -Hh * 1.25, x0 + (x1 - x0) * t - L * 0.06, -Hh * (1.45 - t * 0.55));
    ctx.stroke();
  }
}

function pectoralFin(ctx, L, Hh, sp, flow, bend) {
  ctx.save();
  ctx.translate(L * 0.24, Hh * 0.35);
  ctx.rotate(0.7 + (bend || 0));
  for (let layer = 0; layer < 2; layer++) {
    const s = 1 - layer * 0.3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(L * 0.1 * s, Hh * 0.5 * s, L * 0.05 * s, Hh * (flow ? 1.9 : 1.25) * s, -L * 0.08 * s, Hh * (flow ? 2.0 : 1.3) * s);
    ctx.bezierCurveTo(-L * 0.1 * s, Hh * 0.8 * s, -L * 0.06 * s, Hh * 0.3 * s, 0, 0);
    ctx.closePath();
    ctx.globalAlpha *= 0.62;
    ctx.fillStyle = sp.fin;
    ctx.fill();
    ctx.globalAlpha /= 0.62;
  }
  ctx.restore();
}

function pattern(ctx, L, Hh, sp, seedBase) {
  ctx.save();
  bodyPath(ctx, L, Hh, sp.shape);
  ctx.clip();
  if (sp.id === 'koi' || sp.id === 'carp') {
    // organic patches
    const patches = sp.id === 'koi'
      ? [[0.3, -0.4, 0.24], [0.02, 0.3, 0.28], [-0.28, -0.3, 0.22], [0.43, 0.32, 0.14], [-0.06, -0.68, 0.16], [-0.4, 0.28, 0.13]]
      : [[0.15, -0.3, 0.4], [-0.25, 0.3, 0.34]];
    for (const [px, py, pr] of patches) {
      const cx = px * L, cy = py * Hh, r = pr * Hh * 1.9;
      const pts = [];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const rr = r * (0.78 + hashNoise(seedBase + i * 3.7 + px * 40) * 0.38);
        pts.push([cx + Math.cos(a) * rr * 1.55, cy + Math.sin(a) * rr]);
      }
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
        if (i === 0) ctx.moveTo(mx, my);
        ctx.quadraticCurveTo(q[0], q[1], (q[0] + pts[(i + 2) % pts.length][0]) / 2, (q[1] + pts[(i + 2) % pts.length][1]) / 2);
      }
      ctx.closePath();
      ctx.fillStyle = sp.accent;
      ctx.globalAlpha *= sp.id === 'koi' ? 0.92 : 0.35;
      ctx.fill();
      ctx.globalAlpha /= sp.id === 'koi' ? 0.92 : 0.35;
    }
  }
  if (sp.id === 'trout') {
    ctx.fillStyle = sp.accent;
    ctx.globalAlpha *= 0.75;
    ctx.beginPath();
    ctx.ellipse(0, Hh * 0.05, L * 0.46, Hh * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha /= 0.75;
    ctx.fillStyle = 'rgba(40,50,40,0.65)';
    for (let i = 0; i < 46; i++) {
      const x = (hashNoise(seedBase + i * 1.31) - 0.5) * L * 0.9;
      const y = (hashNoise(seedBase + i * 2.17) - 0.5) * Hh * 1.5;
      ctx.beginPath(); ctx.arc(x, y, Math.max(1, L * 0.008), 0, Math.PI * 2); ctx.fill();
    }
  }
  if (sp.id === 'perch') {
    ctx.fillStyle = sp.accent;
    ctx.globalAlpha *= 0.55;
    for (let i = 0; i < 5; i++) {
      const x = L * (0.3 - i * 0.17);
      ctx.beginPath();
      ctx.moveTo(x, -Hh * 1.2);
      ctx.quadraticCurveTo(x - L * 0.05, 0, x, Hh * 1.2);
      ctx.lineTo(x - L * 0.07, Hh * 1.2);
      ctx.quadraticCurveTo(x - L * 0.12, 0, x - L * 0.07, -Hh * 1.2);
      ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha /= 0.55;
  }
  if (sp.id === 'pike') {
    ctx.fillStyle = sp.accent;
    ctx.globalAlpha *= 0.7;
    for (let i = 0; i < 30; i++) {
      const x = (hashNoise(seedBase + i * 1.73) - 0.5) * L * 0.92;
      const y = (hashNoise(seedBase + i * 2.91) - 0.5) * Hh * 1.2;
      ctx.beginPath();
      ctx.ellipse(x, y, L * 0.03, Hh * 0.13, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha /= 0.7;
  }
  if (sp.id === 'bass') {
    ctx.strokeStyle = 'rgba(52,58,32,0.8)';
    ctx.lineWidth = Math.max(1.5, Hh * 0.16);
    ctx.beginPath();
    ctx.moveTo(L * 0.42, Hh * 0.05);
    ctx.bezierCurveTo(L * 0.1, -Hh * 0.1, -L * 0.2, Hh * 0.12, -L * 0.46, 0);
    ctx.stroke();
    ctx.fillStyle = sp.accent;
    ctx.globalAlpha *= 0.5;
    ctx.beginPath();
    ctx.ellipse(L * 0.05, -Hh * 0.75, L * 0.34, Hh * 0.4, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha /= 0.5;
  }
  if (sp.id === 'catfish') {
    ctx.fillStyle = 'rgba(60,45,30,0.35)';
    for (let i = 0; i < 26; i++) {
      const x = (hashNoise(seedBase + i * 1.13) - 0.5) * L * 0.9;
      const y = (hashNoise(seedBase + i * 3.07) - 0.5) * Hh * 1.4;
      ctx.beginPath();
      ctx.ellipse(x, y, L * 0.045, Hh * 0.16, hashNoise(i) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // scale arcs
  if (sp.shape !== 'catfish') {
    ctx.strokeStyle = 'rgba(90,60,30,0.16)';
    ctx.lineWidth = Math.max(0.8, L * 0.0035);
    const rows = 6, cols = 13;
    for (let rI = 0; rI < rows; rI++) {
      for (let cI = 0; cI < cols; cI++) {
        const x = -L * 0.42 + (cI / cols) * L * 0.82 + (rI % 2) * L * 0.03;
        const y = -Hh * 0.72 + (rI / (rows - 1)) * Hh * 1.44;
        ctx.beginPath();
        ctx.arc(x, y, L * 0.038, -0.4, Math.PI * 0.75);
        ctx.stroke();
      }
    }
  }
  // belly light + back shade
  const grad = ctx.createLinearGradient(0, -Hh * 1.2, 0, Hh * 1.2);
  grad.addColorStop(0, 'rgba(40,30,60,0.20)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0)');
  grad.addColorStop(1, 'rgba(255,250,235,0.38)');
  ctx.fillStyle = grad;
  ctx.fillRect(-L / 2, -Hh * 1.3, L, Hh * 2.6);
  ctx.restore();
}

function drawJunk(ctx, sp, L) {
  if (sp.shape === 'boot') {
    ctx.fillStyle = sp.body;
    ctx.beginPath();
    ctx.moveTo(-L * 0.18, -L * 0.42);
    ctx.lineTo(L * 0.14, -L * 0.42);
    ctx.lineTo(L * 0.16, L * 0.05);
    ctx.bezierCurveTo(L * 0.42, L * 0.12, L * 0.5, L * 0.22, L * 0.48, L * 0.34);
    ctx.lineTo(-L * 0.2, L * 0.34);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = sp.accent;
    ctx.fillRect(-L * 0.22, L * 0.32, L * 0.72, L * 0.1);
    ctx.fillRect(-L * 0.2, -L * 0.46, L * 0.38, L * 0.09);
    ctx.strokeStyle = 'rgba(240,220,180,0.7)';
    ctx.lineWidth = Math.max(1, L * 0.02);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-L * 0.1, -L * 0.3 + i * L * 0.14);
      ctx.lineTo(L * 0.08, -L * 0.22 + i * L * 0.14);
      ctx.stroke();
    }
  } else {
    const w = L * 0.52, h = L * 0.78;
    const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    g.addColorStop(0, '#8d99a2'); g.addColorStop(0.35, '#e8eef2'); g.addColorStop(1, '#7c8891');
    ctx.fillStyle = g;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = sp.accent;
    ctx.fillRect(-w / 2, -h * 0.16, w, h * 0.34);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.ellipse(0, h * 0.01, w * 0.3, h * 0.11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(70,80,88,0.8)';
    ctx.lineWidth = Math.max(1, L * 0.015);
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.beginPath(); ctx.ellipse(0, -h / 2, w / 2, L * 0.05, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

// opts: {alpha, silhouette, rim (colour), bend, seed}
export function drawFish(ctx, sp, x, y, len, angle, opts) {
  const o = opts || {};
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle || 0);
  if (o.flip) ctx.scale(-1, 1);
  ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
  if (sp.junk) { drawJunk(ctx, sp, len); ctx.restore(); return; }
  const ratio = sp.shape === 'round' ? 0.30 : sp.shape === 'pike' ? 0.13
    : sp.shape === 'catfish' ? 0.24 : sp.shape === 'bass' ? 0.27
    : sp.id === 'koi' ? 0.155 : 0.19;
  const Hh = len * ratio;
  const flow = sp.id === 'koi';
  if (o.silhouette) {
    ctx.fillStyle = o.silhouette;
    tailFinSil(ctx, len, Hh);
    bodyPath(ctx, len, Hh, sp.shape);
    ctx.fill();
    ctx.restore();
    return;
  }
  tailFin(ctx, len, Hh, sp, flow);
  dorsalFin(ctx, len, Hh, sp, flow);
  // body gradient: warm back to pale belly
  const g = ctx.createLinearGradient(0, -Hh * 1.25, 0, Hh * 1.25);
  g.addColorStop(0, sp.body);
  g.addColorStop(0.55, sp.body);
  g.addColorStop(1, sp.belly);
  bodyPath(ctx, len, Hh, sp.shape);
  ctx.fillStyle = g;
  ctx.fill();
  pattern(ctx, len, Hh, sp, o.seed || 7);
  // outline
  bodyPath(ctx, len, Hh, sp.shape);
  ctx.strokeStyle = 'rgba(50,35,25,0.45)';
  ctx.lineWidth = Math.max(1, len * 0.005);
  ctx.stroke();
  // rim light along the back
  if (o.rim) {
    ctx.save();
    bodyPath(ctx, len, Hh, sp.shape);
    ctx.clip();
    ctx.strokeStyle = o.rim;
    ctx.lineWidth = Math.max(2, len * 0.02);
    ctx.globalAlpha *= 0.85;
    ctx.beginPath();
    ctx.moveTo(len * 0.48, -Hh * 0.12);
    ctx.bezierCurveTo(len * 0.3, -Hh * 1.02, -len * 0.1, -Hh * 1.08, -len * 0.46, -Hh * 0.3);
    ctx.stroke();
    ctx.restore();
  }
  pectoralFin(ctx, len, Hh, sp, flow, o.bend || 0);
  // gill curve
  ctx.strokeStyle = 'rgba(70,45,30,0.55)';
  ctx.lineWidth = Math.max(1, len * 0.006);
  ctx.beginPath();
  ctx.moveTo(len * 0.30, -Hh * 0.72);
  ctx.quadraticCurveTo(len * 0.20, 0, len * 0.30, Hh * 0.72);
  ctx.stroke();
  // catfish whiskers
  if (sp.shape === 'catfish') {
    ctx.strokeStyle = 'rgba(50,38,26,0.85)';
    ctx.lineWidth = Math.max(1, len * 0.008);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.46, Hh * 0.18 * s);
      ctx.bezierCurveTo(len * 0.62, Hh * 0.5 * s, len * 0.7, Hh * 0.9 * s, len * 0.66, Hh * 1.35 * s);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(len * 0.44, Hh * 0.3 * s);
      ctx.bezierCurveTo(len * 0.56, Hh * 0.75 * s, len * 0.58, Hh * 1.15 * s, len * 0.5, Hh * 1.5 * s);
      ctx.stroke();
    }
  }
  // mouth
  ctx.strokeStyle = 'rgba(60,35,28,0.8)';
  ctx.lineWidth = Math.max(1.2, len * 0.008);
  ctx.beginPath();
  if (sp.shape === 'bass') {
    ctx.moveTo(len * 0.5, Hh * 0.12);
    ctx.quadraticCurveTo(len * 0.36, Hh * 0.3, len * 0.28, Hh * 0.18);
  } else if (sp.shape === 'pike') {
    ctx.moveTo(len * 0.5, Hh * 0.05);
    ctx.quadraticCurveTo(len * 0.38, Hh * 0.16, len * 0.3, Hh * 0.1);
  } else {
    ctx.arc(len * 0.47, Hh * 0.08, len * 0.035, -0.6, 1.9);
  }
  ctx.stroke();
  // eye with highlight
  const ex = len * 0.36, ey = -Hh * 0.28, er = Math.max(1.6, len * 0.025);
  ctx.fillStyle = '#fff8ec';
  ctx.beginPath(); ctx.arc(ex, ey, er * 1.25, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#241a14';
  ctx.beginPath(); ctx.arc(ex + er * 0.15, ey, er, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath(); ctx.arc(ex + er * 0.45, ey - er * 0.4, er * 0.38, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function tailFinSil(ctx, L, Hh) {
  const x = -L * 0.46;
  ctx.beginPath();
  ctx.moveTo(x, 0);
  ctx.lineTo(x - L * 0.2, -Hh * 1.5);
  ctx.lineTo(x - L * 0.15, 0);
  ctx.lineTo(x - L * 0.2, Hh * 1.5);
  ctx.closePath();
  ctx.fill();
}

// Mouth position in world space for a fish drawn with drawFish (head toward +x).
export function mouthPos(x, y, len, angle, flip) {
  const mx = len * 0.5 * (flip ? -1 : 1);
  const my = len * 0.02;
  const c = Math.cos(angle), s = Math.sin(angle);
  return { x: x + mx * c - my * s, y: y + mx * s + my * c };
}
