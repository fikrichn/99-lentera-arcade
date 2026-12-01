// Boot + game loop for 99 Lentera. One job: own the frame, the fixed
// 60 Hz step and the menu/playing/paused/over states, and hand the
// world to render.js. The game logic lives in world.js.

import { VIEW, SEED } from './config.js';
import { makeWorld, resetRun, updateWorld } from './world.js';
import { render, PLAY_BUTTON, RESTART_BUTTON, PAUSE_BUTTON, MUTE_BUTTON } from './render.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { applyShot } from './shots.js';

const STEP = 1 / 60;

function readQuery() {
  const q = new URLSearchParams(window.location.search);
  return {
    shot: q.get('shot') || '',
    seed: Number(q.get('seed') || SEED) || SEED,
  };
}

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

function start() {
  const canvas = document.getElementById('game');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const ctx = canvas.getContext('2d');
  const input = makeInput(canvas);
  const audio = makeAudio();
  const { shot, seed } = readQuery();
  const world = makeWorld(seed);
  world.mode = 'menu';
  // Debug hook for play-testing: the live world, readable from the console.
  window.__lentera = world;

  // A ?shot= URL stages a screenshot moment, then freezes it: the
  // loop keeps drawing, but the world stops stepping.
  const frozen = shot !== '';
  if (frozen) applyShot(world, shot);

  canvas.addEventListener('click', (event) => {
    const p = canvasPoint(canvas, event);
    audio.unlock();
    if (world.mode === 'menu' && inRect(p.x, p.y, PLAY_BUTTON)) {
      audio.click();
      resetRun(world);
      world.mode = 'playing';
    } else if (world.mode === 'over' && inRect(p.x, p.y, RESTART_BUTTON)) {
      audio.click();
      resetRun(world);
      world.mode = 'playing';
    } else if (inRect(p.x, p.y, PAUSE_BUTTON)) {
      if (world.mode === 'playing') world.mode = 'paused';
      else if (world.mode === 'paused') world.mode = 'playing';
    } else if (inRect(p.x, p.y, MUTE_BUTTON)) {
      audio.toggleMute();
    }
  });

  let last = performance.now();
  let acc = 0;

  function frame(now) {
    const presses = input.consumePresses();
    if (presses.mute) audio.toggleMute();
    if (presses.start) audio.unlock();
    if (!frozen) {
      if (presses.start && (world.mode === 'menu' || world.mode === 'over')) {
        audio.click();
        resetRun(world);
        world.mode = 'playing';
      }
      if (presses.restart && world.mode === 'over') {
        audio.click();
        resetRun(world);
        world.mode = 'playing';
      }
      if (presses.pause) {
        if (world.mode === 'playing') world.mode = 'paused';
        else if (world.mode === 'paused') world.mode = 'playing';
      }
      // Fixed-step update: the world only ever moves in 1/60s hops.
      const dt = Math.min(0.25, (now - last) / 1000);
      last = now;
      acc += dt;
      let guard = 0;
      while (acc >= STEP && guard < 5) {
        updateWorld(world, input, STEP, audio);
        acc -= STEP;
        guard += 1;
      }
      if (guard === 5) acc = 0;
    } else {
      last = now;
    }
    render(ctx, world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

start();
