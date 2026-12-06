// Browser check of the level editor and the test room pages (needs Playwright).
// Run: npm run check:browser   Screenshots go to a temporary folder printed at the end.
// Drives the editor like a person: place, paint, erase, undo, play from a spot, edit, resize, new level.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os'), assert = require('assert/strict');
const ROOT = path.resolve(__dirname, '../..');
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-editor-'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1360, height: 1000 } });
  // Serve the repo to the browser directly, no web server needed.
  await p.route('http://game.test/**', r => {
    const f = path.join(ROOT, decodeURIComponent(new URL(r.request().url()).pathname));
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: 'not found' });
    r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/fonts|ERR_FAILED/.test(m.text())) errs.push(m.text()); });

  let passed = 0;
  const check = async (name, fn) => { await fn(); passed++; console.log('ok -', name); };

  await p.goto('http://game.test/editor.html');
  await p.waitForTimeout(700);
  const c = await p.$('#game');
  const at = async (tx, ty) => {   // a tile on screen (the view starts at the top left)
    await c.scrollIntoViewIfNeeded();
    const box = await c.boundingBox(), k = box.width / 960;
    return { x: box.x + (tx * 16 + 8) * k, y: box.y + (ty * 16 + 8) * k, k };
  };
  const level = () => p.evaluate(() => JSON.parse(localStorage.getItem('ag-editor-level')));

  await check('opens the test room by default', async () => {
    const L = await level();
    assert.equal(L.name, 'Test room'); assert.equal(L.width, 170);
  });
  await check('places an enemy where clicked and selects it', async () => {
    await p.click('[data-tool=fighter]');
    const q = await at(24, 29); await p.mouse.click(q.x, q.y);
    assert.deepEqual((await level()).objects.at(-1), { type: 'fighter', x: 24, y: 29 });
    assert.equal(await p.textContent('#props h3'), 'Fighter');
  });
  await check('a soldier\'s aim can be changed in its settings, and undone', async () => {
    await p.click('[data-tool=soldier-high]');
    const q = await at(12, 29); await p.mouse.click(q.x, q.y);
    await p.selectOption('#props select[data-key=aim]', 'low');
    assert.equal((await level()).objects.at(-1).aim, 'low');
    await p.keyboard.press('Control+z');
    assert.equal((await level()).objects.at(-1).aim, 'high');
    await p.keyboard.press('Control+z');
    assert.equal((await level()).objects.at(-1).type, 'fighter', 'second undo removes the soldier');
  });
  await check('drag paints a row of platforms', async () => {
    await p.click('[data-tool=platform]');
    let q = await at(22, 24); await p.mouse.move(q.x, q.y); await p.mouse.down();
    q = await at(27, 24); await p.mouse.move(q.x, q.y, { steps: 3 }); await p.mouse.up();
    assert.equal((await level()).tiles[24].slice(22, 28), '======');
  });
  await check('grapple points snap to a grid corner', async () => {
    await p.click('[data-tool=hook]');
    const q = await at(30, 20); await p.mouse.click(q.x - 7 * q.k, q.y - 7 * q.k);
    assert.deepEqual((await level()).objects.at(-1), { type: 'hook', x: 30, y: 20 });
  });
  await check('a new sign takes typed text right away', async () => {
    await p.click('[data-tool=sign]');
    const q = await at(40, 26); await p.mouse.click(q.x, q.y);
    await p.waitForTimeout(50);
    await p.keyboard.type('Hello from the editor'); await p.keyboard.press('Enter');
    assert.equal((await level()).objects.at(-1).text, 'Hello from the editor');
  });
  await check('right-click erases the enemy first, then the block; undo brings the block back', async () => {
    let q = await at(24, 28); await p.mouse.click(q.x, q.y, { button: 'right' });
    assert.equal((await level()).objects.filter(o => o.type === 'fighter').length, 1, 'only the test room fighter is left');
    q = await at(22, 24); await p.mouse.click(q.x, q.y, { button: 'right' });
    assert.equal((await level()).tiles[24][22], '.');
    await p.keyboard.press('Control+z');
    assert.equal((await level()).tiles[24][22], '=');
  });
  await c.screenshot({ path: path.join(OUT, 'edit.png') });
  await check('Tab plays from the mouse spot, and Tab goes back to editing', async () => {
    const q = await at(24, 22); await p.mouse.move(q.x, q.y);
    await p.keyboard.press('Tab');
    assert.equal(await p.getAttribute('body', 'data-mode'), 'play');
    await p.waitForTimeout(500);
    await c.screenshot({ path: path.join(OUT, 'play.png') });
    await p.keyboard.press('Tab');
    assert.equal(await p.getAttribute('body', 'data-mode'), 'edit');
  });
  await check('changing the size from the left moves everything; undo restores it', async () => {
    await p.fill('#lvW', '173'); await p.check('#lvLeft'); await p.click('#lvApply');
    let L = await level();
    assert.equal(L.width, 173); assert.deepEqual(L.start, { x: 7, y: 29 });
    await p.keyboard.press('Control+z');
    L = await level();
    assert.equal(L.width, 170); assert.deepEqual(L.start, { x: 4, y: 29 });
  });
  await check('a new level takes its name for the file name', async () => {
    p.once('dialog', d => d.accept());
    await p.click('#newBtn');
    await p.fill('#lvName', 'Rooftops'); await p.press('#lvName', 'Tab');
    assert.equal(await p.textContent('#fileName'), 'rooftops.json');
    assert.equal((await level()).name, 'Rooftops');
  });
  await check('Screens tool: switch a screen on, then make the edge a transition', async () => {
    await p.uncheck('#lvLeft');
    await p.fill('#lvW', '120'); await p.click('#lvApply');
    await p.click('[data-tool=screens]');
    await p.keyboard.down('ArrowRight'); await p.waitForTimeout(2200); await p.keyboard.up('ArrowRight');
    let q = await at(30, 17); await p.mouse.click(q.x, q.y);           // middle of the second screen
    let L = await level();
    assert.deepEqual(L.screens, [{ x: 0, y: 0 }, { x: 1, y: 0 }]);
    q = await at(0, 17); await p.mouse.click(q.x - 6 * q.k, q.y);      // the shared edge
    L = await level();
    assert.deepEqual(L.screens, [{ x: 0, y: 0, right: false }, { x: 1, y: 0 }]);
    q = await at(1, 17); await p.mouse.move(q.x, q.y);
    assert.match(await p.textContent('#status'), /transition/);
    await c.screenshot({ path: path.join(OUT, 'screens.png') });
  });
  await check('playing across a transition edge slides to the next screen', async () => {
    await p.keyboard.down('ArrowLeft'); await p.waitForTimeout(2200); await p.keyboard.up('ArrowLeft');
    const q = await at(55, 28); await p.mouse.move(q.x, q.y);
    await p.keyboard.press('Tab');
    await p.keyboard.down('ArrowRight'); await p.waitForTimeout(1500);
    await c.screenshot({ path: path.join(OUT, 'transition.png') });
    await p.waitForTimeout(1500); await p.keyboard.up('ArrowRight');
    await c.screenshot({ path: path.join(OUT, 'after-transition.png') });
    await p.keyboard.press('Tab');
  });
  await p.screenshot({ path: path.join(OUT, 'page.png'), fullPage: true });

  await check('the test room page runs', async () => {
    await p.goto('http://game.test/test-room.html');
    await p.waitForTimeout(500);
    await p.click('#game');
    await p.keyboard.down('ArrowRight'); await p.waitForTimeout(300); await p.keyboard.up('ArrowRight');
  });
  await check('no errors on either page', async () => assert.deepEqual(errs, []));
  console.log(`\n${passed} checks passed. Screenshots: ${OUT}`);
  await b.close();
})().catch(e => { console.error('FAILED:', e.message); process.exit(1); });
