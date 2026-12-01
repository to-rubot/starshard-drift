// STARSHARD DRIFT — tuning constants. Every number that shapes the feel
// of the game lives here so the balance can be read at a glance.

export const VIEW = { width: 960, height: 720, hudHeight: 56 };

export const PLAYER = {
  radius: 13,
  speed: 265,            // px per second
  startLives: 3,
  fireInterval: 0.16,    // seconds between shots
  bulletSpeed: 560,
  bulletRadius: 4,
  dashTime: 0.16,        // seconds of dash
  dashSpeed: 880,
  dashCooldown: 1.15,
  respawnShield: 2.2,    // seconds of invulnerability after losing a life
};

export const SHARD = {
  radius: 7,
  lifetime: 6.5,         // seconds before a dropped shard fades away
  blinkAfter: 4.5,       // starts blinking when this old
  magnetRange: 74,       // drifts toward the player inside this range
  magnetSpeed: 340,
  baseValue: 25,
  chainWindow: 2.6,      // pick shards up within this gap to grow the chain
};

export const GRAZE = {
  range: 40,             // an enemy passing this close without hitting grazes
  value: 15,
  chainBoost: 0.5,       // graze adds half a chain step: risk pays
};

export const MULTIPLIER = { max: 8, chainPerStep: 4 }; // 4 chain = +1x

export const ENEMY = {
  chaser:  { radius: 15, speed: 88,  hp: 2, score: 50,  color: '#ff5d73' },
  splitter:{ radius: 19, speed: 62,  hp: 4, score: 80,  color: '#ffb84d' },
  mote:    { radius: 9,  speed: 128, hp: 1, score: 30,  color: '#ff8fab' },
  orbiter: { radius: 14, speed: 96,  hp: 3, score: 90,  color: '#b388ff' },
  spitter: { radius: 16, speed: 54,  hp: 4, score: 120, color: '#4dd0e1' },
  spitInterval: 2.3,
  spitSpeed: 205,
  spitRadius: 5,
};

export const POWERUP = {
  radius: 11,
  lifetime: 9,
  dropChance: 0.11,      // chance an enemy drops one instead of only shards
  rapidTime: 8,
  spreadTime: 8,
};

export const WAVE = {
  breather: 2.4,         // seconds of calm between waves
  baseBudget: 6,         // wave 1 spawns this many enemies in total
  budgetPerWave: 3,
  spawnInterval: 0.85,
};
