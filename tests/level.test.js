import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Level, SOLID, PLATFORM, EMPTY } from '../src/world/level.js';
import { loadLevel } from './harness.js';

test('a level survives saving and loading unchanged', () => {
  const L = loadLevel();
  const again = Level.fromJSON(JSON.parse(JSON.stringify(L.toJSON())));
  assert.deepEqual([...again.map], [...L.map]);
  assert.deepEqual(again.objects, L.objects);
  assert.deepEqual(again.start, L.start);
});

test('the level file on disk is in the standard layout', () => {
  const text = readFileSync(new URL('../levels/test-room.json', import.meta.url), 'utf8');
  assert.equal(loadLevel().toText(), text);
});

test('tile characters', () => {
  const L = Level.fromJSON({ width: 3, height: 1, tiles: ['.#='] });
  assert.deepEqual([L.tile(0, 0), L.tile(1, 0), L.tile(2, 0)], [EMPTY, SOLID, PLATFORM]);
  assert.equal(L.tile(-1, 0), SOLID, 'outside the level is solid');
});

test('bad level files give a clear error', () => {
  assert.throws(() => Level.fromJSON({ width: 2, height: 1, tiles: ['.?'] }), /Unknown tile/);
  assert.throws(() => Level.fromJSON({ width: 2, height: 2, tiles: ['..'] }), /rows/);
});
