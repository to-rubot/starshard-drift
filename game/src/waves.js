// Wave design: what spawns, from where, and how the pressure escalates.
// A wave is a budget of enemies let in a few at a time from the arena
// edges. New husk kinds join as the waves climb, and every kind gets a
// little faster and tougher — readable escalation, never a wall.

import { ENEMY, VIEW, WAVE } from './config.js';
import { createEnemy } from './entities.js';
import { pickWeighted, randomRange } from './random.js';

export function waveBudget(wave) {
  return WAVE.baseBudget + (wave - 1) * WAVE.budgetPerWave;
}

export function waveComposition(wave) {
  const table = [{ kind: 'chaser', weight: 10 }];
  if (wave >= 2) table.push({ kind: 'splitter', weight: 5 });
  if (wave >= 3) table.push({ kind: 'orbiter', weight: 5 });
  if (wave >= 4) table.push({ kind: 'spitter', weight: 4 });
  if (wave >= 6) table.push({ kind: 'chaser', weight: 4 }); // chasers surge late
  return table;
}

export function speedScale(wave) {
  return 1 + Math.min(0.55, (wave - 1) * 0.055);
}

export function hpBonus(wave) {
  // From wave 5 on, one in three husks is plated and takes an extra hit.
  return wave >= 5 ? 1 : 0;
}

function spawnPoint(rng) {
  // Enemies enter from the top and side edges, never on top of the player.
  const edge = Math.floor(rng() * 3);
  const margin = 36;
  if (edge === 0) return { x: randomRange(rng, margin, VIEW.width - margin), y: -24 };
  if (edge === 1) return { x: -24, y: randomRange(rng, VIEW.hudHeight + 30, VIEW.height * 0.55) };
  return { x: VIEW.width + 24, y: randomRange(rng, VIEW.hudHeight + 30, VIEW.height * 0.55) };
}

export function spawnNext(state) {
  const rng = state.rng;
  const kind = pickWeighted(rng, waveComposition(state.wave));
  const point = spawnPoint(rng);
  const enemy = createEnemy(kind, point.x, point.y, rng);
  if (hpBonus(state.wave) > 0 && rng() < 0.34) {
    enemy.hp += hpBonus(state.wave);
    enemy.maxHp = enemy.hp;
    enemy.plated = true;
  }
  enemy.speedScale = speedScale(state.wave);
  state.enemies.push(enemy);
  state.spawnLeft -= 1;
  state.spawnTimer = Math.max(0.34, WAVE.spawnInterval - state.wave * 0.035);
}

export function splitIntoMotes(state, enemy) {
  // A destroyed splitter bursts into three fast little motes.
  for (let i = 0; i < 3; i++) {
    const mote = createEnemy('mote', enemy.x, enemy.y, state.rng);
    const angle = (i / 3) * Math.PI * 2 + enemy.angle;
    mote.vx = Math.cos(angle) * ENEMY.mote.speed;
    mote.vy = Math.sin(angle) * ENEMY.mote.speed;
    mote.speedScale = enemy.speedScale;
    state.enemies.push(mote);
  }
}
