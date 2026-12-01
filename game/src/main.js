// VEXLUME — boot, the main loop and the phase state machine.
// Phases: title -> playing -> paused -> playing -> gameover -> (R) playing.
// The loop is a fixed requestAnimationFrame with a clamped dt; the world
// does the simulation, render.js does the drawing.

import { VIEW } from './config.js';
import { makeRng, seedFromUrl } from './random.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { World } from './world.js';
import { drawFrame, makeStars } from './render.js';
import { applyShotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const seed = seedFromUrl();
const rng = makeRng(seed);
const sound = new SoundBank();
const input = new Input(canvas);
const stars = makeStars(makeRng(seed ^ 0x9e3779b9), 130);

const game = {
  phase: 'title', // title | playing | paused | gameover
  world: new World(rng, sound),
  stars,
  best: 0,
  startedAt: 0,
};

function startGame() {
  game.world.reset();
  game.phase = 'playing';
  game.startedAt = performance.now();
  sound.ensure();
  sound.startJingle();
}

function toTitle() {
  game.world.reset();
  game.phase = 'title';
}

// Screenshot / test hooks: read-only state for an automation script, plus
// the ?shot= scene presets from shots.js. Nothing here changes the game.
window.__vexlume = {
  phase: () => game.phase,
  state: () => ({
    phase: game.phase,
    score: game.world.score,
    lives: game.world.lives,
    wave: game.world.wave,
    waveState: game.world.waveState,
    enemies: game.world.enemies.length,
    combo: game.world.combo,
    multiplier: game.world.multiplier,
    gameOver: game.world.gameOver,
    player: { x: game.world.player.x, y: game.world.player.y },
    nearestEnemy: nearestEnemy(),
  }),
  start: () => { if (game.phase === 'title') startGame(); },
};

function nearestEnemy() {
  const p = game.world.player;
  let best = null;
  let bd = Infinity;
  for (const e of game.world.enemies) {
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < bd) { bd = d; best = { x: e.x, y: e.y, kind: e.kind }; }
  }
  return best;
}

function updateStatusLine() {
  const el = document.getElementById('status');
  if (!el) return;
  const w = game.world;
  el.textContent =
    game.phase === 'title'
      ? 'VEXLUME title screen. Press Enter to start.'
      : game.phase === 'gameover'
        ? `Game over. Final score ${w.score}, reached wave ${w.wave}. Press R to play again.`
        : `Score ${w.score}, lives ${w.lives}, wave ${w.wave}, combo ${w.combo}.`;
}

// Apply a ?shot= scene preset (title / play / wave / end) before the loop.
applyShotScene(game, { startGame, seed });

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0.0001, (now - last) / 1000));
  last = now;

  // Global keys, handled in every phase.
  if (input.wasPressed('KeyM')) sound.setMuted(!sound.muted);
  if (input.wasPressed('KeyP') && (game.phase === 'playing' || game.phase === 'paused')) {
    game.phase = game.phase === 'playing' ? 'paused' : 'playing';
  }

  if (game.phase === 'title') {
    game.world.time += dt; // keep the sky alive behind the title
    if (input.wasPressed('Enter') || input.wasPressed('Space') || input.wasClicked()) {
      startGame();
    }
  } else if (game.phase === 'playing') {
    sound.ensure();
    game.world.update(dt, input);
    if (game.world.gameOver) {
      game.phase = 'gameover';
      if (game.world.score > game.best) game.best = game.world.score;
    }
  } else if (game.phase === 'gameover') {
    game.world.update(dt, input);
    if (input.wasPressed('KeyR') || input.wasClicked()) startGame();
  } else if (game.phase === 'paused') {
    // Frozen: nothing updates, the frame is redrawn as-is.
  }

  drawFrame(ctx, game);
  updateStatusLine();
  input.consume();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
