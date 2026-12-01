// CINDERLIGHT — main: the game loop, day/night cycle and rules glue.
// One job: own the state and tick it. Drawing lives in render.js.
import {
  CANVAS_W, CANVAS_H, DAY_LENGTH, NIGHT_LENGTH, TOTAL_NIGHTS,
  RECIPES, PLAYER_MAX_HP,
} from './config.js';
import { createWorld, updateFloaters, makeRng, islandCenter } from './world.js';
import {
  createPlayer, movePlayer, updateNeeds, gather, attack, updateWolves,
  spawnNightPack, eatBerry, useBandage, wolvesForNight,
} from './entities.js';
import { craft, canAfford, listRecipes } from './crafting.js';
import { drawGame } from './render.js';
import { attachInput, moveVector, consumeClick, pressed } from './input.js';
import { sfx, ensureAudio } from './audio.js';
import './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
attachInput(canvas);

export const state = {
  phase: 'title', // title | play | won | lost
  world: null,
  player: null,
  wolves: [],
  day: 1,
  dayClock: 0, // seconds into the current day or night
  isNight: false,
  nightSpawned: false,
  nightBanner: 0,
  message: '',
  messageLife: 0,
  best: 0,
  rng: makeRng(20261130),
  craftAfford: {},
  time: 0,
  craftOpen: true,
};

function say(msg, secs) {
  state.message = msg;
  state.messageLife = secs || 3;
}

function newGame(seed) {
  state.world = createWorld(seed);
  const c = islandCenter();
  state.player = createPlayer(c.x + 120, c.y + 160);
  state.wolves = [];
  state.day = 1;
  state.dayClock = 0;
  state.isNight = false;
  state.nightSpawned = false;
  state.nightBanner = 0;
  state.phase = 'play';
  state.best = 0;
  state.rng = makeRng(seed);
  refreshCraft();
  say('Day 1 — gather wood, stone and berries before dark!', 4);
}

function refreshCraft() {
  const afford = {};
  for (const r of listRecipes(state.player)) afford[r.id] = r.affordable;
  state.craftAfford = afford;
}

function nearCampfire() {
  return state.world.campfires.some(
    (c) => Math.hypot(c.x - state.player.x, c.y - state.player.y) < 150,
  );
}

function startNight() {
  state.isNight = true;
  state.dayClock = 0;
  state.nightSpawned = true;
  state.nightBanner = 3;
  const n = spawnNightPack(state.world, state.wolves, state.day, state.rng);
  sfx.howl();
  say(`Night ${state.day} — ${n} wolves close in! Keep the fire burning.`, 4);
}

function startDay() {
  state.day += 1;
  state.isNight = false;
  state.dayClock = 0;
  state.nightSpawned = false;
  if (state.day > TOTAL_NIGHTS) {
    state.phase = 'won';
    state.player.score += 500;
    sfx.win();
    say('Dawn of day 8 — you survived!', 5);
    return;
  }
  say(`Day ${state.day} — the sun is up. Gather and rebuild.`, 4);
  refreshCraft();
}

function handleKeys(dt) {
  const p = state.player;
  if (pressed('enter') && state.phase === 'title') {
    newGame(20261130);
    return;
  }
  if (state.phase !== 'play') return;
  if (pressed('e')) {
    const got = gather(p, state.world, dt);
    if (got) sfx.chop();
  }
  if (pressed(' ')) {
    if (attack(p, state.wolves, state.world, dt) > 0) sfx.hit();
  }
  if (pressed('1')) {
    if (eatBerry(p, state.world)) sfx.pickup();
  }
  if (pressed('2')) {
    const msg = craft(p, state.world, 'campfire', nearCampfire());
    if (msg) {
      say(msg, 3);
      sfx.craft();
      refreshCraft();
    }
  }
  if (pressed('3')) {
    if (useBandage(p, state.world)) sfx.pickup();
  }
  if (pressed('c')) {
    state.craftOpen = !state.craftOpen;
  }
  // Number keys 1-8 craft when the craft panel is open (1 is eat, so craft uses shift+number).
  // Simpler: keys 4..9 craft recipes 2..7, key 0 crafts recipe 8.
  const craftKeys = ['4', '5', '6', '7', '8', '9', '0'];
  const craftIds = ['torch', 'spear', 'wall', 'bandage', 'meal', 'axe', 'trap'];
  craftKeys.forEach((k, i) => {
    if (pressed(k)) {
      const msg = craft(p, state.world, craftIds[i], nearCampfire());
      if (msg) {
        say(msg, 3);
        sfx.craft();
        refreshCraft();
      }
    }
  });
  if (pressed('m')) ensureAudio();
}

function handleClicks() {
  const click = consumeClick();
  if (!click || state.phase !== 'play') return;
  ensureAudio();
  // Click a craft row to craft it.
  const mx = 1010;
  const my = 150;
  if (click.x >= mx && click.x <= mx + 252 && click.y >= my && click.y <= my + 300) {
    const idx = Math.floor((click.y - (my + 44) + 13) / 30);
    if (idx >= 0 && idx < RECIPES.length) {
      const msg = craft(state.player, state.world, RECIPES[idx].id, nearCampfire());
      if (msg) {
        say(msg, 3);
        sfx.craft();
        refreshCraft();
      }
    }
  }
}

function tick(dt) {
  state.time += dt;
  if (state.phase === 'title') {
    if (pressed('enter')) newGame(20261130);
    return;
  }
  if (state.phase !== 'play') return;

  // Day / night clock.
  state.dayClock += dt;
  const limit = state.isNight ? NIGHT_LENGTH : DAY_LENGTH;
  if (!state.isNight && state.dayClock >= DAY_LENGTH) {
    startNight();
  } else if (state.isNight && state.dayClock >= NIGHT_LENGTH) {
    startDay();
    if (state.phase !== 'play') return;
  }
  state.nightBanner = Math.max(0, state.nightBanner - dt);
  state.messageLife = Math.max(0, state.messageLife - dt);

  const p = state.player;
  movePlayer(p, moveVector(), dt, state.world);
  updateNeeds(p, dt);
  state.wolves = updateWolves(state.wolves, p, state.world, dt, state.isNight);
  updateFloaters(state.world, dt);
  if (p.hp <= 0) {
    state.phase = 'lost';
    sfx.lose();
  }
  state.best = Math.max(state.best, p.score);
}

// Deterministic shot states live in shots.js; it calls this to freeze a frame.
export function applyShot(shotName) {
  return window.__cinderShots && window.__cinderShots[shotName]
    ? window.__cinderShots[shotName](state, { newGame, say, refreshCraft, spawnNightPack })
    : false;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!window.__cinderFrozen) {
    handleKeys(dt);
    handleClicks();
    tick(dt);
  }
  drawGame(ctx, state, state.time);
  requestAnimationFrame(frame);
}

// Boot: a fresh world behind the title screen.
state.world = createWorld(20261130);
state.player = createPlayer(islandCenter().x + 120, islandCenter().y + 160);
state.player.hp = 78;
state.player.hunger = 64;
refreshCraft();

// Screenshot mode: ?shot=night3 (or day-gather, craft-wall, boss-night7)
// poses a deterministic seeded state and freezes the tick so the frame is stable.
const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName) {
  applyShot(shotName);
}
requestAnimationFrame(frame);
