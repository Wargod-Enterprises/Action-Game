// Level editor actions, without the page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EditorModel, TOOLS, toolById, newLevel, slug } from '../src/editor/model.js';
import { Level, SOLID, PLATFORM, EMPTY } from '../src/world/level.js';
import { T, STAND_H } from '../src/config/constants.js';
import { solidBox } from '../src/world/collision.js';
import { loadLevel, newGame, step } from './harness.js';
import { createGame } from '../src/game.js';
import { DEFAULTS } from '../src/config/tuning.js';

const at = (c, r) => [c * T + 5, r * T + 5];   // a point inside tile (c, r)
const fresh = () => new EditorModel(newLevel(40, 20));

test('the palette has tiles, every enemy, grapple point, start point and sign', () => {
  const ids = TOOLS.map(t => t.id);
  for (const id of ['solid', 'platform', 'eraser', 'soldier-high', 'soldier-low', 'drone', 'heavy', 'fighter', 'kicker', 'hook', 'start', 'sign', 'select']) assert.ok(ids.includes(id), id);
});

test('painting tiles, one undo step per drag', () => {
  const m = fresh();
  m.begin();
  for (let c = 5; c < 10; c++) m.apply(toolById('platform'), ...at(c, 8));
  m.end();
  for (let c = 5; c < 10; c++) assert.equal(m.level.tile(c, 8), PLATFORM);
  m.undo();
  for (let c = 5; c < 10; c++) assert.equal(m.level.tile(c, 8), EMPTY);
  m.redo();
  assert.equal(m.level.tile(7, 8), PLATFORM);
});

test('a click that changes nothing adds no undo step', () => {
  const m = fresh();
  m.edit(() => m.apply(toolById('eraser'), ...at(5, 5)));
  assert.equal(m.undoStack.length, 0);
});

test('placing enemies: one per tile, soldiers keep their aim setting', () => {
  const m = fresh();
  m.edit(() => m.apply(toolById('soldier-low'), ...at(10, 15)));
  m.edit(() => m.apply(toolById('fighter'), ...at(10, 15)));
  assert.equal(m.level.enemies.length, 1);
  assert.equal(m.level.enemies[0].type, 'fighter');
  m.edit(() => m.apply(toolById('soldier-low'), ...at(12, 15)));
  assert.deepEqual(m.level.objects.at(-1), { type: 'soldier', x: 12, y: 15, aim: 'low' });
});

test('ground enemies stand on the bottom of their tile; drones hover from the top', () => {
  const m = fresh();
  m.edit(() => m.apply(toolById('heavy'), ...at(10, 15)));
  m.edit(() => m.apply(toolById('drone'), ...at(14, 6)));
  const [heavy, drone] = m.level.enemies.map(o => m.level.enemyBox(o));
  assert.equal(heavy.y + heavy.h, 16 * T);
  assert.equal(drone.y, 6 * T);
});

test('grapple points snap to grid corners', () => {
  const m = fresh();
  m.edit(() => m.apply(toolById('hook'), 10 * T + 6, 4 * T + 11));
  assert.deepEqual(m.level.objects.at(-1), { type: 'hook', x: 10, y: 5 });
  m.edit(() => m.apply(toolById('hook'), 10 * T - 3, 5 * T + 2));
  assert.equal(m.level.objects.filter(o => o.type === 'hook').length, 1, 'no duplicates on one corner');
});

test('start point and signs', () => {
  const m = fresh();
  m.edit(() => m.apply(toolById('start'), ...at(20, 10)));
  assert.deepEqual(m.level.start, { x: 20, y: 10 });
  const i = m.edit(() => m.apply(toolById('sign'), ...at(3, 3)));
  m.setSetting(i, 'text', 'Hello');
  assert.equal(m.level.objects[i].text, 'Hello');
  m.undo();
  assert.equal(m.level.objects[i].text, 'Sign');
});

test('clicking finds objects; right-click erases the object first, then the tile', () => {
  const m = fresh();
  m.edit(() => { m.apply(toolById('solid'), ...at(8, 10)); m.apply(toolById('kicker'), ...at(8, 10)); });
  const kb = m.level.enemyBox(m.level.enemies[0]);
  assert.equal(m.hitTest(kb.x + 2, kb.y + 2), 0);
  assert.equal(m.eraseAt(kb.x + 2, kb.y + 2), 'object');
  assert.equal(m.eraseAt(...at(8, 10)), 'tile');
  assert.equal(m.level.tile(8, 10), EMPTY);
  const s = m.startBox();
  assert.equal(m.hitTest(s.x + 1, s.y + 1), 'start');
});

test('moving objects snaps them to the grid', () => {
  const m = fresh();
  const i = m.edit(() => m.apply(toolById('drone'), ...at(5, 5)));
  m.edit(() => m.moveTo(i, ...at(9, 7)));
  assert.deepEqual([m.level.objects[i].x, m.level.objects[i].y], [9, 7]);
  m.edit(() => m.moveTo('start', ...at(2, 2)));
  assert.deepEqual(m.level.start, { x: 2, y: 2 });
});

test('resizing from the right and bottom keeps everything in place', () => {
  const m = fresh();
  m.edit(() => m.apply(toolById('drone'), ...at(5, 5)));
  m.resize(50, 25);
  assert.equal(m.level.width, 50); assert.equal(m.level.height, 25);
  assert.equal(m.level.tile(0, 16), SOLID, 'old floor still there');
  assert.equal(m.level.tile(0, 24), EMPTY, 'new rows are empty');
  assert.deepEqual([m.level.enemies[0].x, m.level.enemies[0].y], [5, 5]);
});

