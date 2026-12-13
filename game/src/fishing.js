// fishing.js — the heart of the game: aiming and casting, the visitor fish
// that nibbles before it bites (read it, don't mash), hooking inside the
// bite window, and the reel fight where tension, runs and stamina decide
// whether the fish lands, snaps the line, or spools you.

import { WATER_Y, SPOTS } from './config.js';
import { G, spot, say, rand, randRange, checkQuest } from './state.js';
import { SPECIES, JUNK, biteWeight, rollWeight, fishValue } from './species.js';
import { rod, lure, bait } from './shop.js';
import { sfx } from './audio.js';

export const ANGLER = { x: 196, feetY: 402 };
export const LINE_ENTRY_X = 372; // where the line meets the water at rest

export function rodTip() {
  // The rod bends toward the fish as tension climbs.
  const bend = G.mode === 'reeling' && G.hooked ? Math.min(1, G.hooked.tension / 100) : 0;
  const lift = G.mode === 'aim' ? Math.sin(G.time * 1.4) * 3 : 0;
  return { x: 338 + bend * 46, y: 268 + bend * 58 + lift };
}

export function aimTarget() {
  const maxReach = LINE_ENTRY_X + rod().castRange + spot().castBonus;
  const x = Math.max(452, Math.min(Math.min(1216, maxReach), G.mouse.x));
  const depthFrac = Math.max(0.05, Math.min(1, (x - 430) / 760));
  return { x, depthFrac };
}

export function depthLabel(depthFrac) {
  if (depthFrac < 0.3) return 'shallows';
  if (depthFrac < 0.6) return 'mid-water';
  return 'deep water';
}

export function changeSpot(index) {
  if (index === G.spotIndex) return;
  if (G.mode === 'reeling' || G.mode === 'casting') {
    say('Not mid-fight! Land this one first.');
    return;
  }
  G.spotIndex = index;
  G.mode = 'aim';
  G.bobber = null;
  G.visitor = null;
  say(SPOTS[index].name + ' — ' + SPOTS[index].blurb, 4);
}

export function primaryPress() {
  if (G.mode === 'aim') startCast();
  else if (G.mode === 'waiting') strike();
}

function startCast() {
  const target = aimTarget();
  const tip = rodTip();
  G.cast = {
    t: 0,
    dur: 0.55 + (target.x - tip.x) / 1400,
    fromX: tip.x, fromY: tip.y,
    targetX: target.x, depthFrac: target.depthFrac,
    x: tip.x, y: tip.y,
  };
  G.mode = 'casting';
  sfx.cast();
}

function landBobber() {
  const c = G.cast;
  G.bobber = { x: c.targetX, dip: 0, depthFrac: c.depthFrac, landedAt: G.time };
  G.cast = null;
  G.mode = 'waiting';
  splash(c.targetX, WATER_Y, 14);
  ripple(c.targetX, 1);
  sfx.plip();
  scheduleVisitor(randRange(1.2, 3.2));
}

function scheduleVisitor(delay) {
  G.visitor = null;
  G.nextVisitorAt = G.time + delay / (lure().biteSpeed * bait().scent * nightBoost());
}

function nightBoost() {
  const hour = G.minutes / 60;
  return G.gear.lantern && hour >= 19 ? 1.7 : 1;
}

function spawnVisitor() {
  const hour = G.minutes / 60;
  const depthFrac = G.bobber ? G.bobber.depthFrac : 0.4;
  const weights = SPECIES.map((sp) => biteWeight(sp, spot().id, hour, depthFrac, G.gear.lure));
  const total = weights.reduce((a, b) => a + b, 0);
  const junkChance = 0.07 + spot().snag * 0.5;
  if (total <= 0) {
    say('Nothing stirs here at this hour. Try another spot or time.', 4);
    scheduleVisitor(randRange(6, 9));
    return;
  }
  if (rand() < junkChance) {
    const junk = JUNK[Math.floor(rand() * JUNK.length)];
    G.visitor = makeVisitor(null, junk);
    return;
  }
  let roll = rand() * total;
  let chosen = SPECIES[0];
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) { chosen = SPECIES[i]; break; }
  }
  G.visitor = makeVisitor(chosen, null);
}

