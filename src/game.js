import { VW, VH } from './config/constants.js';
import { Input } from './input/input.js';
import { makeRng } from './core/rng.js';
import { createPlayer, pcx } from './player/player.js';
import { updatePlayer } from './player/movement.js';
import { updateParticles } from './effects/particles.js';

// One running game: settings, level, hero and effects. Everything the update touches
// lives here (no globals), so tests can run several games side by side.
export function createGame({ level, cfg, fxSeed = 1 }) {
  const G = {
    cfg, level,
    input: new Input(),
    frame: 0, hitstop: 0, camX: 0, camY: 0,
    player: null, hook: null, enemies: [], shots: [], menu: null,
    fx: { parts: [], pops: [], rng: makeRng(fxSeed) },
  };
  resetRoom(G);
  return G;
}

export function resetRoom(G) {
  G.player = createPlayer(G.level);
  G.hook = null; G.enemies = []; G.shots = [];
  G.fx.parts = []; G.fx.pops = [];
  G.hitstop = 0; G.menu = null;
}

// One update (1/60 second). `state` is this frame's buttons from readDevices().
// Same order as the prototype: input, hit pause, weapons menu, hero, grapple, enemies, shots.
export function update(G, state) {
  G.frame++;
  G.input.begin(state);
  if (G.hitstop > 0) { G.hitstop--; return; }   // input stays "pressed" until the freeze ends
  // Step 4 adds weapon switching and the paused weapon menu here.
  updatePlayer(G);
  // Step 3 adds the grapple, step 5 the enemies, step 4 the shots.
  updateParticles(G);
  const pl = G.player;
  G.camX = Math.max(0, Math.min(G.level.pixelWidth - VW, pcx(pl) - VW / 2 + pl.face * 60));
  // Levels taller than the view scroll up and down too (the test room is exactly one view tall).
  G.camY = Math.max(0, Math.min(G.level.pixelHeight - VH, pl.y + pl.h / 2 - VH / 2));
  G.input.end();
}
