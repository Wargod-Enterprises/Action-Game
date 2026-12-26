import { ENEMIES } from '../config/enemies.js';

import { GUARDS } from '../config/moves.js';

// Enemies, from the prototype. Drawn facing right around (0,0) = top centre, then mirrored.
// e needs: type, w, h, face, st, aim (soldiers), antiAir, cd (drones), seed.

function eLimb(g, pts, col, w) {
  g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.stroke();
}

function colours(e, frame) {
  const c = Object.assign({}, ENEMIES[e.type].col);
  if (e.st === 'windup' && (frame >> 2) % 2) c.body = '#ffd54a';
  if (e.st === 'broken') c.body = (frame >> 3) % 2 ? '#b98cff' : '#6c4aa0';
  if (e.flash > 0) { c.body = '#ffffff'; c.dark = '#ffffff'; c.limb = '#dddddd'; }
  return c;
}

// An enemy in the running game: its pose, knocked down, recoiling, dazed after a guard
// break, the red box where a strike lands, and its health (and guard) bars.
export function drawEnemy(g, e, frame) {
  const c = colours(e, frame);
  const walk = e.onG && Math.abs(e.vx) > 0.1 ? Math.sin(frame * 0.3 + e.seed) : 0;
  if (e.st === 'down') {   // lying flat
    g.save(); g.translate(Math.round(e.x + e.w / 2), Math.round(e.y)); g.scale(e.face, 1);
    g.fillStyle = c.dark; g.fillRect(-e.h / 2, e.h - 8, e.h, 8);
    g.fillStyle = c.body; g.fillRect(-e.h / 2 + 4, e.h - 9, e.h * 0.55, 6);
    g.restore(); drawEnemyBars(g, e); return;
  }
  drawBody(g, e, c, frame, walk, e.st === 'hurt' && !e.fly);
  if (e.st === 'broken') {   // dazed stars
    for (let k = 0; k < 3; k++) { const a = frame * 0.15 + k * 2.1; g.fillStyle = '#ffd54a'; g.fillRect(e.x + e.w / 2 + Math.cos(a) * 12 - 1.5, e.y - 18 + Math.sin(a) * 4, 3, 3); }
  }
  if (e.hb && e.st === 'strike') { g.fillStyle = '#ff5a5a44'; g.fillRect(e.hb.x, e.hb.y, e.hb.w, e.hb.h); }
  drawEnemyBars(g, e);
}

function drawEnemyBars(g, e) {
  const bar = (yOff, hgt, frac, col, pad) => {
    g.fillStyle = '#000a'; g.fillRect(e.x - pad, e.y - yOff, e.w + pad * 2, hgt);
    g.fillStyle = col; g.fillRect(e.x - pad, e.y - yOff, (e.w + pad * 2) * Math.max(0, Math.min(1, frac)), hgt);
  };
  if (GUARDS.includes(e.type)) { bar(14, 4, e.hp / e.max, '#c58bff', 6); bar(8, 3, e.gm / 100, '#9fd0ff', 6); }
  else bar(6, 3, e.hp / e.max, e.type === 'heavy' ? '#cfd6e4' : '#ff9b4a', 2);
}

// Just the body (the editor draws placed enemies with this).
export function drawEnemyBody(g, e, frame, walk = 0) {
  drawBody(g, e, colours(e, frame), frame, walk, false);
}

function drawBody(g, e, c, frame, walk, recoil) {
  g.save();
  g.translate(Math.round(e.x + e.w / 2), Math.round(e.y));
  g.scale(e.face, 1);
  if (recoil) { g.translate(0, e.h); g.rotate(-0.25); g.translate(0, -e.h); }   // knocked back
  if (e.type === 'drone') drawDrone(g, e, c, frame);
  else if (e.type === 'soldier') drawSoldier(g, e, c, walk);
  else if (e.type === 'heavy') drawHeavy(g, e, c, walk);
  else drawFighter(g, e, c, walk);
  g.restore();
}

// Soldier with a rifle. Low shooters crouch; the rifle height shows where the shot will go.
function drawSoldier(g, e, c, walk) {
  const low = e.aim === 'low';
  const hip = low ? 17 : 15;
  eLimb(g, [-2, hip, -2 - walk * 3, low ? 21 : 19, -2 - walk * 5, 24], c.limb, 4);
  eLimb(g, [2, hip, 2 + walk * 3, low ? 21 : 19, 2 + walk * 5, 24], c.limb, 4);
  g.fillStyle = c.dark; g.fillRect(-5, low ? 9 : 6, 10, 10);
  g.fillStyle = c.body; g.fillRect(-5, low ? 9 : 6, 10, 6);
  const hy = low ? 3 : 0;
  g.fillStyle = c.dark; g.fillRect(-5, hy, 10, 7);
  g.fillStyle = c.eye; g.fillRect(1, hy + 3, 4, 2);
  const gy = low ? 14 : 9;
  eLimb(g, [1, gy, 8, gy], c.limb, 3);
  g.fillStyle = '#2b2f36'; g.fillRect(6, gy - 2, 9, 3);
}

