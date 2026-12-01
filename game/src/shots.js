// CINDERLIGHT — shots: deterministic, seeded states for the four screenshots.
// One job: pose the game for a screenshot. No gameplay logic of its own.
// Each shot rebuilds a fresh world from a fixed seed, then poses player,
// wolves, fire and HUD numbers exactly as the brief's shot list says.
import { state } from './main.js';
import { createWorld, addFloater } from './world.js';
import { createPlayer, createWolf } from './entities.js';
import { islandCenter } from './world.js';

function base(seed, day, isNight, clock) {
  state.world = createWorld(seed);
  const c = islandCenter();
  state.player = createPlayer(c.x + 120, c.y + 160);
  state.wolves = [];
  state.day = day;
  state.isNight = isNight;
  state.dayClock = clock;
  state.nightSpawned = isNight;
  state.nightBanner = 0;
  state.phase = 'play';
  state.message = '';
  state.messageLife = 0;
  state.best = 0;
  state.craftOpen = true;
  const afford = {};
  for (const id of ['campfire', 'torch', 'spear', 'wall', 'bandage', 'meal', 'axe', 'trap']) afford[id] = true;
  state.craftAfford = afford;
  return c;
}

function lightCampfire(x, y) {
  state.world.campfires.push({ x, y, lit: true, flame: 0 });
}

window.__cinderShots = {
  // COVER — night 3, campfire burning, 3 Gloomwolves closing in, full HUD.
  night3() {
    const c = base(31, 3, true, 12);
    const p = state.player;
    p.x = c.x + 120;
    p.y = c.y + 160;
    p.hp = 78;
    p.hunger = 64;
    p.inv = { wood: 12, stone: 8, berry: 5, torch: 1, spear: 1, bandage: 2 };
    p.hasTorch = true;
    p.hasSpear = true;
    p.score = 1240;
    p.kills = 6;
    p.gathered = 41;
    p.crafted = 5;
    state.best = 2480;
    lightCampfire(p.x + 90, p.y - 40);
    state.wolves = [
      createWolf(p.x - 260, p.y - 120, false),
      createWolf(p.x - 320, p.y + 60, false),
      createWolf(p.x - 180, p.y + 190, false),
    ];
    state.wolves[0].hp = 22;
    state.wolves[1].hp = 30;
    state.wolves[2].hp = 14;
    state.nightBanner = 0;
    state.message = 'Night 3 — the Gloomwolves hunt. Hold the fire!';
    state.messageLife = 3;
    window.__cinderFrozen = true;
    return true;
  },

  // Day gather — noon, chopping a tree, "+1 Wood" in the air.
  'day-gather'() {
    const c = base(47, 2, false, 34);
    const p = state.player;
    p.x = c.x + 120;
    p.y = c.y + 160;
    p.hp = 92;
    p.hunger = 81;
    p.inv = { wood: 7, stone: 4, berry: 6, torch: 0, spear: 0, bandage: 1 };
    p.score = 480;
    p.kills = 0;
    p.gathered = 18;
    p.crafted = 1;
    state.best = 1240;
    const tree = state.world.trees[0];
    tree.x = p.x + 46;
    tree.y = p.y - 8;
    tree.hits = 2;
    p.swing = 0.3;
    p.facing = 1;
    addFloater(state.world, tree.x, tree.y - 40, '+1 Wood', '#ffd76a');
    state.message = '+1 Wood — keep gathering before dusk.';
    state.messageLife = 3;
    window.__cinderFrozen = true;
    return true;
  },

  // Craft + wall — a wood wall and a torch going up, craft menu open.
  'craft-wall'() {
    const c = base(53, 4, false, 71);
    const p = state.player;
    p.x = c.x + 120;
    p.y = c.y + 160;
    p.hp = 85;
    p.hunger = 70;
    p.inv = { wood: 9, stone: 6, berry: 3, torch: 1, spear: 1, bandage: 1 };
    p.hasTorch = true;
    p.hasSpear = true;
    p.score = 1610;
    p.kills = 9;
    p.gathered = 52;
    p.crafted = 7;
    p.wallsBuilt = 2;
    state.best = 2480;
    lightCampfire(p.x + 110, p.y + 30);
    state.world.walls.push({ x: p.x - 90, y: p.y - 60, hp: 40 });
    state.world.walls.push({ x: p.x - 90, y: p.y + 10, hp: 28 });
    addFloater(state.world, p.x - 90, p.y - 90, 'Wood Wall built!', '#ffd76a');
    state.message = 'Wood Wall built — wolves must chew through it.';
    state.messageLife = 3;
    window.__cinderFrozen = true;
    return true;
  },

  // Boss — night 7, NIGHTMAW with its boss bar, dawn on the horizon.
  'boss-night7'() {
    const c = base(77, 7, true, 30);
    const p = state.player;
    p.x = c.x + 120;
    p.y = c.y + 160;
    p.hp = 61;
    p.hunger = 44;
    p.inv = { wood: 4, stone: 2, berry: 2, torch: 1, spear: 1, bandage: 0 };
    p.hasTorch = true;
    p.hasSpear = true;
    p.score = 3420;
    p.kills = 21;
    p.gathered = 88;
    p.crafted = 11;
    state.best = 3420;
    lightCampfire(p.x + 100, p.y - 50);
    state.world.walls.push({ x: p.x - 110, y: p.y + 80, hp: 18 });
    const boss = createWolf(p.x - 300, p.y - 60, true);
    boss.hp = 165;
    state.wolves = [
      boss,
      createWolf(p.x - 380, p.y + 120, false),
      createWolf(p.x - 240, p.y + 200, false),
    ];
    state.message = 'NIGHT 7 — NIGHTMAW has come. Slay it and see the dawn!';
    state.messageLife = 3;
    window.__cinderFrozen = true;
    return true;
  },
};
