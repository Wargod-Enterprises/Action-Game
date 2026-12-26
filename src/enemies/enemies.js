import { T } from '../config/constants.js';
import { ENEMIES } from '../config/enemies.js';
import { blocked, moveX, moveY } from '../world/collision.js';
import { pcx, pcy } from '../player/player.js';
import { spark } from '../effects/particles.js';
import { enemyShot } from '../combat/shots.js';
import { hitEnemy, hurtPlayer, heavyType } from '../combat/damage.js';
import { overlap } from '../core/math.js';

// The five enemies, ported from the prototype line for line; the parity tests check them
// frame by frame. Their random timing comes from G.rng (the game's own random numbers,
// separate from the effects').

// A placed enemy from the level file, ready to fight.
export function makeEnemy(G, o, level) {
  const k = ENEMIES[o.type], b = level.enemyBox(o), R = G.rng;
  return {
    type: o.type, aim: o.type === 'soldier' ? (o.aim || 'high') : '', w: k.w, h: k.h, fly: !!k.fly, rx: 0, ry: 0, vx: 0, vy: 0,
    face: -1, hp: k.hp, max: k.hp, st: 'walk', t: 0, cd: 60 + R() * 80, seed: R() * 6,
    gm: 0, flash: 0, dead: false, onG: false, hitDone: false, thrownHit: null, hb: null,
    x: b.x, y: b.y, homeX: b.x, homeY: b.y,
  };
}

export function updateEnemies(G) {
  const L = G.level, hk = G.hook;
  for (const e of G.enemies) {
    if (e.dead) continue;
    e.onG = !e.fly && blocked(L, e, 0, 1);
    if (e.flash > 0) e.flash--;
    if (e.st === 'held') continue;
    if (e.st === 'pulled') {
      if (hk && hk.tgt === e) { moveX(L, e, e.vx); moveY(L, e, e.vy); continue; }
      e.st = 'hurt'; e.t = 10; e.vx = 0;
    }
    if (e.st === 'thrown') { updateThrown(G, e); continue; }
    if (e.fly) { updateDrone(G, e); continue; }
    updateWalker(G, e);
  }
}

// Ground enemies: soldier, heavy, fighter and kicker.
function updateWalker(G, e) {
  const pl = G.player, L = G.level, R = G.rng;
  const ecx = e.x + e.w / 2, dx = pcx(pl) - ecx, adx = Math.abs(dx), dy = pcy(pl) - (e.y + e.h / 2);
  const K = e.type === 'kicker', H = e.type === 'heavy';
  e.vy = Math.min(e.vy + 0.4, 8);
  switch (e.st) {
    case 'hurt': case 'down': case 'broken':
      e.t--; e.vx *= 0.85;
      if (e.t <= 0 && e.onG) { e.st = 'walk'; e.cd = Math.max(e.cd, 30); }
      break;
    case 'hop':   // kicker backs off after attacking
      e.t--;
      if (e.t <= 0 && e.onG) { e.st = 'walk'; e.vx = 0; }
      break;
    case 'walk':
      if (adx > 2) e.face = Math.sign(dx);
      e.gm = Math.max(0, e.gm - 0.15);
      e.cd--;
      if (e.type === 'soldier') {
        e.vx = (adx < 320 && adx > 40) ? e.face * 0.7 : 0;
        if (e.cd <= 0 && adx < 380 && Math.abs(dy) < 140) {   // high shots: crouch; low shots: jump
          e.cd = 140 + R() * 60;
          enemyShot(G, ecx + e.face * 10, e.aim === 'high' ? e.y - 6 : e.y + 14, e.face * 3.2, 0);
        }
      } else if (H) {
        e.vx = adx > 40 && adx < 420 ? e.face * 0.5 : 0;
        if (adx < 150 && Math.abs(dy) < 80 && e.cd <= 0) { e.st = 'windup'; e.t = 40; }
      } else {
        const speed = K ? 1.6 : 1.1, reach = K ? 92 : 76;
        e.vx = adx > 56 && adx < 420 ? e.face * speed : 0;
        if (adx < reach && Math.abs(dy) < 70 && e.cd <= 0) { e.st = 'windup'; e.t = K ? 14 : 26; }
      }
      break;
    case 'windup':
      e.vx = 0; e.t--;
      if (e.t > 0) break;
      e.hitDone = false;
      if (H) {   // ground slam: shockwaves run along the floor both ways (jump them or block)
        e.st = 'strike'; e.t = 8;
        for (const d of [-1, 1]) enemyShot(G, ecx + d * 18, e.y + e.h - 6, d * 3.6, 0, { r: 6, dmg: 12, life: 100, col: '#ffb03a', wave: true });
        spark(G, ecx, e.y + e.h, '#ffb03a', 14);
      } else {
        e.st = 'strike'; e.t = K ? 10 : 12; e.vx = e.face * (K ? 6 : 4.5);
        e.antiAir = pl.y + pl.h < e.y + 8;
        if (K && e.antiAir) e.vy = -7;   // kicker jumps up to meet you
      }
      break;
    case 'strike': {
      e.t--; e.vx *= 0.9;
      if (H) e.hb = { x: e.x - 26, y: e.y + e.h - 14, w: e.w + 52, h: 14 };
      else if (K) e.hb = e.antiAir
        ? { x: e.face > 0 ? e.x + e.w - 8 : e.x - 22, y: e.y - 24, w: 30, h: 40 }
        : { x: e.face > 0 ? e.x + e.w : e.x - 38, y: e.y + 14, w: 38, h: 20 };
      else e.hb = e.antiAir
        ? { x: e.face > 0 ? e.x + e.w - 6 : e.x - 26, y: e.y - 34, w: 32, h: 52 }
        : { x: e.face > 0 ? e.x + e.w : e.x - 34, y: e.y + 6, w: 34, h: 26 };
      if (!e.hitDone && overlap(e.hb, pl)) { e.hitDone = true; hurtPlayer(G, H ? 16 : K ? 10 : 14, ecx); }
      if (e.t <= 0) { e.st = 'recover'; e.t = H ? 50 : K ? 22 : 36; e.hb = null; }
      break;
    }
    case 'recover':
      e.vx = 0; e.t--;
      if (e.t <= 0) {
        e.st = 'walk'; e.cd = H ? 110 : 40;
        if (K && R() < 0.5) { e.st = 'hop'; e.t = 20; e.vx = -e.face * 4; e.vy = -5; }
      }
      break;
  }
  moveX(L, e, e.vx);
  if (moveY(L, e, e.vy)) e.vy = 0;
}

