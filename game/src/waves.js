// Waves and docks: every wave is one dock of Cinderport, visited in order, and the
// harbour grows busier and faster with each cycle. The spawner deals hazards from
// the dock's mix and pearls on their own slower clock.

import { DOCKS, WAVE } from './config.js';
import { KIND_GULL, KIND_MINE, KIND_WISP, spawnHazard, spawnPearl } from './entities.js';

/** A fresh wave clock: wave 1 at North Pier, no time banked. */
export function createWaves() {
  return { wave: 1, timeInWave: 0, spawnTimer: 0.6, pearlTimer: 1.6, announced: false };
}

/** The dock this wave is fought at. */
export function dockOf(wave) {
  return DOCKS[(wave - 1) % DOCKS.length];
}

/** Seconds between hazard spawns at this wave: shorter as the waves climb. */
export function spawnInterval(wave) {
  return Math.max(WAVE.spawnFloor, WAVE.spawnStart * Math.pow(0.93, wave - 1));
}

/** One step of the wave clock. Returns 'wave' when a new wave opens, else null. */
export function stepWaves(waves, entities, random, dt) {
  waves.timeInWave += dt;
  waves.spawnTimer -= dt;
  waves.pearlTimer -= dt;
  const dock = dockOf(waves.wave);
  if (waves.spawnTimer <= 0) {
    waves.spawnTimer = spawnInterval(waves.wave) * random.range(0.75, 1.25);
    const roll = random.next();
    let kind = KIND_WISP;
    if (roll < dock.mix.gull) kind = KIND_GULL;
    else if (roll < dock.mix.gull + dock.mix.mine) kind = KIND_MINE;
    spawnHazard(entities, random, kind, waves.wave);
  }
  if (waves.pearlTimer <= 0) {
    waves.pearlTimer = random.range(1.1, 2.0);
    spawnPearl(entities, random);
  }
  if (waves.timeInWave >= WAVE.seconds) {
    waves.wave += 1;
    waves.timeInWave = 0;
    waves.spawnTimer = 0.5;
    waves.announced = false;
    return 'wave';
  }
  return null;
}

/** Reset the clock for a fresh game: wave 1, North Pier, no time banked. */
export function resetWaves(waves) {
  waves.wave = 1;
  waves.timeInWave = 0;
  waves.spawnTimer = 0.6;
  waves.pearlTimer = 1.6;
  waves.announced = false;
}
