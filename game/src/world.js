// Game state and mechanics: one day of fishing, cast -> bite -> reel -> log.
import { DAY_START, DAY_END, DAY_SECONDS, SPOTS, RODS, LINES, BAITS, SURFACE_Y } from './config.js';
import { makeRng } from './random.js';
import { rollSpecies, rollCatch, speciesById } from './species.js';
import { sfx } from './sound.js';

export function makeDecor(seed) {
  const rng = makeRng(seed * 7919 + 13);
  const decor = { clouds: [], stars: [], sparkles: [], trees: [], weeds: [], bubbles: [],
    plankton: [], fireflies: [], reeds: [], rocks: [], lilies: [], school: [], birds: [] };
  for (let i = 0; i < 9; i++) decor.clouds.push({ x: rng.range(-80, 980), y: rng.range(36, 210), s: rng.range(0.55, 1.5), v: rng.range(2, 7), puffs: rng.int(6, 10), seed: rng.range(0, 99) });
  for (let i = 0; i < 130; i++) decor.stars.push({ x: rng.range(0, 980), y: rng.range(8, 330), r: rng.range(0.6, 1.9), tw: rng.range(0, 6.28) });
  for (let i = 0; i < 340; i++) decor.sparkles.push({ x: rng.range(0, 980), y: rng.range(SURFACE_Y + 4, 712), w: rng.range(4, 26), ph: rng.range(0, 6.28), sp: rng.range(0.6, 2.2) });
  for (let i = 0; i < 90; i++) decor.trees.push({ x: rng.range(-10, 990), h: rng.range(26, 78), w: rng.range(12, 30), tone: rng.next() });
  for (let i = 0; i < 70; i++) decor.weeds.push({ x: rng.range(6, 974), h: rng.range(40, 170), sway: rng.range(0, 6.28), tone: rng.next(), blades: rng.int(3, 6) });
  for (let i = 0; i < 46; i++) decor.bubbles.push({ x: rng.range(10, 970), y: rng.range(SURFACE_Y + 30, 710), r: rng.range(1.2, 4.2), v: rng.range(6, 20) });
  for (let i = 0; i < 120; i++) decor.plankton.push({ x: rng.range(0, 980), y: rng.range(SURFACE_Y + 12, 715), r: rng.range(0.7, 2), ph: rng.range(0, 6.28) });
  for (let i = 0; i < 34; i++) decor.fireflies.push({ x: rng.range(20, 960), y: rng.range(240, 520), ph: rng.range(0, 6.28), r: rng.range(1.4, 2.8) });
  for (let i = 0; i < 60; i++) decor.reeds.push({ x: rng.range(0, 980), h: rng.range(46, 130), lean: rng.range(-9, 9), head: rng.chance(0.4), tone: rng.next() });
  for (let i = 0; i < 26; i++) decor.rocks.push({ x: rng.range(0, 980), y: rng.range(SURFACE_Y - 6, SURFACE_Y + 26), w: rng.range(22, 92), h: rng.range(12, 44), seed: rng.range(0, 99) });
  for (let i = 0; i < 15; i++) decor.lilies.push({ x: rng.range(330, 960), y: rng.range(SURFACE_Y + 8, SURFACE_Y + 74), r: rng.range(13, 30), flower: rng.chance(0.4), rot: rng.range(0, 6.28) });
  for (let i = 0; i < 16; i++) decor.school.push({ x: rng.range(60, 920), y: rng.range(SURFACE_Y + 56, 660), len: rng.range(34, 96), dir: rng.chance(0.5) ? 1 : -1, sp: rng.range(7, 20), ph: rng.range(0, 6.28), id: rng.pick(['perch', 'trout', 'pike', 'bass']) });
  for (let i = 0; i < 7; i++) decor.birds.push({ x: rng.range(80, 900), y: rng.range(70, 200), s: rng.range(0.7, 1.4), ph: rng.range(0, 6.28), v: rng.range(9, 18) });
  return decor;
}

