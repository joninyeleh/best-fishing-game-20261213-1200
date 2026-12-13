// hud.js — everything that is interface rather than lake: top bar (clock,
// coins, catch count, quest), bottom bar (spot tabs and buttons), the
// tension meter during a fight, the catch card, and the shop / log / help
// panels. Panels hug the edges so the water stays clear.

import { W, H, WATER_Y, BOTTOM_BAR_Y, SPOTS, clockText, phaseName } from './config.js';
import { G, spot, creelValue, dayWorth, questProgress } from './state.js';
import { catalogue } from './shop.js';
import { rarityStars } from './species.js';
import { drawFish, drawJunk } from './fish-art.js';
import { roundRect } from './render.js';

const INK = '#f4ead8';
const DIM = '#b9c4d4';
const PANEL = 'rgba(16,26,40,0.92)';
const GOLD = '#ffd97a';

export function drawHud(ctx) {
  G.buttons = [];
  drawTopBar(ctx);
  drawBottomBar(ctx);
  if (G.mode === 'reeling' && G.hooked) drawFightMeter(ctx);
  if (G.message && G.time < G.messageUntil) drawMessage(ctx);
  if (G.panel === 'shop') drawShopPanel(ctx);
  if (G.panel === 'log') drawLogPanel(ctx);
  if (G.panel === 'help') drawHelpPanel(ctx);
  if (G.mode === 'caught' && G.landed) drawCatchCard(ctx);
  if (G.mode === 'dayend') drawDayEnd(ctx);
  if (G.paused) drawPaused(ctx);
}

function panelBox(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,122,0.45)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function button(ctx, id, x, y, w, h, label, opts = {}) {
  const hover = G.mouse.x >= x && G.mouse.x <= x + w && G.mouse.y >= y && G.mouse.y <= y + h;
  ctx.fillStyle = opts.active ? '#8a5a24' : hover ? '#33465e' : '#22344a';
  if (opts.disabled) ctx.fillStyle = '#1a2636';
  roundRect(ctx, x, y, w, h, 9);
  ctx.fill();
  ctx.strokeStyle = opts.active ? GOLD : 'rgba(244,234,216,0.35)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = opts.disabled ? '#6d7c8f' : INK;
  ctx.font = 'bold ' + (opts.font || 15) + 'px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  if (!opts.disabled) G.buttons.push({ id, x, y, w, h });
  return hover;
}

function coinIcon(ctx, x, y, r = 9) {
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a8781c';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#a8781c';
  ctx.font = 'bold ' + r + 'px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('c', x, y + 1);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
}

function drawTopBar(ctx) {
  ctx.fillStyle = 'rgba(13,22,36,0.88)';
  ctx.fillRect(0, 0, W, 54);
  ctx.fillStyle = 'rgba(255,217,122,0.5)';
  ctx.fillRect(0, 54, W, 2);

  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('🏮 Lantern Tide', 16, 36);
  ctx.fillStyle = DIM;
  ctx.font = '15px Georgia, serif';
  ctx.fillText('Day ' + G.day, 218, 36);

  // Clock with a little sun/moon arc.
  const hour = G.minutes / 60;
  ctx.fillStyle = INK;
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText(clockText(G.minutes), 286, 36);
  ctx.fillStyle = DIM;
  ctx.font = '15px Georgia, serif';
  ctx.fillText(phaseName(G.minutes), 362, 36);
  ctx.strokeStyle = 'rgba(244,234,216,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(452, 40, 17, Math.PI, Math.PI * 2);
  ctx.stroke();
  const arcT = Math.max(0, Math.min(1, (hour - 5.5) / 16));
  const ax = 452 + Math.cos(Math.PI + arcT * Math.PI) * 17;
  const ay = 40 + Math.sin(Math.PI + arcT * Math.PI) * 17;
  ctx.fillStyle = hour > 19.5 ? '#e8ecff' : '#ffd97a';
  ctx.beginPath();
  ctx.arc(ax, ay, 4.5, 0, Math.PI * 2);
  ctx.fill();

  coinIcon(ctx, 502, 27);
  ctx.fillStyle = INK;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(String(G.coins), 518, 36);
  const coinsWidth = ctx.measureText(String(G.coins)).width;
  ctx.fillStyle = DIM;
  ctx.font = '15px Georgia, serif';
  ctx.fillText('coins', 518 + coinsWidth + 7, 36);

  ctx.fillStyle = INK;
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText('🐟 ' + G.caughtToday + ' caught', 636, 36);
  ctx.fillStyle = DIM;
  ctx.font = '14px Georgia, serif';
  ctx.fillText('creel ' + creelValue() + 'c · day worth ' + dayWorth() + 'c', 776, 36);

  if (G.quest) {
    ctx.textAlign = 'right';
    ctx.fillStyle = G.quest.done ? '#9fe8a8' : GOLD;
    ctx.font = 'bold 15px Georgia, serif';
    const progress = G.quest.kind === 'heavy'
      ? questProgress().toFixed(1) + '/' + G.quest.goal + ' kg'
      : Math.min(questProgress(), G.quest.goal) + '/' + G.quest.goal;
    ctx.fillText((G.quest.done ? '✓ ' : 'Quest: ') + G.quest.text + '  (' + progress + ')', W - 16, 24);
    ctx.fillStyle = DIM;
    ctx.font = '13px Georgia, serif';
    ctx.fillText('reward ' + G.quest.reward + ' coins', W - 16, 44);
    ctx.textAlign = 'left';
  }
}

