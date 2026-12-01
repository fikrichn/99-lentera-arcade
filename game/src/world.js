// The world of 99 Lentera: Kancil, the lanterns, the dogs, the carts,
// the puddles, the golden lantern, the market clock and the score.
// One job: hold the whole game state and step it forward 1/60s at a
// time. It never draws and never touches the DOM; render.js does that.

import {
  VIEW, FIELD, SEED, KANCIL, CHAIN, LANTERN, DOG, CART, PUDDLE,
  GOLDEN, CLOCK, LEVEL, LIFE, FEEL,
} from './config.js';
import { makeRng } from './random.js';

const TAU = Math.PI * 2;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

// The order chain for this level: Blue joins from level 3.
export function chainForLevel(level) {
  return level >= CHAIN.blueFromLevel ? CHAIN.orderLevel3 : CHAIN.order;
}

export function makeWorld(seed = SEED) {
  const rng = makeRng(seed);
  const world = {
    seed,
    rng,
    time: 0,
    mode: 'menu',
    score: 0,
    best: 0,
    combo: 1,
    chainIndex: 0,
    collected: 0,
    level: 1,
    lives: LIFE.count,
    clockLeft: CLOCK.marketSeconds,
    overtime: false,
    overtimeSeconds: 0,
    cartTimer: 2.2,
    goldenTimer: GOLDEN.everySeconds,
    golden: null,
    player: {
      x: VIEW.width / 2, y: VIEW.height / 2 + 60,
      vx: 0, vy: 0, face: -Math.PI / 2, invuln: 0, moving: false,
    },
    lanterns: [],
    dogs: [],
    carts: [],
    puddles: [],
    particles: [],
    floats: [],
    shake: 0,
    frozenDogsLeft: 0,
    // Last thing that ended the run, for the game-over screen.
    lastDeath: '',
  };
  resetRun(world);
  return world;
}

function randomFieldPoint(world, margin = 30) {
  const x = world.rng.range(FIELD.margin + margin, VIEW.width - FIELD.margin - margin);
  const y = world.rng.range(FIELD.top + margin, VIEW.height - FIELD.bottom - margin);
  return { x, y };
}

function spawnPuddles(world) {
  world.puddles = [];
  for (let i = 0; i < PUDDLE.count; i++) {
    const p = randomFieldPoint(world, 90);
    world.puddles.push({ x: p.x, y: p.y, rx: PUDDLE.radiusX, ry: PUDDLE.radiusY, phase: world.rng.range(0, TAU) });
  }
}

function spawnDog(world) {
  const p = randomFieldPoint(world, 120);
  world.dogs.push({
    x: p.x, y: p.y, angle: world.rng.range(0, TAU),
    speed: DOG.speed + DOG.speedPerLevel * (world.level - 1),
    wanderLeft: world.rng.range(0.4, DOG.wanderTurnSeconds),
    freezeLeft: 0, wag: world.rng.range(0, TAU),
  });
}

function nextColor(world) {
  return chainForLevel(world.level)[world.chainIndex];
}

function spawnLantern(world, forceColor = null) {
  let color = forceColor;
  if (!color) {
    const wanted = nextColor(world);
    const hasWanted = world.lanterns.some((l) => l.color === wanted);
    color = hasWanted
      ? world.rng.pick(chainForLevel(world.level))
      : wanted;
  }
  const p = randomFieldPoint(world, 40);
  world.lanterns.push({
    x: p.x, y: p.y, color,
    phase: world.rng.range(0, TAU),
    born: world.time,
  });
}

function fillLanterns(world) {
  while (world.lanterns.length < LANTERN.onField) spawnLantern(world);
}

function addParticles(world, x, y, color, count = FEEL.particlesPerPickup) {
  for (let i = 0; i < count; i++) {
    const a = world.rng.range(0, TAU);
    const sp = world.rng.range(40, 190);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: FEEL.particleLife, maxLife: FEEL.particleLife,
      color, size: world.rng.range(2, 5),
    });
  }
}

