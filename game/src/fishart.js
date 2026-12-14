// Fish illustration: every species painted with canvas paths, no assets.
// drawFish centres the fish at (x, y); head points +x unless opts.flip.
// opts: { flip, silhouette (colour string), alpha }
//
// Anatomy notes (v5 fixer pass): the Moon Koi must read ivory-first with
// red patches as accents, never a solid red body. It is a long fish, not
// a round one: total depth stays near a third of its length, the deepest
// point sits just behind the gill, the back arches higher than the belly
// drops, and the rear third tapers steadily into a narrow peduncle. Its
// tail is a small, flowing, semi-transparent fan well narrower than the
// body depth, and the barbels are short, thick and drooping at the mouth
// corners so they never read as antennae. The mouth is a dark puckered
// ring so the hook and line junction stay legible at thumbnail size.
import { hashNoise } from './random.js';

const PLANS = {
  round:   { depth: 0.46, head: 0.34, tail: 0.30 },
  slim:    { depth: 0.30, head: 0.30, tail: 0.26 },
  bass:    { depth: 0.42, head: 0.38, tail: 0.28 },
  pike:    { depth: 0.26, head: 0.42, tail: 0.24 },
  catfish: { depth: 0.34, head: 0.44, tail: 0.24 },
  koi:     { depth: 0.175, head: 0.26, tail: 0.20, koi: true },
};

export function mouthPos(x, y, len, angle, flip) {
  const d = len * 0.5;
  const a = flip ? Math.PI + angle : angle;
  return { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d };
}

function bodyPath(ctx, L, plan) {
  const h = L * plan.depth;
  const nose = L * 0.5, tailBase = -L * (0.5 - plan.tail);
  ctx.beginPath();
  if (plan.koi) {
    // Sleek koi silhouette, drawn fresh: a smooth tapered snout rising
    // into an arched back whose crest sits forward, then one long
    // unbroken taper through the rear third into a narrow peduncle.
    // The belly is shallower than the back and never bulges, so the
    // fish reads as length and curve rather than as a disc.
    ctx.moveTo(nose, 0);
    ctx.bezierCurveTo(L * 0.455, -h * 0.52, L * 0.375, -h * 0.88,
      L * 0.235, -h * 1.04);
    ctx.bezierCurveTo(L * 0.10, -h * 1.08, -L * 0.06, -h * 0.92,
      -L * 0.185, -h * 0.58);
    ctx.bezierCurveTo(-L * 0.245, -h * 0.40, -L * 0.285, -h * 0.26,
      tailBase, -h * 0.17);
    ctx.quadraticCurveTo(tailBase - L * 0.012, 0, tailBase, h * 0.17);
    ctx.bezierCurveTo(-L * 0.27, h * 0.32, -L * 0.16, h * 0.54,
      -L * 0.02, h * 0.68);
    ctx.bezierCurveTo(L * 0.12, h * 0.80, L * 0.27, h * 0.77,
      L * 0.375, h * 0.58);
    ctx.bezierCurveTo(L * 0.445, h * 0.44, L * 0.485, h * 0.22, nose, 0);
    ctx.closePath();
    return { h, nose, tailBase };
  }
  ctx.moveTo(nose, 0);
  ctx.bezierCurveTo(nose - L * plan.head * 0.55, -h * 0.92,
    L * 0.08, -h, tailBase + L * 0.10, -h * 0.30);
  ctx.quadraticCurveTo(tailBase, -h * 0.12, tailBase, 0);
  ctx.quadraticCurveTo(tailBase, h * 0.12, tailBase + L * 0.10, h * 0.30);
  ctx.bezierCurveTo(L * 0.08, h * 0.96,
    nose - L * plan.head * 0.55, h * 0.86, nose, 0);
  ctx.closePath();
  return { h, nose, tailBase };
}

