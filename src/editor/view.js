import { T, VW, VH, STAND_H, PLAYER_W } from '../config/constants.js';
import { ENEMIES } from '../config/enemies.js';
import { SOLID, PLATFORM, EMPTY } from '../world/level.js';
import { drawBackground, drawLevel, drawHookPoint } from '../render/world.js';
import { drawEnemyBody } from '../render/enemies.js';
import { drawHero } from '../render/hero.js';
import { drawDoor } from '../render/doors.js';
import { DOOR_W, DOOR_H } from '../world/level.js';

// Drawing for the editor: the level as the game draws it, plus placed enemies, the start
// point, the grid, a preview of the tool under the mouse and the selected object.

// A standing hero for the start point and previews.
function ghostHero(x, y, frame, cfg) {
  return {
    player: { x, y, w: PLAYER_W, h: STAND_H, st: 'normal', face: 1, vx: 0, vy: 0, onG: true, inv: 0, block: false, adx: 1, ady: 0 },
    frame, cfg, hook: null,
  };
}

function enemyLook(level, o) {
  const b = level.enemyBox(o);
  return Object.assign(b, { type: o.type, face: -1, st: 'walk', aim: o.aim, cd: 99, seed: 0 });
}

export function drawTile(g, x, y, t, s = T) {
  if (t === SOLID) {
    g.fillStyle = '#283041'; g.fillRect(x, y, s, s);
    g.fillStyle = '#46536d'; g.fillRect(x, y, s, 3 * s / T);
  } else if (t === PLATFORM) {
    g.fillStyle = '#8a94a8'; g.fillRect(x, y, s, 4 * s / T);
    g.fillStyle = '#5b6478'; g.fillRect(x, y + 4 * s / T, s, 2 * s / T);
  }
}

// ed: { model, camX, camY, frame, cfg, tool, hover: {x, y} | null, selected, grid }
export function drawEditor(g, ed) {
  const L = ed.model.level;
  const view = { level: L, camX: ed.camX, camY: ed.camY, cfg: ed.cfg, frame: ed.frame };
  drawBackground(g, view);
  g.save(); g.translate(-Math.round(ed.camX), -Math.round(ed.camY));
  drawLevel(g, view);

  // Outside the level is solid: shade it so the edges are clear.
  g.fillStyle = '#05070bcc';
  g.fillRect(ed.camX - 50, ed.camY - 50, Math.max(0, -ed.camX + 50), VH + 100);
  g.fillRect(L.pixelWidth, ed.camY - 50, VW + 100, VH + 100);
  g.fillRect(ed.camX - 50, L.pixelHeight, VW + 100, VH + 100);

  if (ed.grid) {
    g.lineWidth = 1;
    const c0 = Math.max(0, Math.floor(ed.camX / T)), c1 = Math.min(L.width, c0 + VW / T + 2);
    const r0 = Math.max(0, Math.floor(ed.camY / T)), r1 = Math.min(L.height, r0 + VH / T + 2);
    for (let c = c0; c <= c1; c++) { g.strokeStyle = c % 10 === 0 ? '#ffffff38' : '#ffffff1c'; g.beginPath(); g.moveTo(c * T + 0.5, r0 * T); g.lineTo(c * T + 0.5, r1 * T); g.stroke(); }
    for (let r = r0; r <= r1; r++) { g.strokeStyle = r % 10 === 0 ? '#ffffff38' : '#ffffff1c'; g.beginPath(); g.moveTo(c0 * T, r * T + 0.5); g.lineTo(c1 * T, r * T + 0.5); g.stroke(); }
  }

  drawCamera(g, ed);
  for (const o of L.enemies) drawEnemyBody(g, enemyLook(L, o), ed.frame);
  const sp = L.startPosition(STAND_H);
  g.globalAlpha = 0.85; drawHero(g, ghostHero(sp.x, sp.y, ed.frame, ed.cfg)); g.globalAlpha = 1;
  label(g, 'START', sp.x + PLAYER_W / 2, sp.y - 8, '#ffb27a');

  drawPreview(g, ed);

  const sel = ed.selected;
  if (sel !== null && sel !== undefined) {
    const b = sel === 'start' ? ed.model.startBox() : ed.model.objectBox(L.objects[sel]);
    if (b) {
      g.setLineDash([4, 3]); g.strokeStyle = '#ff7a1a'; g.lineWidth = 2;
      g.strokeRect(b.x - 3, b.y - 3, b.w + 6, b.h + 6); g.setLineDash([]);
    }
  }
  g.restore();
}

