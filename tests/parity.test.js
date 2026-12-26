// The new build must match the prototype (with the fixes David agreed to, listed in
// tests/prototype.js) exactly: same level, and the hero in the same
// place, state and speed on every frame for the same button presses.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadPrototype } from './prototype.js';
import { newGame, loadLevel, stateOf, placeAt } from './harness.js';
import { update } from '../src/game.js';
import { makeRng } from '../src/core/rng.js';
import { BUTTONS } from '../src/input/devices.js';
import { T } from '../src/config/constants.js';

test('level file matches the prototype map, grapple points and signs', () => {
  const P = loadPrototype(), L = loadLevel();
  assert.equal(L.map.length, P.map.length);
  assert.deepEqual([...L.map], [...P.map]);
  const plain = v => JSON.parse(JSON.stringify(v));   // the prototype's arrays live in another sandbox
  assert.deepEqual(L.hooks, plain(P.hooks));
  assert.deepEqual(L.signs, plain(P.signs));
});

test('level file has the prototype enemy spawns', () => {
  const P = loadPrototype(), L = loadLevel();
  const code = { soldier: 'f', drone: 'd', heavy: 'H', fighter: 'F', kicker: 'K' };
  const ours = L.enemies.map(o => [code[o.type], o.x, ...(o.type === 'drone' ? [o.y] : o.aim ? [o.aim] : [])]);
  assert.deepEqual(ours, JSON.parse(JSON.stringify(P.SPAWNS)));
  for (const o of L.enemies) if (o.type !== 'drone') assert.equal(o.y, 29, 'ground enemies stand on the floor');
});

test('placed enemies sit where the prototype puts them', () => {
  const P = loadPrototype(), L = loadLevel();
  const ours = L.enemies.map(o => { const b = L.enemyBox(o); return [b.x, b.y, b.w, b.h]; });
  assert.deepEqual(ours, JSON.parse(JSON.stringify(P.enemies.map(e => [e.x, e.y, e.w, e.h]))));
});

// The hero's state, compared every frame. The camera is deliberately not compared: the new
// build has a Mega Man X style camera, the prototype snapped to the hero with a lookahead.
const FIELDS = ['x', 'y', 'w', 'h', 'vx', 'vy', 'rx', 'ry', 'st', 'face', 'onG', 'crouch', 'dj', 'airDash', 'airSpec', 'dashJ', 'kick', 'coyote', 'wall', 'drop', 't', 'adx', 'ady', 'sticky', 'pullT'];
// The grapple hook, compared every frame too (null in both, or these all equal).
const HOOK_FIELDS = ['x', 'y', 'vx', 'vy', 'd', 'st', 'len', 'surf', 'attF', 'top'];

// Runs both builds side by side. script(frame) returns the held buttons for that frame.
function compare(label, tx, ty, frames, script) {
  const P = loadPrototype();
  P.enemies.length = 0;   // movement only: no enemies in either build
  const G = newGame();
  placeAt(P.pl, tx, ty); placeAt(G.player, tx, ty);
  for (let f = 0; f < frames; f++) {
    const held = script(f);
    for (const b of BUTTONS) P.keys[b] = false;
    for (const b of held) P.keys[b] = true;
    P.update();
    update(G, stateOf(held));
    const a = P.pl, b = G.player;
    for (const k of FIELDS) {
      if (!Object.is(a[k], b[k])) {
        assert.fail(`${label}: frame ${f + 1}, "${k}" is ${b[k]} in the new build but ${a[k]} in the prototype (held: ${held.join(' ') || 'nothing'}; state ${a.st})`);
      }
    }
    const ha = P.hk, hb = G.hook;
    if (!ha !== !hb) assert.fail(`${label}: frame ${f + 1}, the hook is ${hb ? hb.st : 'gone'} in the new build but ${ha ? ha.st : 'gone'} in the prototype (held: ${held.join(' ') || 'nothing'}; state ${a.st})`);
    if (ha) for (const k of HOOK_FIELDS) {
      if (!Object.is(ha[k], hb[k])) assert.fail(`${label}: frame ${f + 1}, hook "${k}" is ${hb[k]} in the new build but ${ha[k]} in the prototype (held: ${held.join(' ') || 'nothing'})`);
    }
    if (a.pullTo && JSON.stringify(a.pullTo) !== JSON.stringify(b.pullTo)) assert.fail(`${label}: frame ${f + 1}, pull-in target differs`);
  }
}