function makeVisitor(sp, junk) {
  const fromLeft = rand() < 0.5;
  const depthY = WATER_Y + 56 + rand() * 130;
  return {
    sp, junk,
    kg: sp ? rollWeight(sp, rand) : randRange(junk.kg[0], junk.kg[1]),
    x: fromLeft ? G.bobber.x - randRange(260, 420) : G.bobber.x + randRange(260, 420),
    y: depthY + 40,
    homeY: depthY,
    phase: 'approach',
    timer: 0,
    nibblesLeft: 1 + Math.floor(rand() * 3),
    wiggle: rand() * 10,
  };
}

function strike() {
  const v = G.visitor;
  if (!v) {
    say('Nothing there yet. Watch the bobber…');
    return;
  }
  if (v.phase === 'bite') {
    hookFish(v);
  } else if (v.phase === 'nibble' || v.phase === 'approach') {
    // Mashing scares it: the whole point of reading the nibbles.
    v.phase = 'leave';
    v.timer = 0;
    splash(G.bobber.x, WATER_Y, 8);
    say('Too soon — you spooked it. Wait for the real bite!', 3.6);
    sfx.splash(false);
  }
}

function hookFish(v) {
  const sp = v.sp;
  G.hooked = {
    sp, junk: v.junk, kg: v.kg,
    dist: Math.max(180, G.bobber.x - LINE_ENTRY_X),
    maxDist: Math.max(240, G.bobber.x - LINE_ENTRY_X + 150),
    tension: 34,
    strain: 0,
    stamina: sp ? sp.stamina : 0.25,
    maxStamina: sp ? sp.stamina : 0.25,
    phase: 'rest',
    phaseTimer: randRange(1.4, 2.6),
    jump: 0,
    wiggle: v.wiggle,
    x: G.bobber.x, y: WATER_Y + 30,
  };
  G.visitor = null;
  G.bobber = null;
  G.mode = 'reeling';
  splash(G.hooked.x, WATER_Y, 26);
  ripple(G.hooked.x, 1.6);
  G.shake = 5;
  sfx.hook();
  say(sp ? 'Hooked! Hold to reel — ease off when it runs!' : 'Hooked something heavy and un-fishy…', 3.4);
}

export function retrieve() {
  if (G.mode !== 'waiting') return;
  G.bobber = null;
  G.visitor = null;
  G.mode = 'aim';
  say('Reeled in. Cast again when ready.');
}

function landFish() {
  const h = G.hooked;
  const value = h.sp ? fishValue(h.sp, h.kg) : h.junk.coins;
  G.landed = {
    sp: h.sp, junk: h.junk, kg: h.kg, value,
    rarity: h.sp ? h.sp.rarity : 0,
    name: h.sp ? h.sp.name : h.junk.name,
    note: h.sp ? h.sp.note : h.junk.note,
    at: G.time,
  };
  G.hooked = null;
  G.mode = 'caught';
  splash(LINE_ENTRY_X + 40, WATER_Y, 34);
  G.shake = 6;
  sfx.splash(true);
  sfx.catchJingle(G.landed.rarity);
}

export function keepCatch() {
  if (G.mode !== 'caught' || !G.landed) return;
  const c = G.landed;
  G.creel.push({ speciesId: c.sp ? c.sp.id : c.junk.id, name: c.name, kg: c.kg, value: c.value, junk: !c.sp });
  G.log.push({ name: c.name, kg: c.kg, value: c.value, rarity: c.rarity, kept: true });
  G.caughtToday += 1;
  if (c.sp && (!G.bestToday || c.kg > G.bestToday.kg)) G.bestToday = { name: c.name, kg: c.kg };
  say(c.name + ' in the creel. Worth ' + c.value + ' coins at the shop.');
  finishCatch();
}

export function releaseCatch() {
  if (G.mode !== 'caught' || !G.landed) return;
  const c = G.landed;
  G.log.push({ name: c.name, kg: c.kg, value: c.value, rarity: c.rarity, kept: false });
  G.caughtToday += 1;
  G.releasedToday += 1;
  if (c.rarity >= 3) {
    G.coins += 15;
    say('Released with respect. A passing angler tips you 15 coins.');
  } else {
    say(c.name + ' slips back into the lake. Good karma.');
  }
  sfx.release();
  finishCatch();
}

