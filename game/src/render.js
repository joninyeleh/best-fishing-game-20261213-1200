// render.js — paints the lake: time-of-day sky, layered hills and pines,
// living water with sun-glitter and ripples, spot scenery (dock, reeds,
// lily pads, deep-hole buoy), the angler, rod, line, bobber and fish.

import { W, H, WATER_Y, FLOOR_Y, SKY_KEYS, SPOTS } from './config.js';
import { G, spot } from './state.js';
import { drawFish, drawJunk } from './fish-art.js';
import { rodTip, aimTarget, depthLabel, ANGLER, LINE_ENTRY_X } from './fishing.js';

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function blend(a, b, t) {
  const ca = hexRgb(a);
  const cb = hexRgb(b);
  return 'rgb(' + ca.map((v, i) => Math.round(v + (cb[i] - v) * t)).join(',') + ')';
}

export function palette() {
  const hour = G.minutes / 60;
  let lo = SKY_KEYS[0];
  let hi = SKY_KEYS[SKY_KEYS.length - 1];
  for (let i = 0; i < SKY_KEYS.length - 1; i++) {
    if (hour >= SKY_KEYS[i].hour && hour <= SKY_KEYS[i + 1].hour) {
      lo = SKY_KEYS[i];
      hi = SKY_KEYS[i + 1];
      break;
    }
  }
  const span = Math.max(0.001, hi.hour - lo.hour);
  const t = Math.max(0, Math.min(1, (hour - lo.hour) / span));
  const out = {};
  for (const key of Object.keys(lo)) {
    if (key !== 'hour') out[key] = blend(lo[key], hi[key], t);
  }
  out.hour = hour;
  return out;
}

export function drawScene(ctx) {
  const pal = palette();
  ctx.save();
  if (G.shake > 0) {
    ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
  }
  drawSky(ctx, pal);
  drawHills(ctx, pal);
  drawWater(ctx, pal);
  drawUnderwater(ctx, pal);
  drawScenery(ctx, pal);
  drawAnglerAndLine(ctx, pal);
  drawParticles(ctx);
  ctx.restore();
}

function drawSky(ctx, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, pal.top);
  grad.addColorStop(0.55, pal.mid);
  grad.addColorStop(1, pal.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y);

  // Stars fade in as the day ends.
  const starAlpha = Math.max(0, (pal.hour - 19.4) / 2);
  if (starAlpha > 0) {
    ctx.fillStyle = 'rgba(255,255,255,' + (0.85 * Math.min(1, starAlpha)).toFixed(2) + ')';
    for (let i = 0; i < 90; i++) {
      const sx = (i * 173) % W;
      const sy = (i * 97) % 260 + 58;
      const tw = 0.6 + 0.4 * Math.sin(G.time * 2 + i);
      ctx.globalAlpha = tw;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // Sun arcs across; after 19:30 it hands over to the moon.
  const dayT = Math.max(0, Math.min(1, (pal.hour - 5.5) / 14.5));
  const sunX = 180 + dayT * 920;
  const sunY = WATER_Y - 30 - Math.sin(dayT * Math.PI) * 255;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  glow.addColorStop(0, pal.sun);
  glow.addColorStop(0.25, 'rgba(255,220,170,0.35)');
  glow.addColorStop(1, 'rgba(255,220,170,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, pal.hour > 19.6 ? 21 : 27, 0, Math.PI * 2);
  ctx.fill();
  if (pal.hour > 19.6) { // crescent shadow
    ctx.fillStyle = pal.top;
    ctx.beginPath();
    ctx.arc(sunX + 11, sunY - 6, 18, 0, Math.PI * 2);
    ctx.fill();
  }
  G.sunX = sunX;

  // Drifting clouds, lit from below by the low sun.
  ctx.fillStyle = 'rgba(255,255,255,0.32)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 331 + G.time * (4 + i)) % (W + 320)) - 160;
    const cy = 92 + (i % 3) * 46;
    const s = 0.7 + (i % 3) * 0.28;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44 * s, cy + 5, 52 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 48 * s, cy + 6, 46 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant birds at dawn and dusk.
  if (pal.hour < 9 || pal.hour > 17.5) {
    ctx.strokeStyle = 'rgba(30,36,52,0.65)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const bx = ((i * 211 + G.time * 26) % (W + 120)) - 60;
      const by = 120 + i * 22 + Math.sin(G.time * 2 + i * 2) * 5;
      const flap = Math.sin(G.time * 7 + i * 1.7) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 9, by + flap);
      ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - 4, bx + 9, by + flap);
      ctx.stroke();
    }
  }
}

