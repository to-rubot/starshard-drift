// STARSHARD DRIFT — game flow and rules. Owns the state, the frame loop,
// movement, combat, the shard-chain scoring and the wave cycle. Drawing
// is render.js; the things being drawn are entities.js.

import { GRAZE, MULTIPLIER, PLAYER, POWERUP, SHARD, VIEW, WAVE } from './config.js';
import {
  burst, circlesTouch, createBullet, createPlayer, createPowerup,
  createShard, createSpit, distanceBetween, stepParticles,
} from './entities.js';
import { bindInput, endFrameInput, input, moveAxis, wantsDash, wantsFire } from './input.js';
import { makeRandom } from './random.js';
import { drawWorld } from './render.js';
import { setupShotScene } from './shots.js';
import { spawnNext, splitIntoMotes, waveBudget } from './waves.js';
import {
  initAudio, soundDash, soundExplode, soundGraze, soundHit, soundHurt,
  soundPickup, soundPowerup, soundShoot,
} from './audio.js';

const WAVE_TIPS = {
  1: 'Grab the gold shards before they fade!',
  2: 'Splitters burst into motes — keep your distance.',
  3: 'Orbiters circle you. Cut across their ring.',
  4: 'Spitters shoot back. Dash through their fire!',
  5: 'Plated husks wear a white ring — one extra hit.',
  6: 'The drift deepens. Trust your dash.',
};

export function createState(seed) {
  return {
    rng: makeRandom(seed),
    time: 0,
    mode: 'start',           // start | play | over
    paused: false,
    player: createPlayer(),
    bullets: [], spits: [], enemies: [], shards: [], powerups: [], particles: [],
    score: 0, hiScore: 0, lives: PLAYER.startLives,
    wave: 1, spawnLeft: 0, spawnTimer: 0, breather: 0, waveBanner: 0,
    waveTip: WAVE_TIPS[1],
    chain: 0, chainTimer: 0, multiplier: 1,
    stats: { shards: 0, grazes: 0, kills: 0, bestChain: 0 },
    shake: 0,
  };
}

export function startRun(state) {
  const hi = state.hiScore;
  Object.assign(state, createState((Math.random() * 1e9) | 0));
  state.hiScore = hi;
  state.mode = 'play';
  beginWave(state, 1);
}

export function beginWave(state, wave) {
  state.wave = wave;
  state.spawnLeft = waveBudget(wave);
  state.spawnTimer = 0.4;
  state.waveBanner = 2.0;
  state.waveTip = WAVE_TIPS[Math.min(wave, 6)] || 'The drift deepens. Trust your dash.';
}

function addScore(state, base) {
  state.score += base * state.multiplier;
}

function growChain(state, amount) {
  state.chain += amount;
  state.chainTimer = SHARD.chainWindow;
  state.stats.bestChain = Math.max(state.stats.bestChain, Math.floor(state.chain));
  state.multiplier = Math.min(MULTIPLIER.max, 1 + Math.floor(state.chain / MULTIPLIER.chainPerStep));
}

function updatePlayer(state, dt) {
  const p = state.player;
  const axis = moveAxis();
  const len = Math.hypot(axis.x, axis.y) || 1;

  p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  p.shieldTimer = Math.max(0, p.shieldTimer - dt);
  p.rapidTimer = Math.max(0, p.rapidTimer - dt);
  p.spreadTimer = Math.max(0, p.spreadTimer - dt);

  if (wantsDash() && p.dashCooldown <= 0 && p.dashTimer <= 0) {
    p.dashTimer = PLAYER.dashTime;
    p.dashCooldown = PLAYER.dashCooldown;
    p.dashDirX = axis.x !== 0 || axis.y !== 0 ? axis.x / len : Math.cos(p.angle);
    p.dashDirY = axis.x !== 0 || axis.y !== 0 ? axis.y / len : Math.sin(p.angle);
    soundDash();
  }

  if (p.dashTimer > 0) {
    p.dashTimer -= dt;
    p.vx = p.dashDirX * PLAYER.dashSpeed;
    p.vy = p.dashDirY * PLAYER.dashSpeed;
  } else {
    p.vx = (axis.x / len) * PLAYER.speed * (axis.x || axis.y ? 1 : 0);
    p.vy = (axis.y / len) * PLAYER.speed * (axis.x || axis.y ? 1 : 0);
  }
  p.x = clamp(p.x + p.vx * dt, 24, VIEW.width - 24);
  p.y = clamp(p.y + p.vy * dt, VIEW.hudHeight + 24, VIEW.height - 24);
  p.angle = Math.atan2(input.mouseY - p.y, input.mouseX - p.x);

  p.fireTimer -= dt;
  if (wantsFire() && p.fireTimer <= 0) {
    p.fireTimer = p.rapidTimer > 0 ? PLAYER.fireInterval * 0.45 : PLAYER.fireInterval;
    fireBolts(state);
  }
}

