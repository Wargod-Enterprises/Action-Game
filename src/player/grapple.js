import { T, GRAPPLE_TAP } from '../config/constants.js';
import { solidBox, blocked, moveX, moveY } from '../world/collision.js';
import { PLATFORM } from '../world/level.js';
import { overlap } from '../core/math.js';
import { pcx, pcy, standUp, refreshAir, wallSide, ceilingAbove } from './player.js';
import { spark } from '../effects/particles.js';

// The grappling hook (RT), ported from the prototype line for line; the parity tests check it
// frame by frame. G.hook is null or { x, y, vx, vy, d, st, tgt, len, attF, surf, aim, top }.
// hook.st: 'out' flying, 'back' coming back, 'pull' yanking a light enemy, 'att' attached.
// It "pulls in", never "zips" or "reels in".

// Light enemies get yanked to you; fighters, kickers and heavies pull you to them.
const HEAVY = ['fighter', 'kicker', 'heavy'];

// Aim: the stick gives any angle, the d-pad 8 directions, nothing = straight ahead.
function hookDir(G, h, v) {
  const I = G.input.cur;
  if (I.ax || I.ay) { const l = Math.hypot(I.ax, I.ay); return [I.ax / l, I.ay / l]; }
  let dx = h, dy = v;
  if (!dx && !dy) dx = G.player.face;
  const l = Math.hypot(dx, dy);
  return [dx / l, dy / l];
}

export function fireHook(G, h, v) {
  const pl = G.player;
  const [dx, dy] = hookDir(G, h, v);
  G.hook = { x: pcx(pl), y: pcy(pl), vx: dx * 15, vy: dy * 15, d: 0, st: 'out', tgt: null, len: 0, attF: G.frame, surf: false, aim: [dx, dy] };
}

export function updateHook(G) {
  const hk = G.hook, pl = G.player, I = G.input, L = G.level, cfg = G.cfg;
  if (!hk) return;
  if (hk.st === 'out') {
    if (!I.held('rt')) { hk.st = 'back'; return; }   // like a dash: it only flies while RT is held
    // Right after throwing you can still change the aim (until it has flown 60 px).
    if (hk.d < 60) {
      const h = I.dirH(), v = I.dirV();
      if (h || v || I.cur.ax || I.cur.ay) {
        const [dx, dy] = hookDir(G, h, v);
        if (dx !== hk.aim[0] || dy !== hk.aim[1]) {
          hk.aim = [dx, dy]; hk.vx = dx * 15; hk.vy = dy * 15;
          hk.x = pcx(pl) + dx * hk.d; hk.y = pcy(pl) + dy * hk.d;
        }
      }
    }
    for (let s = 0; s < 3; s++) {
      hk.x += hk.vx / 3; hk.y += hk.vy / 3; hk.d += 5;
      for (const p of G.hookPoints) if (Math.hypot(p[0] - hk.x, p[1] - hk.y) < 16) { hk.x = p[0]; hk.y = p[1]; attachToPoint(G, false); return; }
      for (const e of G.enemies) if (!e.dead && e.st !== 'held' && overlap({ x: hk.x - 3, y: hk.y - 3, w: 6, h: 6 }, e)) { attachToEnemy(G, e); return; }
      const tc = Math.floor(hk.x / T), tr = Math.floor(hk.y / T);
      if (cfg.grappleAny && L.tile(tc, tr) === PLATFORM) {   // drop-through platform
        hk.y = tr * T + 3; hk.top = tr * T;
        spark(G, hk.x, hk.y, '#cfe9ff', 4); attachToPoint(G, true); return;
      }
      if (solidBox(L, hk.x - 1, hk.y - 1, 2, 2)) {
        if (!cfg.grappleAny) { hk.st = 'back'; return; }
        const l = Math.hypot(hk.vx, hk.vy);   // back out of the wall to its surface
        for (let k = 0; k < 8 && solidBox(L, hk.x - 1, hk.y - 1, 2, 2); k++) { hk.x -= hk.vx / l; hk.y -= hk.vy / l; }
        spark(G, hk.x, hk.y, '#cfe9ff', 4); attachToPoint(G, true); return;
      }
      if (hk.d >= cfg.grappleLen) { hk.st = 'back'; return; }
    }
  } else if (hk.st === 'back') {
    const dx = pcx(pl) - hk.x, dy = pcy(pl) - hk.y, d = Math.hypot(dx, dy);
    if (d < 20) { G.hook = null; return; }
    hk.x += dx / d * 20; hk.y += dy / d * 20;
  } else if (hk.st === 'pull') {
    const e = hk.tgt;
    if (e.dead) { G.hook = null; return; }
    const dx = pcx(pl) - (e.x + e.w / 2);
    hk.x = e.x + e.w / 2; hk.y = e.y + e.h / 2;
    if (Math.abs(dx) < pl.w / 2 + e.w / 2 + 6) { e.vx = 0; e.st = 'hurt'; e.t = 30; G.hook = null; }
    else { e.st = 'pulled'; e.vx = Math.sign(dx) * 7; e.vy = Math.max(-3, Math.min(3, (pcy(pl) - (e.y + e.h / 2)) * 0.2)); }
  }
}

// surf = a wall, ceiling, floor or platform (round hook points are false)
function attachToPoint(G, surf) {
  const pl = G.player, hk = G.hook;
  pl.atk = null; pl.sticky = false; hk.surf = surf; hk.st = 'att'; hk.attF = G.frame;
  standUp(G);
  if (!G.input.held('rt')) startPullIn(G, { x: hk.x, y: hk.y, surf, top: hk.top });
  else { pl.st = 'swing'; hk.len = Math.max(30, Math.hypot(pcx(pl) - hk.x, pcy(pl) - hk.y)); }
}