// Random button holds: each movement button flips on or off now and then,
// with short presses mixed in so double-taps happen.
function fuzzScript(seed, buttons = ['l', 'r', 'u', 'd', 'a', 'b']) {
  const R = makeRng(seed), held = new Set(), next = {};
  for (const b of buttons) next[b] = Math.floor(R() * 20);
  return f => {
    for (const b of buttons) {
      if (f < next[b]) continue;
      if (held.has(b)) { held.delete(b); next[b] = f + 1 + Math.floor(R() * (R() < 0.5 ? 4 : 25)); }
      else { held.add(b); next[b] = f + 1 + Math.floor(R() * (R() < 0.4 ? 3 : 40)); }
    }
    if (held.has('l') && held.has('r') && R() < 0.8) held.delete(R() < 0.5 ? 'l' : 'r');
    return [...held];
  };
}

// Spots around the room: open floor, the climbing block, under the low ceiling, the wall
// kick shaft, the crawl tunnel, the platform stairs, the pit and the arena.
const SPOTS = [
  ['start', 4, 29], ['open floor', 80, 29], ['climbing block', 14, 29], ['low ceiling', 8, 29],
  ['wall kick shaft', 32, 29], ['tunnel mouth', 41, 29], ['inside tunnel', 50, 29],
  ['platform stairs', 72, 25], ['pit', 110, 32], ['arena', 142, 29],
];

for (const [name, tx, ty] of SPOTS) {
  test(`random movement matches the prototype: ${name}`, () => {
    for (let seed = 1; seed <= 6; seed++) compare(`${name}, seed ${seed}`, tx, ty, 1200, fuzzScript(seed * 101 + tx));
  });
}

// Grapple: the same random runs with RT mixed in, at the same spots plus ones near grapple
// points and under drop-through platforms.
const GRAPPLE_SPOTS = [...SPOTS, ['on the tunnel block', 52, 15], ['under the platforms', 88, 29], ['pit edge', 100, 29]];
for (const [name, tx, ty] of GRAPPLE_SPOTS) {
  test(`random movement with the grapple matches the prototype: ${name}`, () => {
    for (let seed = 1; seed <= 6; seed++) compare(`${name} (grapple), seed ${seed}`, tx, ty, 1200, fuzzScript(seed * 977 + tx, ['l', 'r', 'u', 'd', 'a', 'b', 'rt']));
  });
}

