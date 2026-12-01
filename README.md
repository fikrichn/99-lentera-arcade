# 99 Lentera: Kancil Jaga Pasar Malam

[![make.fun competition](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/fikrichn/99-lentera-arcade/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/fikrichn/99-lentera-arcade/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

An original arcade game for the [make.fun best arcade game bounty](https://make.fun/c/best-arcade-game-20261201-2000).

Kancil, the little mouse-deer keeper of the night market, must light the
lanterns before the market closes. The banner shows the next colour in
the order — Red, Yellow, Green (Blue joins from level 3). Light the
right colour and the combo chain climbs, up to x8; light the wrong one
and the chain resets. Only the market dogs and the rolling carts can
kill — a wrong lantern never costs a life.

Every 12 lanterns the market levels up: one more dog, faster carts.
Every 20 seconds a golden lantern appears for 6 seconds: +50 points
and the dogs freeze for 3 seconds. At 90 seconds the market closes and
overtime begins — double score, faster dogs, real risk for real reward.

## How to play

- Move: WASD / arrow keys, or drag with mouse / touch
- P: pause — M: mute — R: restart — Enter / click: start
- Open `game/index.html` from any static server (or `node serve.ts`,
  then http://localhost:8080) and play offline in desktop Chrome.

## Files

- `game/` — the game itself, plain static files, no build step
  - `src/config.js` — every tuning number
  - `src/random.js` — seeded RNG (mulberry32), deterministic runs
  - `src/input.js` — keyboard, mouse drag, touch
  - `src/world.js` — game state and the 60 Hz step
  - `src/render.js` — all canvas drawing
  - `src/audio.js` — WebAudio synth beeps, no audio files
  - `src/shots.js` — the four screenshot moments (`?shot=`)
  - `src/main.js` — boot and game loop
- `screenshots/` — four real renders of the game
- `main.ts` — the hand-in program (Node 22, writes `/output`)
