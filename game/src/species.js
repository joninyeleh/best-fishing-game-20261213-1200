// species.js — the lake's cast of characters. Each species carries its own
// silhouette (body depth, tail shape), colours, pattern, favourite spots and
// hours, fight strength and market value, so a fish looks and behaves like
// itself from the first shadow under the bobber to the catch card.

export const SPECIES = [
  {
    id: 'sunperch', name: 'Sunperch', rarity: 1,
    body: '#e8a13c', belly: '#f7d98b', fin: '#c96f2e', pattern: 'bars', patternColor: '#8a4d1d',
    depth: 0.52, tail: 'round', snout: 0.5,
    kg: [0.2, 1.1], coinsPerKg: 26, strength: 0.55, stamina: 0.5,
    spots: ['dock', 'lilies', 'reeds'], hours: [6, 19], depthBand: [0.1, 0.45],
    note: 'Bold at breakfast, gone by supper.',
  },
  {
    id: 'silverdace', name: 'Silver Dace', rarity: 1,
    body: '#b9cdd6', belly: '#eef6f8', fin: '#7fa3b5', pattern: 'plain', patternColor: '#7fa3b5',
    depth: 0.34, tail: 'fork', snout: 0.62,
    kg: [0.1, 0.6], coinsPerKg: 30, strength: 0.45, stamina: 0.4,
    spots: ['dock', 'reeds'], hours: [5.5, 21], depthBand: [0.08, 0.4],
    note: 'A flash of tin in the shallows.',
  },
  {
    id: 'reedpike', name: 'Reed Pike', rarity: 2,
    body: '#5d7d43', belly: '#d8e2b8', fin: '#405c2e', pattern: 'spots', patternColor: '#e6eec9',
    depth: 0.3, tail: 'fork', snout: 0.85,
    kg: [0.8, 3.4], coinsPerKg: 34, strength: 1.15, stamina: 0.8,
    spots: ['reeds'], hours: [5.5, 10], depthBand: [0.2, 0.55],
    note: 'All teeth and patience. Dawn only.',
  },
  {
    id: 'ambertrout', name: 'Amber Trout', rarity: 2,
    body: '#c98a4b', belly: '#f2ddba', fin: '#9c5f30', pattern: 'spots', patternColor: '#5e3a1e',
    depth: 0.4, tail: 'square', snout: 0.6,
    kg: [0.5, 2.2], coinsPerKg: 48, strength: 1.0, stamina: 0.95,
    spots: ['deep', 'dock'], hours: [6, 12], depthBand: [0.35, 0.75],
    note: 'Runs like a rumour, jumps like a spark.',
  },
  {
    id: 'moonkoi', name: 'Moon Koi', rarity: 3,
    body: '#f2ead8', belly: '#fffaf0', fin: '#e0c9a8', pattern: 'patches', patternColor: '#d96b4a',
    depth: 0.46, tail: 'veil', snout: 0.45,
    kg: [0.7, 2.8], coinsPerKg: 72, strength: 0.8, stamina: 1.1,
    spots: ['lilies'], hours: [10, 17], depthBand: [0.1, 0.4],
    note: 'The pads part for her at noon.',
  },
  {
    id: 'embercarp', name: 'Ember Carp', rarity: 2,
    body: '#a85a34', belly: '#e8b98a', fin: '#7e3f22', pattern: 'scales', patternColor: '#7e3f22',
    depth: 0.5, tail: 'round', snout: 0.42,
    kg: [1.0, 4.5], coinsPerKg: 30, strength: 1.3, stamina: 1.4,
    spots: ['lilies', 'dock'], hours: [9, 20], depthBand: [0.3, 0.7],
    note: 'Heavy as a wet log, twice as stubborn.',
  },
  {
    id: 'velvetcat', name: 'Velvet Catfish', rarity: 3,
    body: '#4a4a63', belly: '#9a97b5', fin: '#34344a', pattern: 'plain', patternColor: '#34344a',
    depth: 0.44, tail: 'round', snout: 0.55, whiskers: true,
    kg: [1.2, 5.0], coinsPerKg: 44, strength: 1.45, stamina: 1.5,
    spots: ['deep', 'reeds'], hours: [17, 21.5], depthBand: [0.55, 0.95],
    note: 'Whiskers first, questions later.',
  },
  {
    id: 'glasseel', name: 'Glass Eel', rarity: 3,
    body: '#a8d8d2', belly: '#e2f4f0', fin: '#6fb3ab', pattern: 'plain', patternColor: '#6fb3ab',
    depth: 0.2, tail: 'ribbon', snout: 0.7, translucent: true,
    kg: [0.3, 1.4], coinsPerKg: 85, strength: 0.9, stamina: 0.9,
    spots: ['deep'], hours: [18, 21.5], depthBand: [0.5, 0.9],
    note: 'You see the lake through her.',
  },
  {
    id: 'lanternfish', name: 'King Lanternfish', rarity: 4,
    body: '#2e4a6b', belly: '#7fa8c9', fin: '#1d3350', pattern: 'glowdots', patternColor: '#ffd97a',
    depth: 0.48, tail: 'veil', snout: 0.58, lantern: true,
    kg: [1.5, 4.2], coinsPerKg: 130, strength: 1.7, stamina: 1.7,
    spots: ['deep'], hours: [19, 21.5], depthBand: [0.6, 0.95],
    note: 'Carries his own evening with him.',
  },
];

export const JUNK = [
  { id: 'boot', name: 'Old Boot', kg: [0.4, 0.9], coins: 0, note: 'Left foot. Size nine. Still damp.' },
  { id: 'tin', name: 'Rusted Tin', kg: [0.1, 0.3], coins: 1, note: 'Once held beans. Now holds lake.' },
  { id: 'driftwood', name: 'Driftwood', kg: [0.5, 1.6], coins: 2, note: 'The shop buys it for carving.' },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || null;
}

// How likely a species is to bite at this spot, hour and cast depth.
// Zero when the spot or hour is wrong: that is what makes moving matter.
export function biteWeight(sp, spotId, hour, depthFrac, lureTier) {
  if (!sp.spots.includes(spotId)) return 0;
  if (hour < sp.hours[0] || hour > sp.hours[1]) return 0;
  const [lo, hi] = sp.depthBand;
  const depthFit = depthFrac >= lo && depthFrac <= hi ? 1 : 0.25;
  const rarityBase = [0, 10, 5.5, 2.6, 1.1][sp.rarity];
  const lureBoost = 1 + lureTier * 0.35 * (sp.rarity - 1);
  return rarityBase * depthFit * lureBoost;
}

export function rollWeight(sp, rand) {
  const [lo, hi] = sp.kg;
  // Skew toward small fish; the monsters stay memorable.
  const t = Math.pow(rand(), 1.6);
  return lo + (hi - lo) * t;
}

export function fishValue(sp, kg) {
  return Math.max(2, Math.round(sp.coinsPerKg * kg));
}

export function rarityStars(rarity) {
  return '★'.repeat(rarity) + '☆'.repeat(4 - rarity);
}
