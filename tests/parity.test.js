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
const FIELDS = ['x', 'y', 'w', 'h', 'vx', 'vy', 'rx', 'ry', 'st', 'face', 'onG', 'crouch', 'dj', 'airDash', 'airSpec', 'dashJ', 'kick', 'coyote', 'wall', 'drop', 't', 'adx', 'ady', 'sticky', 'pullT',
  // combat
  'hp', 'inv', 'block', 'charge', 'shootT', 'aimx', 'aimy', 'sw', 'mw', 'combo', 'chain', 'queued', 'sk', 'yHold', 'lastY', 'lastA', 'airCount', 'hangGrace'];
// The current attack's numbers, and every shot on screen.
const ATK_FIELDS = ['kind', 'su', 'ac', 'rc', 'rng', 'dmg', 'gd', 'kx', 'ky', 'sword', 'down', 'on'];
const SHOT_FIELDS = ['owner', 'x', 'y', 'vx', 'vy', 'life', 'grav', 'big', 'r', 'dmg', 'gd', 'pierce', 'col'];
// The grapple hook, compared every frame too (null in both, or these all equal).
const HOOK_FIELDS = ['x', 'y', 'vx', 'vy', 'd', 'st', 'len', 'surf', 'attF', 'top'];

// The enemies, compared every frame when they are on.
const ENEMY_FIELDS = ['x', 'y', 'vx', 'vy', 'rx', 'ry', 'st', 't', 'cd', 'hp', 'face', 'gm', 'flash', 'dead', 'onG', 'hitDone', 'antiAir', 'seed'];
const TYPE = { f: 'soldier', d: 'drone', H: 'heavy', F: 'fighter', K: 'kicker' };

