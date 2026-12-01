// VEXLUME — the world: waves, collisions, scoring, combo, lives.
// Owns all mutable game state and one update(dt) step. Rendering lives in
// render.js; this file decides what happens, not what it looks like.

import {
  COLORS, PLAYER, SCORE, POWERUPS, GRAZE_RADIUS, wavePlan, VIEW,
} from './config.js';
import {
  createPlayer, createWisp, createSplitter, createStalker, createWispSmall,
  createBolt, createEmber, createStardust, createPowerup, createParticle,
  createFloatText, steerEnemy,
} from './entities.js';

export class World {
  constructor(rng, sound) {
    this.rng = rng;
    this.sound = sound;
    this.reset();
  }

  reset() {
    this.player = createPlayer();
    this.enemies = [];
    this.bolts = [];
    this.embers = [];
    this.pickups = [];
    this.particles = [];
    this.texts = [];
    this.score = 0;
    this.lives = PLAYER.maxLives;
    this.wave = 0;
    this.waveState = 'idle'; // idle | spawning | fighting | clear
    this.waveTimer = 0;
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.kills = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.maxCombo = 0;
    this.multiplier = 1;
    this.shake = 0;
    this.hitstop = 0;
    this.time = 0;
    this.banner = '';
    this.bannerTimer = 0;
    this.grazes = 0;
    this.gameOver = false;
    this.gameOverTimer = 0;
  }

  // ---- waves ---------------------------------------------------------------

