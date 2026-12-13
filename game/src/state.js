// state.js — the single mutable game state and the small helpers that reset
// a day, keep the log, and total what the day was worth. Rendering reads
// this; fishing.js and shop.js are the only writers of consequence.

import { DAY_START, SPOTS } from './config.js';

export const G = {
  time: 0,               // seconds since load, drives all animation
  minutes: DAY_START,    // clock of the fishing day
  day: 1,
  spotIndex: 0,
  mode: 'aim',           // aim | casting | waiting | reeling | caught | dayend
  panel: 'none',         // none | shop | log | help
  paused: false,
  muted: false,
  message: '',
  messageUntil: 0,
  shake: 0,

  coins: 40,
  creel: [],             // kept fish: {speciesId, name, kg, value, junk}
  log: [],               // every catch, kept or released
  caughtToday: 0,
  releasedToday: 0,
  soldToday: 0,
  bestToday: null,       // heaviest kept fish of the day
  quest: null,

  gear: { rod: 0, lure: 0, bait: 0, lantern: false },

  cast: null,            // {x, y, vx, vy, targetX} while the bobber flies
  bobber: null,          // {x, dip, ripple} once it lands
  visitor: null,         // the fish investigating the bobber
  hooked: null,          // the fish on the line while reeling
  landed: null,          // the catch waiting on the card
  ambient: [],           // background fish silhouettes
  particles: [],
  ripples: [],
  buttons: [],           // clickable rects registered by hud.js each frame
  mouse: { x: 760, y: 300, down: false },
  keys: {},
  shot: null,            // screenshot/demo state name, when ?shot= is present
};

export function spot() {
  return SPOTS[G.spotIndex];
}

export function say(text, seconds = 3.2) {
  G.message = text;
  G.messageUntil = G.time + seconds;
}

export function creelValue() {
  return G.creel.reduce((sum, f) => sum + f.value, 0);
}

export function dayWorth() {
  return G.soldToday + creelValue();
}

const QUESTS = [
  { id: 'three', text: 'Land 3 fish before lanterns-out', goal: 3, reward: 60, kind: 'land' },
  { id: 'heavy', text: 'Keep a fish over 2 kg', goal: 2, reward: 80, kind: 'heavy' },
  { id: 'kind', text: 'Release 2 fish back to the lake', goal: 2, reward: 50, kind: 'release' },
  { id: 'rich', text: 'Make the day worth 150 coins', goal: 150, reward: 90, kind: 'worth' },
  { id: 'rare', text: 'Land a ★★★ fish or better', goal: 3, reward: 110, kind: 'rare' },
];

export function newQuest() {
  const q = QUESTS[(G.day - 1) % QUESTS.length];
  G.quest = { ...q, progress: 0, done: false };
}

export function questProgress() {
  if (!G.quest) return 0;
  switch (G.quest.kind) {
    case 'land': return G.caughtToday;
    case 'release': return G.releasedToday;
    case 'worth': return dayWorth();
    case 'heavy': return G.bestToday ? G.bestToday.kg : 0;
    case 'rare': return G.log.reduce((m, f) => Math.max(m, f.rarity || 0), 0);
    default: return 0;
  }
}

export function checkQuest() {
  if (!G.quest || G.quest.done) return;
  if (questProgress() >= G.quest.goal) {
    G.quest.done = true;
    G.coins += G.quest.reward;
    say('Quest complete: +' + G.quest.reward + ' coins!', 4.5);
  }
}

export function resetDay() {
  G.minutes = DAY_START;
  G.mode = 'aim';
  G.panel = 'none';
  G.cast = null;
  G.bobber = null;
  G.visitor = null;
  G.hooked = null;
  G.landed = null;
  G.caughtToday = 0;
  G.releasedToday = 0;
  G.soldToday = 0;
  G.bestToday = null;
  G.log = [];
  newQuest();
}

// Deterministic random for screenshot states; ordinary play uses Math.random.
let seed = 1;
export function setSeed(n) { seed = n >>> 0 || 1; }
export function rand() {
  if (!G.shot) return Math.random();
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}
export function randRange(lo, hi) { return lo + rand() * (hi - lo); }
export function pick(list) { return list[Math.floor(rand() * list.length)]; }
