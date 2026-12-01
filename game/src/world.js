// CINDERLIGHT — world: the island, its resources and what the player builds on it.
// Seeded so a screenshot state is the same every run. One job: hold the terrain.
import { WORLD_W, WORLD_H, TREE_HITS, ROCK_HITS, BUSH_BERRIES } from './config.js';

// mulberry32: small deterministic PRNG, seeded per shot / new game.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function islandCenter() {
  return { x: WORLD_W / 2, y: WORLD_H / 2 };
}

// The island is an ellipse; the volcano sits at its north end.
export function onIsland(x, y) {
  const c = islandCenter();
  const dx = (x - c.x) / (WORLD_W * 0.42);
  const dy = (y - c.y) / (WORLD_H * 0.42);
  return dx * dx + dy * dy <= 1;
}

export function volcano() {
  return { x: WORLD_W / 2, y: 150, r: 120 };
}

export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    seed,
    trees: [],
    rocks: [],
    bushes: [],
    campfires: [],
    walls: [],
    traps: [],
    floaters: [], // "+1 Wood" popups
    embers: [], // volcano sparks, decorative
  };
  const place = (list, n, minR, maxR, mk) => {
    let tries = 0;
    while (list.length < n && tries < 400) {
      tries += 1;
      const x = 120 + rng() * (WORLD_W - 240);
      const y = 260 + rng() * (WORLD_H - 380);
      if (!onIsland(x, y)) continue;
      const v = volcano();
      if (Math.hypot(x - v.x, y - v.y) < v.r + 60) continue;
      if (list.some((o) => Math.hypot(o.x - x, o.y - y) < minR)) continue;
      list.push(mk(x, y));
    }
  };
  place(world.trees, 26, 46, 0, (x, y) => ({ kind: 'tree', x, y, hits: TREE_HITS, sway: rng() * 6.28 }));
  place(world.rocks, 16, 52, 0, (x, y) => ({ kind: 'rock', x, y, hits: ROCK_HITS }));
  place(world.bushes, 14, 52, 0, (x, y) => ({ kind: 'bush', x, y, berries: BUSH_BERRIES }));
  for (let i = 0; i < 40; i += 1) {
    world.embers.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, s: 0.5 + rng() * 1.5, p: rng() * 6.28 });
  }
  return world;
}

export function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color: color || '#ffd76a', life: 1.1 });
}

export function updateFloaters(world, dt) {
  for (const f of world.floaters) {
    f.y -= 34 * dt;
    f.life -= dt;
  }
  world.floaters = world.floaters.filter((f) => f.life > 0);
}

// Nearest gatherable node inside range of (x, y), or null.
export function nearestNode(world, x, y, range) {
  let best = null;
  let bestD = range;
  const consider = (node) => {
    const d = Math.hypot(node.x - x, node.y - y);
    if (d < bestD) {
      bestD = d;
      best = node;
    }
  };
  for (const t of world.trees) consider(t);
  for (const r of world.rocks) consider(r);
  for (const b of world.bushes) if (b.berries > 0) consider(b);
  return best;
}

// A wall blocks movement: true when (x, y) is inside a wall block.
export function blockedByWall(world, x, y) {
  for (const w of world.walls) {
    if (w.hp > 0 && Math.abs(x - w.x) < 26 && Math.abs(y - w.y) < 26) return true;
  }
  return false;
}

export function clampToIsland(x, y, radius) {
  const c = islandCenter();
  const dx = x - c.x;
  const dy = y - c.y;
  const rx = WORLD_W * 0.42 - radius;
  const ry = WORLD_H * 0.42 - radius;
  const k = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
  if (k <= 1) return { x, y };
  const s = 1 / Math.sqrt(k);
  return { x: c.x + dx * s, y: c.y + dy * s };
}
