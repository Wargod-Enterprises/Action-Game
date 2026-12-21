import { DOOR_OPEN_FRAMES, DOOR_SCROLL, DOOR_WALK } from '../config/constants.js';
import { overlap } from '../core/math.js';
import { cameraTarget, approach } from './camera.js';

// Boss-style doors, Mega Man X style. A closed door is solid. Walking into it (holding or
// moving toward it) starts the door sequence, during which the rest of the game waits:
//   open   the shutter rises (DOOR_OPEN_FRAMES)
//   pass   the hero walks through at DOOR_WALK while the camera scrolls at DOOR_SCROLL to
//          its place on the far side
//   close  the shutter drops behind him (DOOR_OPEN_FRAMES)

// Sets up the doors of a game: all closed, so their tiles are solid.
export function setupDoors(G) {
  const L = G.level;
  G.doors = L.doors.map(o => ({ o, box: L.doorBox(o), open: 0 }));
  G.doorSeq = null;
  if (!G.doors.length) { L.blockers = null; return; }
  L.blockers = new Set();
  for (const d of G.doors) for (const i of L.doorCells(d.o)) L.blockers.add(i);
}

// After the hero moves: did he walk into a closed door?
export function checkDoors(G) {
  const pl = G.player;
  if (!G.doors.length || !['normal', 'dash', 'airdash'].includes(pl.st)) return false;
  const h = G.input.dirH();
  for (const d of G.doors) {
    const b = d.box, dir = pl.x + pl.w / 2 < b.x + b.w / 2 ? 1 : -1;
    const touch = overlap({ x: pl.x - 1, y: pl.y, w: pl.w + 2, h: pl.h }, b);
    if (touch && (h === dir || Math.sign(pl.vx) === dir)) {
      G.doorSeq = { d, dir, phase: 'open', t: 0 };
      return true;
    }
  }
  return false;
}

// One frame of the door sequence. Returns false once it is over.
export function updateDoorSequence(G) {
  const q = G.doorSeq, d = q.d, pl = G.player, L = G.level;
  q.t++;
  if (q.phase === 'open') {
    d.open = Math.min(1, q.t / DOOR_OPEN_FRAMES);
    if (q.t >= DOOR_OPEN_FRAMES) {
      for (const i of L.doorCells(d.o)) L.blockers.delete(i);
      const tx = q.dir > 0 ? d.box.x + d.box.w + 4 : d.box.x - pl.w - 4;
      q.heroX = tx;
      // Where the camera settles on the far side: the closed door at the edge of the view.
      q.cam = cameraTarget(G, tx + pl.w / 2, pl.y + pl.h / 2);
      q.phase = 'pass'; q.t = 0;
    }
  } else if (q.phase === 'pass') {
    pl.x = approach(pl.x, q.heroX, DOOR_WALK);
    pl.vx = pl.x === q.heroX ? 0 : DOOR_WALK * q.dir; pl.vy = 0; pl.rx = 0; pl.ry = 0;
    pl.face = q.dir;
    G.camX = approach(G.camX, q.cam.x, DOOR_SCROLL);
    G.camY = approach(G.camY, q.cam.y, DOOR_SCROLL);
    if (pl.x === q.heroX && G.camX === q.cam.x && G.camY === q.cam.y) { pl.x = Math.round(pl.x); q.phase = 'close'; q.t = 0; }
  } else {
    d.open = Math.max(0, 1 - q.t / DOOR_OPEN_FRAMES);
    if (q.t >= DOOR_OPEN_FRAMES) {
      for (const i of L.doorCells(d.o)) L.blockers.add(i);
      pl.vx = 0;
      G.doorSeq = null;
      return false;
    }
  }
  return true;
}