// Fighter (punches) and kicker: guard up while walking, wind up, then strike.
function drawFighter(g, e, c, walk) {
  const K = e.type === 'kicker', h = e.h, hip = h * 0.62, sh = h * 0.3;
  const striking = e.st === 'strike', up = e.antiAir;
  let backLeg = [-3, hip, -3 - walk * 3, hip + 7, -4 - walk * 6, h];
  let frontLeg = [3, hip, 3 + walk * 3, hip + 7, 4 + walk * 6, h];
  if (K && striking) frontLeg = up ? [3, hip, 9, hip - 10, 12, hip - 22] : [3, hip, 14, hip - 1, 26, hip - 2];
  if (e.st === 'hop') { backLeg = [-3, hip, -7, hip + 5, -3, h - 4]; frontLeg = [3, hip, 8, hip + 3, 5, h - 6]; }
  eLimb(g, backLeg, c.limb, K ? 5 : 6); eLimb(g, frontLeg, c.limb, K ? 5 : 6);
  if (K && striking) { g.fillStyle = c.dark; g.fillRect(frontLeg[4] - 3, frontLeg[5] - 3, 7, 6); }
  eLimb(g, [-5, sh + 2, -8, sh + 10, -6, sh + 18], c.limb, 5);   // back arm
  g.fillStyle = c.dark; g.fillRect(K ? -7 : -9, sh - 2, K ? 14 : 18, hip - sh + 4);
  g.fillStyle = c.body; g.fillRect(K ? -7 : -9, sh - 2, K ? 14 : 18, (hip - sh) * 0.55);
  g.fillStyle = c.dark; g.fillRect(-6, 0, 12, sh - 1);
  g.fillStyle = c.eye; g.fillRect(2, sh * 0.35, 4, 2);
  if (K) { g.fillStyle = c.body; g.fillRect(-7, sh * 0.2, 14, 2); }   // headband
  let arm;
  if (e.st === 'walk') arm = [5, sh + 1, 11, sh - 3, 12, sh - 10];
  else if (e.st === 'windup') arm = [5, sh + 1, -3, sh + 4, -6, sh];   // cocked back
  else if (striking && !K) arm = up ? [5, sh + 1, 9, sh - 8, 10, sh - 20] : [5, sh + 1, 16, sh + 1, 24, sh + 2];
  else arm = [5, sh + 1, 9, sh + 8, 8, sh + 15];
  eLimb(g, arm, c.limb, 6);
  g.fillStyle = c.dark; g.fillRect(arm[4] - 3, arm[5] - 3, 6, 6);
  if (e.st === 'walk') { g.fillStyle = '#9fd0ff'; g.fillRect(14, sh - 12, 3, 18); }   // raised guard
}

// Armoured heavy: big shoulders, slow stomp, raises both arms and slams the ground.
function drawHeavy(g, e, c, walk) {
  const h = e.h, hip = 30;
  eLimb(g, [-6, hip, -6 - walk * 2, 37, -7 - walk * 3, h], c.limb, 8);
  eLimb(g, [6, hip, 6 + walk * 2, 37, 7 + walk * 3, h], c.limb, 8);
  g.fillStyle = c.dark; g.fillRect(-11, 14, 22, 18);
  g.fillStyle = c.body; g.fillRect(-15, 10, 30, 9);              // shoulders
  g.fillStyle = c.dark; g.fillRect(-7, 2, 14, 10);
  g.fillStyle = c.eye; g.fillRect(-4, 6, 10, 2);                 // visor
  const raised = e.st === 'windup', slam = e.st === 'strike';
  for (const sx of [-13, 13]) {
    const arm = raised ? [sx, 14, sx * 0.8, 2, sx * 0.6, -10] : slam ? [sx, 14, sx * 1.1, 28, sx * 1.1, 42] : [sx, 14, sx * 1.05, 24, sx, 32];
    eLimb(g, arm, c.limb, 8);
    g.fillStyle = c.body; g.fillRect(arm[4] - 5, arm[5] - 4, 10, 8);   // fists
  }
}

// Hover drone: armoured disc, spinning rotor, glowing eye that flashes before it fires.
function drawDrone(g, e, c, frame) {
  const spin = Math.abs(Math.sin(frame * 0.6));
  g.fillStyle = '#9aa6b8'; g.fillRect(-12 * spin - 2, -3, 24 * spin + 4, 2);   // rotor
  g.fillStyle = '#9aa6b8'; g.fillRect(-1, -2, 2, 3);
  g.fillStyle = c.dark; g.beginPath(); g.ellipse(0, 7, 11, 6, 0, 0, 6.28); g.fill();
  g.fillStyle = c.body; g.beginPath(); g.ellipse(0, 5, 10, 3.5, 0, 0, 6.28); g.fill();
  g.fillStyle = (e.cd ?? 99) < 25 && (frame >> 2) % 2 ? '#ffffff' : c.eye;
  g.beginPath(); g.arc(6, 8, 2.5, 0, 6.28); g.fill();
}
