// Smoke test of the desktop app (needs Playwright and a display; on Linux run under xvfb-run).
// Opens the app, checks it starts in the editor offline, that the Levels folder gets the
// test room, and that Save As, Save and Open write and read real files. File dialogs are
// replaced by fixed answers, since nobody is there to click them.
const { _electron } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict');
const here = __dirname;
(async () => {
  const levels = fs.mkdtempSync(path.join(os.tmpdir(), 'mmv-levels-'));
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'mmv-user-'));
  // MMV_PACKAGED=path to a built app runs the packaged program instead of this folder.
  const packaged = process.env.MMV_PACKAGED;
  const exe = packaged || require(path.join(here, 'node_modules', 'electron'));
  const args = [...(packaged ? [] : [here]), `--user-data-dir=${userData}`, '--no-sandbox'];
  const app = await _electron.launch({ executablePath: exe, args, env: { ...process.env, MEGAMETROIDVANIA_LEVELS: levels } });
  const win = await app.firstWindow();
  const errs = [];
  win.on('pageerror', e => errs.push(e.message));
  win.on('requestfailed', r => errs.push('failed request: ' + r.url()));
  await win.waitForSelector('#palette .tool');
  await win.waitForTimeout(500);
  const ok = m => console.log('ok -', m);

  assert.match(await win.url(), /^app:\/\/game\/editor\.html/); ok('opens straight into the editor, from inside the app');
  assert.ok(fs.existsSync(path.join(levels, 'test-room.json'))); ok('the Levels folder has the test room');
  assert.equal(await win.textContent('#fileName'), path.join(levels, 'test-room.json')); ok('the editor opened it from there');
  assert.equal(await win.isHidden('#downloadBtn'), true); assert.equal(await win.isVisible('#saveAsBtn'), true); ok('desktop buttons: Save, Save As, no Download');

  // Save As: answer the dialog with a new file in the Levels folder.
  const target = path.join(levels, 'my-level.json');
  await app.evaluate(({ dialog }, p) => { dialog.showSaveDialog = async () => ({ canceled: false, filePath: p }); }, target);
  await win.fill('#lvName', 'My level'); await win.press('#lvName', 'Tab');
  await win.click('#saveAsBtn');
  await win.waitForTimeout(300);
  assert.equal(JSON.parse(fs.readFileSync(target, 'utf8')).name, 'My level'); ok('Save As writes the file');
  assert.match(await win.title(), /^my-level\.json - Megametroidvania/); ok('the window title shows the file');

  // Change something, then Ctrl+S saves back to the same file.
  await win.click('[data-tool=kicker]');
  const box = await (await win.$('#game')).boundingBox(), k = box.width / 960;
  await win.mouse.click(box.x + (34 * 16 + 8) * k, box.y + (29 * 16 + 8) * k);   // an empty tile in view
  assert.match(await win.title(), /\*/); ok('unsaved changes show in the title');
  await win.keyboard.press('Control+S');
  await win.waitForTimeout(300);
  assert.ok(JSON.parse(fs.readFileSync(target, 'utf8')).objects.some(o => o.type === 'kicker' && o.x === 34)); ok('Ctrl+S saves to the same file');
  assert.doesNotMatch(await win.title(), /\*/); ok('and the title shows it is saved');

  // Open: answer the dialog with the test room.
  await app.evaluate(({ dialog }, p) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [p] }); }, path.join(levels, 'test-room.json'));
  await win.click('#openBtn');
  await win.waitForTimeout(300);
  assert.equal((await win.evaluate(() => JSON.parse(localStorage.getItem('ag-editor-level')))).name, 'Test room'); ok('Open loads a level file');

  // Play and edit.
  await (await win.$('#game')).click({ position: { x: 300, y: 300 }, button: 'middle' });
  await win.keyboard.press('Tab');
  assert.equal(await win.getAttribute('body', 'data-mode'), 'play');
  await win.keyboard.down('ArrowRight'); await win.waitForTimeout(400); await win.keyboard.up('ArrowRight');
  await win.screenshot({ path: path.join(os.tmpdir(), 'mmv-desktop.png') });
  await win.keyboard.press('Tab');
  assert.equal(await win.getAttribute('body', 'data-mode'), 'edit'); ok('Tab switches between playing and editing');

  // The page can't write files outside the Levels folder or ones picked in a dialog.
  const refused = await win.evaluate(() => window.desktop.save('/tmp/elsewhere.json', '{}').then(() => false, () => true));
  assert.ok(refused); ok('saving anywhere else without a dialog is refused');

  assert.deepEqual(errs, []); ok('no errors and no network requests failed (works offline)');
  await app.close();
  console.log('\nDesktop smoke test passed. Screenshot:', path.join(os.tmpdir(), 'mmv-desktop.png'));
})().catch(e => { console.error('FAILED:', e.message); process.exit(1); });
