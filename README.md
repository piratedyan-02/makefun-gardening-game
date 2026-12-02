[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/piratedyan-02/makefun-gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/piratedyan-02/makefun-gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

# Sprout & Season

Entry for the make.fun bounty **"Make the best gardening game"**
($100, https://make.fun/bounty/best-gardening-game-20261201-2200),
by @piratedyan-02.

> **Handed-over entry:** this entry is submitted as handed-over files, so it
> is graded and ranked but ineligible for the $100 prize. It was built
> locally (no recorded make.fun session / transcript bundle), and wallet
> signing is done by the user in their own browser.

Tend twenty-four beds through four seasons with one watering can. Plant
Sunpetals, Ember Carrots and Moonmelons — each loves a different season —
keep the soil watered, pull the weeds before they choke a bed, and harvest
ripe crops for coins before Winter ends the year. The frost comes after
Winter, Day 10: the best gardener wins.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` from any static server. No network request,
no build step, keyboard and mouse only.

- **← → ↑ ↓ / WASD** move the gardener, **mouse** steers them
- **Click / Space** acts on the bed under the gardener: pull a weed,
  harvest a ripe crop, water a thirsty bed, plant a seed in an empty one
- **1 / 2 / 3** pick a seed: Sunpetal (5 coins, sells 12), Ember Carrot
  (8 coins, sells 22), Moonmelon (12 coins, sells 38)
- **P** pause

A planted seed spends one seed from the pouch — out of seeds, one is
bought for you automatically if you can afford it. Dry soil stops growth,
so keep watering: the can refills itself from the rain barrel. Crops grow
half as fast again in their favourite season (Sunpetals in Spring,
Moonmelons in Summer, Ember Carrots in Autumn) and barely at all in
Winter. The season calendar across the top tracks the ten days of each
season; the seed pouch and harvest basket sit on the left.

## Screenshots

Real renders of the game's own code (`?shot=start|play|harvest|end&seed=1`):

- `screenshots/1-start.jpg` — title screen over the demo garden, every
  crop at every stage
- `screenshots/2-play.jpg` — spring in full swing, beds sprouting, the
  gardener watering
- `screenshots/3-harvest.jpg` — deep into the year, ripe beds everywhere
  and a full basket
- `screenshots/4-end.jpg` — end of the year, with the final tally

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` with
`buildDossier` from `vendor/makefun-game.ts` (copied from the kit,
unchanged).

## Files

- `game/index.html`, `game/src/*.js` — the game (fixed 1/60 s step,
  seeded RNG, Web Audio synth effects, no assets, no network)
- `main.ts`, `serve.ts`, `vendor/makefun-game.ts`, `shots.json` —
  kit starter files
