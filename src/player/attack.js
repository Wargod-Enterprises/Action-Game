import { CROUCH_H } from '../config/constants.js';
import { MELEE, SWORD_LEN, SWORD_ARC } from '../config/moves.js';
import { QCF, DP } from '../input/input.js';
import { moveX, moveY } from '../world/collision.js';
import { pcx, pcy, setHeight, standUp, refreshAir, newHits, ceilingAbove, hookAttached } from './player.js';
import { jump, wallKick, airMove, gravity } from './movement.js';
import { ropeStep } from './grapple.js';
import { spark, zap, zapColor } from '../effects/particles.js';
import { heavyType } from '../combat/damage.js';

// Melee (Y), the sword moves, grabs, specials, the whirlwind and getting hurt, ported from
// the prototype line for line; the parity tests check them frame by frame.

export function startAttack(G, kind) {
  const pl = G.player, cfg = G.cfg, m = MELEE[pl.mw];
  newHits(pl); pl.st = 'atk'; pl.t = 0; pl.queued = false;
  if (kind === 'combo') pl.combo = (pl.chain > 0 && pl.chain < 4) ? pl.chain + 1 : 1;   // 4-hit combo
  pl.chain = 0;
  if (kind === 'air') pl.airCount++;
  const finisher = (kind === 'combo' && pl.combo === 4) || (kind === 'air' && pl.airCount === 2);
  pl.atk = {
    kind, su: m.su, ac: m.ac, rc: m.rc + (finisher ? 4 : 0), rng: m.rng,
    dmg: m.dmg * (finisher ? 1.5 : 1) + (kind === 'dstrike' ? 1 : 0),
    gd: m.gd * (kind === 'launch' ? 1.2 : 1),
    kx: pl.face * (finisher || kind === 'dstrike' ? 5 : kind === 'sweep' ? 2 : 1.5),
    ky: kind === 'launch' ? -9 : (finisher || kind === 'sweep') ? -3 : kind === 'dstrike' ? -2 : 0,
  };
  if (kind === 'air' && finisher) { pl.atk.kx = pl.face * 4; pl.atk.ky = 3; }   // 2nd air hit knocks down and away
  if (kind === 'heavy') Object.assign(pl.atk, { su: 6, ac: 6, rc: 14, rng: m.rng + 10, dmg: m.dmg * 2.5, gd: 60, kx: pl.face * 6, ky: -3, down: true });
  // Sword moves: the 4th combo hit, the 2nd air hit and the draw-and-cut.
  // The blade reaches further and chips guards faster than fists.
  pl.atk.sword = finisher || kind === 'heavy';
  if (pl.atk.sword) { pl.atk.rng += 12; pl.atk.gd *= 1.5; }
  if (kind === 'dstrike') {   // shoulder tackle: the dash stops and the enemy is shoved back and knocked down
    Object.assign(pl.atk, { kx: pl.face * cfg.tackle, ky: -2, gd: 50, down: true });
    pl.vx = pl.face * 2;
  }
  if (kind !== 'air' && kind !== 'dstrike') pl.vx = 0;
  // Sweeps are done crouched; every other ground attack stands you back up.
  if (kind === 'sweep') { if (!pl.crouch) { pl.crouch = true; setHeight(pl, CROUCH_H); } }
  else if (kind !== 'crawl') standUp(G);
}

// Attacks done while holding on to something: on = 'ceiling', 'rope' (grapple) or 'wall'.
export const anchored = pl => !!(pl.atk && pl.atk.on);
export const hangKick = pl => anchored(pl) && pl.atk.on !== 'wall';

export function endAttack(G) {
  const pl = G.player, I = G.input, cfg = G.cfg;
  const on = pl.atk && pl.atk.on;
  if (pl.atk && pl.atk.kind === 'crawl') pl.st = 'crawl';
  else if (on === 'ceiling' && (I.held('u') || I.held('d')) && cfg.climb && ceilingAbove(G)) { pl.st = 'hang'; pl.hangGrace = 0; }
  else if (on === 'rope' && hookAttached(G) && I.held('rt')) pl.st = 'swing';
  else if (on === 'wall' && cfg.climb && pl.wall && I.dirH() === pl.wall) pl.st = 'climb';
  else { pl.st = 'normal'; if (on === 'rope') G.hook = null; }
  pl.atk = null; pl.combo = 0;
}
export const attackActive = pl => pl.st === 'atk' && pl.t >= pl.atk.su && pl.t < pl.atk.su + pl.atk.ac;
export const attackRecovering = pl => pl.st === 'atk' && pl.t >= pl.atk.su + pl.atk.ac;

