import { T, VW, VH, STAND_H, PLAYER_W } from '../config/constants.js';
import { ENEMIES } from '../config/enemies.js';
import { SOLID, PLATFORM, EMPTY } from '../world/level.js';
import { drawBackground, drawLevel, drawHookPoint } from '../render/world.js';
import { drawEnemyBody } from '../render/enemies.js';
import { drawHero } from '../render/hero.js';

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

  drawScreens(g, ed);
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

// Screens: borders, screens that are off shaded, and each edge between two screens that are
// on marked as connected (dashed cyan: the camera scrolls across) or not (solid orange:
// a screen transition).
function drawScreens(g, ed) {
  const L = ed.model.level, showAll = ed.tool && ed.tool.kind === 'screen';
  const x0 = Math.max(0, Math.floor(ed.camX / VW)), x1 = Math.min(L.screenCols - 1, Math.floor((ed.camX + VW) / VW));
  const y0 = Math.max(0, Math.floor(ed.camY / VH)), y1 = Math.min(L.screenRows - 1, Math.floor((ed.camY + VH) / VH));
  for (let sy = y0; sy <= y1; sy++) for (let sx = x0; sx <= x1; sx++) {
    const b = L.screenBox(sx, sy), on = L.isScreenOn(sx, sy);
    const w = Math.min(b.w, L.pixelWidth - b.x), h = Math.min(b.h, L.pixelHeight - b.y);
    if (!on) {
      g.fillStyle = '#05070bb0'; g.fillRect(b.x, b.y, w, h);
      if (showAll) label(g, 'SCREEN OFF · CLICK TO SWITCH ON', b.x + w / 2, b.y + h / 2, '#9aa3b5');
    }
    g.strokeStyle = showAll ? '#ffb27a88' : '#ffb27a40'; g.lineWidth = 2; g.setLineDash([]);
    g.strokeRect(b.x + 1, b.y + 1, w - 2, h - 2);
    if (!on) continue;
    if (sx + 1 < L.screenCols && L.isScreenOn(sx + 1, sy)) edgeMark(g, b.x + b.w, b.y, b.x + b.w, b.y + h, L.connectedRight(sx, sy), showAll);
    if (sy + 1 < L.screenRows && L.isScreenOn(sx, sy + 1)) edgeMark(g, b.x, b.y + b.h, b.x + w, b.y + b.h, L.connectedDown(sx, sy), showAll);
  }
}
function edgeMark(g, x0, y0, x1, y1, connected, big) {
  g.lineWidth = connected ? 2 : 4;
  g.strokeStyle = connected ? '#7fe3ff' : '#ff7a1a';
  g.setLineDash(connected ? [10, 8] : []);
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  g.setLineDash([]);
  if (big) label(g, connected ? 'CONNECTED' : 'TRANSITION', (x0 + x1) / 2, (y0 + y1) / 2 - 4, connected ? '#7fe3ff' : '#ff9a4a');
}

function label(g, text, x, y, col) {
  g.font = '700 11px "Chakra Petch",sans-serif'; g.textAlign = 'center';
  g.fillStyle = '#000'; g.fillText(text, x + 1, y + 1);
  g.fillStyle = col; g.fillText(text, x, y);
  g.textAlign = 'left';
}

function drawPreview(g, ed) {
  const h = ed.hover, tool = ed.tool, L = ed.model.level;
  if (!h || !tool) return;
  const c = Math.floor(h.x / T), r = Math.floor(h.y / T);
  const inside = c >= 0 && r >= 0 && c < L.width && r < L.height;
  if (tool.kind === 'screen') {
    const t = ed.model.screenTarget(h.x, h.y);
    if (!t) return;
    g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.setLineDash([]);
    if (t.kind === 'edge') {
      const a = L.screenBox(Math.min(t.a.x, t.b.x), Math.min(t.a.y, t.b.y));
      g.beginPath();
      if (t.a.y === t.b.y) { g.moveTo(a.x + a.w, a.y); g.lineTo(a.x + a.w, a.y + a.h); }
      else { g.moveTo(a.x, a.y + a.h); g.lineTo(a.x + a.w, a.y + a.h); }
      g.stroke();
    } else { const b = L.screenBox(t.s.x, t.s.y); g.strokeRect(b.x + 3, b.y + 3, b.w - 6, b.h - 6); }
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
  } else if (tool.kind === 'screen') {
    const u = size / 44;
    g.fillStyle = '#141b2b'; g.fillRect(4 * u, 10 * u, 17 * u, 24 * u); g.fillRect(23 * u, 10 * u, 17 * u, 24 * u);
    g.strokeStyle = '#ffb27a'; g.lineWidth = 1.5; g.strokeRect(4 * u, 10 * u, 17 * u, 24 * u); g.strokeRect(23 * u, 10 * u, 17 * u, 24 * u);
    g.strokeStyle = '#7fe3ff'; g.lineWidth = 2; g.setLineDash([3, 3]);
    g.beginPath(); g.moveTo(22 * u, 8 * u); g.lineTo(22 * u, 36 * u); g.stroke(); g.setLineDash([]);
  } else if (tool.kind === 'select') {
    g.fillStyle = '#e8ebf1'; g.translate(size * 0.3, size * 0.2); g.scale(size / 40, size / 40);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 24); g.lineTo(7, 18); g.lineTo(12, 28); g.lineTo(16, 26); g.lineTo(11, 16); g.lineTo(19, 16); g.closePath(); g.fill();
  }
  g.restore();
}