// Camera zones (blue boxes: the camera may scroll up and down inside) and scroll limits
// (orange lines the camera's edge stops at). Doors draw with the level. Brighter while a
// camera tool is picked.
function drawCamera(g, ed) {
  const L = ed.model.level, strong = ed.tool && ['zone', 'limit', 'door'].includes(ed.tool.kind);
  for (const o of L.zones) {
    const b = ed.model.objectBox(o);
    g.fillStyle = strong ? '#2f7dff22' : '#2f7dff12'; g.fillRect(b.x, b.y, b.w, b.h);
    g.strokeStyle = strong ? '#6aa8ff' : '#6aa8ff88'; g.lineWidth = 2; g.setLineDash([8, 5]);
    g.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2); g.setLineDash([]);
    label(g, 'CAMERA ZONE · SCROLLS UP AND DOWN', b.x + Math.min(b.w / 2, 150), b.y + 14, '#9cc4ff', 'left');
  }
  for (const o of L.limits) {
    const b = ed.model.objectBox(o);
    g.fillStyle = strong ? '#ff7a1a' : '#ff7a1acc';
    if (o.dir === 'h') g.fillRect(b.x, b.y + 3, b.w, 4); else g.fillRect(b.x + 3, b.y, 4, b.h);
    // little arrows pointing at the line from both sides
    g.fillStyle = '#ffb27a';
    const n = Math.max(1, Math.floor(o.len / 8));
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      if (o.dir === 'h') { const x = b.x + b.w * t; tri(g, x, b.y - 2, 0, 1); tri(g, x, b.y + b.h + 2, 0, -1); }
      else { const y = b.y + b.h * t; tri(g, b.x - 2, y, 1, 0); tri(g, b.x + b.w + 2, y, -1, 0); }
    }
    if (strong) label(g, 'SCROLL LIMIT', o.dir === 'h' ? b.x + 60 : b.x + 8, o.dir === 'h' ? b.y - 8 : b.y + 16, '#ffb27a', 'left');
  }
}
function tri(g, x, y, dx, dy) {   // a small arrowhead pointing along (dx, dy)
  g.beginPath(); g.moveTo(x + dx * 5, y + dy * 5); g.lineTo(x - dy * 4 - dx, y + dx * 4 - dy); g.lineTo(x + dy * 4 - dx, y - dx * 4 - dy); g.closePath(); g.fill();
}

function label(g, text, x, y, col, align = 'center') {
  g.font = '700 11px "Chakra Petch",sans-serif'; g.textAlign = align;
  g.fillStyle = '#000'; g.fillText(text, x + 1, y + 1);
  g.fillStyle = col; g.fillText(text, x, y);
  g.textAlign = 'left';
}

function drawPreview(g, ed) {
  const h = ed.hover, tool = ed.tool, L = ed.model.level;
  if (!h || !tool) return;
  const c = Math.floor(h.x / T), r = Math.floor(h.y / T);
  const inside = c >= 0 && r >= 0 && c < L.width && r < L.height;
  if (tool.kind === 'zone') {
    if (ed.drag) {   // the box being dragged
      const x0 = Math.min(ed.drag.x0, h.x), y0 = Math.min(ed.drag.y0, h.y);
      const c0 = Math.floor(x0 / T), r0 = Math.floor(y0 / T);
      const c1 = Math.floor(Math.max(ed.drag.x0, h.x) / T), r1 = Math.floor(Math.max(ed.drag.y0, h.y) / T);
      g.fillStyle = '#2f7dff33'; g.fillRect(c0 * T, r0 * T, (c1 - c0 + 1) * T, (r1 - r0 + 1) * T);
      g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.strokeRect(c0 * T + 1, r0 * T + 1, (c1 - c0 + 1) * T - 2, (r1 - r0 + 1) * T - 2);
      label(g, `${c1 - c0 + 1} x ${r1 - r0 + 1} tiles`, c0 * T + 6, r0 * T - 6, '#ffffff', 'left');
    } else if (inside) { g.strokeStyle = '#ffffffaa'; g.lineWidth = 1; g.strokeRect(c * T + 0.5, r * T + 0.5, T - 1, T - 1); }
    return;
  }
  if (tool.kind === 'limit') {
    g.fillStyle = '#ffffffaa';
    if (tool.dir === 'h') g.fillRect(Math.max(0, c - 30) * T, Math.round(h.y / T) * T - 2, 60 * T, 4);
    else g.fillRect(Math.round(h.x / T) * T - 2, Math.max(0, r - 17) * T, 4, 34 * T);
    return;
  }
  if (tool.kind === 'door' && inside) {
    g.globalAlpha = 0.6;
    drawDoor(g, { x: Math.min(c, L.width - DOOR_W) * T, y: Math.max(0, r - DOOR_H + 1) * T, w: DOOR_W * T, h: DOOR_H * T }, 0, ed.frame);
    g.globalAlpha = 1;
    return;
  }
  if (tool.kind === 'select') {
    const hit = ed.model.hitTest(h.x, h.y);
    if (hit === null) return;
    const b = hit === 'start' ? ed.model.startBox() : ed.model.objectBox(L.objects[hit]);
    g.strokeStyle = '#ffffff88'; g.lineWidth = 1; g.strokeRect(b.x - 2.5, b.y - 2.5, b.w + 5, b.h + 5);
    return;
  }
  if (tool.kind === 'hook') {
    g.globalAlpha = 0.6; drawHookPoint(g, Math.round(h.x / T) * T, Math.round(h.y / T) * T); g.globalAlpha = 1;
    return;
  }
  if (!inside) return;
  g.globalAlpha = 0.55;
  if (tool.kind === 'tile') {
    if (tool.tile === EMPTY) { g.fillStyle = '#ff5a5a55'; g.fillRect(c * T, r * T, T, T); }
    else drawTile(g, c * T, r * T, tool.tile);
  } else if (tool.kind === 'enemy') {
    drawEnemyBody(g, enemyLook(L, Object.assign({ type: tool.type, x: c, y: r }, tool.settings)), ed.frame);
  } else if (tool.kind === 'start') {
    drawHero(g, ghostHero(c * T, (r + 1) * T - STAND_H, ed.frame, ed.cfg));
  } else if (tool.kind === 'sign') {
    g.font = '500 13px "Chakra Petch",sans-serif'; g.fillStyle = '#8f9bb4'; g.fillText('Sign', c * T, (r + 1) * T);
  }
  g.globalAlpha = 1;
  g.strokeStyle = '#ffffffaa'; g.lineWidth = 1; g.strokeRect(c * T + 0.5, r * T + 0.5, T - 1, T - 1);
}

