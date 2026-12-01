// The things that move: harpoons, the three hazards, ember pearls and the sparks
// a hit leaves behind. Every list is a fixed pool, allocated once at boot, so the
// game never allocates while it runs.

import { FIELD, HARPOON, WISP, MINE, GULL, PEARL, POOL_SIZE } from './config.js';

export const KIND_WISP = 'wisp';
export const KIND_MINE = 'mine';
export const KIND_GULL = 'gull';
export const KIND_PEARL = 'pearl';
export const KIND_HARPOON = 'harpoon';
export const KIND_SPARK = 'spark';

/** A fresh pool of entities: harpoons, hazards, pearls and sparks, all inactive. */
export function createEntities() {
  const harpoons = [];
  const hazards = [];
  const pearls = [];
  const sparks = [];
  for (let i = 0; i < POOL_SIZE; i += 1) {
    harpoons.push({ active: false, x: 0, y: 0, vy: 0 });
    hazards.push({ active: false, kind: KIND_WISP, x: 0, y: 0, vx: 0, vy: 0, t: 0, seed: 0, radius: 0 });
    pearls.push({ active: false, x: 0, y: 0, vy: 0, t: 0 });
    sparks.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, color: '#fff', size: 3 });
  }
  return { harpoons, hazards, pearls, sparks };
}

/** The first inactive slot in `pool`, or null when the pool is full. */
function free(pool) {
  for (let i = 0; i < pool.length; i += 1) if (!pool[i].active) return pool[i];
  return null;
}

/** A harpoon leaves the skiff's bow, straight up. */
export function fireHarpoon(entities, x, y) {
  const shot = free(entities.harpoons);
  if (shot === null) return false;
  shot.active = true;
  shot.x = x;
  shot.y = y;
  shot.vy = -HARPOON.speed;
  return true;
}

/** A hazard of `kind` enters at the top, over a random x, with wave-scaled speed. */
export function spawnHazard(entities, random, kind, wave) {
  const h = free(entities.hazards);
  if (h === null) return;
  const speedUp = 1 + (wave - 1) * 0.09;
  h.active = true;
  h.kind = kind;
  h.x = random.range(40, FIELD.width - 40);
  h.y = -30;
  h.t = 0;
  h.seed = random.range(0, Math.PI * 2);
  if (kind === KIND_WISP) {
    h.vy = WISP.speed * speedUp * random.range(0.85, 1.2);
    h.vx = random.range(40, 110) * (random.chance(0.5) ? -1 : 1);
    h.radius = WISP.radius;
  } else if (kind === KIND_MINE) {
    h.vy = MINE.speed * speedUp * random.range(0.8, 1.15);
    h.vx = random.range(-25, 25);
    h.radius = MINE.radius;
  } else {
    h.vy = GULL.speed * speedUp * random.range(0.85, 1.15);
    h.vx = random.range(120, 220) * (random.chance(0.5) ? -1 : 1);
    h.radius = GULL.radius;
  }
}

/** An ember pearl drifts down for the skiff to catch. */
export function spawnPearl(entities, random, x) {
  const p = free(entities.pearls);
  if (p === null) return;
  p.active = true;
  p.x = x ?? random.range(40, FIELD.width - 40);
  p.y = -20;
  p.vy = PEARL.speed * random.range(0.85, 1.2);
  p.t = 0;
}

/** A burst of sparks at (x, y): the visible reason a thing died. */
export function burst(entities, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const s = free(entities.sparks);
    if (s === null) return;
    const angle = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    s.active = true;
    s.x = x;
    s.y = y;
    s.vx = Math.cos(angle) * v;
    s.vy = Math.sin(angle) * v - 40;
    s.life = 0;
    s.max = 0.4 + Math.random() * 0.35;
    s.color = color;
    s.size = 2 + Math.random() * 4;
  }
}

/** Advance every moving thing one step; returns the hazards and pearls that left the field. */
export function stepEntities(entities, dt) {
  for (const shot of entities.harpoons) {
    if (!shot.active) continue;
    shot.y += shot.vy * dt;
    if (shot.y < -40) shot.active = false;
  }
  for (const h of entities.hazards) {
    if (!h.active) continue;
    h.t += dt;
    if (h.kind === KIND_WISP) {
      h.y += h.vy * dt;
      h.x += Math.sin(h.t * 2.2 + h.seed) * h.vx * dt;
    } else if (h.kind === KIND_MINE) {
      h.y += h.vy * dt;
      h.x += Math.sin(h.t * 1.4 + h.seed) * 30 * dt;
    } else {
      h.y += h.vy * dt * 0.6;
      h.x += h.vx * dt;
      if (h.x < 30 || h.x > FIELD.width - 30) h.vx = -h.vx;
    }
    if (h.y > FIELD.height + 50 || h.x < -60 || h.x > FIELD.width + 60) h.active = false;
  }
  for (const p of entities.pearls) {
    if (!p.active) continue;
    p.t += dt;
    p.y += p.vy * dt;
    p.x += Math.sin(p.t * 3 + p.x * 0.01) * 14 * dt;
    if (p.y > FIELD.height + 30) p.active = false;
  }
  for (const s of entities.sparks) {
    if (!s.active) continue;
    s.life += dt;
    if (s.life >= s.max) {
      s.active = false;
      continue;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += 260 * dt;
  }
}

/** Switch every entity off: a fresh wave, a fresh game. */
export function clearEntities(entities) {
  for (const pool of [entities.harpoons, entities.hazards, entities.pearls, entities.sparks]) {
    for (const e of pool) e.active = false;
  }
}