function attachToEnemy(G, e) {
  const hk = G.hook;
  if (HEAVY.includes(e.type)) {   // too heavy: you get pulled to them
    G.player.atk = null; hk.st = 'att'; hk.tgt = e;
    startPullIn(G, { e });
  } else {
    hk.st = 'pull'; hk.tgt = e;
  }
}

function startPullIn(G, target) { const pl = G.player; pl.st = 'pullin'; pl.pullTo = target; pl.pullT = 40; }

export function updateSwing(G, h, v) {
  const pl = G.player, hk = G.hook, I = G.input;
  // Letting go of RT right after the hook catches pulls you in.
  if (hk && !I.held('rt') && G.frame - hk.attF <= GRAPPLE_TAP) { startPullIn(G, { x: hk.x, y: hk.y, surf: hk.surf, top: hk.top }); return; }
  if (!hk || !I.held('rt') || I.pressed('a')) {   // let go, or jump off with a full jump
    if (I.pressed('a')) pl.vy = Math.min(pl.vy, -G.cfg.jumpPower);
    pl.st = 'normal'; pl.dashJ = false; refreshAir(pl); G.hook = null;
    return;
  }
  ropeStep(G, h, v);
  // Touch the hooked surface while holding toward it: stick to it (rope stays while RT is held).
  if (hk.surf && G.cfg.climb) {
    const wl = wallSide(G);
    if (I.held('u') && ceilingAbove(G)) { pl.st = 'hang'; pl.sticky = false; pl.vx = 0; pl.vy = 0; refreshAir(pl); return; }
    if (wl && h === wl && !blocked(G.level, pl, 0, 1)) { pl.st = 'climb'; pl.sticky = true; pl.wall = wl; pl.face = wl; pl.vx = 0; pl.vy = 0; refreshAir(pl); return; }
  }
}

// Swinging: Up shortens the rope, Down lengthens it, left and right pump the swing.
export function ropeStep(G, h, v) {
  const pl = G.player, hk = G.hook, L = G.level, cfg = G.cfg;
  const minLen = hk.surf ? 14 : 30;
  if (v < 0) hk.len = Math.max(minLen, hk.len - 3);
  if (v > 0) hk.len = Math.min(cfg.grappleLen, hk.len + 2);
  pl.vy += cfg.gravity; pl.vx += h * 0.22; pl.vx *= 0.995;
  if (h) pl.face = h;
  if (moveX(L, pl, pl.vx)) pl.vx = 0;
  if (moveY(L, pl, pl.vy)) pl.vy = 0;
  // Keep the hero within rope length and remove outward speed.
  const dx = pcx(pl) - hk.x, dy = pcy(pl) - hk.y, d = Math.hypot(dx, dy);
  if (d > hk.len) {
    const nx = dx / d, ny = dy / d;
    moveX(L, pl, hk.x + nx * hk.len - pl.w / 2 - pl.x);
    moveY(L, pl, hk.y + ny * hk.len - pl.h / 2 - pl.y);
    const out = pl.vx * nx + pl.vy * ny;
    if (out > 0) { pl.vx -= out * nx; pl.vy -= out * ny; }
  }
}

export function updatePullIn(G) {
  const pl = G.player, z = pl.pullTo, L = G.level, I = G.input, cfg = G.cfg;
  pl.pullT--;
  let tx, ty;
  if (z.e) {
    if (z.e.dead) { pl.st = 'normal'; G.hook = null; return; }
    tx = z.e.x + z.e.w / 2; ty = z.e.y + z.e.h / 2;
    if (G.hook) { G.hook.x = tx; G.hook.y = ty; }
  } else { tx = z.x; ty = z.y; }
  const dx = tx - pcx(pl), dy = ty - pcy(pl), d = Math.hypot(dx, dy);
  const arrived = z.e ? Math.abs(dx) < pl.w / 2 + z.e.w / 2 + 6 : d < 22;

  if (arrived || pl.pullT <= 0) {
    G.hook = null; pl.vx = 0; pl.dashJ = false; refreshAir(pl);
    if (z.e) { pl.st = 'normal'; pl.vy = 0; pl.face = Math.sign(dx) || pl.face; return; }
    if (!z.surf || z.top !== undefined) { pl.st = 'normal'; pl.vy = z.surf ? 0 : -3; return; }
    // Reached a wall or ceiling: hold toward it to stick.
    pl.vy = 0;
    if (Math.abs(dx) > 2) moveX(L, pl, Math.sign(dx) * 24);
    if (dy < -2) moveY(L, pl, -24);
    const wl = wallSide(G);
    if (cfg.climb && wl && I.dirH() === wl && !blocked(L, pl, 0, 1)) { pl.st = 'climb'; pl.sticky = true; pl.wall = wl; pl.face = wl; }
    else if (cfg.climb && I.held('u') && ceilingAbove(G)) { pl.st = 'hang'; pl.sticky = false; }
    else pl.st = 'normal';
    return;
  }
  pl.vx = dx / d * 12; pl.vy = dy / d * 12;
  const hitX = moveX(L, pl, pl.vx), hitY = moveY(L, pl, pl.vy);
  if (z.surf && (hitX || hitY)) pl.pullT = 0;
  else if (hitX && hitY) { pl.st = 'normal'; G.hook = null; }
}

// The rope and hook, in world space.
export function drawHook(g, G) {
  const hk = G.hook, pl = G.player;
  if (!hk) return;
  g.strokeStyle = '#cfe9ff'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(pcx(pl), pcy(pl)); g.lineTo(hk.x, hk.y); g.stroke();
  g.fillStyle = '#7fe3ff'; g.fillRect(hk.x - 3, hk.y - 3, 6, 6);
}
