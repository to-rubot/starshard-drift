// All drawing for STARSHARD DRIFT. Canvas 2D, bold high-contrast shapes:
// the player is a bright teal dart, each husk kind has its own silhouette
// and colour, starshards are gold diamonds that blink before they fade.

import { GRAZE, MULTIPLIER, SHARD, VIEW } from './config.js';

const stars = [];
for (let i = 0; i < 110; i++) {
  stars.push({
    x: (i * 173.3) % VIEW.width,
    y: (i * 97.7 + 40) % VIEW.height,
    r: (i % 3) * 0.7 + 0.6,
    tw: (i % 5) * 0.4,
  });
}

export function drawWorld(ctx, state) {
  ctx.fillStyle = '#070b1a';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawStarfield(ctx, state.time);
  drawArenaFrame(ctx);
  for (const shard of state.shards) drawShard(ctx, shard);
  for (const up of state.powerups) drawPowerup(ctx, up, state.time);
  for (const spit of state.spits) drawSpit(ctx, spit);
  for (const enemy of state.enemies) drawEnemy(ctx, enemy);
  for (const bullet of state.bullets) drawBullet(ctx, bullet);
  if (state.player.alive) drawPlayer(ctx, state);
  drawParticles(ctx, state.particles);
  drawHud(ctx, state);
  if (state.mode === 'start') drawStartScreen(ctx, state);
  if (state.mode === 'over') drawGameOver(ctx, state);
  if (state.mode === 'play' && state.waveBanner > 0) drawWaveBanner(ctx, state);
  if (state.paused) drawPaused(ctx);
}

