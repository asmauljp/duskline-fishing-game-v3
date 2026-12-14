// Deterministic screenshot staging. Catches go through the real addCatch
// pipeline (log, counter, coins, best) from a fresh seeded state, then the
// moment is frozen so the frame is identical on every run.
import { addCatch } from './world.js';
import { speciesById } from './species.js';
import { SURFACE_Y } from './config.js';

function entry(id, kg, coins) {
  return { speciesId: id, name: speciesById(id).name, kg, coins };
}

function stageCover(state) {
  state.screen = 'play';
  state.minutes = 18 * 60 + 42;
  state.spot = 1; // Deep Pool
  state.t = 12.3;
  addCatch(state, entry('perch', 0.7, 15));
  addCatch(state, entry('trout', 1.4, 42));
  addCatch(state, entry('bass', 1.6, 51));
  addCatch(state, entry('pike', 1.1, 37));
  addCatch(state, entry('catfish', 1.3, 31));
  addCatch(state, entry('perch', 0.4, 8));
  // The koi on the line is the seventh fish of the day; its log row lands
  // when it does. Day's worth so far: 184.
  state.caught = 7;
  state.coins = 184;
  state.gear = { rod: 1, line: 1, bait: 1 };
  state.owned = { rod: [true, true, false], line: [true, true], bait: [true, true, false] };
  state.phase = 'caught';
  state.phaseT = 0.9;
  // Hero pose: head turned back toward the angler (render flips the fish),
  // mouth up-left at the end of a taut line, body arcing like a leap and
  // tail sweeping down-right into the splash. The sleeker koi carries a
  // slightly longer len so it stays dominant at thumbnail size.
  state.caughtPose = {
    species: speciesById('koi'), kg: 3.1, coins: 81,
    x: 680, y: 338, len: 410, angle: 0.44,
  };
  state.displayTension = 0.58;
  state.ripples.push({ x: 800, y: SURFACE_Y + 8, r: 130, max: 200, t: 0.7, dur: 1.6 });
}

function stageBite(state) {
  state.screen = 'play';
  state.minutes = 6 * 60 + 38;
  state.spot = 0; // Reed Shallows
  state.t = 5.1;
  addCatch(state, entry('perch', 0.5, 11));
  addCatch(state, entry('trout', 0.9, 27));
  state.phase = 'bite';
  state.phaseT = 0.22;
  state.bobber.x = 648;
  state.bobber.y = SURFACE_Y;
  state.bobber.dip = 24;
  state.displayTension = 0.34;
  state.ripples.push({ x: 648, y: SURFACE_Y + 6, r: 74, max: 150, t: 0.5, dur: 1.6 });
}

function stageShop(state) {
  state.screen = 'play';
  state.minutes = 13 * 60 + 5;
  state.spot = 2; // Rocky Point
  state.t = 8.4;
  addCatch(state, entry('bass', 1.5, 48));
  addCatch(state, entry('pike', 1.3, 44));
  addCatch(state, entry('trout', 1.1, 33));
  state.coins = 96;
  state.gear = { rod: 1, line: 0, bait: 1 };
  state.owned = { rod: [true, true, false], line: [true, false], bait: [true, true, false] };
  state.shopOpen = true;
  state.phase = 'idle';
  state.displayTension = 0.2;
}

function stageDayend(state) {
  state.screen = 'dayend';
  state.minutes = 20 * 60;
  state.spot = 1;
  state.t = 16.7;
  addCatch(state, entry('perch', 0.6, 13));
  addCatch(state, entry('perch', 0.4, 9));
  addCatch(state, entry('trout', 0.8, 24));
  addCatch(state, entry('bass', 1.2, 38));
  addCatch(state, entry('pike', 0.7, 24));
  addCatch(state, entry('catfish', 0.9, 22));
  addCatch(state, entry('trout', 0.6, 18));
  addCatch(state, entry('boot', 0.5, 2));
  addCatch(state, entry('koi', 3.1, 81));
  state.coins = 231;
  state.phase = 'idle';
  state.displayTension = 0.16;
}

const STAGES = { catch: stageCover, bite: stageBite, shop: stageShop, dayend: stageDayend };

export function stageShot(state, name) {
  const fn = STAGES[name];
  if (!fn) return false;
  fn(state);
  state.frozen = true;
  return true;
}
