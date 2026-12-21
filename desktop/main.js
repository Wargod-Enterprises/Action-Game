// Megametroidvania desktop app (Electron): the level editor and game as a Windows program.
// - Runs offline: the game files ship inside the app and are served from app://game/.
// - Levels live in Documents\Megametroidvania\Levels; Open, Save and Save As use normal
//   Windows file dialogs that start there.
// - Opens straight into the editor (editor.html), with Play/Edit switching as on the web.
const { app, BrowserWindow, protocol, net, ipcMain, dialog, Menu, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');

const APP_DIR = path.join(__dirname, 'app');
const TITLE = 'Megametroidvania Level Editor';
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

// (MEGAMETROIDVANIA_LEVELS can point the app at another folder, for tests.)
const levelsDir = () => process.env.MEGAMETROIDVANIA_LEVELS || path.join(app.getPath('documents'), 'Megametroidvania', 'Levels');
const stateFile = () => path.join(app.getPath('userData'), 'state.json');
function readState() { try { return JSON.parse(fs.readFileSync(stateFile(), 'utf8')); } catch { return {}; } }
function writeState(st) { try { fs.writeFileSync(stateFile(), JSON.stringify(st)); } catch { /* ignore */ } }

// First run: make the Levels folder and copy the levels that ship with the game into it.
function ensureLevels() {
  const dir = levelsDir();
  fs.mkdirSync(dir, { recursive: true });
  const shipped = path.join(APP_DIR, 'levels');
  for (const f of fs.existsSync(shipped) ? fs.readdirSync(shipped) : []) {
    const to = path.join(dir, f);
    if (f.endsWith('.json') && !fs.existsSync(to)) fs.copyFileSync(path.join(shipped, f), to);
  }
}

// Level files the page may read or write: ones in the Levels folder, or ones picked in a dialog.
const allowed = new Set();
const isLevelFile = p => typeof p === 'string' && p.toLowerCase().endsWith('.json');
const mayUse = p => isLevelFile(p) && (allowed.has(path.resolve(p)) || path.resolve(p).startsWith(path.resolve(levelsDir()) + path.sep));
function remember(p) { allowed.add(path.resolve(p)); writeState({ ...readState(), lastFile: path.resolve(p) }); return path.resolve(p); }
const safeName = n => (String(n || 'level').replace(/[^a-z0-9-]+/gi, '-').replace(/^-+|-+$/g, '') || 'level') + '.json';

let win = null;
function registerIpc() {
  ipcMain.handle('levels:folder', () => levelsDir());
  ipcMain.handle('levels:last', () => {
    const p = readState().lastFile;
    if (!p || !isLevelFile(p) || !fs.existsSync(p)) return null;
    allowed.add(p);
    return { path: p, text: fs.readFileSync(p, 'utf8') };
  });
  ipcMain.handle('levels:read', (e, p) => (mayUse(p) && fs.existsSync(p) ? { path: path.resolve(p), text: fs.readFileSync(p, 'utf8') } : null));
  ipcMain.handle('levels:open', async () => {
    const r = await dialog.showOpenDialog(win, { title: 'Open a level', defaultPath: levelsDir(), filters: [{ name: 'Levels', extensions: ['json'] }], properties: ['openFile'] });
    if (r.canceled || !r.filePaths[0]) return null;
    const p = remember(r.filePaths[0]);
    return { path: p, text: fs.readFileSync(p, 'utf8') };
  });
  ipcMain.handle('levels:saveAs', async (e, name, text) => {
    const r = await dialog.showSaveDialog(win, { title: 'Save the level', defaultPath: path.join(levelsDir(), safeName(name)), filters: [{ name: 'Levels', extensions: ['json'] }] });
    if (r.canceled || !r.filePath) return null;
    const p = r.filePath.toLowerCase().endsWith('.json') ? r.filePath : r.filePath + '.json';
    fs.writeFileSync(p, String(text), 'utf8');
    return remember(p);
  });
  ipcMain.handle('levels:save', (e, p, text) => {
    if (!mayUse(p)) throw new Error('That file was not opened or saved here; use Save As.');
    fs.writeFileSync(p, String(text), 'utf8');
    return remember(p);
  });
  ipcMain.handle('levels:showFolder', () => shell.openPath(levelsDir()));
}

function menu() {
  // The editor page handles these shortcuts itself (so they work the same everywhere);
  // the menu shows them and runs the same commands when clicked.
  const send = cmd => () => win && win.webContents.send('menu', cmd);
  return Menu.buildFromTemplate([
    { label: 'File', submenu: [
      { label: 'New level', accelerator: 'CmdOrCtrl+N', registerAccelerator: false, click: send('new') },
      { label: 'Open…', accelerator: 'CmdOrCtrl+O', registerAccelerator: false, click: send('open') },
      { label: 'Save', accelerator: 'CmdOrCtrl+S', registerAccelerator: false, click: send('save') },
      { label: 'Save As…', accelerator: 'CmdOrCtrl+Shift+S', registerAccelerator: false, click: send('saveAs') },
      { type: 'separator' },
      { label: 'Open the Levels folder', click: () => shell.openPath(levelsDir()) },
      { type: 'separator' },
      { role: 'quit', label: 'Exit' },
    ] },
    { label: 'View', submenu: [{ role: 'togglefullscreen' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'reload' }, { role: 'toggleDevTools' }] },
  ]);
}

app.whenReady().then(() => {
  ensureLevels();
  // Serve the game files from inside the app (works offline, and ES modules load normally).
  protocol.handle('app', req => {
    const rel = decodeURIComponent(new URL(req.url).pathname);
    const file = path.normalize(path.join(APP_DIR, rel));
    if (!file.startsWith(APP_DIR + path.sep) || !fs.existsSync(file)) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
  registerIpc();
  Menu.setApplicationMenu(menu());
  win = new BrowserWindow({
    width: 1440, height: 1000, title: TITLE, backgroundColor: '#121418', show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  // Stay inside the app: no new windows, no browsing away to the web.
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://')) e.preventDefault(); });
  win.once('ready-to-show', () => win.show());
  win.loadURL('app://game/editor.html');
});
app.on('window-all-closed', () => app.quit());