test('resizing from the left and top moves everything with the tiles; undo restores', () => {
  const m = fresh();
  m.level.screens = null;   // a level without screens can grow by any number of tiles
  m.edit(() => m.apply(toolById('drone'), ...at(5, 5)));
  const before = JSON.stringify(m.level.toJSON());
  m.resize(44, 22, { fromLeft: true, fromTop: true });
  assert.deepEqual([m.level.enemies[0].x, m.level.enemies[0].y], [9, 7]);
  assert.deepEqual(m.level.start, { x: 7, y: 17 });
  assert.equal(m.level.tile(4, 18), SOLID, 'floor moved down 2 rows');
  m.resize(10, 22, { fromLeft: true });
  assert.equal(m.level.enemies.length, 0, 'objects cut off by shrinking are removed');
  m.undo(); m.undo();
  assert.equal(JSON.stringify(m.level.toJSON()), before);
});

test('with screens, growing on the left goes in whole screens and moves the screens too', () => {
  const m = new EditorModel(newLevel());   // 60 x 34: one screen
  m.edit(() => m.apply(toolById('kicker'), ...at(10, 20)));
  m.resize(64, 34, { fromLeft: true });
  assert.equal(m.level.width, 60, '4 columns round to no change');
  m.resize(100, 34, { fromLeft: true });
  assert.equal(m.level.width, 120, '40 columns round up to one screen');
  assert.deepEqual(m.level.screens, [{ x: 1, y: 0 }]);
  assert.deepEqual([m.level.enemies[0].x, m.level.enemies[0].y], [70, 20]);
});

test('new levels start with one screen; placing in a screen that is off switches it on', () => {
  const m = new EditorModel(newLevel(120, 34));
  assert.deepEqual(m.level.screens, [{ x: 0, y: 0 }]);
  m.edit(() => m.apply(toolById('eraser'), ...at(70, 10)));
  assert.equal(m.level.isScreenOn(1, 0), false, 'erasing does not switch a screen on');
  m.edit(() => m.apply(toolById('solid'), ...at(70, 10)));
  assert.equal(m.level.isScreenOn(1, 0), true);
  assert.ok(m.level.connectedRight(0, 0), 'side by side: connected by default');
});

test('the Screens tool: click inside switches a screen on or off, click near an edge connects', () => {
  const m = new EditorModel(newLevel(120, 68));
  const scr = toolById('screens');
  m.edit(() => m.apply(scr, 60 * T + 300, 200));          // middle of screen (1, 0)
  assert.equal(m.level.isScreenOn(1, 0), true);
  m.edit(() => m.apply(scr, 60 * T - 10, 200));           // edge between (0,0) and (1,0)
  assert.equal(m.level.connectedRight(0, 0), false);
  m.edit(() => m.apply(scr, 60 * T + 10, 200));           // same edge from the other side
  assert.equal(m.level.connectedRight(0, 0), true);
  m.edit(() => m.apply(scr, 300, 34 * T + 200));          // switch on (0, 1)
  m.edit(() => m.apply(scr, 300, 34 * T - 5));            // edge between (0,0) and (0,1)
  assert.equal(m.level.connectedDown(0, 0), true, 'above and below: connect by clicking the edge');
  m.edit(() => m.apply(scr, 60 * T + 300, 200));          // switch (1, 0) off again
  assert.equal(m.level.isScreenOn(1, 0), false);
  m.undo();
  assert.equal(m.level.isScreenOn(1, 0), true);
});

test('the first screen edit on a level without a screen list keeps every connection', () => {
  const m = new EditorModel(loadLevel());
  assert.equal(m.level.screens, null);
  m.edit(() => m.apply(toolById('screens'), 2 * 60 * T + 300, 200));   // switch the third screen off
  assert.equal(m.level.screens.length, 2);
  assert.ok(m.level.connectedRight(0, 0));
  assert.equal(m.level.isScreenOn(2, 0), false);
});

test('play from here: the hero drops in at the cursor, moved up out of solid blocks', () => {
  const m = new EditorModel(loadLevel());
  const spot = m.playSpot(...at(80, 29));
  assert.deepEqual(spot, { x: 80 * T, y: 30 * T - STAND_H });
  const inBlock = m.playSpot(...at(18, 20));   // inside the climbing block
  assert.equal(solidBox(m.level, inBlock.x, inBlock.y, 20, STAND_H), false);
  assert.equal(inBlock.y + STAND_H, 14 * T, 'on top of the block');
});

test('an edited level plays: a new platform holds the hero up', () => {
  const m = fresh();
  m.edit(() => { for (let c = 8; c < 14; c++) m.apply(toolById('solid'), ...at(c, 10)); });
  const G = createGame({ level: m.level, cfg: Object.assign({}, DEFAULTS) });
  Object.assign(G.player, m.playSpot(...at(10, 9)));
  step(G, '', 30);
  assert.equal(G.player.onG, true);
  assert.equal(G.player.y + G.player.h, 10 * T);
});

test('saved levels load back the same, in the file layout', () => {
  const m = fresh();
  m.edit(() => { m.apply(toolById('kicker'), ...at(9, 15)); m.apply(toolById('hook'), ...at(3, 3)); });
  m.level.name = 'My level';
  const text = m.level.toText();
  const back = Level.fromJSON(JSON.parse(text));
  assert.equal(back.toText(), text);
  assert.equal(slug('My level!'), 'my-level');
  assert.equal(slug(''), 'level');
});
