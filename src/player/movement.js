import { STAND_H, CROUCH_H, LOW_H, TAP_FRAMES, COYOTE_FRAMES, CHARGE_FULL, HEAVY_HOLD } from '../config/constants.js';
import { blocked, moveX, moveY, oneWayUnder } from '../world/collision.js';
import { createPlayer, pcx, setHeight, canStand, standUp, refreshAir, newHits, wallSide, ceilingAbove, hookAttached } from './player.js';
import { updateClimb, updateHang } from './walls.js';
import { fireHook, updateSwing, updatePullIn } from './grapple.js';
import {
  startAttack, endAttack, attackRecovering, anchored, onMelee, playerHitboxes, startPower,
  updateAttack, updateDive, updateSpecial, updateGrab, updatePower, updateHurt,
} from './attack.js';
import { aimDir, fire } from '../combat/shots.js';
import { hitEnemy } from '../combat/damage.js';
import { overlap } from '../core/math.js';
import { spark, dashEnergy } from '../effects/particles.js';

// Movement follows Mega Man X precision: no input buffering, no auto-help.
// Ported from the prototype test room line for line; tests check they match frame for frame.

export function gravity(G) {
  const pl = G.player;
  pl.vy = Math.min(pl.vy + G.cfg.gravity, G.cfg.maxFall);
}

export function airMove(G, h) {
  const pl = G.player, cfg = G.cfg;
  if (pl.kick > 0) return;   // a wall kick briefly takes over horizontal speed
  let sp = pl.dashJ ? cfg.dashSpeed : cfg.runSpeed;
  if (pl.block) sp *= 0.4;
  pl.vx = h * sp;
}

export function wallKick(G) {
  const pl = G.player, cfg = G.cfg;
  if (!pl.wall || pl.onG) return false;
  pl.vy = -cfg.jumpPower * 0.95; pl.vx = -pl.wall * cfg.kickPush; pl.kick = 7;
  pl.face = -pl.wall; pl.dashJ = G.input.held('b'); pl.st = 'normal'; pl.sticky = false;
  refreshAir(pl);
  spark(G, pl.wall > 0 ? pl.x + pl.w : pl.x, pl.y + pl.h - 6, '#cfd6e4', 5);
  return true;
}

export function doubleJump(G) {
  const pl = G.player;
  if (!G.cfg.doubleJump || !pl.dj) return false;
  pl.dj = false; pl.vy = -G.cfg.jumpPower * 0.9; pl.st = 'normal';
  spark(G, pcx(pl), pl.y + pl.h, '#cfd6e4', 6);
  return true;
}

export function jump(G) {
  const pl = G.player;
  if (pl.h < STAND_H) { if (!canStand(G)) return; setHeight(pl, STAND_H); pl.crouch = false; }
  pl.vy = -G.cfg.jumpPower; pl.dashJ = pl.st === 'dash' || G.input.held('b'); pl.coyote = 0; pl.st = 'normal';
}

export function startAirDash(G, dx, dy, byTap) {
  const pl = G.player;
  if (!dx && !dy) dx = pl.face;
  const l = Math.hypot(dx, dy);
  pl.adx = dx / l; pl.ady = dy / l; pl.tapDash = byTap;
  pl.st = 'airdash'; pl.t = G.cfg.dashFrames;   // same length and speed as a ground dash, in every direction
  pl.airDash = false; pl.vy = 0;
  if (dx) pl.face = Math.sign(dx);
  newHits(pl);
}

// A dash keeps going while its button (B, or the double-tapped direction) is held.
function dashHeld(G, h, v) {
  const pl = G.player;
  if (!pl.tapDash) return G.input.held('b');
  if (pl.st === 'dash') return h === pl.face;
  return (pl.adx ? Math.sign(h) === Math.sign(pl.adx) : true) && (pl.ady ? Math.sign(v) === Math.sign(pl.ady) : true);
}

