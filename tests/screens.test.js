// Mega Man Maker style camera: screens, connections, transitions, walls and pits.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Level, SOLID } from '../src/world/level.js';
import { createGame } from '../src/game.js';
import { DEFAULTS } from '../src/config/tuning.js';
import { T, VW, VH, SCREEN_COLS as SC, SCREEN_ROWS as SR, TRANSITION_FRAMES } from '../src/config/constants.js';
import { step, newGame } from './harness.js';

// cols x rows screens with a floor at the bottom of each screen row.
function screensLevel(cols, rows, screens) {
  const L = new Level(cols * SC, rows * SR);
  for (let r = 0; r < rows; r++) L.fill(0, (r + 1) * SR - 2, cols * SC, 2, SOLID);
  L.start = { x: 5, y: SR - 3 };
  L.screens = screens;
  return L;
}
const game = L => createGame({ level: L, cfg: Object.assign({}, DEFAULTS) });

test('the camera stays centred on the hero (no lead)', () => {
  const G = newGame();
  step(G, '', 2);
  G.player.x = 1200; step(G, 'r', 1); step(G, '', 1);
  assert.equal(G.camX, G.player.x + G.player.w / 2 - VW / 2);
});

test('connected screens side by side scroll smoothly, no transition', () => {
  const G = game(screensLevel(2, 1, [{ x: 0, y: 0 }, { x: 1, y: 0 }]));
  step(G, '', 2);
  let maxCam = 0;
  for (let i = 0; i < 900 && G.player.x < VW + 600; i++) { step(G, 'r'); assert.equal(G.transition, null); maxCam = Math.max(maxCam, G.camX); }
  assert.deepEqual(G.screen, { x: 1, y: 0 });
  assert.equal(G.camX, VW, 'camera ends on the second screen');
});

test('the camera never shows past an unconnected edge', () => {
  const G = game(screensLevel(2, 1, [{ x: 0, y: 0, right: false }, { x: 1, y: 0 }]));
  step(G, '', 2);
  for (let i = 0; i < 600 && !G.transition; i++) { step(G, 'r'); if (!G.transition) assert.equal(G.camX, 0); }
  assert.ok(G.transition, 'walking across the edge starts a transition');
});

test('a transition freezes the action, slides the camera and carries the hero in', () => {
  const G = game(screensLevel(2, 1, [{ x: 0, y: 0, right: false }, { x: 1, y: 0 }]));
  step(G, '', 2);
  while (!G.transition) step(G, 'r');
  const vy = G.player.vy, cams = [];
  for (let i = 0; i < TRANSITION_FRAMES; i++) { step(G, 'a'); cams.push(G.camX); }
  assert.equal(G.transition, null);
  assert.equal(G.player.vy, vy, 'no gravity or jumping during the slide');
  assert.ok(cams.every((c, i) => i === 0 || c >= cams[i - 1]), 'camera slides one way');
  assert.equal(G.camX, VW);
  assert.equal(G.player.x, VW + 8, 'hero just inside the new screen');
  assert.deepEqual(G.screen, { x: 1, y: 0 });
  step(G, 'l', 3);
  assert.equal(G.camX, VW, 'cannot scroll back to show the old screen');
  for (let i = 0; i < 60 && !G.transition; i++) step(G, 'l');
  assert.equal(G.transition?.to.x, 0, 'walking back across the edge transitions back');
});

test('above and below are not connected by default: falling in starts a transition', () => {
  const L = screensLevel(1, 2, [{ x: 0, y: 0 }, { x: 0, y: 1 }]);
  L.fill(10, SR - 2, 6, 2, 0);   // a hole in the top floor
  L.start = { x: 11, y: SR - 3 };
  const G = game(L);
  let started = false;
  for (let i = 0; i < 120 && !started; i++) { step(G, ''); started = !!G.transition; }
  assert.ok(started);
  assert.equal(G.transition.to.y, 1);
});

test('connected down: the camera follows the fall smoothly', () => {
  const L = screensLevel(1, 2, [{ x: 0, y: 0, down: true }, { x: 0, y: 1 }]);
  L.fill(10, SR - 2, 6, 2, 0);
  L.start = { x: 11, y: SR - 3 };
  const G = game(L);
  for (let i = 0; i < 200; i++) { step(G, ''); assert.equal(G.transition, null); }
  assert.deepEqual(G.screen, { x: 0, y: 1 });
  assert.equal(G.camY, VH);
});

test('screens that are off are walls at the side', () => {
  const G = game(screensLevel(2, 1, [{ x: 0, y: 0 }]));
  step(G, 'r', 600);
  assert.equal(G.player.x + G.player.w, VW, 'stopped at the edge of the screen');
  assert.equal(G.camX, 0);
});

test('a screen that is off below is a pit: the hero starts again', () => {
  const L = screensLevel(1, 2, [{ x: 0, y: 0 }]);
  L.fill(10, SR - 2, 6, 2, 0);
  L.start = { x: 11, y: SR - 3 };
  const G = game(L);
  const first = G.player;
  step(G, '', 120);
  assert.notEqual(G.player, first, 'a new hero at the start');
  assert.deepEqual(G.screen, { x: 0, y: 0 });
});

test('levels without a screen list: every screen on and connected (the test room)', () => {
  const G = newGame();
  assert.equal(G.level.screens, null);
  assert.equal(G.level.screenCols, 3);
  assert.ok(G.level.connectedRight(0, 0) && G.level.connectedRight(1, 0));
  step(G, 'r', 900);
  assert.equal(G.transition, null);
});

test('screens are saved in the level file', () => {
  const L = screensLevel(2, 1, [{ x: 0, y: 0, right: false }, { x: 1, y: 0, down: true }]);
  const back = Level.fromJSON(JSON.parse(L.toText()));
  assert.deepEqual(back.screens, L.screens);
  assert.ok(L.toText().includes('"screens": [\n    {"x":0,"y":0,"right":false}'));
});
