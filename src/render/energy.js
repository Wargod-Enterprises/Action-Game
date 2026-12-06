import { tierOf, tierSize } from '../config/tiers.js';
import { limb, COL } from './hero-parts.js';

// Energy effects in the energy level's colours: crackle (Lightning only), energy balls,
// the EM shield and the dash shield bash. Random here is for looks only.

export function crackle(g, G, x, y, reach, count) {
  if (!tierOf(G.cfg).bolt) return;   // only the lightning level crackles
  g.strokeStyle = '#e8f7ff'; g.lineWidth = 1.5; g.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    let a = Math.random() * 6.28, px = x, py = y;
    g.beginPath(); g.moveTo(px, py);
    for (let k = 1; k <= 3; k++) {
      a += (Math.random() - 0.5) * 1.4;
      px = x + Math.cos(a) * reach * k / 3 + (Math.random() - 0.5) * 3;
      py = y + Math.sin(a) * reach * k / 3 + (Math.random() - 0.5) * 3;
      g.lineTo(px, py);
    }
    g.stroke();
  }
}

// Energy ball at a fist, foot or blade tip. size 1 = specials.
export function energyBall(g, G, x, y, size = 1) {
  size *= tierSize(G.cfg);
  const pulse = (G.frame >> 1) % 2, t = tierOf(G.cfg);
  g.fillStyle = pulse ? t.aura1 : t.aura2; g.beginPath(); g.arc(x, y, (10 + pulse * 2) * size, 0, 6.28); g.fill();
  g.fillStyle = pulse ? t.mid1 : t.mid2; g.beginPath(); g.arc(x, y, 6 * size, 0, 6.28); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 3 * size, 0, 6.28); g.fill();
  crackle(g, G, x, y, 15 * size, 3);
}

// Electromagnetic shield: a curved energy barrier projected from the open hand.
export function emShield(g, G, cx, cy, r) {
  const pulse = (G.frame >> 1) % 2, t = tierOf(G.cfg);
  g.fillStyle = pulse ? t.fill1 : t.fill2;
  g.beginPath(); g.ellipse(cx, cy, r * 0.6, r, 0, -Math.PI / 2, Math.PI / 2); g.closePath(); g.fill();
  g.strokeStyle = t.edge; g.lineWidth = 2.5;
  g.beginPath(); g.ellipse(cx, cy, r * 0.6, r, 0, -Math.PI / 2, Math.PI / 2); g.stroke();
  g.strokeStyle = t.inner; g.lineWidth = 1;
  for (const k of [0.4, 0.75]) { g.beginPath(); g.ellipse(cx, cy, r * 0.6 * k, r * (0.6 + k * 0.4), 0, -Math.PI / 2, Math.PI / 2); g.stroke(); }
  if (G.frame % 2 === 0) crackle(g, G, cx + r * 0.6, cy + (Math.random() - 0.5) * r, 7, 1);
}

// Arm out, palm projecting the shield.
export function guardArm(g, G, x, y, cx, cy, r) {
  limb(g, [x, y, x + 8, y], COL.arm, 5);
  g.fillStyle = COL.hand; g.fillRect(x + 7, y - 3, 5, 6);
  emShield(g, G, cx, cy, r);
}

// The block shield thrust forward as a bash (the dash).
export function shieldBash(g, G) {
  guardArm(g, G, 4, 12, 13, 17, 25);
  crackle(g, G, 13 + 15, 17, 10, 2);   // extra charge on the leading edge
}
