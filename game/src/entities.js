// CINDERLIGHT — entities: the survivor, the Gloomwolves and the Nightmaw boss.
// One job: how creatures move, fight and die. Rendering lives in render.js.
import {
  PLAYER_SPEED, PLAYER_RADIUS, PLAYER_MAX_HP, PLAYER_MAX_HUNGER,
  HUNGER_DRAIN_PER_SEC, STARVE_DAMAGE_PER_SEC, WOLF_HP, WOLF_SPEED,
  WOLF_RADIUS, BOSS_HP, BOSS_SPEED, BOSS_RADIUS, WOLF_PACKS,
  WOLF_BITE_DAMAGE, BOSS_BITE_DAMAGE, ATTACK_RANGE, ATTACK_COOLDOWN,
  SPEAR_DAMAGE, AXE_DAMAGE, FIST_DAMAGE, GATHER_RANGE,
  BERRY_HUNGER, BERRY_HEAL, MEAL_HUNGER, MEAL_HEAL, BANDAGE_HEAL,
} from './config.js';
import { addFloater, nearestNode, blockedByWall, clampToIsland, onIsland } from './world.js';

export function createPlayer(x, y) {
  return {
    x, y, r: PLAYER_RADIUS,
    hp: PLAYER_MAX_HP, hunger: PLAYER_MAX_HUNGER,
    inv: { wood: 0, stone: 0, berry: 0, torch: 0, spear: 0, bandage: 0 },
    hasTorch: false, hasSpear: false, hasAxe: false,
    facing: 1, attackCd: 0, swing: 0, gatherCd: 0,
    score: 0, kills: 0, gathered: 0, crafted: 0,
    campfiresBuilt: 0, wallsBuilt: 0,
  };
}

export function createWolf(x, y, isBoss) {
  return {
    x, y, isBoss: !!isBoss,
    hp: isBoss ? BOSS_HP : WOLF_HP,
    maxHp: isBoss ? BOSS_HP : WOLF_HP,
    speed: isBoss ? BOSS_SPEED : WOLF_SPEED,
    r: isBoss ? BOSS_RADIUS : WOLF_RADIUS,
    biteCd: 0, flash: 0, howl: 0,
    name: isBoss ? 'NIGHTMAW' : 'GLOOMWOLF',
  };
}

// How many wolves the coming night brings: 3 packs, growing per night.
export function wolvesForNight(night) {
  return WOLF_PACKS[Math.min(night - 1, WOLF_PACKS.length - 1)];
}

export function spawnNightPack(world, wolves, night, rng) {
  const count = wolvesForNight(night);
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + rng() * 0.6;
    const cx = 880 + Math.cos(angle) * 640;
    const cy = 620 + Math.sin(angle) * 430;
    const p = clampToIsland(cx, cy, 30);
    wolves.push(createWolf(p.x, p.y, false));
  }
  if (night >= 7) {
    const p = clampToIsland(880, 620 - 420, 40);
    wolves.push(createWolf(p.x, p.y, true));
  }
  return count + (night >= 7 ? 1 : 0);
}

export function movePlayer(player, mv, dt, world) {
  const nx = player.x + mv.x * PLAYER_SPEED * dt;
  const ny = player.y + mv.y * PLAYER_SPEED * dt;
  if (mv.x !== 0) player.facing = mv.x > 0 ? 1 : -1;
  if (!blockedByWall(world, nx, player.y)) player.x = nx;
  if (!blockedByWall(world, player.x, ny)) player.y = ny;
  const clamped = clampToIsland(player.x, player.y, player.r);
  player.x = clamped.x;
  player.y = clamped.y;
}

export function updateNeeds(player, dt) {
  player.hunger = Math.max(0, player.hunger - HUNGER_DRAIN_PER_SEC * dt);
  if (player.hunger <= 0) {
    player.hp = Math.max(0, player.hp - STARVE_DAMAGE_PER_SEC * dt);
  }
}

export function eatBerry(player, world) {
  if (player.inv.berry <= 0) return false;
  player.inv.berry -= 1;
  player.hunger = Math.min(PLAYER_MAX_HUNGER, player.hunger + BERRY_HUNGER);
  player.hp = Math.min(PLAYER_MAX_HP, player.hp + BERRY_HEAL);
  addFloater(world, player.x, player.y - 26, '+18 Hunger', '#7ee787');
  return true;
}

export function eatMeal(player, world) {
  if (player.inv.berry < 2) return false;
  player.inv.berry -= 2;
  player.hunger = Math.min(PLAYER_MAX_HUNGER, player.hunger + MEAL_HUNGER);
  player.hp = Math.min(PLAYER_MAX_HP, player.hp + MEAL_HEAL);
  addFloater(world, player.x, player.y - 26, '+42 Hunger  +18 HP', '#7ee787');
  return true;
}

export function useBandage(player, world) {
  if (player.inv.bandage <= 0) return false;
  player.inv.bandage -= 1;
  player.hp = Math.min(PLAYER_MAX_HP, player.hp + BANDAGE_HEAL);
  addFloater(world, player.x, player.y - 26, '+30 HP', '#7ee787');
  return true;
}