export function attackBox(pl) {
  const a = pl.atk, f = pl.face, fx = f > 0 ? pl.x + pl.w : pl.x - a.rng;
  if (a.kind === 'launch') return { x: fx, y: pl.y - 18, w: a.rng, h: 44 };
  if (a.kind === 'sweep') return { x: f > 0 ? pl.x + pl.w : pl.x - a.rng - 6, y: pl.y + pl.h - 12, w: a.rng + 6, h: 12 };
  if (a.kind === 'air' && a.sword) return { x: fx, y: pl.y, w: a.rng, h: 42 };   // downward slash reaches below you
  if (a.kind === 'air') return { x: fx, y: pl.y + 4, w: a.rng, h: 26 };
  if (a.kind === 'combo' && a.sword) return { x: fx, y: pl.y, w: a.rng, h: 32 };
  if (a.kind === 'heavy') return { x: fx, y: pl.y + 2, w: a.rng, h: 30 };
  if (a.kind === 'crawl') return { x: fx, y: pl.y + 1, w: a.rng, h: pl.h - 1 };
  if (a.kind === 'hangkick') return { x: f > 0 ? pl.x + pl.w : pl.x - a.rng - 6, y: pl.y + 16, w: a.rng + 6, h: 20 };
  if (a.kind === 'hangdown') return { x: pl.x - 4, y: pl.y + pl.h - 4, w: pl.w + 8, h: 22 };
  if (a.kind === 'wallhit') return { x: f > 0 ? pl.x - a.rng - 6 : pl.x + pl.w, y: pl.y + 16, w: a.rng + 6, h: 20 };   // kicks away from the wall
  return { x: fx, y: pl.y + 6, w: a.rng, h: 22 };
}

function grabTarget(G) {
  const pl = G.player;
  for (const e of G.enemies) {
    if (e.dead || e.st === 'held' || e.st === 'thrown' || e.type === 'heavy' || e.fly) continue;   // heavies and fliers can't be grabbed
    if (Math.abs((e.y + e.h / 2) - pcy(pl)) > 30) continue;
    const gap = pl.face > 0 ? e.x - (pl.x + pl.w) : pl.x - (e.x + e.w);
    if (gap >= -8 && gap <= 18) return e;
  }
  return null;
}

export function onMelee(G, h, v) {
  const pl = G.player, I = G.input, cfg = G.cfg;
  if (pl.block) return;
  // Low jab from a crawl; press again once it lands to keep jabbing.
  if (pl.st === 'crawl' || (pl.st === 'atk' && pl.atk.kind === 'crawl')) {
    if (pl.st === 'crawl' || attackRecovering(pl)) startAttack(G, 'crawl');
    return;
  }
  // Kicks while holding on: hanging from a ceiling or the grapple (Down kicks below),
  // or climbing a wall (kicks out away from the wall).
  if (['hang', 'swing', 'climb'].includes(pl.st) || (pl.st === 'atk' && anchored(pl))) {
    if (pl.st === 'atk' && !attackRecovering(pl)) { pl.queued = true; return; }
    const on = pl.st === 'atk' ? pl.atk.on : pl.st === 'hang' ? 'ceiling' : pl.st === 'swing' ? 'rope' : 'wall';
    const vx = pl.vx, vy = pl.vy;
    startAttack(G, on === 'wall' ? 'wallhit' : v > 0 ? 'hangdown' : 'hangkick');
    pl.atk.on = on;
    if (on === 'rope') { pl.vx = vx; pl.vy = vy; }   // keep your swing going
    return;
  }
  if (!['normal', 'dash', 'airdash', 'atk'].includes(pl.st)) return;
  const air = !pl.onG;
  if (I.motion(DP, cfg.motionWindow, pl.face) && (!air || pl.airSpec)) return special(G, 'rise');
  if (I.motion(QCF, cfg.motionWindow, pl.face) && (!air || pl.airSpec)) return special(G, 'rush');
  if (pl.st === 'atk') {
    // Pressed during the swing: remember it and act the moment the hit is over.
    if (!attackRecovering(pl)) { pl.queued = true; return; }
    pl.chain = pl.atk.kind === 'combo' ? pl.combo : 0;   // keeps a combo counting
    endAttack(G);
  }
  if (!air) {
    if (h === pl.face) {
      const e = grabTarget(G);
      if (e && !(e.type === 'fighter' && e.st === 'strike')) return startGrab(G, e);
    }
    if (v < 0) return startAttack(G, 'launch');
    if (v > 0) return startAttack(G, 'sweep');
    if (pl.st === 'dash') return startAttack(G, 'dstrike');
    return startAttack(G, 'combo');
  }
  if (v > 0) { pl.st = 'dive'; newHits(pl); return; }
  if (pl.airCount >= 2) return;   // air combo is two hits per jump
  startAttack(G, 'air');
}

