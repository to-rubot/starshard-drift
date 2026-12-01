// Staged scenes for the screenshots (?shot=play|wave|start|end&seed=7).
// Each scene builds a real game state with the game's own rules — fixed
// seed, fixed steps — so a screenshot is a true render of the game,
// identical every time it is taken.

import { createEnemy, createPowerup, createShard } from './entities.js';
import { beginWave } from './main.js';

function stageCommon(state) {
  state.mode = 'play';
  state.hiScore = 128450;
  const p = state.player;
  p.x = 470; p.y = 520; p.angle = -0.9;
  state.bullets.push(
    { x: 520, y: 470, vx: 0, vy: 0, radius: 4, dead: false },
    { x: 548, y: 446, vx: 0, vy: 0, radius: 4, dead: false },
    { x: 576, y: 422, vx: 0, vy: 0, radius: 4, dead: false },
  );
}

function stagePlay(state) {
  stageCommon(state);
  state.score = 18450;
  state.lives = 3;
  state.chain = 9; state.multiplier = 3;
  beginWave(state, 3);
  state.spawnLeft = 0;
  state.waveBanner = 0;
  const spots = [
    ['chaser', 640, 300], ['chaser', 250, 260], ['splitter', 720, 180],
    ['orbiter', 330, 430], ['mote', 590, 380], ['mote', 610, 350],
  ];
  for (const [kind, x, y] of spots) {
    const e = createEnemy(kind, x, y, state.rng);
    e.angle = Math.atan2(state.player.y - y, state.player.x - x);
    state.enemies.push(e);
  }
  for (let i = 0; i < 5; i++) {
    const s = createShard(430 + i * 26, 585 - Math.abs(i - 2) * 14, state.rng);
    s.vx = 0; s.vy = 0;
    state.shards.push(s);
  }
  state.powerups.push(createPowerup('spread', 800, 470));
}

function stageWave(state) {
  stageCommon(state);
  state.score = 47200;
  state.lives = 2;
  state.chain = 17; state.multiplier = 5;
  state.player.rapidTimer = 5.5;
  beginWave(state, 5);
  state.spawnLeft = 4;
  state.waveBanner = 1.6;
  const spots = [
    ['spitter', 180, 200], ['spitter', 790, 230], ['chaser', 480, 130],
    ['splitter', 640, 420], ['orbiter', 260, 480],
  ];
  for (const [kind, x, y] of spots) {
    const e = createEnemy(kind, x, y, state.rng);
    if (kind === 'splitter') { e.plated = true; e.hp = 5; e.maxHp = 5; }
    state.enemies.push(e);
  }
  state.spits.push(
    { x: 300, y: 260, vx: 0, vy: 0, radius: 5, dead: false, grazed: false },
    { x: 690, y: 300, vx: 0, vy: 0, radius: 5, dead: false, grazed: false },
  );
  for (let i = 0; i < 3; i++) {
    const s = createShard(520 + i * 30, 600, state.rng);
    s.vx = 0; s.vy = 0;
    state.shards.push(s);
  }
}

function stageEnd(state) {
  stageCommon(state);
  state.mode = 'over';
  state.score = 86420;
  state.lives = 0;
  state.wave = 7;
  state.player.alive = false;
  state.stats = { shards: 212, grazes: 46, kills: 168, bestChain: 23 };
  state.enemies.push(createEnemy('chaser', 300, 300, state.rng));
  state.enemies.push(createEnemy('orbiter', 660, 380, state.rng));
}

export function setupShotScene(state, name) {
  if (name === 'play') stagePlay(state);
  else if (name === 'wave') stageWave(state);
  else if (name === 'end') stageEnd(state);
  else state.mode = 'start'; // 'start' and anything else: the title screen
  state.time = 1.25;
}