function promptText() {
  if (G.panel !== 'none' && G.mode === 'aim') return 'Click a panel button, or press its key again to close.';
  switch (G.mode) {
    case 'aim': return 'Aim with the mouse — click or SPACE to cast. 1-4 change spot.';
    case 'casting': return 'Away it goes…';
    case 'waiting': {
      const v = G.visitor;
      if (v && v.phase === 'bite') return 'BITE! Click or SPACE — now!';
      if (v && (v.phase === 'nibble' || v.phase === 'approach')) return 'Nibbles… wait for the bobber to plunge. (X = reel in)';
      return 'Watch the bobber. X reels in.';
    }
    case 'reeling': return 'HOLD mouse/SPACE to reel. Release while it runs!';
    case 'caught': return 'K keeps it in the creel · R releases it.';
    case 'dayend': return 'Enter starts the next day.';
    default: return '';
  }
}

function drawBottomBar(ctx) {
  ctx.fillStyle = 'rgba(13,22,36,0.92)';
  ctx.fillRect(0, BOTTOM_BAR_Y, W, H - BOTTOM_BAR_Y);
  ctx.fillStyle = 'rgba(255,217,122,0.5)';
  ctx.fillRect(0, BOTTOM_BAR_Y, W, 2);

  SPOTS.forEach((s, i) => {
    button(ctx, 'spot:' + i, 12 + i * 142, BOTTOM_BAR_Y + 12, 134, 48,
      s.key + ' · ' + s.name, { active: i === G.spotIndex, font: 14 });
  });

  ctx.fillStyle = G.mode === 'waiting' && G.visitor && G.visitor.phase === 'bite' ? GOLD : INK;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  wrapText(ctx, promptText(), 762, BOTTOM_BAR_Y + 30, 340, 19);

  button(ctx, 'panel:shop', 946, BOTTOM_BAR_Y + 12, 76, 48, '🛒 Shop', { active: G.panel === 'shop', font: 14 });
  button(ctx, 'panel:log', 1030, BOTTOM_BAR_Y + 12, 76, 48, '📖 Log', { active: G.panel === 'log', font: 14 });
  button(ctx, 'panel:help', 1114, BOTTOM_BAR_Y + 12, 76, 48, '? Help', { active: G.panel === 'help', font: 14 });
  button(ctx, 'mute', 1198, BOTTOM_BAR_Y + 12, 70, 48, G.muted ? 'Muted' : 'Sound', { font: 13 });
}

function wrapText(ctx, text, cx, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  lines.slice(0, 2).forEach((l, i) => ctx.fillText(l, cx, y + i * lineHeight));
}

function drawMessage(ctx) {
  ctx.font = 'bold 18px Georgia, serif';
  const w = Math.min(760, ctx.measureText(G.message).width + 44);
  const x = (W - w) / 2;
  const y = 66;
  ctx.fillStyle = 'rgba(16,26,40,0.88)';
  roundRect(ctx, x, y, w, 40, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,122,0.55)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.fillText(G.message, W / 2, y + 27);
}

