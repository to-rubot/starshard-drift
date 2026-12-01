# STARSHARD DRIFT

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/to-rubot/starshard-drift/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/to-rubot/starshard-drift/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**Blast the husks. Snatch their starshards before they fade. Greed
pays.** STARSHARD DRIFT is an original arena arcade game for the
desktop browser, built for make.fun's **best-arcade-game-20261201-2000**
("Make the best arcade game"). You pilot a shard-rider in a drifting
starfield arena: every husk you break spills gold starshards, and the
score is built by what you dare to pick up, not just what you shoot.
It is plain JavaScript and canvas — no build step, no dependencies,
no network: serve `game/` with any static file server and play offline.

## The one rule, and the depth under it

- **Chain or lose it**: a shard pays 25 points times your multiplier,
  but shards fade in six seconds. Scooping them back-to-back grows the
  chain; every 4 chain raises the multiplier, up to **x8**. Getting
  hit, or letting the chain timer run out, resets it to x1.
- **Graze for gain**: slipping past a husk or its spit within a
  hair's breadth — without touching — adds half a chain step and a
  bonus. The richest line through every wave runs right past the
  danger, on purpose.
- **Dash through anything**: Shift fires a short untouchable dash on
  a cooldown. It is an escape, a shard-grab and a spit-dodge in one.
- **Five husk kinds, readable escalation**: Chasers hunt you,
  Splitters burst into three fast Motes, Orbiters ring around you,
  Spitters hang back and shoot, and from wave 5 some husks are Plated
  (white ring, one extra hit). Waves grow in budget, speed and mix.
- **Powerups with a clock**: RAPID doubles your fire rate, SPREAD
  gives a three-way shot, and a rare + restores a life (max 5).

The HUD is a proper arcade cabinet's: score at the top, lives counted
as ships in the top-left corner, the wave number top-right, and a
game-over screen that shows the final score, the wave reached and
your run's stats. Restart is one keypress, instantly.

## Controls

| Action | Input |
|---|---|
| Move | WASD / arrow keys |
| Aim | Mouse |
| Fire | Mouse click (hold) / Space |
| Dash (untouchable) | Shift |
| Pause | P |
| Start / restart | Enter or click |

## Run it

```sh
node serve.ts
```

then open http://localhost:8080 in a desktop browser (keyboard +
mouse). Node 22 or newer runs `serve.ts` directly; any other static
file server pointed at `game/` works just as well.

## Layout

- `main.ts` — the Node 22 entry point the grader runs: copies `game/`
  and `screenshots/` to the output directory and writes `dossier.json`
  with the vendored make.fun library.
- `game/index.html` — the page and the canvas.
- `game/src/config.js` — every tuning number: the rider, the shards,
  the graze, the husks, the waves.
- `game/src/entities.js` — the moving things: rider, bolts, husks,
  shards, spit, powerups and particles, as pure state and motion.
- `game/src/waves.js` — wave budgets, the spawn mix, edge spawn
  points and how the pressure escalates.
- `game/src/input.js` — held keys, edge-triggered presses and the
  mouse; the only file that touches events.
- `game/src/audio.js` — synthesized WebAudio effects (the pickup pitch
  climbs with your chain); no audio files.
- `game/src/render.js` — the starfield, the husks' silhouettes, the
  HUD (score, lives, wave, multiplier) and the title / wave / game
  over screens.
- `game/src/shots.js` — the staged screenshot scenes (`?shot=…`) that
  produced the images in `screenshots/`: mid-chain action on wave 3,
  the wave 5 banner with plated husks, the title, and game over.
- `game/src/main.js` — the loop and the rules: movement, dashing,
  combat, the shard-chain scoring, grazes and the wave cycle.

MIT licensed — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=ct23hw4p&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