function special(G, kind) {
  const pl = G.player;
  G.input.clearHistory(); newHits(pl);
  pl.atk = null; pl.st = 'special'; pl.sk = kind;
  if (!pl.onG) pl.airSpec = false;
  standUp(G);
  if (kind === 'rush') pl.t = 16;
  else { pl.t = 22; pl.vy = -10.5; }
}

function startGrab(G, e) {
  const pl = G.player;
  pl.st = 'grab'; pl.t = 45; pl.held = e;
  e.st = 'held'; e.vx = 0; e.vy = 0;
  newHits(pl);
}

// Where the striking fist or foot is (relative to the body, facing right) for each melee attack.
export function attackTip(pl) {
  const k = pl.atk.kind;
  if (k === 'launch') return [10, -4];
  if (k === 'sweep') return [16, 16];
  if (k === 'crawl') return [21, 9];
  if (k === 'hangkick') return [21, 26];
  if (k === 'hangdown') return [2, 41];
  if (k === 'wallhit') return [-21, 26];
  if (k === 'heavy') return [24, 13];
  return [17, 13];
}

export const swordHand = a => [4 + Math.cos(a) * 10, 12 + Math.sin(a) * 10];
export const swordTip = a => { const [hx, hy] = swordHand(a); return [hx + Math.cos(a) * SWORD_LEN, hy + Math.sin(a) * SWORD_LEN]; };
export function attackSwordAngle(pl) {   // swings from start to end over the active frames
  const a = pl.atk, [a0, a1] = SWORD_ARC[a.kind];
  const p = Math.max(0, Math.min(1, (pl.t - a.su) / a.ac));
  return a0 + (a1 - a0) * p;
}
export const riseAngle = pl => 0.6 - 2.05 * Math.min(1, (22 - pl.t) / 10);   // rising slash: low-forward up to overhead
export const specialTip = pl => pl.sk === 'rise' ? swordTip(riseAngle(pl)) : [21, 19];   // blade tip / foot

// Every box on the hero that can hurt enemies this frame.
export function playerHitboxes(G) {
  const pl = G.player, list = [], f = pl.face;
  if (attackActive(pl)) {
    const a = pl.atk;
    list.push({ r: attackBox(pl), a: { dmg: a.dmg, gd: a.gd, kx: a.kx, ky: a.ky, down: a.down, stun: a.down ? 40 : undefined } });
  }
  if (pl.st === 'power') list.push({ r: { x: pl.x - 36, y: pl.y - 10, w: pl.w + 72, h: pl.h + 18 }, a: { dmg: 3, gd: 55, kx: 5, ky: -4, stun: 26 }, radial: true });   // sword whirlwind
  if (pl.st === 'special') {
    if (pl.sk === 'rush') list.push({ r: { x: f > 0 ? pl.x : pl.x - 24, y: pl.y, w: pl.w + 24, h: pl.h }, a: { dmg: 4, gd: 45, kx: f * 5, ky: -3, stun: 24 } });
    else list.push({ r: { x: f > 0 ? pl.x : pl.x - 26, y: pl.y - 24, w: pl.w + 26, h: pl.h + 18 }, a: { dmg: 4, gd: 45, kx: f, ky: -10, stun: 26 } });   // rising sword slash
  }
  if (pl.st === 'dive') list.push({ r: { x: pl.x - 4, y: pl.y + pl.h - 6, w: pl.w + 8, h: 22 }, a: { dmg: 3, gd: 30, kx: f * 1.5, ky: 2 }, dive: true });   // plunging sword stab
  if (pl.st === 'dash' || pl.st === 'airdash' || pl.st === 'slide') list.push({ r: { x: pl.x, y: pl.y, w: pl.w, h: pl.h }, a: { dmg: 1, gd: 8, kx: f * 3, ky: -2, stun: 12 } });
  return list;
}

