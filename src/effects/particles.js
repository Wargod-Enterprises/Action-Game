import { tierOf } from '../config/tiers.js';
import { pcx, pcy } from '../player/player.js';

// Sparks and pop-up words. They use the effects random generator (G.fx.rng),
// so they never change how the game plays.
export function pop(G, x, y, txt, col) { G.fx.pops.push({ x, y, txt, col: col || '#fff', life: 50 }); }

export function spark(G, x, y, col, n) {
  const R = G.fx.rng;
  for (let i = 0; i < (n || 8); i++) {
    const a = R() * 6.28, s = 1 + R() * 3;
    G.fx.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 14 + R() * 10, col });
  }
}

export const zapColor = G => tierOf(G.cfg).sparks[Math.floor(G.fx.rng() * 3)];

// Energy sparks streaming off the shield while dashing.
export function dashEnergy(G) {
  const pl = G.player, R = G.fx.rng;
  const dx = pl.st === 'airdash' ? pl.adx : pl.face, dy = pl.st === 'airdash' ? pl.ady : 0;
  const side = (R() - 0.5) * 46;   // spread along the shield face
  const ex = pcx(pl) + dx * 26 - dy * side, ey = pcy(pl) + dy * 26 + dx * side;
  G.fx.parts.push({
    x: ex + (R() - 0.5) * 6, y: ey + (R() - 0.5) * 6,
    vx: -dx * (0.5 + R() * 1.5), vy: -dy * (0.5 + R() * 1.5) + (R() - 0.5) * 1.5,
    life: 10 + R() * 8, col: zapColor(G),
  });
}

// One lightning spark.
export function zap(G, x, y) {
  const R = G.fx.rng;
  G.fx.parts.push({ x: x + (R() - 0.5) * 6, y: y + (R() - 0.5) * 6, vx: -G.player.face * (0.5 + R() * 1.5), vy: (R() - 0.5) * 1.5, life: 8 + R() * 6, col: zapColor(G) });
}

export function updateParticles(G) {
  for (const p of G.fx.parts) { p.x += p.vx; p.y += p.vy; p.vx *= 0.9; p.vy *= 0.9; p.life--; }
  G.fx.parts = G.fx.parts.filter(p => p.life > 0);
  for (const p of G.fx.pops) { p.y -= 0.5; p.life--; }
  G.fx.pops = G.fx.pops.filter(p => p.life > 0);
}
