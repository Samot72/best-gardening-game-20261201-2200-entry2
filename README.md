# Bramblewick Garden

[![make.fun competition](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Samot72/best-gardening-game-20261201-2200-entry2/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Samot72/best-gardening-game-20261201-2200-entry2/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

An original gardening game for the make.fun bounty
[Make the best gardening game](https://make.fun/c/best-gardening-game-20261201-2200).
Repository: `Samot72/best-gardening-game-20261201-2200-entry2`.

## The game

You keep a small garden in the village of Bramblewick through one 28-day
season of **Bloomtide**. Twenty-four soil beds, five crops that pay off on
very different schedules, and weather that will not sit still:

- **Dewberry** — ripe in 3 days, sells for 9c. Fast, forgiving, early coin.
- **Sunroot** — ripe in 4 days, sells for 16c.
- **Emberfruit** — ripe in 5 days, sells for 30c, but thirsty.
- **Glimmergourd** — ripe in 7 days, sells for 55c.
- **Moonmelon** — ripe in 9 days, sells for 95c — and **double** in the
  final week of Bloomtide, if you planned ahead.

Soil moisture carries between days: water a bed well and it grows overnight,
let it sit dry and growth stalls, and three dry nights wither a plant.
Rain soaks every bed for free; a sunny day dries them twice as fast. Your
watering can holds 12 splashes — refill it at the Old Well. Harvest ripe
crops into your basket and sell them at the market stall to buy more seeds.

## How to play

- **Mouse:** click a bed to use the tool in hand; click tools, seed rows,
  the well, the stall button and the End Day button.
- **Keys:** `1` seeds · `2` watering can · `3` harvest · `4` hoe ·
  `R` refill the can · `Space` end the day.
- The season calendar is always on screen; the market fair closes the
  season after day 28.

## Run it locally

```sh
node serve.ts          # then open http://localhost:8080
```

The game is plain static files under `game/` — no build step, no network.
Open `game/index.html` through any static server and play.

Screenshot scenes used for the entry's screenshots are real game states,
staged through the game's own rules: `?shot=cover`, `?shot=plant`,
`?shot=harvest`, `?shot=late`.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with
`buildDossier` from `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`.