export function updateAttack(G, h) {
  const pl = G.player, a = pl.atk, I = G.input, L = G.level, cfg = G.cfg;
  pl.t++;
  if (attackActive(pl)) { const [tx, ty] = attackTip(pl); zap(G, pcx(pl) + pl.face * tx, pl.y + ty); }
  if (attackRecovering(pl) && I.pressed('a') && (pl.onG || pl.coyote > 0) && a.kind !== 'crawl') { pl.atk = null; jump(G); return; }
  if (attackRecovering(pl) && I.pressed('b') && pl.onG && a.kind !== 'crawl') { pl.atk = null; pl.st = 'dash'; pl.t = cfg.dashFrames; newHits(pl); return; }
  if (anchored(pl)) {   // stay on the ceiling, rope or wall while kicking
    if (a.on === 'rope') {
      if (!hookAttached(G) || !I.held('rt') || I.pressed('a')) {   // let go, or jump off
        if (I.pressed('a')) pl.vy = Math.min(pl.vy, -cfg.jumpPower);
        G.hook = null; refreshAir(pl); endAttack(G); return;
      }
      ropeStep(G, h, I.dirV());
    } else if (a.on === 'wall') {
      pl.vx = 0; pl.vy = 0;
      if (I.pressed('a')) { pl.atk = null; wallKick(G); return; }
      if (!pl.wall || !cfg.climb) { endAttack(G); return; }
    } else {
      pl.vx = 0; pl.vy = 0;
      if (!ceilingAbove(G) || !cfg.climb) { endAttack(G); return; }
    }
    if (pl.queued && attackRecovering(pl)) { pl.queued = false; onMelee(G, I.dirH(), I.dirV()); return; }
    if (pl.t >= a.su + a.ac + a.rc) endAttack(G);
    return;
  }
  if (a.kind === 'air') airMove(G, h); else pl.vx *= a.kind === 'dstrike' ? 0.9 : 0.7;
  gravity(G);
  moveX(L, pl, pl.vx);
  if (moveY(L, pl, pl.vy)) { pl.vy = 0; if (a.kind === 'air' && pl.t < a.su + a.ac) pl.t = a.su + a.ac; }
  if (pl.queued && attackRecovering(pl)) { pl.queued = false; onMelee(G, I.dirH(), I.dirV()); return; }   // uses the direction held now
  if (pl.t >= a.su + a.ac + a.rc) endAttack(G);
}

export function updateDive(G) {
  const pl = G.player, L = G.level;
  zap(G, pcx(pl) + pl.face * 3, pl.y + pl.h);
  pl.vx = pl.face * 2.5; pl.vy = 8;
  moveX(L, pl, pl.vx);
  if (moveY(L, pl, pl.vy)) { pl.st = 'normal'; pl.vy = 0; spark(G, pcx(pl), pl.y + pl.h, '#cfd6e4', 8); }
}

export function updateSpecial(G) {
  const pl = G.player, L = G.level, R = G.fx.rng;
  pl.t--;
  const [tx, ty] = specialTip(pl), ex = pcx(pl) + pl.face * tx, ey = pl.y + ty;
  for (let i = 0; i < 2; i++) {   // energy sparks trailing from the blade or foot
    G.fx.parts.push({
      x: ex + (R() - 0.5) * 8, y: ey + (R() - 0.5) * 8,
      vx: -pl.face * (0.5 + R() * 1.5), vy: (R() - 0.5) * 1.5 + (pl.sk === 'rise' ? 1.5 : 0),
      life: 12 + R() * 8, col: zapColor(G),
    });
  }
  if (pl.sk === 'rush') { pl.vx = pl.face * 9; pl.vy = 0; moveX(L, pl, pl.vx); }
  else { pl.vx = pl.face * 1.8; gravity(G); moveX(L, pl, pl.vx); if (moveY(L, pl, pl.vy)) pl.vy = 0; }
  if (pl.t <= 0) { pl.st = 'normal'; pl.dashJ = false; }
}