function addFloat(world, x, y, text, color) {
  world.floats.push({ x, y, text, color, life: FEEL.floatTextLife });
}

function dogCountForLevel(level) {
  return DOG.baseCount + DOG.perLevel * (level - 1);
}

// A fresh run: same seed, same night, every time.
export function resetRun(world) {
  world.time = 0;
  world.score = 0;
  world.combo = 1;
  world.chainIndex = 0;
  world.collected = 0;
  world.level = 1;
  world.lives = LIFE.count;
  world.clockLeft = CLOCK.marketSeconds;
  world.overtime = false;
  world.overtimeSeconds = 0;
  world.cartTimer = 2.2;
  world.goldenTimer = GOLDEN.everySeconds;
  world.golden = null;
  world.player.x = VIEW.width / 2;
  world.player.y = VIEW.height / 2 + 60;
  world.player.vx = 0;
  world.player.vy = 0;
  world.player.face = -Math.PI / 2;
  world.player.invuln = 0;
  world.player.moving = false;
  world.lanterns = [];
  world.dogs = [];
  world.carts = [];
  world.particles = [];
  world.floats = [];
  world.shake = 0;
  world.frozenDogsLeft = 0;
  world.lastDeath = '';
  spawnPuddles(world);
  fillLanterns(world);
  for (let i = 0; i < dogCountForLevel(1); i++) spawnDog(world);
}

function inPuddle(world, x, y) {
  for (const p of world.puddles) {
    const dx = (x - p.x) / p.rx;
    const dy = (y - p.y) / p.ry;
    if (dx * dx + dy * dy < 1) return true;
  }
  return false;
}

function scorePoints(world, base) {
  return world.overtime ? base * CLOCK.overtimeMultiplier : base;
}

function collectLantern(world, lantern, audio) {
  const wanted = nextColor(world);
  const idx = world.lanterns.indexOf(lantern);
  if (idx !== -1) world.lanterns.splice(idx, 1);
  if (lantern.color === wanted) {
    const gained = scorePoints(world, CHAIN.points * world.combo);
    world.score += gained;
    addParticles(world, lantern.x, lantern.y, LANTERN.glow[lantern.color]);
    addFloat(world, lantern.x, lantern.y - 26, `+${gained}`, LANTERN.glow[lantern.color]);
    audio?.pickup(world.combo);
    world.combo = Math.min(world.combo + 1, CHAIN.comboMax);
    const chain = chainForLevel(world.level);
    world.chainIndex = (world.chainIndex + 1) % chain.length;
    world.collected += 1;
    if (world.collected % LEVEL.lanternsPerLevel === 0) {
      world.level += 1;
      audio?.levelUp();
      addFloat(world, world.player.x, world.player.y - 44, `LEVEL ${world.level}!`, '#ffd23e');
      while (world.dogs.length < dogCountForLevel(world.level)) spawnDog(world);
    }
  } else {
    world.combo = 1;
    audio?.wrong();
    addFloat(world, lantern.x, lantern.y - 26, 'SALAH WARNA!', '#ff8a80');
  }
  fillLanterns(world);
}

function collectGolden(world, audio) {
  const gained = scorePoints(world, GOLDEN.points);
  world.score += gained;
  addParticles(world, world.golden.x, world.golden.y, LANTERN.glow.gold, 26);
  addFloat(world, world.golden.x, world.golden.y - 30, `+${gained} LENTERA EMAS!`, '#fde68a');
  world.golden = null;
  world.goldenTimer = GOLDEN.everySeconds;
  world.frozenDogsLeft = GOLDEN.freezeSeconds;
  for (const d of world.dogs) d.freezeLeft = GOLDEN.freezeSeconds;
  audio?.golden();
}

