// demo.js — deterministic screenshot states (?shot=cover|shop|catch|bite).
// Each one assembles a real mid-game moment from the game's own state —
// same fish, same panels, same fight — so the screenshots are honest
// renders of play, just dealt a good hand. pinShot() re-asserts the moment
// every frame so the capture is stable.

import { WATER_Y } from './config.js';
import { G, setSeed, newQuest } from './state.js';
import { speciesById } from './species.js';
import { seedAmbient } from './fishing.js';

function stockTheDay() {
  G.coins = 342;
  G.day = 3;
  G.gear = { rod: 1, lure: 1, bait: 1, lantern: true };
  G.creel = [
    { speciesId: 'ambertrout', name: 'Amber Trout', kg: 1.8, value: 86, junk: false },
    { speciesId: 'sunperch', name: 'Sunperch', kg: 0.9, value: 23, junk: false },
    { speciesId: 'embercarp', name: 'Ember Carp', kg: 3.1, value: 93, junk: false },
    { speciesId: 'silverdace', name: 'Silver Dace', kg: 0.5, value: 15, junk: false },
  ];
  G.log = [
    { name: 'Silver Dace', kg: 0.4, value: 12, rarity: 1, kept: false },
    { name: 'Sunperch', kg: 0.9, value: 23, rarity: 1, kept: true },
    { name: 'Amber Trout', kg: 1.8, value: 86, rarity: 2, kept: true },
    { name: 'Moon Koi', kg: 2.2, value: 158, rarity: 3, kept: false },
    { name: 'Ember Carp', kg: 3.1, value: 93, rarity: 2, kept: true },
    { name: 'Silver Dace', kg: 0.5, value: 15, rarity: 1, kept: true },
    { name: 'Velvet Catfish', kg: 2.6, value: 114, rarity: 3, kept: false },
  ];
  G.caughtToday = 7;
  G.releasedToday = 3;
  G.soldToday = 128;
  G.bestToday = { name: 'Ember Carp', kg: 3.1 };
  newQuest();
}

export function applyShot(name) {
  G.shot = name;
  setSeed(20261213);
  stockTheDay();
  seedAmbient();
  if (name === 'cover') {
    // Dusk at the deep hole: the King Lanternfish is on, mid-jump, the log
    // panel open showing what the day was worth.
    G.minutes = 19 * 60 + 8;
    G.spotIndex = 3;
    G.panel = 'log';
    G.mode = 'reeling';
    G.hooked = {
      sp: speciesById('lanternfish'), junk: null, kg: 3.4,
      dist: 268, maxDist: 560, tension: 67, strain: 0,
      stamina: 0.9, maxStamina: 1.7, phase: 'run', phaseTimer: 9,
      jump: 0.52, wiggle: 2.2, x: 640, y: WATER_Y + 18,
    };
    G.message = '';
  } else if (name === 'shop') {
    G.minutes = 12 * 60 + 40;
    G.spotIndex = 2;
    G.panel = 'shop';
    G.mode = 'aim';
    G.mouse.x = 740;
    G.mouse.y = 300;
    G.message = '';
  } else if (name === 'catch') {
    G.minutes = 11 * 60 + 15;
    G.spotIndex = 2;
    G.panel = 'none';
    G.mode = 'caught';
    const koi = speciesById('moonkoi');
    G.landed = {
      sp: koi, junk: null, kg: 2.24, value: 161, rarity: 3,
      name: koi.name, note: koi.note, at: -10,
    };
    G.message = '';
  } else if (name === 'bite') {
    G.minutes = 18 * 60 + 52;
    G.spotIndex = 1;
    G.panel = 'none';
    G.mode = 'waiting';
    G.bobber = { x: 806, dip: 25, depthFrac: 0.5, landedAt: 0 };
    G.visitor = {
      sp: speciesById('velvetcat'), junk: null, kg: 2.9,
      x: 812, y: WATER_Y + 52, homeY: WATER_Y + 78,
      phase: 'bite', timer: 9, nibblesLeft: 0, wiggle: 4.1,
    };
    G.message = '';
  }
}

// Hold the staged moment still while water, clouds and fireflies animate.
export function pinShot() {
  if (!G.shot) return;
  if (G.shot === 'cover' && G.hooked) {
    G.hooked.dist = 268;
    G.hooked.tension = 67;
    G.hooked.jump = 0.52;
    G.hooked.x = 640;
    G.hooked.y = WATER_Y + 18;
    G.hooked.phase = 'run';
    G.hooked.wiggle = 2.2 + Math.sin(G.time * 3) * 0.6;
  }
  if (G.shot === 'bite' && G.visitor && G.bobber) {
    G.visitor.phase = 'bite';
    G.visitor.timer = 9;
    G.visitor.x = 812;
    G.visitor.y = WATER_Y + 52;
    G.bobber.dip = 25;
  }
  if (G.shot === 'catch' && G.landed) G.landed.at = G.time - 10;
}