export function updateGrab(G) {
  const pl = G.player, e = pl.held, I = G.input;
  pl.t--; pl.vx = 0;
  if (e) { e.x = pl.face > 0 ? pl.x + pl.w - 2 : pl.x - e.w + 2; e.y = pl.y + pl.h - e.h; }
  // While holding: Melee = overhead slam, away + Melee = fling behind, Down + Melee = ground slam.
  // Toward + Melee, or waiting, throws forward.
  let action = null;
  if (I.pressed('y') && pl.t < 44) { const h = I.dirH(); action = I.dirV() > 0 ? 'ground' : h === -pl.face ? 'fling' : h === pl.face ? 'throw' : 'over'; }
  else if (pl.t <= 0) action = 'throw';
  if (action) { if (e) releaseGrab(G, e, action); pl.held = null; pl.st = 'normal'; }
  gravity(G); if (moveY(G.level, pl, pl.vy)) pl.vy = 0;
}

function releaseGrab(G, e, action) {
  const pl = G.player, F = heavyType(e), f = pl.face;
  G.hitstop = Math.max(G.hitstop, G.cfg.hitPause); e.flash = 6;
  spark(G, e.x + e.w / 2, e.y + e.h / 2, '#fff4c2', 10);
  if (action === 'throw' || action === 'fling') {   // thrown enemies hit others on the way
    const dir = action === 'throw' ? f : -f;
    if (action === 'fling') e.x = f > 0 ? pl.x - e.w - 2 : pl.x + pl.w + 2;
    e.st = 'thrown'; e.vx = dir * 7; e.vy = -4; e.face = -dir; e.thrownHit = new Set();
    e.hp -= F ? 6 : 2;
    return;
  }
  const dmg = action === 'over' ? (F ? 7 : 3) : (F ? 5 : 2);
  e.hp -= dmg;
  if (action === 'over') {   // slammed over your head onto the other side
    e.x = f > 0 ? pl.x - e.w - 2 : pl.x + pl.w + 2;
    e.vx = -f * 1.5; e.vy = -2; e.st = 'down'; e.t = F ? 45 : 35;
    pl.face = -f;
  } else {   // slammed into the floor, bounces up for a follow-up
    e.vx = f * 0.6; e.vy = -7.5; e.st = 'hurt'; e.t = 34;
  }
  if (e.hp <= 0) { e.dead = true; spark(G, e.x + e.w / 2, e.y + e.h / 2, F ? '#c58bff' : '#ff9b4a', 18); }
}

// Sword whirlwind: a spin that hits all around you.
export function startPower(G) {
  const pl = G.player;
  if (pl.atk) { pl.atk = null; pl.combo = 0; }
  pl.st = 'power'; pl.t = 24; pl.vx = 0; pl.vy = 0; newHits(pl);
  standUp(G);
}
export function updatePower(G) {
  const pl = G.player;
  pl.t--; pl.vx = 0; pl.vy = 0;
  const a = G.frame * 0.5;
  zap(G, pcx(pl) + Math.cos(a) * 24, pcy(pl) + Math.sin(a) * 18);
  if (pl.t <= 0) pl.st = 'normal';
}

export function updateHurt(G) {
  const pl = G.player, L = G.level;
  // Quick-rise: press Jump right as you get hit to recover early.
  if (G.input.pressed('a') && pl.t >= 6) { pl.st = 'normal'; pl.vx = 0; pl.vy = -4; spark(G, pcx(pl), pl.y + pl.h, '#cfd6e4', 6); return; }
  pl.t--;
  gravity(G); moveX(L, pl, pl.vx); if (moveY(L, pl, pl.vy)) pl.vy = 0;
  pl.vx *= 0.9;
  if (pl.t <= 0) pl.st = 'normal';
}