function drawFightMeter(ctx) {
  const h = G.hooked;
  const x = 400;
  const y = BOTTOM_BAR_Y - 66;
  const w = 480;
  panelBox(ctx, x - 16, y - 34, w + 32, 92);
  ctx.fillStyle = INK;
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'left';
  const name = h.sp ? h.sp.name : h.junk.name;
  ctx.fillText('🎣 ' + name + ' · ' + h.kg.toFixed(1) + ' kg', x, y - 12);
  ctx.textAlign = 'right';
  ctx.fillStyle = h.phase === 'run' ? '#ff9a7a' : DIM;
  ctx.fillText(h.phase === 'run' ? 'IT RUNS — RELEASE!' : h.phase === 'telegraph' ? 'bracing…' : 'reel now', x + w, y - 12);
  ctx.textAlign = 'left';

  // Tension bar with safe / strain / snap zones.
  const zones = [[0, 0.55, '#57b96a'], [0.55, 0.82, '#e8c85a'], [0.82, 1, '#d9534a']];
  for (const [from, to, color] of zones) {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.4;
    ctx.fillRect(x + from * w, y, (to - from) * w, 17);
  }
  ctx.globalAlpha = 1;
  const fill = Math.min(1, h.tension / 100);
  ctx.fillStyle = h.tension > 82 ? '#ff6a55' : h.tension > 55 ? '#ffd97a' : '#8fe8a0';
  ctx.fillRect(x, y, fill * w, 17);
  ctx.strokeStyle = 'rgba(244,234,216,0.7)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(x, y, w, 17);
  ctx.fillStyle = INK;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('LINE TENSION', x + 8, y + 13);
  if (h.tension >= 100) {
    ctx.fillStyle = '#ff6a55';
    ctx.textAlign = 'right';
    ctx.fillText('SNAPPING!', x + w - 8, y + 13);
    ctx.textAlign = 'left';
  }

  // Fish stamina + distance-to-net.
  ctx.fillStyle = DIM;
  ctx.font = '13px Georgia, serif';
  ctx.fillText('fish stamina', x, y + 38);
  ctx.fillStyle = '#33465e';
  ctx.fillRect(x + 92, y + 27, 150, 11);
  ctx.fillStyle = '#7fc4e8';
  ctx.fillRect(x + 92, y + 27, 150 * Math.max(0, h.stamina / h.maxStamina), 11);
  ctx.fillStyle = DIM;
  ctx.fillText('to the net', x + 262, y + 38);
  ctx.fillStyle = '#33465e';
  ctx.fillRect(x + 332, y + 27, 148, 11);
  ctx.fillStyle = GOLD;
  const closeness = 1 - Math.min(1, h.dist / h.maxDist);
  ctx.fillRect(x + 332, y + 27, 148 * closeness, 11);
}

function drawCatchCard(ctx) {
  const c = G.landed;
  const w = 460;
  const hgt = 376;
  const x = 372;
  const y = 112;
  const pop = Math.min(1, (G.time - c.at) * 4);
  ctx.save();
  ctx.translate(x + w / 2, y + hgt / 2);
  ctx.scale(0.92 + pop * 0.08, 0.92 + pop * 0.08);
  ctx.translate(-w / 2, -hgt / 2);
  panelBox(ctx, 0, 0, w, hgt);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(c.sp ? '✦ CATCH! ✦' : '✦ …a catch? ✦', w / 2, 36);

  // The fish itself, big and proud, over a ripple.
  ctx.strokeStyle = 'rgba(160,210,240,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(w / 2, 168, 150, 22, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (c.sp) {
    drawFish(ctx, c.sp, w / 2, 122, Math.min(296, 216 + c.kg * 20), 1, { wiggle: G.time * 7 });
  } else {
    drawJunk(ctx, c.junk.id, w / 2, 120, 118, G.time * 3);
  }

  ctx.fillStyle = INK;
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(c.name, w / 2, 222);
  if (c.sp) {
    ctx.fillStyle = GOLD;
    ctx.font = '20px Georgia, serif';
    ctx.fillText(rarityStars(c.rarity), w / 2, 248);
  }
  ctx.fillStyle = INK;
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText(c.kg.toFixed(2) + ' kg   ·   worth ' + c.value + ' coins', w / 2, 278);
  ctx.fillStyle = DIM;
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillText('“' + c.note + '”', w / 2, 302);
  ctx.restore();

  button(ctx, 'keep', x + 36, y + hgt - 58, 184, 46, '🧺 Keep (K)', { font: 17 });
  button(ctx, 'release', x + w - 220, y + hgt - 58, 184, 46, '🌊 Release (R)', { font: 17 });
}