function fireBolts(state) {
  const p = state.player;
  const angles = p.spreadTimer > 0
    ? [p.angle - 0.14, p.angle, p.angle + 0.14]
    : [p.angle];
  for (const angle of angles) {
    state.bullets.push(createBullet(
      p.x + Math.cos(angle) * 18, p.y + Math.sin(angle) * 18, angle));
  }
  soundShoot();
}

function updateEnemies(state, dt) {
  const p = state.player;
  for (const e of state.enemies) {
    e.age += dt;
    e.flash = Math.max(0, e.flash - dt);
    const speed = (e.speedScale || 1);
    const toPlayer = Math.atan2(p.y - e.y, p.x - e.x);
    if (e.kind === 'chaser') {
      e.vx = Math.cos(toPlayer) * 88 * speed;
      e.vy = Math.sin(toPlayer) * 88 * speed;
      e.angle = toPlayer;
    } else if (e.kind === 'mote') {
      // A mote keeps the burst velocity from its splitter for a moment,
      // then turns and homes in — a short, readable threat.
      if (e.age > 0.45) {
        e.vx = Math.cos(toPlayer) * 128 * speed;
        e.vy = Math.sin(toPlayer) * 128 * speed;
      }
      e.angle = Math.atan2(e.vy, e.vx);
    } else if (e.kind === 'splitter') {
      e.vx = Math.cos(toPlayer) * 62 * speed;
      e.vy = Math.sin(toPlayer) * 62 * speed;
      e.angle += e.spin * dt;
    } else if (e.kind === 'orbiter') {
      e.orbitPhase += dt * 2.4;
      const orbit = toPlayer + Math.PI / 2;
      const dist = distanceBetween(e, p);
      const radial = dist > 170 ? 1 : dist < 120 ? -1 : 0;
      e.vx = (Math.cos(orbit) * 96 + Math.cos(toPlayer) * radial * 60) * speed;
      e.vy = (Math.sin(orbit) * 96 + Math.sin(toPlayer) * radial * 60) * speed;
      e.angle += dt * 3;
    } else if (e.kind === 'spitter') {
      const dist = distanceBetween(e, p);
      const approach = dist > 260 ? 1 : 0;
      e.vx = Math.cos(toPlayer) * 54 * speed * approach;
      e.vy = Math.sin(toPlayer) * 54 * speed * approach;
      e.angle = toPlayer;
      e.spitTimer -= dt;
      if (e.spitTimer <= 0 && dist < 430 && p.alive) {
        e.spitTimer = 2.3;
        state.spits.push(createSpit(e.x, e.y, toPlayer));
      }
    }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.x = clamp(e.x, 16, VIEW.width - 16);
    e.y = clamp(e.y, VIEW.hudHeight + 14, VIEW.height - 16);
  }
}

