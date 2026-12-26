import { LOW_H, CROUCH_H, CHARGE_FULL, HEAVY_HOLD } from '../config/constants.js';
import { SWORD_LEN, SWORD_ARC } from '../config/moves.js';
import { tierOf, tierSize } from '../config/tiers.js';
import { COL, metal, limb, neck, head, torso } from './hero-parts.js';
import { crackle, energyBall, guardArm, shieldBash } from './energy.js';
import { attackActive, attackBox, attackTip, anchored, hangKick, swordHand, swordTip, attackSwordAngle, riseAngle, specialTip } from '../player/attack.js';

// The hero, drawn facing right around (0,0) = top centre of the body, then mirrored for
// facing left. Every state has its own pose. A line-for-line port of the prototype's drawPlayer.

// The striking fist or foot of a melee attack: plain at Normal level (with the white swing flash), energy above.
function strikeFx(g, G, x, y) {
  if (attackActive(G.player) && !tierOf(G.cfg).flash) energyBall(g, G, x, y, 0.75);
  else { g.fillStyle = COL.hand; g.fillRect(x - 3, y - 3, 6, 6); }
}

// Drawn sword: a glow in the energy-level colour, silver blade, guard and red-wrapped grip.
function sword(g, G, hx, hy, a, len = SWORD_LEN) {
  const t = tierOf(G.cfg), cx = Math.cos(a), sy = Math.sin(a), tx = hx + cx * len, ty = hy + sy * len;
  g.lineCap = 'round';
  g.strokeStyle = t.flash ? '#ffffff55' : t.aura1; g.lineWidth = 6 * tierSize(G.cfg);   // glow
  g.beginPath(); g.moveTo(hx + cx * 4, hy + sy * 4); g.lineTo(tx, ty); g.stroke();
  g.strokeStyle = COL.scarf2; g.lineWidth = 3;                                    // grip
  g.beginPath(); g.moveTo(hx - cx * 4, hy - sy * 4); g.lineTo(hx + cx * 2, hy + sy * 2); g.stroke();
  g.strokeStyle = COL.joint; g.lineWidth = 2;                                     // guard
  g.beginPath(); g.moveTo(hx + cx * 2 - sy * 3.5, hy + sy * 2 + cx * 3.5); g.lineTo(hx + cx * 2 + sy * 3.5, hy + sy * 2 - cx * 3.5); g.stroke();
  g.strokeStyle = '#c3ccd9'; g.lineWidth = 2.5;                                   // blade
  g.beginPath(); g.moveTo(hx + cx * 3, hy + sy * 3); g.lineTo(tx, ty); g.stroke();
  g.strokeStyle = t.flash ? '#ffffff' : t.mid2; g.lineWidth = 1;                   // bright edge
  g.beginPath(); g.moveTo(hx + cx * 4 - sy, hy + sy * 4 + cx); g.lineTo(tx - sy * 0.5, ty + cx * 0.5); g.stroke();
  g.fillStyle = COL.hand; g.fillRect(hx - 2.5, hy - 2.5, 5, 5);                   // hand on the grip
  if (t.bolt && G.frame % 2 === 0) crackle(g, G, hx + cx * len * 0.6, hy + sy * len * 0.6, 8, 1);
}

// The arc a blade leaves behind as it cuts, from angle a0 to a1 around the shoulder.
function slashTrail(g, G, a0, a1, r = SWORD_LEN + 10, cx = 4, cy = 12) {
  if (Math.abs(a1 - a0) < 0.05) return;
  const t = tierOf(G.cfg), ccw = a1 < a0;
  g.lineCap = 'round';
  g.strokeStyle = t.flash ? '#ffffff55' : t.aura1; g.lineWidth = 9 * tierSize(G.cfg);
  g.beginPath(); g.arc(cx, cy, r - 3, a0, a1, ccw); g.stroke();
  g.strokeStyle = t.flash ? '#ffffffcc' : t.mid2; g.lineWidth = 2;
  g.beginPath(); g.arc(cx, cy, r, a0, a1, ccw); g.stroke();
}

