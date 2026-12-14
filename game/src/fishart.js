// Procedural fish art for DUSKLINE. Every species is drawn from a sampled
// spine with a per-shape depth profile, so the same painter serves the hero
// leap, the underwater school, log icons and the day-end trophy. Local
// space: head tip at +len/2, tail fin sweeping past -len/2, belly down.
import { hashNoise } from './random.js';

const PROFILE = {
  // [max half-depth as a fraction of len, where along the body it peaks]
  koi: [0.146, 0.62],
  round: [0.295, 0.55],
  slim: [0.165, 0.58],
  catfish: [0.2, 0.72],
  pike: [0.128, 0.55],
  bass: [0.238, 0.58],
  boot: [0.2, 0.5],
  can: [0.2, 0.5],
};

function halfDepth(shape, t) {
  const [peak, at] = PROFILE[shape] || PROFILE.slim;
  // Smooth teardrop: narrow peduncle at t=0, full shoulder, rounded snout.
  const rise = Math.pow(Math.sin(Math.min(1, t / at) * Math.PI * 0.5), 0.72);
  const fall = t <= at ? 1 : Math.pow(Math.cos(((t - at) / (1 - at)) * Math.PI * 0.5), 0.62);
  const peduncle = 0.16 + 0.84 * Math.min(1, t * 3.2);
  return peak * rise * fall * peduncle;
}

// Spine arc (pose note): the centreline is a single smooth bow, zero at
// the tail peduncle and at the mouth, peaking just past mid-body toward
// the shoulder (t ~ 0.55). With a negative bend the bow lifts toward the
// back, so the dorsal outline reads convex and the belly concave — the
// classic leap arc: head raised toward the line at upper left, back
// arched, belly hollowed, tail trailing low and behind. The exponent
// above 1 keeps the tail tangent nearly straight (the fan flows straight
// back instead of kinking down) while the head end curves up into the
// mouth, so the snout points at the rod tip rather than drooping. Every
// painter below — body, patches, fins, gill, eye, barbels — samples this
// same spine, so the whole fish bends as one animal, never as a straight
// body with a bent decoration.
function spineY(len, bend, t) {
  return bend * len * Math.sin(Math.PI * Math.pow(t, 1.15));
}

