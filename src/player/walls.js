import { T } from '../config/constants.js';
import { solidBox, moveX, moveY } from '../world/collision.js';
import { SOLID } from '../world/level.js';
import { pcx, pcy, refreshAir, ceilingAbove, hookAttached } from './player.js';
import { updateNormal, wallKick } from './movement.js';

// Climbing walls and hanging from ceilings.

function climbOntoLedge(G) {
  const pl = G.player, L = G.level;
  const fx = pl.wall > 0 ? pl.x + pl.w : pl.x - 1;
  if (solidBox(L, fx, pl.y, 1, 10) || !solidBox(L, fx, pl.y + pl.h - 6, 1, 6)) return false;
  const c = Math.floor(fx / T);
  for (let r = Math.floor(pl.y / T); r <= Math.floor((pl.y + pl.h) / T); r++) {
    if (L.tile(c, r) !== SOLID) continue;
    const nx = pl.wall > 0 ? c * T : (c + 1) * T - pl.w, ny = r * T - pl.h;
    if (solidBox(L, nx, ny, pl.w, pl.h)) return false;
    pl.x = nx; pl.y = ny; pl.vy = 0; pl.st = 'normal'; pl.sticky = false;
    return true;
  }
  return false;
}

// Leaving a wall or ceiling while RT still holds the grapple: hang from the rope instead of falling.
export function hangFromGrapple(G) {
  const pl = G.player, hk = G.hook;
  pl.st = 'swing'; pl.sticky = false;
  hk.len = Math.max(14, Math.hypot(pcx(pl) - hk.x, pcy(pl) - hk.y));
}

export function updateClimb(G, h, v) {
  const pl = G.player, I = G.input, cfg = G.cfg;
  if (I.pressed('a')) { wallKick(G); return; }
  if (hookAttached(G) && !I.held('rt')) G.hook = null;
  if (pl.dashPress) {   // dash off the wall
    if (hookAttached(G)) G.hook = null;
    pl.st = 'normal'; pl.sticky = false;
    if (!h) pl.face = -pl.wall;
    updateNormal(G, h, v, false);
    return;
  }
  // Normal climbing needs Up + toward; after a grapple pull, holding toward is enough.
  const stay = pl.sticky ? (pl.wall && h === pl.wall && v <= 0) : (pl.wall && h === pl.wall && v < 0);
  if (!stay || !cfg.climb) {
    if (hookAttached(G)) hangFromGrapple(G); else { pl.st = 'normal'; pl.sticky = false; }
    return;
  }
  pl.vx = 0; pl.vy = 0; pl.face = pl.wall;
  if (v >= 0) return;
  if (climbOntoLedge(G)) return;
  if (moveY(G.level, pl, -cfg.climbSpeed) && ceilingAbove(G)) { pl.st = 'hang'; pl.sticky = false; }
}

export function updateHang(G, h, v) {
  const pl = G.player, I = G.input, cfg = G.cfg;
  if (hookAttached(G) && !I.held('rt')) G.hook = null;
  const jumped = I.pressed('a');
  // Switching from Up to Down keeps your grip for a few frames, so Down + Melee can kick below.
  pl.hangGrace = I.held('u') ? 0 : (pl.hangGrace || 0) + 1;
  const holding = I.held('u') || (I.held('d') && pl.hangGrace < 7);
  if (!holding || !cfg.climb || jumped || pl.dashPress || !ceilingAbove(G)) {
    if (hookAttached(G)) {
      if (!jumped && !pl.dashPress) { hangFromGrapple(G); return; }
      G.hook = null;
    }
    pl.st = 'normal'; pl.sticky = false; pl.vy = 0;
    if (pl.dashPress) updateNormal(G, h, v, false);   // dash off the ceiling
    return;
  }
  if (h) pl.face = h;
  pl.vx = h * cfg.climbSpeed * 1.2; pl.vy = 0;
  moveX(G.level, pl, pl.vx);
  refreshAir(pl);
}