function readTaps(G) {
  const pl = G.player, I = G.input, cfg = G.cfg, frame = G.frame;
  let tapDir = 0, tapUp = false, tapDown = false;
  for (const [k, dir] of [['l', -1], ['r', 1]]) {
    if (!I.pressed(k)) continue;
    if (cfg.tapDash && frame - pl.lastTap[dir] <= TAP_FRAMES) { tapDir = dir; pl.lastTap[dir] = -99; }
    else pl.lastTap[dir] = frame;
  }
  if (I.pressed('u')) {
    if (cfg.tapDash && frame - pl.lastTap.u <= TAP_FRAMES) { tapUp = true; pl.lastTap.u = -99; }
    else pl.lastTap.u = frame;
  }
  if (I.pressed('d')) {
    if (cfg.tapDash && frame - pl.lastTap.d <= TAP_FRAMES) { tapDown = true; pl.lastTap.d = -99; }
    else pl.lastTap.d = frame;
  }
  return { tapDir, tapUp, tapDown };
}

export function updatePlayer(G) {
  const pl = G.player, I = G.input;
  const h = I.dirH(), v = I.dirV();
  if (pl.inv > 0) pl.inv--;
  if (pl.shootT > 0) pl.shootT--;
  if (pl.kick > 0) pl.kick--;
  if (pl.drop > 0) pl.drop--;
  if (I.held('x')) { const [ax, ay] = aimDir(G, h, v); pl.aimx = ax; pl.aimy = ay; }

  // Dashes only start on the frame of the press (no buffering), like Mega Man X.
  const { tapDir, tapUp, tapDown } = readTaps(G);
  pl.dashPress = I.pressed('b') || tapDir !== 0;
  pl.dashDir = tapDir;

  pl.onG = blocked(G.level, pl, 0, 1);
  if (pl.onG) { pl.coyote = COYOTE_FRAMES; refreshAir(pl); if (pl.st !== 'dash') pl.dashJ = false; }
  else if (pl.coyote > 0) pl.coyote--;
  pl.wall = wallSide(G);

  // Any action cancels the recovery of a melee attack.
  if (attackRecovering(pl) && !pl.queued && (h || v !== 0 || I.pressed('a') || I.pressed('b') || I.pressed('x') || I.held('lt') || I.pressed('rt'))) endAttack(G);
  pl.block = I.held('lt') && ['normal', 'dash', 'crawl'].includes(pl.st);
  if (pl.block && pl.st === 'dash') pl.st = 'normal';

  // Shooting: press fires, holding charges, releasing a full charge fires the charge shot.
  const canShoot = !pl.block && ['normal', 'dash', 'airdash', 'climb', 'swing', 'pullin', 'crawl', 'hang'].includes(pl.st);
  if (I.pressed('x') && canShoot) fire(G, h, v, false);
  if (I.held('x') && canShoot) pl.charge++;
  else if (!I.held('x')) { if (pl.charge >= CHARGE_FULL && canShoot) fire(G, h, v, true); pl.charge = 0; }

  if (I.pressed('rt') && G.cfg.grapple && !G.hook && !['grab', 'hurt', 'slide', 'crawl'].includes(pl.st)) fireHook(G, h, v);
  // Sword whirlwind: Melee + Jump pressed together (within a few frames).
  if (I.pressed('y')) pl.lastY = G.frame;
  if (I.pressed('a')) pl.lastA = G.frame;
  const together = (I.pressed('y') || I.pressed('a')) && Math.abs(pl.lastY - pl.lastA) <= 3;
  if (together && !pl.block && ['normal', 'dash', 'airdash', 'atk'].includes(pl.st)) { pl.lastY = pl.lastA = -99; startPower(G); }
  else if (I.pressed('y')) onMelee(G, h, v);
  // Draw-and-cut: hold Melee, then let go.
  if (I.released('y') && pl.yHold >= HEAVY_HOLD && pl.onG && (pl.st === 'normal' || attackRecovering(pl))) { if (pl.st === 'atk') endAttack(G); startAttack(G, 'heavy'); }
  pl.yHold = I.held('y') && pl.st !== 'grab' ? pl.yHold + 1 : 0;

  switch (pl.st) {
    case 'normal': updateNormal(G, h, v, tapUp, tapDown); break;
    case 'dash': updateDash(G, h, v); break;
    case 'airdash': updateAirDash(G, h, v); break;
    case 'slide': updateSlide(G); break;
    case 'crawl': updateCrawl(G, h); break;
    case 'climb': updateClimb(G, h, v); break;
    case 'hang': updateHang(G, h, v); break;
    case 'atk': updateAttack(G, h); break;
    case 'dive': updateDive(G); break;
    case 'special': updateSpecial(G); break;
    case 'grab': updateGrab(G); break;
    case 'hurt': updateHurt(G); break;
    case 'power': updatePower(G); break;
    case 'swing': updateSwing(G, h, v); break;
    case 'pullin': updatePullIn(G); break;
  }

  // The hero's attacks against enemies.
  const me = G.player;
  for (const b of playerHitboxes(G)) {
    for (const e of G.enemies) {
      if (e.dead || me.hit.has(e) || e.st === 'held' || !overlap(b.r, e)) continue;
      me.hit.add(e);
      const ex = e.x + e.w / 2, side = Math.sign(ex - pcx(me) || 1);
      const a = b.radial ? Object.assign({}, b.a, { kx: side * b.a.kx }) : b.a;
      const res = hitEnemy(G, e, a, b.radial ? ex - Math.sign(ex - pcx(me)) * 10 : pcx(me));
      if (res !== 'none' && !me.onG) { me.airSpec = true; me.airDash = true; }   // hitting something in the air refreshes
      if (b.dive) { me.st = 'normal'; me.vy = -6.5; }                           // the plunging stab bounces off enemies
    }
  }
  if (hookAttached(G) && !['swing', 'pullin', 'climb', 'hang'].includes(G.player.st) && !(G.player.st === 'atk' && anchored(G.player))) G.hook = null;
  if (G.player.y > G.level.pixelHeight) G.player = createPlayer(G.level);   // fell out of the level
}

