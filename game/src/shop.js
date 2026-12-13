// shop.js — the tackle shop: rods, lures and bait that visibly change the
// cast, the bite and the fight, plus selling the creel. Prices are tuned so
// a decent first day buys the first real upgrade.

import { G, say, creelValue, checkQuest } from './state.js';
import { sfx } from './audio.js';

export const RODS = [
  { name: 'Willow Twig', price: 0, castRange: 620, lineStrength: 1.0, reelSpeed: 1.0,
    blurb: 'Bent by the lake, forgiven by the lake.' },
  { name: 'Split-Cane Rod', price: 140, castRange: 760, lineStrength: 1.35, reelSpeed: 1.15,
    blurb: 'Farther casts, stronger line, faster reel.' },
  { name: 'Lanternwood Rod', price: 380, castRange: 900, lineStrength: 1.8, reelSpeed: 1.35,
    blurb: 'Reaches the deep hole from anywhere.' },
];

export const LURES = [
  { name: 'Bare Hook', price: 0, biteSpeed: 1.0, biteWindow: 0.85,
    blurb: 'Honest. Slow. Occasionally lucky.' },
  { name: 'Copper Spoon', price: 90, biteSpeed: 1.45, biteWindow: 1.0,
    blurb: 'Flashes like a dace; rare fish notice.' },
  { name: 'Firefly Lure', price: 260, biteSpeed: 2.0, biteWindow: 1.2,
    blurb: 'Glows at dusk. Lanternfish approve.' },
];

export const BAITS = [
  { name: 'Plain Worm', price: 0, scent: 1.0,
    blurb: 'Dug at dawn, judged by noon.' },
  { name: 'Honey Dough', price: 70, scent: 1.5,
    blurb: 'Carp and koi cannot leave it alone.' },
  { name: 'Moonpetal Paste', price: 200, scent: 2.2,
    blurb: 'Smells like the lake remembering you.' },
];

export const LANTERN_PRICE = 120;

export function rod() { return RODS[G.gear.rod]; }
export function lure() { return LURES[G.gear.lure]; }
export function bait() { return BAITS[G.gear.bait]; }

// One flat catalogue the shop panel can render and click.
export function catalogue() {
  const rows = [];
  const tiers = [
    { kind: 'rod', label: 'ROD', items: RODS, owned: G.gear.rod },
    { kind: 'lure', label: 'LURE', items: LURES, owned: G.gear.lure },
    { kind: 'bait', label: 'BAIT', items: BAITS, owned: G.gear.bait },
  ];
  for (const tier of tiers) {
    tier.items.forEach((item, i) => {
      rows.push({
        id: 'buy:' + tier.kind + ':' + i,
        label: tier.label,
        name: item.name,
        blurb: item.blurb,
        price: item.price,
        status: i < tier.owned ? 'owned' : i === tier.owned ? 'equipped' : 'for sale',
        affordable: G.coins >= item.price,
        next: i === tier.owned + 1,
      });
    });
  }
  rows.push({
    id: 'buy:lantern:0', label: 'EXTRA', name: 'Dock Lantern',
    blurb: 'Night bites come faster in its glow.',
    price: LANTERN_PRICE,
    status: G.gear.lantern ? 'equipped' : 'for sale',
    affordable: G.coins >= LANTERN_PRICE,
    next: !G.gear.lantern,
  });
  return rows;
}

export function buy(id) {
  const [, kind, indexText] = id.split(':');
  if (kind === 'lantern') {
    if (G.gear.lantern) return;
    if (G.coins < LANTERN_PRICE) { sfx.denied(); say('Not enough coins for the lantern.'); return; }
    G.coins -= LANTERN_PRICE;
    G.gear.lantern = true;
    sfx.buy();
    say('Dock Lantern lit. The night water is yours.');
    return;
  }
  const table = { rod: RODS, lure: LURES, bait: BAITS }[kind];
  const index = Number(indexText);
  if (!table || index !== G.gear[kind] + 1) return;
  const item = table[index];
  if (G.coins < item.price) { sfx.denied(); say('Not enough coins for the ' + item.name + '.'); return; }
  G.coins -= item.price;
  G.gear[kind] = index;
  sfx.buy();
  say(item.name + ' equipped. Feel the difference on the next cast.');
}

export function sellCreel() {
  const value = creelValue();
  if (value <= 0 || G.creel.length === 0) {
    sfx.denied();
    say('The creel is empty. The lake is waiting.');
    return;
  }
  G.coins += value;
  G.soldToday += value;
  const count = G.creel.length;
  G.creel = [];
  sfx.coin();
  say('Sold ' + count + (count === 1 ? ' fish' : ' fish') + ' for ' + value + ' coins.');
  checkQuest();
}
