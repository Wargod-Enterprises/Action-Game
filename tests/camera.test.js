// Mega Man X style camera: centred hero, max scroll speed, vertical scrolling only in zones,
// scroll limits and doors.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Level, SOLID, DOOR_W, DOOR_H } from '../src/world/level.js';
import { createGame } from '../src/game.js';
import { DEFAULTS } from '../src/config/tuning.js';
import { T, VW, VH, CAMERA_KEEP_X, DOOR_OPEN_FRAMES } from '../src/config/constants.js';
import { step, newGame } from './harness.js';

const game = (L, cfg) => createGame({ level: L, cfg: Object.assign({}, DEFAULTS, cfg || {}) });
// A wide level with a floor; `rows` tall (34 = one view).
function wide(cols = 240, rows = 34) {
  const L = new Level(cols, rows);
  L.fill(0, rows - 2, cols, 2, SOLID);
  L.start = { x: 40, y: rows - 3 };
  return L;
}
const heroCx = G => G.player.x + G.player.w / 2;

test('the camera keeps the hero at the horizontal centre whichever way he faces', () => {
  const G = game(wide());
  step(G, 'r', 120);
  assert.equal(G.camX, heroCx(G) - VW / 2);
  step(G, 'l', 120);
  assert.equal(G.player.face, -1);
  assert.equal(G.camX, heroCx(G) - VW / 2, 'no lookahead either way');
});

test('the camera scrolls at most 5 px per frame: it lags on a dash and then catches up', () => {
  const G = game(wide());
  step(G, '', 5);
  let maxStep = 0, maxLag = 0, last = G.camX;
  for (let i = 0; i < 22; i++) {
    step(G, 'b r');
    maxStep = Math.max(maxStep, Math.abs(G.camX - last)); last = G.camX;
    maxLag = Math.max(maxLag, heroCx(G) - VW / 2 - G.camX);
  }
  assert.ok(maxStep <= 5 + 1e-9, `scrolled ${maxStep} in a frame`);
  assert.ok(maxLag > 0, 'lags behind the 5.2 dash');
  step(G, '', 30);
  assert.equal(G.camX, heroCx(G) - VW / 2, 'caught up');
});

test('the camera speed comes from the tuning board', () => {
  const G = game(wide(), { cameraSpeed: 2 });
  step(G, '', 5);
  const x0 = G.camX;
  step(G, 'b r', 10);
  assert.ok(G.camX - x0 <= 20 + 1e-9);
});

test('the lag never lets the hero get close to the edge of the view', () => {
  const G = game(wide(400), { cameraSpeed: 1 });
  for (let i = 0; i < 300; i++) {
    step(G, i % 24 < 22 ? 'b r' : 'r');
    const onScreen = heroCx(G) - G.camX;
    assert.ok(onScreen <= VW - CAMERA_KEEP_X + 1e-9, `hero ${onScreen} px into the view`);
  }
});

test("no vertical scrolling outside zones: the camera sits on the hero's band", () => {
  const L = wide(120, 68);              // two bands tall, floor at the bottom
  L.fill(0, 30, 120, 2, SOLID);          // a floor in the top band too
  L.start = { x: 20, y: 29 };
  const G = game(L);
  step(G, 'a', 20);
  assert.equal(G.camY, 0, 'jumping does not scroll');
  L.fill(30, 30, 10, 2, 0);              // a hole down to the lower band
  G.player.x = 32 * T;
  for (let i = 0; i < 200; i++) step(G, '');
  assert.equal(G.camY, VH, 'moved to the lower band');
});

test('inside a camera zone the camera scrolls up and down, kept inside the zone', () => {
  const L = wide(120, 102);              // three bands tall
  L.objects.push({ type: 'zone', x: 0, y: 0, w: 120, h: 102 });
  L.start = { x: 20, y: 99 };
  const G = game(L);
  assert.equal(G.camY, 102 * T - VH, 'at the bottom of the zone');
  // Climb a tall wall: the camera follows upward.
  L.fill(24, 10, 2, 90, SOLID);
  G.player.x = 24 * T - G.player.w; step(G, '', 2);
  for (let i = 0; i < 400; i++) step(G, 'r u');
  assert.ok(G.camY < 102 * T - VH - 100, 'scrolled up with the hero');
  assert.ok(G.camY >= 0);
});

test('a sideways scroll limit stops the camera; crossing it, the camera catches up', () => {
  const L = wide();
  L.objects.push({ type: 'limit', dir: 'v', x: 100, y: 0, len: 34 });
  const G = game(L);
  for (let i = 0; i < 600 && heroCx(G) < 100 * T - 30; i++) step(G, 'r');
  assert.equal(G.camX, 100 * T - VW, 'right edge of the view stops at the line');
  for (let i = 0; i < 30; i++) step(G, 'r');
  assert.ok(heroCx(G) > 100 * T);
  assert.ok(G.camX > 100 * T - VW && G.camX <= 100 * T, 'scrolling over to the far side');
  for (let i = 0; i < 200; i++) step(G, '');
  assert.equal(G.camX, Math.max(100 * T, heroCx(G) - VW / 2));
});

test('a door is solid until walked into, then opens, the camera scrolls through and it closes', () => {
  const L = wide();
  L.objects.push({ type: 'door', x: 100, y: 34 - 2 - DOOR_H });
  const G = game(L);
  const doorX = 100 * T;
  for (let i = 0; i < 700 && !G.doorSeq; i++) step(G, 'r');
  assert.ok(G.doorSeq, 'walking into the door starts it');
  assert.ok(G.player.x + G.player.w <= doorX, 'the closed door held the hero back');
  assert.equal(G.camX, doorX + DOOR_W * T / 2 - VW, 'the camera stopped with the door at the edge');
  let frames = 0;
  while (G.doorSeq && frames < 1000) { step(G, ''); frames++; }
  assert.equal(G.doorSeq, null);
  assert.ok(G.player.x >= doorX + DOOR_W * T, 'the hero is through');
  assert.equal(G.camX, doorX + DOOR_W * T / 2, 'the camera settled with the door at the left edge');
  assert.ok(frames > 2 * DOOR_OPEN_FRAMES);
  // The door is closed again: walking back left is blocked by it until it opens again.
  for (let i = 0; i < 30 && !G.doorSeq; i++) step(G, 'l');
  assert.ok(G.doorSeq, 'it opens again from the other side');
});

test('the test room has no camera objects: horizontal follow only', () => {
  const G = newGame();
  G.player.x = 76 * 16; step(G, '', 60);   // open floor
  step(G, 'r', 100);
  assert.equal(G.camY, 0);
  assert.equal(G.camX, heroCx(G) - VW / 2);
});
