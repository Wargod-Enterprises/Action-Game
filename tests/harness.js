// Runs the new build with scripted button presses, frame by frame.
import { readFileSync } from 'node:fs';
import { Level } from '../src/world/level.js';
import { DEFAULTS } from '../src/config/tuning.js';
import { createGame, update } from '../src/game.js';
import { emptyState } from '../src/input/devices.js';
import { T } from '../src/config/constants.js';

export function loadLevel(name = 'test-room') {
  return Level.fromJSON(JSON.parse(readFileSync(new URL(`../levels/${name}.json`, import.meta.url), 'utf8')));
}

// The game clock runs at exactly 60 frames a second, like the prototype's in the parity tests.
export const frameClock = G => () => G.frame * 1000 / 60;
export function newGame(opts = {}) {
  const box = {};
  const G = createGame({ level: opts.level || loadLevel(), cfg: Object.assign({}, DEFAULTS, opts.cfg || {}), clock: () => box.G ? box.G.frame * 1000 / 60 : 0, rng: opts.rng });
  if (opts.enemies === false) G.enemies = [];
  box.G = G;
  return G;
}

// buttons: a string or array of held buttons, e.g. 'r a' or ['r', 'a'].
export function stateOf(buttons) {
  const s = emptyState();
  const list = Array.isArray(buttons) ? buttons : String(buttons || '').split(/\s+/).filter(Boolean);
  for (const b of list) s[b] = true;
  return s;
}

export function step(G, buttons, frames = 1) {
  for (let i = 0; i < frames; i++) update(G, stateOf(buttons));
  return G.player;
}

// Puts a body's feet on the bottom of tile (tx, ty).
export function placeAt(pl, tx, ty) { pl.x = tx * T; pl.y = (ty + 1) * T - pl.h; pl.vx = 0; pl.vy = 0; pl.rx = 0; pl.ry = 0; }