function updateCombat(state, dt) {
  const p = state.player;

  for (const b of state.bullets) {
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.x < 0 || b.x > VIEW.width || b.y < 0 || b.y > VIEW.height) b.dead = true;
  }
  for (const s of state.spits) {
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (s.x < 0 || s.x > VIEW.width || s.y < 0 || s.y > VIEW.height) s.dead = true;
  }

  // Bolts versus husks.
  for (const b of state.bullets) {
    if (b.dead) continue;
    for (const e of state.enemies) {
      if (e.dead || !circlesTouch(b, e)) continue;
      b.dead = true;
      e.hp -= 1;
      e.flash = 0.08;
      soundHit();
      if (e.hp <= 0) killEnemy(state, e);
      break;
    }
  }

  // Shards drift in and pay out.
  for (const shard of state.shards) {
    shard.age += dt;
    shard.spin += dt * 3;
    shard.x += shard.vx * dt; shard.y += shard.vy * dt;
    shard.vx *= 0.94; shard.vy *= 0.94;
    const d = distanceBetween(shard, p);
    if (p.alive && d < SHARD.magnetRange) {
      const pull = Math.atan2(p.y - shard.y, p.x - shard.x);
      shard.x += Math.cos(pull) * SHARD.magnetSpeed * dt;
      shard.y += Math.sin(pull) * SHARD.magnetSpeed * dt;
    }
    if (shard.age > SHARD.lifetime) shard.dead = true;
    if (p.alive && circlesTouch(shard, p)) {
      shard.dead = true;
      state.stats.shards += 1;
      growChain(state, 1);
      addScore(state, SHARD.baseValue);
      soundPickup(state.chain);
      burst(state.particles, shard.x, shard.y, '#ffd43b', 5, state.rng, 120);
    }
  }

  // Powerups.
  for (const up of state.powerups) {
    up.age += dt;
    if (up.age > POWERUP.lifetime) up.dead = true;
    if (p.alive && circlesTouch(up, p)) {
      up.dead = true;
      if (up.kind === 'rapid') p.rapidTimer = POWERUP.rapidTime;
      if (up.kind === 'spread') p.spreadTimer = POWERUP.spreadTime;
      if (up.kind === 'life') state.lives = Math.min(5, state.lives + 1);
      addScore(state, 50);
      soundPowerup();
    }
  }

  // Danger: contact and spit, with graze detection on the way past.
  if (p.alive && p.shieldTimer <= 0 && p.dashTimer <= 0) {
    for (const e of state.enemies) {
      if (!e.dead && circlesTouch(e, p)) { hurtPlayer(state); break; }
    }
  }
  if (p.alive && p.shieldTimer <= 0 && p.dashTimer <= 0) {
    for (const s of state.spits) {
      if (!s.dead && circlesTouch(s, p)) { s.dead = true; hurtPlayer(state); break; }
    }
  }
  if (p.alive) {
    for (const e of state.enemies) {
      if (!e.grazed && !e.dead) {
        const d = distanceBetween(e, p);
        if (d < GRAZE.range + e.radius && d > e.radius + p.radius) {
          e.grazed = true;
          registerGraze(state, e.x, e.y);
        }
      }
    }
    for (const s of state.spits) {
      if (!s.grazed && !s.dead) {
        const d = distanceBetween(s, p);
        if (d < GRAZE.range && d > s.radius + p.radius) {
          s.grazed = true;
          registerGraze(state, s.x, s.y);
        }
      }
    }
  }

  state.bullets = state.bullets.filter((b) => !b.dead);
  state.spits = state.spits.filter((s) => !s.dead);
  state.enemies = state.enemies.filter((e) => !e.dead);
  state.shards = state.shards.filter((s) => !s.dead);
  state.powerups = state.powerups.filter((u) => !u.dead);
}

function registerGraze(state, x, y) {
  state.stats.grazes += 1;
  growChain(state, GRAZE.chainBoost);
  addScore(state, GRAZE.value);
  soundGraze();
  burst(state.particles, x, y, '#5eead4', 3, state.rng, 90);
}

