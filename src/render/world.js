import { T, VW, VH } from '../config/constants.js';
import { SOLID, PLATFORM } from '../world/level.js';
import { drawDoor } from './doors.js';
import { tierOf, tierSize } from '../config/tiers.js';
import { crackle } from './energy.js';
import { playerHitboxes } from '../player/attack.js';

// Night city backdrop with parallax, built once per level width (same seed as the prototype).
const cityCache = new Map();
function city(width) {
  if (cityCache.has(width)) return cityCache.get(width);
  const out = [];
  let x = 0, seed = 7;
  const rnd = () => ((seed = seed * 16807 % 2147483647) / 2147483647);
  while (x < width) { const w = 40 + rnd() * 70, h = 80 + rnd() * 220; out.push([x, w, h, rnd()]); x += w + 6; }
  cityCache.set(width, out);
  return out;
}

export function drawBackground(g, G) {
  const bg = g.createLinearGradient(0, 0, 0, VH);
  bg.addColorStop(0, '#141b2b'); bg.addColorStop(1, '#0c1018');
  g.fillStyle = bg; g.fillRect(0, 0, VW, VH);
  for (const [x, w, h, r] of city(G.level.pixelWidth)) {
    const sx = x - G.camX * 0.35;
    if (sx + w < 0 || sx > VW) continue;
    g.fillStyle = '#1a2338'; g.fillRect(sx, VH - h - 60, w, h + 60);
    if (r < 0.45) continue;
    g.fillStyle = '#2a3654';
    for (let wy = VH - h - 50; wy < VH - 80; wy += 18)
      for (let wx = sx + 6; wx < sx + w - 8; wx += 14)
        if (((wx * 7 + wy) | 0) % 5 === 0) g.fillRect(wx, wy, 5, 7);
  }
}

// Tiles, signs and grapple points, in world space.
export function drawLevel(g, G) {
  const L = G.level;
  const c0 = Math.floor(G.camX / T), c1 = c0 + VW / T + 1;
  const r0 = Math.max(0, Math.floor((G.camY || 0) / T)), r1 = Math.min(L.height - 1, r0 + VH / T + 1);
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    if (c < 0 || c >= L.width) continue;
    const t = L.map[r * L.width + c];   // the map itself: closed doors are drawn as doors, not blocks
    if (t === SOLID) {
      g.fillStyle = '#283041'; g.fillRect(c * T, r * T, T, T);
      if (r === 0 || L.map[(r - 1) * L.width + c] !== SOLID) { g.fillStyle = '#46536d'; g.fillRect(c * T, r * T, T, 3); }
    } else if (t === PLATFORM) {
      g.fillStyle = '#8a94a8'; g.fillRect(c * T, r * T, T, 4);
      g.fillStyle = '#5b6478'; g.fillRect(c * T, r * T + 4, T, 2);
    }
  }
  g.font = '500 13px "Chakra Petch",sans-serif'; g.fillStyle = '#8f9bb4';
  for (const [x, y, t] of L.signs) g.fillText(t, x, y);
  for (const [x, y] of L.hooks) drawHookPoint(g, x, y);
  // Doors: from the running game (with how far open), or closed from the level (editor).
  if (G.doors) for (const d of G.doors) drawDoor(g, d.box, d.open, G.frame);
  else for (const o of L.doors) drawDoor(g, L.doorBox(o), 0, G.frame || 0);
}

export function drawHookPoint(g, x, y) {
  g.strokeStyle = '#7fe3ff'; g.lineWidth = 2;
  g.beginPath(); g.arc(x, y, 7, 0, 6.28); g.stroke();
  g.fillStyle = '#1d3b4a'; g.beginPath(); g.arc(x, y, 4, 0, 6.28); g.fill();
}

// Shots (coloured by energy level), sparks and pop-up words.
export function drawEffects(g, G) {
  const t = tierOf(G.cfg), size = tierSize(G.cfg);
  for (const s of G.shots) {
    if (s.owner === 'p') {   // the hero's shots
      const glow = s.big ? t.bigGlow : t.shotGlow, r = s.r * size;
      if (glow) { g.fillStyle = glow; g.beginPath(); g.arc(s.x, s.y, r * 1.8, 0, 6.28); g.fill(); }
      g.fillStyle = s.big ? t.big : t.shot; g.beginPath(); g.arc(s.x, s.y, r, 0, 6.28); g.fill();
      if (s.big || glow) { g.fillStyle = '#fff'; g.beginPath(); g.arc(s.x, s.y, r * 0.5, 0, 6.28); g.fill(); }
      if (s.big) crackle(g, G, s.x, s.y, 18 * size, 3); else if (G.frame % 3 === 0) crackle(g, G, s.x, s.y, 7 * size, 1);
    } else if (s.wave) {   // shockwave rolling along the floor
      g.fillStyle = '#ffb03a88'; g.beginPath(); g.ellipse(s.x, s.y + 2, 10, 7 + Math.sin(G.frame * 0.6) * 2, 0, Math.PI, 0); g.fill();
      g.fillStyle = '#fff1d6'; g.fillRect(s.x - 4, s.y + 1, 8, 2);
    } else { g.fillStyle = s.col; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 6.28); g.fill(); }
  }
  for (const p of G.fx.parts) { g.globalAlpha = Math.min(1, p.life / 12); g.fillStyle = p.col; g.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); }
  g.globalAlpha = 1;
  g.textAlign = 'center'; g.font = '700 14px "Chakra Petch",sans-serif';
  for (const p of G.fx.pops) {
    g.globalAlpha = Math.min(1, p.life / 20);
    g.fillStyle = '#000'; g.fillText(p.txt, p.x + 1, p.y + 1);
    g.fillStyle = p.col; g.fillText(p.txt, p.x, p.y);
  }
  g.globalAlpha = 1; g.textAlign = 'left';
}

export function drawHitboxes(g, G) {
  const pl = G.player;
  g.lineWidth = 1;
  g.strokeStyle = '#4dff88'; g.strokeRect(pl.x + 0.5, pl.y + 0.5, pl.w, pl.h);
  g.strokeStyle = '#ffdd33'; for (const b of playerHitboxes(G)) g.strokeRect(b.r.x, b.r.y, b.r.w, b.r.h);
  for (const e of G.enemies) {
    if (e.dead) continue;
    g.strokeStyle = '#ff6b6b'; g.strokeRect(e.x + 0.5, e.y + 0.5, e.w, e.h);
    if (e.hb) { g.strokeStyle = '#ff2d2d'; g.strokeRect(e.hb.x, e.hb.y, e.hb.w, e.hb.h); }
  }
}