const PANEL_X = 928;
const PANEL_W = 336;
const PANEL_Y = 66;
const PANEL_H = BOTTOM_BAR_Y - PANEL_Y - 12;

function drawShopPanel(ctx) {
  panelBox(ctx, PANEL_X, PANEL_Y, PANEL_W, PANEL_H);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 22px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('🛒 Tackle Shop', PANEL_X + 18, PANEL_Y + 34);
  coinIcon(ctx, PANEL_X + PANEL_W - 86, PANEL_Y + 26);
  ctx.fillStyle = INK;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText(String(G.coins), PANEL_X + PANEL_W - 70, PANEL_Y + 33);

  button(ctx, 'sell', PANEL_X + 18, PANEL_Y + 48, PANEL_W - 36, 42,
    'Sell creel (' + G.creel.length + ' fish · ' + creelValue() + ' coins)',
    { font: 16, disabled: G.creel.length === 0 });

  let y = PANEL_Y + 104;
  for (const row of catalogue()) {
    const isNext = row.next;
    ctx.fillStyle = row.status === 'equipped' ? 'rgba(138,90,36,0.35)' : 'rgba(255,255,255,0.04)';
    roundRect(ctx, PANEL_X + 14, y, PANEL_W - 28, 40, 8);
    ctx.fill();
    ctx.fillStyle = DIM;
    ctx.font = 'bold 10px Georgia, serif';
    ctx.fillText(row.label, PANEL_X + 24, y + 14);
    ctx.fillStyle = INK;
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(row.name, PANEL_X + 66, y + 15);
    ctx.fillStyle = DIM;
    ctx.font = 'italic 11.5px Georgia, serif';
    const blurb = row.blurb.length > 46 ? row.blurb.slice(0, 45) + '…' : row.blurb;
    ctx.fillText(blurb, PANEL_X + 24, y + 33);
    if (row.status === 'equipped') {
      ctx.fillStyle = '#9fe8a8';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.textAlign = 'right';
      ctx.fillText('EQUIPPED', PANEL_X + PANEL_W - 24, y + 25);
      ctx.textAlign = 'left';
    } else if (isNext) {
      button(ctx, row.id, PANEL_X + PANEL_W - 104, y + 5, 80, 30,
        row.price + ' c', { font: 14, disabled: !row.affordable });
    } else {
      ctx.fillStyle = '#6d7c8f';
      ctx.font = '13px Georgia, serif';
      ctx.textAlign = 'right';
      ctx.fillText(row.price + ' c', PANEL_X + PANEL_W - 24, y + 25);
      ctx.textAlign = 'left';
    }
    y += 44;
  }
  ctx.fillStyle = DIM;
  ctx.font = 'italic 12.5px Georgia, serif';
  ctx.fillText('Better gear casts farther and bites faster.', PANEL_X + 18, y + 12);
}

function drawLogPanel(ctx) {
  panelBox(ctx, PANEL_X, PANEL_Y, PANEL_W, PANEL_H);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 22px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText("📖 Day " + G.day + "'s Log", PANEL_X + 18, PANEL_Y + 34);

  ctx.font = '16px Georgia, serif';
  const stats = [
    ['Fish landed', String(G.caughtToday)],
    ['Released', String(G.releasedToday)],
    ['In the creel', G.creel.length + ' · ' + creelValue() + ' coins'],
    ['Sold today', G.soldToday + ' coins'],
    ["Day's worth", dayWorth() + ' coins'],
    ['Best fish', G.bestToday ? G.bestToday.name + ' ' + G.bestToday.kg.toFixed(1) + ' kg' : '—'],
  ];
  let y = PANEL_Y + 66;
  for (const [label, value] of stats) {
    ctx.fillStyle = DIM;
    ctx.textAlign = 'left';
    ctx.fillText(label, PANEL_X + 18, y);
    ctx.fillStyle = INK;
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(value, PANEL_X + PANEL_W - 18, y);
    ctx.font = '16px Georgia, serif';
    y += 25;
  }
  ctx.textAlign = 'left';
  ctx.strokeStyle = 'rgba(255,217,122,0.4)';
  ctx.beginPath();
  ctx.moveTo(PANEL_X + 18, y - 8);
  ctx.lineTo(PANEL_X + PANEL_W - 18, y - 8);
  ctx.stroke();

  y += 14;
  if (G.log.length === 0) {
    ctx.fillStyle = DIM;
    ctx.font = 'italic 15px Georgia, serif';
    ctx.fillText('No catches yet. The lake is patient;', PANEL_X + 18, y + 10);
    ctx.fillText('be patient back.', PANEL_X + 18, y + 32);
  }
  for (const entry of [...G.log].reverse().slice(0, 11)) {
    ctx.fillStyle = entry.kept ? INK : DIM;
    ctx.font = '15px Georgia, serif';
    ctx.fillText((entry.kept ? '🧺 ' : '🌊 ') + entry.name, PANEL_X + 18, y);
    ctx.textAlign = 'right';
    ctx.fillText(entry.kg.toFixed(1) + ' kg · ' + entry.value + 'c', PANEL_X + PANEL_W - 18, y);
    ctx.textAlign = 'left';
    y += 24;
  }

  button(ctx, 'sell', PANEL_X + 18, PANEL_Y + PANEL_H - 58, PANEL_W - 36, 42,
    'Sell creel for ' + creelValue() + ' coins', { font: 16, disabled: G.creel.length === 0 });
}

