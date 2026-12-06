import { STAND_H, PLAYER_W, MAX_HP } from '../config/constants.js';
import { solidBox } from '../world/collision.js';

// The hero. st is the state: normal, dash, airdash, slide, crawl, climb, hang
// (later: atk, dive, special, grab, hurt, power, swing, pullin).
export function createPlayer(level) {
  const { x, y } = level.startPosition(STAND_H);
  return {
    x, y, w: PLAYER_W, h: STAND_H, rx: 0, ry: 0, vx: 0, vy: 0,
    face: 1, hp: MAX_HP, st: 'normal', t: 0,
    onG: false, coyote: 0, wall: 0, crouch: false, block: false, drop: 0, kick: 0, inv: 0,
    airDash: true, airSpec: true, dj: true, dashJ: false, adx: 1, ady: 0,
    dashPress: false, dashDir: 0, tapDash: false, lastTap: { '-1': -99, '1': -99, u: -99, d: -99 },
    charge: 0, shootT: 0, aimx: 1, aimy: 0, sw: 0, mw: 0,
    atk: null, combo: 0, chain: 0, queued: false, hit: new Set(), sk: '', held: null,
    sticky: false, pullTo: null, pullT: 0, yHold: 0, lastY: -99, lastA: -99, airCount: 0, hangGrace: 0,
  };
}

export const pcx = pl => pl.x + pl.w / 2;
export const pcy = pl => pl.y + pl.h / 2;
export function setHeight(pl, h) { pl.y += pl.h - h; pl.h = h; }   // keeps the feet in place
export const canStand = G => !solidBox(G.level, G.player.x, G.player.y + G.player.h - STAND_H, G.player.w, STAND_H);
export function standUp(G) {
  const pl = G.player;
  if (pl.h < STAND_H && canStand(G)) { setHeight(pl, STAND_H); pl.crouch = false; }
}
export function refreshAir(pl) { pl.airDash = true; pl.airSpec = true; pl.dj = true; pl.airCount = 0; }
export function newHits(pl) { pl.hit = new Set(); }
export function wallSide(G) {
  const pl = G.player, L = G.level;
  return solidBox(L, pl.x + 1, pl.y, pl.w, pl.h) ? 1 : solidBox(L, pl.x - 1, pl.y, pl.w, pl.h) ? -1 : 0;
}
export const ceilingAbove = G => solidBox(G.level, G.player.x, G.player.y - 1, G.player.w, 1);
export const hookAttached = G => !!(G.hook && G.hook.st === 'att');