function hurtPlayer(world, cause, fromX, fromY, audio) {
  const p = world.player;
  if (p.invuln > 0 || world.mode !== 'playing') return;
  world.lives -= 1;
  world.lastDeath = cause;
  p.invuln = LIFE.invulnerableSeconds;
  world.shake = FEEL.shakeOnHit;
  const dx = p.x - fromX;
  const dy = p.y - fromY;
  const len = Math.hypot(dx, dy) || 1;
  p.vx = (dx / len) * LIFE.knockback;
  p.vy = (dy / len) * LIFE.knockback;
  addParticles(world, p.x, p.y, '#ff8a80', 20);
  audio?.hit();
  if (world.lives <= 0) {
    world.mode = 'over';
    world.best = Math.max(world.best, world.score);
    audio?.gameOver();
  }
}

function stepPlayer(world, input, dt) {
  const p = world.player;
  let ax = 0;
  let ay = 0;
  if (input.moveX !== 0 || input.moveY !== 0) {
    ax = input.moveX;
    ay = input.moveY;
  } else if (input.pointerDown && input.pointerX !== null) {
    const dx = input.pointerX - p.x;
    const dy = input.pointerY - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 8) {
      ax = dx / dist;
      ay = dy / dist;
    }
  }
  const slow = inPuddle(world, p.x, p.y) ? PUDDLE.slow : 1;
  p.vx += ax * KANCIL.accel * dt;
  p.vy += ay * KANCIL.accel * dt;
  const damp = Math.pow(KANCIL.drag, dt * 60);
  p.vx *= damp;
  p.vy *= damp;
  const sp = Math.hypot(p.vx, p.vy);
  const max = KANCIL.speed * slow;
  if (sp > max) {
    p.vx = (p.vx / sp) * max;
    p.vy = (p.vy / sp) * max;
  }
  p.x = clamp(p.x + p.vx * dt, FIELD.margin + KANCIL.radius, VIEW.width - FIELD.margin - KANCIL.radius);
  p.y = clamp(p.y + p.vy * dt, FIELD.top + KANCIL.radius, VIEW.height - FIELD.bottom - KANCIL.radius);
  p.moving = sp > 30;
  if (p.moving) p.face = Math.atan2(p.vy, p.vx);
  if (p.invuln > 0) p.invuln -= dt;
}

function stepDogs(world, dt) {
  const p = world.player;
  for (const d of world.dogs) {
    if (d.freezeLeft > 0) {
      d.freezeLeft -= dt;
      continue;
    }
    const dx = p.x - d.x;
    const dy = p.y - d.y;
    const dist = Math.hypot(dx, dy);
    const speed = d.speed * (world.overtime ? DOG.overtimeSpeed : 1);
    if (dist < DOG.sniffRadius && world.mode === 'playing') {
      // Close enough to smell Kancil: chase.
      d.angle = Math.atan2(dy, dx);
      d.x += Math.cos(d.angle) * speed * DOG.chaseSpeed * dt;
      d.y += Math.sin(d.angle) * speed * DOG.chaseSpeed * dt;
    } else {
      d.wanderLeft -= dt;
      if (d.wanderLeft <= 0) {
        d.wanderLeft = world.rng.range(0.6, DOG.wanderTurnSeconds * 2);
        d.angle = world.rng.range(0, TAU);
      }
      d.x += Math.cos(d.angle) * speed * dt;
      d.y += Math.sin(d.angle) * speed * dt;
    }
    d.wag += dt * 9;
    // Dogs stay inside the square, bouncing off its edges.
    if (d.x < FIELD.margin + DOG.radius) { d.x = FIELD.margin + DOG.radius; d.angle = Math.PI - d.angle; }
    if (d.x > VIEW.width - FIELD.margin - DOG.radius) { d.x = VIEW.width - FIELD.margin - DOG.radius; d.angle = Math.PI - d.angle; }
    if (d.y < FIELD.top + DOG.radius) { d.y = FIELD.top + DOG.radius; d.angle = -d.angle; }
    if (d.y > VIEW.height - FIELD.bottom - DOG.radius) { d.y = VIEW.height - FIELD.bottom - DOG.radius; d.angle = -d.angle; }
  }
}