function bodyPath(ctx, sp, len, bend) {
  const x0 = -len * 0.38;
  const x1 = len * 0.5;
  const steps = 30;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t;
    const y = spineY(len, bend, t) - halfDepth(sp.shape, t) * len;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t;
    const y = spineY(len, bend, t) + halfDepth(sp.shape, t) * len * 0.92;
    ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function tailFin(ctx, sp, len, bend, hero) {
  const bx = -len * 0.36;
  const by = spineY(len, bend, 0.02);
  const reach = len * (sp.shape === 'koi' ? 0.24 : 0.24);
  const spread = len * (sp.shape === 'koi' ? 0.2 : 0.17);
  const grad = ctx.createLinearGradient(bx, by, bx - reach, by);
  if (sp.shape === 'koi') {
    // Saturated vermilion-to-amber flowing tail: the hero's flag.
    grad.addColorStop(0, '#c92a17');
    grad.addColorStop(0.45, '#e8491d');
    grad.addColorStop(0.8, '#f4762a');
    grad.addColorStop(1, '#ffa63e');
  } else {
    grad.addColorStop(0, sp.accent);
    grad.addColorStop(1, sp.fin);
  }
  ctx.fillStyle = grad;
  ctx.globalAlpha *= hero ? 0.97 : 0.9;
  if (sp.shape === 'koi') {
    // Two-lobed flowing fan, drawn as ONE silhouette with a deep notch
    // so it can never collapse into a single blade: the upper lobe is
    // long and sweeps back-and-up, the lower lobe shorter and curls
    // back-and-down, and the V between them stays open water. In the
    // hero pose (flipped, head upper-left) this throws both lobes out
    // to the right, clear of the boat below. A paler veil copy offset
    // a few degrees sells the trailing, water-silk motion.
    const fan = (lift, shrink) => {
      const r = reach * shrink;
      const s = spread * shrink;
      ctx.beginPath();
      ctx.moveTo(bx + len * 0.015, by - len * 0.018);
      // Upper lobe: out along the back edge to a rounded point.
      ctx.bezierCurveTo(
        bx - r * 0.34, by - s * 0.62 + lift,
        bx - r * 0.72, by - s * 1.04 + lift,
        bx - r * 1.04, by - s * 0.98 + lift,
      );
      // Inner edge of the upper lobe, falling into the notch.
      ctx.bezierCurveTo(
        bx - r * 0.88, by - s * 0.58 + lift,
        bx - r * 0.66, by - s * 0.3 + lift,
        bx - r * 0.52, by - s * 0.06 + lift,
      );
      // Inner edge of the lower lobe, out of the notch.
      ctx.bezierCurveTo(
        bx - r * 0.68, by + s * 0.16 + lift,
        bx - r * 0.84, by + s * 0.38 + lift,
        bx - r * 0.94, by + s * 0.64 + lift,
      );
      // Lower lobe tip and its belly edge back to the peduncle.
      ctx.bezierCurveTo(
        bx - r * 0.72, by + s * 0.52 + lift,
        bx - r * 0.36, by + s * 0.34 + lift,
        bx + len * 0.015, by + len * 0.02,
      );
      ctx.closePath();
      ctx.fill();
    };
    ctx.globalAlpha *= 0.45;
    fan(-len * 0.02, 1.04);
    ctx.globalAlpha /= 0.45;
    fan(0, 1);
    // Rays fanning to both lobe tips and the notch, so the fork reads
    // even where the gradient is brightest.
    ctx.strokeStyle = 'rgba(120,20,8,0.5)';
    ctx.lineWidth = Math.max(1, len * 0.006);
    const rayEnds = [
      [-1.0, -0.94], [-0.86, -0.66], [-0.58, -0.14],
      [-0.8, 0.34], [-0.92, 0.6],
    ];
    for (const [fx, fy] of rayEnds) {
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(
        bx + fx * reach * 0.55, by + fy * spread * 0.72,
        bx + fx * reach, by + fy * spread,
      );
      ctx.stroke();
    }
    ctx.globalAlpha /= hero ? 0.97 : 0.9;
    return;
  }
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.bezierCurveTo(
      bx - reach * 0.4, by + side * spread * 0.55,
      bx - reach * 0.78, by + side * spread * 1.02,
      bx - reach, by + side * spread,
    );
    ctx.bezierCurveTo(
      bx - reach * 0.8, by + side * spread * 0.52,
      bx - reach * 0.42, by + side * spread * 0.3,
      bx - len * 0.02, by + side * len * 0.02,
    );
    ctx.closePath();
    ctx.fill();
  }
  // Fin rays fanning from the peduncle.
  ctx.strokeStyle = sp.shape === 'koi' ? 'rgba(120,20,8,0.45)' : 'rgba(0,0,0,0.22)';
  ctx.lineWidth = Math.max(1, len * 0.006);
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.21;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(
      bx - reach * 0.55, by + Math.sin(a) * spread * 0.8,
      bx - reach * 0.97, by + Math.sin(a) * spread * 1.02,
    );
    ctx.stroke();
  }
  ctx.globalAlpha /= hero ? 0.97 : 0.9;
}