export function drawHero(g, G) {
  const pl = G.player, frame = G.frame, I = G.input ? G.input.cur : {};
  if (pl.inv > 0 && (frame >> 2) % 2) return;   // blink while invincible
  const { x, y, w, h, st } = pl, f = pl.face;
  const hk = G.hook, t = tierOf(G.cfg);
  const pcx = x + w / 2, pcy = y + h / 2;

  // Effects drawn in world space, behind the body.
  if (pl.charge >= CHARGE_FULL) { g.fillStyle = (frame >> 2) % 2 ? t.chargeA : t.chargeB; g.beginPath(); g.ellipse(pcx, pcy, w / 2 + 8, h / 2 + 8, 0, 0, 6.28); g.fill(); crackle(g, G, pcx, pcy, 26, 2); }
  else if (pl.charge > 15) { g.fillStyle = '#7fe3ff40'; g.beginPath(); g.ellipse(pcx, pcy, w / 2 + 6, h / 2 + 6, 0, 0, 6.28); g.fill(); }
  const swordOut = (st === 'atk' && pl.atk.sword) || st === 'power' || st === 'dive' || (st === 'special' && pl.sk === 'rise');
  if (t.flash && attackActive(pl) && !pl.atk.sword) {   // Normal level: the white swing flash (fists)
    const b = attackBox(pl);
    g.fillStyle = '#ffffffaa'; g.beginPath(); g.ellipse(b.x + b.w / 2, b.y + b.h / 2, b.w / 2, b.h / 2, 0, 0, 6.28); g.fill();
  }
  if (st === 'power') {   // sword whirlwind: a ring of slashes all around you
    g.lineCap = 'round';
    g.strokeStyle = t.flash ? '#ffffff44' : t.aura1; g.lineWidth = 10 * tierSize(G.cfg);
    g.beginPath(); g.ellipse(pcx, pcy, 38, 24, 0, 0, 6.28); g.stroke();
    g.strokeStyle = t.flash ? '#ffffffbb' : t.mid2; g.lineWidth = 2;
    const a = frame * 0.6;
    g.beginPath(); g.ellipse(pcx, pcy, 40, 26, 0, a, a + 4.2); g.stroke();
    crackle(g, G, pcx + Math.cos(a) * 38, pcy + Math.sin(a) * 24, 10, 2);
  }
  const dashing = st === 'dash' || st === 'airdash';
  if (dashing) {   // after-image
    const ddx = st === 'dash' ? f : pl.adx, ddy = st === 'dash' ? 0 : pl.ady;
    g.fillStyle = t.trail; g.fillRect(x - ddx * 16, y + 6 - ddy * 16, w, h - 10);
  }

  g.save();
  g.translate(Math.round(x + w / 2), Math.round(y));
  g.scale(f, 1);
  const kick = st === 'special' && pl.sk === 'rush';
  if (kick) { g.translate(0, 15); g.rotate(-0.22); g.translate(0, -22); }   // lifted, leaning back
  const lean = dashing && (st === 'dash' || pl.ady === 0) ? 0.18 : 0;
  if (!kick && lean) { g.translate(0, 22); g.rotate(lean); g.translate(0, -22); }   // leaning into a sideways charge
  const run = pl.onG && Math.abs(pl.vx) > 0.5 && !kick ? Math.sin(frame * 0.33) : 0;
  const moving = st === 'hang' && Math.abs(pl.vx) > 0.1;
  const hand = moving ? Math.sin(pl.x * 0.35) : 0;   // hanging: arms alternate as you move
  const aim = (pl.shootT > 0 || I.x) ? [pl.aimx * f, pl.aimy] : null;
  const gunArm = (sx, sy) => {
    const ex = sx + aim[0] * 11, ey = sy + aim[1] * 11;
    limb(g, [sx, sy, ex, ey], COL.arm, 5);
    g.fillStyle = COL.gun; g.fillRect(ex - 3, ey - 3, 6, 6);
  };

  if (h <= LOW_H) {   // slide / crawl: lying flat
    const c = st === 'crawl' && Math.abs(pl.vx) > 0.1 ? Math.sin(frame * 0.25) : 0;
    limb(g, [-6, 9, -12, 10 + c * 2, -17, 12], COL.leg, 5);
    limb(g, [-4, 10, -11, 12 - c * 2, -16, 13], COL.leg, 5);
    torso(g, G, -8, 4, 14, 8, swordOut);
    neck(g, 4, 5, 4, 3);
    head(g, G, 6, 2, 9, 8);
    if (st === 'atk' && pl.t >= pl.atk.su) {   // low jab
      limb(g, [6, 9, 20, 9], COL.arm, 5);
      strikeFx(g, G, 21, 9);
    } else if (pl.block) guardArm(g, G, 6, 8, 12, 6, 13);   // shield in front of the head
    else if (aim) gunArm(8, 9);
    else limb(g, [6, 9, 11 + c * 3, 13], COL.arm, 4);
    g.restore(); return;
  }
  if (h <= CROUCH_H) {   // crouch
    limb(g, [-3, 13, -6, 17, -3, 22], COL.leg, 5);
    limb(g, [2, 13, 7, 16, 6, 22], COL.leg, 5);
    g.fillStyle = metal(g, 19, 3, 'silver'); g.fillRect(-7, 19, 7, 3); g.fillRect(3, 19, 7, 3);
    torso(g, G, -6, 8, 12, 8, swordOut);
    neck(g, -2, 6, 4, 3);
    head(g, G, -6, -1, 12, 8);
    limb(g, [-3, 10, -1, 16], COL.arm, 4);
    if (st === 'atk' && pl.t >= pl.atk.su) {   // low sweep
      limb(g, [3, 10, 15, 16], COL.arm, 5);
      strikeFx(g, G, 16, 16);
    } else if (pl.block) guardArm(g, G, 3, 10, 9, 11, 17);
    else if (aim) gunArm(3, 10);
    else limb(g, [3, 10, 8, 14], COL.arm, 4);
    g.restore(); return;
  }

  // Legs: [hip, knee, foot]
  let back, front;
  if (kick) { back = [-2, 22, 5, 25, -1, 30]; front = [2, 21, 11, 20, 20, 19]; }
  else if (st === 'power') { back = [-2, 22, -6, 28, -8, 35]; front = [2, 22, 6, 28, 8, 35]; }
  else if (st === 'atk' && anchored(pl) && pl.atk.on === 'wall') {
    const c = Math.sin(pl.y * 0.25) * 3, out = pl.t >= pl.atk.su;
    back = out ? [-2, 22, -11, 24, -20, 26] : [-2, 22, -6, 26, -4, 31];
    front = [2, 22, 7, 28 - c, 6, 34 - c];
  }
  else if (st === 'atk' && hangKick(pl)) {
    const out = pl.t >= pl.atk.su;
    back = [-2, 22, -3, 29, -2, 35];
    front = pl.atk.kind === 'hangkick' ? (out ? [2, 22, 11, 24, 20, 26] : [2, 22, 8, 26, 4, 31]) : (out ? [2, 22, 3, 31, 2, 40] : [2, 22, 7, 26, 3, 30]);
  }
  else if (st === 'hang') { const s = moving ? Math.sin(pl.x * 0.35) * 3 : Math.sin(frame * 0.1); back = [-2, 22, -3 - s, 29, -2 - s, 35]; front = [2, 22, 3 + s, 29, 2 + s, 35]; }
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

  if (st === 'dive') {   // plunging stab: both hands on the grip, blade straight down past the feet
    limb(g, [-4, 12, 1, 20], COL.arm, 4);
    sword(g, G, 3, 21, Math.PI / 2, SWORD_LEN);
    if (!t.flash) energyBall(g, G, 3, 21 + SWORD_LEN, 0.55);
  }

  // Back arm
  if (kick) limb(g, [-4, 12, -10, 9], COL.arm, 4);
  else if (st === 'dive') { /* holding the sword with the front hand (drawn above) */ }
  else if (st === 'power') limb(g, [-4, 12, -16, 11], COL.arm, 5);
  else if (dashing) limb(g, [-4, 12, -9, 18], COL.arm, 4);
  else if (st === 'hang') limb(g, [-4, 12, -3 - hand * 5, -1 + Math.max(0, hand) * 3], COL.arm, 4);   // hand over hand
  else if (st === 'swing' || (st === 'atk' && hangKick(pl))) limb(g, [-4, 12, -3, -1], COL.arm, 4);
  else if (st === 'atk' && anchored(pl)) limb(g, [-2, 12, 6, 6], COL.arm, 4);   // wall: hand on the wall
  else if (st === 'climb') limb(g, [-2, 12, 6, 6 + Math.cos(pl.y * 0.25) * 3], COL.arm, 4);
  else limb(g, [-4, 12, -4 - run * 4, 21], COL.arm, 4);

  // Body and head
  torso(g, G, -6, 10, 12, 13, swordOut);
  neck(g, -2, 7, 4, 4);
  head(g, G, -6, -1, 12, 9);

  // Front arm
  const heavyReady = pl.yHold >= HEAVY_HOLD && pl.onG && st === 'normal';
  const toHook = () => { const dx = (hk.x - pcx) * f, dy = hk.y - (pl.y + 12), d = Math.hypot(dx, dy) || 1; limb(g, [4, 12, 4 + dx / d * 12, 12 + dy / d * 12], COL.arm, 4); };
  if (st === 'power') { const a = frame * 0.6, [hx, hy] = swordHand(a); limb(g, [4, 12, hx, hy], COL.arm, 5); sword(g, G, hx, hy, a); }
  else if (st === 'dive') limb(g, [4, 12, 3, 21], COL.arm, 5);
  else if (heavyReady) {   // hand on the hilt over the shoulder, ready to draw
    limb(g, [4, 12, -6, 5, -11, 2], COL.arm, 5);
    g.fillStyle = COL.hand; g.fillRect(-13.5, -0.5, 5, 5);
    if (!t.flash) energyBall(g, G, -11, 2, 0.45); else { g.fillStyle = '#ffffff55'; g.beginPath(); g.arc(-11, 2, 5, 0, 6.28); g.fill(); }
  }
  else if (st === 'atk' && pl.atk.sword) {   // sword slash: wind-up at the start angle, cut, then hold the follow-through
    const a = attackSwordAngle(pl), [hx, hy] = swordHand(a);
    if (attackActive(pl) || (pl.t >= pl.atk.su && pl.t < pl.atk.su + pl.atk.ac + 3)) slashTrail(g, G, SWORD_ARC[pl.atk.kind][0], a);
    limb(g, [4, 12, hx, hy], COL.arm, 5);
    sword(g, G, hx, hy, a, pl.atk.kind === 'heavy' ? SWORD_LEN + 4 : SWORD_LEN);
  }
  else if (st === 'atk' && anchored(pl)) {   // hands keep hold; the foot carries the energy
    if (pl.atk.on === 'wall') limb(g, [4, 12, 10, 4], COL.arm, 4);
    else if (pl.atk.on === 'rope' && hk) toHook();
    else limb(g, [4, 12, 3, -1], COL.arm, 4);
    if (attackActive(pl)) { const [tx, ty] = attackTip(pl); strikeFx(g, G, tx, ty); }
  } else if (st === 'atk' && pl.t >= pl.atk.su) {
    const k = pl.atk.kind, [tx, ty] = attackTip(pl);
    if (k === 'launch') limb(g, [4, 12, 9, 4, 10, -4], COL.arm, 5);
    else if (k === 'heavy') limb(g, [4, 12, 22, 13], COL.arm, 6);
    else limb(g, [4, 12, 16, 13], COL.arm, 5);
    strikeFx(g, G, tx, ty);
  } else if (st === 'special' && pl.sk === 'rise') {   // rising sword slash
    const a = riseAngle(pl), [hx, hy] = swordHand(a);
    slashTrail(g, G, 0.6, a);
    limb(g, [4, 12, hx, hy], COL.arm, 5);
    sword(g, G, hx, hy, a);
    if (!t.flash) { const [ex, ey] = swordTip(a); energyBall(g, G, ex, ey, 0.6); }
  } else if (st === 'special') {
    limb(g, [4, 12, -1, 8, -6, 5], COL.arm, 5);
    const [ex, ey] = specialTip(pl);
    energyBall(g, G, ex, ey);
  } else if (st === 'grab') { limb(g, [4, 12, 13, 14], COL.arm, 5); g.fillStyle = COL.hand; g.fillRect(11, 11, 5, 5); }
  else if (pl.block) guardArm(g, G, 4, 12, 10, 17, 25);
  else if (st === 'hang') limb(g, [4, 12, 3 + hand * 5, -1 + Math.max(0, -hand) * 3], COL.arm, 4);
  else if (st === 'swing' && hk) toHook();
  else if (st === 'climb') limb(g, [4, 12, 10, 4 - Math.cos(pl.y * 0.25) * 3], COL.arm, 4);
  else if (aim) gunArm(4, 12);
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
