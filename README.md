# CINDERLIGHT — 7 Nights on Ember Isle

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/lusiana27/survival-game-20261130/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/lusiana27/survival-game-20261130/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**7 nights, 8 craftables, 3 wolf packs, 1 boss.** A survival game for the
[make.fun](https://make.fun/bounty/best-survival-game-20261130-2200) bounty
"Make the best survival game" — $100, top 50.

One survivor on the volcanic Ember Isle. Gather wood, stone and berries by day.
Build campfires, torches, spears, walls, bandages, meals, axes and traps.
When night falls the Gloomwolves come with glowing eyes. Survive 7 nights,
slay the Nightmaw on night 7, and see the dawn of day 8.

> **Cover:** night 3 — campfire burning, three Gloomwolves closing in,
> HP 78/100, Hunger 64/100, full HUD. The other screenshots show a day gather
> ("+1 Wood"), a wood wall going up with the craft menu open, and the Nightmaw
> boss on night 7 with dawn coming.

## Play

Open `game/index.html` in desktop Chrome, or run `node serve.ts` and open
http://localhost:8080. No network, no build step, no assets to download.

- **WASD / arrows** — move
- **E** — gather (chop wood, mine stone, pick berries)
- **SPACE** — attack with spear / axe / fists
- **1** — eat a berry, **2** — build a campfire, **3** — use a bandage
- **4–0** or click a craft row — craft torch, spear, wall, bandage, meal, axe, trap

## Systems on screen

Day/night cycle (90 s day, 45 s night) with real darkness and firelight;
HP + Hunger bars (hunger drains HP at zero); a 6-slot inventory with counts;
8 craftables with visible costs; Gloomwolves with names and HP bars;
the Nightmaw boss with a boss bar on night 7; score + best.

## Entry

`main.ts` (Node 22, stdlib-only) copies `game/` and `screenshots/` to
`/output` and writes `/output/dossier.json` via `buildDossier`.

Referral: https://make.fun/r/j11vkafs

License: MIT.
