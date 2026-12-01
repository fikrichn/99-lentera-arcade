// Rendering for 99 Lentera: everything the player sees, drawn on one
// canvas. One job: turn the world state into a night-market picture.
// It never changes the world, it only reads it.

import { VIEW, FIELD, KANCIL, LANTERN, DOG, CART, PUDDLE, PALETTE } from './config.js';
import { chainForLevel } from './world.js';

const TAU = Math.PI * 2;

// Click targets for the pause and mute buttons, in canvas pixels.
export const PAUSE_BUTTON = { x: VIEW.width - 128, y: 14, w: 44, h: 44 };
export const MUTE_BUTTON = { x: VIEW.width - 76, y: 14, w: 44, h: 44 };
export const PLAY_BUTTON = { x: VIEW.width / 2 - 150, y: 468, w: 300, h: 84 };
export const RESTART_BUTTON = { x: VIEW.width / 2 - 150, y: 470, w: 300, h: 76 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Stars.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  for (let i = 0; i < 40; i++) {
    const sx = (i * 173.3) % VIEW.width;
    const sy = ((i * 97.7) % 90) + 6;
    const tw = 0.4 + 0.3 * Math.sin(world.time * 1.5 + i);
    ctx.globalAlpha = Math.max(0.1, tw);
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
}

function drawGround(ctx) {
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, FIELD.top, VIEW.width, VIEW.height - FIELD.top - FIELD.bottom);
  // Cobble tiles.
  ctx.fillStyle = PALETTE.groundTile;
  for (let y = FIELD.top + 18; y < VIEW.height - FIELD.bottom; y += 46) {
    for (let x = 18; x < VIEW.width; x += 64) {
      ctx.globalAlpha = 0.35;
      ctx.fillRect(x + ((y / 46) % 2) * 32, y, 58, 4);
    }
  }
  ctx.globalAlpha = 1;
}