function stepCarts(world, dt) {
  world.cartTimer -= dt;
  if (world.cartTimer <= 0) {
    world.cartTimer = CART.spawnEverySeconds + world.rng.range(-CART.spawnJitterSeconds, CART.spawnJitterSeconds);
    const laneCount = Math.floor((VIEW.height - FIELD.top - FIELD.bottom) / CART.laneGap);
    const lane = world.rng.int(0, laneCount - 1);
    const y = FIELD.top + 60 + lane * CART.laneGap;
    const dir = world.rng.chance(0.5) ? 1 : -1;
    world.carts.push({
      x: dir === 1 ? -CART.width : VIEW.width + CART.width,
      y, dir,
      speed: CART.baseSpeed + CART.speedPerLevel * (world.level - 1),
    });
  }
  for (const c of world.carts) c.x += c.dir * c.speed * dt;
  world.carts = world.carts.filter((c) => c.x > -CART.width - 40 && c.x < VIEW.width + CART.width + 40);
}

function stepGolden(world, dt) {
  if (world.golden) {
    world.golden.left -= dt;
    if (world.golden.left <= 0) {
      world.golden = null;
      world.goldenTimer = GOLDEN.everySeconds;
    }
    return;
  }
  world.goldenTimer -= dt;
  if (world.goldenTimer <= 0) {
    const p = randomFieldPoint(world, 60);
    world.golden = { x: p.x, y: p.y, left: GOLDEN.lastsSeconds, phase: world.rng.range(0, TAU) };
  }
}

function stepClock(world, dt) {
  if (world.overtime) {
    world.overtimeSeconds += dt;
    return;
  }
  world.clockLeft -= dt;
  if (world.clockLeft <= 0) {
    world.clockLeft = 0;
    world.overtime = true;
    addFloat(world, VIEW.width / 2, VIEW.height / 2 - 80, 'LEMBUR! SKOR x2', '#fbbf24');
  }
}

function stepFx(world, dt) {
  for (const pt of world.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 60 * dt;
    pt.life -= dt;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);
  for (const f of world.floats) {
    f.y -= 42 * dt;
    f.life -= dt;
  }
  world.floats = world.floats.filter((f) => f.life > 0);
  if (world.shake > 0) world.shake = Math.max(0, world.shake - FEEL.shakeDecay * dt);
}

function checkCollisions(world, audio) {
  const p = world.player;
  for (const l of [...world.lanterns]) {
    const d = Math.hypot(p.x - l.x, p.y - l.y);
    if (d < LANTERN.collectRadius + KANCIL.radius - 6) collectLantern(world, l, audio);
  }
  if (world.golden) {
    const d = Math.hypot(p.x - world.golden.x, p.y - world.golden.y);
    if (d < GOLDEN.radius + KANCIL.radius) collectGolden(world, audio);
  }
  if (p.invuln <= 0) {
    for (const d of world.dogs) {
      if (d.freezeLeft > 0) continue;
      if (Math.hypot(p.x - d.x, p.y - d.y) < DOG.radius + KANCIL.radius - 8) {
        hurtPlayer(world, 'anjing pasar', d.x, d.y, audio);
        break;
      }
    }
    if (world.mode === 'playing') {
      for (const c of world.carts) {
        if (Math.abs(p.x - c.x) < CART.width / 2 + KANCIL.radius - 6
          && Math.abs(p.y - c.y) < CART.height / 2 + KANCIL.radius - 6) {
          hurtPlayer(world, 'gerobak', c.x, c.y, audio);
          break;
        }
      }
    }
  }
}

// One fixed step. The game loop calls this at 60 Hz.
export function updateWorld(world, input, dt, audio) {
  if (world.mode !== 'playing') {
    stepFx(world, dt);
    return;
  }
  world.time += dt;
  stepPlayer(world, input, dt);
  stepDogs(world, dt);
  stepCarts(world, dt);
  stepGolden(world, dt);
  stepClock(world, dt);
  checkCollisions(world, audio);
  stepFx(world, dt);
}
