// Grapple rules from playtesting, checked on their own (not just against the prototype).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, step, placeAt, stateOf } from './harness.js';
import { update } from '../src/game.js';
import { T } from '../src/config/constants.js';

function at(tx, ty, cfg) { const G = newGame({ cfg }); placeAt(G.player, tx, ty); step(G, '', 3); return G; }
const dist = (G) => Math.hypot(G.hook.x - (G.player.x + G.player.w / 2), G.hook.y - (G.player.y + G.player.h / 2));

test('the hook only flies while RT is held, and comes back when it is let go', () => {
  const G = at(80, 29);
  step(G, 'rt', 4);
  assert.equal(G.hook.st, 'out');
  const d = G.hook.d;
  step(G, '', 1);
  assert.equal(G.hook.st, 'back');
  assert.ok(G.hook.d === d);
  step(G, '', 30);
  assert.equal(G.hook, null);
});

test('the hook reaches at most the grapple range (230 px)', () => {
  const G = at(80, 29);
  let far = 0;
  for (let i = 0; i < 40 && G.hook?.st !== 'back'; i++) { step(G, 'rt'); if (G.hook) far = Math.max(far, G.hook.d); }
  assert.equal(G.hook.st, 'back');
  assert.ok(far >= 230 && far < 230 + 15);
});

test('it sticks to walls; letting go within 14 frames of hooking pulls you in', () => {
  const G = at(24, 29);   // the climbing block is to the left
  step(G, 'l rt', 1);
  for (let i = 0; i < 20 && G.hook?.st !== 'att'; i++) step(G, 'rt');
  assert.equal(G.hook.st, 'att'); assert.equal(G.hook.surf, true);
  step(G, '', 1);
  assert.equal(G.player.st, 'pullin');
});

test('keep holding RT after it hooks to swing; Jump off is a full jump', () => {
  const G = at(51, 15);   // on the tunnel block, under the grapple point at (52, 9)
  step(G, 'u rt', 30);
  assert.equal(G.player.st, 'swing');
  assert.equal(G.hook.surf, false, 'caught a round grapple point');
  step(G, 'rt a', 1);
  assert.equal(G.player.st, 'normal');
  assert.ok(G.player.vy <= -G.cfg.jumpPower);
  assert.equal(G.hook, null);
});

test('while swinging, Up shortens the rope and Down lengthens it', () => {
  const G = at(51, 15);
  step(G, 'u rt', 12);
  const len = G.hook.len;
  step(G, 'u rt', 5); assert.ok(G.hook.len < len);
  const l2 = G.hook.len;
  step(G, 'd rt', 5); assert.ok(G.hook.len > l2);
});

test('it sticks to drop-through platforms from below', () => {
  const G = at(88, 29);
  for (let i = 0; i < 20 && G.hook?.st !== 'att'; i++) step(G, 'u rt');
  assert.equal(G.hook.st, 'att');
  assert.equal(G.hook.top, 18 * T, 'the platform at row 18');
});

test('with "grapple any surface" off, only grapple points catch it', () => {
  const G = at(24, 29, { grappleAny: false });
  for (let i = 0; i < 20; i++) step(G, 'l rt');
  assert.notEqual(G.hook?.st, 'att');
});

test('the aim can still change until the hook has flown 60 px', () => {
  const G = at(80, 29);
  step(G, 'r rt', 1);
  step(G, 'u r rt', 1);
  assert.ok(G.hook.vy < 0, 're-aimed upward');
  step(G, 'u r rt', 4);
  const v = [G.hook.vx, G.hook.vy];
  step(G, 'l rt', 1);
  assert.deepEqual([G.hook.vx, G.hook.vy], v, 'too late to change it now');
});

test('the stick aims at any angle', () => {
  const G = at(80, 29);
  // 30 degrees up from forward: an angle the d-pad cannot make.
  const st = Object.assign(stateOf('rt'), { ax: Math.cos(-Math.PI / 6), ay: Math.sin(-Math.PI / 6) });
  update(G, st);
  assert.ok(Math.abs(Math.atan2(G.hook.vy, G.hook.vx) + Math.PI / 6) < 1e-9);
});

test('no throwing while sliding or crawling, or with the grapple switched off', () => {
  let G = at(40, 29);
  step(G, 'd', 2); step(G, 'd b', 1); step(G, 'd rt', 1);
  assert.equal(G.player.st, 'slide'); assert.equal(G.hook, null);
  G = at(80, 29, { grapple: false });
  step(G, 'rt', 3);
  assert.equal(G.hook, null);
});

test('arriving at a wall while holding toward it: the hero stays on the wall', () => {
  const G = at(27, 29);   // far enough that the hook catches the block's wall high up
  for (let i = 0; i < 20 && G.hook?.st !== 'att'; i++) step(G, 'l u rt');   // (plain Left would re-aim it)
  step(G, 'l', 1);   // let go: pull in
  for (let i = 0; i < 60 && G.player.st === 'pullin'; i++) step(G, 'l');
  assert.equal(G.player.st, 'climb');
});
