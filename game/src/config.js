// config.js — fixed numbers for the lake: canvas geometry, the day clock,
// and the four fishing spots. Everything that is a constant lives here so
// the logic files read as rules, not as arithmetic.

export const W = 1280;
export const H = 720;
export const WATER_Y = 402;      // the waterline
export const FLOOR_Y = 648;      // lake bed / top of the bottom bar
export const TOP_BAR = 54;       // HUD strip height
export const BOTTOM_BAR_Y = 648; // spot tabs + buttons strip

export const DAY_START = 5 * 60 + 30;  // 05:30, first light
export const DAY_END = 21 * 60 + 30;   // 21:30, lanterns out
export const MINUTES_PER_SECOND = 2.6; // a full day lasts about six minutes

// The four spots along the shore. Each one favours different species, depths
// and hours, so where you stand is a real decision, not a backdrop swap.
export const SPOTS = [
  {
    id: 'dock', name: 'Old Dock', key: '1',
    blurb: 'Easy casting, perch and dace all day.',
    depthBand: [0.15, 0.55], castBonus: 0, snag: 0.02,
    scenery: 'dock',
  },
  {
    id: 'reeds', name: 'Reed Beds', key: '2',
    blurb: 'Pike lurk here at dawn; snags are common.',
    depthBand: [0.2, 0.6], castBonus: -40, snag: 0.1,
    scenery: 'reeds',
  },
  {
    id: 'lilies', name: 'Lily Pads', key: '3',
    blurb: 'Koi and carp rise under the pads at midday.',
    depthBand: [0.1, 0.45], castBonus: -70, snag: 0.07,
    scenery: 'lilies',
  },
  {
    id: 'deep', name: 'The Deep Hole', key: '4',
    blurb: 'Far cast, cold water, lanternfish after dusk.',
    depthBand: [0.55, 0.95], castBonus: 60, snag: 0.03,
    scenery: 'deep',
  },
];

// Sky and water palettes keyed by hour; render-sky.js blends between them.
export const SKY_KEYS = [
  { hour: 5.5,  top: '#2c3a63', mid: '#7a5a7e', low: '#e8906f', sun: '#ffb37a', waterTop: '#3d5a78', waterDeep: '#16283e', hill: '#2e3d55', tree: '#1d2c3a' },
  { hour: 8,    top: '#5f9fd6', mid: '#a8cfe8', low: '#f6e3bb', sun: '#fff3c4', waterTop: '#4d84a8', waterDeep: '#1d4258', hill: '#5b7d6b', tree: '#33503f' },
  { hour: 13,   top: '#4a93d8', mid: '#9fd0ee', low: '#eaf6f2', sun: '#ffffff', waterTop: '#3f8fb4', waterDeep: '#17506e', hill: '#63917a', tree: '#2f5a44' },
  { hour: 17.5, top: '#5a7fc0', mid: '#c9a0b8', low: '#f7c489', sun: '#ffd9a0', waterTop: '#4a7ba0', waterDeep: '#1b3c56', hill: '#4d6a63', tree: '#2a463c' },
  { hour: 19.5, top: '#38356e', mid: '#9c5570', low: '#f28a5e', sun: '#ff9a5c', waterTop: '#3c5a80', waterDeep: '#14263e', hill: '#333f58', tree: '#1e2c3c' },
  { hour: 21.5, top: '#131c38', mid: '#26325c', low: '#4a4a74', sun: '#e8ecff', waterTop: '#24395c', waterDeep: '#0b1830', hill: '#1c2740', tree: '#111c2c' },
];

export function phaseName(minutes) {
  const h = minutes / 60;
  if (h < 7) return 'Dawn';
  if (h < 11) return 'Morning';
  if (h < 15) return 'Midday';
  if (h < 18) return 'Afternoon';
  if (h < 20) return 'Dusk';
  return 'Night';
}

export function clockText(minutes) {
  const h = Math.floor(minutes / 60);
  const m = Math.floor(minutes % 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}
