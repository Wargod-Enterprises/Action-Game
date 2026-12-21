import { VW, VH, T, CAMERA_KEEP_X, CAMERA_KEEP_Y, VIEW_ROWS } from '../config/constants.js';
import { DOOR_W, DOOR_H } from './level.js';

// Mega Man X style camera.
// - Keeps the hero at the horizontal centre, whichever way he faces (no lookahead).
// - Follows at most cfg.cameraSpeed px per frame (5 by default), so it lags a little on
//   dashes and catches up. If the lag would ever take the hero within CAMERA_KEEP_X/Y of the
//   view's edge, it catches up at once (never past where it was heading).
// - No vertical scrolling unless the hero is inside a camera zone. Outside zones the level is
//   a stack of one-view-tall bands (rows 0-33, 34-67, ...) and the camera sits on the hero's
//   band; inside a zone it may scroll anywhere in the zone and is kept inside it.
// - Scroll limits and closed doors are lines the camera's edge does not cross while the hero
//   is on one side of them. Crossing one (or a zone edge) makes the camera scroll over at its
//   normal speed: the Mega Man X "catch up".

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const heroCentre = pl => ({ x: pl.x + pl.w / 2, y: pl.y + pl.h / 2 });

// The smallest zone holding the point, in pixels, or null.
export function zoneAt(level, px, py) {
  let best = null, area = Infinity;
  for (const z of level.zones) {
    const x = z.x * T, y = z.y * T, w = z.w * T, h = z.h * T;
    if (px >= x && px < x + w && py >= y && py < y + h && w * h < area) { best = { x, y, w, h }; area = w * h; }
  }
  return best;
}

// Where the camera may be for a hero centred at (hx, hy). openDoor: a door being passed,
// which no longer limits the camera.
export function cameraBounds(G, hx, hy, openDoor = null) {
  const L = G.level;
  const maxLX = Math.max(0, L.pixelWidth - VW), maxLY = Math.max(0, L.pixelHeight - VH);
  let minX = 0, maxX = maxLX, minY, maxY;
  const z = zoneAt(L, hx, hy);
  if (z) {
    if (z.w >= VW) { minX = Math.max(minX, z.x); maxX = Math.min(maxX, z.x + z.w - VW); }
    else minX = maxX = clamp(z.x + z.w / 2 - VW / 2, 0, maxLX);
    if (z.h >= VH) { minY = z.y; maxY = z.y + z.h - VH; }
    else minY = maxY = z.y + z.h / 2 - VH / 2;
  } else {
    minY = maxY = Math.floor(hy / VH) * VH;   // outside zones: no vertical scrolling
  }
  const vLine = (x, rowTop, rowBottom) => {
    if (hy < rowTop * T || hy >= rowBottom * T) return;
    if (hx < x) maxX = Math.min(maxX, x - VW); else minX = Math.max(minX, x);
  };
  for (const o of L.limits) {
    if (o.dir === 'h') {
      const y = o.y * T;
      if (hx < o.x * T || hx >= (o.x + o.len) * T) continue;
      if (hy < y) maxY = Math.min(maxY, y - VH); else minY = Math.max(minY, y);
    } else vLine(o.x * T, o.y, o.y + o.len);
  }
  // A closed door stops the camera at its middle, so it shows at the edge of the view.
  for (const d of L.doors) if (d !== openDoor) vLine((d.x + DOOR_W / 2) * T, d.y - VIEW_ROWS, d.y + DOOR_H + VIEW_ROWS);
  minX = clamp(minX, 0, maxLX); maxX = clamp(maxX, minX, maxLX);
  minY = clamp(minY, 0, maxLY); maxY = clamp(maxY, minY, maxLY);
  return { minX, maxX, minY, maxY };
}

// Where the camera is heading: the hero centred, inside the bounds.
export function cameraTarget(G, hx, hy, openDoor = null) {
  const b = cameraBounds(G, hx, hy, openDoor);
  return { x: clamp(hx - VW / 2, b.minX, b.maxX), y: clamp(hy - VH / 2, b.minY, b.maxY) };
}

// Puts the camera straight on its target (start, respawn, playing from the editor).
export function snapCamera(G) {
  const c = heroCentre(G.player), t = cameraTarget(G, c.x, c.y);
  G.camX = t.x; G.camY = t.y;
  G.camPlayer = G.player;
}

// Moves v toward to by at most step.
export const approach = (v, to, step) => v + clamp(to - v, -step, step);

export function updateCamera(G) {
  if (G.player !== G.camPlayer) { snapCamera(G); return; }   // new hero (respawn)
  const c = heroCentre(G.player), t = cameraTarget(G, c.x, c.y), sp = G.cfg.cameraSpeed;
  let x = approach(G.camX, t.x, sp), y = approach(G.camY, t.y, sp);
  // Never let the lag lose the hero: catch up at once, but only as far as the target.
  const keep = (cam, target, hero, size, margin) => {
    if (hero - cam < margin) cam = Math.min(cam, Math.max(hero - margin, target));                  // too far left / up
    if (hero - cam > size - margin) cam = Math.max(cam, Math.min(hero - (size - margin), target));  // too far right / down
    return cam;
  };
  x = keep(x, t.x, c.x, VW, CAMERA_KEEP_X);
  y = keep(y, t.y, c.y, VH, CAMERA_KEEP_Y);
  G.camX = x; G.camY = y;
}