export function newState(seed) {
  return {
    seed,
    rng: makeRng(seed),
    decor: makeDecor(seed),
    screen: 'title', // title | play | dayend
    paused: false,
    shopOpen: false,
    shopSel: 0,
    minutes: DAY_START,
    spot: 1,
    coins: 24,
    caught: 0,
    log: [],
    dayWorth: 0,
    best: null,
    gear: { rod: 0, line: 0, bait: 0 },
    owned: { rod: [true, false, false], line: [true, false], bait: [true, false, false] },
    phase: 'idle', // idle|charging|casting|waiting|nibble|bite|hooked|caught|message
    phaseT: 0,
    power: 0,
    powerDir: 1,
    bobber: { x: 560, y: SURFACE_Y, vx: 0, vy: 0, dip: 0 },
    waitFor: 0,
    nibblesLeft: 0,
    biteWindow: 0,
    hooked: null, // {species, kg, coins, progress, tension, overT, fishX, fishY, angle}
    lastCatch: null,
    message: '',
    messageSub: '',
    particles: [],
    ripples: [],
    t: 0,
    muted: false,
    frozen: false,
    hint: '',
  };
}

export function addCatch(state, entry) {
  state.log.push(entry);
  state.caught += 1;
  state.coins += entry.coins;
  state.dayWorth += entry.coins;
  if (!state.best || entry.kg > state.best.kg) state.best = entry;
  state.lastCatch = entry;
  return entry;
}

function burst(state, x, y, n, spread, up) {
  for (let i = 0; i < n; i++) {
    const a = state.rng.range(-spread, spread);
    const v = state.rng.range(60, 300);
    state.particles.push({
      x, y, vx: Math.sin(a) * v, vy: -Math.cos(a) * v * (up || 1),
      r: state.rng.range(1.4, 4.6), life: state.rng.range(0.45, 1.1), t: 0,
      kind: state.rng.chance(0.25) ? 'foam' : 'drop',
    });
  }
}

function ripple(state, x, y, big) {
  state.ripples.push({ x, y, r: big ? 14 : 6, max: big ? 150 : 64, t: 0, dur: big ? 1.6 : 1.0 });
}

export function setSpot(state, idx) {
  if (state.phase !== 'idle' && state.phase !== 'message') return;
  state.spot = idx;
  sfx.click();
}

export function startCharge(state) {
  if (state.screen !== 'play' || state.paused || state.shopOpen) return;
  if (state.phase === 'idle' || state.phase === 'message') {
    state.phase = 'charging';
    state.power = 0;
    state.powerDir = 1;
    state.phaseT = 0;
  } else if (state.phase === 'bite') {
    hookFish(state);
  } else if (state.phase === 'nibble' || state.phase === 'waiting') {
    // Striking early scares the fish away.
    state.phase = 'message';
    state.phaseT = 0;
    state.message = 'Too soon!';
    state.messageSub = 'Wait for the big dip and the !';
    sfx.splash();
    burst(state, state.bobber.x, SURFACE_Y, 16, 0.7, 0.7);
  }
}

export function releaseCharge(state) {
  if (state.phase !== 'charging') return;
  const rod = RODS[state.gear.rod];
  const dist = 190 + state.power * 430 * rod.power;
  state.phase = 'casting';
  state.phaseT = 0;
  state.bobber.x = 330;
  state.bobber.y = 268;
  const tx = Math.min(940, 330 + dist);
  const flight = 0.85;
  state.bobber.vx = (tx - 330) / flight;
  state.bobber.vy = (SURFACE_Y - 268) / flight - 0.5 * 620 * flight;
  state.castTarget = tx;
  sfx.cast();
}

function landBobber(state) {
  state.phase = 'waiting';
  state.phaseT = 0;
  state.bobber.y = SURFACE_Y;
  state.bobber.dip = 0;
  const baitBonus = BAITS[state.gear.bait].rare;
  state.waitFor = state.rng.range(2.2, 5.2) * (1 - baitBonus);
  state.nibblesLeft = state.rng.int(1, 3);
  sfx.plop();
  burst(state, state.bobber.x, SURFACE_Y, 14, 0.55, 0.8);
  ripple(state, state.bobber.x, SURFACE_Y + 3, false);
}