  startWave(n) {
    this.wave = n;
    const plan = wavePlan(n);
    this.spawnQueue = [];
    for (let i = 0; i < plan.wisps; i++) this.spawnQueue.push('wisp');
    for (let i = 0; i < plan.splitters; i++) this.spawnQueue.push('splitter');
    for (let i = 0; i < plan.stalkers; i++) this.spawnQueue.push('stalker');
    // Shuffle the queue so the mix arrives in random order.
    for (let i = this.spawnQueue.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng.next() * (i + 1));
      [this.spawnQueue[i], this.spawnQueue[j]] = [this.spawnQueue[j], this.spawnQueue[i]];
    }
    this.waveState = 'spawning';
    this.spawnTimer = 0;
    this.banner = `WAVE ${n}`;
    this.bannerTimer = 2.0;
    this.sound.waveHorn();
  }

  spawnOne() {
    const kind = this.spawnQueue.shift();
    if (!kind) return;
    const plan = wavePlan(this.wave);
    // Spawn at a random arena edge, away from the player.
    let x = 0;
    let y = 0;
    for (let tries = 0; tries < 12; tries++) {
      const edge = this.rng.int(0, 3);
      if (edge === 0) { x = this.rng.range(40, VIEW.width - 40); y = 40; }
      if (edge === 1) { x = this.rng.range(40, VIEW.width - 40); y = VIEW.height - 40; }
      if (edge === 2) { x = 40; y = this.rng.range(40, VIEW.height - 40); }
      if (edge === 3) { x = VIEW.width - 40; y = this.rng.range(40, VIEW.height - 40); }
      if (Math.hypot(x - this.player.x, y - this.player.y) > 260) break;
    }
    if (kind === 'wisp') this.enemies.push(createWisp(this.rng, x, y, plan.speed));
    else if (kind === 'splitter') this.enemies.push(createSplitter(this.rng, x, y, plan.speed));
    else if (kind === 'stalker') this.enemies.push(createStalker(this.rng, x, y, plan.speed));
    this.burst(x, y, kind === 'stalker' ? '#ff7a3c' : '#b678ff', 8, 120, 0.4, 3);
  }

  // ---- scoring ---------------------------------------------------------------

  addScore(base, x, y, label) {
    const pts = base * this.multiplier;
    this.score += pts;
    if (x !== undefined) {
      const jx = x + (Math.random() - 0.5) * 28; // keep clustered kills readable
      this.texts.push(createFloatText(jx, y, `+${pts}`, '#ffe066', 18));
      if (label) this.texts.push(createFloatText(jx, y - 22, label, '#cfe4ff', 13));
    }
    return pts;
  }

  bumpCombo() {
    this.combo += 1;
    this.comboTimer = SCORE.comboWindow;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    this.multiplier = Math.min(SCORE.maxMultiplier, 1 + Math.floor(this.combo / SCORE.comboStep));
  }

  // ---- effects ---------------------------------------------------------------

  burst(x, y, color, count, speed, life, size) {
    for (let i = 0; i < count; i++) {
      this.particles.push(createParticle(x, y, color, speed, life * (0.6 + Math.random() * 0.8), size));
    }
  }

  explode(x, y, color, big) {
    this.burst(x, y, color, big ? 26 : 14, big ? 320 : 220, 0.7, big ? 5 : 4);
    this.burst(x, y, '#ffffff', big ? 10 : 5, 180, 0.4, 3);
    this.shake = Math.max(this.shake, big ? 10 : 5);
    this.hitstop = Math.max(this.hitstop, big ? 0.06 : 0.035);
  }

  killEnemy(e, index) {
    this.enemies.splice(index, 1);
    this.kills += 1;
    this.bumpCombo();
    this.addScore(e.score, e.x, e.y, this.multiplier > 1 ? `x${this.multiplier}` : null);
    const color = e.kind === 'stalker' ? '#ff7a3c' : e.kind === 'splitter' ? '#ff5fa2' : '#b678ff';
    this.explode(e.x, e.y, color, e.kind === 'stalker');
    this.sound.enemyDie();
    // Stardust always drops; powerups sometimes.
    this.pickups.push(createStardust(e.x, e.y));
    if (e.kind === 'splitter') {
      this.enemies.push(createWispSmall(e.x - 14, e.y, 1));
      this.enemies.push(createWispSmall(e.x + 14, e.y, 1));
    }
    if (this.rng.chance(POWERUPS.dropChance)) {
      const type = this.rng.pick(['scatter', 'shield', 'slow']);
      this.pickups.push(createPowerup(e.x, e.y + 18, type));
    }
  }

  hurtPlayer() {
    const p = this.player;
    if (p.invulnerable > 0 || p.dashTimer > 0 || this.gameOver) return;
    if (p.shield) {
      p.shield = false;
      p.invulnerable = 1.2;
      this.burst(p.x, p.y, COLORS.heal, 18, 260, 0.6, 4);
      this.texts.push(createFloatText(p.x, p.y - 30, 'SHIELD!', COLORS.heal, 20));
      this.sound.powerup();
      return;
    }
    this.lives -= 1;
    this.combo = 0;
    this.multiplier = 1;
    this.comboTimer = 0;
    p.invulnerable = PLAYER.invulnerableAfterHit;
    this.shake = 14;
    this.hitstop = 0.09;
    this.burst(p.x, p.y, '#ff4d6d', 24, 320, 0.8, 5);
    this.sound.hurt();
    if (this.lives <= 0) {
      this.gameOver = true;
      this.gameOverTimer = 0;
      p.alive = false;
      this.explode(p.x, p.y, COLORS.player, true);
      this.sound.gameOver();
    }
  }

  // ---- main step ---------------------------------------------------------------

  update(dt, input) {
    this.time += dt;
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      return; // freeze-frame on a kill: everything holds for a beat
    }
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 30);
    if (this.gameOver) {
      this.gameOverTimer += dt;
      this.updateParticles(dt);
      this.updateTexts(dt);
      return;
    }

    const p = this.player;
    const slowMul = p.slowTimer > 0 ? 0.5 : 1;

    // Timers.
    if (p.invulnerable > 0) p.invulnerable -= dt;
    if (p.dashCooldown > 0) p.dashCooldown -= dt;
    if (p.scatterTimer > 0) p.scatterTimer -= dt;
    if (p.slowTimer > 0) p.slowTimer -= dt;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.multiplier = 1;
      }
    }
    for (const g of p.trail) g.life -= dt * 3;
    p.trail = p.trail.filter((g) => g.life > 0);

    // Aim follows the mouse.
    p.angle = Math.atan2(input.mouseY - p.y, input.mouseX - p.x);

    // Dash: Space, short burst of speed with invulnerability frames.
    if (input.wasPressed('Space') && p.dashCooldown <= 0 && p.dashTimer <= 0) {
      const mv = input.moveVector();
      const dx = mv.x !== 0 || mv.y !== 0 ? mv.x : Math.cos(p.angle);
      const dy = mv.x !== 0 || mv.y !== 0 ? mv.y : Math.sin(p.angle);
      p.dashDirX = dx;
      p.dashDirY = dy;
      p.dashTimer = PLAYER.dashTime;
      p.dashCooldown = PLAYER.dashCooldown;
      p.invulnerable = Math.max(p.invulnerable, PLAYER.dashTime + 0.05);
      this.sound.dash();
    }

    // Movement.
    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      p.x += p.dashDirX * PLAYER.dashSpeed * dt;
      p.y += p.dashDirY * PLAYER.dashSpeed * dt;
      p.trail.push({ x: p.x, y: p.y, life: 1 });
    } else {
      const mv = input.moveVector();
      p.x += mv.x * PLAYER.speed * dt;
      p.y += mv.y * PLAYER.speed * dt;
    }
    p.x = Math.max(28, Math.min(VIEW.width - 28, p.x));
    p.y = Math.max(52, Math.min(VIEW.height - 28, p.y));

    // Fire: hold the mouse button; scatter fires three bolts.
    p.fireTimer -= dt;
    if (input.mouseDown && p.fireTimer <= 0) {
      p.fireTimer = PLAYER.fireInterval;
      const spread = p.scatterTimer > 0 ? [-0.22, 0, 0.22] : [0];
      for (const off of spread) {
        this.bolts.push(createBolt(
          p.x + Math.cos(p.angle) * 22,
          p.y + Math.sin(p.angle) * 22,
          p.angle + off,
          PLAYER.boltSpeed,
        ));
      }
      this.sound.shoot();
    }

    // Wave flow.
    if (this.waveState === 'idle') {
      this.waveTimer += dt;
      if (this.waveTimer > 0.8) this.startWave(this.wave + 1);
    } else if (this.waveState === 'spawning') {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.spawnQueue.length > 0) {
        this.spawnOne();
        this.spawnTimer = Math.max(0.25, 0.9 - this.wave * 0.05);
      }
      if (this.spawnQueue.length === 0) this.waveState = 'fighting';
    } else if (this.waveState === 'fighting') {
      if (this.enemies.length === 0) {
        const bonus = SCORE.waveClear * this.wave;
        this.score += bonus;
        this.texts.push(createFloatText(640, 300, `WAVE ${this.wave} CLEAR  +${bonus}`, '#ffe066', 26));
        this.banner = `WAVE ${this.wave} CLEAR`;
        this.bannerTimer = 1.6;
        this.sound.waveClear();
        this.waveState = 'idle';
        this.waveTimer = 0;
      }
    }

    // Enemies.
    const plan = wavePlan(Math.max(1, this.wave));
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      const saveSpeed = e.speed;
      e.speed *= slowMul;
      steerEnemy(e, p, dt, this.time);
      e.speed = saveSpeed;
      // Stalkers spit embers at the player.
      if (e.kind === 'stalker' && plan.enemyFire > 0) {
        e.fireTimer -= dt;
        if (e.fireTimer <= 0) {
          e.fireTimer = 1 / plan.enemyFire;
          const a = Math.atan2(p.y - e.y, p.x - e.x);
          this.embers.push(createEmber(e.x, e.y, a, 190 + this.wave * 6));
        }
      }
      // Touching an enemy hurts.
      if (Math.hypot(e.x - p.x, e.y - p.y) < e.radius + p.radius - 4) {
        this.hurtPlayer();
        // Knock the enemy back a little so one touch is one hit.
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        const d = Math.hypot(dx, dy) || 1;
        e.x += (dx / d) * 30;
        e.y += (dy / d) * 30;
      }
    }

    // Bolts vs enemies.
    for (let bi = this.bolts.length - 1; bi >= 0; bi--) {
      const b = this.bolts[bi];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      let dead = b.life <= 0 || b.x < -20 || b.x > VIEW.width + 20 || b.y < -20 || b.y > VIEW.height + 20;
      if (!dead) {
        for (let ei = this.enemies.length - 1; ei >= 0; ei--) {
          const e = this.enemies[ei];
          if (Math.hypot(e.x - b.x, e.y - b.y) < e.radius + b.radius) {
            e.hp -= 1;
            e.flash = 0.08;
            dead = true;
            this.burst(b.x, b.y, '#aefcff', 4, 160, 0.3, 3);
            if (e.hp <= 0) this.killEnemy(e, ei);
            break;
          }
        }
      }
      if (dead) this.bolts.splice(bi, 1);
    }

    // Embers: graze rewards, hits hurt.
    for (let i = this.embers.length - 1; i >= 0; i--) {
      const em = this.embers[i];
      em.x += em.vx * dt;
      em.y += em.vy * dt;
      em.life -= dt;
      const d = Math.hypot(em.x - p.x, em.y - p.y);
      if (!em.grazed && d < GRAZE_RADIUS && d > p.radius + em.radius) {
        em.grazed = true;
        this.grazes += 1;
        this.addScore(SCORE.graze, em.x, em.y - 14, 'GRAZE');
        this.sound.graze();
      }
      if (d < p.radius + em.radius - 2) {
        this.hurtPlayer();
        this.embers.splice(i, 1);
        continue;
      }
      if (em.life <= 0 || em.x < -30 || em.x > VIEW.width + 30 || em.y < -30 || em.y > VIEW.height + 30) {
        this.embers.splice(i, 1);
      }
    }

    // Pickups drift toward the player when close; collecting scores.
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.life -= dt;
      const d = Math.hypot(pk.x - p.x, pk.y - p.y);
      if (d < 130) {
        const pull = (1 - d / 130) * 520 + 60;
        pk.x += ((p.x - pk.x) / (d || 1)) * pull * dt;
        pk.y += ((p.y - pk.y) / (d || 1)) * pull * dt;
      }
      if (d < p.radius + pk.radius + 4) {
        if (pk.kind === 'stardust') {
          this.addScore(SCORE.stardust, pk.x, pk.y);
          this.sound.pickup(this.combo);
        } else {
          if (pk.type === 'scatter') {
            p.scatterTimer = POWERUPS.scatterTime;
            this.texts.push(createFloatText(p.x, p.y - 34, 'SCATTER SHOT!', '#ff9ff3', 20));
          } else if (pk.type === 'shield') {
            p.shield = true;
            this.texts.push(createFloatText(p.x, p.y - 34, 'SHIELD!', COLORS.heal, 20));
          } else {
            p.slowTimer = POWERUPS.slowTime;
            this.texts.push(createFloatText(p.x, p.y - 34, 'SLOW TIME!', '#8ecbff', 20));
          }
          this.sound.powerup();
        }
        this.pickups.splice(i, 1);
        continue;
      }
      if (pk.life <= 0) this.pickups.splice(i, 1);
    }

    this.updateParticles(dt);
    this.updateTexts(dt);
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.96;
      pt.vy *= 0.96;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
  }

  updateTexts(dt) {
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.y -= 42 * dt;
      t.life -= dt;
      if (t.life <= 0) this.texts.splice(i, 1);
    }
  }
}