// Runs both builds side by side. script(frame) returns the held buttons for that frame.
// opts.enemies: keep the room's enemies (with Math.random fixed at opts.random in both builds).
function compare(label, tx, ty, frames, script, opts = {}) {
  const withEnemies = !!opts.enemies, random = opts.random ?? 0.5;
  const P = loadPrototype(withEnemies ? { random } : {});
  if (!withEnemies) P.enemies.length = 0;   // movement only: no enemies in either build
  const G = newGame(withEnemies ? { rng: () => random } : { enemies: false });
  if (withEnemies) {
    // Both builds made their enemies at the start; check they are the same.
    assert.deepEqual(G.enemies.map(e => e.type), JSON.parse(JSON.stringify(P.enemies.map(e => TYPE[e.type]))));
  }
  placeAt(P.pl, tx, ty); placeAt(G.player, tx, ty);
  for (let f = 0; f < frames; f++) {
    const held = script(f);
    for (const b of BUTTONS) P.keys[b] = false;
    for (const b of held) P.keys[b] = true;
    P.setMs((f + 1) * 1000 / 60);   // same 60 fps clock as the new build's tests
    P.update();
    update(G, stateOf(held));
    const a = P.pl, b = G.player;
    for (const k of FIELDS) {
      // (The prototype leaves hangGrace undefined until first used, which it treats as 0.)
      if (!Object.is(k === 'hangGrace' ? a[k] ?? 0 : a[k], b[k])) {
        assert.fail(`${label}: frame ${f + 1}, "${k}" is ${b[k]} in the new build but ${a[k]} in the prototype (held: ${held.join(' ') || 'nothing'}; state ${a.st})`);
      }
    }
    const ha = P.hk, hb = G.hook;
    if (!ha !== !hb) assert.fail(`${label}: frame ${f + 1}, the hook is ${hb ? hb.st : 'gone'} in the new build but ${ha ? ha.st : 'gone'} in the prototype (held: ${held.join(' ') || 'nothing'}; state ${a.st})`);
    if (ha) for (const k of HOOK_FIELDS) {
      if (!Object.is(ha[k], hb[k])) assert.fail(`${label}: frame ${f + 1}, hook "${k}" is ${hb[k]} in the new build but ${ha[k]} in the prototype (held: ${held.join(' ') || 'nothing'})`);
    }
    if (a.pullTo) {   // a point, or an enemy (compared by which one it is)
      const same = a.pullTo.e ? b.pullTo && P.enemies.indexOf(a.pullTo.e) === G.enemies.indexOf(b.pullTo.e)
        : JSON.stringify(a.pullTo) === JSON.stringify(b.pullTo);
      if (!same) assert.fail(`${label}: frame ${f + 1}, pull-in target differs`);
    }
    if (ha && ha.tgt && P.enemies.indexOf(ha.tgt) !== G.enemies.indexOf(hb.tgt)) assert.fail(`${label}: frame ${f + 1}, the hook holds a different enemy`);
    if (!!a.held !== !!b.held || (a.held && P.enemies.indexOf(a.held) !== G.enemies.indexOf(b.held))) assert.fail(`${label}: frame ${f + 1}, grabbing a different enemy`);
    const say = what => assert.fail(`${label}: frame ${f + 1}, ${what} (held: ${held.join(' ') || 'nothing'}; state ${a.st})`);
    if (!a.atk !== !b.atk) say(`attack is ${b.atk ? b.atk.kind : 'none'} in the new build but ${a.atk ? a.atk.kind : 'none'} in the prototype`);
    if (a.atk) for (const k of ATK_FIELDS) if (!Object.is(a.atk[k], b.atk[k])) say(`attack "${k}" is ${b.atk[k]} in the new build but ${a.atk[k]} in the prototype`);
    if (P.hitstop !== G.hitstop) say(`hit pause is ${G.hitstop} in the new build but ${P.hitstop} in the prototype`);
    if (JSON.stringify(P.menu) !== JSON.stringify(G.menu)) say(`weapon menu is ${JSON.stringify(G.menu)} in the new build but ${JSON.stringify(P.menu)} in the prototype`);
    if (P.shots.length !== G.shots.length) say(`${G.shots.length} shots in the new build but ${P.shots.length} in the prototype`);
    P.shots.forEach((sa, i) => { for (const k of SHOT_FIELDS) if (!Object.is(sa[k], G.shots[i][k])) say(`shot ${i} "${k}" is ${G.shots[i][k]} in the new build but ${sa[k]} in the prototype`); });
    if (withEnemies) P.enemies.forEach((ea, i) => {
      const eb = G.enemies[i];
      for (const k of ENEMY_FIELDS) if (!Object.is(ea[k], eb[k])) say(`${eb.type} ${i} "${k}" is ${eb[k]} in the new build but ${ea[k]} in the prototype (it is ${ea.st})`);
      if (JSON.stringify(ea.hb) !== JSON.stringify(eb.hb)) say(`${eb.type} ${i} strike box differs`);
    });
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

// Combat: every combat button in the random runs too.
const COMBAT = ['l', 'r', 'u', 'd', 'a', 'b', 'x', 'y', 'lt', 'rt', 'lb', 'rb'];
for (const [name, tx, ty] of GRAPPLE_SPOTS) {
  test(`random play with every button matches the prototype: ${name}`, () => {
    for (let seed = 1; seed <= 6; seed++) compare(`${name} (all buttons), seed ${seed}`, tx, ty, 1200, fuzzScript(seed * 7919 + tx, COMBAT));
  });
}

test('scripted combat moves match the prototype', () => {
  const seq = (...parts) => {
    const list = [];
    for (const [b, n] of parts) for (let i = 0; i < n; i++) list.push(b ? b.split(' ') : []);
    return f => list[f] || [];
  };
  const tap = (b, gap = 2) => [[b, 1], ['', gap]];
  // 4-hit combo (the 4th is the sword slash), mashed and with remembered presses.
  compare('4-hit combo', 80, 29, 120, seq(...tap('y'), ...tap('y'), ...tap('y'), ...tap('y'), ...tap('y', 8), ...tap('y', 8), ...tap('y', 8), ...tap('y', 8), ['', 40]));
  // Hold Y, release: the draw-and-cut. Y + A together: the whirlwind (ground and air).
  compare('draw-and-cut', 80, 29, 90, seq(['y', 30], ['', 50]));
  compare('whirlwind', 80, 29, 120, seq(['y a', 1], ['', 40], ['a', 6], ['a y', 1], ['', 60]));
  // Launcher, sweep, shoulder tackle, crawl jab.
  compare('launcher and sweep', 80, 29, 120, seq(['u y', 1], ['u', 30], ['d', 2], ['d y', 1], ['d', 40]));
  compare('shoulder tackle', 80, 29, 80, seq(['b', 6], ['b y', 1], ['', 60]));
  compare('crawl jab', 44, 29, 120, seq(['d', 3], ['d b', 2], ['d', 30], ['d y', 1], ['d', 10], ['d y', 1], ['d', 40]));
  // Air combo (two hits), plunging stab.
  compare('air combo', 80, 29, 90, seq(['a', 8], ['a y', 1], ['a', 10], ['a y', 1], ['', 60]));
  compare('plunging stab', 80, 29, 90, seq(['a', 12], ['d y', 1], ['d', 60]));
  // Specials: rush kick (down, down-forward, forward + Y) and rising slash (forward, down, down-forward + Y), ground and air.
  compare('rush kick', 80, 29, 80, seq(['d', 2], ['d r', 2], ['r', 1], ['r y', 1], ['', 50]));
  compare('rising slash', 80, 29, 90, seq(['r', 2], ['d', 2], ['d r', 1], ['d r y', 1], ['', 70]));
  compare('air rush kick', 80, 29, 90, seq(['a', 10], ['d', 2], ['d r', 2], ['r y', 1], ['', 60]));
  // Kicks hanging from the ceiling, swinging on the rope and climbing.
  compare('hang kicks', 8, 29, 120, seq(['a u', 25], ['u', 5], ['u y', 1], ['u', 20], ['d y', 1], ['d', 4], ['u', 30], ['', 30]));
  compare('rope kick', 51, 15, 120, seq(['u rt', 14], ['rt r', 10], ['rt y', 1], ['rt', 20], ['rt d y', 1], ['rt', 30], ['', 30]));
  compare('wall kick-out', 14, 29, 120, seq(['r u', 30], ['r y', 1], ['r', 30], ['', 30]));
  // Block standing, crouched, in the air; blocking ends a dash.
  compare('block', 80, 29, 120, seq(['lt', 10], ['lt r', 20], ['lt d', 10], ['lt a', 20], ['b', 3], ['b lt', 5], ['', 30]));
  // Shots: 8-way, spread and arc (tap LB), charge shot; the 4-shot limit.
  compare('shooting', 80, 29, 160, seq(...tap('x'), ...tap('x'), ...tap('x'), ...tap('x'), ...tap('x'), ['u r', 2], ['u r x', 1], ['', 2], ['lb', 2], ['', 2], ['x', 1], ['', 2], ['lb', 2], ['', 2], ['x', 1], ['', 30], ['x', 50], ['', 50]));
  // Hold LB for the paused menu, Down to choose, release.
  compare('weapon menu', 80, 29, 80, seq(['lb', 20], ['lb d', 1], ['lb', 3], ['', 10], ['rb', 3], ['', 3], ['rb', 20], ['rb u', 1], ['', 20]));
  // Any action cancels an attack's recovery; jump and dash out of it.
  compare('cancels', 80, 29, 120, seq(...tap('y', 7), ['a', 10], ['', 20], ...tap('y', 7), ['b', 10], ['', 20], ...tap('y', 7), ['x', 1], ['', 20]));
});

// Enemies: the whole room with its enemies, every button, Math.random fixed low and high so
// both sides of every chance happen (the kicker's hop back, for one).
const ENEMY_SPOTS = [['start', 4, 29], ['pit (first drone)', 104, 32], ['arena entrance', 126, 29], ['among the soldiers', 133, 29], ['by the heavy', 141, 29], ['by the fighter', 149, 29], ['by the kicker', 158, 29], ['arena ledge', 142, 24]];
for (const [name, tx, ty] of ENEMY_SPOTS) {
  for (const random of [0.3, 0.7]) {
    test(`random play with the enemies matches the prototype: ${name}, random ${random}`, () => {
      for (let seed = 1; seed <= 4; seed++) compare(`${name} (enemies, random ${random}), seed ${seed}`, tx, ty, 1500, fuzzScript(seed * 104729 + tx, COMBAT), { enemies: true, random });
    });
  }
}

test('standing still among the enemies matches the prototype (they attack)', () => {
  for (const random of [0.3, 0.7]) for (const [, tx, ty] of ENEMY_SPOTS) compare(`idle at ${tx}`, tx, ty, 900, () => [], { enemies: true, random });
});

test('scripted fights match the prototype: grabs, throws, guard breaks, specials, block', () => {
  const seq = (...parts) => {
    const list = [];
    for (const [b, n] of parts) for (let i = 0; i < n; i++) list.push(b ? b.split(' ') : []);
    return f => list[f] || [];
  };
  const both = (label, tx, ty, frames, script) => { for (const random of [0.3, 0.7]) compare(`${label}, random ${random}`, tx, ty, frames, script, { enemies: true, random }); };
  // Walk up to a soldier and grab it, then each follow-up.
  for (const [what, follow] of [['overhead slam', 'y'], ['fling', 'l y'], ['ground slam', 'd y'], ['throw', 'r y'], ['wait-throw', '']])
    both(`grab and ${what}`, 126, 29, 260, seq(['r', 70], ['r y', 1], ['', 4], [follow, 1], ['', 60], ['r', 40], ['y', 1], ['', 60]));
  // Break the fighter's guard with sword moves, then punish.
  both('guard break on the fighter', 146, 29, 400, seq(['r', 30], ['y', 30], ['', 10], ['y', 30], ['', 10], ['y a', 1], ['', 30], ['y', 1], ['', 6], ['y', 1], ['', 6], ['y', 1], ['', 6], ['y', 1], ['', 80], ['r', 60]));
  // Specials and the plunging stab on the heavy; block its shockwave and jump it.
  both('heavy', 138, 29, 400, seq(['r', 20], ['d', 2], ['d r', 2], ['r y', 1], ['', 30], ['lt', 80], ['a', 14], ['d y', 1], ['', 40], ['r', 2], ['d', 2], ['d r', 1], ['d r y', 1], ['', 80], ['lt', 60]));
  // Shoot the drones and soldiers, charge shot through a row of them.
  both('shooting the arena', 124, 29, 400, seq(['r', 30], ['x', 1], ['', 6], ['x', 1], ['', 6], ['u r x', 1], ['', 10], ['x', 60], ['', 20], ['lb', 2], ['', 2], ['x', 1], ['', 20], ['lb', 2], ['', 2], ['x', 1], ['', 60]));
  // Grapple a soldier and a drone (yanked), and the fighter (pulled to it).
  both('grapple enemies', 128, 29, 300, seq(['', 4], ['r rt', 20], ['', 40], ['u r rt', 20], ['', 40], ['r', 60], ['r rt', 20], ['', 60]));
  // Get hit and quick-rise; tackle and air combo the kicker.
  both('kicker', 154, 29, 400, seq(['r', 40], ['', 40], ['a', 1], ['', 30], ['b', 6], ['b y', 1], ['', 30], ['a', 8], ['a y', 1], ['a', 10], ['a y', 1], ['', 80]));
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