function sideFins(ctx, sp, len, bend) {
  const fin = sp.shape === 'koi' ? 'rgba(244,118,42,0.62)' : sp.fin;
  ctx.fillStyle = fin;
  // Dorsal fin along the back.
  ctx.globalAlpha *= 0.88;
  ctx.beginPath();
  const d0 = 0.34;
  const d1 = sp.shape === 'pike' ? 0.52 : 0.78;
  for (let i = 0; i <= 10; i++) {
    const t = d0 + (d1 - d0) * (i / 10);
    const x = -len * 0.38 + len * 0.88 * t;
    const top = spineY(len, bend, t) - halfDepth(sp.shape, t) * len;
    const lift = Math.sin((i / 10) * Math.PI) * len * (sp.shape === 'round' ? 0.075 : sp.shape === 'koi' ? 0.024 : 0.055);
    if (i === 0) ctx.moveTo(x, top + 2); else ctx.lineTo(x, top - lift);
  }
  for (let i = 10; i >= 0; i--) {
    const t = d0 + (d1 - d0) * (i / 10);
    const x = -len * 0.38 + len * 0.88 * t;
    ctx.lineTo(x, spineY(len, bend, t) - halfDepth(sp.shape, t) * len + 3);
  }
  ctx.closePath();
  ctx.fill();
  // Pectoral fin, swept back like a wing; the koi's is longer and more
  // translucent, trailing along the hollow of the belly arc.
  const px = len * 0.2;
  const py = spineY(len, bend, 0.66) + len * 0.045;
  const sweep = sp.shape === 'koi' ? 1.12 : 1;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.bezierCurveTo(px - len * 0.1 * sweep, py + len * 0.02, px - len * 0.17 * sweep, py + len * 0.1 * sweep, px - len * 0.19 * sweep, py + len * 0.16 * sweep);
  ctx.bezierCurveTo(px - len * 0.1 * sweep, py + len * 0.13 * sweep, px - len * 0.03, py + len * 0.09, px + len * 0.015, py + len * 0.05);
  ctx.closePath();
  ctx.fill();
  // Pelvic fin under the belly.
  const vx = -len * 0.02;
  const vy = spineY(len, bend, 0.42) + halfDepth(sp.shape, 0.42) * len * 0.9;
  ctx.beginPath();
  ctx.moveTo(vx, vy - 2);
  ctx.quadraticCurveTo(vx - len * 0.07, vy + len * 0.07, vx - len * 0.13, vy + len * 0.1);
  ctx.quadraticCurveTo(vx - len * 0.05, vy + len * 0.03, vx + len * 0.03, vy);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha /= 0.88;
}

