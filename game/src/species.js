// Fish species table: body plan, colours, weight range, coin value, rarity.
export const SPECIES = [
  { id: 'perch', name: 'Sun Perch', shape: 'round', body: '#f2a541', belly: '#ffe3ae', fin: '#e0762e',
    accent: '#c75b1e', minKg: 0.2, maxKg: 0.9, coinPerKg: 22, weight: 26 },
  { id: 'trout', name: 'River Trout', shape: 'slim', body: '#9db8a4', belly: '#f3e9d2', fin: '#7d9c86',
    accent: '#e58aa5', minKg: 0.4, maxKg: 1.8, coinPerKg: 30, weight: 22 },
  { id: 'catfish', name: 'Mud Catfish', shape: 'catfish', body: '#7a6248', belly: '#c9b18c', fin: '#5f4a34',
    accent: '#4c3a28', minKg: 0.8, maxKg: 3.4, coinPerKg: 24, weight: 15 },
  { id: 'pike', name: 'Glass Pike', shape: 'pike', body: '#6fae7e', belly: '#e6f2d8', fin: '#4d8a5e',
    accent: '#dcefb8', minKg: 0.6, maxKg: 2.6, coinPerKg: 34, weight: 13 },
  { id: 'bass', name: 'Ember Bass', shape: 'bass', body: '#8a9455', belly: '#efe6c4', fin: '#6b743e',
    accent: '#d97b3f', minKg: 0.7, maxKg: 3.0, coinPerKg: 32, weight: 13 },
  { id: 'koi', name: 'Moon Koi', shape: 'koi', body: '#fdf6e9', belly: '#ffffff', fin: '#f6e3c8',
    accent: '#d93a2b', minKg: 1.2, maxKg: 4.2, coinPerKg: 26, weight: 5, dusk: true },
  { id: 'carp', name: 'Golden Carp', shape: 'round', body: '#f4c542', belly: '#ffe9a3', fin: '#e09a1f',
    accent: '#b87714', minKg: 1.0, maxKg: 3.8, coinPerKg: 60, weight: 2.2, rare: true },
  { id: 'boot', name: 'Old Boot', shape: 'boot', body: '#6e5136', belly: '#8a6a48', fin: '#54402a',
    accent: '#3e2f1f', minKg: 0.5, maxKg: 0.5, coinPerKg: 2, weight: 2.4, junk: true },
  { id: 'can', name: 'Tin Can', shape: 'can', body: '#b9c2c9', belly: '#dfe6ea', fin: '#8d99a2',
    accent: '#c2543a', minKg: 0.1, maxKg: 0.1, coinPerKg: 10, weight: 2.4, junk: true },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

// Weighted roll; dusk boosts Moon Koi, bait/spot rare bonus boosts Golden Carp.
export function rollSpecies(rng, opts) {
  const { minutes, rareBonus } = opts;
  const dusk = minutes >= 17.5 * 60;
  let total = 0;
  const weights = SPECIES.map((s) => {
    let w = s.weight;
    if (s.dusk) w *= dusk ? 4.2 : 0.25;
    if (s.rare) w *= 1 + rareBonus * 14;
    total += w;
    return w;
  });
  let r = rng.next() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    r -= weights[i];
    if (r <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function rollCatch(rng, species) {
  const t = Math.pow(rng.next(), 1.35);
  const kg = Math.round((species.minKg + t * (species.maxKg - species.minKg)) * 10) / 10;
  const coins = Math.max(1, Math.round(kg * species.coinPerKg));
  return { speciesId: species.id, name: species.name, kg, coins };
}
