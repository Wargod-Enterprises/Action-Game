import { LOW_H, CROUCH_H } from '../config/constants.js';
import { tierOf } from '../config/tiers.js';
import { COL, metal, limb, neck, head, torso } from './hero-parts.js';
import { guardArm, shieldBash } from './energy.js';

// The hero, drawn facing right around (0,0) = top centre of the body, then mirrored
// for facing left. Every state has its own pose.
// Step 1 has the movement poses. Combat poses (attacks, sword, grab, specials, gun arm,
// charge glow, hurt) and rope poses are added with their build steps, from the prototype.
export function drawHero(g, G) {
  const pl = G.player, frame = G.frame;
  if (pl.inv > 0 && (frame >> 2) % 2) return;   // blink while invincible
  const { x, y, w, h, st } = pl, f = pl.face;
  const hk = G.hook;

  // Effects behind the body, in world space.
  const dashing = st === 'dash' || st === 'airdash';
  if (dashing) {   // after-image
    const ddx = st === 'dash' ? f : pl.adx, ddy = st === 'dash' ? 0 : pl.ady;
    g.fillStyle = tierOf(G.cfg).trail; g.fillRect(x - ddx * 16, y + 6 - ddy * 16, w, h - 10);
  }

  g.save();
  g.translate(Math.round(x + w / 2), Math.round(y));
  g.scale(f, 1);
  const lean = dashing && (st === 'dash' || pl.ady === 0) ? 0.18 : 0;
  if (lean) { g.translate(0, 22); g.rotate(lean); g.translate(0, -22); }   // leaning into a sideways charge
  const run = pl.onG && Math.abs(pl.vx) > 0.5 ? Math.sin(frame * 0.33) : 0;
  const moving = st === 'hang' && Math.abs(pl.vx) > 0.1;
  const hand = moving ? Math.sin(pl.x * 0.35) : 0;   // hanging: arms alternate as you move

  if (h <= LOW_H) {   // slide / crawl: lying flat
    const c = st === 'crawl' && Math.abs(pl.vx) > 0.1 ? Math.sin(frame * 0.25) : 0;
    limb(g, [-6, 9, -12, 10 + c * 2, -17, 12], COL.leg, 5);
    limb(g, [-4, 10, -11, 12 - c * 2, -16, 13], COL.leg, 5);
    torso(g, G, -8, 4, 14, 8);
    neck(g, 4, 5, 4, 3);
    head(g, G, 6, 2, 9, 8);
    if (pl.block) guardArm(g, G, 6, 8, 12, 6, 13);   // shield in front of the head
    else limb(g, [6, 9, 11 + c * 3, 13], COL.arm, 4);
    g.restore(); return;
  }
  if (h <= CROUCH_H) {   // crouch
    limb(g, [-3, 13, -6, 17, -3, 22], COL.leg, 5);
    limb(g, [2, 13, 7, 16, 6, 22], COL.leg, 5);
    g.fillStyle = metal(g, 19, 3, 'silver'); g.fillRect(-7, 19, 7, 3); g.fillRect(3, 19, 7, 3);
    torso(g, G, -6, 8, 12, 8);
    neck(g, -2, 6, 4, 3);
    head(g, G, -6, -1, 12, 8);
    limb(g, [-3, 10, -1, 16], COL.arm, 4);
    if (pl.block) guardArm(g, G, 3, 10, 9, 11, 17);
    else limb(g, [3, 10, 8, 14], COL.arm, 4);
    g.restore(); return;
  }

  // Legs: [hip, knee, foot]
  let back, front;
  if (st === 'hang') { const s = moving ? Math.sin(pl.x * 0.35) * 3 : Math.sin(frame * 0.1); back = [-2, 22, -3 - s, 29, -2 - s, 35]; front = [2, 22, 3 + s, 29, 2 + s, 35]; }
  else if (st === 'climb') { const c = Math.sin(pl.y * 0.25) * 3; back = [-1, 22, 5, 26 + c, 4, 33 + c]; front = [2, 22, 7, 28 - c, 6, 34 - c]; }
  else if (st === 'dash' || st === 'slide') { back = [-2, 22, -7, 28, -11, 33]; front = [2, 22, 7, 27, 10, 35]; }
  else if (!pl.onG && st !== 'swing') {
    if (pl.vy < 0) { back = [-2, 22, -5, 28, -2, 34]; front = [2, 22, 8, 25, 5, 31]; }
    else { back = [-2, 22, -4, 29, -5, 35]; front = [2, 22, 5, 28, 4, 34]; }
  }
  else if (run) { back = [-2, 22, run * 3 - 1, 28, -2 + run * 7, 35]; front = [2, 22, 3 - run * 3, 28, 2 - run * 7, 35]; }
  else { back = [-3, 22, -3, 29, -4, 35]; front = [3, 22, 3, 29, 4, 35]; }
  limb(g, back, COL.leg, 5); limb(g, front, COL.leg, 5);
  g.fillStyle = metal(g, Math.min(back[5], front[5]) - 3, 8, 'silver');   // boots
  g.fillRect(back[4] - 3, back[5] - 3, 7, 4); g.fillRect(front[4] - 3, front[5] - 3, 7, 4);

  // Back arm
  if (dashing) limb(g, [-4, 12, -9, 18], COL.arm, 4);
  else if (st === 'hang') limb(g, [-4, 12, -3 - hand * 5, -1 + Math.max(0, hand) * 3], COL.arm, 4);   // hand over hand
  else if (st === 'swing') limb(g, [-4, 12, -3, -1], COL.arm, 4);
  else if (st === 'climb') limb(g, [-2, 12, 6, 6 + Math.cos(pl.y * 0.25) * 3], COL.arm, 4);
  else limb(g, [-4, 12, -4 - run * 4, 21], COL.arm, 4);

  // Body and head
  torso(g, G, -6, 10, 12, 13);
  neck(g, -2, 7, 4, 4);
  head(g, G, -6, -1, 12, 9);

  // Front arm
  if (pl.block) guardArm(g, G, 4, 12, 10, 17, 25);
  else if (st === 'hang') limb(g, [4, 12, 3 + hand * 5, -1 + Math.max(0, -hand) * 3], COL.arm, 4);
  else if (st === 'swing' && hk) {
    const dx = (hk.x - (pl.x + pl.w / 2)) * f, dy = hk.y - (pl.y + 12), d = Math.hypot(dx, dy) || 1;
    limb(g, [4, 12, 4 + dx / d * 12, 12 + dy / d * 12], COL.arm, 4);
  }
  else if (st === 'climb') limb(g, [4, 12, 10, 4 - Math.cos(pl.y * 0.25) * 3], COL.arm, 4);
  else if (dashing) {
    // Point the shield the way you're dashing (up, diagonal or sideways).
    const ang = st === 'airdash' ? Math.atan2(pl.ady, pl.adx * f) - lean : 0;
    g.save(); g.translate(0, 15); g.rotate(ang); g.translate(0, -15);
    shieldBash(g, G);
    g.restore();
  }
  else if (st === 'hurt') limb(g, [4, 12, 10, 4], COL.arm, 4);
  else limb(g, [4, 12, 4 + run * 4, 21], COL.arm, 4);
  g.restore();
}