function hillPath(ctx, baseY, amp, seed) {
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 32) {
    const y = baseY - Math.abs(Math.sin(x * 0.004 + seed)) * amp - Math.sin(x * 0.011 + seed * 2) * amp * 0.3;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
}

function drawHills(ctx, pal) {
  ctx.fillStyle = pal.hill;
  ctx.globalAlpha = 0.55;
  hillPath(ctx, WATER_Y - 96, 120, 1.7);
  ctx.fill();
  ctx.globalAlpha = 0.85;
  hillPath(ctx, WATER_Y - 44, 78, 4.2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Pine treeline along the far shore.
  ctx.fillStyle = pal.tree;
  for (let i = 0; i < 46; i++) {
    const x = i * 29 + ((i * 53) % 13);
    const baseY = WATER_Y - 6 - Math.abs(Math.sin(x * 0.004 + 4.2)) * 40;
    const th = 34 + ((i * 37) % 30);
    ctx.beginPath();
    ctx.moveTo(x, baseY - th);
    ctx.lineTo(x - th * 0.3, baseY);
    ctx.lineTo(x + th * 0.3, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x - 2, baseY - 4, 4, 8);
  }
  // Mist band hugging the water at the day's edges.
  const mist = Math.max(0, 1 - Math.abs(pal.hour - 6.4) / 1.6) + Math.max(0, 1 - Math.abs(pal.hour - 20) / 1.4);
  if (mist > 0.05) {
    ctx.fillStyle = 'rgba(240,240,248,' + (0.16 * Math.min(1, mist)).toFixed(2) + ')';
    for (let i = 0; i < 4; i++) {
      const mx = ((i * 420 + G.time * 9) % (W + 420)) - 210;
      ctx.beginPath();
      ctx.ellipse(mx, WATER_Y - 16 - i * 9, 240, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawWater(ctx, pal) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, FLOOR_Y);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(0.35, pal.waterTop);
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, FLOOR_Y - WATER_Y);

  // Sky reflection sheen at the surface.
  const sheen = ctx.createLinearGradient(0, WATER_Y, 0, WATER_Y + 64);
  sheen.addColorStop(0, 'rgba(255,255,255,0.34)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, WATER_Y, W, 64);

  // Sun glitter path.
  const sunX = G.sunX || 800;
  for (let i = 0; i < 70; i++) {
    const row = i % 14;
    const y = WATER_Y + 8 + row * 15;
    const spread = 26 + row * 15;
    const x = sunX + Math.sin(i * 12.9898) * spread + Math.sin(G.time * 2.2 + i * 1.7) * 9;
    const w = 12 + row * 3.2;
    ctx.fillStyle = 'rgba(255,236,190,' + (0.5 - row * 0.03).toFixed(2) + ')';
    ctx.fillRect(x - w / 2, y, w, 2.4);
  }

  // Gentle moving wavelets across the whole lake.
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 7; row++) {
    const y = WATER_Y + 16 + row * 32;
    ctx.beginPath();
    for (let x = 380; x <= W; x += 26) {
      const yy = y + Math.sin(x * 0.03 + G.time * 1.8 + row * 1.9) * 2.2;
      if (x === 380) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // Player ripples.
  for (const r of G.ripples) {
    ctx.strokeStyle = 'rgba(255,255,255,' + Math.max(0, r.alpha).toFixed(2) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, WATER_Y + 3, r.r, r.r * 0.24, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(r.x, WATER_Y + 3, r.r * 0.62, r.r * 0.15, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Light rays slanting into the depths by day.
  if (pal.hour > 7.5 && pal.hour < 18.5) {
    ctx.fillStyle = 'rgba(255,250,220,0.05)';
    for (let i = 0; i < 5; i++) {
      const x = 520 + i * 170 + Math.sin(G.time * 0.4 + i) * 16;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y);
      ctx.lineTo(x + 46, WATER_Y);
      ctx.lineTo(x + 150, FLOOR_Y);
      ctx.lineTo(x + 60, FLOOR_Y);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawUnderwater(ctx, pal) {
  // Lake bed: sand, rocks, weed.
  ctx.fillStyle = 'rgba(24,36,44,0.55)';
  ctx.beginPath();
  ctx.moveTo(360, FLOOR_Y);
  for (let x = 360; x <= W; x += 40) {
    ctx.lineTo(x, FLOOR_Y - 12 - Math.abs(Math.sin(x * 0.008 + 2)) * 26);
  }
  ctx.lineTo(W, FLOOR_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(46,84,66,0.7)';
  for (let i = 0; i < 26; i++) {
    const x = 420 + i * 34 + ((i * 41) % 17);
    const sway = Math.sin(G.time * 1.3 + i * 1.4) * 7;
    const hgt = 30 + ((i * 29) % 44);
    ctx.beginPath();
    ctx.moveTo(x - 3, FLOOR_Y);
    ctx.quadraticCurveTo(x + sway, FLOOR_Y - hgt * 0.6, x + sway * 1.5, FLOOR_Y - hgt);
    ctx.quadraticCurveTo(x + 4 + sway, FLOOR_Y - hgt * 0.5, x + 3, FLOOR_Y);
    ctx.fill();
  }

  // Ambient fish: silhouettes with a hint of their colours.
  for (const f of G.ambient) {
    drawFish(ctx, f.sp, f.x, f.y, f.len, f.dir, { wiggle: f.wiggle, alpha: 0.5 });
  }

  // The visitor investigating the bobber reads clearly: full colour, and a
  // thought-bubble of dots while it nibbles, a bold ! on the bite.
  const v = G.visitor;
  if (v && G.mode === 'waiting') {
    const dir = G.bobber && v.x > G.bobber.x ? -1 : 1;
    if (v.sp) {
      const len = 74 + v.kg * 26;
      drawFish(ctx, v.sp, v.x, v.y, len, dir, { wiggle: v.wiggle });
    } else {
      drawJunk(ctx, v.junk.id, v.x, v.y, 54, v.wiggle);
    }
    if (v.phase === 'nibble' && G.bobber) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.font = 'bold 26px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('· · ·', G.bobber.x, WATER_Y - 34 + Math.sin(G.time * 6) * 2);
    }
    if (v.phase === 'bite' && G.bobber) {
      const pulse = 1 + Math.sin(G.time * 18) * 0.14;
      ctx.save();
      ctx.translate(G.bobber.x, WATER_Y - 52);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#ffcf4d';
      ctx.strokeStyle = '#7a4a12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#5e3608';
      ctx.font = 'bold 28px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, 2);
      ctx.restore();
      ctx.textBaseline = 'alphabetic';
    }
  }

  // The hooked fish: full colour, thrashing, jumping clear when it can.
  const h = G.hooked;
  if (h && G.mode === 'reeling') {
    const jumpArc = h.jump > 0 ? Math.sin((1 - h.jump) * Math.PI) : 0;
    const y = h.y - jumpArc * 92;
    const len = h.sp ? 92 + h.kg * 30 : 64;
    const angle = jumpArc > 0 ? -0.5 + (1 - h.jump) * 1.0 : Math.sin(G.time * 9) * 0.09;
    if (h.sp) drawFish(ctx, h.sp, h.x, y, len, -1, { wiggle: h.wiggle, angle });
    else drawJunk(ctx, h.junk.id, h.x, y, len, h.wiggle);
    h.drawX = h.x - len * 0.42;
    h.drawY = y - 6;
    if (h.phase === 'telegraph') {
      ctx.fillStyle = 'rgba(255,120,90,0.95)';
      ctx.font = 'bold 17px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('about to run!', h.x, Math.max(WATER_Y - 66, y - 58));
    }
  }
}

function drawScenery(ctx, pal) {
  const kind = spot().scenery;
  // Near shore bank the angler stands on.
  ctx.fillStyle = pal.tree;
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, WATER_Y - 26);
  ctx.quadraticCurveTo(190, WATER_Y - 14, 386, WATER_Y + 26);
  ctx.lineTo(386, H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.beginPath();
  ctx.ellipse(150, WATER_Y - 8, 190, 15, 0.04, 0, Math.PI * 2);
  ctx.fill();

  // A pine framing the left edge and the tackle crate + lantern post.
  drawPine(ctx, 44, WATER_Y - 18, 215, pal.tree);
  drawPine(ctx, 96, WATER_Y - 14, 150, pal.tree);
  ctx.fillStyle = '#6d4c2f';
  ctx.fillRect(96, WATER_Y - 38, 52, 34);
  ctx.strokeStyle = '#4e3520';
  ctx.lineWidth = 2;
  ctx.strokeRect(96, WATER_Y - 38, 52, 34);
  ctx.beginPath();
  ctx.moveTo(96, WATER_Y - 21);
  ctx.lineTo(148, WATER_Y - 21);
  ctx.stroke();

  if (G.gear.lantern || pal.hour > 18.8) {
    drawLanternPost(ctx, 286, WATER_Y - 4, pal.hour > 18.2);
  }

  if (kind === 'dock') drawDock(ctx);
  if (kind === 'reeds') drawReeds(ctx, pal);
  if (kind === 'lilies') drawLilies(ctx);
  if (kind === 'deep') drawBuoy(ctx);
  if (kind !== 'dock') drawDock(ctx, true); // a short jetty at every spot
}

function drawPine(ctx, x, baseY, height, color) {
  ctx.fillStyle = '#4a3626';
  ctx.fillRect(x - 4, baseY - height * 0.22, 8, height * 0.22);
  ctx.fillStyle = color;
  for (let i = 0; i < 4; i++) {
    const w = height * (0.42 - i * 0.085);
    const y = baseY - height * (0.16 + i * 0.2);
    ctx.beginPath();
    ctx.moveTo(x, y - height * 0.3);
    ctx.lineTo(x - w / 2, y);
    ctx.lineTo(x + w / 2, y);
    ctx.closePath();
    ctx.fill();
  }
}

function drawLanternPost(ctx, x, baseY, lit) {
  ctx.fillStyle = '#4e3a26';
  ctx.fillRect(x - 3, baseY - 104, 6, 104);
  ctx.fillRect(x - 3, baseY - 104, 30, 5);
  const lx = x + 24;
  const ly = baseY - 84;
  if (lit) {
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 120);
    glow.addColorStop(0, 'rgba(255,205,110,0.75)');
    glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 120, ly - 120, 240, 240);
    // Fireflies around the glow.
    ctx.fillStyle = 'rgba(255,230,150,0.9)';
    for (let i = 0; i < 7; i++) {
      const fx = lx + Math.sin(G.time * 0.9 + i * 2.4) * (36 + i * 9);
      const fy = ly + Math.cos(G.time * 1.2 + i * 1.8) * 30;
      ctx.beginPath();
      ctx.arc(fx, fy, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#2c2c34';
  ctx.fillRect(lx - 8, ly - 13, 16, 24);
  ctx.fillStyle = lit ? '#ffd97a' : '#8a93a5';
  ctx.fillRect(lx - 5, ly - 9, 10, 16);
}

function drawDock(ctx, short = false) {
  const endX = short ? 330 : 392;
  ctx.fillStyle = '#7a5a38';
  for (let x = 120; x < endX; x += 34) {
    ctx.fillRect(x, WATER_Y - 12, 31, 9);
  }
  ctx.fillStyle = '#5d4329';
  ctx.fillRect(120, WATER_Y - 4, endX - 120, 6);
  for (const px of [150, 250, endX - 22]) {
    ctx.fillRect(px, WATER_Y - 2, 10, 74);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(px, WATER_Y + 8, 10, 3);
    ctx.fillStyle = '#5d4329';
  }
  // Coiled spare rope and a bucket on the boards.
  ctx.strokeStyle = '#c9b18a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(318, WATER_Y - 15, 15, 5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#7d8a96';
  ctx.beginPath();
  ctx.moveTo(238, WATER_Y - 34);
  ctx.lineTo(264, WATER_Y - 34);
  ctx.lineTo(260, WATER_Y - 12);
  ctx.lineTo(242, WATER_Y - 12);
  ctx.closePath();
  ctx.fill();
}

function drawReeds(ctx, pal) {
  for (let i = 0; i < 34; i++) {
    const x = 430 + i * 24 + ((i * 37) % 15);
    if (i % 5 === 3) continue; // gaps to cast through
    const hgt = 66 + ((i * 43) % 58);
    const sway = Math.sin(G.time * 1.5 + i * 0.9) * 6;
    ctx.strokeStyle = i % 3 ? '#4d7050' : '#62875a';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y + 26);
    ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y - hgt * 0.55, x + sway, WATER_Y - hgt);
    ctx.stroke();
    if (i % 4 === 0) { // cattail head
      ctx.fillStyle = '#6d4a2c';
      ctx.beginPath();
      ctx.ellipse(x + sway, WATER_Y - hgt + 12, 4.5, 13, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = pal.tree;
  ctx.globalAlpha = 0.25;
  ctx.fillRect(420, WATER_Y + 2, 820, 10);
  ctx.globalAlpha = 1;
}

function drawLilies(ctx) {
  const pads = [[520, 26, 34], [640, 44, 44], [770, 22, 30], [900, 52, 48], [1030, 30, 36], [1140, 58, 42], [700, 84, 30], [980, 96, 34]];
  for (const [x, dy, r] of pads) {
    const bob = Math.sin(G.time * 1.4 + x * 0.05) * 2;
    ctx.fillStyle = '#3f7d4e';
    ctx.beginPath();
    ctx.ellipse(x, WATER_Y + dy + bob, r, r * 0.3, 0, 0.35, Math.PI * 2 - 0.35);
    ctx.lineTo(x, WATER_Y + dy + bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,60,34,0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(x, WATER_Y + dy + bob, r * 0.62, r * 0.18, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Two lotus blooms.
  for (const [x, dy] of [[648, 34], [1018, 44]]) {
    const bob = Math.sin(G.time * 1.4 + x * 0.05) * 2;
    ctx.fillStyle = '#f2a7c3';
    for (let p = -2; p <= 2; p++) {
      ctx.beginPath();
      ctx.ellipse(x + p * 6, WATER_Y + dy + bob - Math.abs(p) * -2, 6, 11, p * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath();
    ctx.arc(x, WATER_Y + dy + bob - 3, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBuoy(ctx) {
  const x = 1010;
  const bob = Math.sin(G.time * 1.8) * 4;
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, WATER_Y + 8 + bob * 0.4, 34, 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#c94f3d';
  ctx.beginPath();
  ctx.moveTo(x - 17, WATER_Y + 6 + bob);
  ctx.lineTo(x - 8, WATER_Y - 26 + bob);
  ctx.lineTo(x + 8, WATER_Y - 26 + bob);
  ctx.lineTo(x + 17, WATER_Y + 6 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f4ead8';
  ctx.fillRect(x - 12, WATER_Y - 13 + bob, 24, 7);
  ctx.strokeStyle = '#5d4329';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, WATER_Y - 26 + bob);
  ctx.lineTo(x, WATER_Y - 44 + bob);
  ctx.stroke();
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath();
  ctx.arc(x, WATER_Y - 48 + bob, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('DEEP', x, WATER_Y + 30);
}

function drawAnglerAndLine(ctx, pal) {
  const tip = rodTip();
  const ax = ANGLER.x;
  const feet = ANGLER.feetY - 12;
  const lean = G.mode === 'reeling' && G.hooked ? Math.min(1, G.hooked.tension / 100) * -7 : Math.sin(G.time * 1.4) * 1.6;

  // Shadow on the boards.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(ax + 8, feet + 4, 34, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineCap = 'round';
  // Legs and boots.
  ctx.strokeStyle = '#3c4a5c';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(ax, feet - 52);
  ctx.lineTo(ax - 13, feet - 2);
  ctx.moveTo(ax, feet - 52);
  ctx.lineTo(ax + 17, feet - 2);
  ctx.stroke();
  ctx.fillStyle = '#2e2620';
  ctx.fillRect(ax - 22, feet - 6, 19, 7);
  ctx.fillRect(ax + 10, feet - 6, 20, 7);
  // Coat body.
  ctx.fillStyle = '#b8552f';
  ctx.beginPath();
  ctx.moveTo(ax - 15 + lean, feet - 52);
  ctx.quadraticCurveTo(ax - 19 + lean, feet - 98, ax - 6 + lean, feet - 112);
  ctx.lineTo(ax + 15 + lean, feet - 110);
  ctx.quadraticCurveTo(ax + 20 + lean, feet - 78, ax + 14 + lean, feet - 50);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#96431f';
  ctx.fillRect(ax - 15 + lean, feet - 60, 31, 7);
  // Scarf.
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath();
  ctx.ellipse(ax + 4 + lean, feet - 110, 13, 6, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(ax - 4 + lean, feet - 106);
  ctx.quadraticCurveTo(ax - 20 + lean + Math.sin(G.time * 3) * 3, feet - 88, ax - 13 + lean, feet - 74);
  ctx.lineTo(ax - 2 + lean, feet - 78);
  ctx.closePath();
  ctx.fill();
  // Head, hair, wide-brim hat.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(ax + 5 + lean, feet - 126, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a3d28';
  ctx.beginPath();
  ctx.arc(ax + 1 + lean, feet - 130, 13, Math.PI * 0.85, Math.PI * 1.75);
  ctx.fill();
  ctx.fillStyle = '#d9b96a';
  ctx.beginPath();
  ctx.ellipse(ax + 5 + lean, feet - 136, 25, 6, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(ax + 5 + lean, feet - 141, 13, 8, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5a34';
  ctx.fillRect(ax - 8 + lean, feet - 140, 26, 4);
  // Eye.
  ctx.fillStyle = '#26221e';
  ctx.beginPath();
  ctx.arc(ax + 13 + lean, feet - 126, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Arms reaching to the rod grip; the far arm works the reel while fighting.
  const gripX = ax + 44 + lean;
  const gripY = feet - 92;
  ctx.strokeStyle = '#b8552f';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(ax + 10 + lean, feet - 104);
  ctx.quadraticCurveTo(ax + 34 + lean, feet - 96, gripX + 16, gripY - 8);
  ctx.stroke();
  const reelArm = G.mode === 'reeling' ? Math.sin(G.time * 13) * 7 : 0;
  ctx.beginPath();
  ctx.moveTo(ax + 6 + lean, feet - 100);
  ctx.quadraticCurveTo(ax + 28 + lean, feet - 78, gripX - 2, gripY + 8 + reelArm);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(gripX + 16, gripY - 8, 5.5, 0, Math.PI * 2);
  ctx.arc(gripX - 2, gripY + 8 + reelArm, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // The rod: butt, reel, and a blank that bends with tension.
  ctx.strokeStyle = '#6d4c2f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(gripX - 18, gripY + 14);
  ctx.lineTo(gripX + 22, gripY - 12);
  ctx.stroke();
  ctx.fillStyle = '#39424e';
  ctx.beginPath();
  ctx.arc(gripX + 2, gripY + 9, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9ced4';
  ctx.beginPath();
  ctx.arc(gripX + 2, gripY + 9, 3.4, 0, Math.PI * 2);
  ctx.fill();
  const bend = G.mode === 'reeling' && G.hooked ? Math.min(1, G.hooked.tension / 100) : 0;
  ctx.strokeStyle = '#8a6238';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(gripX + 20, gripY - 11);
  ctx.quadraticCurveTo(
    gripX + 84, gripY - 66 + bend * 30,
    tip.x, tip.y,
  );
  ctx.stroke();
  // Guides.
  ctx.fillStyle = '#39424e';
  for (const t of [0.35, 0.62, 0.86, 1]) {
    const gx = gripX + 20 + (tip.x - gripX - 20) * t;
    const gy = gripY - 11 + (tip.y - gripY + 11) * t + Math.sin(t * Math.PI) * bend * 14;
    ctx.beginPath();
    ctx.arc(gx, gy + 3, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  drawLineAndBobber(ctx, tip);
  if (G.mode === 'aim') drawAim(ctx, tip);
}

function drawLineAndBobber(ctx, tip) {
  ctx.strokeStyle = 'rgba(245,248,252,0.85)';
  ctx.lineWidth = 1.6;
  if (G.mode === 'casting' && G.cast) {
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + G.cast.x) / 2, Math.min(tip.y, G.cast.y) - 26, G.cast.x, G.cast.y);
    ctx.stroke();
    drawBobber(ctx, G.cast.x, G.cast.y, 0);
  } else if (G.mode === 'waiting' && G.bobber) {
    const by = WATER_Y + 2 + G.bobber.dip;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + G.bobber.x) / 2, WATER_Y - 44, G.bobber.x, by - 8);
    ctx.stroke();
    drawBobber(ctx, G.bobber.x, by, G.bobber.dip);
  } else if (G.mode === 'reeling' && G.hooked) {
    const h = G.hooked;
    const fx = h.drawX ?? h.x;
    const fy = h.drawY ?? WATER_Y;
    const taut = Math.min(1, h.tension / 90);
    ctx.strokeStyle = h.tension > 86 ? 'rgba(255,120,90,0.95)' : 'rgba(245,248,252,0.9)';
    ctx.lineWidth = 1.4 + taut * 1.1;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    const sag = (1 - taut) * 56;
    ctx.quadraticCurveTo((tip.x + fx) / 2, Math.max(tip.y, fy) + sag, fx, fy);
    ctx.stroke();
  } else if (G.mode === 'aim') {
    // Line hangs from the tip, lure dangling and swaying.
    const sway = Math.sin(G.time * 2.1) * 7;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 4 + sway * 0.4, tip.y + 52, tip.x + sway, tip.y + 96);
    ctx.stroke();
    drawBobber(ctx, tip.x + sway, tip.y + 100, 0);
  }
}

function drawBobber(ctx, x, y, dip) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(G.time * 3) * 0.08 + dip * 0.004);
  ctx.fillStyle = '#f4ead8';
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c94f3d';
  ctx.beginPath();
  ctx.arc(0, 0, 8, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-1.6, -17, 3.2, 10);
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath();
  ctx.arc(0, -18, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawAim(ctx, tip) {
  const target = aimTarget();
  // Dotted cast arc to the target ring.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 1; i <= 16; i++) {
    const t = i / 17;
    const x = tip.x + (target.x - tip.x) * t;
    const arc = Math.sin(t * Math.PI) * (120 + (target.x - tip.x) * 0.16);
    const y = tip.y + (WATER_Y - tip.y) * t - arc;
    ctx.beginPath();
    ctx.arc(x, y, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  const pulse = 1 + Math.sin(G.time * 5) * 0.08;
  ctx.strokeStyle = 'rgba(255,217,122,0.95)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(target.x, WATER_Y + 4, 30 * pulse, 9 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(20,30,44,0.72)';
  const label = depthLabel(target.depthFrac);
  ctx.font = 'bold 14px Georgia, serif';
  const tw = ctx.measureText(label).width + 18;
  roundRect(ctx, target.x - tw / 2, WATER_Y - 40, tw, 24, 8);
  ctx.fill();
  ctx.fillStyle = '#ffe9b8';
  ctx.textAlign = 'center';
  ctx.fillText(label, target.x, WATER_Y - 24);
}

function drawParticles(ctx) {
  ctx.fillStyle = 'rgba(235,248,255,0.9)';
  for (const p of G.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export { SPOTS, LINE_ENTRY_X };
