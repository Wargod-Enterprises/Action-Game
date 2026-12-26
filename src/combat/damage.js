import { MAX_HP } from '../config/constants.js';
import { GUARDS, HEAVIES } from '../config/moves.js';
import { tierOf, tierPower } from '../config/tiers.js';
import { pcx, pcy, standUp } from '../player/player.js';
import { spark, pop } from '../effects/particles.js';

// Damage, from the prototype: the hero's shield, guard meters, guard breaks, the heavy's
// poise, knockdowns and hit pause.
export const guards = e => GUARDS.includes(e.type);        // fighters block from the front
export const heavyType = e => HEAVIES.includes(e.type);    // too heavy to grab or yank

export function hurtPlayer(G, dmg, fromX) {
  const pl = G.player;
  if (pl.inv > 0 || pl.st === 'grab') return 'none';
  // The shield covers everything in front, plus a little past your centre.
  const front = (fromX - pcx(pl)) * pl.face > -8;
  if (pl.block && front) {
    pl.vx = -pl.face * 1.2;
    spark(G, pcx(pl) + pl.face * 14, pcy(pl), tierOf(G.cfg).edge, 8);
    pop(G, pcx(pl), pl.y - 8, 'Blocked', tierOf(G.cfg).edge);
    return 'blocked';
  }
  pl.hp -= dmg; pl.inv = 50; pl.st = 'hurt'; pl.t = 16; pl.atk = null; G.hook = null;
  pl.vx = (fromX < pcx(pl) ? 1 : -1) * 2.5; pl.vy = -3.5;
  standUp(G);
  spark(G, pcx(pl), pcy(pl), '#ff5a5a', 10);
  if (pl.hp <= 0) { pl.hp = MAX_HP; pop(G, pcx(pl), pl.y - 20, 'KO (health refilled)', '#ff5a5a'); }
  return 'hit';
}

// a = { dmg, gd (guard damage), kx, ky (knockback), stun, down, ranged }
export function hitEnemy(G, e, a, fromX) {
  if (e.dead || e.st === 'held') return 'none';
  const cfg = G.cfg, power = tierPower(cfg);
  const ecx = e.x + e.w / 2, front = (fromX > ecx) === (e.face > 0);
  // Fighters block from the front unless they're mid-attack, stunned or broken.
  if (guards(e) && front && (e.st === 'walk' || e.st === 'windup')) {
    e.gm += a.gd * power;
    spark(G, fromX > ecx ? e.x + e.w : e.x, e.y + 14, '#9fd0ff', 6);
    if (!a.ranged) G.hitstop = Math.max(G.hitstop, Math.max(0, cfg.hitPause - 1));
    if (e.gm >= 100) {
      e.gm = 0; e.st = 'broken'; e.t = 110; e.vx = (fromX < ecx ? 1 : -1) * 2;
      pop(G, ecx, e.y - 14, 'Guard break!', '#ffd54a');
    } else pop(G, ecx, e.y - 10, 'Clang', '#9fd0ff');
    return 'blocked';
  }
  // Heavies shrug off light hits: half damage and no flinch unless the hit is strong.
  if (e.type === 'heavy' && !(a.down || (a.ky || 0) <= -6 || a.dmg * power >= 4 || a.gd >= 40)) {
    e.hp -= a.dmg * power * 0.5; e.flash = 4;
    spark(G, fromX > ecx ? e.x + e.w : e.x, e.y + 18, '#cfd6e4', 5);
    if (!a.ranged) G.hitstop = Math.max(G.hitstop, Math.max(0, cfg.hitPause - 1));
    if (e.hp <= 0) { e.dead = true; spark(G, ecx, e.y + e.h / 2, '#cfd6e4', 26); }
    return 'hit';
  }
  e.hp -= a.dmg * power; e.flash = 6; e.vx = a.kx; e.vy = a.ky || (e.onG ? 0 : -1.5);
  if (e.st !== 'broken' || a.ky < 0) e.st = 'hurt';
  if (e.st === 'hurt') e.t = a.stun || 18;
  if (a.down && !e.fly) { e.st = 'down'; e.t = heavyType(e) ? 45 : 35; }   // knocked down
  spark(G, ecx, e.y + e.h / 2, '#fff4c2', 8);
  if (!a.ranged) G.hitstop = Math.max(G.hitstop, cfg.hitPause);   // brief freeze on melee hits (tunable, 0 = none)
  if (e.hp <= 0) {
    e.dead = true;
    spark(G, ecx, e.y + e.h / 2, heavyType(e) ? '#c58bff' : '#ff9b4a', 22);
    if (guards(e)) pop(G, ecx, e.y - 10, 'Fighter down', '#c58bff');
  }
  return 'hit';
}
