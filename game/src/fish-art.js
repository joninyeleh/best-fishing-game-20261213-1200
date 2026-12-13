// fish-art.js — draws a species from its data: body silhouette, tail shape,
// fins, pattern (bars, spots, patches, scales, glow-dots), whiskers and the
// lanternfish's lamp. One function, used for shadows, the fight and cards.

export function drawFish(ctx, sp, x, y, len, dir = 1, opts = {}) {
  const wiggle = opts.wiggle || 0;         // tail-beat phase
  const silhouette = opts.silhouette;      // dark shape under the surface
  const alpha = opts.alpha ?? 1;
  const h = len * sp.depth;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  if (opts.angle) ctx.rotate(opts.angle);

  const body = silhouette ? 'rgba(10,24,38,0.55)' : sp.body;
  const belly = silhouette ? 'rgba(10,24,38,0.55)' : sp.belly;
  const fin = silhouette ? 'rgba(10,24,38,0.5)' : sp.fin;
  const bend = Math.sin(wiggle) * len * 0.05;

  // Tail, shaped per species, beating with the wiggle phase.
  ctx.fillStyle = fin;
  ctx.beginPath();
  const tx = -len * 0.42;
  const sway = bend * 1.6;
  if (sp.tail === 'fork') {
    ctx.moveTo(tx, 0);
    ctx.lineTo(tx - len * 0.3, -h * 0.62 + sway);
    ctx.lineTo(tx - len * 0.2, sway * 0.6);
    ctx.lineTo(tx - len * 0.3, h * 0.62 + sway);
  } else if (sp.tail === 'veil') {
    ctx.moveTo(tx, -h * 0.1);
    ctx.quadraticCurveTo(tx - len * 0.42, -h * 0.75 + sway, tx - len * 0.36, sway);
    ctx.quadraticCurveTo(tx - len * 0.42, h * 0.75 + sway, tx, h * 0.1);
  } else if (sp.tail === 'ribbon') {
    ctx.moveTo(tx, -h * 0.32);
    ctx.quadraticCurveTo(tx - len * 0.4, sway - h * 0.2, tx - len * 0.52, sway);
    ctx.quadraticCurveTo(tx - len * 0.4, sway + h * 0.2, tx, h * 0.32);
  } else if (sp.tail === 'square') {
    ctx.moveTo(tx, -h * 0.16);
    ctx.lineTo(tx - len * 0.26, -h * 0.5 + sway);
    ctx.lineTo(tx - len * 0.26, h * 0.5 + sway);
    ctx.lineTo(tx, h * 0.16);
  } else { // round
    ctx.moveTo(tx, 0);
    ctx.quadraticCurveTo(tx - len * 0.34, -h * 0.66 + sway, tx - len * 0.3, sway);
    ctx.quadraticCurveTo(tx - len * 0.34, h * 0.66 + sway, tx, 0);
  }
  ctx.closePath();
  ctx.globalAlpha = alpha * (sp.translucent && !silhouette ? 0.75 : 1);
  ctx.fill();
  ctx.globalAlpha = alpha;

  // Dorsal fin.
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -h * 0.42);
  ctx.quadraticCurveTo(len * 0.02, -h * 0.85, len * 0.2, -h * 0.4);
  ctx.quadraticCurveTo(0, -h * 0.3, -len * 0.18, -h * 0.42);
  ctx.fill();

  // Body: a teardrop whose nose sharpness comes from the species' snout.
  const noseX = len * (0.34 + sp.snout * 0.16);
  const bodyPath = new Path2D();
  bodyPath.moveTo(noseX, 0);
  bodyPath.bezierCurveTo(len * 0.22, -h * 0.62, -len * 0.2, -h * 0.58, tx, bend * 0.4);
  bodyPath.bezierCurveTo(-len * 0.2, h * 0.58, len * 0.22, h * 0.62, noseX, 0);
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.62, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  if (sp.translucent && !silhouette) ctx.globalAlpha = alpha * 0.8;
  ctx.fill(bodyPath);
  ctx.globalAlpha = alpha;

  if (!silhouette) {
    ctx.save();
    ctx.clip(bodyPath);
    drawPattern(ctx, sp, len, h);
    // Wet sheen along the back.
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.ellipse(len * 0.02, -h * 0.3, len * 0.3, h * 0.14, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Pectoral fin, gill curve, eye, mouth.
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.ellipse(len * 0.1, h * 0.2, len * 0.11, h * 0.2, 0.7 + Math.sin(wiggle * 1.3) * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = Math.max(1, len * 0.012);
    ctx.beginPath();
    ctx.arc(len * 0.2, 0, h * 0.42, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#17202a';
    ctx.beginPath();
    ctx.arc(len * 0.32, -h * 0.14, Math.max(1.6, len * 0.032), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(len * 0.335, -h * 0.17, Math.max(0.7, len * 0.012), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.arc(noseX - len * 0.02, h * 0.05, len * 0.045, 0.4, 2.2);
    ctx.stroke();

    if (sp.whiskers) {
      ctx.strokeStyle = 'rgba(230,230,240,0.8)';
      ctx.lineWidth = Math.max(1, len * 0.01);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(noseX - len * 0.03, h * 0.08 * s);
        ctx.quadraticCurveTo(noseX + len * 0.14, h * 0.3 * s, noseX + len * 0.24, h * 0.18 * s);
        ctx.stroke();
      }
    }
    if (sp.lantern) {
      // The king's lamp: a stalk from the brow with a warm glowing orb.
      ctx.strokeStyle = sp.fin;
      ctx.lineWidth = Math.max(1.4, len * 0.016);
      ctx.beginPath();
      ctx.moveTo(len * 0.3, -h * 0.4);
      ctx.quadraticCurveTo(len * 0.52, -h * 0.95, len * 0.62, -h * 0.62);
      ctx.stroke();
      const glow = ctx.createRadialGradient(len * 0.62, -h * 0.6, 1, len * 0.62, -h * 0.6, len * 0.3);
      glow.addColorStop(0, 'rgba(255,224,140,0.95)');
      glow.addColorStop(0.35, 'rgba(255,196,90,0.45)');
      glow.addColorStop(1, 'rgba(255,196,90,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(len * 0.62, -h * 0.6, len * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.arc(len * 0.62, -h * 0.6, Math.max(2.5, len * 0.045), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawPattern(ctx, sp, len, h) {
  ctx.fillStyle = sp.patternColor;
  if (sp.pattern === 'bars') {
    ctx.globalAlpha *= 0.55;
    for (let i = 0; i < 5; i++) {
      const bx = len * (0.22 - i * 0.14);
      ctx.beginPath();
      ctx.ellipse(bx, 0, len * 0.035, h * 0.52, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'spots') {
    ctx.globalAlpha *= 0.7;
    const spots = [[0.24, -0.2], [0.1, 0.12], [-0.02, -0.26], [-0.14, 0.05], [-0.26, -0.18], [0.16, -0.34], [-0.08, 0.3]];
    for (const [fx, fy] of spots) {
      ctx.beginPath();
      ctx.arc(len * fx, h * fy, len * 0.032, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'patches') {
    ctx.globalAlpha *= 0.85;
    const patches = [[0.18, -0.18, 0.13], [-0.05, 0.16, 0.16], [-0.26, -0.1, 0.11]];
    for (const [fx, fy, r] of patches) {
      ctx.beginPath();
      ctx.ellipse(len * fx, h * fy, len * r, h * r * 1.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'scales') {
    ctx.globalAlpha *= 0.35;
    ctx.strokeStyle = sp.patternColor;
    ctx.lineWidth = Math.max(1, len * 0.01);
    for (let row = -2; row <= 2; row++) {
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(len * (0.26 - i * 0.12) + (row % 2) * len * 0.05, h * row * 0.2, len * 0.055, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
  } else if (sp.pattern === 'glowdots') {
    for (let i = 0; i < 6; i++) {
      const gx = len * (0.24 - i * 0.11);
      const gy = h * 0.22 * Math.sin(i * 1.2);
      const glow = ctx.createRadialGradient(gx, gy, 0.5, gx, gy, len * 0.05);
      glow.addColorStop(0, 'rgba(255,230,150,0.95)');
      glow.addColorStop(1, 'rgba(255,230,150,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(gx, gy, len * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Junk catches get their own little drawings for the catch card.
export function drawJunk(ctx, id, x, y, size, wiggle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(wiggle) * 0.08);
  if (id === 'boot') {
    ctx.fillStyle = '#5a4230';
    ctx.beginPath();
    ctx.moveTo(-size * 0.18, -size * 0.5);
    ctx.lineTo(size * 0.12, -size * 0.5);
    ctx.lineTo(size * 0.12, size * 0.18);
    ctx.quadraticCurveTo(size * 0.52, size * 0.24, size * 0.52, size * 0.44);
    ctx.lineTo(-size * 0.18, size * 0.44);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3d2c1f';
    ctx.fillRect(-size * 0.2, size * 0.4, size * 0.74, size * 0.12);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(-size * 0.12, -size * 0.46, size * 0.08, size * 0.8);
  } else if (id === 'tin') {
    ctx.fillStyle = '#8d9299';
    ctx.fillRect(-size * 0.3, -size * 0.42, size * 0.6, size * 0.84);
    ctx.fillStyle = '#a8542e';
    ctx.fillRect(-size * 0.3, -size * 0.1, size * 0.6, size * 0.3);
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(-size * 0.3, i * size * 0.18);
      ctx.lineTo(size * 0.3, i * size * 0.18);
      ctx.stroke();
    }
    ctx.fillStyle = '#c9ced4';
    ctx.beginPath();
    ctx.ellipse(0, -size * 0.42, size * 0.3, size * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
  } else { // driftwood
    ctx.strokeStyle = '#9a7d5c';
    ctx.lineCap = 'round';
    ctx.lineWidth = size * 0.16;
    ctx.beginPath();
    ctx.moveTo(-size * 0.55, size * 0.2);
    ctx.quadraticCurveTo(0, -size * 0.25, size * 0.55, size * 0.05);
    ctx.stroke();
    ctx.lineWidth = size * 0.09;
    ctx.beginPath();
    ctx.moveTo(size * 0.05, -size * 0.12);
    ctx.quadraticCurveTo(size * 0.3, -size * 0.42, size * 0.48, -size * 0.4);
    ctx.stroke();
  }
  ctx.restore();
}