function finishCatch() {
  G.landed = null;
  G.mode = 'aim';
  checkQuest();
}

function loseFish(reason) {
  const h = G.hooked;
  G.hooked = null;
  G.mode = 'aim';
  if (reason === 'snap') {
    sfx.snap();
    say('The line snapped! Ease off when the tension bar reddens.', 4);
  } else {
    sfx.splash(false);
    say('It spooled you and was gone. Reel in the rests, not the runs.', 4);
  }
  if (h) splash(h.x, WATER_Y, 18);
}

// ---- per-frame updates -------------------------------------------------

export function updateFishing(dt, held) {
  if (G.mode === 'casting' && G.cast) {
    const c = G.cast;
    c.t += dt / c.dur;
    const t = Math.min(1, c.t);
    c.x = c.fromX + (c.targetX - c.fromX) * t;
    const arc = Math.sin(t * Math.PI) * (120 + (c.targetX - c.fromX) * 0.16);
    c.y = c.fromY + (WATER_Y - c.fromY) * t - arc;
    if (c.t >= 1) landBobber();
  }

  if (G.mode === 'waiting') updateWaiting(dt);
  if (G.mode === 'reeling' && G.hooked) updateReeling(dt, held);
  updateParticles(dt);
}

function updateWaiting(dt) {
  if (!G.bobber) return;
  G.bobber.dip *= Math.pow(0.02, dt); // spring back toward the surface
  if (!G.visitor && G.time >= (G.nextVisitorAt || 0)) spawnVisitor();
  const v = G.visitor;
  if (!v) return;
  v.wiggle += dt * (v.phase === 'bite' ? 16 : 7);
  const targetX = G.bobber.x + Math.sin(G.time * 0.9) * 14;
  const targetY = v.homeY - (v.phase === 'nibble' || v.phase === 'bite' ? 26 : 0);

  if (v.phase === 'approach') {
    v.x += Math.sign(targetX - v.x) * Math.min(Math.abs(targetX - v.x), dt * 95);
    v.y += (targetY - v.y) * Math.min(1, dt * 1.6);
    if (Math.abs(targetX - v.x) < 26) { v.phase = 'nibble'; v.timer = randRange(0.7, 1.6); }
  } else if (v.phase === 'nibble') {
    v.x += (targetX - v.x) * Math.min(1, dt * 3);
    v.y += (targetY - v.y) * Math.min(1, dt * 3);
    v.timer -= dt;
    if (v.timer <= 0) {
      if (v.nibblesLeft > 0) {
        v.nibblesLeft -= 1;
        v.timer = randRange(0.8, 1.7);
        G.bobber.dip = 7;
        ripple(G.bobber.x, 0.55);
        sfx.nibble();
      } else {
        v.phase = 'bite';
        v.timer = lure().biteWindow;
        G.bobber.dip = 26;
        splash(G.bobber.x, WATER_Y, 10);
        ripple(G.bobber.x, 1.2);
        sfx.bite();
      }
    }
  } else if (v.phase === 'bite') {
    G.bobber.dip = 24 + Math.sin(G.time * 22) * 4;
    v.x += (G.bobber.x - v.x) * Math.min(1, dt * 6);
    v.timer -= dt;
    if (v.timer <= 0) {
      v.phase = 'leave';
      v.timer = 0;
      say('It stole the bait and left. The next one, read the dip.');
    }
  } else if (v.phase === 'leave') {
    v.x += (v.x < G.bobber.x ? -1 : 1) * dt * 190;
    v.y += dt * 46;
    v.timer += dt;
    if (v.timer > 1.4) scheduleVisitor(randRange(1.6, 3.6));
  }
}

