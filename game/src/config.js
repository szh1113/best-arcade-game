// VEXLUME — tuning, difficulty curve and palette.
// One job: every number the game balances on lives here, so the curve can be
// read (and retuned) without touching logic.

export const VIEW = { width: 1280, height: 720 };

export const COLORS = {
  skyTop: '#070a24',
  skyMid: '#12164a',
  skyBottom: '#1d1450',
  star: '#cfe4ff',
  player: '#7df9ff',
  playerCore: '#eaffff',
  bolt: '#aefcff',
  wisp: '#b678ff',
  wispCore: '#e3c8ff',
  splitter: '#ff5fa2',
  stalker: '#ff7a3c',
  stalkerCore: '#ffd166',
  stardust: '#ffe066',
  text: '#f4f7ff',
  dim: '#9aa7d8',
  danger: '#ff4d6d',
  heal: '#7dffa8',
};

export const PLAYER = {
  radius: 16,
  speed: 340, // px per second
  fireInterval: 0.14, // seconds between bolts
  boltSpeed: 720,
  boltRadius: 5,
  dashSpeed: 900,
  dashTime: 0.16,
  dashCooldown: 1.1,
  invulnerableAfterHit: 2.0,
  maxLives: 3,
};

export const SCORE = {
  wisp: 100,
  wispSmall: 50,
  splitter: 150,
  stalker: 300,
  stardust: 25,
  graze: 15,
  waveClear: 100, // times the wave number just cleared
  comboWindow: 3.0, // seconds a kill keeps the combo alive
  comboStep: 5, // every 5 combo adds +1 multiplier
  maxMultiplier: 5,
};

// Wave n: how many wisps / splitters / stalkers spawn, and how fast they are.
export function wavePlan(n) {
  const wisps = 5 + 3 * n;
  const splitters = n >= 2 ? 1 + Math.floor(n / 2) : 0;
  const stalkers = n >= 3 ? Math.floor((n - 1) / 2) : 0;
  const speed = 1 + 0.09 * (n - 1); // enemy speed multiplier
  const enemyFire = n >= 3 ? 0.9 + 0.12 * n : 0; // stalker shots per second
  return { wisps, splitters, stalkers, speed, enemyFire, total: wisps + splitters + stalkers };
}

export const POWERUPS = {
  scatterTime: 12, // seconds of 3-way bolts
  slowTime: 8, // seconds of halved enemy speed
  dropChance: 0.12, // chance a kill drops a powerup
};

export const GRAZE_RADIUS = 46; // enemy bullet inside this ring but outside the player grazes