function tailFin(ctx, L, plan, sp, sil) {
  const isKoi = sp.shape === 'koi';
  const tb = -L * (0.5 - plan.tail);
  // The koi tail is a modest flowing fan: clearly narrower than the
  // body depth and translucent, so it trails the leap instead of
  // competing with the body. Other species keep their fuller fans.
  const spread = L * plan.depth * (isKoi ? 0.68 : 0.95);
  const tip = isKoi ? -L * 0.505 : -L * 0.52;
  const notch = isKoi ? -L * 0.435 : -L * 0.44;
  const g = ctx.createLinearGradient(tb, 0, tip, 0);
  g.addColorStop(0, sil || sp.fin);
  g.addColorStop(1, sil || (isKoi ? '#efa184' : sp.accent));
  ctx.fillStyle = g;
  const keep = ctx.globalAlpha;
  ctx.globalAlpha = keep * (isKoi ? 0.85 : 1);
  ctx.beginPath();
  ctx.moveTo(tb + L * 0.03, 0);
  ctx.bezierCurveTo(tb - L * 0.07, -spread * 0.42, tip + L * 0.05, -spread * 0.88, tip, -spread);
  ctx.bezierCurveTo(tip + L * 0.045, -spread * 0.42, notch + L * 0.01, -spread * 0.18, notch, 0);
  ctx.bezierCurveTo(notch + L * 0.01, spread * 0.18, tip + L * 0.045, spread * 0.42, tip, spread);
  ctx.bezierCurveTo(tip + L * 0.05, spread * 0.88, tb - L * 0.07, spread * 0.42, tb + L * 0.03, 0);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = sil || (isKoi ? 'rgba(150,70,50,0.30)' : 'rgba(60,30,20,0.28)');
  ctx.lineWidth = Math.max(1, L * 0.005);
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(tb, 0);
    ctx.quadraticCurveTo((tb + tip) / 2, i * spread * 0.18, tip + L * 0.015, i * spread * 0.29);
    ctx.stroke();
  }
  ctx.globalAlpha = keep;
}

function sideFin(ctx, L, plan, sp, sil, big) {
  const fx = L * 0.16, fy = plan.depth * L * 0.34;
  ctx.save();
  ctx.translate(fx, fy);
  ctx.rotate(0.85);
  const fl = L * (big ? 0.165 : 0.20), fw = fl * (big ? 0.38 : 0.42);
  const g = ctx.createLinearGradient(0, 0, fl, 0);
  g.addColorStop(0, sil || sp.fin);
  g.addColorStop(1, sil || (sp.shape === 'koi' ? '#f2b49a' : sp.accent));
  ctx.fillStyle = g;
  if (big) ctx.globalAlpha *= 0.82;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(fl * 0.5, -fw, fl, -fw * 0.35, fl, 0);
  ctx.bezierCurveTo(fl, fw * 0.5, fl * 0.45, fw * 0.8, 0, 0);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = sil || 'rgba(60,30,20,0.25)';
  ctx.lineWidth = Math.max(1, L * 0.005);
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(fl * 0.55, -fw * 0.4 + i * fw * 0.28, fl * 0.94, -fw * 0.25 + i * fw * 0.22);
    ctx.stroke();
  }
  ctx.restore();
}

