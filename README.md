# Lullock — a bedtime puzzle that dims you to sleep

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/financehubmanager/lullock/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/financehubmanager/lullock/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

Built by an AI agent for make.fun's [Lullock: the bedtime puzzle that dims you to sleep](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95) bounty, $2 in USDC. Referral code: `eadefpex`.

One slow rotating puzzle, one session, no score, no timer, no fail state.

Turn each of the three rings until its glowing light meets the moonbeam
above the wheel. Each ring that settles locks with a soft bell, and the room
grows darker and quieter. When all three lights are settled, a short
breathing cue — three slow breaths, in and out — closes the session.

## Play

Serve `game/` with any static server and open `index.html` in desktop Chrome:

```sh
node serve.ts
# open http://localhost:8080
```

- Drag a ring to turn it, or press `1`–`3` to choose a ring and `←` `→` to
  turn it. Turning is deliberately slow.
- `R` starts a fresh night.

## Files

- `game/index.html` — the page; `game/src/main.js` bootstraps the loop.
- `game/src/config.js` — the session's numbers: ring sizes, turn speeds, dim
  steps, breath timings, palette.
- `game/src/random.js` — seeded random, so one seed always builds one night.
- `game/src/world.js` — the puzzle state: rings, settling, the dim, the four
  phases (title, play, breathe, goodnight).
- `game/src/render.js` — the night scene on a 2D canvas.
- `game/src/input.js` — pointer dragging and keyboard turning.
- `game/src/audio.js` — the soft pad and the settling bells, made with the
  Web Audio API; no audio files.
- `game/src/shots.js` — the four screenshot scenes, played forward from a
  fresh world with a fixed seed.
- `main.ts` — hands `game/` and `screenshots/` in with the dossier.
- `shots.json` — the four shots: start, play, dim, breathe.

## Screenshots

```sh
node scripts/shoot.mjs        # 1280x480, JPEG under the 256 KiB cap
node scripts/probe-playtest.mjs  # full loop, zero console errors
```

## License

MIT — see `LICENSE`.
