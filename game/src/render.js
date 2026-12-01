// CINDERLIGHT — render: everything the eye sees. World, light, HUD.
// One job: draw the current state. No updates, no input, no logic.
import {
  CANVAS_W, CANVAS_H, WORLD_W, WORLD_H, RECIPES, ITEM_NAMES, ITEM_COLORS,
  TOTAL_NIGHTS, DAY_LENGTH, NIGHT_LENGTH, PLAYER_MAX_HP, PLAYER_MAX_HUNGER,
  CAMPFIRE_LIGHT, TORCH_LIGHT, PLAYER_LIGHT,
} from './config.js';
import { islandCenter, volcano } from './world.js';
import { costText } from './crafting.js';

const overlay = document.createElement('canvas');
overlay.width = CANVAS_W;
overlay.height = CANVAS_H;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, bg) {
  ctx.fillStyle = bg || 'rgba(0,0,0,0.55)';
  rr(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = fill;
  if (frac > 0) {
    rr(ctx, x + 2, y + 2, Math.max(4, (w - 4) * Math.min(1, frac)), h - 4, 3);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  rr(ctx, x, y, w, h, 4);
  ctx.stroke();
}

function label(ctx, text, x, y, size, color, align, weight) {
  ctx.font = `${weight || 'bold'} ${size}px Verdana, sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color || '#fff';
  ctx.fillText(text, x, y);
}

export function drawGame(ctx, state, time) {
  const { world, player, wolves } = state;
  const cam = {
    x: Math.max(0, Math.min(WORLD_W - CANVAS_W, player.x - CANVAS_W / 2)),
    y: Math.max(0, Math.min(WORLD_H - CANVAS_H, player.y - CANVAS_H / 2)),
  };
  drawWorld(ctx, state, cam, time);
  drawLighting(ctx, state, cam, time);
  drawHud(ctx, state, time);
}

function drawWorld(ctx, state, cam, time) {
  const { world, player, wolves } = state;
  ctx.save();
  ctx.translate(-cam.x, -cam.y);

  // Ocean around the island.
  ctx.fillStyle = '#0b3550';
  ctx.fillRect(cam.x - 20, cam.y - 20, CANVAS_W + 40, CANVAS_H + 40);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.ellipse(islandCenter().x, islandCenter().y, WORLD_W * 0.42 + 18 + i * 14, WORLD_H * 0.42 + 18 + i * 14, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Island ground: sand rim, grass heart, ash near the volcano.
  const c = islandCenter();
  const g = ctx.createRadialGradient(c.x, c.y, 60, c.x, c.y, WORLD_W * 0.42);
  g.addColorStop(0, '#5d7a3a');
  g.addColorStop(0.55, '#6d8a44');
  g.addColorStop(0.85, '#c2a468');
  g.addColorStop(1, '#d9c184');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, WORLD_W * 0.42, WORLD_H * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ash field under the volcano.
  const v = volcano();
  const ag = ctx.createRadialGradient(v.x, v.y, 10, v.x, v.y, v.r + 90);
  ag.addColorStop(0, 'rgba(70,60,58,0.85)');
  ag.addColorStop(1, 'rgba(70,60,58,0)');
  ctx.fillStyle = ag;
  ctx.beginPath();
  ctx.arc(v.x, v.y, v.r + 90, 0, Math.PI * 2);
  ctx.fill();

  // Grass tufts (seeded by embers list, cheap decoration).
  ctx.fillStyle = 'rgba(40,70,25,0.5)';
  for (const e of world.embers) {
    ctx.fillRect(e.x, e.y, 3, 7);
  }

  // Volcano: cone, crater glow, drifting smoke.
  ctx.fillStyle = '#4a3a34';
  ctx.beginPath();
  ctx.moveTo(v.x - v.r, v.y + 70);
  ctx.lineTo(v.x - 34, v.y - 52);
  ctx.lineTo(v.x + 34, v.y - 52);
  ctx.lineTo(v.x + v.r, v.y + 70);
  ctx.closePath();
  ctx.fill();
  const flick = 0.7 + Math.sin(time * 3) * 0.3;
  ctx.fillStyle = `rgba(255,${90 + Math.floor(60 * flick)},20,${0.75 * flick})`;
  ctx.beginPath();
  ctx.ellipse(v.x, v.y - 52, 36, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(200,200,200,0.35)';
  for (let i = 0; i < 4; i += 1) {
    const sy = v.y - 90 - ((time * 22 + i * 46) % 170);
    ctx.beginPath();
    ctx.arc(v.x + Math.sin(time + i * 2) * 18, sy, 14 + i * 4, 0, Math.PI * 2);
    ctx.fill();
  }
  label(ctx, 'EMBER PEAK', v.x, v.y + 96, 13, 'rgba(255,220,170,0.85)', 'center');

  // Berry bushes.
  for (const b of world.bushes) {
    ctx.fillStyle = '#2f5d2a';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e5484d';
    for (let i = 0; i < b.berries; i += 1) {
      const a = (i / 3) * Math.PI * 2 + 0.5;
      ctx.beginPath();
      ctx.arc(b.x + Math.cos(a) * 10, b.y + Math.sin(a) * 8, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Rocks.
  for (const r of world.rocks) {
    ctx.fillStyle = '#8b9096';
    ctx.beginPath();
    ctx.moveTo(r.x - 22, r.y + 12);
    ctx.lineTo(r.x - 8, r.y - 18);
    ctx.lineTo(r.x + 14, r.y - 14);
    ctx.lineTo(r.x + 22, r.y + 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6e747a';
    ctx.beginPath();
    ctx.moveTo(r.x - 8, r.y - 18);
    ctx.lineTo(r.x + 14, r.y - 14);
    ctx.lineTo(r.x + 6, r.y + 12);
    ctx.lineTo(r.x - 10, r.y + 12);
    ctx.closePath();
    ctx.fill();
    label(ctx, '⛏ ' + r.hits, r.x, r.y - 26, 11, '#dfe6ec', 'center');
  }
  // Trees.
  for (const t of world.trees) {
    const sway = Math.sin(time * 1.2 + t.sway) * 2;
    ctx.fillStyle = '#7a4a22';
    ctx.fillRect(t.x - 4, t.y - 6, 8, 26);
    ctx.fillStyle = '#2e6b2e';
    ctx.beginPath();
    ctx.arc(t.x + sway, t.y - 26, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3d8a3d';
    ctx.beginPath();
    ctx.arc(t.x + sway - 8, t.y - 34, 14, 0, Math.PI * 2);
    ctx.fill();
    label(ctx, '🪓 ' + t.hits, t.x, t.y - 56, 11, '#dfe6ec', 'center');
  }
  // Spike traps.
  for (const t of world.traps) {
    ctx.fillStyle = t.armed ? '#c9a227' : '#5a5348';
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(t.x + Math.cos(a) * 16, t.y + Math.sin(a) * 16);
      ctx.lineTo(t.x, t.y - 10);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Wood walls.
  for (const w of world.walls) {
    ctx.fillStyle = '#8a5a28';
    ctx.fillRect(w.x - 24, w.y - 24, 48, 48);
    ctx.fillStyle = '#a9743a';
    for (let i = -1; i <= 1; i += 1) ctx.fillRect(w.x - 24 + i * 16, w.y - 24, 4, 48);
    bar(ctx, w.x - 20, w.y - 32, 40, 5, w.hp / 40, '#ffb347');
  }
  // Campfires.
  for (const cf of world.campfires) {
    const fl = 0.8 + Math.sin(time * 9 + cf.x) * 0.2;
    ctx.fillStyle = 'rgba(255,140,30,0.25)';
    ctx.beginPath();
    ctx.arc(cf.x, cf.y, 46 * fl, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#777';
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cf.x + Math.cos(a) * 20, cf.y + Math.sin(a) * 14, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ff7b1c';
    ctx.beginPath();
    ctx.moveTo(cf.x - 12, cf.y + 6);
    ctx.quadraticCurveTo(cf.x - 4, cf.y - 26 * fl, cf.x, cf.y - 34 * fl);
    ctx.quadraticCurveTo(cf.x + 4, cf.y - 26 * fl, cf.x + 12, cf.y + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.moveTo(cf.x - 6, cf.y + 6);
    ctx.quadraticCurveTo(cf.x, cf.y - 16 * fl, cf.x + 6, cf.y + 6);
    ctx.closePath();
    ctx.fill();
    label(ctx, 'CAMPFIRE', cf.x, cf.y - 46, 11, '#ffd76a', 'center');
  }

  // Wolves + boss.
  for (const w of wolves) {
    drawWolf(ctx, w, time);
  }

  // Player: hooded survivor with cloak, spear when owned, swing arc.
  const p = player;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.swing > 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 44, p.facing > 0 ? -0.9 : Math.PI - 0.9, p.facing > 0 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8821e';
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c96a12';
  ctx.beginPath();
  ctx.arc(0, -6, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe0b3';
  ctx.beginPath();
  ctx.arc(p.facing * 4, -6, 6, 0, Math.PI * 2);
  ctx.fill();
  if (p.hasSpear) {
    ctx.strokeStyle = '#c8d2dc';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.facing * 10, 8);
    ctx.lineTo(p.facing * 34, -22);
    ctx.stroke();
  }
  if (p.hasTorch) {
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(-p.facing * 18, -4, 6 + Math.sin(time * 8) * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  label(ctx, 'YOU', p.x, p.y - 30, 11, '#fff', 'center');

  // Floating pickups.
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.min(1, f.life);
    label(ctx, f.text, f.x, f.y, 15, f.color, 'center');
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawWolf(ctx, w, time) {
  const bob = Math.sin(time * 6 + w.x * 0.01) * 2;
  ctx.save();
  ctx.translate(w.x, w.y + bob);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, w.r - 2, w.r, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = w.flash > 0 ? '#8a8f96' : w.isBoss ? '#1c1220' : '#23262e';
  ctx.beginPath();
  ctx.ellipse(0, 0, w.r, w.r * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head + ears, facing left (toward the player in shots).
  ctx.beginPath();
  ctx.arc(-w.r * 0.8, -4, w.r * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-w.r * 0.8 - 8, -w.r * 0.9);
  ctx.lineTo(-w.r * 0.8 - 2, -w.r * 1.25);
  ctx.lineTo(-w.r * 0.8 + 4, -w.r * 0.85);
  ctx.closePath();
  ctx.fill();
  // Glowing eyes — the Gloomwolf signature.
  const eye = w.isBoss ? '#ff2e2e' : '#ffe14d';
  ctx.fillStyle = eye;
  ctx.beginPath();
  ctx.arc(-w.r * 0.95, -6, w.isBoss ? 5 : 3.4, 0, Math.PI * 2);
  ctx.arc(-w.r * 0.65, -6, w.isBoss ? 5 : 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Name + HP above the creature.
  const nameSize = w.isBoss ? 16 : 12;
  label(ctx, w.name, w.x, w.y - w.r - 16, nameSize, w.isBoss ? '#ff5a5a' : '#ffe14d', 'center');
  bar(ctx, w.x - (w.isBoss ? 34 : 22), w.y - w.r - 10, w.isBoss ? 68 : 44, 5, w.hp / w.maxHp, w.isBoss ? '#ff2e2e' : '#e5484d');
}

function drawLighting(ctx, state, cam, time) {
  const { world, player, isNight } = state;
  if (!isNight) {
    // Daylight: a faint warm wash.
    ctx.fillStyle = 'rgba(255,214,120,0.05)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    return;
  }
  const o = overlay.getContext('2d');
  o.clearRect(0, 0, CANVAS_W, CANVAS_H);
  o.globalCompositeOperation = 'source-over';
  o.fillStyle = 'rgba(5,8,30,0.62)';
  o.fillRect(0, 0, CANVAS_W, CANVAS_H);
  o.globalCompositeOperation = 'destination-out';
  const hole = (sx, sy, r, strength) => {
    const g = o.createRadialGradient(sx, sy, 4, sx, sy, r);
    g.addColorStop(0, `rgba(0,0,0,${strength})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    o.fillStyle = g;
    o.beginPath();
    o.arc(sx, sy, r, 0, Math.PI * 2);
    o.fill();
  };
  hole(player.x - cam.x, player.y - cam.y, player.hasTorch ? TORCH_LIGHT : PLAYER_LIGHT, 0.95);
  for (const cf of world.campfires) {
    hole(cf.x - cam.x, cf.y - cam.y, CAMPFIRE_LIGHT, 0.98);
  }
  const v = volcano();
  hole(v.x - cam.x, v.y - cam.y, 190, 0.7);
  ctx.drawImage(overlay, 0, 0);
}

function drawHud(ctx, state, time) {
  const { player, wolves, day, isNight, dayClock, message, messageLife, phase } = state;
  const night = isNight;
  // Top bar.
  ctx.fillStyle = 'rgba(8,12,24,0.82)';
  ctx.fillRect(0, 0, CANVAS_W, 72);
  ctx.fillStyle = '#ff9d2e';
  ctx.fillRect(0, 72, CANVAS_W, 3);
  label(ctx, 'CINDERLIGHT', 18, 26, 22, '#ffb347', 'left', 'bold');
  label(ctx, '7 Nights on Ember Isle', 18, 52, 12, '#c8b48a', 'left');
  label(ctx, `DAY ${Math.min(day, TOTAL_NIGHTS)}/${TOTAL_NIGHTS}`, 250, 30, 20, '#fff', 'left', 'bold');
  // Day / night clock.
  const dayFrac = dayClock / (night ? NIGHT_LENGTH : DAY_LENGTH);
  label(ctx, night ? '🌙 NIGHT' : '☀️ DAY', 380, 30, 16, night ? '#9db8ff' : '#ffd76a', 'left', 'bold');
  bar(ctx, 380, 44, 150, 10, dayFrac, night ? '#5a6fd6' : '#ffb347');
  const clockText = night
    ? `night ${Math.floor(dayClock)}s / ${NIGHT_LENGTH}s`
    : `day ${Math.floor(dayClock)}s / ${DAY_LENGTH}s`;
  label(ctx, clockText, 540, 38, 12, '#dfe6ec', 'left');
  // HP + Hunger.
  label(ctx, 'HP', 652, 24, 13, '#fff', 'left', 'bold');
  bar(ctx, 678, 14, 150, 16, player.hp / PLAYER_MAX_HP, player.hp > 30 ? '#4ade80' : '#ef4444');
  label(ctx, `${Math.ceil(player.hp)}/100`, 833, 24, 12, '#fff', 'left');
  label(ctx, 'HUNGER', 652, 52, 12, '#fff', 'left', 'bold');
  bar(ctx, 712, 42, 150, 16, player.hunger / PLAYER_MAX_HUNGER, player.hunger > 30 ? '#f59e0b' : '#ef4444');
  label(ctx, `${Math.ceil(player.hunger)}/100`, 867, 52, 12, '#fff', 'left');
  // Wolves + score.
  const boss = wolves.find((w) => w.isBoss);
  label(ctx, `🐺 WOLVES: ${wolves.length}`, 930, 26, 15, wolves.length ? '#ff8a8a' : '#9fe8a9', 'left', 'bold');
  label(ctx, `SCORE ${player.score}`, 930, 52, 13, '#fff', 'left', 'bold');
  label(ctx, `BEST ${Math.max(player.score, state.best || 0)}`, 1080, 52, 13, '#ffd76a', 'left');
  // Objective strip.
  ctx.fillStyle = 'rgba(8,12,24,0.6)';
  ctx.fillRect(0, 75, CANVAS_W, 24);
  label(ctx, 'WIN: Survive 7 nights, slay the Nightmaw   •   LOSE: HP 0 / Hunger 0', 18, 87, 13, '#ffe9b0', 'left');
  label(ctx, 'WASD move  •  E gather  •  SPACE attack  •  1 eat berry  •  3 bandage  •  C craft', 700, 87, 12, '#b9c4d0', 'left');

  // Boss bar.
  if (boss) {
    ctx.fillStyle = 'rgba(8,12,24,0.8)';
    rr(ctx, CANVAS_W / 2 - 220, 108, 440, 34, 6);
    ctx.fill();
    label(ctx, 'NIGHTMAW — Boss of Night 7', CANVAS_W / 2, 120, 13, '#ff5a5a', 'center', 'bold');
    bar(ctx, CANVAS_W / 2 - 200, 128, 400, 10, boss.hp / boss.maxHp, '#ff2e2e');
  }

  // Inventory: 6 slots, bottom-left.
  const slots = ['wood', 'stone', 'berry', 'torch', 'spear', 'bandage'];
  label(ctx, 'INVENTORY', 18, 640, 12, '#fff', 'left', 'bold');
  slots.forEach((item, i) => {
    const x = 18 + i * 62;
    const y = 652;
    ctx.fillStyle = 'rgba(8,12,24,0.8)';
    rr(ctx, x, y, 54, 54, 6);
    ctx.fill();
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 1.5;
    rr(ctx, x, y, 54, 54, 6);
    ctx.stroke();
    ctx.fillStyle = ITEM_COLORS[item];
    ctx.beginPath();
    ctx.arc(x + 27, y + 20, 11, 0, Math.PI * 2);
    ctx.fill();
    label(ctx, ITEM_NAMES[item], x + 27, y + 42, 10, '#fff', 'center');
    label(ctx, String(player.inv[item] || 0), x + 46, y + 12, 14, '#fff', 'center', 'bold');
  });

  // Craft menu: right side, all 8 recipes with costs.
  const mx = 1010;
  const my = 150;
  ctx.fillStyle = 'rgba(8,12,24,0.85)';
  rr(ctx, mx, my, 252, 300, 8);
  ctx.fill();
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 1.5;
  rr(ctx, mx, my, 252, 300, 8);
  ctx.stroke();
  label(ctx, 'CRAFT  [C]  —  8 craftables', mx + 14, my + 18, 13, '#ffb347', 'left', 'bold');
  RECIPES.forEach((r, i) => {
    const y = my + 44 + i * 30;
    const afford = state.craftAfford ? state.craftAfford[r.id] : false;
    ctx.fillStyle = afford ? 'rgba(74,222,128,0.16)' : 'rgba(255,255,255,0.04)';
    rr(ctx, mx + 8, y - 13, 236, 26, 4);
    ctx.fill();
    label(ctx, `${i + 1} ${r.name}`, mx + 14, y, 12, afford ? '#a7f3c9' : '#dfe6ec', 'left', 'bold');
    label(ctx, costText(r), mx + 238, y, 11, afford ? '#4ade80' : '#9aa7b5', 'right');
  });
  label(ctx, 'Wood burns for light — or becomes a wall.', mx + 14, my + 282, 11, '#c8b48a', 'left');

  // Night banner.
  if (night && state.nightBanner > 0) {
    ctx.globalAlpha = Math.min(1, state.nightBanner);
    label(ctx, `NIGHT ${day} — THE GLOOMWOLVES HUNT`, CANVAS_W / 2, 170, 24, '#ff8a8a', 'center', 'bold');
    ctx.globalAlpha = 1;
  }
  // Dawn hint on night 7.
  if (day === 7 && night) {
    label(ctx, 'Dawn is coming — hold the fire until morning.', CANVAS_W / 2, 200, 14, '#ffd76a', 'center');
  }

  // Toast message.
  if (message && messageLife > 0) {
    ctx.globalAlpha = Math.min(1, messageLife);
    ctx.fillStyle = 'rgba(8,12,24,0.85)';
    const w = ctx.measureText(message).width + 28;
    rr(ctx, CANVAS_W / 2 - w / 2 - 180, 606, w + 360, 30, 6);
    ctx.fill();
    label(ctx, message, CANVAS_W / 2, 621, 13, '#ffe9b0', 'center');
    ctx.globalAlpha = 1;
  }

  // Win / lose banners.
  if (phase === 'won') {
    ctx.fillStyle = 'rgba(8,20,10,0.72)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    label(ctx, '☀️ DAWN OF DAY 8', CANVAS_W / 2, 300, 40, '#ffd76a', 'center', 'bold');
    label(ctx, 'You survived 7 nights and slew the Nightmaw!', CANVAS_W / 2, 350, 20, '#fff', 'center');
    label(ctx, `SCORE ${player.score}  •  WOLVES SLAIN ${player.kills}  •  GATHERED ${player.gathered}  •  CRAFTED ${player.crafted}`, CANVAS_W / 2, 390, 15, '#dfe6ec', 'center');
    label(ctx, 'WIN: Survive 7 nights, slay the Nightmaw — DONE', CANVAS_W / 2, 430, 15, '#4ade80', 'center', 'bold');
  } else if (phase === 'lost') {
    ctx.fillStyle = 'rgba(20,8,8,0.72)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    label(ctx, 'THE EMBER DIES', CANVAS_W / 2, 300, 40, '#ff6b6b', 'center', 'bold');
    label(ctx, player.hp <= 0 ? 'Your HP reached 0.' : 'Your hunger reached 0.', CANVAS_W / 2, 350, 20, '#fff', 'center');
    label(ctx, `You fell on Night ${day}.  SCORE ${player.score}`, CANVAS_W / 2, 390, 15, '#dfe6ec', 'center');
    label(ctx, 'LOSE: HP 0 / Hunger 0', CANVAS_W / 2, 430, 15, '#ff8a8a', 'center', 'bold');
  } else if (phase === 'title') {
    ctx.fillStyle = 'rgba(8,12,24,0.55)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    label(ctx, 'CINDERLIGHT', CANVAS_W / 2, 260, 56, '#ffb347', 'center', 'bold');
    label(ctx, '7 Nights on Ember Isle  •  7 nights, 8 craftables, 3 wolf packs, 1 boss', CANVAS_W / 2, 310, 18, '#fff', 'center');
    label(ctx, 'Gather by day. Build by dusk. Survive the wolves by night.', CANVAS_W / 2, 345, 15, '#ffe9b0', 'center');
    label(ctx, 'Press ENTER to begin — WASD move, E gather, SPACE attack, C craft', CANVAS_W / 2, 400, 15, '#dfe6ec', 'center');
  }
}