// Chop / mine / pick the nearest node. Returns a label for the HUD, or null.
export function gather(player, world, dt) {
  player.gatherCd -= dt;
  if (player.gatherCd > 0) return null;
  const node = nearestNode(world, player.x, player.y, GATHER_RANGE + 20);
  if (!node) return null;
  const rate = player.hasAxe ? 0.28 : 0.55;
  player.gatherCd = rate;
  player.swing = 0.3;
  if (node.kind === 'tree') {
    node.hits -= 1;
    player.inv.wood += 1;
    player.gathered += 1;
    player.score += 5;
    addFloater(world, node.x, node.y - 34, '+1 Wood', '#ffd76a');
    if (node.hits <= 0) world.trees = world.trees.filter((t) => t !== node);
    return '+1 Wood';
  }
  if (node.kind === 'rock') {
    node.hits -= 1;
    player.inv.stone += 1;
    player.gathered += 1;
    player.score += 5;
    addFloater(world, node.x, node.y - 30, '+1 Stone', '#c8d2dc');
    if (node.hits <= 0) world.rocks = world.rocks.filter((r) => r !== node);
    return '+1 Stone';
  }
  node.berries -= 1;
  player.inv.berry += 1;
  player.gathered += 1;
  player.score += 5;
  addFloater(world, node.x, node.y - 26, '+1 Berry', '#ff7b8a');
  return '+1 Berry';
}

// Melee swing: hits wolves in range in front of the player.
export function attack(player, wolves, world, dt) {
  player.attackCd -= dt;
  player.swing = Math.max(0, player.swing - dt);
  if (player.attackCd > 0) return 0;
  const dmg = player.hasSpear ? SPEAR_DAMAGE : player.hasAxe ? AXE_DAMAGE : FIST_DAMAGE;
  let hits = 0;
  for (const w of wolves) {
    const d = Math.hypot(w.x - player.x, w.y - player.y);
    if (d < ATTACK_RANGE + w.r) {
      w.hp -= dmg;
      w.flash = 0.18;
      hits += 1;
      addFloater(world, w.x, w.y - w.r - 8, `-${dmg}`, '#ff6b6b');
    }
  }
  if (hits > 0) {
    player.attackCd = ATTACK_COOLDOWN;
    player.swing = 0.25;
    player.score += hits * 10;
  }
  return hits;
}

export function updateWolves(wolves, player, world, dt, isNight) {
  for (const w of wolves) {
    w.biteCd -= dt;
    w.flash = Math.max(0, w.flash - dt);
    w.howl = Math.max(0, w.howl - dt);
    const dx = player.x - w.x;
    const dy = player.y - w.y;
    const d = Math.hypot(dx, dy) || 1;
    // Campfire light pushes wolves back a little; they circle instead of charging.
    let repel = 0;
    for (const c of world.campfires) {
      const cd = Math.hypot(w.x - c.x, w.y - c.y);
      if (cd < 200) repel = Math.max(repel, (200 - cd) / 200);
    }
    const speed = w.speed * (isNight ? 1 : 0.55) * (1 - repel * 0.7);
    let mx = (dx / d) * speed * dt;
    let my = (dy / d) * speed * dt;
    if (repel > 0.4) {
      // circle the fire instead of walking into it
      const px = -dy / d;
      const py = dx / d;
      mx = px * speed * dt * 0.8;
      my = py * speed * dt * 0.8;
    }
    if (!blockedByWall(world, w.x + mx, w.y)) w.x += mx;
    if (!blockedByWall(world, w.x, w.y + my)) w.y += my;
    // Chew through a wall that blocks the path.
    for (const wall of world.walls) {
      if (wall.hp > 0 && Math.abs(w.x - wall.x) < 30 && Math.abs(w.y - wall.y) < 30) {
        wall.hp -= dt * 6;
      }
    }
    if (d < w.r + player.r + 4 && w.biteCd <= 0) {
      w.biteCd = 0.9;
      player.hp = Math.max(0, player.hp - (w.isBoss ? BOSS_BITE_DAMAGE : WOLF_BITE_DAMAGE));
      addFloater(world, player.x, player.y - 30, w.isBoss ? '-18 HP!' : '-9 HP!', '#ff6b6b');
    }
    // Spike traps hurt wolves that step on them.
    for (const t of world.traps) {
      if (t.armed && Math.hypot(w.x - t.x, w.y - t.y) < 30) {
        t.armed = false;
        w.hp -= 40;
        w.flash = 0.2;
        addFloater(world, w.x, w.y - w.r - 8, '-40 TRAP', '#ffb347');
      }
    }
  }
  const before = wolves.length;
  wolves = wolves.filter((w) => w.hp > 0);
  const slain = before - wolves.length;
  if (slain > 0) {
    player.kills += slain;
    player.score += slain * 50;
  }
  world.walls = world.walls.filter((w) => w.hp > 0);
  return wolves;
}

export function wolvesNearCampfire(world, wolves) {
  return wolves.filter((w) => world.campfires.some((c) => Math.hypot(w.x - c.x, w.y - c.y) < 300)).length;
}

export function nearestWolf(wolves, x, y) {
  let best = null;
  let bestD = 1e9;
  for (const w of wolves) {
    const d = Math.hypot(w.x - x, w.y - y);
    if (d < bestD) {
      bestD = d;
      best = w;
    }
  }
  return best;
}

export { onIsland };