function startNibble(state) {
  state.phase = 'nibble';
  state.phaseT = 0;
  state.nibbleDur = state.rng.range(0.55, 0.95);
  sfx.nibble();
  ripple(state, state.bobber.x, SURFACE_Y + 3, false);
}

function startBite(state) {
  state.phase = 'bite';
  state.phaseT = 0;
  state.biteWindow = 0.95;
  sfx.bite();
  burst(state, state.bobber.x, SURFACE_Y, 22, 0.8, 0.9);
  ripple(state, state.bobber.x, SURFACE_Y + 3, true);
}

export function hookFish(state) {
  const rareBonus = SPOTS[state.spot].rare + BAITS[state.gear.bait].rare;
  const species = rollSpecies(state.rng, { minutes: state.minutes, rareBonus });
  const c = rollCatch(state.rng, species);
  state.hooked = {
    species, kg: c.kg, coins: c.coins,
    progress: 0.12, tension: 0.45, overT: 0,
    fishX: state.bobber.x, fishY: SURFACE_Y + 60, angle: 0,
    strength: species.junk ? 0.25 : 0.55 + c.kg * 0.22,
  };
  state.phase = 'hooked';
  state.phaseT = 0;
  sfx.hook();
  burst(state, state.bobber.x, SURFACE_Y, 30, 0.9, 1);
}

function landFish(state) {
  const h = state.hooked;
  const entry = { speciesId: h.species.id, name: h.species.name, kg: h.kg, coins: h.coins };
  addCatch(state, entry);
  state.phase = 'caught';
  state.phaseT = 0;
  state.caughtPose = {
    species: h.species, kg: h.kg, coins: h.coins,
    x: 600, y: 348, len: h.species.junk ? 120 : 210 + h.kg * 42, angle: -0.55,
  };
  state.hooked = null;
  sfx.splash();
  sfx.catchJingle();
  burst(state, 600, SURFACE_Y, 60, 1.0, 1.15);
  ripple(state, 600, SURFACE_Y + 4, true);
  advanceTime(state, 14);
}

function loseFish(state, why) {
  state.hooked = null;
  state.phase = 'message';
  state.phaseT = 0;
  state.message = why;
  state.messageSub = 'Cast again — the lake is generous.';
  burst(state, state.bobber.x, SURFACE_Y, 24, 0.8, 0.9);
}

export function advanceTime(state, minutes) {
  state.minutes += minutes;
  if (state.minutes >= DAY_END && state.screen === 'play') {
    state.minutes = DAY_END;
    state.screen = 'dayend';
    state.phase = 'idle';
    state.shopOpen = false;
  }
}

