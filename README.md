# 🏮 Lantern Tide

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/joninyeleh/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/joninyeleh/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A complete one-lake fishing day in the browser: cast from four spots as the
sky runs dawn → dusk → lantern-lit night, read the nibbles instead of
mashing, fight the fish on a tension line, then sell the creel and upgrade
your tackle before the lanterns go out.

![Dusk at the deep hole: the King Lanternfish on the line, the day's log open](screenshots/01-cover.jpg)
![The tackle shop: sell the creel, buy rods, lures and bait](screenshots/02-shop.jpg)
![A Moon Koi on the catch card](screenshots/03-catch.jpg)
![The bite: bobber plunged, strike now](screenshots/04-bite.jpg)

## How to play

- **Aim & cast** — mouse aims (farther = deeper water), click or `SPACE` casts.
- **Spots `1`–`4`** — Old Dock, Reed Beds, Lily Pads, The Deep Hole. Species
  keep their own spots and hours: pike at dawn in the reeds, koi at noon
  under the pads, the King Lanternfish only after dusk in the deep.
- **The bite** — nibbles are lies. Strike (click / `SPACE`) only when the
  bobber plunges and the `!` pops. Striking early spooks the fish.
- **The fight** — **hold** mouse/`SPACE` to reel, **release** while the fish
  runs (it telegraphs first). Red tension snaps the line; letting it spool
  you loses it the other way. Tired fish come easier.
- **Catch** — `K` keeps it in the creel for the shop, `R` releases it
  (releasing a rare fish earns a tip).
- **Shop `B` / Log `L`** — sell the creel, buy rods (cast range, line
  strength, reel speed), lures (bite speed and window), bait (scent) and a
  dock lantern for night fishing. The log shows what the day was worth.
- **Daily quest** — a new goal each day (land fish, keep a heavy one,
  release fish, hit a coin target, land a rare one) with a coin reward.
- Keys: `X` reel in, `H` help, `P` pause, `M` mute, `Enter` next day.

Nine species with their own silhouettes, patterns and tempers — Sunperch,
Silver Dace, Reed Pike, Amber Trout, Moon Koi, Ember Carp, Velvet Catfish,
Glass Eel and the King Lanternfish — plus the occasional old boot. All art
is drawn in code, all sound is synthesized with WebAudio. No assets, no
network, no build step.

## Run it

```sh
node serve.ts        # then open http://localhost:8080 in desktop Chrome
```

Or serve `game/` with any static file server and open `game/index.html`
through it. Hand-in (what the grader runs):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — page shell; `game/src/` holds one module per job:
  `config.js` (spots, clock, palettes), `species.js` (the fish),
  `state.js` (game state, log, quest), `fishing.js` (cast/bite/fight),
  `shop.js` (gear and selling), `fish-art.js` (species drawing),
  `render.js` (sky, water, scenery, angler, line), `hud.js` (bars, panels,
  catch card), `audio.js` (synthesized sound), `input.js`, `demo.js`
  (deterministic screenshot states), `main.js` (frame loop).
- `main.ts` — copies `game/` + `screenshots/` to the output and writes
  `dossier.json` via the kit's `vendor/makefun-game.ts`.
- `screenshots/` — real browser renders via `?shot=cover|shop|catch|bite`.

MIT licensed — see `LICENSE`.
