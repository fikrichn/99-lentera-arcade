// 99 Lentera: Kancil Jaga Pasar Malam — all tuning numbers live here.
// One job: hold every number the other files play with, so balance is
// a config edit, never a code hunt.

export const VIEW = { width: 1280, height: 720 };
export const SEED = 99;

// Playfield: the market square Kancil runs around. Stalls frame the
// top and bottom as decoration; play stays inside the margin.
export const FIELD = { margin: 56, top: 108, bottom: 64 };

// Kancil, the little mouse-deer keeper.
export const KANCIL = {
  radius: 18,
  speed: 265,
  accel: 2600,
  drag: 0.86,
  turnSnap: 0.35,
};

// The order chain: the banner shows the next colour to pick up.
// Red -> Yellow -> Green, and Blue joins from level 3.
export const CHAIN = {
  order: ['red', 'yellow', 'green'],
  orderLevel3: ['red', 'yellow', 'green', 'blue'],
  blueFromLevel: 3,
  points: 10,
  comboMax: 8,
  wrongResetsCombo: true,
};

export const LANTERN = {
  onField: 6,
  radius: 20,
  collectRadius: 34,
  bobAmp: 3,
  // Colours the lanterns wear.
  colors: {
    red: '#ff5252',
    yellow: '#ffd23e',
    green: '#4ade80',
    blue: '#38bdf8',
    gold: '#fbbf24',
  },
  glow: {
    red: '#ff8a80',
    yellow: '#ffe082',
    green: '#86efac',
    blue: '#7dd3fc',
    gold: '#fde68a',
  },
};

// Market dogs: they wander on a seeded RNG, never a fixed path.
// Only dogs and carts can kill; a wrong lantern never costs a life.
export const DOG = {
  baseCount: 1,
  perLevel: 1,
  radius: 22,
  speed: 118,
  speedPerLevel: 14,
  overtimeSpeed: 1.35,
  wanderTurnSeconds: 1.6,
  sniffRadius: 190,
  chaseSpeed: 1.5,
  freezeSeconds: 3,
};

// Carts roll across the square in random lanes.
export const CART = {
  width: 96,
  height: 44,
  baseSpeed: 175,
  speedPerLevel: 22,
  spawnEverySeconds: 3.6,
  spawnJitterSeconds: 1.4,
  laneGap: 92,
};

// Puddles slow Kancil down, never hurt.
export const PUDDLE = {
  count: 3,
  radiusX: 74,
  radiusY: 30,
  slow: 0.55,
};

// The golden lantern: rare, brief, worth the risk.
export const GOLDEN = {
  everySeconds: 20,
  lastsSeconds: 6,
  points: 50,
  freezeSeconds: 3,
  radius: 24,
};

// The market clock: 90 seconds, then overtime pays double.
export const CLOCK = {
  marketSeconds: 90,
  overtimeMultiplier: 2,
};

// One level every 12 lanterns: +1 dog, faster carts.
export const LEVEL = {
  lanternsPerLevel: 12,
};

// Lives, hits and mercy.
export const LIFE = {
  count: 3,
  invulnerableSeconds: 1.5,
  knockback: 420,
};

// Feel: particles, floating score text, screen shake.
export const FEEL = {
  particlesPerPickup: 14,
  particleLife: 0.55,
  floatTextLife: 0.9,
  shakeOnHit: 9,
  shakeDecay: 26,
};

// Palette: indigo night, amber lanterns, cream Kancil, ember dogs.
export const PALETTE = {
  skyTop: '#171238',
  skyBottom: '#2c1e63',
  ground: '#241a4a',
  groundTile: '#2e2360',
  stallRoof: '#7c2d3e',
  stallRoofAlt: '#a03d2d',
  stallWall: '#4a2c4f',
  stringLight: '#ffd98a',
  kancilBody: '#fff7e6',
  kancilBack: '#d9a05b',
  kancilEar: '#f3d9b0',
  dogBody: '#e85d3d',
  dogDark: '#b73e24',
  cartWood: '#8a5a33',
  cartWheel: '#5d3a1e',
  puddle: '#3b6ea5',
  hudInk: '#fff3d6',
  hudDim: '#cbb8ff',
  bannerBg: 'rgba(20, 12, 48, 0.72)',
  gold: '#fbbf24',
};

// Sounds are synth beeps from code (WebAudio), no audio files.
export const AUDIO = {
  pickupBaseHz: 520,
  pickupStepHz: 45,
  wrongHz: 160,
  hitHz: 110,
  goldenHz: 880,
  levelHz: 660,
  overHz: 220,
};
