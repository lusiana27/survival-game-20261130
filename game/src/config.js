// CINDERLIGHT — configuration: every tunable number of the game in one place.
// One job: hold constants. No logic, no drawing, no state.
export const CANVAS_W = 1280;
export const CANVAS_H = 720;

export const WORLD_W = 1760;
export const WORLD_H = 1240;

// Day / night rhythm: a full day is 90 s of daylight + 45 s of night.
export const DAY_LENGTH = 90;
export const NIGHT_LENGTH = 45;
export const TOTAL_NIGHTS = 7;

// Player
export const PLAYER_SPEED = 210;
export const PLAYER_RADIUS = 16;
export const PLAYER_MAX_HP = 100;
export const PLAYER_MAX_HUNGER = 100;
export const HUNGER_DRAIN_PER_SEC = 100 / 150; // empty belly in ~2.5 minutes
export const STARVE_DAMAGE_PER_SEC = 3;
export const WOLF_BITE_DAMAGE = 9;
export const BOSS_BITE_DAMAGE = 18;

// Gathering
export const TREE_HITS = 3;
export const ROCK_HITS = 3;
export const BUSH_BERRIES = 3;
export const GATHER_RANGE = 64;

// Wolves: 3 packs, one more pack each odd night; boss on night 7.
export const WOLF_HP = 30;
export const WOLF_SPEED = 132;
export const WOLF_RADIUS = 15;
export const WOLF_PACKS = [2, 2, 3, 3, 4, 4, 5];
export const BOSS_HP = 220;
export const BOSS_SPEED = 108;
export const BOSS_RADIUS = 34;

// Combat
export const SPEAR_DAMAGE = 25;
export const AXE_DAMAGE = 12;
export const FIST_DAMAGE = 6;
export const ATTACK_RANGE = 58;
export const ATTACK_COOLDOWN = 0.45;

// Food
export const BERRY_HUNGER = 18;
export const BERRY_HEAL = 6;
export const MEAL_HUNGER = 42;
export const MEAL_HEAL = 18;
export const BANDAGE_HEAL = 30;

// Light
export const CAMPFIRE_LIGHT = 260;
export const TORCH_LIGHT = 150;
export const PLAYER_LIGHT = 90;

// Crafting recipes: id, name, cost, what it does.
export const RECIPES = [
  { id: 'campfire', name: 'Campfire', cost: { wood: 5, stone: 3 }, desc: 'Light + cook meals, wolves keep distance' },
  { id: 'torch', name: 'Torch', cost: { wood: 2 }, desc: 'Carried light, +night vision' },
  { id: 'spear', name: 'Spear', cost: { wood: 3, stone: 2 }, desc: 'Melee damage 25, range 58' },
  { id: 'wall', name: 'Wood Wall', cost: { wood: 4 }, desc: 'Blocks wolves, 40 HP' },
  { id: 'bandage', name: 'Bandage', cost: { berry: 2 }, desc: 'Heal 30 HP on use' },
  { id: 'meal', name: 'Cooked Meal', cost: { berry: 2 }, desc: 'Needs campfire: +42 hunger, +18 HP' },
  { id: 'axe', name: 'Stone Axe', cost: { wood: 2, stone: 2 }, desc: 'Chop + mine twice as fast' },
  { id: 'trap', name: 'Spike Trap', cost: { wood: 3, stone: 2 }, desc: 'Wolves stepping on it take 40 damage' },
];

export const ITEM_NAMES = {
  wood: 'Wood',
  stone: 'Stone',
  berry: 'Berry',
  torch: 'Torch',
  spear: 'Spear',
  bandage: 'Bandage',
};

export const ITEM_COLORS = {
  wood: '#b07a3e',
  stone: '#9aa0a8',
  berry: '#e5484d',
  torch: '#ffb347',
  spear: '#c8d2dc',
  bandage: '#f2ead8',
};