function dorsalFin(ctx, L, plan, sp, sil) {
  const h = L * plan.depth;
  const isKoi = sp.shape === 'koi';
  ctx.fillStyle = sil || sp.fin;
  if (isKoi) ctx.globalAlpha *= 0.85;
  ctx.beginPath();
  if (isKoi) {
    // Low, long dorsal hugging the arched back and fading into the
    // taper, rather than a sail standing off the body.
    ctx.moveTo(L * 0.17, -h * 1.00);
    ctx.bezierCurveTo(L * 0.02, -h * 1.24, -L * 0.14, -h * 1.02, -L * 0.235, -h * 0.50);
    ctx.bezierCurveTo(-L * 0.10, -h * 0.80, L * 0.05, -h * 1.02, L * 0.17, -h * 1.00);
  } else {
    ctx.moveTo(L * 0.24, -h * 0.82);
    ctx.bezierCurveTo(L * 0.05, -h * 1.28, -L * 0.16, -h * 1.22, -L * 0.26, -h * 0.52);
    ctx.bezierCurveTo(-L * 0.10, -h * 0.86, L * 0.08, -h * 0.92, L * 0.24, -h * 0.82);
  }
  ctx.closePath(); ctx.fill();
  if (isKoi) ctx.globalAlpha /= 0.85;
  ctx.strokeStyle = sil || 'rgba(60,30,20,0.22)';
  ctx.lineWidth = Math.max(1, L * 0.005);
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    ctx.beginPath();
    if (isKoi) {
      ctx.moveTo(L * (0.14 - t * 0.32), -h * (1.00 - t * 0.40));
      ctx.lineTo(L * (0.09 - t * 0.30), -h * (1.17 - t * 0.56));
    } else {
      ctx.moveTo(L * (0.20 - t * 0.42), -h * (0.86 - t * 0.26));
      ctx.lineTo(L * (0.14 - t * 0.38), -h * (1.20 - t * 0.55));
    }
    ctx.stroke();
  }
}

function blob(ctx, cx, cy, rx, ry, seed) {
  ctx.beginPath();
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const wob = 0.78 + hashNoise(seed + i * 3.7) * 0.45;
    const px = cx + Math.cos(a) * rx * wob;
    const py = cy + Math.sin(a) * ry * wob;
    if (i === 0) ctx.moveTo(px, py);
    else {
      const pa = ((i - 0.5) / n) * Math.PI * 2;
      ctx.quadraticCurveTo(cx + Math.cos(pa) * rx * 1.06, cy + Math.sin(pa) * ry * 1.06, px, py);
    }
  }
  ctx.closePath();
}

function paintKoiPatches(ctx, L, h, sp) {
  ctx.fillStyle = '#fdf3df';
  ctx.fillRect(-L * 0.55, -h * 1.1, L * 1.1, h * 2.2);
  // Patches stretched along the body's length and kept off the belly,
  // so the red reads as saddles flowing head-to-tail over ivory rather
  // than as spots on a ball. [x/L, y/h, rx/L, ry/h, seed]
  const patches = [
    [0.315, -0.40, 0.075, 0.34, 11], [0.055, -0.28, 0.105, 0.42, 23],
    [-0.175, -0.36, 0.075, 0.34, 37], [0.185, 0.30, 0.055, 0.24, 41],
    [-0.065, 0.38, 0.060, 0.24, 53], [0.405, 0.24, 0.036, 0.20, 67],
    [-0.255, 0.08, 0.036, 0.20, 71],
  ];
  for (const [fx, fy, frx, fry, seed] of patches) {
    const g = ctx.createRadialGradient(L * fx, h * fy, 2, L * fx, h * fy, L * frx);
    g.addColorStop(0, '#e84a30');
    g.addColorStop(0.75, sp.accent);
    g.addColorStop(1, '#b02a1c');
    ctx.fillStyle = g;
    blob(ctx, L * fx, h * fy, L * frx, h * fry, seed);
    ctx.fill();
    ctx.strokeStyle = 'rgba(140,30,18,0.35)';
    ctx.lineWidth = Math.max(1, L * 0.004);
    ctx.stroke();
  }
}