// Small picture of a palette tool, for its button.
export function drawToolIcon(g, tool, size, cfg) {
  g.clearRect(0, 0, size, size);
  g.save();
  if (tool.kind === 'tile') {
    g.fillStyle = '#141b2b'; g.fillRect(2, 2, size - 4, size - 4);   // game sky behind tiles
    if (tool.tile === SOLID) { g.strokeStyle = '#5b6a88'; g.lineWidth = 1; g.strokeRect(size * 0.2 - 0.5, size * 0.2 - 0.5, size * 0.6 + 1, size * 0.6 + 1); }
    if (tool.tile === EMPTY) {
      g.strokeStyle = '#ff8a8a'; g.lineWidth = 3; g.lineCap = 'round';
      g.beginPath(); g.moveTo(size * 0.28, size * 0.28); g.lineTo(size * 0.72, size * 0.72); g.moveTo(size * 0.72, size * 0.28); g.lineTo(size * 0.28, size * 0.72); g.stroke();
    } else drawTile(g, size * 0.2, tool.tile === PLATFORM ? size * 0.42 : size * 0.2, tool.tile, size * 0.6);
  } else if (tool.kind === 'enemy') {
    const k = ENEMIES[tool.type], scale = Math.min(1.4, (size - 6) / Math.max(k.w + 8, k.h));
    g.translate(size / 2, size / 2); g.scale(scale, scale); g.translate(-k.w / 2, -k.h / 2);
    drawEnemyBody(g, Object.assign({ type: tool.type, x: 0, y: 0, w: k.w, h: k.h, face: -1, st: 'walk', cd: 99 }, tool.settings), 0);
  } else if (tool.kind === 'hook') {
    g.translate(size / 2, size / 2); g.scale(1.5, 1.5); drawHookPoint(g, 0, 0);
  } else if (tool.kind === 'start') {
    const scale = (size - 4) / STAND_H;
    g.translate(size / 2 - PLAYER_W * scale / 2 + 2, 2); g.scale(scale, scale);
    drawHero(g, ghostHero(0, 0, 0, cfg));
  } else if (tool.kind === 'sign') {
    g.font = `700 ${Math.round(size * 0.42)}px "Chakra Petch",sans-serif`; g.fillStyle = '#c9d2e3'; g.textAlign = 'center';
    g.fillText('Aa', size / 2, size * 0.64);
  } else if (tool.kind === 'zone') {
    const u = size / 44;
    g.fillStyle = '#2f7dff33'; g.fillRect(6 * u, 6 * u, 32 * u, 32 * u);
    g.strokeStyle = '#6aa8ff'; g.lineWidth = 2; g.setLineDash([4, 3]); g.strokeRect(6 * u, 6 * u, 32 * u, 32 * u); g.setLineDash([]);
    g.fillStyle = '#cfe0ff'; tri(g, 22 * u, 12 * u, 0, -1); tri(g, 22 * u, 32 * u, 0, 1);
  } else if (tool.kind === 'limit') {
    const u = size / 44;
    g.fillStyle = '#ff7a1a';
    if (tool.dir === 'h') { g.fillRect(6 * u, 21 * u, 32 * u, 3 * u); g.fillStyle = '#ffb27a'; tri(g, 22 * u, 15 * u, 0, 1); tri(g, 22 * u, 30 * u, 0, -1); }
    else { g.fillRect(21 * u, 6 * u, 3 * u, 32 * u); g.fillStyle = '#ffb27a'; tri(g, 14 * u, 22 * u, 1, 0); tri(g, 30 * u, 22 * u, -1, 0); }
  } else if (tool.kind === 'door') {
    const s2 = size * 0.62;
    drawDoor(g, { x: (size - s2 / 2) / 2, y: (size - s2) / 2 + 2, w: s2 / 2, h: s2 }, 0, 0);
  } else if (tool.kind === 'select') {
    g.fillStyle = '#e8ebf1'; g.translate(size * 0.3, size * 0.2); g.scale(size / 40, size / 40);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 24); g.lineTo(7, 18); g.lineTo(12, 28); g.lineTo(16, 26); g.lineTo(11, 16); g.lineTo(19, 16); g.closePath(); g.fill();
  }
  g.restore();
}

