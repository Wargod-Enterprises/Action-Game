import { Input } from './input/input.js';
import { makeRng } from './core/rng.js';
import { createPlayer } from './player/player.js';
import { updatePlayer } from './player/movement.js';
import { updateParticles } from './effects/particles.js';
import { snapCamera, updateScreens, updateTransition } from './world/screens.js';

// One running game: settings, level, hero and effects. Everything the update touches
// lives here (no globals), so tests can run several games side by side.
export function createGame({ level, cfg, fxSeed = 1 }) {
  const G = {
    cfg, level,
    input: new Input(),
    frame: 0, hitstop: 0, camX: 0, camY: 0, screen: { x: 0, y: 0 }, transition: null, screenPlayer: null,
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
  snapCamera(G);
}

// One update (1/60 second). `state` is this frame's buttons from readDevices().
// Same order as the prototype: input, hit pause, weapons menu, hero, grapple, enemies, shots.
export function update(G, state) {
  G.frame++;
  G.input.begin(state);
  if (G.hitstop > 0) { G.hitstop--; return; }   // input stays "pressed" until the freeze ends
  // During a screen transition the action is frozen while the camera slides over.
  if (G.transition) { updateTransition(G); updateParticles(G); G.input.end(); return; }
  // Step 4 adds weapon switching and the paused weapon menu here.
  updatePlayer(G);
  // Step 3 adds the grapple, step 5 the enemies, step 4 the shots.
  updateParticles(G);
  // Screens and the camera, Mega Man Maker style (the prototype's camera followed the
  // hero with a 60 px lead in the facing direction; this one stays centred).
  updateScreens(G);
  G.input.end();
}