// holding: whether Space / mouse is currently held (reel + charge input).
export function update(state, dt, holding) {
  if (state.paused || state.frozen) return;
  state.t += dt;
  if (state.screen === 'play') {
    advanceTime(state, dt * ((DAY_END - DAY_START) / DAY_SECONDS));
    if (state.screen !== 'play') return;
  }
  // particles + ripples always animate
  for (const p of state.particles) {
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 720 * dt;
  }
  state.particles = state.particles.filter((p) => p.t < p.life);
  for (const r of state.ripples) { r.t += dt; r.r = 6 + (r.max - 6) * Math.min(1, r.t / r.dur); }
  state.ripples = state.ripples.filter((r) => r.t < r.dur);

  if (state.screen !== 'play' || state.shopOpen) return;
  state.phaseT += dt;
  const b = state.bobber;

  switch (state.phase) {
    case 'charging': {
      state.power += state.powerDir * dt * 1.15;
      if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
      if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
      break;
    }
    case 'casting': {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += 620 * dt;
      if (b.y >= SURFACE_Y && b.vy > 0) { b.x = state.castTarget || b.x; landBobber(state); }
      break;
    }
    case 'waiting': {
      b.dip = Math.sin(state.t * 2.2) * 2.5;
      if (state.phaseT >= state.waitFor) {
        if (state.nibblesLeft > 0) { state.nibblesLeft -= 1; startNibble(state); }
        else startBite(state);
      }
      break;
    }
    case 'nibble': {
      b.dip = 7 + Math.sin(state.phaseT * 26) * 3.5;
      if (state.phaseT >= state.nibbleDur) {
        state.phase = 'waiting';
        state.phaseT = 0;
        state.waitFor = state.rng.range(0.9, 2.4);
        b.dip = 0;
      }
      break;
    }
    case 'bite': {
      b.dip = 22 + Math.sin(state.phaseT * 18) * 4;
      if (state.phaseT >= state.biteWindow) {
        state.phase = 'message';
        state.phaseT = 0;
        state.message = 'It got away…';
        state.messageSub = 'Strike the moment the bobber dives.';
        b.dip = 0;
      }
      break;
    }
    case 'hooked': {
      const h = state.hooked;
      const lineStrength = LINES[state.gear.line].strength;
      const surge = Math.max(0, Math.sin(state.t * 1.7 + h.strength * 4)) * 0.34 * h.strength;
      if (holding) {
        h.tension += dt * (0.52 + surge) / lineStrength;
        h.progress += dt * (h.tension > 0.3 && h.tension < 0.92 ? 0.16 : 0.07);
        if (state.rng.chance(0.35)) sfx.reel();
      } else {
        h.tension -= dt * 0.62;
        h.progress -= dt * 0.035;
      }
      h.tension = Math.max(0, Math.min(1.12, h.tension));
      if (h.tension >= 1) {
        h.overT += dt;
        if (h.overT > 0.55 / lineStrength) { sfx.snap(); loseFish(state, 'Line snapped!'); break; }
      } else h.overT = Math.max(0, h.overT - dt * 2);
      if (h.progress <= 0) { loseFish(state, 'It slipped the hook…'); break; }
      if (h.progress >= 1) { landFish(state); break; }
      // fish fights toward the dock as progress grows, leaping near the end
      const px = b.x + (470 - b.x) * h.progress;
      const leap = h.progress > 0.72 ? Math.abs(Math.sin(state.t * 3.4)) * 120 : 0;
      h.fishX = px + Math.sin(state.t * 2.6) * 26;
      h.fishY = SURFACE_Y + 46 - leap - h.progress * 30;
      h.angle = -0.5 + Math.sin(state.t * 3.1) * 0.35;
      if (leap > 70 && state.rng.chance(0.3)) burst(state, h.fishX, SURFACE_Y, 8, 0.7, 0.9);
      b.x = h.fishX; b.y = SURFACE_Y; b.dip = 4;
      break;
    }
    case 'caught': {
      if (state.phaseT > 2.6) { state.phase = 'idle'; state.phaseT = 0; }
      break;
    }
    case 'message': {
      if (state.phaseT > 2.0) { state.phase = 'idle'; state.phaseT = 0; }
      break;
    }
    default: break;
  }
}

export const SHOP_ROWS = [
  { kind: 'rod', idx: 0 }, { kind: 'rod', idx: 1 }, { kind: 'rod', idx: 2 },
  { kind: 'line', idx: 0 }, { kind: 'line', idx: 1 },
  { kind: 'bait', idx: 0 }, { kind: 'bait', idx: 1 }, { kind: 'bait', idx: 2 },
];

export function shopItem(kind, idx) {
  if (kind === 'rod') return RODS[idx];
  if (kind === 'line') return LINES[idx];
  return BAITS[idx];
}

export function buyOrEquip(state, kind, idx) {
  const item = shopItem(kind, idx);
  if (state.owned[kind][idx]) {
    state.gear[kind] = idx;
    sfx.click();
    return 'equipped';
  }
  if (state.coins < item.price) { sfx.denied(); return 'poor'; }
  state.coins -= item.price;
  state.owned[kind][idx] = true;
  state.gear[kind] = idx;
  sfx.buy();
  sfx.coin();
  return 'bought';
}

export function speciesOf(entry) { return speciesById(entry.speciesId); }