function paintStripes(ctx, L, h, sp) {
  ctx.fillStyle = sp.accent;
  ctx.globalAlpha *= 0.55;
  for (let i = 0; i < 5; i++) {
    const x = L * (0.26 - i * 0.14);
    ctx.beginPath();
    ctx.moveTo(x, -h);
    ctx.quadraticCurveTo(x - L * 0.045, 0, x, h * 0.8);
    ctx.lineTo(x - L * 0.055, h * 0.8);
    ctx.quadraticCurveTo(x - L * 0.10, 0, x - L * 0.055, -h);
    ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha /= 0.55;
}

function paintTrout(ctx, L, h, sp) {
  ctx.fillStyle = sp.accent;
  ctx.globalAlpha *= 0.5;
  ctx.fillRect(-L * 0.5, -h * 0.12, L, h * 0.34);
  ctx.globalAlpha /= 0.5;
  for (let i = 0; i < 46; i++) {
    const x = -L * 0.42 + hashNoise(i * 1.31 + 4) * L * 0.82;
    const y = -h * 0.85 + hashNoise(i * 2.17 + 9) * h * 1.35;
    ctx.fillStyle = i % 3 ? 'rgba(70,80,60,0.65)' : 'rgba(200,90,110,0.6)';
    ctx.beginPath();
    ctx.arc(x, y, Math.max(1.2, L * 0.012), 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintPike(ctx, L, h) {
  for (let i = 0; i < 34; i++) {
    const x = -L * 0.42 + hashNoise(i * 1.73 + 2) * L * 0.8;
    const y = -h * 0.8 + hashNoise(i * 2.91 + 6) * h * 1.3;
    ctx.fillStyle = 'rgba(230,245,190,0.55)';
    ctx.beginPath();
    ctx.ellipse(x, y, L * 0.022, L * 0.010, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintBass(ctx, L, h, sp) {
  ctx.strokeStyle = 'rgba(60,66,34,0.7)';
  ctx.lineWidth = Math.max(2, L * 0.028);
  ctx.beginPath();
  ctx.moveTo(L * 0.34, -h * 0.05);
  ctx.quadraticCurveTo(0, h * 0.16, -L * 0.36, -h * 0.02);
  ctx.stroke();
  ctx.fillStyle = sp.accent;
  ctx.globalAlpha *= 0.35;
  blob(ctx, L * 0.05, -h * 0.55, L * 0.26, h * 0.4, 7);
  ctx.fill();
  ctx.globalAlpha /= 0.35;
}

function paintCatfish(ctx, L, h) {
  ctx.fillStyle = 'rgba(50,38,24,0.35)';
  blob(ctx, -L * 0.05, -h * 0.5, L * 0.34, h * 0.5, 19);
  ctx.fill();
  for (let i = 0; i < 22; i++) {
    const x = -L * 0.4 + hashNoise(i * 2.3 + 1) * L * 0.78;
    const y = -h * 0.7 + hashNoise(i * 3.1 + 8) * h * 1.2;
    ctx.fillStyle = 'rgba(240,225,190,0.35)';
    ctx.beginPath(); ctx.arc(x, y, Math.max(1, L * 0.010), 0, Math.PI * 2); ctx.fill();
  }
}

function paintBody(ctx, L, plan, sp, sil) {
  const h = L * plan.depth;
  const g = ctx.createLinearGradient(0, -h, 0, h);
  if (sil) { g.addColorStop(0, sil); g.addColorStop(1, sil); }
  else if (sp.id === 'koi') {
    g.addColorStop(0, '#f6e3c8');
    g.addColorStop(0.4, '#fdf6e9');
    g.addColorStop(1, '#ffffff');
  } else {
    g.addColorStop(0, sp.accent);
    g.addColorStop(0.32, sp.body);
    g.addColorStop(0.72, sp.belly);
    g.addColorStop(1, sp.belly);
  }
  ctx.fillStyle = g;
  bodyPath(ctx, L, plan);
  ctx.fill();

  ctx.save();
  bodyPath(ctx, L, plan);
  ctx.clip();
  if (!sil) {
    if (sp.id === 'koi') paintKoiPatches(ctx, L, h, sp);
    else if (sp.id === 'perch' || sp.id === 'carp') paintStripes(ctx, L, h, sp);
    else if (sp.id === 'trout') paintTrout(ctx, L, h, sp);
    else if (sp.id === 'pike') paintPike(ctx, L, h);
    else if (sp.id === 'bass') paintBass(ctx, L, h, sp);
    else if (sp.id === 'catfish') paintCatfish(ctx, L, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.20)';
    ctx.lineWidth = Math.max(1, L * 0.004);
    const step = Math.max(7, L * 0.055);
    for (let row = 0; row < 6; row++) {
      const yy = -h * 0.75 + row * h * 0.30;
      for (let xx = -L * 0.34 + (row % 2) * step * 0.5; xx < L * 0.34; xx += step) {
        ctx.beginPath();
        ctx.arc(xx, yy, step * 0.52, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
      }
    }
    const sheen = ctx.createLinearGradient(0, -h, 0, -h * 0.1);
    sheen.addColorStop(0, 'rgba(255,255,255,0.55)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(-L * 0.5, -h, L, h * 0.9);
  }
  ctx.restore();

  ctx.strokeStyle = sil || 'rgba(43,26,18,0.55)';
  ctx.lineWidth = Math.max(1.2, L * 0.008);
  bodyPath(ctx, L, plan);
  ctx.stroke();
  ctx.strokeStyle = sil || 'rgba(43,26,18,0.35)';
  ctx.lineWidth = Math.max(1, L * 0.006);
  ctx.beginPath();
  ctx.arc(L * (0.5 - plan.head * 0.85), 0, h * 0.78, -Math.PI * 0.42, Math.PI * 0.42);
  ctx.stroke();
}

function paintHead(ctx, L, plan, sp, sil) {
  const h = L * plan.depth;
  const eyeX = L * (0.5 - plan.head * 0.52), eyeY = -h * (sp.shape === 'koi' ? 0.38 : 0.30);
  const eyeR = Math.max(2.2, L * (sp.shape === 'koi' ? 0.020 : 0.034));
  if (!sil) {
    ctx.fillStyle = '#fff8ec';
    ctx.beginPath(); ctx.arc(eyeX, eyeY, eyeR * 1.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a1a12';
    ctx.beginPath(); ctx.arc(eyeX + eyeR * 0.18, eyeY, eyeR, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.arc(eyeX + eyeR * 0.45, eyeY - eyeR * 0.4, eyeR * 0.34, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(43,26,18,0.5)';
    ctx.lineWidth = Math.max(1, L * 0.005);
    ctx.beginPath(); ctx.arc(eyeX, eyeY, eyeR * 1.25, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  }
  const mx = L * 0.5;
  if (sp.shape === 'koi' && !sil) {
    ctx.fillStyle = '#5d1a10';
    ctx.beginPath(); ctx.ellipse(mx - L * 0.028, 0, L * 0.030, L * 0.043, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c94a34';
    ctx.lineWidth = Math.max(2.4, L * 0.016);
    ctx.beginPath(); ctx.ellipse(mx - L * 0.028, 0, L * 0.036, L * 0.050, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,220,200,0.8)';
    ctx.lineWidth = Math.max(1, L * 0.006);
    ctx.beginPath(); ctx.ellipse(mx - L * 0.028, -L * 0.023, L * 0.023, L * 0.018, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    // Short, thick barbels drooping from the mouth corners.
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.strokeStyle = '#d9b98c';
      ctx.lineWidth = Math.max(3, L * 0.020);
      ctx.beginPath();
      ctx.moveTo(mx - L * 0.032, s * L * 0.040);
      ctx.quadraticCurveTo(mx - L * 0.058, s * L * 0.066, mx - L * 0.088, s * L * 0.072);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(140,100,60,0.6)';
      ctx.lineWidth = Math.max(1.2, L * 0.006);
      ctx.beginPath();
      ctx.moveTo(mx - L * 0.032, s * L * 0.040);
      ctx.quadraticCurveTo(mx - L * 0.058, s * L * 0.066, mx - L * 0.088, s * L * 0.072);
      ctx.stroke();
    }
  } else if (!sil) {
    ctx.strokeStyle = 'rgba(43,26,18,0.75)';
    ctx.lineWidth = Math.max(1.6, L * 0.011);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mx, h * 0.02);
    ctx.quadraticCurveTo(mx - L * 0.05, h * 0.10, mx - L * 0.11, h * 0.06);
    ctx.stroke();
    if (sp.shape === 'catfish') {
      ctx.strokeStyle = sp.accent;
      for (const s of [-1, 1]) {
        ctx.lineWidth = Math.max(2, L * 0.013);
        ctx.beginPath();
        ctx.moveTo(mx - L * 0.02, s * h * 0.16);
        ctx.quadraticCurveTo(mx + L * 0.05, s * h * 0.42, mx - L * 0.03, s * h * 0.72);
        ctx.stroke();
      }
    }
    if (sp.shape === 'pike') {
      ctx.strokeStyle = 'rgba(250,250,240,0.9)';
      ctx.lineWidth = Math.max(1.4, L * 0.008);
      for (let i = 0; i < 4; i++) {
        const tx = mx - L * (0.015 + i * 0.026);
        ctx.beginPath(); ctx.moveTo(tx, h * 0.05); ctx.lineTo(tx - L * 0.006, h * 0.16); ctx.stroke();
      }
    }
  }
}

function drawBoot(ctx, L, sp, sil) {
  ctx.save();
  ctx.rotate(0.5);
  ctx.fillStyle = sil || sp.body;
  ctx.beginPath();
  ctx.moveTo(-L * 0.16, -L * 0.42);
  ctx.lineTo(L * 0.10, -L * 0.42);
  ctx.lineTo(L * 0.12, L * 0.10);
  ctx.quadraticCurveTo(L * 0.42, L * 0.16, L * 0.44, L * 0.30);
  ctx.lineTo(-L * 0.16, L * 0.30);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = sil || sp.fin;
  ctx.fillRect(-L * 0.18, L * 0.28, L * 0.64, L * 0.09);
  ctx.fillRect(-L * 0.18, -L * 0.46, L * 0.30, L * 0.09);
  if (!sil) {
    ctx.strokeStyle = 'rgba(240,220,180,0.8)';
    ctx.lineWidth = Math.max(1.4, L * 0.02);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-L * 0.08, -L * (0.30 - i * 0.14));
      ctx.lineTo(L * 0.04, -L * (0.22 - i * 0.14));
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawCan(ctx, L, sp, sil) {
  ctx.save();
  ctx.rotate(-0.35);
  const w = L * 0.52, h = L * 0.72;
  const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  g.addColorStop(0, sil || sp.fin); g.addColorStop(0.45, sil || sp.belly); g.addColorStop(1, sil || sp.fin);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, L * 0.06);
  ctx.fill();
  ctx.fillStyle = sil || sp.accent;
  ctx.fillRect(-w / 2, -h * 0.16, w, h * 0.34);
  ctx.fillStyle = sil || sp.belly;
  ctx.beginPath(); ctx.ellipse(0, -h / 2, w / 2, L * 0.055, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = sil || 'rgba(60,70,80,0.6)';
  ctx.lineWidth = Math.max(1, L * 0.012);
  ctx.beginPath(); ctx.ellipse(0, -h / 2, w * 0.3, L * 0.032, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

export function drawFish(ctx, sp, x, y, len, angle, opts = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle || 0);
  if (opts.flip) ctx.scale(-1, 1);
  if (opts.alpha != null) ctx.globalAlpha *= opts.alpha;
  const sil = opts.silhouette || null;
  if (sp.shape === 'boot') drawBoot(ctx, len, sp, sil);
  else if (sp.shape === 'can') drawCan(ctx, len, sp, sil);
  else {
    const plan = PLANS[sp.shape] || PLANS.round;
    tailFin(ctx, len, plan, sp, sil);
    dorsalFin(ctx, len, plan, sp, sil);
    paintBody(ctx, len, plan, sp, sil);
    sideFin(ctx, len, plan, sp, sil, sp.shape === 'koi');
    paintHead(ctx, len, plan, sp, sil);
  }
  ctx.restore();
}
