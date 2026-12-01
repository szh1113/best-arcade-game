// VEXLUME — screenshot scene presets, driven by ?shot= in the URL.
// These only pick a starting scene through the game's own code paths; they
// never draw fake frames. Playwright drives the real input from there.
//
//   ?shot=start  title screen
//   ?shot=play   start the game immediately (wave 1, fresh score)
//   ?shot=wave   jump to a later wave through the real wave spawner, with
//                the score a player would have banked getting there
//   ?shot=end    play badly on purpose is done by the driver, not here
//
// ?seed= (see random.js) keeps the spawns repeatable.

export function applyShotScene(game, hooks) {
  let shot = null;
  try {
    shot = new URLSearchParams(window.location.search).get('shot');
  } catch {
    shot = null;
  }
  if (!shot) return;
  if (shot === 'start') return; // title screen is the default
  if (shot === 'play') {
    hooks.startGame();
    return;
  }
  if (shot === 'wave') {
    hooks.startGame();
    const w = game.world;
    // Bank the score of the waves already "cleared" so the HUD reads like a
    // real mid-game: wave-clear bonuses plus a typical kill tally.
    let banked = 0;
    for (let n = 1; n <= 4; n++) banked += 100 * n;
    w.score = banked + 4860;
    w.kills = 57;
    w.maxCombo = 14;
    // Start wave 5 through the real spawner, then top the queue up so the
    // screen is dense right away.
    w.startWave(5);
    for (let i = 0; i < 10; i++) w.spawnOne();
    return;
  }
  // Unknown ?shot= values are ignored: the title screen shows.
}