// Drones hover above and to the side of you and fire aimed shots.
function updateDrone(G, e) {
  const pl = G.player, L = G.level, R = G.rng;
  const ecx = e.x + e.w / 2, ecy = e.y + e.h / 2, dx = pcx(pl) - ecx, dy = pcy(pl) - ecy, dist = Math.hypot(dx, dy);
  if (e.st === 'down' || e.st === 'broken') e.st = 'hurt';
  if (e.st === 'hurt') {
    e.t--; e.vx *= 0.9; e.vy *= 0.9;
    moveX(L, e, e.vx); moveY(L, e, e.vy);
    if (e.t <= 0) e.st = 'walk';
    return;
  }
  if (Math.abs(dx) > 2) e.face = Math.sign(dx);
  let tx = e.homeX, ty = e.homeY + Math.sin(G.frame * 0.05 + e.seed) * 10;
  if (dist < 420) { tx = pcx(pl) - e.face * 110 - e.w / 2; ty = Math.max(2 * T, pl.y - 80 + Math.sin(G.frame * 0.05 + e.seed) * 12); }
  e.vx = Math.max(-1.6, Math.min(1.6, e.vx * 0.92 + (tx - e.x) * 0.006));
  e.vy = Math.max(-1.4, Math.min(1.4, e.vy * 0.92 + (ty - e.y) * 0.006));
  moveX(L, e, e.vx); moveY(L, e, e.vy);
  e.cd--;
  if (e.cd <= 0 && dist < 400) {
    e.cd = 130 + R() * 50;
    enemyShot(G, ecx, ecy + 4, dx / dist * 2.8, dy / dist * 2.8);
  }
}

// Thrown enemies fly, knock into others and land.
function updateThrown(G, e) {
  const L = G.level;
  e.vy = Math.min(e.vy + 0.4, 8);
  moveX(L, e, e.vx);
  const landed = moveY(L, e, e.vy);
  for (const o of G.enemies) {
    if (o === e || o.dead || e.thrownHit.has(o) || o.st === 'held' || !overlap(e, o)) continue;
    e.thrownHit.add(o);
    hitEnemy(G, o, { dmg: 3, gd: 40, kx: Math.sign(e.vx) * 4, ky: -4, stun: 30 }, e.x + e.w / 2);
  }
  if (landed && e.vy >= 0) {
    e.vy = 0; e.vx = 0;
    if (e.fly) { e.dead = true; spark(G, e.x + e.w / 2, e.y + e.h / 2, '#ff9b4a', 18); return; }   // drones crash
    if (e.hp <= 0) { e.dead = true; spark(G, e.x + e.w / 2, e.y + e.h / 2, '#ff9b4a', 18); }
    else { e.st = heavyType(e) ? 'down' : 'hurt'; e.t = heavyType(e) ? 50 : 26; }
  }
}
