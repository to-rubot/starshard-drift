// The moving things of STARSHARD DRIFT: the player's shard-rider, its
// bolts, the five husk kinds, the starshards they drop, enemy spit,
// powerups and particles. Pure state and motion — drawing lives in
// render.js and the rules that tie them together live in main.js.

import { ENEMY, PLAYER, VIEW } from './config.js';
import { randomRange } from './random.js';

export function createPlayer() {
  return {
    x: VIEW.width / 2, y: VIEW.height - 150,
    vx: 0, vy: 0, angle: -Math.PI / 2,
    radius: PLAYER.radius,
    fireTimer: 0, dashTimer: 0, dashCooldown: 0,
    dashDirX: 0, dashDirY: -1,
    shieldTimer: 0, rapidTimer: 0, spreadTimer: 0,
    alive: true,
  };
}

export function createBullet(x, y, angle) {
  return {
    x, y,
    vx: Math.cos(angle) * PLAYER.bulletSpeed,
    vy: Math.sin(angle) * PLAYER.bulletSpeed,
    radius: PLAYER.bulletRadius, dead: false,
  };
}

export function createSpit(x, y, angle) {
  return {
    x, y,
    vx: Math.cos(angle) * ENEMY.spitSpeed,
    vy: Math.sin(angle) * ENEMY.spitSpeed,
    radius: ENEMY.spitRadius, dead: false, grazed: false,
  };
}

export function createEnemy(kind, x, y, rng) {
  const spec = ENEMY[kind];
  return {
    kind, x, y, vx: 0, vy: 0,
    radius: spec.radius, hp: spec.hp, maxHp: spec.hp,
    score: spec.score, color: spec.color,
    angle: randomRange(rng, 0, Math.PI * 2),
    spin: randomRange(rng, -1.4, 1.4),
    orbitPhase: randomRange(rng, 0, Math.PI * 2),
    spitTimer: randomRange(rng, 0.8, ENEMY.spitInterval),
    grazed: false, flash: 0, dead: false, age: 0,
  };
}

export function createShard(x, y, rng) {
  const angle = randomRange(rng, 0, Math.PI * 2);
  const speed = randomRange(rng, 30, 110);
  return {
    x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    radius: 7, age: 0, dead: false,
    spin: randomRange(rng, 0, Math.PI * 2),
  };
}

export function createPowerup(kind, x, y) {
  return { kind, x, y, radius: 11, age: 0, dead: false };
}

export function burst(particles, x, y, color, count, rng, speed = 190) {
  for (let i = 0; i < count; i++) {
    const angle = randomRange(rng, 0, Math.PI * 2);
    const v = randomRange(rng, speed * 0.25, speed);
    particles.push({
      x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v,
      life: randomRange(rng, 0.25, 0.6), age: 0,
      radius: randomRange(rng, 1.5, 3.5), color,
    });
  }
}

export function stepParticles(particles, dt) {
  for (const p of particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.92; p.vy *= 0.92;
  }
  return particles.filter((p) => p.age < p.life);
}

export function distanceBetween(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function circlesTouch(a, b) {
  return distanceBetween(a, b) < a.radius + b.radius;
}
