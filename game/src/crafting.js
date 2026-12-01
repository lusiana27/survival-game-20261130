// CINDERLIGHT — crafting: recipes, costs and what each craft builds.
// One job: turn inventory into campfires, tools, walls and food.
import { RECIPES } from './config.js';
import { addFloater } from './world.js';

export function canAfford(player, recipe) {
  for (const [item, n] of Object.entries(recipe.cost)) {
    if ((player.inv[item] || 0) < n) return false;
  }
  return true;
}

export function costText(recipe) {
  return Object.entries(recipe.cost)
    .map(([item, n]) => `${n} ${item}`)
    .join(' + ');
}

export function listRecipes(player) {
  return RECIPES.map((r) => ({ ...r, affordable: canAfford(player, r) }));
}

// Craft by recipe id. `nearCampfire` gates the cooked meal. Returns a message or null.
export function craft(player, world, recipeId, nearCampfire) {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return null;
  if (recipeId === 'meal' && !nearCampfire) return 'Need a campfire to cook!';
  if (!canAfford(player, recipe)) return 'Not enough resources!';
  for (const [item, n] of Object.entries(recipe.cost)) {
    player.inv[item] -= n;
  }
  player.crafted += 1;
  player.score += 20;
  const px = player.x;
  const py = player.y;
  if (recipeId === 'campfire') {
    world.campfires.push({ x: px + 70 * player.facing, y: py + 10, lit: true, flame: 0 });
    player.campfiresBuilt += 1;
    addFloater(world, px, py - 30, 'Campfire built!', '#ffb347');
    return 'Campfire built — light, warmth, cooking.';
  }
  if (recipeId === 'wall') {
    world.walls.push({ x: px + 56 * player.facing, y: py, hp: 40 });
    player.wallsBuilt += 1;
    addFloater(world, px, py - 30, 'Wood Wall built!', '#ffd76a');
    return 'Wood Wall built — wolves must chew through it.';
  }
  if (recipeId === 'trap') {
    world.traps.push({ x: px + 60 * player.facing, y: py, armed: true });
    addFloater(world, px, py - 30, 'Spike Trap set!', '#ffb347');
    return 'Spike Trap set — 40 damage to the next wolf.';
  }
  if (recipeId === 'torch') {
    player.inv.torch += 1;
    player.hasTorch = true;
    addFloater(world, px, py - 30, 'Torch crafted!', '#ffb347');
    return 'Torch crafted — carry the light with you.';
  }
  if (recipeId === 'spear') {
    player.inv.spear += 1;
    player.hasSpear = true;
    addFloater(world, px, py - 30, 'Spear crafted!', '#c8d2dc');
    return 'Spear crafted — 25 damage per swing.';
  }
  if (recipeId === 'axe') {
    player.hasAxe = true;
    addFloater(world, px, py - 30, 'Stone Axe crafted!', '#c8d2dc');
    return 'Stone Axe crafted — gather twice as fast.';
  }
  if (recipeId === 'bandage') {
    player.inv.bandage += 1;
    addFloater(world, px, py - 30, 'Bandage crafted!', '#f2ead8');
    return 'Bandage crafted — press 3 to heal 30 HP.';
  }
  if (recipeId === 'meal') {
    player.inv.berry += 0; // meal is eaten at once: cooked and consumed
    player.hunger = Math.min(100, player.hunger + 42);
    player.hp = Math.min(100, player.hp + 18);
    addFloater(world, px, py - 30, 'Cooked Meal! +42 Hunger', '#7ee787');
    return 'Cooked Meal eaten — +42 hunger, +18 HP.';
  }
  return null;
}
