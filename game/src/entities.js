// VEXLUME — entity factories and per-entity behaviour.
// Entities are plain objects: {kind, x, y, vx, vy, radius, ...}. The world
// owns the lists; this file only knows how one thing moves and looks.

import { COLORS } from './config.js';

// ---- player ---------------------------------------------------------------

export function createPlayer() {
  return {
    kind: 'player',
    x: 640,
    y: 480,
    vx: 0,
    vy: 0,
    radius: 16,
    angle: -Math.PI / 2,
    fireTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashDirX: 0,
    dashDirY: -1,
    invulnerable: 0,
    trail: [], // dash afterimages: {x, y, life}
    scatterTimer: 0,
    shield: false,
    slowTimer: 0,
    alive: true,
  };
}

// ---- enemies ---------------------------------------------------------------

// A drifting gloom wisp: wanders in slow sine curves toward the player.
export function createWisp(rng, x, y, speedMul) {
  return {
    kind: 'wisp',
    x, y,
    vx: 0, vy: 0,
    radius: 17,
    hp: 1,
    speed: rng.range(55, 95) * speedMul,
    phase: rng.range(0, Math.PI * 2),
    wobble: rng.range(1.2, 2.4),
    score: 100,
    fireTimer: rng.range(1, 3),
    flash: 0,
    rot: rng.range(0, Math.PI * 2),
  };
}

// A splitter: tougher, and bursts into two small wisps when killed.
export function createSplitter(rng, x, y, speedMul) {
  return {
    kind: 'splitter',
    x, y,
    vx: 0, vy: 0,
    radius: 24,
    hp: 3,
    speed: rng.range(40, 60) * speedMul,
    phase: rng.range(0, Math.PI * 2),
    wobble: rng.range(0.8, 1.4),
    score: 150,
    fireTimer: rng.range(1, 3),
    flash: 0,
    rot: rng.range(0, Math.PI * 2),
  };
}

// A small wisp born from a splitter.
export function createWispSmall(x, y, speedMul) {
  return {
    kind: 'wispSmall',
    x, y,
    vx: 0, vy: 0,
    radius: 11,
    hp: 1,
    speed: 130 * speedMul,
    phase: Math.random() * Math.PI * 2,
    wobble: 3,
    score: 50,
    fireTimer: 99,
    flash: 0,
    rot: 0,
  };
}

// A stalker: big, slow, hunts the player and spits ember shots.
export function createStalker(rng, x, y, speedMul) {
  return {
    kind: 'stalker',
    x, y,
    vx: 0, vy: 0,
    radius: 32,
    hp: 6,
    speed: rng.range(48, 66) * speedMul,
    phase: rng.range(0, Math.PI * 2),
    wobble: 0.6,
    score: 300,
    fireTimer: rng.range(1.5, 2.5),
    flash: 0,
    rot: 0,
  };
}

// ---- projectiles, pickups, particles ---------------------------------------

export function createBolt(x, y, angle, speed) {
  return {
    kind: 'bolt',
    x, y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: 5,
    life: 1.1,
  };
}

export function createEmber(x, y, angle, speed) {
  return {
    kind: 'ember',
    x, y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: 7,
    life: 6,
    grazed: false,
  };
}

export function createStardust(x, y) {
  return { kind: 'stardust', x, y, vx: 0, vy: 0, radius: 9, life: 12, bob: Math.random() * 6 };
}

export function createPowerup(x, y, type) {
  return { kind: 'powerup', x, y, vx: 0, vy: 0, radius: 14, life: 12, type, bob: Math.random() * 6 };
}

export function createParticle(x, y, color, speed, life, size) {
  const a = Math.random() * Math.PI * 2;
  const s = speed * (0.4 + Math.random() * 0.8);
  return {
    kind: 'particle',
    x, y,
    vx: Math.cos(a) * s,
    vy: Math.sin(a) * s,
    radius: size,
    life,
    maxLife: life,
    color,
  };
}

export function createFloatText(x, y, text, color, size = 18) {
  return { kind: 'floatText', x, y, text, color, size, life: 0.9, maxLife: 0.9 };
}

// ---- enemy movement --------------------------------------------------------

// Steer an enemy toward the player with a sine wobble; returns nothing.
export function steerEnemy(e, player, dt, t) {
  const dx = player.x - e.x;
  const dy = player.y - e.y;
  const d = Math.hypot(dx, dy) || 1;
  const wob = Math.sin(t * e.wobble + e.phase) * 0.6;
  const px = -dy / d;
  const py = dx / d;
  e.vx = (dx / d + px * wob) * e.speed;
  e.vy = (dy / d + py * wob) * e.speed;
  e.x += e.vx * dt;
  e.y += e.vy * dt;
  e.rot += dt * 0.8;
  if (e.flash > 0) e.flash -= dt;
}

// ---- drawing one entity ----------------------------------------------------

export function drawGlowCircle(ctx, x, y, r, color, alpha = 0.35) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

