// main.js — boots Lantern Tide, owns the frame loop and the clock, and
// routes keyboard, mouse and button intents to fishing.js and shop.js.

import { DAY_END, MINUTES_PER_SECOND } from './config.js';
import { G, say, resetDay, newQuest } from './state.js';
import { attachInput, intents, endFrameInput, pressed } from './input.js';
import {
  primaryPress, retrieve, keepCatch, releaseCatch, changeSpot,
  updateFishing, seedAmbient, updateAmbient,
} from './fishing.js';
import { buy, sellCreel } from './shop.js';
import { drawScene } from './render.js';
import { drawHud } from './hud.js';
import { applyShot, pinShot } from './demo.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  applyShot(shot);
} else {
  newQuest();
  seedAmbient();
  say('Dawn on the lake. Aim with the mouse, click to cast. H for help.', 5.5);
}

function onButton(id) {
  if (id.startsWith('spot:')) changeSpot(Number(id.slice(5)));
  else if (id.startsWith('panel:')) {
    const panel = id.slice(6);
    G.panel = G.panel === panel ? 'none' : panel;
  } else if (id.startsWith('buy:')) buy(id);
  else if (id === 'sell') sellCreel();
  else if (id === 'keep') keepCatch();
  else if (id === 'release') releaseCatch();
  else if (id === 'mute') { G.muted = !G.muted; say(G.muted ? 'Sound off.' : 'Sound on.'); }
  else if (id === 'nextday') nextDay();
}

attachInput(canvas, onButton);

function nextDay() {
  G.day += 1;
  resetDay();
  say('Day ' + G.day + '. The lake kept your gear and your purse.', 4.5);
}

function handleKeys() {
  for (const key of ['1', '2', '3', '4']) {
    if (pressed(key)) changeSpot(Number(key) - 1);
  }
  if (pressed('b')) G.panel = G.panel === 'shop' ? 'none' : 'shop';
  if (pressed('l')) G.panel = G.panel === 'log' ? 'none' : 'log';
  if (pressed('h')) G.panel = G.panel === 'help' ? 'none' : 'help';
  if (pressed('escape')) G.panel = 'none';
  if (pressed('m')) { G.muted = !G.muted; say(G.muted ? 'Sound off.' : 'Sound on.'); }
  if (pressed('p')) G.paused = !G.paused;
  if (pressed('x')) retrieve();
  if (pressed('k')) keepCatch();
  if (pressed('r')) releaseCatch();
  if (pressed('enter') && G.mode === 'dayend') nextDay();
  if (intents.press && !G.paused && G.panel === 'none') primaryPress();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  G.time += dt;
  G.shake = Math.max(0, G.shake - dt * 22);

  if (!G.paused) {
    handleKeys();
    if (!G.shot && G.mode !== 'dayend') {
      G.minutes += dt * MINUTES_PER_SECOND;
      if (G.minutes >= DAY_END) {
        G.minutes = DAY_END;
        G.mode = 'dayend';
        G.panel = 'none';
        G.hooked = null;
        G.visitor = null;
        G.bobber = null;
      }
    }
    updateFishing(dt, intents.held);
    updateAmbient(dt);
    pinShot();
  }

  drawScene(ctx);
  drawHud(ctx);
  endFrameInput();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