test('scripted grapple moves match the prototype', () => {
  const seq = (...parts) => {
    const list = [];
    for (const [b, n] of parts) for (let i = 0; i < n; i++) list.push(b ? b.split(' ') : []);
    return f => list[f] || [];
  };
  // Swing from the hook points over the pit, let go, catch the next one.
  compare('swing over the pit', 100, 29, 400, seq(['', 4], ['u r rt', 30], ['r rt', 40], ['rt', 20], ['', 6], ['u r rt', 30], ['r rt', 60], ['a', 2], ['', 60]));
  // Tap RT right after it hooks: pull in. Throw up-left at the block's wall and hold toward it to stick.
  compare('pull in to a hook point', 100, 29, 200, seq(['', 4], ['u r rt', 6], ['u r', 40], ['', 60]));
  compare('pull in to a wall and stick', 24, 29, 200, seq(['', 4], ['l u rt', 8], ['l', 60], ['l u', 30], ['', 20]));
  // Throw too short: let go before it hooks and it comes back.
  compare('let go early', 80, 29, 120, seq(['', 4], ['rt', 3], ['', 40], ['r rt', 4], ['', 40]));
  // Change the aim right after throwing.
  compare('re-aim', 100, 29, 160, seq(['', 4], ['r rt', 2], ['u r rt', 30], ['rt', 60], ['', 30]));
  // Hook the underside of a drop-through platform, swing, jump off to land on top.
  compare('platform underside', 88, 29, 260, seq(['', 4], ['u rt', 20], ['u rt', 30], ['r rt', 30], ['rt a', 2], ['', 80]));
  // Hang from the ceiling, throw at it, keep holding RT, let go of Up: hang from the rope.
  compare('ceiling to rope', 8, 29, 200, seq(['a u', 25], ['u', 10], ['u rt', 15], ['rt', 60], ['', 40]));
  // Climb a wall, throw at it, hold RT, let go of the wall: hang from the rope.
  compare('wall to rope', 14, 29, 220, seq(['r u', 40], ['r u rt', 10], ['rt', 60], ['rt l', 30], ['', 40]));
  // Up and Down change the rope length while swinging.
  compare('rope length', 110, 32, 260, seq(['', 4], ['u rt', 30], ['u rt', 40], ['d rt', 60], ['l rt', 40], ['', 40]));
});

test('scripted moves match the prototype', () => {
  const seq = (...parts) => {   // [buttons, frames] pairs
    const list = [];
    for (const [b, n] of parts) for (let i = 0; i < n; i++) list.push(b ? b.split(' ') : []);
    return f => list[f] || [];
  };
  // Run, turn, dash, dash jump, air dash, double jump, double-tap dashes.
  compare('run and dash', 76, 29, 400, seq(['r', 30], ['l', 5], ['r', 5], ['r b', 30], ['r b a', 20], ['', 30], ['r', 2], ['', 2], ['r', 10], ['a', 10], ['u r b', 15], ['a', 6], ['', 3], ['a', 8], ['u', 2], ['', 2], ['u', 10], ['', 40], ['d', 2], ['', 2], ['d', 10], ['', 60]));
  // Wall kicks up the shaft while holding Up and toward the wall.
  compare('wall kick shaft', 32, 29, 400, seq(['r a', 12], ['r', 10], ['r u a', 2], ['r u', 6], ['l a', 2], ['l u', 12], ['l u a', 2], ['r u', 12], ['r u a', 2], ['r', 30], ['', 100]));
  // Climb the block, onto its ledge, hang from the low ceiling, crouch, slide into the tunnel.
  compare('climb and hang', 14, 29, 300, seq(['r u', 140], ['', 30]));
  compare('ceiling hang', 8, 29, 300, seq(['a', 25], ['u', 20], ['u r', 30], ['u l', 10], ['d', 5], ['', 40]));
  compare('slide and crawl', 40, 29, 300, seq(['d', 5], ['d b', 4], ['d', 30], ['r d', 60], ['r', 100]));
  compare('drop through', 72, 25, 120, seq(['', 10], ['d a', 3], ['', 60]));
});

test('parity checks the hero, never the camera', () => {
  for (const k of FIELDS) assert.ok(!/^cam/i.test(k), k);
});

test('the dash jump fix is the only difference from the unfixed prototype', () => {
  // Without the fix, the prototype loses dash speed one frame after a dash jump.
  const P = loadPrototype({ fixes: false });
  P.enemies.length = 0;
  placeAt(P.pl, 80, 29);
  const run = (held, n) => { for (let i = 0; i < n; i++) { for (const b of BUTTONS) P.keys[b] = held.includes(b); P.update(); } };
  run([], 2); run(['b', 'r'], 5); run(['b', 'r', 'a'], 3);
  assert.equal(P.pl.vx, 2.6, 'the original prototype drops to run speed');
});