export function updateNormal(G, h, v, tapUp, tapDown) {
  const pl = G.player, I = G.input, cfg = G.cfg, L = G.level;
  // Crouch with Down alone on the ground (Down + a direction walks and aims diagonally).
  if (pl.onG && v > 0 && h === 0) { if (!pl.crouch) { pl.crouch = true; setHeight(pl, CROUCH_H); } }
  else if (pl.crouch && canStand(G)) { pl.crouch = false; setHeight(pl, STAND_H); }
  if (!pl.crouch && pl.h < STAND_H && canStand(G)) setHeight(pl, STAND_H);
  // Turning around on the ground: the first frame just turns you, moving only a pixel.
  const turning = pl.onG && h && h !== pl.face && !pl.block && pl.kick <= 0;
  if (h && !pl.block && pl.kick <= 0) pl.face = h;   // blocking keeps your facing

  if (turning) pl.vx = pl.crouch ? 0 : h;
  else if (pl.onG) pl.vx = pl.crouch ? 0 : h * cfg.runSpeed * (pl.block ? 0.4 : 1);
  else airMove(G, h);

  if (I.pressed('a')) {
    if (pl.onG && v > 0 && oneWayUnder(L, pl)) { pl.drop = 8; standUp(G); }
    else if (pl.onG || pl.coyote > 0) jump(G);
    else if (!wallKick(G)) doubleJump(G);
  }
  if (I.released('a') && pl.vy < 0 && pl.kick <= 0) pl.vy *= 0.45;   // short hop when Jump is let go early

  if (pl.dashPress && !pl.block) {
    const dir = pl.dashDir;
    pl.tapDash = dir !== 0;
    if (dir) pl.face = dir;
    if (pl.onG && v > 0 && !dir) { pl.st = 'slide'; pl.t = cfg.dashFrames; setHeight(pl, LOW_H); pl.crouch = false; newHits(pl); return; }
    if (pl.onG && !pl.crouch) {
      pl.st = 'dash'; pl.t = cfg.dashFrames; newHits(pl);
      spark(G, pcx(pl) - pl.face * 10, pl.y + pl.h - 2, '#cfd6e4', 4);
      return;
    }
    if (!pl.onG && cfg.airDash && pl.airDash) { startAirDash(G, dir || h, dir ? 0 : v, dir !== 0); return; }
  }
  if (tapUp && cfg.airDash && pl.airDash && !pl.block && !pl.crouch) { startAirDash(G, 0, -1, true); return; }
  if (tapDown && !pl.onG && cfg.airDash && pl.airDash && !pl.block) { startAirDash(G, 0, 1, true); return; }   // air only

  // Grab walls (not while rising from a kick, so wall kicks chain) and ceilings.
  if (cfg.climb && pl.wall && h === pl.wall && v < 0 && !pl.block && (pl.onG || pl.vy >= 0) && pl.kick <= 0) {
    pl.st = 'climb'; pl.sticky = false; pl.dashJ = false; return;
  }
  if (cfg.climb && !pl.onG && v < 0 && !pl.block && ceilingAbove(G)) {
    pl.st = 'hang'; pl.sticky = false; pl.vy = 0; pl.dashJ = false; return;
  }

  gravity(G);
  if (!pl.onG && pl.wall && h === pl.wall && pl.vy > 0 && v <= 0) {   // wall slide
    pl.vy = Math.min(pl.vy, cfg.wallSlide); pl.airDash = true; pl.airSpec = true; pl.dashJ = false;
  }
  moveX(L, pl, pl.vx);
  if (moveY(L, pl, pl.vy)) pl.vy = 0;
}

