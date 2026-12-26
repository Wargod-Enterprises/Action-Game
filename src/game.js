import { Input } from './input/input.js';
import { makeRng } from './core/rng.js';
import { createPlayer } from './player/player.js';
import { updatePlayer } from './player/movement.js';
import { updateHook } from './player/grapple.js';
import { weaponSwitch, menuInput } from './combat/weapons.js';
import { updateShots } from './combat/shots.js';
import { makeEnemy, updateEnemies } from './enemies/enemies.js';
import { updateParticles } from './effects/particles.js';
import { snapCamera, updateCamera } from './world/camera.js';
import { setupDoors, checkDoors, updateDoorSequence } from './world/doors.js';

// One running game: settings, level, hero and effects. Everything the update touches
// lives here (no globals), so tests can run several games side by side.
// clock: milliseconds, for the LB/RB tap-or-hold time (tests pass a frame-based one).
// rng: the game's random numbers (enemy timing); effects have their own (fxSeed).
export function createGame({ level, cfg, fxSeed = 1, clock = () => performance.now(), rng = null }) {
  const G = {
    cfg, level, clock, holdStart: { lb: -1, rb: -1 },
    rng: rng || makeRng((fxSeed * 7919 + 13) >>> 0),
    input: new Input(),
    frame: 0, hitstop: 0, camX: 0, camY: 0, camPlayer: null, doors: [], doorSeq: null,
    player: null, hook: null, enemies: [], shots: [], menu: null,
    fx: { parts: [], pops: [], rng: makeRng(fxSeed) },
  };
  resetRoom(G);
  return G;
}

export function resetRoom(G) {
  G.player = createPlayer(G.level);
  G.hook = null; G.shots = [];
  G.enemies = G.level.enemies.map(o => makeEnemy(G, o, G.level));
  G.hookPoints = G.level.hooks;   // grapple points, in pixels
  G.fx.parts = []; G.fx.pops = [];
  G.hitstop = 0; G.menu = null;
  setupDoors(G);
  snapCamera(G);
}

// One update (1/60 second). `state` is this frame's buttons from readDevices().
// Same order as the prototype: input, hit pause, weapons menu, hero, grapple, enemies, shots.
// (Doors, which the prototype doesn't have, wait while one is being passed.)
export function update(G, state) {
  G.frame++;
  G.input.begin(state);
  if (G.hitstop > 0) { G.hitstop--; return; }   // input stays "pressed" until the freeze ends
  // Passing through a door: the rest of the game waits while it opens, the hero walks
  // through with the camera scrolling, and it closes.
  if (G.doorSeq) { updateDoorSequence(G); updateParticles(G); G.input.end(); return; }
  weaponSwitch(G);
  if (G.menu) { menuInput(G); G.input.end(); return; }   // the weapon menu pauses the game
  updatePlayer(G);
  updateHook(G);
  updateEnemies(G);
  updateShots(G);
  checkDoors(G);
  updateParticles(G);
  // Camera, Mega Man X style (the prototype's camera snapped to the hero with a 60 px
  // lead in the facing direction; this one stays centred and follows at a max speed).
  if (!G.doorSeq) updateCamera(G);
  G.input.end();
}