function markings(ctx, sp, len, bend) {
  ctx.save();
  bodyPath(ctx, sp, len, bend);
  ctx.clip();
  const top = -len * 0.34;
  const bot = len * 0.34;
  if (sp.shape === 'koi') {
    // Vermilion patches, placed like ink on paper: shoulder, flank, hip.
    const patches = [
      [0.27, -0.075, 0.06, 0.042, 0.4],
      [0.13, -0.06, 0.09, 0.06, -0.3],
      [-0.04, 0.03, 0.078, 0.055, 0.25],
      [-0.2, -0.035, 0.06, 0.045, -0.45],
      [0.42, 0.025, 0.036, 0.032, 0.2],
      [-0.3, 0.015, 0.04, 0.032, 0.5],
      [0.02, -0.085, 0.05, 0.036, 0.1],
      [-0.13, -0.075, 0.038, 0.028, -0.2],
      [0.34, 0.05, 0.03, 0.024, 0.35],
    ];
    for (const [fx, fy, rx, ry, rot] of patches) {
      // Gradient centre must sit on the spine-shifted patch centre, or a
      // strong arc leaves only a saturated crescent at the patch's edge.
      const cy = fy * len + spineY(len, bend, (fx + 0.38) / 0.88);
      const g = ctx.createRadialGradient(fx * len, cy, 1, fx * len, cy, rx * len);
      g.addColorStop(0, '#e03a20');
      g.addColorStop(0.75, '#d92f1b');
      g.addColorStop(1, 'rgba(217,47,27,0.55)');
      ctx.fillStyle = g;
      ctx.beginPath();
      // Patch centres ride the same spine arc as the body (t maps the
      // body span -0.38..0.50 of len onto 0..1), so a strong leap bend
      // carries the markings with the flank instead of stranding them.
      ctx.ellipse(fx * len, cy, rx * len, ry * len, rot, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.id === 'perch' || sp.id === 'carp') {
    ctx.fillStyle = sp.accent;
    ctx.globalAlpha *= 0.5;
    for (let i = 0; i < 6; i++) {
      const x = -len * 0.3 + i * len * 0.13;
      ctx.beginPath();
      ctx.ellipse(x, spineY(len, bend, i / 6), len * 0.028, len * 0.3, 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha /= 0.5;
  } else if (sp.id === 'trout') {
    ctx.fillStyle = sp.accent;
    ctx.globalAlpha *= 0.55;
    ctx.fillRect(-len * 0.4, -len * 0.035, len * 0.9, len * 0.07);
    ctx.globalAlpha /= 0.55;
    ctx.fillStyle = 'rgba(52,64,52,0.65)';
    for (let i = 0; i < 46; i++) {
      const x = -len * 0.36 + hashNoise(i * 3.1 + len) * len * 0.8;
      const y = (hashNoise(i * 7.7) - 0.5) * len * 0.26;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(1, len * 0.008), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.id === 'pike') {
    ctx.fillStyle = sp.accent;
    ctx.globalAlpha *= 0.7;
    for (let i = 0; i < 30; i++) {
      const x = -len * 0.34 + hashNoise(i * 5.3) * len * 0.72;
      const y = (hashNoise(i * 9.1) - 0.5) * len * 0.17;
      ctx.beginPath();
      ctx.ellipse(x, y, len * 0.02, len * 0.009, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha /= 0.7;
  } else if (sp.id === 'bass') {
    ctx.strokeStyle = 'rgba(46,52,28,0.55)';
    ctx.lineWidth = len * 0.03;
    ctx.beginPath();
    ctx.moveTo(-len * 0.36, spineY(len, bend, 0.05));
    ctx.quadraticCurveTo(0, spineY(len, bend, 0.5), len * 0.4, spineY(len, bend, 0.9));
    ctx.stroke();
  } else if (sp.shape === 'catfish') {
    ctx.fillStyle = 'rgba(60,44,28,0.35)';
    for (let i = 0; i < 22; i++) {
      const x = -len * 0.34 + hashNoise(i * 4.7) * len * 0.78;
      const y = (hashNoise(i * 6.3) - 0.5) * len * 0.3;
      ctx.beginPath();
      ctx.ellipse(x, y, len * 0.035, len * 0.02, hashNoise(i) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Scale arcs catching the light, denser on the hero.
  ctx.strokeStyle = sp.shape === 'koi' ? 'rgba(190,120,70,0.28)' : 'rgba(255,255,255,0.2)';
  ctx.lineWidth = Math.max(0.8, len * 0.004);
  const rows = len > 160 ? 7 : 5;
  const cols = len > 160 ? 15 : 10;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const t = 0.12 + (c / cols) * 0.68;
      const x = -len * 0.38 + len * 0.88 * t + (r % 2) * len * 0.02;
      const hd = halfDepth(sp.shape, t) * len;
      const y = spineY(len, bend, t) - hd + (r + 0.5) * ((hd * 1.9) / rows);
      ctx.beginPath();
      ctx.arc(x, y, len * 0.026, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    }
  }
  // Wet sheen along the back.
  const sheen = ctx.createLinearGradient(0, top, 0, bot);
  sheen.addColorStop(0, 'rgba(255,255,255,0.34)');
  sheen.addColorStop(0.35, 'rgba(255,255,255,0.05)');
  sheen.addColorStop(0.8, 'rgba(0,0,0,0.10)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.2)');
  ctx.fillStyle = sheen;
  ctx.fillRect(-len * 0.45, top, len, bot - top);
  ctx.restore();
}

function headDetails(ctx, sp, len, bend) {
  const headT = 0.86;
  const hx = -len * 0.38 + len * 0.88 * headT;
  const hy = spineY(len, bend, headT);
  // Gill curve.
  ctx.strokeStyle = 'rgba(70,40,30,0.4)';
  ctx.lineWidth = Math.max(1.2, len * 0.008);
  ctx.beginPath();
  ctx.arc(hx - len * 0.015, hy, halfDepth(sp.shape, headT) * len * 0.92, -Math.PI * 0.42, Math.PI * 0.42);
  ctx.stroke();
  // Eye: dark bead, pale ring, hard highlight.
  const ex = len * 0.345;
  const ey = spineY(len, bend, 0.93) - len * 0.04;
  const er = Math.max(1.9, len * 0.018);
  ctx.fillStyle = '#f7e8c8';
  ctx.beginPath(); ctx.arc(ex, ey, er * 1.25, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2a1a12';
  ctx.beginPath(); ctx.arc(ex, ey, er, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(ex - er * 0.35, ey - er * 0.4, er * 0.38, 0, Math.PI * 2); ctx.fill();
  // Mouth: open lips at the very tip, where the line lands.
  const mx = len * 0.495;
  const my = spineY(len, bend, 1);
  ctx.fillStyle = sp.shape === 'koi' ? '#a8231a' : 'rgba(60,35,25,0.85)';
  ctx.beginPath();
  ctx.ellipse(mx, my, Math.max(2, len * 0.02), Math.max(2.6, len * 0.03), 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = sp.shape === 'koi' ? '#7e1a12' : 'rgba(60,35,25,0.7)';
  ctx.lineWidth = Math.max(1.4, len * 0.009);
  ctx.beginPath();
  ctx.ellipse(mx, my, Math.max(2.6, len * 0.026), Math.max(3.2, len * 0.038), 0.25, 0, Math.PI * 2);
  ctx.stroke();
  // Nostril dot.
  ctx.fillStyle = 'rgba(90,50,35,0.7)';
  ctx.beginPath();
  ctx.arc(len * 0.445, my - len * 0.038, Math.max(1, len * 0.007), 0, Math.PI * 2);
  ctx.fill();
  // Barbels: thick, dark, unmistakable even at thumbnail size.
  if (sp.shape === 'koi' || sp.shape === 'catfish') {
    ctx.lineCap = 'round';
    const pairs = sp.shape === 'koi'
      ? [[0.17, 0.055, 1], [0.11, 0.1, 0.8]]
      : [[0.3, 0.05, 1], [0.26, 0.16, 0.85], [0.18, 0.24, 0.7]];
    for (const [reach, droop, wScale] of pairs) {
      for (const side of [-1, 1]) {
        const sx = len * 0.478;
        const sy = my + side * len * 0.028;
        const exx = sx - len * reach;
        // Koi barbels both sweep back and down from the lip corners;
        // catfish whiskers fan symmetrically.
        const dir = sp.shape === 'koi' ? 1 : side;
        const eyy = sy + dir * len * droop;
        ctx.strokeStyle = '#4a1f14';
        ctx.lineWidth = Math.max(2.4, len * 0.0105) * wScale;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.bezierCurveTo(
          sx - len * reach * 0.3, sy + dir * len * droop * 0.25,
          sx - len * reach * 0.75, eyy - dir * len * 0.02,
          exx, eyy,
        );
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,190,140,0.55)';
        ctx.lineWidth = Math.max(1, len * 0.0045) * wScale;
        ctx.beginPath();
        ctx.moveTo(sx, sy - len * 0.004);
        ctx.bezierCurveTo(
          sx - len * reach * 0.3, sy + dir * len * droop * 0.25 - len * 0.004,
          sx - len * reach * 0.75, eyy - dir * len * 0.02 - len * 0.004,
          exx, eyy - len * 0.004,
        );
        ctx.stroke();
      }
    }
  }
}

function drawBoot(ctx, sp, len) {
  ctx.fillStyle = sp.body;
  ctx.beginPath();
  ctx.moveTo(-len * 0.16, -len * 0.34);
  ctx.lineTo(len * 0.14, -len * 0.34);
  ctx.lineTo(len * 0.16, len * 0.1);
  ctx.quadraticCurveTo(len * 0.42, len * 0.16, len * 0.46, len * 0.3);
  ctx.lineTo(-len * 0.2, len * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = sp.accent;
  ctx.fillRect(-len * 0.2, len * 0.3, len * 0.66, len * 0.09);
  ctx.fillRect(-len * 0.18, -len * 0.38, len * 0.34, len * 0.07);
  ctx.strokeStyle = 'rgba(255,240,210,0.6)';
  ctx.lineWidth = Math.max(1, len * 0.014);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-len * 0.1, -len * 0.2 + i * len * 0.13);
    ctx.lineTo(len * 0.08, -len * 0.13 + i * len * 0.13);
    ctx.stroke();
  }
}

function drawCan(ctx, sp, len) {
  const w = len * 0.52;
  const h = len * 0.72;
  const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  g.addColorStop(0, sp.fin);
  g.addColorStop(0.35, sp.belly);
  g.addColorStop(1, sp.fin);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, len * 0.05);
  ctx.fill();
  ctx.fillStyle = sp.accent;
  ctx.fillRect(-w / 2, -h * 0.12, w, h * 0.3);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = `700 ${Math.max(7, len * 0.16)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SOUP', 0, h * 0.03);
  ctx.strokeStyle = sp.fin;
  ctx.lineWidth = Math.max(1, len * 0.02);
  ctx.beginPath();
  ctx.ellipse(0, -h / 2, w / 2, len * 0.06, 0, 0, Math.PI * 2);
  ctx.stroke();
}

// Draw a fish centred at (x, y). opts: flip (head points left), bend (spine
// arc, signed), alpha, hero (full detail + saturated tail), tint (flat
// silhouette colour for underwater shadows).
export function drawFish(ctx, sp, x, y, len, angle, opts = {}) {
  const bend = opts.bend ?? 0.03;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle || 0);
  if (opts.flip) ctx.scale(-1, 1);
  if (opts.alpha !== undefined) ctx.globalAlpha *= opts.alpha;
  if (sp.shape === 'boot') { drawBoot(ctx, sp, len); ctx.restore(); return; }
  if (sp.shape === 'can') { drawCan(ctx, sp, len); ctx.restore(); return; }
  tailFin(ctx, sp, len, bend, opts.hero);
  sideFins(ctx, sp, len, bend);
  const grad = ctx.createLinearGradient(0, -len * 0.3, 0, len * 0.3);
  if (opts.tint) {
    grad.addColorStop(0, opts.tint);
    grad.addColorStop(1, opts.tint);
  } else {
    grad.addColorStop(0, sp.body);
    grad.addColorStop(0.55, sp.body);
    grad.addColorStop(1, sp.belly);
  }
  bodyPath(ctx, sp, len, bend);
  ctx.fillStyle = grad;
  ctx.fill();
  if (!opts.tint) {
    markings(ctx, sp, len, bend);
    headDetails(ctx, sp, len, bend);
    // Crisp rim so the silhouette survives any backdrop.
    bodyPath(ctx, sp, len, bend);
    ctx.strokeStyle = sp.shape === 'koi' ? 'rgba(122,52,32,0.55)' : 'rgba(30,40,35,0.4)';
    ctx.lineWidth = Math.max(1, len * 0.006);
    ctx.stroke();
  }
  ctx.restore();
}

// World position of the mouth tip, for tying the line to the fish.
export function fishMouth(len, x, y, angle, flip, bend = 0.03) {
  const lx = len * 0.5 * (flip ? -1 : 1);
  const ly = spineY(len, bend, 1);
  const c = Math.cos(angle || 0);
  const s = Math.sin(angle || 0);
  return { x: x + lx * c - ly * s, y: y + lx * s + ly * c };
}
