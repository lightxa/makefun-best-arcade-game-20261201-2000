// Every tuning number, colour and dock in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on the screen size. Ember Harbor is a harbour of six docks, and every
// wave of the game is fought at one named dock with its own sky, water and hazard mix.

export const FIELD = { width: 1280, height: 720, waterY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  width: 84,
  height: 30,
  speed: 620,
  invulnerable: 1.6,
  harpoonCooldown: 0.22,
  startLives: 3,
  maxLives: 5,
};

export const LIVES = PLAYER.startLives;

/** Harpoon: what the warden fires straight up. */
export const HARPOON = { width: 6, height: 26, speed: 900 };

/** The three hazards. Wisps drift down in a sine; mines hang and burst; gulls swoop. */
export const WISP = { radius: 16, speed: 150, speedPerWave: 16, points: 20 };
export const MINE = { radius: 18, speed: 95, speedPerWave: 8, points: 40, blastRadius: 90 };
export const GULL = { radius: 17, speed: 260, speedPerWave: 20, points: 30 };

/** Ember pearls: the harbour's pay. Catch one for points; catch one while a hazard
 *  is close and the harbour pays triple, the BRAVE bonus. */
export const PEARL = { radius: 12, speed: 170, points: 25, braveMultiplier: 3, braveRange: 110 };

/** The tool economy: every tool is bought with score, never with money. */
export const TOOLS = {
  net: { key: '1', cost: 40, label: 'NET', blurb: 'catches every pearl on screen' },
  flare: { key: '2', cost: 80, label: 'FLARE', blurb: 'burns every hazard near the skiff' },
  patch: { key: '3', cost: 150, label: 'PATCH', blurb: '+1 hull, up to 5' },
};
export const FLARE_RADIUS = 260;

/** Combo: kills without taking a hit raise the multiplier, one step a kill, to x5. */
export const COMBO = { step: 1, max: 5, resetOnHit: true };

/** A wave lasts this long in seconds; the dock changes every wave. */
export const WAVE = { seconds: 25, spawnStart: 0.9, spawnFloor: 0.34 };

/** How many things can exist at once; the pools are allocated once, at boot. */
export const POOL_SIZE = 96;

/** The six docks of Cinderport, in the order the waves visit them. Each dock names
 *  its sky and water, its hazard mix and the line the town crier calls when it opens. */
export const DOCKS = [
  {
    name: 'NORTH PIER', sky: '#1a2340', sea: '#0e2a3d', accent: '#ffd166',
    mix: { wisp: 1.0, mine: 0.0, gull: 0.0 }, crier: 'Calm water. The wisps are out early.',
  },
  {
    name: 'SALT MARKET', sky: '#2b1d3a', sea: '#12283a', accent: '#ff7b6b',
    mix: { wisp: 0.7, mine: 0.45, gull: 0.0 }, crier: 'Drift mines among the market barges.',
  },
  {
    name: 'LANTERN ROW', sky: '#3a2417', sea: '#1d2f33', accent: '#ff9f43',
    mix: { wisp: 0.6, mine: 0.2, gull: 0.55 }, crier: 'Gulls nest in the lanterns. Watch the sky.',
  },
  {
    name: 'GULL QUAY', sky: '#17303a', sea: '#0f2530', accent: '#7ee0c3',
    mix: { wisp: 0.55, mine: 0.25, gull: 0.8 }, crier: 'The quay belongs to the gulls tonight.',
  },
  {
    name: 'SMOKE STACK', sky: '#33161d', sea: '#241a2e', accent: '#e5534b',
    mix: { wisp: 0.5, mine: 0.6, gull: 0.5 }, crier: 'Smoke hides the mines. Trust the flare.',
  },
  {
    name: 'TIDE GATE', sky: '#101d33', sea: '#0a1f2e', accent: '#4fc3f7',
    mix: { wisp: 0.7, mine: 0.5, gull: 0.7 }, crier: 'Storm surge at the gate. Hold the harbour.',
  },
];

export const PALETTE = {
  backdrop: '#0b0f1a',
  skiff: '#ffd166',
  skiffTrim: '#ff7b6b',
  harpoon: '#eef1f5',
  wisp: '#ff9f43',
  wispCore: '#ffe066',
  mine: '#e5534b',
  gull: '#eef1f5',
  pearl: '#7ee0c3',
  pearlCore: '#d8fff2',
  panel: '#141a29',
  text: '#f4f1e8',
  muted: '#93a0b8',
  danger: '#e5534b',
  gold: '#ffd166',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'ember-harbor.best';
