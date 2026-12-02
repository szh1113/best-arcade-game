[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/szh1113/best-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/szh1113/best-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# VEXLUME — Guard the Last Lighthouse

An original top-down arcade shooter, made for the
[best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000)
bounty on make.fun. You are a Vexling — a little beast of living light —
guarding the last lighthouse of the night sky against the gloom wisps that
pour out of the dark.

## How to play

Open `game/index.html` in a desktop browser. No install, no network
requests, everything runs from the static files.

- **WASD / arrow keys** — move
- **Mouse** — aim
- **Hold left click** — fire light bolts
- **Space** — dash (a short burst of speed with invulnerability frames)
- **P** — pause, **M** — mute, **R** — restart after game over

Blast wisps, splitters (they burst into two small wisps) and stalkers
(big, and they spit ember shots). Kills drop **stardust** (+25, magnetized
toward you) and sometimes a powerup: **Scatter** (3-way bolts),
**Shield** (absorbs one hit), **Slow** (halves enemy speed). Chain kills
to build a **combo** up to x5, and **graze** enemy embers — let them pass
close by — for bonus points. You have 3 lives; lose them all and the light
fades. Waves get denser and faster, and each cleared wave pays a bonus.

## What is in the game

- Canvas 2D hand-drawn vector sprites with glow, particles, screen shake,
  hitstop freeze-frames, floating score text, dash afterimages, wave
  banners and a sweeping lighthouse beam
- All sound synthesized live with WebAudio (shots, explosions, a rising
  pickup scale, graze ticks, wave horns, a game-over melody, a night drone)
- Seeded RNG: add `?seed=1234` to the URL to replay the same spawns
- `?shot=start|play|wave` scene presets for screenshots (see `game/src/shots.js`)

## Layout

- `game/index.html` — the page
- `game/src/config.js` — tuning and the difficulty curve
- `game/src/random.js` — seeded RNG
- `game/src/audio.js` — WebAudio synthesized sound
- `game/src/input.js` — keyboard + mouse
- `game/src/entities.js` — player, enemies, bolts, pickups, particles
- `game/src/world.js` — waves, collisions, scoring, combo, lives
- `game/src/render.js` — drawing, HUD, title / pause / game-over screens
- `game/src/main.js` — boot, main loop, phase state machine
- `game/src/shots.js` — screenshot scene presets
- `main.ts` — hands the game, screenshots and dossier in to make.fun
- `vendor/makefun-game.ts` — the make.fun library, copied from the kit

## License

MIT — see `LICENSE`.
