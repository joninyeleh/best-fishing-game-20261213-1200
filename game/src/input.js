// input.js — keyboard and mouse, translated into game intents. The canvas
// is scaled by CSS, so pointer positions are mapped back into the fixed
// 1280x720 stage before anything else sees them.

import { W, H } from './config.js';
import { G } from './state.js';
import { ensureAudio } from './audio.js';

export const intents = {
  press: false,      // mouse down or space, this frame
  release: false,    // mouse up or space up, this frame
  held: false,       // mouse or space currently held (reeling)
  keysPressed: new Set(),
};

export function attachInput(canvas, onButton) {
  function toStage(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (W / rect.width),
      y: (event.clientY - rect.top) * (H / rect.height),
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toStage(event);
    G.mouse.x = p.x;
    G.mouse.y = p.y;
  });

  canvas.addEventListener('pointerdown', (event) => {
    ensureAudio();
    const p = toStage(event);
    G.mouse.x = p.x;
    G.mouse.y = p.y;
    G.mouse.down = true;
    // Buttons win over the lake: hud.js registers their rects every frame.
    const hit = [...G.buttons].reverse().find(
      (b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h,
    );
    if (hit) { onButton(hit.id); return; }
    intents.press = true;
    intents.held = true;
  });

  window.addEventListener('pointerup', () => {
    if (G.mouse.down) intents.release = true;
    G.mouse.down = false;
    if (!G.keys[' ']) intents.held = false;
  });

  window.addEventListener('keydown', (event) => {
    ensureAudio();
    const key = event.key.toLowerCase();
    if (key === ' ' || key.startsWith('arrow')) event.preventDefault();
    if (!event.repeat) {
      intents.keysPressed.add(key);
      if (key === ' ') { intents.press = true; intents.held = true; }
    }
    G.keys[key] = true;
  });

  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    G.keys[key] = false;
    if (key === ' ') {
      intents.release = true;
      if (!G.mouse.down) intents.held = false;
    }
  });
}

export function endFrameInput() {
  intents.press = false;
  intents.release = false;
  intents.keysPressed.clear();
}

export function pressed(key) {
  return intents.keysPressed.has(key);
}