function drawHelpPanel(ctx) {
  panelBox(ctx, PANEL_X, PANEL_Y, PANEL_W, PANEL_H);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 22px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('How to fish', PANEL_X + 18, PANEL_Y + 34);
  const lines = [
    ['Aim & cast', 'Mouse aims (farther = deeper).'],
    ['', 'Click or SPACE casts.'],
    ['Spots 1-4', 'Dock, reeds, lilies, deep hole —'],
    ['', 'species keep their own hours.'],
    ['The bite', 'Nibbles are lies. Strike only'],
    ['', 'when the bobber plunges (!).'],
    ['The fight', 'HOLD to reel, RELEASE on runs.'],
    ['', 'Red tension snaps the line.'],
    ['Catch', 'K keeps for the shop,'],
    ['', 'R releases (rare = tip).'],
    ['Shop (B)', 'Sell the creel, upgrade gear.'],
    ['Log (L)', "What the day was worth."],
    ['Keys', 'X reel in · P pause · M mute'],
    ['', 'H help · Enter next day'],
    ['', ''],
    ['Goal', 'Finish the daily quest, fill'],
    ['', 'the creel, beat yesterday.'],
  ];
  let y = PANEL_Y + 68;
  for (const [label, text] of lines) {
    if (label) {
      ctx.fillStyle = GOLD;
      ctx.font = 'bold 15px Georgia, serif';
      ctx.fillText(label, PANEL_X + 18, y);
    }
    ctx.fillStyle = INK;
    ctx.font = '15px Georgia, serif';
    ctx.fillText(text, PANEL_X + 116, y);
    y += 25;
  }
}

function drawDayEnd(ctx) {
  ctx.fillStyle = 'rgba(8,14,24,0.62)';
  ctx.fillRect(0, 0, W, H);
  const w = 520;
  const hgt = 400;
  const x = (W - w) / 2;
  const y = 130;
  panelBox(ctx, x, y, w, hgt);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 32px Georgia, serif';
  ctx.fillText('🌙 Lanterns out — Day ' + G.day, W / 2, y + 56);
  ctx.fillStyle = INK;
  ctx.font = '19px Georgia, serif';
  const rows = [
    'Fish landed: ' + G.caughtToday + '   ·   released: ' + G.releasedToday,
    'Sold today: ' + G.soldToday + ' coins',
    'Still in creel: ' + creelValue() + ' coins',
    "The day was worth: " + dayWorth() + ' coins',
    G.bestToday ? 'Best fish: ' + G.bestToday.name + ', ' + G.bestToday.kg.toFixed(2) + ' kg' : 'Best fish: the one that got away',
    G.quest && G.quest.done ? 'Quest complete ✓ (+' + G.quest.reward + ' coins)' : 'Quest unfinished — tomorrow, then.',
    'Purse: ' + G.coins + ' coins',
  ];
  rows.forEach((row, i) => ctx.fillText(row, W / 2, y + 108 + i * 34));
  button(ctx, 'nextday', W / 2 - 130, y + hgt - 66, 260, 48, '☀ Start Day ' + (G.day + 1) + ' (Enter)', { font: 17 });
  ctx.textAlign = 'left';
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(8,14,24,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = INK;
  ctx.font = 'bold 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Paused — P to resume', W / 2, H / 2);
  ctx.textAlign = 'left';
}

export { spot, WATER_Y };
