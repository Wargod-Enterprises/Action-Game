// Movement rules from playtesting, checked on their own (not just against the prototype).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, step, placeAt } from './harness.js';
import { STAND_H, CROUCH_H, LOW_H } from '../src/config/constants.js';

function onFloor(tx = 80) { const G = newGame(); placeAt(G.player, tx, 29); step(G, '', 2); return G; }

test('turning around moves the hero only 1 pixel on the turning frame', () => {
  const G = onFloor();
  const x0 = G.player.x;
  step(G, 'l');
  assert.equal(G.player.face, -1);
  assert.equal(G.player.x, x0 - 1);
});

test('the dash lasts while B is held and stops when it is let go', () => {
  const G = onFloor();
  step(G, 'b', 5);
  assert.equal(G.player.st, 'dash');
  step(G, '');
  assert.equal(G.player.st, 'normal');
});

test('the dash ends after the dash length even if B is held', () => {
  const G = onFloor();
  const x0 = G.player.x;
  step(G, 'b', 40);
  assert.equal(G.player.st, 'normal');
  assert.ok(G.player.x - x0 < 22 * 5.2 + 3 * 2.6, 'about 22 frames of dash speed, then a few of running');
});

test('a dash press is not buffered: B pressed in the air does not dash on landing', () => {
  const G = onFloor();
  G.cfg.airDash = false;
  step(G, 'a', 1); step(G, '', 8);
  step(G, 'b', 1);                                  // pressed in the air
  for (let i = 0; i < 60 && !G.player.onG; i++) step(G, 'b');
  step(G, 'b', 3);
  assert.notEqual(G.player.st, 'dash');
});

test('running off a ledge mid-dash keeps dash speed in the air', () => {
  const G = newGame();
  placeAt(G.player, 100, 29);   // the floor ends at the grapple pit (tile 102)
  step(G, '', 2);
  for (let i = 0; i < 22 && (G.player.st === 'dash' || i === 0); i++) step(G, 'b r');
  assert.equal(G.player.onG, false, 'left the ledge during the dash');
  step(G, 'r', 2);
  assert.equal(G.player.vx, G.cfg.dashSpeed);
});

test('holding B and pressing Jump from standing is a dash jump', () => {
  const G = onFloor();
  step(G, 'r', 3); step(G, 'r a', 1); step(G, 'r b', 1); step(G, 'r b a', 3);
  assert.equal(G.player.onG, false);
  assert.equal(G.player.vx, G.cfg.dashSpeed);
});

// Fixed 12/06/2026 (the prototype left the ground a frame late and lost dash speed).
test('jumping out of a ground dash keeps dash speed in the air, from the first frame', () => {
  const G = onFloor();
  step(G, 'b r', 5);
  const y0 = G.player.y;
  step(G, 'b r a');
  assert.ok(G.player.y < y0, 'leaves the ground on the frame Jump is pressed');
  assert.equal(G.player.vx, G.cfg.dashSpeed);
  for (let i = 0; i < 20; i++) {
    step(G, 'r a');
    assert.equal(G.player.onG, false);
    assert.equal(G.player.vx, G.cfg.dashSpeed, `frame ${i + 2} of the dash jump`);
  }
});

test('a dash jump from a dash with B let go still keeps dash speed', () => {
  const G = onFloor();
  step(G, 'b r', 5); step(G, 'b r a'); step(G, 'r a', 5);
  assert.equal(G.player.vx, G.cfg.dashSpeed);
});

test('double jump works once per air time', () => {
  const G = onFloor();
  step(G, 'a', 10); step(G, '', 2);
  step(G, 'a'); assert.equal(G.player.dj, false);
  const vy = G.player.vy;
  step(G, '', 2); step(G, 'a');
  assert.ok(G.player.vy > vy, 'no third jump');
});

test('the air dash goes the held direction at dash speed', () => {
  const G = onFloor();
  step(G, 'a', 6); step(G, '', 1);
  step(G, 'u r b', 2);
  assert.equal(G.player.st, 'airdash');
  assert.ok(Math.abs(Math.hypot(G.player.vx, G.player.vy) - G.cfg.dashSpeed) < 1e-9);
  assert.ok(G.player.vy < 0 && G.player.vx > 0);
});

test('double-tap Up dashes straight up from standing', () => {
  const G = onFloor();
  step(G, 'u'); step(G, ''); step(G, 'u');
  assert.equal(G.player.st, 'airdash');
  assert.equal(G.player.ady, -1);
});

test('a wall kick fires instantly while holding Up and toward the wall', () => {
  const G = newGame();
  placeAt(G.player, 34, 29);   // right wall of the shaft's left column is at tile 30; the right column at 36
  step(G, 'r', 2); step(G, 'r a', 12);
  for (let i = 0; i < 40 && !G.player.wall; i++) step(G, 'r');
  assert.equal(G.player.wall, 1);
  step(G, 'r u');   // let go of Jump so the next press counts
  step(G, 'r u a');
  assert.equal(G.player.face, -1, 'kicked away from the wall');
  assert.ok(G.player.vy < 0 && G.player.kick > 0);
  step(G, 'r u', 5);
  assert.notEqual(G.player.st, 'climb', 'climbing never catches you while rising from a kick');
});

test('crouch, slide and crawl heights', () => {
  const G = onFloor(40);
  step(G, 'd', 2); assert.equal(G.player.h, CROUCH_H);
  step(G, 'd b'); assert.equal(G.player.st, 'slide'); assert.equal(G.player.h, LOW_H);
  step(G, 'd', 40); assert.equal(G.player.st, 'crawl', 'slid into the low tunnel');
  step(G, '', 1); assert.equal(G.player.h, LOW_H, 'stays low under the ceiling');
});

test('ceiling hang keeps the grip for 7 frames after switching from Up to Down', () => {
  const G = newGame();
  placeAt(G.player, 8, 29);
  step(G, 'a u', 25);
  assert.equal(G.player.st, 'hang');
  step(G, 'd', 6); assert.equal(G.player.st, 'hang');
  step(G, 'd', 2); assert.equal(G.player.st, 'normal');
});

test('the hero stands back up when there is room', () => {
  const G = onFloor();
  step(G, 'd', 3); step(G, '', 1);
  assert.equal(G.player.h, STAND_H);
});
