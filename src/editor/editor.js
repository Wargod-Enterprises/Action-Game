import { T, VW, VH } from '../config/constants.js';
import { ENEMIES } from '../config/enemies.js';
import { loadSettings } from '../config/settings.js';
import { createGame, update } from '../game.js';
import { snapCamera } from '../world/camera.js';
import { draw } from '../render/renderer.js';
import { startLoop } from '../core/loop.js';
import { listenKeyboard, firstGamepad, readDevices } from '../input/devices.js';
import { EditorModel, TOOLS, toolById, OBJECT_SETTINGS, newLevel } from './model.js';
import { drawEditor, drawToolIcon } from './view.js';
import * as files from './files.js';
import { Level } from '../world/level.js';
import { resetRoom } from '../game.js';
import { mountTuningBoard, addTuningStyles } from '../dev/tuning-board.js';

// The level editor page: Mega Man Maker style. Pick from the palette, click to place,
// Tab (or the controller's View button) switches between editing and playing at any spot.

const VIEW_BUTTON = 8;   // standard gamepad: View / Back / Select
const SCROLL = 10;       // pixels per frame when scrolling with the arrow keys

export async function startEditor(el) {
  const g = el.canvas.getContext('2d');
  const cfg = loadSettings();
  const kb = listenKeyboard(window);
  const S = {
    model: null, mode: 'edit', game: null,
    camX: 0, camY: 0, frame: 0, tool: toolById('solid'),
    hover: null, selected: null, grid: true,
    action: null,          // current mouse action: 'paint', 'erase', 'move', 'pan'
    last: null,            // last painted tile during a drag
    dirty: false,          // changed since last saved to a file
    filePath: null,        // desktop app: the file this level was opened from or saved to
    drag: null, grab: null, // dragging out a camera zone; where an object being moved was grabbed
    padView: false,
  };

  // ---------- loading ----------
  const D = window.desktop || null;   // set inside the Windows desktop app (desktop/preload.js)
  async function initialLevel() {
    const name = new URLSearchParams(location.search).get('level');
    if (name) return { level: await files.fetchLevel(name), dirty: false, path: null };
    const saved = files.loadAutosave();
    if (saved) return { level: saved, dirty: localStorage.getItem('ag-editor-dirty') === '1', path: localStorage.getItem('ag-editor-path') || null };
    if (D) {
      const last = await D.last();
      if (last) return { level: Level.fromJSON(JSON.parse(last.text)), dirty: false, path: last.path };
      const tr = await desktopTestRoom();
      if (tr) return tr;
    }
    return { level: await files.fetchLevel('test-room'), dirty: false, path: null };
  }
  // The copy of the test room in the Levels folder (the app puts it there on first run).
  async function desktopTestRoom() {
    const dir = await D.levelsFolder(), sep = dir.includes('\\') ? '\\' : '/';
    const r = await D.read(dir + sep + 'test-room.json');
    return r ? { level: Level.fromJSON(JSON.parse(r.text)), dirty: false, path: r.path } : null;
  }
  function useLevel(level, dirty = false) {
    if (S.mode === 'play') toEdit();
    S.model = new EditorModel(level);
    S.model.onChange = () => { setDirty(true); files.autosave(S.model.level); showLevelSettings(); showProps(); };
    S.selected = null; S.camX = 0; S.camY = Math.max(0, level.pixelHeight - VH);
    files.autosave(level);
    setDirty(dirty);
    showLevelSettings(); showProps();
  }
  function setFilePath(p) {
    S.filePath = p || null;
    try { if (p) localStorage.setItem('ag-editor-path', p); else localStorage.removeItem('ag-editor-path'); } catch (e) { /* ignore */ }
    showLevelSettings();
  }
  function updateTitle() {
    const name = S.filePath ? S.filePath.split(/[\\/]/).pop() : files.fileName(S.model.level);
    document.title = `${name}${S.dirty ? ' *' : ''} - Megametroidvania Level Editor`;
  }
  function setDirty(d) {
    S.dirty = d;
    if (S.model) updateTitle();
    try { localStorage.setItem('ag-editor-dirty', d ? '1' : '0'); } catch (e) { /* ignore */ }
    el.fileStatus.dataset.dirty = d ? '1' : '';
    if (d) el.fileStatus.textContent = 'Changed since the last save to a file. Your work is also kept in this browser.';
  }
  const okToReplace = () => !S.dirty || confirm('Replace the level you are working on? Changes not saved to a file will be lost.');

  // ---------- view ----------
  function clampCam() {
    const L = S.model.level;
    S.camX = Math.max(0, Math.min(Math.max(0, L.pixelWidth - VW), S.camX));
    S.camY = Math.max(0, Math.min(Math.max(0, L.pixelHeight - VH), S.camY));
  }
  function worldPoint(e) {
    const r = el.canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (VW / r.width) + S.camX, y: (e.clientY - r.top) * (VH / r.height) + S.camY };
  }
  function showHover() {
    if (S.mode === 'play') { el.status.textContent = 'Playing. Tab (or View on a controller) goes back to editing here.'; return; }
    const h = S.hover;
    const hint = {
      zone: 'drag a box where the camera may scroll up and down (a click makes one view)',
      limit: "click a grid line: the camera's edge stops there",
      door: 'click the floor where the door stands',
    }[S.tool.kind];
    if (hint) { el.status.textContent = (h ? `Tile ${Math.floor(h.x / T)}, ${Math.floor(h.y / T)} · ` : '') + `${S.tool.name}: ${hint}`; return; }
    el.status.textContent = h ? `Tile ${Math.floor(h.x / T)}, ${Math.floor(h.y / T)} · ${S.tool.name}` : S.tool.name;
  }

  // ---------- edit and play ----------
  function toPlay() {
    if (S.action) endAction();
    const L = S.model.level;
    const p = S.hover || { x: S.camX + VW / 2, y: S.camY + VH / 2 };
    S.game = createGame({ level: L, cfg, fxSeed: (Math.random() * 1e9) | 0 });
    Object.assign(S.game.player, S.model.playSpot(p.x, p.y));
    snapCamera(S.game);
    S.mode = 'play';
    el.modeBtn.textContent = 'Edit (Tab)';
    el.root.dataset.mode = 'play';
    el.canvas.focus();
    showHover();
  }
  function toEdit() {
    if (S.game) { S.camX = S.game.camX; S.camY = S.game.camY; }
    S.model.level.blockers = null;   // doors are only solid while playing
    S.game = null; S.mode = 'edit';
    el.modeBtn.textContent = 'Play here (Tab)';
    el.root.dataset.mode = 'edit';
    clampCam(); showHover();
  }
  const toggleMode = () => (S.mode === 'edit' ? toPlay() : toEdit());

  // ---------- mouse ----------
  function paintLine(a, b) {   // fills in tiles between two points of a fast drag
    const c0 = Math.floor(a.x / T), r0 = Math.floor(a.y / T), c1 = Math.floor(b.x / T), r1 = Math.floor(b.y / T);
    const n = Math.max(Math.abs(c1 - c0), Math.abs(r1 - r0), 1);
    for (let i = 1; i <= n; i++) {
      const x = (c0 + (c1 - c0) * i / n + 0.5) * T, y = (r0 + (r1 - r0) * i / n + 0.5) * T;
      if (S.action === 'paint') S.model.apply(S.tool, x, y); else S.model.eraseAt(x, y);
    }
  }
  function endAction() {
    if (S.action !== 'pan') S.model.end();
    S.action = null; S.last = null; S.drag = null; S.grab = null;
  }
  el.canvas.addEventListener('pointerdown', e => {
    el.canvas.focus();
    if (S.mode !== 'edit') return;
    el.canvas.setPointerCapture(e.pointerId);
    const p = worldPoint(e);
    S.hover = p;
    if (e.button === 1) { S.action = 'pan'; S.last = { cx: e.clientX, cy: e.clientY }; e.preventDefault(); return; }
    S.model.begin();
    if (e.button === 2) { S.action = 'erase'; S.model.eraseAt(p.x, p.y); S.last = p; S.selected = null; showProps(); return; }
    if (e.button !== 0) return;
    if (S.tool.kind === 'select') {
      const hit = S.model.hitTest(p.x, p.y);
      S.selected = hit;
      S.action = hit === null ? null : 'move';
      S.grab = S.model.grabOffset(hit, p.x, p.y);
      if (hit === null) S.model.end();
      showProps();
      return;
    }
    if (S.tool.kind === 'zone') { S.action = 'zone'; S.drag = { x0: p.x, y0: p.y }; return; }   // finished on pointerup
    const placed = S.model.apply(S.tool, p.x, p.y);
    if (S.tool.kind === 'tile') { S.action = 'paint'; S.last = p; return; }
    if (placed !== null) S.selected = placed;
    else if (S.tool.kind === 'start') S.selected = 'start';
    S.model.end();
    showProps(); showHover();
    if (S.tool.kind === 'sign' && placed !== null) setTimeout(() => el.props.querySelector('input[data-key=text]')?.select(), 0);
  });
  el.canvas.addEventListener('pointermove', e => {
    if (S.mode !== 'edit') return;
    const p = worldPoint(e);
    S.hover = p;
    if (S.action === 'pan') {
      const r = el.canvas.getBoundingClientRect(), k = VW / r.width;
      S.camX -= (e.clientX - S.last.cx) * k; S.camY -= (e.clientY - S.last.cy) * k;
      S.last = { cx: e.clientX, cy: e.clientY }; clampCam();
    } else if (S.action === 'paint' || S.action === 'erase') { paintLine(S.last, p); S.last = p; }
    else if (S.action === 'move') S.model.moveTo(S.selected, p.x, p.y, S.grab);
    showHover();
  });
  el.canvas.addEventListener('pointerup', e => {
    if (S.action === 'zone') {   // a drag makes a zone that size; a click makes one view
      const p = worldPoint(e), d = S.drag;
      const dragged = Math.abs(p.x - d.x0) >= T || Math.abs(p.y - d.y0) >= T;
      S.selected = dragged ? S.model.placeZone(d.x0, d.y0, p.x, p.y) : S.model.apply(S.tool, d.x0, d.y0);
    }
    if (S.action) { endAction(); showProps(); showHover(); }
  });
  el.canvas.addEventListener('pointercancel', () => { if (S.action) endAction(); });
  el.canvas.addEventListener('pointerleave', () => { if (!S.action) { S.hover = null; showHover(); } });
  el.canvas.addEventListener('contextmenu', e => e.preventDefault());
  el.canvas.addEventListener('auxclick', e => e.preventDefault());
  el.canvas.addEventListener('wheel', e => {
    if (S.mode !== 'edit') return;
    e.preventDefault();
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (e.shiftKey) S.camY += d; else S.camX += d;
    clampCam();
  }, { passive: false });

  // ---------- keyboard ----------
  const typing = t => t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT');
  window.addEventListener('keydown', e => {
    if (typing(e.target)) return;
    if (e.key === 'Tab') { e.preventDefault(); toggleMode(); return; }
    if (S.mode !== 'edit') return;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? S.model.redo() : S.model.undo(); S.selected = null; showProps(); }
    else if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); S.model.redo(); S.selected = null; showProps(); }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && typeof S.selected === 'number') { e.preventDefault(); deleteSelected(); }
    else if (e.key === 'Escape') { S.selected = null; showProps(); }
  });

  // ---------- palette ----------
  el.palette.innerHTML = '';
  for (const tool of TOOLS) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'tool'; b.dataset.tool = tool.id; b.title = tool.name; b.setAttribute('aria-label', tool.name);
    const c = document.createElement('canvas'); c.width = 44; c.height = 44;
    drawToolIcon(c.getContext('2d'), tool, 44, cfg);
    const name = document.createElement('span'); name.textContent = tool.name;
    b.append(c, name);
    b.addEventListener('click', () => { selectTool(tool.id); el.canvas.focus(); });
    el.palette.append(b);
  }
  function selectTool(id) {
    S.tool = toolById(id);
    for (const b of el.palette.querySelectorAll('.tool')) b.setAttribute('aria-pressed', String(b.dataset.tool === id));
    if (S.tool.kind !== 'select' && S.mode === 'edit') { S.selected = null; showProps(); }
    showHover();
  }

  // ---------- settings of the selected object ----------
  function deleteSelected() {
    const i = S.selected;
    if (typeof i !== 'number') return;
    S.model.edit(() => S.model.level.objects.splice(i, 1));
    S.selected = null; showProps();
  }
  function showProps() {
    if (!S.model) return;
    const L = S.model.level, sel = S.selected, box = el.props;
    box.innerHTML = '';
    const h = document.createElement('h3');
    const p = document.createElement('p'); p.className = 'note';
    if (sel === null || sel === undefined || (sel !== 'start' && !L.objects[sel])) {
      h.textContent = 'Nothing selected';
      p.textContent = 'Use the Select tool (the arrow) and click something in the level to see and change its settings. Placing an enemy, grapple point or sign selects it too.';
      box.append(h, p); return;
    }
    if (sel === 'start') {
      h.textContent = 'Start point';
      p.textContent = `Tile ${L.start.x}, ${L.start.y}. The hero starts here, and comes back here after falling out of the level. Drag it with the Select tool to move it.`;
      box.append(h, p); return;
    }
    const o = L.objects[sel];
    const NAMES = { hook: 'Grapple point', sign: 'Sign', zone: 'Camera zone', limit: 'Scroll limit', door: 'Door' };
    const ABOUT = {
      zone: 'Inside this box the camera may scroll up and down, and stays inside the box. Outside zones the camera only scrolls sideways.',
      limit: "The camera's edge stops at this line while the hero is on one side of it. When he crosses, the camera catches up.",
      door: 'Solid until the hero walks into it. Then it opens, the camera scrolls through while he walks in, and it closes behind him.',
    };
    h.textContent = ENEMIES[o.type]?.name || NAMES[o.type] || o.type;
    const where = o.type === 'hook' || o.type === 'limit' ? `Grid ${o.x}, ${o.y}` : `Tile ${o.x}, ${o.type === 'sign' ? o.y - 1 : o.y}`;
    p.textContent = `${ABOUT[o.type] ? ABOUT[o.type] + ' ' : ''}${where}. Drag it with the Select tool to move it.`;
    box.append(h, p);
    for (const s of OBJECT_SETTINGS[o.type] || []) {
      const lab = document.createElement('label'); lab.className = 'field';
      const t = document.createElement('span'); t.textContent = s.label;
      let input;
      if (s.options) {
        input = document.createElement('select');
        for (const [v, n] of s.options) input.append(new Option(n, v, false, o[s.key] === v));
        input.addEventListener('change', () => S.model.setSetting(sel, s.key, input.value));
      } else if (s.number) {
        input = document.createElement('input'); input.type = 'number'; input.min = s.min ?? 0; input.value = o[s.key];
        input.addEventListener('change', () => { S.model.setSetting(sel, s.key, input.value); input.value = o[s.key]; });
      } else {
        input = document.createElement('input'); input.type = 'text'; input.value = o[s.key] || '';
        // Typing shows in the level as you go; the whole edit is one undo step.
        input.addEventListener('focus', () => S.model.begin());
        input.addEventListener('input', () => { o[s.key] = input.value; });
        input.addEventListener('blur', () => S.model.end());
        input.addEventListener('keydown', e => { if (e.key === 'Enter') input.blur(); });
      }
      input.dataset.key = s.key;
      lab.append(t, input); box.append(lab);
    }
    const del = document.createElement('button'); del.type = 'button'; del.textContent = 'Delete'; del.className = 'danger';
    del.addEventListener('click', () => { deleteSelected(); el.canvas.focus(); });
    box.append(del);
  }

  // ---------- level settings ----------
  function showLevelSettings() {
    const L = S.model.level;
    if (document.activeElement !== el.lvName) el.lvName.value = L.name;
    el.lvW.value = L.width; el.lvH.value = L.height;
    el.fileName.textContent = S.filePath || (D ? `${files.fileName(L)} (not saved yet)` : files.fileName(L));
    updateTitle();
  }
  el.lvName.addEventListener('change', () => {
    const v = el.lvName.value.trim() || 'Untitled';
    if (v !== S.model.level.name) S.model.edit(() => { S.model.level.name = v; });
  });
  el.lvApply.addEventListener('click', () => {
    const ok = S.model.resize(+el.lvW.value, +el.lvH.value, { fromLeft: el.lvLeft.checked, fromTop: el.lvTop.checked });
    if (!ok) showLevelSettings();
    S.selected = null; showProps(); clampCam(); el.canvas.focus();
  });

  // ---------- toolbar ----------
  el.modeBtn.addEventListener('click', () => toggleMode());
  el.undoBtn.addEventListener('click', () => { S.model.undo(); S.selected = null; showProps(); el.canvas.focus(); });
  el.redoBtn.addEventListener('click', () => { S.model.redo(); S.selected = null; showProps(); el.canvas.focus(); });
  el.gridToggle.addEventListener('change', () => { S.grid = el.gridToggle.checked; el.canvas.focus(); });

  // ---------- files ----------
  const say = (msg, isError) => { el.fileStatus.textContent = msg; el.fileStatus.className = isError ? 'note err' : 'note'; };
  const levelOf = text => Level.fromJSON(JSON.parse(text));
  async function save(asNew) {
    if (S.mode === 'play') toEdit();
    try {
      if (D) {   // desktop: Save writes the file it came from; the first Save (or Save As) asks where
        const text = S.model.level.toText();
        const p = !asNew && S.filePath ? await D.save(S.filePath, text) : await D.saveAs(S.model.level.name, text);
        if (!p) return;
        setFilePath(p); setDirty(false); say(`Saved to ${p}.`);
      } else if (files.canSaveToFolder()) {
        const where = await files.saveToFolder(S.model.level, { choose: asNew });
        if (!where) return;
        setDirty(false);
        say(files.folderName() === 'levels'
          ? `Saved to ${where}.`
          : `Saved to ${where}. For the game to find it, save into the repo's levels folder.`);
      } else {
        const name = files.download(S.model.level);
        setDirty(false);
        say(`Downloaded ${name}. Upload it to the levels folder on GitHub to add it to the game.`);
      }
    } catch (e) { say('Saving failed: ' + e.message, true); }
  }
  async function open() {
    if (!D) { el.openInput.click(); return; }
    if (!okToReplace()) return;
    try {
      const r = await D.open();
      if (!r) return;
      useLevel(levelOf(r.text)); setFilePath(r.path); say(`Opened ${r.path}.`);
    } catch (e) { say("Couldn't open that level: " + e.message, true); }
  }
  function newFile() { if (okToReplace()) { useLevel(newLevel()); setFilePath(null); say('New level. Give it a name, then build. Save asks where to put it.'); } }
  el.saveBtn.addEventListener('click', () => save(false));
  el.saveAsBtn.hidden = !D;
  el.saveAsBtn.addEventListener('click', () => save(true));
  el.folderBtn.hidden = !!D || !files.canSaveToFolder();
  el.folderBtn.addEventListener('click', () => save(true));
  el.downloadBtn.hidden = !!D;
  el.downloadBtn.addEventListener('click', () => { const n = files.download(S.model.level); setDirty(false); say(`Downloaded ${n}.`); });
  el.levelsBtn.hidden = !D;
  el.levelsBtn.addEventListener('click', () => D.showFolder());
  el.newBtn.addEventListener('click', newFile);
  el.openBtn.addEventListener('click', open);
  el.openInput.addEventListener('change', async () => {
    const f = el.openInput.files[0]; el.openInput.value = '';
    if (!f || !okToReplace()) return;
    try { useLevel(await files.readFile(f)); setFilePath(null); say(`Opened ${f.name}.`); }
    catch (e) { say(`Couldn't open ${f.name}: ${e.message}`, true); }
  });
  el.testRoomBtn.addEventListener('click', async () => {
    if (!okToReplace()) return;
    try {
      const tr = D ? await desktopTestRoom() : null;
      if (tr) { useLevel(tr.level); setFilePath(tr.path); say(`Opened ${tr.path}.`); }
      else { useLevel(await files.fetchLevel('test-room')); setFilePath(null); say('Opened the test room from the game.'); }
    } catch (e) { say(e.message, true); }
  });
  const commands = { new: newFile, open, save: () => save(false), saveAs: () => save(true) };
  window.addEventListener('keydown', e => {   // Ctrl+S save, Ctrl+Shift+S save as, Ctrl+O open, Ctrl+N new
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const k = e.key.toLowerCase();
    const cmd = k === 's' ? (e.shiftKey ? 'saveAs' : 'save') : k === 'o' ? 'open' : k === 'n' && D ? 'new' : null;
    if (cmd) { e.preventDefault(); commands[cmd](); }
  });
  if (D) {
    document.getElementById('testRoomLink')?.remove();   // no Back button in the app: stay in the editor
    D.onMenu(cmd => commands[cmd]?.());
    D.levelsFolder().then(dir => { el.fileHelp.textContent = `Levels are kept in ${dir}. Open and Save start there. Ctrl+S saves, Ctrl+Shift+S saves as, Ctrl+O opens, Ctrl+N starts a new level.`; });
  }

  // ---------- tuning board ----------
  if (el.board) {
    addTuningStyles();
    mountTuningBoard(el.board, { cfg, onReset: () => { if (S.game) resetRoom(S.game); }, backToGame: () => el.canvas.focus() });
  }

  // ---------- start ----------
  const first = await initialLevel();
  S.filePath = first.path || null;
  useLevel(first.level, first.dirty);
  setFilePath(S.filePath);
  if (!first.dirty) say(files.canSaveToFolder()
    ? 'Save writes the level file into a folder you pick (pick the repo\'s levels folder).'
    : 'Save downloads the level file. Your work is also kept in this browser.');
  selectTool('solid');
  toEdit();

  startLoop(() => {
    S.frame++;
    const pad = firstGamepad();
    const view = !!(pad && pad.buttons[VIEW_BUTTON] && pad.buttons[VIEW_BUTTON].pressed);
    if (view && !S.padView) toggleMode();
    S.padView = view;
    if (S.mode === 'play') update(S.game, readDevices(kb.keys, pad));
    else {
      const k = kb.keys;
      if (k.l || k.r || k.u || k.d) {
        S.camX += ((k.r ? 1 : 0) - (k.l ? 1 : 0)) * SCROLL; S.camY += ((k.d ? 1 : 0) - (k.u ? 1 : 0)) * SCROLL;
        clampCam();
      }
    }
  }, () => {
    if (S.mode === 'play') draw(g, S.game);
    else drawEditor(g, { model: S.model, camX: S.camX, camY: S.camY, frame: S.frame, cfg, tool: S.tool, hover: S.hover, selected: S.selected, grid: S.grid, drag: S.drag });
    g.font = '700 12px "Chakra Petch",sans-serif'; g.textAlign = 'right';
    g.fillStyle = '#000'; g.fillText(S.mode === 'play' ? 'PLAYING · TAB TO EDIT' : 'EDITING · TAB TO PLAY', VW - 11, 23);
    g.fillStyle = S.mode === 'play' ? '#4dd68a' : '#ffb27a'; g.fillText(S.mode === 'play' ? 'PLAYING · TAB TO EDIT' : 'EDITING · TAB TO PLAY', VW - 12, 22);
    g.textAlign = 'left';
  });
  return S;
}