function drawStarfield(ctx, time) {
  for (const s of stars) {
    const flicker = 0.55 + 0.45 * Math.sin(time * 1.7 + s.tw * 3.1);
    ctx.fillStyle = `rgba(170, 200, 255, ${0.5 * flicker})`;
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
}

function drawArenaFrame(ctx) {
  ctx.strokeStyle = 'rgba(90, 140, 230, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, VIEW.hudHeight + 6, VIEW.width - 20, VIEW.height - VIEW.hudHeight - 16);
}

function drawPlayer(ctx, state) {
  const p = state.player;
  const blinking = p.shieldTimer > 0 && Math.floor(state.time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle + Math.PI / 2);
  if (p.dashTimer > 0) {
    ctx.fillStyle = 'rgba(94, 234, 212, 0.3)';
    ctx.beginPath();
    ctx.moveTo(0, 26); ctx.lineTo(-11, 8); ctx.lineTo(11, 8); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = blinking ? '#9ff5e6' : '#2ee6c8';
  ctx.beginPath();
  ctx.moveTo(0, -17); ctx.lineTo(11, 10); ctx.lineTo(4, 6); ctx.lineTo(-4, 6); ctx.lineTo(-11, 10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8fff9';
  ctx.beginPath(); ctx.arc(0, -3, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (p.shieldTimer > 0) {
    ctx.strokeStyle = 'rgba(94, 234, 212, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.radius + 9, 0, Math.PI * 2); ctx.stroke();
  }
  // Aim line: a short dotted sight toward the mouse.
  ctx.strokeStyle = 'rgba(232, 255, 249, 0.35)';
  ctx.setLineDash([2, 6]);
  ctx.beginPath();
  ctx.moveTo(p.x + Math.cos(p.angle) * 20, p.y + Math.sin(p.angle) * 20);
  ctx.lineTo(p.x + Math.cos(p.angle) * 40, p.y + Math.sin(p.angle) * 40);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawEnemy(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.angle);
  ctx.fillStyle = e.flash > 0 ? '#ffffff' : e.color;
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  if (e.kind === 'chaser') {
    ctx.beginPath();
    ctx.moveTo(16, 0); ctx.lineTo(-11, -11); ctx.lineTo(-6, 0); ctx.lineTo(-11, 11);
    ctx.closePath(); ctx.fill();
  } else if (e.kind === 'splitter') {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * 18, py = Math.sin(a) * 18;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
  } else if (e.kind === 'mote') {
    ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(2.5, -2, 2.4, 0, Math.PI * 2); ctx.fill();
  } else if (e.kind === 'orbiter') {
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = e.color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 19, 0.4, Math.PI * 1.5); ctx.stroke();
  } else if (e.kind === 'spitter') {
    ctx.fillRect(-14, -14, 28, 28);
    ctx.fillStyle = '#e0fbff';
    ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  if (e.plated) {
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(e.x, e.y, e.radius + 4, 0, Math.PI * 2); ctx.stroke();
  }
  if (e.hp < e.maxHp) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillRect(e.x - 12, e.y - e.radius - 10, 24 * (e.hp / e.maxHp), 3);
  }
}

function drawBullet(ctx, b) {
  ctx.fillStyle = '#ffe066';
  ctx.beginPath(); ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255, 224, 102, 0.3)';
  ctx.beginPath(); ctx.arc(b.x, b.y, b.radius + 3.5, 0, Math.PI * 2); ctx.fill();
}

function drawSpit(ctx, s) {
  ctx.fillStyle = '#4dd0e1';
  ctx.beginPath(); ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e0fbff';
  ctx.beginPath(); ctx.arc(s.x, s.y, 2, 0, Math.PI * 2); ctx.fill();
}

function drawShard(ctx, shard) {
  const fading = shard.age > SHARD.blinkAfter;
  if (fading && Math.floor(shard.age * 9) % 2 === 0) return; // blink: about to fade
  ctx.save();
  ctx.translate(shard.x, shard.y);
  ctx.rotate(shard.spin);
  ctx.fillStyle = '#ffd43b';
  ctx.beginPath();
  ctx.moveTo(0, -9); ctx.lineTo(6, 0); ctx.lineTo(0, 9); ctx.lineTo(-6, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3bf';
  ctx.beginPath();
  ctx.moveTo(0, -5); ctx.lineTo(3, 0); ctx.lineTo(0, 5); ctx.lineTo(-3, 0);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawPowerup(ctx, up, time) {
  const bob = Math.sin(time * 4 + up.x) * 2.5;
  ctx.save();
  ctx.translate(up.x, up.y + bob);
  ctx.fillStyle = up.kind === 'rapid' ? '#69db7c' : up.kind === 'spread' ? '#ffa94d' : '#74c0fc';
  ctx.beginPath(); ctx.arc(0, 0, up.radius, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0b1020';
  ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(up.kind === 'rapid' ? 'R' : up.kind === 'spread' ? 'S' : '+', 0, 1);
  ctx.restore();
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, state) {
  ctx.fillStyle = 'rgba(10, 16, 34, 0.92)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.hudHeight);
  ctx.fillStyle = '#24365e';
  ctx.fillRect(0, VIEW.hudHeight, VIEW.width, 2);
  ctx.textBaseline = 'middle';

  // Lives, counted in the top-left corner as little ships.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8fa8d8';
  ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('LIVES', 18, 16);
  for (let i = 0; i < state.lives; i++) {
    const x = 26 + i * 24, y = 36;
    ctx.fillStyle = '#2ee6c8';
    ctx.beginPath();
    ctx.moveTo(x, y - 8); ctx.lineTo(x + 6, y + 6); ctx.lineTo(x - 6, y + 6);
    ctx.closePath(); ctx.fill();
  }
  // Dash readiness, under the lives.
  ctx.fillStyle = state.player.dashCooldown <= 0 ? '#5eead4' : '#3c4c74';
  ctx.fillRect(18, 48, 52, 4);

  // Score at the top centre, with the high score under it.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 25px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(String(state.score).padStart(7, '0'), VIEW.width / 2, 21);
  ctx.fillStyle = '#8fa8d8';
  ctx.font = '12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`HI ${String(Math.max(state.hiScore, state.score)).padStart(7, '0')}`, VIEW.width / 2, 43);

  // Multiplier and chain, right of the score.
  const mult = state.multiplier;
  ctx.textAlign = 'left';
  ctx.fillStyle = mult >= 4 ? '#ffd43b' : '#c9d6f2';
  ctx.font = 'bold 19px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`x${mult}`, VIEW.width / 2 + 92, 21);
  ctx.fillStyle = '#3c4c74';
  ctx.fillRect(VIEW.width / 2 + 92, 34, 74, 6);
  ctx.fillStyle = '#ffd43b';
  const chainFrac = Math.min(1, (state.chain % MULTIPLIER.chainPerStep) / MULTIPLIER.chainPerStep);
  ctx.fillRect(VIEW.width / 2 + 92, 34, 74 * (mult >= MULTIPLIER.max ? 1 : chainFrac), 6);

  // Wave number, top-right corner.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8fa8d8';
  ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('WAVE', VIEW.width - 18, 16);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 25px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(String(state.wave), VIEW.width - 18, 38);

  // Active powerup timers, under the wave.
  ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
  let ty = 52;
  if (state.player.rapidTimer > 0) { ctx.fillStyle = '#69db7c'; ctx.fillText(`RAPID ${state.player.rapidTimer.toFixed(0)}`, VIEW.width - 18, ty); ty += 0; }
  if (state.player.spreadTimer > 0) { ctx.fillStyle = '#ffa94d'; ctx.fillText(`SPREAD ${state.player.spreadTimer.toFixed(0)}`, VIEW.width - 120, 52); }
}

function drawWaveBanner(ctx, state) {
  ctx.save();
  ctx.globalAlpha = Math.min(1, state.waveBanner);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 52px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`WAVE ${state.wave}`, VIEW.width / 2, VIEW.height / 2 - 30);
  ctx.fillStyle = '#ffd43b';
  ctx.font = '20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(state.waveTip, VIEW.width / 2, VIEW.height / 2 + 12);
  ctx.restore();
}

function drawStartScreen(ctx, state) {
  ctx.fillStyle = 'rgba(4, 6, 16, 0.72)';
  ctx.fillRect(0, VIEW.hudHeight + 2, VIEW.width, VIEW.height - VIEW.hudHeight);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2ee6c8';
  ctx.font = 'bold 64px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('STARSHARD', VIEW.width / 2, 218);
  ctx.fillStyle = '#ffd43b';
  ctx.fillText('DRIFT', VIEW.width / 2, 282);
  ctx.fillStyle = '#dbe7ff';
  ctx.font = '19px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Blast the husks. Snatch their starshards before they fade.', VIEW.width / 2, 348);
  ctx.fillText('Chain shards and graze danger to raise your multiplier — greed pays.', VIEW.width / 2, 378);
  ctx.fillStyle = '#8fa8d8';
  ctx.font = '16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('WASD / Arrows — move      Mouse — aim      Click / Space — fire', VIEW.width / 2, 448);
  ctx.fillText('Shift — dash (untouchable)      P — pause', VIEW.width / 2, 476);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px "Segoe UI", system-ui, sans-serif';
  if (Math.floor(state.time * 1.6) % 2 === 0) {
    ctx.fillText('CLICK OR PRESS ENTER TO START', VIEW.width / 2, 548);
  }
  ctx.fillStyle = '#5f74a3';
  ctx.font = '13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('3 lives · endless waves · how deep can you drift?', VIEW.width / 2, 592);
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(4, 6, 16, 0.78)';
  ctx.fillRect(0, VIEW.hudHeight + 2, VIEW.width, VIEW.height - VIEW.hudHeight);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d73';
  ctx.font = 'bold 58px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('GAME OVER', VIEW.width / 2, 240);
  ctx.fillStyle = '#8fa8d8';
  ctx.font = '16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', VIEW.width / 2, 300);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 52px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(String(state.score).padStart(7, '0'), VIEW.width / 2, 348);
  ctx.fillStyle = '#dbe7ff';
  ctx.font = '19px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`Reached WAVE ${state.wave}   ·   Shards ${state.stats.shards}   ·   Grazes ${state.stats.grazes}`, VIEW.width / 2, 402);
  ctx.fillText(`Husks down ${state.stats.kills}   ·   Best chain x${state.stats.bestChain}`, VIEW.width / 2, 432);
  if (state.score >= state.hiScore && state.score > 0) {
    ctx.fillStyle = '#ffd43b';
    ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('★ NEW HIGH SCORE ★', VIEW.width / 2, 478);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 21px "Segoe UI", system-ui, sans-serif';
  if (Math.floor(state.time * 1.6) % 2 === 0) {
    ctx.fillText('PRESS ENTER OR CLICK TO PLAY AGAIN', VIEW.width / 2, 540);
  }
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(4, 6, 16, 0.6)';
  ctx.fillRect(0, VIEW.hudHeight + 2, VIEW.width, VIEW.height - VIEW.hudHeight);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2);
}

export { GRAZE };
