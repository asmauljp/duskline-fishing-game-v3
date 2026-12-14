// DUSKLINE — shared layout and tuning constants.
export const W = 1280;
export const H = 720;
export const SCENE_W = 980;
export const PANEL_X = 980;
export const PANEL_W = 300;
export const SURFACE_Y = 438;
export const DOCK_Y = 462;
export const DAY_START = 6 * 60;   // 06:00 in minutes
export const DAY_END = 20 * 60;    // 20:00
export const DAY_SECONDS = 480;    // one fishing day in real seconds

export const SPOTS = [
  { id: 'reed', name: 'Reed Shallows', key: '1', depth: 0.35, rare: 0.0 },
  { id: 'deep', name: 'Deep Pool', key: '2', depth: 0.8, rare: 0.06 },
  { id: 'rocky', name: 'Rocky Point', key: '3', depth: 0.55, rare: 0.03 },
];

export const RODS = [
  { name: 'Bamboo Rod', price: 0, power: 0.85, color: '#b98a4e' },
  { name: 'Fiberglass Rod', price: 120, power: 1.0, color: '#4e7fa8' },
  { name: 'Carbon Rod', price: 300, power: 1.18, color: '#2e3138' },
];
export const LINES = [
  { name: 'Cotton Line', price: 0, strength: 0.85 },
  { name: 'Braided Line', price: 90, strength: 1.25 },
];
export const BAITS = [
  { name: 'Worm', price: 0, rare: 0.0, color: '#c96f5a' },
  { name: 'Glow Grub', price: 40, rare: 0.05, color: '#b8e986' },
  { name: 'Royal Lure', price: 150, rare: 0.12, color: '#e8b93e' },
];

export function phaseName(minutes) {
  if (minutes < 7.5 * 60) return 'First light';
  if (minutes < 11 * 60) return 'Morning';
  if (minutes < 15.5 * 60) return 'Midday';
  if (minutes < 17.5 * 60) return 'Afternoon';
  if (minutes < 19.2 * 60) return 'Golden hour';
  if (minutes < 19.8 * 60) return 'Dusk';
  return 'Nightfall';
}

export function clockText(minutes) {
  const m = Math.max(0, Math.min(24 * 60 - 1, Math.floor(minutes)));
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  return hh + ':' + mm;
}