function drawStalls(ctx, world) {
  // Top row of stalls.
  for (let i = 0; i < 5; i++) {
    const x = 40 + i * 248;
    ctx.fillStyle = PALETTE.stallWall;
    ctx.fillRect(x, 18, 200, 78);
    ctx.fillStyle = i % 2 === 0 ? PALETTE.stallRoof : PALETTE.stallRoofAlt;
    ctx.beginPath();
    ctx.moveTo(x - 8, 34);
    ctx.lineTo(x + 208, 34);
    ctx.lineTo(x + 196, 12);
    ctx.lineTo(x + 4, 12);
    ctx.closePath();
    ctx.fill();
    // Warm stall windows.
    ctx.fillStyle = 'rgba(255, 200, 110, 0.85)';
    ctx.fillRect(x + 24, 52, 52, 30);
    ctx.fillRect(x + 124, 52, 52, 30);
  }
  // String lights sagging between the stalls.
  ctx.strokeStyle = 'rgba(255, 217, 138, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= VIEW.width; x += 16) {
    const y = 108 + Math.sin((x / VIEW.width) * Math.PI * 5) * 8 + 6;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  for (let x = 24; x < VIEW.width; x += 48) {
    const y = 108 + Math.sin((x / VIEW.width) * Math.PI * 5) * 8 + 6;
    const glow = 0.7 + 0.3 * Math.sin(world.time * 3 + x);
    ctx.fillStyle = PALETTE.stringLight;
    ctx.globalAlpha = glow;
    ctx.beginPath();
    ctx.arc(x, y + 6, 4, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Bottom stalls, darker, framing the square.
  ctx.fillStyle = '#1b1238';
  ctx.fillRect(0, VIEW.height - FIELD.bottom, VIEW.width, FIELD.bottom);
  ctx.fillStyle = PALETTE.stallRoof;
  ctx.fillRect(0, VIEW.height - FIELD.bottom, VIEW.width, 10);
}

function drawPuddles(ctx, world) {
  for (const p of world.puddles) {
    const shimmer = 0.55 + 0.15 * Math.sin(world.time * 2 + p.phase);
    ctx.fillStyle = PALETTE.puddle;
    ctx.globalAlpha = shimmer;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(180, 220, 255, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx - 12, p.ry - 7, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawLantern(ctx, x, y, color, glowColor, radius, time, phase) {
  const bob = Math.sin(time * 2 + phase) * 3;
  const cy = y + bob;
  const glow = ctx.createRadialGradient(x, cy, 4, x, cy, radius * 2.6);
  glow.addColorStop(0, glowColor);
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, cy, radius * 2.6, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Paper body.
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, cy, radius, radius * 1.15, 0, 0, TAU);
  ctx.fill();
  // Ribs.
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.lineWidth = 2;
  for (const off of [-radius * 0.45, 0, radius * 0.45]) {
    ctx.beginPath();
    ctx.ellipse(x + off, cy, radius * 0.22, radius * 1.1, 0, 0, TAU);
    ctx.stroke();
  }
  // Caps and tassel.
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(x - 7, cy - radius * 1.15 - 4, 14, 6);
  ctx.fillRect(x - 7, cy + radius * 1.15 - 2, 14, 6);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, cy + radius * 1.15 + 4);
  ctx.lineTo(x, cy + radius * 1.15 + 16);
  ctx.stroke();
}

function drawKancil(ctx, world) {
  const p = world.player;
  const blink = p.invuln > 0 && Math.floor(world.time * 12) % 2 === 0;
  if (blink) return; // Mercy blink after a hit.
  const legSwing = p.moving ? Math.sin(world.time * 16) * 5 : 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.face);
  // Tail.
  ctx.fillStyle = PALETTE.kancilBack;
  ctx.beginPath();
  ctx.ellipse(-20, 0, 8, 5, 0, 0, TAU);
  ctx.fill();
  // Legs.
  ctx.strokeStyle = '#8a6a45';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const [lx, lsw] of [[-8, legSwing], [8, -legSwing]]) {
    ctx.beginPath();
    ctx.moveTo(lx, 8);
    ctx.lineTo(lx + lsw, 18);
    ctx.stroke();
  }
  // Body: cream, with a warm back patch.
  ctx.fillStyle = PALETTE.kancilBody;
  ctx.beginPath();
  ctx.ellipse(0, 0, 20, 14, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = PALETTE.kancilBack;
  ctx.beginPath();
  ctx.ellipse(-4, -6, 13, 7, -0.3, 0, TAU);
  ctx.fill();
  // Head.
  ctx.fillStyle = PALETTE.kancilBody;
  ctx.beginPath();
  ctx.arc(16, -2, 11, 0, TAU);
  ctx.fill();
  // Ears: tall, alert.
  ctx.fillStyle = PALETTE.kancilEar;
  ctx.beginPath();
  ctx.ellipse(12, -14, 4, 9, -0.4, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(20, -14, 4, 9, 0.3, 0, TAU);
  ctx.fill();
  // Snout and eye.
  ctx.fillStyle = '#5d3a1e';
  ctx.beginPath();
  ctx.arc(26, 0, 3, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#1c1230';
  ctx.beginPath();
  ctx.arc(18, -5, 2.6, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawDog(ctx, d, world) {
  const frozen = d.freezeLeft > 0;
  const wag = Math.sin(d.wag) * 6;
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.rotate(d.angle);
  ctx.globalAlpha = frozen ? 0.75 : 1;
  // Tail.
  ctx.strokeStyle = PALETTE.dogDark;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.quadraticCurveTo(-30, -6, -28, -12 + wag);
  ctx.stroke();
  // Body.
  ctx.fillStyle = PALETTE.dogBody;
  ctx.beginPath();
  ctx.ellipse(0, 0, 24, 15, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = PALETTE.dogDark;
  ctx.beginPath();
  ctx.ellipse(-8, -6, 14, 7, -0.2, 0, TAU);
  ctx.fill();
  // Head, ears, snout.
  ctx.fillStyle = PALETTE.dogBody;
  ctx.beginPath();
  ctx.arc(20, -2, 12, 0, TAU);
  ctx.fill();
  ctx.fillStyle = PALETTE.dogDark;
  ctx.beginPath();
  ctx.ellipse(14, -13, 5, 8, -0.3, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(24, -13, 5, 8, 0.3, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#7c2d12';
  ctx.beginPath();
  ctx.arc(31, 0, 4, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(22, -6, 2.4, 0, TAU);
  ctx.fill();
  // Frozen: a blue tint ring.
  if (frozen) {
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCart(ctx, c) {
  ctx.save();
  ctx.translate(c.x, c.y);
  // Goods: sacks and a lantern crate.
  ctx.fillStyle = '#c98f4e';
  ctx.beginPath();
  ctx.arc(-18, -12, 12, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#a86f35';
  ctx.beginPath();
  ctx.arc(6, -12, 12, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(26, -12, 9, 0, TAU);
  ctx.fill();
  // Bed.
  ctx.fillStyle = PALETTE.cartWood;
  ctx.fillRect(-CART.width / 2, -8, CART.width, 16);
  ctx.fillStyle = '#6d4423';
  ctx.fillRect(-CART.width / 2, 4, CART.width, 6);
  // Wheels.
  ctx.fillStyle = PALETTE.cartWheel;
  for (const wx of [-30, 30]) {
    ctx.beginPath();
    ctx.arc(wx, 14, 11, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#d9a05b';
    ctx.beginPath();
    ctx.arc(wx, 14, 4, 0, TAU);
    ctx.fill();
    ctx.fillStyle = PALETTE.cartWheel;
  }
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloats(ctx, world) {
  ctx.textAlign = 'center';
  for (const f of world.floats) {
    ctx.globalAlpha = Math.max(0, f.life / 0.9);
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawHearts(ctx, lives) {
  ctx.font = '28px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < lives ? '#ff5b6e' : 'rgba(255, 255, 255, 0.25)';
    ctx.fillText('♥', 24 + i * 36, 36);
  }
}

function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function drawHud(ctx, world) {
  // A soft dark strip so the HUD reads over the stalls and lights.
  ctx.fillStyle = 'rgba(12, 8, 32, 0.5)';
  ctx.fillRect(0, 0, VIEW.width, 84);
  ctx.textBaseline = 'middle';
  drawHearts(ctx, world.lives);
  // Score, top centre.
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudInk;
  ctx.fillText(String(world.score), VIEW.width / 2, 38);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('SKOR', VIEW.width / 2, 66);
  // Level, top right.
  ctx.textAlign = 'right';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudInk;
  ctx.fillText(`LEVEL ${world.level}`, VIEW.width - 152, 30);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText(`GELOMBANG ${world.level}`, VIEW.width - 152, 54);
  // Market clock, under the score.
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px system-ui, sans-serif';
  if (world.overtime) {
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(`LEMBUR ${formatClock(world.overtimeSeconds)}  •  SKOR x2`, VIEW.width / 2, 100);
  } else {
    ctx.fillStyle = world.clockLeft <= 10 ? '#ff8a80' : PALETTE.hudInk;
    ctx.fillText(`PASAR TUTUP ${formatClock(world.clockLeft)}`, VIEW.width / 2, 100);
  }
  // Combo + order banner, bottom centre.
  const chain = chainForLevel(world.level);
  const wanted = chain[world.chainIndex];
  const bx = VIEW.width / 2;
  const by = VIEW.height - 34;
  ctx.fillStyle = PALETTE.bannerBg;
  roundRect(ctx, bx - 260, by - 22, 520, 44, 12);
  ctx.fill();
  ctx.textAlign = 'right';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(`KOMBO x${world.combo}`, bx - 130, by);
  ctx.textAlign = 'left';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('BERIKUTNYA:', bx - 108, by);
  chain.forEach((color, i) => {
    const cx = bx + 8 + i * 34;
    const isNext = i === world.chainIndex;
    ctx.fillStyle = LANTERN.colors[color];
    ctx.globalAlpha = isNext ? 1 : 0.45;
    ctx.beginPath();
    ctx.arc(cx + 12, by, isNext ? 12 : 9, 0, TAU);
    ctx.fill();
    if (isNext) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx + 12, by, 15, 0, TAU);
      ctx.stroke();
    }
  });
  ctx.globalAlpha = 1;
  // Pause + mute buttons.
  for (const [btn, label] of [[PAUSE_BUTTON, 'II'], [MUTE_BUTTON, '♪']]) {
    ctx.fillStyle = 'rgba(20, 12, 48, 0.72)';
    roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudInk;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1);
  }
}

function drawMenu(ctx, world) {
  ctx.fillStyle = 'rgba(12, 8, 32, 0.66)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.fillText('99 LENTERA', VIEW.width / 2, 210);
  ctx.fillStyle = PALETTE.hudInk;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('Kancil Jaga Pasar Malam', VIEW.width / 2, 268);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Nyalakan lentera mengikuti urutan warnanya — Merah, Kuning, Hijau.', VIEW.width / 2, 330);
  ctx.fillText('Salah warna mereset kombo. Anjing dan gerobak yang membunuh.', VIEW.width / 2, 360);
  ctx.fillText('WASD / Panah / drag mouse — P jeda — M bisu — R ulang', VIEW.width / 2, 392);
  // Big PLAY button.
  ctx.fillStyle = '#f59e0b';
  roundRect(ctx, PLAY_BUTTON.x, PLAY_BUTTON.y, PLAY_BUTTON.w, PLAY_BUTTON.h, 18);
  ctx.fill();
  ctx.fillStyle = '#1c1230';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText('▶  PLAY', VIEW.width / 2, PLAY_BUTTON.y + PLAY_BUTTON.h / 2 + 2);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`SKOR TERBAIK: ${world.best}`, VIEW.width / 2, 590);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(12, 8, 32, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudInk;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('JEDA', VIEW.width / 2, VIEW.height / 2 - 20);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('Tekan P atau klik tombol jeda untuk lanjut', VIEW.width / 2, VIEW.height / 2 + 30);
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(12, 8, 32, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8a80';
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillText('PASAR TUTUP!', VIEW.width / 2, 220);
  ctx.fillStyle = PALETTE.hudInk;
  ctx.font = 'bold 30px system-ui, sans-serif';
  const cause = world.lastDeath === 'gerobak'
    ? 'Kancil ketabrak gerobak pasar!'
    : 'Kancil dikejar anjing pasar sampai kehabisan nyawa!';
  ctx.fillText(cause, VIEW.width / 2, 282);
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText(`SKOR AKHIR: ${world.score}`, VIEW.width / 2, 372);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(`Level ${world.level}  •  ${world.collected} lentera dinyalakan  •  Skor terbaik: ${world.best}`, VIEW.width / 2, 420);
  ctx.fillStyle = '#f59e0b';
  roundRect(ctx, RESTART_BUTTON.x, RESTART_BUTTON.y, RESTART_BUTTON.w, RESTART_BUTTON.h, 16);
  ctx.fill();
  ctx.fillStyle = '#1c1230';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('↻  MAIN LAGI  (R)', VIEW.width / 2, RESTART_BUTTON.y + RESTART_BUTTON.h / 2 + 2);
}

// The whole picture, one call. The game loop calls this every frame.
export function render(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    const m = world.shake;
    const ox = Math.sin(world.time * 91.7) * m;
    const oy = Math.cos(world.time * 83.3) * m;
    ctx.translate(ox, oy);
  }
  drawSky(ctx, world);
  drawGround(ctx);
  drawStalls(ctx, world);
  drawPuddles(ctx, world);
  for (const l of world.lanterns) {
    drawLantern(ctx, l.x, l.y, LANTERN.colors[l.color], LANTERN.glow[l.color], LANTERN.radius, world.time, l.phase);
  }
  if (world.golden) {
    drawLantern(ctx, world.golden.x, world.golden.y, LANTERN.colors.gold, LANTERN.glow.gold, 26, world.time, world.golden.phase);
    ctx.textAlign = 'center';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillStyle = '#fde68a';
    ctx.fillText('EMAS!', world.golden.x, world.golden.y - 44);
  }
  for (const c of world.carts) drawCart(ctx, c);
  for (const d of world.dogs) drawDog(ctx, d, world);
  if (world.mode !== 'menu') drawKancil(ctx, world);
  drawParticles(ctx, world);
  drawFloats(ctx, world);
  ctx.restore();
  if (world.mode === 'menu') drawMenu(ctx, world);
  else if (world.mode === 'paused') drawPaused(ctx);
  else if (world.mode === 'over') drawGameOver(ctx, world);
  if (world.mode === 'playing' || world.mode === 'paused') drawHud(ctx, world);
}
