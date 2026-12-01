// The game itself: one state, stepped in fixed 1/60 s slices. It owns the score,
// the hull, the combo, the tools and every collision, and it names the exact
// reason the skiff sinks, so no death is ever a mystery.

import {
  FIELD, PLAYER, HARPOON, WISP, MINE, GULL, PEARL, TOOLS, FLARE_RADIUS, COMBO, STEP,
} from './config.js';
import { createRandom } from './random.js';
import {
  KIND_GULL, KIND_MINE, KIND_PEARL, KIND_WISP,
  burst, clearEntities, createEntities, fireHarpoon, spawnPearl, stepEntities,
} from './entities.js';
import { createWaves, dockOf, resetWaves, stepWaves } from './waves.js';

export const EVENT_OVER = 1;
export const EVENT_HIT = 2;
export const EVENT_WAVE = 4;

/** A fresh game state over `seed`: skiff centred, hull full, score zero, wave one. */
export function createGame(seed, audio) {
  const random = createRandom(seed);
  const entities = createEntities();
  const waves = createWaves();
  const state = {
    random,
    entities,
    waves,
    audio,
    time: 0,
    score: 0,
    lives: PLAYER.startLives,
    maxLives: PLAYER.maxLives,
    combo: 0,
    kills: 0,
    pearlsCaught: 0,
    braveCaught: 0,
    wave: 1,
    player: { x: FIELD.width / 2, y: FIELD.waterY - 40, width: PLAYER.width, height: PLAYER.height },
    harpoonTimer: 0,
    invulnerable: 0,
    bannerTimer: 2.2,
    deathNote: '',
    deathTimer: 0,
    flareTimer: 0,
    over: false,
  };
  return state;
}

/** Back to the start: same seed, same harbour, a fresh skiff. */
export function resetGame(state) {
  clearEntities(state.entities);
  resetWaves(state.waves);
  state.score = 0;
  state.lives = PLAYER.startLives;
  state.combo = 0;
  state.kills = 0;
  state.pearlsCaught = 0;
  state.braveCaught = 0;
  state.wave = 1;
  state.player.x = FIELD.width / 2;
  state.harpoonTimer = 0;
  state.invulnerable = 0;
  state.bannerTimer = 2.2;
  state.deathNote = '';
  state.deathTimer = 0;
  state.flareTimer = 0;
  state.over = false;
}

/** Points for a kill: the hazard's value times the combo multiplier. */
function killPoints(kind, combo) {
  const base = kind === KIND_WISP ? WISP.points : kind === KIND_MINE ? MINE.points : GULL.points;
  return base * combo;
}

/** The skiff is hit: lose a hull, reset the combo, name the cause, go dark briefly. */
function takeHit(state, note) {
  if (state.invulnerable > 0 || state.over) return 0;
  state.lives -= 1;
  state.combo = 0;
  state.invulnerable = PLAYER.invulnerable;
  state.deathNote = note;
  state.deathTimer = 2.4;
  state.audio.hit();
  burst(state.entities, state.player.x, state.player.y, '#ff5b6e', 26, 260);
  if (state.lives <= 0) {
    state.over = true;
    state.audio.gameOver();
    return EVENT_OVER;
  }
  return EVENT_HIT;
}

/** A harpoon meets a hazard: score it, spark it, and a mine bursts where it dies. */
function harpoonHits(state) {
  let events = 0;
  for (const shot of state.entities.harpoons) {
    if (!shot.active) continue;
    for (const h of state.entities.hazards) {
      if (!h.active) continue;
      const dx = Math.abs(shot.x - h.x);
      const dy = Math.abs(shot.y - h.y);
      if (dx < h.radius + HARPOON.width && dy < h.radius + HARPOON.height) {
        shot.active = false;
        h.active = false;
        state.combo = Math.min(COMBO.max, state.combo + COMBO.step);
        state.kills += 1;
        const points = killPoints(h.kind, state.combo);
        state.score += points;
        state.audio.pop();
        const color = h.kind === KIND_WISP ? '#ff9f43' : h.kind === KIND_MINE ? '#e5534b' : '#eef1f5';
        burst(state.entities, h.x, h.y, color, 18, 220);
        if (h.kind === KIND_MINE) {
          state.audio.blast();
          burst(state.entities, h.x, h.y, '#ffb347', 22, 300);
          // The blast catches anything close: the mine pays for its own death.
          for (const other of state.entities.hazards) {
            if (!other.active || other === h) continue;
            const dist = Math.hypot(other.x - h.x, other.y - h.y);
            if (dist < MINE.blastRadius) {
              other.active = false;
              state.combo = Math.min(COMBO.max, state.combo + COMBO.step);
              state.kills += 1;
              state.score += killPoints(other.kind, state.combo);
              burst(state.entities, other.x, other.y, '#ff9f43', 12, 200);
            }
          }
        }
        // A popped hazard sometimes drops a pearl.
        if (state.random.chance(0.35)) spawnPearl(state.entities, state.random, h.x);
        break;
      }
    }
  }
  return events;
}