export function drawPlayer(ctx, p, t) {
  // Dash afterimages.
  for (const ghost of p.trail) {
    ctx.globalAlpha = ghost.life * 0.5;
    ctx.fillStyle = COLORS.player;
    ctx.beginPath();
    ctx.arc(ghost.x, ghost.y, p.radius * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Blink while invulnerable after a hit.
  if (p.invulnerable > 0 && Math.floor(t * 14) % 2 === 0) return;

  drawGlowCircle(ctx, p.x, p.y, p.radius, COLORS.player, 0.5);

  // Shield ring.
  if (p.shield) {
    ctx.strokeStyle = COLORS.heal;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 5);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  // Tail flame.
  ctx.fillStyle = '#2fb7ff';
  ctx.beginPath();
  ctx.moveTo(-12, 0);
  ctx.lineTo(-24 - Math.sin(t * 20) * 4, -6);
  ctx.lineTo(-24 + Math.sin(t * 20) * 4, 6);
  ctx.closePath();
  ctx.fill();
  // Body: a little light-fox.
  ctx.fillStyle = COLORS.player;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
  ctx.fill();
  // Ears.
  ctx.fillStyle = COLORS.player;
  ctx.beginPath();
  ctx.moveTo(-6, -12);
  ctx.lineTo(-14, -24);
  ctx.lineTo(0, -15);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(6, -12);
  ctx.lineTo(14, -24);
  ctx.lineTo(0, -15);
  ctx.closePath();
  ctx.fill();
  // Face: bright core + eyes looking toward the aim.
  ctx.fillStyle = COLORS.playerCore;
  ctx.beginPath();
  ctx.arc(4, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#062a33';
  ctx.beginPath();
  ctx.arc(8, -4, 2.2, 0, Math.PI * 2);
  ctx.arc(8, 4, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Dash cooldown arc under the player.
  if (p.dashCooldown > 0) {
    const frac = 1 - p.dashCooldown / 1.1;
    ctx.strokeStyle = 'rgba(125,249,255,0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 7, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
  }
}

export function drawEnemy(ctx, e, t) {
  const flash = e.flash > 0;
  if (e.kind === 'wisp' || e.kind === 'wispSmall') {
    drawGlowCircle(ctx, e.x, e.y, e.radius, COLORS.wisp, 0.45);
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(Math.sin(t * 2 + e.phase) * 0.2);
    ctx.fillStyle = flash ? '#ffffff' : COLORS.wisp;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, Math.PI, 0);
    ctx.lineTo(e.radius, e.radius * 0.7);
    ctx.lineTo(e.radius * 0.5, e.radius * 0.3);
    ctx.lineTo(0, e.radius * 0.8);
    ctx.lineTo(-e.radius * 0.5, e.radius * 0.3);
    ctx.lineTo(-e.radius, e.radius * 0.7);
    ctx.closePath();
    ctx.fill();
    // Eyes.
    ctx.fillStyle = flash ? '#3a0a5e' : COLORS.wispCore;
    ctx.beginPath();
    ctx.arc(-6, -4, 3.4, 0, Math.PI * 2);
    ctx.arc(6, -4, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c0533';
    ctx.beginPath();
    ctx.arc(-6, -4, 1.6, 0, Math.PI * 2);
    ctx.arc(6, -4, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (e.kind === 'splitter') {
    drawGlowCircle(ctx, e.x, e.y, e.radius, COLORS.splitter, 0.45);
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(e.rot);
    ctx.fillStyle = flash ? '#ffffff' : COLORS.splitter;
    ctx.strokeStyle = '#ff9ec7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * e.radius;
      const py = Math.sin(a) * e.radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.rotate(-e.rot);
    ctx.fillStyle = '#fff0f6';
    ctx.beginPath();
    ctx.arc(-7, -4, 3.4, 0, Math.PI * 2);
    ctx.arc(7, -4, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4d0a24';
    ctx.beginPath();
    ctx.arc(-7, -4, 1.6, 0, Math.PI * 2);
    ctx.arc(7, -4, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (e.kind === 'stalker') {
    drawGlowCircle(ctx, e.x, e.y, e.radius, COLORS.stalker, 0.5);
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.rotate(Math.sin(t + e.phase) * 0.15);
    // Spiky shell.
    ctx.fillStyle = flash ? '#ffffff' : COLORS.stalker;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const r = i % 2 === 0 ? e.radius + 8 : e.radius - 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = flash ? '#ffffff' : COLORS.stalkerCore;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();
    // Angry eye.
    ctx.fillStyle = '#3d0f00';
    ctx.beginPath();
    ctx.arc(0, -2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff2e2e';
    ctx.beginPath();
    ctx.arc(0, -2, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawBolt(ctx, b) {
  ctx.strokeStyle = COLORS.bolt;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(b.x - b.vx * 0.02, b.y - b.vy * 0.02);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(b.x, b.y, 3, 0, Math.PI * 2);
  ctx.fill();
}

export function drawEmber(ctx, e, t) {
  drawGlowCircle(ctx, e.x, e.y, e.radius, '#ff5a3c', 0.5);
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(e.x, e.y, e.radius * (0.8 + 0.2 * Math.sin(t * 10)), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.beginPath();
  ctx.arc(e.x, e.y, e.radius * 0.4, 0, Math.PI * 2);
  ctx.fill();
}

export function drawPickup(ctx, p, t) {
  const bob = Math.sin(t * 3 + p.bob) * 3;
  if (p.kind === 'stardust') {
    drawGlowCircle(ctx, p.x, p.y + bob, p.radius, COLORS.stardust, 0.5);
    ctx.fillStyle = COLORS.stardust;
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    ctx.rotate(t * 1.5);
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      ctx.lineTo(Math.cos(a) * 10, Math.sin(a) * 10);
      ctx.lineTo(Math.cos(a + Math.PI / 4) * 4, Math.sin(a + Math.PI / 4) * 4);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else {
    // Powerup: a glowing capsule with a letter.
    const color = p.type === 'scatter' ? '#ff9ff3' : p.type === 'shield' ? COLORS.heal : '#8ecbff';
    drawGlowCircle(ctx, p.x, p.y + bob, p.radius, color, 0.55);
    ctx.fillStyle = '#0b1030';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y + bob, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.type === 'scatter' ? 'S' : p.type === 'shield' ? 'H' : 'T', p.x, p.y + bob + 1);
  }
}
