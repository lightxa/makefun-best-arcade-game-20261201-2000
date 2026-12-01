// The screenshot scenes behind ?shot=cover|play|storm|end. Each one plays the real
// rules forward from a fresh game for a fixed number of steps, steered by a simple
// autopilot (keep clear of what is falling, chase the lowest pearl, fire when a
// hazard is overhead), so the frame is what a short game really looks like and the
// same seed always gives the same frame.

import { FIELD, STEP } from './config.js';
import { buyTool, resetGame, stepGame } from './game.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const COVER_SECONDS = 34;
const PLAY_SECONDS = 18;
const STORM_SECONDS = 132;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** Seconds until moving in `direction` runs the skiff into a hazard; Infinity when it never does. */
function timeToHit(state, direction, horizon) {
  const p = state.player;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - p.width / 2, Math.max(p.width / 2, p.x + direction * 620 * t));
    for (const h of state.entities.hazards) {
      if (!h.active) continue;
      const y = h.y + h.vy * t;
      if (y + h.radius > p.y - 10 && y - h.radius < p.y + p.height
        && h.x + h.radius > x - p.width / 2 - 8 && h.x - h.radius < x + p.width / 2 + 8) return t;
    }
  }
  return Infinity;
}

/** The careful pilot: dodge first, chase pearls second, fire overhead. */
function autopilot(state) {
  const p = state.player;
  let pearl = null;
  for (const item of state.entities.pearls) {
    if (item.active && (pearl === null || item.y > pearl.y)) pearl = item;
  }
  const target = pearl === null ? FIELD.width / 2 : pearl.x;
  const centre = p.x;
  let steer = target > centre + 10 ? 1 : target < centre - 10 ? -1 : 0;
  if (timeToHit(state, steer, 0.6) < Infinity) {
    let best = 0;
    let bestTime = timeToHit(state, 0, 0.6);
    for (const dir of [-1, 1]) {
      const t = timeToHit(state, dir, 0.6);
      if (t > bestTime) {
        bestTime = t;
        best = dir;
      }
    }
    steer = best;
  }
  let firing = false;
  for (const h of state.entities.hazards) {
    if (h.active && h.y < p.y && Math.abs(h.x - p.x) < 42) {
      firing = true;
      break;
    }
  }
  return { steer, firing };
}

/** The reckless pilot: steers into the nearest hazard and never fires, so the game ends. */
function recklessPilot(state) {
  const p = state.player;
  let near = null;
  let nearDist = Infinity;
  for (const h of state.entities.hazards) {
    if (!h.active) continue;
    const d = Math.abs(h.x - p.x) + Math.abs(h.y - p.y);
    if (d < nearDist) {
      nearDist = d;
      near = h;
    }
  }
  if (near === null) return { steer: 0, firing: false };
  return { steer: near.x > p.x + 6 ? 1 : near.x < p.x - 6 ? -1 : 0, firing: false };
}

/** Play `seconds` of the real game with `pilot`, then return the staged scene. */
function playFor(state, seconds, pilot) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const { steer, firing } = pilot(state);
    const events = stepGame(state, steer, null, firing, false);
    if (events & 1) break;
    // The pilot buys a net when the screen is rich with pearls and the score allows it.
    if (state.score >= 40 && state.entities.pearls.some((item) => item.active)) {
      let count = 0;
      for (const item of state.entities.pearls) if (item.active) count += 1;
      if (count >= 4) buyTool(state, 'net');
    }
  }
  return state;
}

/**
 * Stage `name` from a fresh game: cover (a busy wave 3 at Lantern Row, score and
 * combo up), play (wave 2 at Salt Market), storm (wave 6 at the Tide Gate, the
 * harbour at its busiest) or end (the reckless pilot sinks, game over with a final
 * score). Returns { screen, best } for the renderer.
 */
export function stageShot(name, state) {
  resetGame(state);
  if (name === 'cover') {
    playFor(state, COVER_SECONDS, autopilot);
    state.bannerTimer = 0;
    return { screen: SCREEN_PLAY, best: state.score };
  }
  if (name === 'play') {
    playFor(state, PLAY_SECONDS, autopilot);
    state.bannerTimer = 0;
    return { screen: SCREEN_PLAY, best: state.score };
  }
  if (name === 'storm') {
    playFor(state, STORM_SECONDS, autopilot);
    state.bannerTimer = 0;
    return { screen: SCREEN_PLAY, best: state.score };
  }
  if (name === 'end') {
    // The pilot sails well first, building a real score, then grows reckless and
    // the harbour takes the skiff: game over with a final score worth showing.
    playFor(state, 45, autopilot);
    if (!state.over) playFor(state, END_LIMIT_SECONDS, recklessPilot);
    state.deathTimer = 2.4;
    return { screen: SCREEN_OVER, best: state.score };
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