function updateDash(G, h) {
  const pl = G.player, L = G.level;
  pl.vx = pl.face * G.cfg.dashSpeed; pl.t--;
  if (G.input.pressed('a')) {
    // Dash jump: leave the ground this frame, like a jump from standing, so the hero is
    // already in the air next frame and keeps dash speed (Mega Man X). Fix agreed with David
    // on 12/06/2026; the prototype waited a frame on the ground and lost the dash speed.
    jump(G); pl.dashJ = true;
    gravity(G);
    moveX(L, pl, pl.vx);
    if (moveY(L, pl, pl.vy)) pl.vy = 0;
    return;
  }
  if (pl.t <= 0 || !dashHeld(G, h, 0)) { pl.st = 'normal'; return; }
  if (!blocked(L, pl, 0, 1)) { pl.st = 'normal'; pl.dashJ = true; return; }   // ran off a ledge
  moveX(L, pl, pl.vx);
  if (pl.t % 4 === 0) spark(G, pcx(pl) - pl.face * 10, pl.y + pl.h - 2, '#8aa0c8', 1);
  dashEnergy(G);
}

function updateAirDash(G, h, v) {
  const pl = G.player, L = G.level;
  pl.vx = pl.adx * G.cfg.dashSpeed; pl.vy = pl.ady * G.cfg.dashSpeed; pl.t--;
  if (G.input.pressed('a')) {
    if (pl.wall) { wallKick(G); return; }
    if (doubleJump(G)) { pl.dashJ = pl.adx !== 0; return; }
  }
  if (pl.t <= 0 || !dashHeld(G, h, v)) {
    pl.st = 'normal'; pl.dashJ = false;
    pl.vy = pl.ady < 0 ? pl.vy * 0.4 : 0;
    return;
  }
  const hitX = pl.adx && moveX(L, pl, pl.vx), hitY = pl.ady && moveY(L, pl, pl.vy);
  if (hitX || hitY) { pl.st = 'normal'; pl.vy = 0; }
  dashEnergy(G);
}

function updateSlide(G) {
  const pl = G.player, L = G.level;
  pl.vx = pl.face * G.cfg.dashSpeed * 1.1; pl.t--;
  if (G.input.pressed('a') && canStand(G)) { jump(G); return; }
  const hitWall = moveX(L, pl, pl.vx);
  gravity(G); if (moveY(L, pl, pl.vy)) pl.vy = 0;
  if (pl.t <= 0 || hitWall || !blocked(L, pl, 0, 1)) {
    if (canStand(G)) { setHeight(pl, STAND_H); pl.st = 'normal'; } else pl.st = 'crawl';
  }
}

function updateCrawl(G, h) {
  const pl = G.player, L = G.level;
  if (h) pl.face = h;
  pl.vx = h * 1.3 * (pl.block ? 0.5 : 1);
  if (G.input.pressed('b')) { pl.st = 'slide'; pl.t = G.cfg.dashFrames; newHits(pl); return; }
  if (canStand(G) && !G.input.held('d')) { setHeight(pl, STAND_H); pl.st = 'normal'; return; }
  moveX(L, pl, pl.vx);
  gravity(G); if (moveY(L, pl, pl.vy)) pl.vy = 0;
}