/** The skiff meets a hazard or a pearl: the harbour's two collisions. */
function bodyHits(state) {
  let events = 0;
  const p = state.player;
  for (const h of state.entities.hazards) {
    if (!h.active) continue;
    const dx = Math.abs(h.x - p.x);
    const dy = Math.abs(h.y - p.y);
    if (dx < h.radius + p.width / 2 - 8 && dy < h.radius + p.height / 2) {
      h.active = false;
      const note = h.kind === KIND_WISP
        ? 'An ember wisp kissed the hull and it caught fire.'
        : h.kind === KIND_MINE
          ? 'A drift mine found the skiff in the dark.'
          : 'A gull stooped and tore the sail.';
      burst(state.entities, h.x, h.y, '#ff5b6e', 20, 240);
      events |= takeHit(state, note);
      if (state.over) return EVENT_OVER;
    }
  }
  for (const pearl of state.entities.pearls) {
    if (!pearl.active) continue;
    const dx = Math.abs(pearl.x - p.x);
    const dy = Math.abs(pearl.y - (p.y + 4));
    if (dx < PEARL.radius + p.width / 2 && dy < PEARL.radius + p.height / 2 + 8) {
      pearl.active = false;
      state.pearlsCaught += 1;
      // BRAVE: a hazard within reach triples the pearl's pay.
      let brave = false;
      for (const h of state.entities.hazards) {
        if (h.active && Math.hypot(h.x - pearl.x, h.y - pearl.y) < PEARL.braveRange) {
          brave = true;
          break;
        }
      }
      const points = brave ? PEARL.points * PEARL.braveMultiplier : PEARL.points;
      if (brave) {
        state.braveCaught += 1;
        state.audio.brave();
      } else {
        state.audio.pearl();
      }
      state.score += points;
      burst(state.entities, pearl.x, pearl.y, '#7ee0c3', 10, 140);
    }
  }
  return events;
}

/** Buy a tool with score. Returns true when the harbour sells it. */
export function buyTool(state, name) {
  const tool = TOOLS[name];
  if (!tool) return false;
  if (name === 'patch' && state.lives >= state.maxLives) {
    state.audio.denied();
    return false;
  }
  if (state.score < tool.cost) {
    state.audio.denied();
    return false;
  }
  state.score -= tool.cost;
  if (name === 'net') {
    let caught = 0;
    for (const pearl of state.entities.pearls) {
      if (!pearl.active) continue;
      pearl.active = false;
      caught += 1;
      state.pearlsCaught += 1;
      state.score += PEARL.points;
      burst(state.entities, pearl.x, pearl.y, '#7ee0c3', 8, 120);
    }
    if (caught === 0) state.score += tool.cost;
  } else if (name === 'flare') {
    state.flareTimer = 0.5;
    for (const h of state.entities.hazards) {
      if (!h.active) continue;
      const dist = Math.hypot(h.x - state.player.x, h.y - state.player.y);
      if (dist < FLARE_RADIUS) {
        h.active = false;
        state.combo = Math.min(COMBO.max, state.combo + COMBO.step);
        state.kills += 1;
        state.score += killPoints(h.kind, state.combo);
        burst(state.entities, h.x, h.y, '#ffd166', 14, 200);
      }
    }
    state.audio.blast();
  } else if (name === 'patch') {
    state.lives += 1;
  }
  state.audio.buy();
  return true;
}

/**
 * One fixed step of the game. `steer` is -1, 0 or 1, `pointerX` the mouse's x in
 * field coordinates (or null), `firing` whether a harpoon is wanted, `attract`
 * true on the title screen, where the harbour plays itself. Returns event flags.
 */
export function stepGame(state, steer, pointerX, firing, attract) {
  state.time += STEP;
  if (state.bannerTimer > 0) state.bannerTimer -= STEP;
  if (state.deathTimer > 0) state.deathTimer -= STEP;
  if (state.flareTimer > 0) state.flareTimer -= STEP;
  if (state.invulnerable > 0) state.invulnerable -= STEP;
  let events = 0;

  // The skiff steers: keys answer in the same frame; the mouse pulls it toward the pointer.
  const p = state.player;
  if (pointerX !== null && steer === 0) {
    const dx = pointerX - p.x;
    p.x += Math.max(-PLAYER.speed * STEP, Math.min(PLAYER.speed * STEP, dx));
  } else {
    p.x += steer * PLAYER.speed * STEP;
  }
  p.x = Math.max(p.width / 2, Math.min(FIELD.width - p.width / 2, p.x));

  // The title screen's harbour plays itself: hazards drift, pearls fall, nobody dies.
  if (attract) {
    stepWaves(state.waves, state.entities, state.random, STEP);
    stepEntities(state.entities, STEP);
    return 0;
  }

  state.harpoonTimer -= STEP;
  if (firing && state.harpoonTimer <= 0) {
    if (fireHarpoon(state.entities, p.x, p.y - 20)) {
      state.harpoonTimer = PLAYER.harpoonCooldown;
      state.audio.shoot();
    }
  }

  const waveEvent = stepWaves(state.waves, state.entities, state.random, STEP);
  if (waveEvent === 'wave') {
    state.wave = state.waves.wave;
    state.bannerTimer = 2.6;
    state.audio.horn();
    events |= EVENT_WAVE;
  }
  stepEntities(state.entities, STEP);
  harpoonHits(state);
  events |= bodyHits(state);
  if (state.over) events |= EVENT_OVER;
  return events;
}

/** The dock this state is fought at, for the renderer. */
export function currentDock(state) {
  return dockOf(state.wave);
}
