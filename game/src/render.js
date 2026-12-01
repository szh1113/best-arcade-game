// VEXLUME — everything the player sees: the night sky, the lighthouse, the
// entities, the HUD (score top-center, lives in a corner, wave number) and
// the title / pause / game-over screens.

import { COLORS, VIEW } from './config.js';
import { drawPlayer, drawEnemy, drawBolt, drawEmber, drawPickup, drawGlowCircle } from './entities.js';

export function makeStars(rng, count) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rng.range(0, VIEW.width),
      y: rng.range(0, VIEW.height),
      r: rng.range(0.6, 2.2),
      tw: rng.range(0.5, 2.5),
      ph: rng.range(0, Math.PI * 2),
    });
  }
  return stars;
}

function drawBackground(ctx, stars, t, beamAngle) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, COLORS.skyTop);
  g.addColorStop(0.55, COLORS.skyMid);
  g.addColorStop(1, COLORS.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Twinkling stars.
  for (const s of stars) {
    ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * s.tw + s.ph));
    ctx.fillStyle = COLORS.star;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // A distant nebula.
  drawGlowCircle(ctx, 1050, 130, 90, '#5a3fd4', 0.25);
  drawGlowCircle(ctx, 210, 590, 110, '#274b8f', 0.22);

  // The lighthouse the Vexling guards: a small tower at the top-center of
  // the arena, its beam sweeping the dark.
  const lx = 640;
  const ly = 118;
  ctx.save();
  ctx.translate(lx, ly);
  ctx.rotate(beamAngle);
  const beam = ctx.createLinearGradient(0, 0, 420, 0);
  beam.addColorStop(0, 'rgba(255, 240, 160, 0.30)');
  beam.addColorStop(1, 'rgba(255, 240, 160, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(420, -46);
  ctx.lineTo(420, 46);
  ctx.lineTo(0, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#2a2f5e';
  ctx.fillRect(lx - 14, ly - 46, 28, 52);
  ctx.fillStyle = '#3d4480';
  ctx.fillRect(lx - 20, ly + 6, 40, 8);
  drawGlowCircle(ctx, lx, ly - 52, 14, '#ffe9a8', 0.8);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(lx, ly - 52, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fffbe8';
  ctx.beginPath();
  ctx.arc(lx, ly - 52, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Arena edge: a faint ring so the playfield reads at a glance.
  ctx.strokeStyle = 'rgba(154, 167, 216, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 40, VIEW.width - 28, VIEW.height - 54);
}

function drawHud(ctx, world) {
  const p = world.player;
  // Score: big, top-center.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(125, 249, 255, 0.55)';
  ctx.shadowBlur = 14;
  ctx.fillText(String(world.score).padStart(6, '0'), 640, 46);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('S C O R E', 640, 64);

  // Lives: hearts, top-left corner.
  for (let i = 0; i < 3; i++) {
    const x = 36 + i * 34;
    const y = 30;
    ctx.fillStyle = i < world.lives ? '#ff5d7e' : 'rgba(255, 93, 126, 0.22)';
    ctx.beginPath();
    ctx.moveTo(x, y + 8);
    ctx.bezierCurveTo(x - 12, y - 4, x - 6, y - 13, x, y - 5);
    ctx.bezierCurveTo(x + 6, y - 13, x + 12, y - 4, x, y + 8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.textAlign = 'left';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('LIVES', 36, 58);

  // Wave: top-right corner.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`WAVE ${Math.max(1, world.wave)}`, 1244, 42);
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('W A V E', 1244, 62);

  // Combo multiplier under the score.
  if (world.combo >= 2) {
    ctx.textAlign = 'center';
    ctx.fillStyle = world.multiplier > 1 ? '#ffe066' : COLORS.dim;
    ctx.font = `bold ${world.multiplier > 1 ? 24 : 16}px system-ui, sans-serif`;
    ctx.fillText(`COMBO ${world.combo}  x${world.multiplier}`, 640, 92);
  }

  // Active powerup timers, bottom-left.
  let py = VIEW.height - 18;
  ctx.textAlign = 'left';
  ctx.font = 'bold 14px system-ui, sans-serif';
  if (p.scatterTimer > 0) {
    ctx.fillStyle = '#ff9ff3';
    ctx.fillText(`SCATTER ${Math.ceil(p.scatterTimer)}s`, 24, py);
    py -= 20;
  }
  if (p.slowTimer > 0) {
    ctx.fillStyle = '#8ecbff';
    ctx.fillText(`SLOW ${Math.ceil(p.slowTimer)}s`, 24, py);
    py -= 20;
  }
  if (p.shield) {
    ctx.fillStyle = COLORS.heal;
    ctx.fillText('SHIELD READY', 24, py);
  }

  // Dash hint, bottom-right (only while still playing).
  if (!world.gameOver) {
    ctx.textAlign = 'right';
    ctx.fillStyle = p.dashCooldown > 0 ? 'rgba(154,167,216,0.5)' : COLORS.player;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(p.dashCooldown > 0 ? 'DASH …' : 'SPACE — DASH', 1256, VIEW.height - 18);
  }
}

function drawBanner(ctx, text, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(255, 233, 168, 0.7)';
  ctx.shadowBlur = 24;
  ctx.fillText(text, 640, 330);
  ctx.restore();
}

export function drawTitle(ctx, stars, t, best) {
  drawBackground(ctx, stars, t, Math.sin(t * 0.25) * 0.9);
  // A few wisps drifting behind the title for atmosphere.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8ef6ff';
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(125, 249, 255, 0.8)';
  ctx.shadowBlur = 30;
  ctx.fillText('VEXLUME', 640, 250);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.text;
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('Guard the last lighthouse of the night sky.', 640, 296);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('You are a Vexling — a little beast of living light.', 640, 326);
  ctx.fillText('Blast the gloom wisps. Gather stardust. Do not let the dark in.', 640, 352);

  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('WASD / ARROWS — MOVE      MOUSE — AIM      HOLD CLICK — FIRE', 640, 430);
  ctx.fillText('SPACE — DASH (brief invulnerability)      P — PAUSE      M — MUTE', 640, 460);
  ctx.fillStyle = COLORS.stardust;
  ctx.fillText('Graze enemy embers for bonus points · Chain kills for combo x5', 640, 490);

  if (Math.floor(t * 1.6) % 2 === 0) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('— CLICK OR PRESS ENTER TO START —', 640, 560);
  }
  if (best > 0) {
    ctx.fillStyle = COLORS.dim;
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(`BEST SCORE  ${best}`, 640, 606);
  }
  ctx.fillStyle = 'rgba(154, 167, 216, 0.75)';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('VEXLUME — an original arcade game. No network requests. All art and sound made in code.', 640, 690);
}

export function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(4, 6, 20, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8fa8';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(255, 77, 109, 0.6)';
  ctx.shadowBlur = 22;
  ctx.fillText('THE LIGHT FADES', 640, 220);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.dim;
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('The gloom wisps overrun the lighthouse… this time.', 640, 258);

  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('F I N A L   S C O R E', 640, 330);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(255, 224, 102, 0.7)';
  ctx.shadowBlur = 20;
  ctx.fillText(String(world.score), 640, 408);
  ctx.shadowBlur = 0;

  ctx.fillStyle = COLORS.text;
  ctx.font = '21px system-ui, sans-serif';
  ctx.fillText(`Reached WAVE ${world.wave}   ·   ${world.kills} wisps banished   ·   Best combo x${world.maxCombo}`, 640, 462);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText(`Grazes: ${world.grazes}`, 640, 494);

  if (Math.floor(world.gameOverTimer * 1.6) % 2 === 0) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('— PRESS R TO LIGHT THE LANTERN AGAIN —', 640, 570);
  }
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(4, 6, 20, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 48px system-ui, sans-serif';
  ctx.fillText('PAUSED', 640, 340);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('Press P to resume', 640, 382);
}

// ---- the frame ---------------------------------------------------------------

export function drawFrame(ctx, game) {
  const { world, stars } = game;
  const t = world.time;
  ctx.save();
  if (world.shake > 0.3) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  const beamAngle = Math.sin(t * 0.22) * 1.1;
  drawBackground(ctx, stars, t, beamAngle);

  if (game.phase === 'title') {
    drawTitle(ctx, stars, t, game.best);
    ctx.restore();
    return;
  }

  // Entities, back to front.
  for (const pk of world.pickups) drawPickup(ctx, pk, t);
  for (const e of world.enemies) drawEnemy(ctx, e, t);
  for (const em of world.embers) drawEmber(ctx, em, t);
  if (world.player.alive) drawPlayer(ctx, world.player, t);
  for (const b of world.bolts) drawBolt(ctx, b);
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const ft of world.texts) {
    ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
    ctx.fillStyle = ft.color;
    ctx.font = `bold ${ft.size}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.globalAlpha = 1;

  // Hurt vignette while invulnerable after a hit.
  if (world.player.invulnerable > 0.4 && world.player.alive) {
    const a = 0.22 * Math.abs(Math.sin(t * 9));
    const vg = ctx.createRadialGradient(640, 360, 240, 640, 360, 620);
    vg.addColorStop(0, 'rgba(255, 40, 70, 0)');
    vg.addColorStop(1, `rgba(255, 40, 70, ${a})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  drawHud(ctx, world);

  if (world.bannerTimer > 0) {
    drawBanner(ctx, world.banner, Math.min(1, world.bannerTimer));
  }
  if (game.phase === 'gameover') drawGameOver(ctx, world);
  if (game.phase === 'paused') drawPaused(ctx);
  ctx.restore();
}