function updateReeling(dt, held) {
  const h = G.hooked;
  const strength = h.sp ? h.sp.strength : 0.5;
  h.wiggle += dt * (h.phase === 'run' ? 20 : 11);
  h.phaseTimer -= dt;
  if (h.phaseTimer <= 0) {
    if (h.phase === 'rest') { h.phase = 'telegraph'; h.phaseTimer = 0.45; }
    else if (h.phase === 'telegraph') {
      h.phase = 'run';
      h.phaseTimer = randRange(0.8, 1.4) * (0.6 + strength * 0.5);
      splash(h.x, WATER_Y, 12);
    } else {
      h.phase = 'rest';
      h.phaseTimer = randRange(1.5, 2.8) / (0.5 + strength * 0.6);
    }
  }
  const running = h.phase === 'run';
  const tired = h.stamina <= 0.05;

  if (held) {
    const reelRate = 118 * rod().reelSpeed * (tired ? 1.5 : 1) * (h.tension > 88 ? 0.35 : 1);
    h.dist -= reelRate * dt;
    h.tension += dt * (13 + strength * 11) * (running ? 2.5 : 1) / rod().lineStrength;
    if (h.tension > 32 && h.tension < 86) h.stamina -= dt * 0.16;
    if (Math.random() < dt * 14) sfx.reelClick();
  } else {
    h.tension -= dt * 46;
    h.dist += dt * (running ? 88 : 17) * strength * (tired ? 0.35 : 1);
    if (h.tension < 25) h.stamina = Math.min(h.maxStamina, h.stamina + dt * 0.045);
  }
  h.tension = Math.max(0, Math.min(118, h.tension));
  h.stamina = Math.max(0, h.stamina);

  if (h.tension >= 100) {
    h.strain += dt;
    if (h.strain > 0.65) { loseFish('snap'); return; }
  } else {
    h.strain = Math.max(0, h.strain - dt * 1.6);
  }
  if (h.dist > h.maxDist + 170) { loseFish('spool'); return; }
  if (h.dist <= 52) { landFish(); return; }

  // Where the fish is drawn: near the surface, jumping when close or running.
  h.x = LINE_ENTRY_X + h.dist;
  const surfacePull = 1 - Math.min(1, h.dist / 520);
  h.y = WATER_Y + 64 - surfacePull * 52 + Math.sin(G.time * 3.1) * 7;
  if (h.jump > 0) h.jump = Math.max(0, h.jump - dt * 1.7);
  else if ((running && h.dist < 420) || h.dist < 190) {
    if (rand() < dt * 0.85) {
      h.jump = 1;
      splash(h.x, WATER_Y, 16);
      sfx.splash(false);
    }
  }
  if (rand() < dt * (running ? 9 : 2.5)) ripple(h.x, running ? 1.1 : 0.6);
}

// ---- particles and ripples ----------------------------------------------

export function splash(x, y, count) {
  for (let i = 0; i < count; i++) {
    G.particles.push({
      x: x + randRange(-8, 8), y,
      vx: randRange(-85, 85), vy: randRange(-230, -60),
      life: randRange(0.35, 0.8), maxLife: 0.8,
      r: randRange(1.4, 3.6),
    });
  }
}

export function ripple(x, scale) {
  G.ripples.push({ x, r: 6, scale, alpha: 0.55 });
  if (G.ripples.length > 40) G.ripples.shift();
}

function updateParticles(dt) {
  for (const p of G.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 640 * dt;
  }
  G.particles = G.particles.filter((p) => p.life > 0);
  for (const r of G.ripples) {
    r.r += dt * 46 * r.scale;
    r.alpha -= dt * 0.5;
  }
  G.ripples = G.ripples.filter((r) => r.alpha > 0);
}

// Background fish drifting through the scene so the water always lives.
export function seedAmbient() {
  G.ambient = [];
  for (let i = 0; i < 9; i++) {
    G.ambient.push({
      sp: SPECIES[i % SPECIES.length],
      x: randRange(430, 1240),
      y: WATER_Y + randRange(48, 205),
      dir: rand() < 0.5 ? -1 : 1,
      speed: randRange(14, 38),
      len: randRange(46, 104),
      wiggle: rand() * 10,
    });
  }
}

export function updateAmbient(dt) {
  for (const f of G.ambient) {
    f.x += f.dir * f.speed * dt;
    f.wiggle += dt * 6;
    f.y += Math.sin(G.time * 0.8 + f.wiggle) * dt * 4;
    if (f.x < 400) { f.x = 400; f.dir = 1; }
    if (f.x > 1260) { f.x = 1260; f.dir = -1; }
  }
}
