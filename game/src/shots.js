// Screenshot presets for 99 Lentera. The game reads ?shot=menu|play|
// lembur|over (and ?seed=) from the URL, and this file stages that
// exact moment with the game's own state, then the page renders it.
// The shots are real renders of the game's code, not pictures.

import { VIEW, LANTERN, GOLDEN } from './config.js';
import { resetRun, updateWorld } from './world.js';

const IDLE_INPUT = {
  moveX: 0, moveY: 0,
  pointerX: null, pointerY: null, pointerDown: false,
};

// Let the world run a little so lanterns bob, dogs wander and the
// scene looks alive instead of freshly spawned.
function simmer(world, seconds) {
  world.mode = 'playing';
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i++) updateWorld(world, IDLE_INPUT, 1 / 60, null);
}

function stageMenu(world) {
  resetRun(world);
  world.mode = 'menu';
  world.best = 1250;
}

function stagePlay(world) {
  resetRun(world);
  simmer(world, 1.5);
  world.mode = 'playing';
  world.score = 480;
  world.combo = 6;
  world.chainIndex = 1;
  world.collected = 15;
  world.level = 2;
  world.clockLeft = 47;
  world.lives = 3;
  // Pull one lantern of the wanted colour close to Kancil, mid-chase.
  const wanted = 'yellow';
  const near = world.lanterns.find((l) => l.color === wanted);
  if (near) {
    near.x = world.player.x + 150;
    near.y = world.player.y - 90;
  }
  world.player.x = VIEW.width / 2 - 120;
  world.player.y = VIEW.height / 2 + 40;
  world.player.face = 0.3;
}

function stageLembur(world) {
  resetRun(world);
  simmer(world, 1.2);
  world.mode = 'playing';
  world.overtime = true;
  world.overtimeSeconds = 23;
  world.clockLeft = 0;
  world.score = 1250;
  world.combo = 4;
  world.chainIndex = 2;
  world.collected = 30;
  world.level = 3;
  world.lives = 2;
  world.golden = {
    x: world.player.x + 190, y: world.player.y - 110,
    left: 4, phase: 0,
  };
  world.goldenTimer = GOLDEN.everySeconds;
  world.player.x = VIEW.width / 2 - 100;
  world.player.y = VIEW.height / 2 + 60;
  world.player.face = -0.4;
}

function stageOver(world) {
  resetRun(world);
  simmer(world, 1.0);
  world.mode = 'over';
  world.score = 870;
  world.best = 1250;
  world.collected = 41;
  world.level = 4;
  world.lives = 0;
  world.lastDeath = 'anjing pasar';
}

// Stage one of the four screenshots. Unknown names leave the world
// alone, so a plain open shows the menu.
export function applyShot(world, name) {
  if (name === 'menu') stageMenu(world);
  else if (name === 'play') stagePlay(world);
  else if (name === 'lembur') stageLembur(world);
  else if (name === 'over') stageOver(world);
  return world.mode;
}

// The screenshot list, in the order the dossier shows them:
// the first by name is the cover.
export const SHOT_LIST = [
  { name: '1-menu.png', query: '?shot=menu&seed=1' },
  { name: '2-play.png', query: '?shot=play&seed=1' },
  { name: '3-lembur.png', query: '?shot=lembur&seed=1' },
  { name: '4-gameover.png', query: '?shot=over&seed=1' },
];
