// Combat rules from playtesting, checked on their own. Enemies arrive in step 5; here a plain
// stand-in target is enough to check damage, guards, poise and hit pause.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, step, placeAt } from './harness.js';
import { hitEnemy, hurtPlayer } from '../src/combat/damage.js';
import { MELEE } from '../src/config/moves.js';

function at(cfg) { const G = newGame({ cfg }); placeAt(G.player, 80, 29); step(G, '', 3); return G; }
const target = (G, type = 'soldier', extra = {}) => Object.assign({ type, x: G.player.x + 30, y: G.player.y, w: 16, h: 36, hp: 40, max: 40, face: -1, st: 'walk', gm: 0, flash: 0, onG: true, vx: 0, vy: 0 }, extra);

test('the 4th combo hit is a sword slash with 1.5x damage, 12 px more reach and 1.5x guard damage', () => {
  const G = at();
  const atks = [];
  for (let i = 0; i < 4; i++) { step(G, 'y', 1); atks.push({ ...G.player.atk }); for (let k = 0; k < 30 && G.player.st === 'atk' && G.player.t < G.player.atk.su + G.player.atk.ac + 1; k++) step(G, ''); }
  const m = MELEE[0];
  assert.deepEqual(atks.map(a => a.sword), [false, false, false, true]);
  assert.equal(atks[3].dmg, m.dmg * 1.5);
  assert.equal(atks[3].rng, m.rng + 12);
  assert.equal(atks[3].gd, m.gd * 1.5);
});

test('melee hits pause the game for the hit pause; blocked hits 1 frame less; shots none', () => {
  const G = at({ hitPause: 3 });
  hitEnemy(G, target(G), { dmg: 2, gd: 12, kx: 1, ky: 0 }, G.player.x);
  assert.equal(G.hitstop, 3);
  G.hitstop = 0;
  hitEnemy(G, target(G, 'fighter'), { dmg: 2, gd: 12, kx: 1, ky: 0 }, G.player.x);   // from its front (it faces left, toward the hero)
  assert.equal(G.hitstop, 2);
  G.hitstop = 0;
  hitEnemy(G, target(G), { dmg: 1, gd: 8, kx: 1, ky: 0, ranged: true }, G.player.x);
  assert.equal(G.hitstop, 0);
});

test('during hit pause nothing moves, and a press during it still counts afterwards', () => {
  const G = at({ hitPause: 4 });
  G.hitstop = 4;
  const x = G.player.x;
  step(G, 'r', 1); step(G, 'r a', 3);
  assert.equal(G.player.x, x);
  step(G, 'r a', 1);
  assert.ok(G.player.vy < 0, 'the jump pressed during the freeze happens');
});

test('fighters guard from the front: guard meter, then a guard break', () => {
  const G = at();
  const e = target(G, 'fighter');
  for (let i = 0; i < 4; i++) hitEnemy(G, e, { dmg: 2, gd: 30, kx: 1, ky: 0 }, e.x - 100);   // from its front
  assert.equal(e.st, 'broken');
  assert.equal(e.hp, 40, 'guarded hits do no damage');
  assert.equal(hitEnemy(G, e, { dmg: 2, gd: 30, kx: 1, ky: 0 }, e.x - 100), 'hit', 'open after the break');
});

test('heavies shrug off light hits (half damage) but not strong ones; energy level multiplies damage', () => {
  const G = at();
  const e = target(G, 'heavy');
  hitEnemy(G, e, { dmg: 2, gd: 12, kx: 1, ky: 0 }, e.x);
  assert.equal(e.hp, 39); assert.equal(e.st, 'walk');
  hitEnemy(G, e, { dmg: 2, gd: 12, kx: 1, ky: -9 }, e.x);   // a launcher
  assert.equal(e.hp, 37); assert.equal(e.st, 'hurt');
  G.cfg.tier = 2;
  const s = target(G);
  hitEnemy(G, s, { dmg: 2, gd: 12, kx: 1, ky: 0 }, s.x);
  assert.equal(s.hp, 40 - 2 * 3.5, 'Lightning hits 3.5x as hard');
});

test('the shield blocks hits from the front only', () => {
  const G = at();
  step(G, 'lt', 2);
  assert.equal(hurtPlayer(G, 10, G.player.x + 100), 'blocked');
  assert.equal(G.player.hp, 100);
  assert.equal(hurtPlayer(G, 10, G.player.x - 100), 'hit');
  assert.equal(G.player.hp, 90);
  assert.equal(G.player.st, 'hurt');
});

test('tap LB/RB to cycle weapons; hold for the menu, which pauses the game', () => {
  const G = at();
  step(G, 'lb', 2); step(G, '', 1);
  assert.equal(G.player.sw, 1, 'Spread');
  step(G, 'rb', 2); step(G, '', 1);
  assert.equal(G.player.mw, 1, 'Heavy');
  step(G, 'rb', 20);
  assert.ok(G.menu, 'held past 220 ms');
  const x = G.player.x;
  step(G, 'rb r', 10);
  assert.equal(G.player.x, x, 'paused');
  step(G, 'rb d', 1); step(G, 'rb', 1); step(G, '', 1);
  assert.equal(G.menu, null);
  assert.equal(G.player.mw, 2, 'Reach chosen');
});

test('up to 4 normal shots on screen; a full charge fires a piercing charge shot', () => {
  const G = at();
  for (let i = 0; i < 6; i++) { step(G, 'x', 1); step(G, '', 1); }
  assert.equal(G.shots.filter(s => !s.big).length, 4);
  step(G, '', 80);
  step(G, 'x', 46); step(G, '', 1);
  const big = G.shots.find(s => s.big);
  assert.ok(big && big.pierce && big.dmg === 5 && big.gd === 45);
});
