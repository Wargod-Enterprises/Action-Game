import { T } from '../config/constants.js';
import { SOLID, PLATFORM } from './level.js';

// Boxes are { x, y, w, h } in pixels. Moving boxes also carry rx, ry (sub-pixel
// remainders) and drop (frames left falling through platforms).

export function solidBox(level, x, y, w, h) {
  const c0 = Math.floor(x / T), c1 = Math.floor((x + w - 1) / T);
  const r0 = Math.floor(y / T), r1 = Math.floor((y + h - 1) / T);
  for (let r = r0; r <= r1; r++)
    for (let c = c0; c <= c1; c++)
      if (level.tile(c, r) === SOLID) return true;
  return false;
}

// Standing exactly on top of a one-way platform.
export function oneWayUnder(level, b) {
  const bottom = b.y + b.h;
  if (bottom % T !== 0) return false;
  const r = bottom / T, c0 = Math.floor(b.x / T), c1 = Math.floor((b.x + b.w - 1) / T);
  for (let c = c0; c <= c1; c++) if (level.tile(c, r) === PLATFORM) return true;
  return false;
}

export function blocked(level, b, dx, dy) {
  if (solidBox(level, b.x + dx, b.y + dy, b.w, b.h)) return true;
  return dy > 0 && !(b.drop > 0) && oneWayUnder(level, b);
}

// Move one pixel at a time so nothing tunnels through walls. Returns true if stopped.
export function moveX(level, b, amount) {
  b.rx += amount; let m = Math.round(b.rx); b.rx -= m;
  const s = Math.sign(m);
  while (m !== 0) { if (blocked(level, b, s, 0)) { b.rx = 0; return true; } b.x += s; m -= s; }
  return false;
}
export function moveY(level, b, amount) {
  b.ry += amount; let m = Math.round(b.ry); b.ry -= m;
  const s = Math.sign(m);
  while (m !== 0) { if (blocked(level, b, 0, s)) { b.ry = 0; return true; } b.y += s; m -= s; }
  return false;
}
