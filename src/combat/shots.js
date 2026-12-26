import { STAND_H } from '../config/constants.js';
import { tierOf } from '../config/tiers.js';
import { overlap } from '../core/math.js';
import { solidBox } from '../world/collision.js';
import { pcx } from '../player/player.js';
import { spark } from '../effects/particles.js';
import { hitEnemy, hurtPlayer } from './damage.js';

// Shooting (X), from the prototype: 8-way aim, charge shot, Shot / Spread / Arc.

export function aimDir(G, h, v) {
  const pl = G.player;
  if (pl.st === 'crawl') return [pl.face, 0];
  if (pl.st === 'hang' && v < 0) v = 0;
  if (pl.st === 'climb' || (pl.wall && !pl.onG && h === pl.wall)) return [-pl.wall, 0];  // shoot away from walls
  let dx = h, dy = v;
  if (v > 0 && pl.onG && h === 0) dy = 0;   // crouching shoots forward
  if (dx === 0 && dy === 0) dx = pl.face;
  const l = Math.hypot(dx, dy);
  return [dx / l, dy / l];
}

export function fire(G, h, v, charged) {
  const pl = G.player, t = tierOf(G.cfg);
  const [dx, dy] = aimDir(G, h, v);
  pl.shootT = 14; pl.aimx = dx; pl.aimy = dy;
  if (!charged && G.shots.filter(s => s.owner === 'p' && !s.big).length >= 4) return;
  const ox = pcx(pl) + dx * 14, oy = (pl.h < STAND_H ? pl.y + pl.h / 2 : pl.y + 13) + dy * 10;
  const base = {
    owner: 'p', life: 90, grav: 0, big: charged, r: charged ? 9 : 3, dmg: charged ? 5 : 1,
    gd: charged ? 45 : 8, pierce: charged, hits: new Set(), col: charged ? t.big : t.shot,
  };
  const add = (vx, vy, extra) => G.shots.push(Object.assign({ x: ox, y: oy, vx, vy }, base, extra || {}));
  const sp = charged ? 7 : 8.5;
  if (pl.sw === 0) add(dx * sp, dy * sp);
  else if (pl.sw === 1) { const a = Math.atan2(dy, dx); for (const o of [-0.26, 0, 0.26]) add(Math.cos(a + o) * sp, Math.sin(a + o) * sp); }
  else add(dx * 6.5, dy * 6.5 - 6.5, { grav: 0.25, life: 180 });   // arc: lobbed
}

export function enemyShot(G, x, y, vx, vy, extra) {
  G.shots.push(Object.assign({ owner: 'e', x, y, vx, vy, r: 3, dmg: 8, life: 200, grav: 0, col: '#ff5a5a' }, extra || {}));
}

export function updateShots(G) {
  const L = G.level;
  for (const s of G.shots) {
    s.life--; s.vy += s.grav; s.x += s.vx; s.y += s.vy;
    if (solidBox(L, s.x - 1, s.y - 1, 2, 2)) { s.life = 0; spark(G, s.x, s.y, s.col, 4); continue; }
    const box = { x: s.x - s.r, y: s.y - s.r, w: s.r * 2, h: s.r * 2 };
    if (s.owner === 'p') {
      for (const e of G.enemies) {
        if (e.dead || e.st === 'held' || s.hits.has(e) || !overlap(box, e)) continue;
        s.hits.add(e);
        hitEnemy(G, e, { dmg: s.dmg, gd: s.gd, kx: Math.sign(s.vx) * (s.big ? 3 : 0.6), ky: 0, stun: s.big ? 22 : 10, ranged: true }, s.x);
        if (!s.pierce) { s.life = 0; break; }
      }
    } else if (overlap(box, G.player)) { hurtPlayer(G, s.dmg, s.x); s.life = 0; }
  }
  G.shots = G.shots.filter(s => s.life > 0 && s.x > -50 && s.x < L.pixelWidth + 50);
}
