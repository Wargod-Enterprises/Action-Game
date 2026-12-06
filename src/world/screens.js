import { VW, VH, TRANSITION_FRAMES } from '../config/constants.js';
import { createPlayer } from '../player/player.js';

// Mega Man Maker style camera. A level is a grid of screens, each exactly one view.
// - The camera stays centred on the hero, but only shows the hero's screen and any
//   screen connected to it. Side by side screens are connected by default; above and
//   below are not (see Level.screens).
// - Walking into a screen that is on but not connected starts a transition: the action
//   freezes, the camera slides over and the hero is carried just inside the new screen.
// - Screens that are off are walls at the sides and top, and a pit below.

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const centre = pl => ({ x: pl.x + pl.w / 2, y: pl.y + pl.h / 2 });

export function heroScreen(G) {
  const c = centre(G.player);
  return G.level.screenOfPixel(c.x, c.y);
}

// Where the camera goes for a hero centred at (px, py) whose current screen is s.
export function cameraFor(G, s, px, py) {
  const L = G.level;
  const bx = s.x * VW, by = s.y * VH;
  const left = L.connected(s, { x: s.x - 1, y: s.y }) ? bx - VW : bx;
  const right = L.connectedRight(s.x, s.y) ? bx + VW : bx;
  const up = L.connected(s, { x: s.x, y: s.y - 1 }) ? by - VH : by;
  const down = L.connectedDown(s.x, s.y) ? by + VH : by;
  let x = clamp(px - VW / 2, left, right), y = clamp(py - VH / 2, up, down);
  // Showing a corner of a diagonal screen: only if that screen is on; otherwise keep the
  // axis with the smaller offset on this screen.
  if (x !== bx && y !== by && !L.isScreenOn(x < bx ? s.x - 1 : s.x + 1, y < by ? s.y - 1 : s.y + 1)) {
    if (Math.abs(x - bx) < Math.abs(y - by)) x = bx; else y = by;
  }
  return { x: clamp(x, 0, Math.max(0, L.pixelWidth - VW)), y: clamp(y, 0, Math.max(0, L.pixelHeight - VH)) };
}

// Puts the camera straight onto the hero (start, respawn, jumping in from the editor).
export function snapCamera(G) {
  const L = G.level, s = heroScreen(G);
  G.screen = { x: clamp(s.x, 0, L.screenCols - 1), y: clamp(s.y, 0, L.screenRows - 1) };
  const c = centre(G.player), cam = cameraFor(G, G.screen, c.x, c.y);
  G.camX = cam.x; G.camY = cam.y;
  G.transition = null; G.screenPlayer = G.player;
}

// Screens that are off: walls at the sides and top, a pit below.
function keepInside(G) {
  const L = G.level, pl = G.player, s = G.screen, box = L.screenBox(s.x, s.y);
  if (!L.isScreenOn(s.x + 1, s.y) && pl.x + pl.w > box.x + box.w) { pl.x = box.x + box.w - pl.w; pl.vx = 0; pl.rx = 0; }
  if (!L.isScreenOn(s.x - 1, s.y) && pl.x < box.x) { pl.x = box.x; pl.vx = 0; pl.rx = 0; }
  if (!L.isScreenOn(s.x, s.y - 1) && pl.y < box.y) { pl.y = box.y; if (pl.vy < 0) pl.vy = 0; pl.ry = 0; }
  if (!L.isScreenOn(s.x, s.y + 1) && pl.y > box.y + box.h) { G.player = createPlayer(L); snapCamera(G); return false; }
  return true;
}

function startTransition(G, to) {
  const pl = G.player, from = G.screen, box = G.level.screenBox(to.x, to.y);
  const p1 = { x: pl.x, y: pl.y };
  if (to.x > from.x) p1.x = box.x + 8;                     // carried just inside the new screen
  else if (to.x < from.x) p1.x = box.x + box.w - pl.w - 8;
  else if (to.y > from.y) p1.y = box.y + 8;
  else p1.y = box.y + box.h - pl.h - 8;
  const cam1 = cameraFor(G, to, p1.x + pl.w / 2, p1.y + pl.h / 2);
  G.transition = { to, t: 0, n: TRANSITION_FRAMES, cam0: { x: G.camX, y: G.camY }, cam1, p0: { x: pl.x, y: pl.y }, p1 };
}

// One frame of a screen transition. Returns true while it is still running.
export function updateTransition(G) {
  const tr = G.transition, pl = G.player;
  tr.t++;
  const k = tr.t / tr.n;
  G.camX = tr.cam0.x + (tr.cam1.x - tr.cam0.x) * k;
  G.camY = tr.cam0.y + (tr.cam1.y - tr.cam0.y) * k;
  pl.x = Math.round(tr.p0.x + (tr.p1.x - tr.p0.x) * k);
  pl.y = Math.round(tr.p0.y + (tr.p1.y - tr.p0.y) * k);
  pl.rx = 0; pl.ry = 0;
  if (tr.t >= tr.n) { G.screen = tr.to; G.transition = null; return false; }
  return true;
}

// After the hero moves: walls and pits at screens that are off, moving between
// screens, and the camera.
export function updateScreens(G) {
  if (G.player !== G.screenPlayer) { snapCamera(G); return; }   // respawned
  if (!keepInside(G)) return;
  const L = G.level, cur = G.screen, s = heroScreen(G);
  if (s.x !== cur.x || s.y !== cur.y) {
    const edge = Math.abs(s.x - cur.x) + Math.abs(s.y - cur.y) === 1;
    if (edge && L.connected(cur, s)) G.screen = s;
    else if (edge && L.isScreenOn(s.x, s.y)) { startTransition(G, s); return; }
    else if (!edge && L.isScreenOn(s.x, s.y)) G.screen = s;
  }
  const c = centre(G.player), cam = cameraFor(G, G.screen, c.x, c.y);
  G.camX = cam.x; G.camY = cam.y;
}