function killEnemy(state, e) {
  e.dead = true;
  state.stats.kills += 1;
  addScore(state, e.score);
  soundExplode();
  burst(state.particles, e.x, e.y, e.color, 14, state.rng);
  if (e.kind === 'splitter') splitIntoMotes(state, e);
  const drops = e.kind === 'splitter' ? 3 : e.kind === 'mote' ? 1 : 2;
  if (state.rng() < POWERUP.dropChance) {
    const kinds = ['rapid', 'spread', 'life'];
    const kind = state.lives < PLAYER.startLives && state.rng() < 0.3
      ? 'life' : kinds[Math.floor(state.rng() * 2)];
    state.powerups.push(createPowerup(kind, e.x, e.y));
  } else {
    for (let i = 0; i < drops; i++) state.shards.push(createShard(e.x, e.y, state.rng));
  }
}

function hurtPlayer(state) {
  const p = state.player;
  state.lives -= 1;
  state.chain = 0;
  state.multiplier = 1;
  state.shake = 0.35;
  soundHurt();
  burst(state.particles, p.x, p.y, '#2ee6c8', 22, state.rng, 260);
  if (state.lives <= 0) {
    p.alive = false;
    state.mode = 'over';
    state.hiScore = Math.max(state.hiScore, state.score);
  } else {
    p.x = VIEW.width / 2;
    p.y = VIEW.height - 150;
    p.shieldTimer = PLAYER.respawnShield;
  }
}

function updateWaveFlow(state, dt) {
  state.waveBanner = Math.max(0, state.waveBanner - dt);
  if (state.spawnLeft > 0) {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) spawnNext(state);
  } else if (state.enemies.length === 0) {
    state.breather -= dt;
    if (state.breather <= 0) {
      state.breather = WAVE.breather;
      beginWave(state, state.wave + 1);
    }
  } else {
    state.breather = WAVE.breather;
  }
}

export function update(state, dt) {
  state.time += dt;
  state.shake = Math.max(0, state.shake - dt);
  if (state.mode !== 'play' || state.paused) {
    state.particles = stepParticles(state.particles, dt);
    return;
  }
  if (state.chainTimer > 0) {
    state.chainTimer -= dt;
    if (state.chainTimer <= 0) {
      state.chain = 0;
      state.multiplier = 1;
    }
  }
  updatePlayer(state, dt);
  updateEnemies(state, dt);
  updateCombat(state, dt);
  updateWaveFlow(state, dt);
  state.particles = stepParticles(state.particles, dt);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// --- Boot -----------------------------------------------------------------

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const state = createState(seed);
bindInput(canvas);

const shotName = params.get('shot');
if (shotName) {
  setupShotScene(state, shotName);
  drawWorld(ctx, state);
} else {
  // Attract mode (?attract=1): the cabinet plays itself, the way arcade
  // machines demo the game on the title screen's behalf — handy for a
  // hands-free smoke test of the full loop, too.
  const attract = params.has('attract');
  if (attract) startRun(state);
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    if (attract) {
      input.mouseDown = true;
      input.mouseX = VIEW.width / 2 + Math.cos(now / 700) * 280;
      input.mouseY = VIEW.height / 2 + Math.sin(now / 900) * 210;
      input.keys.add(now % 2400 < 1200 ? 'KeyD' : 'KeyA');
      if (state.mode === 'over') startRun(state);
    }
    if (input.pressed.has('Enter') || (input.mouseDown && state.mode !== 'play')) {
      initAudio();
      if (state.mode === 'start' || state.mode === 'over') startRun(state);
    }
    if (input.pressed.has('KeyP') && state.mode === 'play') state.paused = !state.paused;
    if (input.pressed.has('KeyM')) initAudio();
    update(state, dt);
    ctx.save();
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * 8 * state.shake, (Math.random() - 0.5) * 8 * state.shake);
    }
    drawWorld(ctx, state);
    ctx.restore();
    endFrameInput();
    requestAnimationFrame(frame);
  };
  canvas.addEventListener('mousedown', initAudio);
  window.addEventListener('keydown', initAudio, { once: true });
  requestAnimationFrame(frame);
}
