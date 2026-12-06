import { T, STAND_H, PLAYER_W, SCREEN_COLS, SCREEN_ROWS, VW, VH } from '../config/constants.js';
import { ENEMIES } from '../config/enemies.js';
import { Level, EMPTY, SOLID, PLATFORM, ENEMY_TYPES } from '../world/level.js';
import { solidBox } from '../world/collision.js';

// Level editing without any page or drawing: the palette tools, placing, erasing, moving,
// resizing, undo and redo. The editor page (editor.js) calls these; tests call them directly.

// Palette tools. kind: 'tile', 'enemy', 'hook', 'start', 'sign' or 'select'.
export const TOOLS = [
  { id: 'select', name: 'Select and move', kind: 'select' },
  { id: 'screens', name: 'Screens and connections', kind: 'screen' },
  { id: 'solid', name: 'Solid block', kind: 'tile', tile: SOLID },
  { id: 'platform', name: 'Drop-through platform', kind: 'tile', tile: PLATFORM },
  { id: 'eraser', name: 'Eraser', kind: 'tile', tile: EMPTY },
  { id: 'soldier-high', name: 'Soldier (shoots high)', kind: 'enemy', type: 'soldier', settings: { aim: 'high' } },
  { id: 'soldier-low', name: 'Soldier (shoots low)', kind: 'enemy', type: 'soldier', settings: { aim: 'low' } },
  { id: 'drone', name: 'Drone', kind: 'enemy', type: 'drone' },
  { id: 'heavy', name: 'Heavy', kind: 'enemy', type: 'heavy' },
  { id: 'fighter', name: 'Fighter', kind: 'enemy', type: 'fighter' },
  { id: 'kicker', name: 'Kicker', kind: 'enemy', type: 'kicker' },
  { id: 'hook', name: 'Grapple point', kind: 'hook' },
  { id: 'start', name: 'Start point', kind: 'start' },
  { id: 'sign', name: 'Sign', kind: 'sign' },
];
export const toolById = id => TOOLS.find(t => t.id === id);

// Settings each object type has, for the settings panel.
export const OBJECT_SETTINGS = {
  soldier: [{ key: 'aim', label: 'Shoots', options: [['high', 'High (crouch under)'], ['low', 'Low (jump over)']] }],
  sign: [{ key: 'text', label: 'Text', text: true }],
};

const SIGN_FONT_W = 6.6;   // average width of one sign letter, for clicking on signs

export function newLevel(width = 60, height = 34) {
  const lv = new Level(width, height);
  lv.name = 'New level';
  lv.fill(0, height - 4, width, 4, SOLID);
  lv.start = { x: 3, y: height - 5 };
  lv.screens = [{ x: 0, y: 0 }];   // new levels start with one screen on
  return lv;
}

export function slug(name) {
  return String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'level';
}

export class EditorModel {
  constructor(level) {
    this.level = level;
    this.undoStack = []; this.redoStack = [];
    this.pending = null;
    this.onChange = null;   // called after every change (autosave, redraw)
  }

  snapshot() { return JSON.stringify(this.level.toJSON()); }
  restore(text) {
    const lv = Level.fromJSON(JSON.parse(text));
    Object.assign(this.level, { name: lv.name, width: lv.width, height: lv.height, map: lv.map, start: lv.start, objects: lv.objects, screens: lv.screens });
  }

  // An edit (a click, or a whole drag) is one undo step: begin() before, end() after.
  begin() { if (this.pending === null) this.pending = this.snapshot(); }
  end() {
    if (this.pending === null) return false;
    const before = this.pending; this.pending = null;
    if (before === this.snapshot()) return false;
    this.undoStack.push(before);
    if (this.undoStack.length > 200) this.undoStack.shift();
    this.redoStack.length = 0;
    this.changed();
    return true;
  }
  // One complete edit in one call.
  edit(fn) { this.begin(); const r = fn(); this.end(); return r; }
  changed() { this.onChange?.(); }

  undo() {
    if (!this.undoStack.length) return false;
    this.redoStack.push(this.snapshot()); this.restore(this.undoStack.pop()); this.changed();
    return true;
  }
  redo() {
    if (!this.redoStack.length) return false;
    this.undoStack.push(this.snapshot()); this.restore(this.redoStack.pop()); this.changed();
    return true;
  }

  // ---- finding things ----
  inside(c, r) { return c >= 0 && r >= 0 && c < this.level.width && r < this.level.height; }

  objectBox(o) {
    if (ENEMY_TYPES.includes(o.type)) return this.level.enemyBox(o);
    if (o.type === 'hook') return { x: o.x * T - 8, y: o.y * T - 8, w: 16, h: 16 };
    if (o.type === 'sign') return { x: o.x * T, y: o.y * T - 13, w: Math.max(16, (o.text || '').length * SIGN_FONT_W), h: 16 };
    return null;
  }
  startBox() { const p = this.level.startPosition(STAND_H); return { x: p.x, y: p.y, w: PLAYER_W, h: STAND_H }; }

  // What is under a point (pixels): an object index, 'start', or null. Topmost first.
  hitTest(px, py) {
    const inBox = b => b && px >= b.x && px < b.x + b.w && py >= b.y && py < b.y + b.h;
    const objs = this.level.objects;
    for (let i = objs.length - 1; i >= 0; i--) if (objs[i].type !== 'sign' && inBox(this.objectBox(objs[i]))) return i;
    if (inBox(this.startBox())) return 'start';
    for (let i = objs.length - 1; i >= 0; i--) if (objs[i].type === 'sign' && inBox(this.objectBox(objs[i]))) return i;
    return null;
  }

  // ---- placing ----
  // Uses the tool at a point in pixels. Returns the index of a new object, or null.
  apply(tool, px, py) {
    const c = Math.floor(px / T), r = Math.floor(py / T);
    const L = this.level;
    if (tool.kind === 'screen') return this.screenClick(px, py);
    // Placing anything in a screen that is off switches it on (Mega Man Maker does the same).
    if (tool.kind !== 'select' && !(tool.kind === 'tile' && tool.tile === EMPTY) && this.inside(c, r)) this.turnOnScreenAt(px, py);
    switch (tool.kind) {
      case 'tile':
        if (this.inside(c, r)) L.setTile(c, r, tool.tile);
        return null;
      case 'enemy': {
        if (!this.inside(c, r)) return null;
        this.removeWhere(o => ENEMY_TYPES.includes(o.type) && o.x === c && o.y === r);   // one enemy per tile
        L.objects.push(Object.assign({ type: tool.type, x: c, y: r }, tool.settings || {}));
        return L.objects.length - 1;
      }
      case 'hook': {   // grapple points sit on grid corners
        const x = Math.round(px / T), y = Math.round(py / T);
        if (x < 0 || y < 0 || x > L.width || y > L.height) return null;
        this.removeWhere(o => o.type === 'hook' && o.x === x && o.y === y);
        L.objects.push({ type: 'hook', x, y });
        return L.objects.length - 1;
      }
      case 'start':
        if (this.inside(c, r)) L.start = { x: c, y: r };
        return null;
      case 'sign':
        if (!this.inside(c, r)) return null;
        L.objects.push({ type: 'sign', x: c, y: r + 1, text: 'Sign' });   // text sits on the bottom of the tile
        return L.objects.length - 1;
    }
    return null;
  }

  removeWhere(test) {
    const before = this.level.objects.length;
    this.level.objects = this.level.objects.filter(o => !test(o));
    return before !== this.level.objects.length;
  }

  // Right-click: remove the object under the point, or else clear the tile.
  eraseAt(px, py) {
    const hit = this.hitTest(px, py);
    if (typeof hit === 'number') { this.level.objects.splice(hit, 1); return 'object'; }
    const c = Math.floor(px / T), r = Math.floor(py / T);
    if (this.inside(c, r) && this.level.tile(c, r) !== EMPTY) { this.level.setTile(c, r, EMPTY); return 'tile'; }
    return null;
  }

  // Moves an object (or the start point) so it sits at the point, snapped to the grid.
  moveTo(target, px, py) {
    const L = this.level;
    if (this.inside(Math.floor(px / T), Math.floor(py / T))) this.turnOnScreenAt(px, py);
    const c = Math.floor(px / T), r = Math.floor(py / T);
    if (target === 'start') { if (this.inside(c, r)) L.start = { x: c, y: r }; return; }
    const o = L.objects[target];
    if (!o) return;
    if (o.type === 'hook') {
      o.x = Math.max(0, Math.min(L.width, Math.round(px / T)));
      o.y = Math.max(0, Math.min(L.height, Math.round(py / T)));
    } else if (o.type === 'sign') {
      o.x = Math.max(0, Math.min(L.width - 1, c)); o.y = Math.max(1, Math.min(L.height, r + 1));
    } else if (this.inside(c, r)) { o.x = c; o.y = r; }
  }

  setSetting(index, key, value) {
    const o = this.level.objects[index];
    if (!o || o[key] === value) return;
    this.edit(() => { o[key] = value; });
  }

  // ---- screens ----
  screenOf(px, py) { return this.level.screenOfPixel(px, py); }
  validScreen(sx, sy) { return sx >= 0 && sy >= 0 && sx < this.level.screenCols && sy < this.level.screenRows; }
  // Levels without a screen list have every screen on and connected every way. The first
  // screen edit turns that into a list, keeping how it plays.
  ensureScreenList() {
    const L = this.level;
    if (L.screens) return;
    L.screens = [];
    for (let y = 0; y < L.screenRows; y++) for (let x = 0; x < L.screenCols; x++) {
      const sc = { x, y };
      if (y + 1 < L.screenRows) sc.down = true;
      L.screens.push(sc);
    }
  }
  turnOnScreenAt(px, py) {
    const { x, y } = this.screenOf(px, py);
    if (!this.level.screens || !this.validScreen(x, y) || this.level.isScreenOn(x, y)) return false;
    this.level.screens.push({ x, y });
    return true;
  }
  setScreen(sx, sy, on) {
    if (!this.validScreen(sx, sy)) return false;
    this.ensureScreenList();
    const L = this.level, has = L.isScreenOn(sx, sy);
    if (on && !has) L.screens.push({ x: sx, y: sy });
    if (!on && has) L.screens = L.screens.filter(sc => !(sc.x === sx && sc.y === sy));
    return on !== has;
  }
  // Toggles the connection between two side-by-side or stacked screens (both must be on).
  toggleConnection(a, b) {
    const L = this.level;
    if (!L.isScreenOn(a.x, a.y) || !L.isScreenOn(b.x, b.y)) return false;
    this.ensureScreenList();
    const first = a.x + a.y <= b.x + b.y ? a : b;
    const sc = L.screenAt(first.x, first.y);
    if (a.y === b.y) { if (sc.right === false) delete sc.right; else sc.right = false; }
    else { if (sc.down) delete sc.down; else sc.down = true; }
    return true;
  }
  // What the Screens tool points at: the edge between two screens that are on (within 48 px
  // of it), or else the screen itself.
  screenTarget(px, py) {
    const s = this.screenOf(px, py);
    if (!this.validScreen(s.x, s.y)) return null;
    const L = this.level, lx = px - s.x * VW, ly = py - s.y * VH, EDGE = 48;
    const near = [];
    if (lx < EDGE) near.push([lx, { x: s.x - 1, y: s.y }]);
    if (VW - lx < EDGE) near.push([VW - lx, { x: s.x + 1, y: s.y }]);
    if (ly < EDGE) near.push([ly, { x: s.x, y: s.y - 1 }]);
    if (VH - ly < EDGE) near.push([VH - ly, { x: s.x, y: s.y + 1 }]);
    near.sort((p, q) => p[0] - q[0]);
    for (const [, n] of near) {
      if (this.validScreen(n.x, n.y) && L.isScreenOn(s.x, s.y) && L.isScreenOn(n.x, n.y)) return { kind: 'edge', a: s, b: n };
    }
    return { kind: 'screen', s };
  }
  // The Screens tool: click near the edge between two screens that are on to connect or
  // disconnect them; click anywhere else in a screen to switch it on or off.
  screenClick(px, py) {
    const t = this.screenTarget(px, py);
    if (!t) return null;
    if (t.kind === 'edge') this.toggleConnection(t.a, t.b);
    else this.setScreen(t.s.x, t.s.y, !this.level.isScreenOn(t.s.x, t.s.y));
    return null;
  }

  // ---- level size ----
  // New width and height in tiles. fromLeft / fromTop: add or remove on that side
  // instead of the right / bottom; everything placed moves with the tiles.
  resize(width, height, { fromLeft = false, fromTop = false } = {}) {
    width = Math.max(4, Math.min(2000, Math.round(width)));
    height = Math.max(4, Math.min(500, Math.round(height)));
    const L = this.level;
    // With screens, adding or removing on the left or top goes in whole screens, so the
    // screens stay lined up with what's in them.
    if (L.screens && fromLeft) width = L.width + Math.round((width - L.width) / SCREEN_COLS) * SCREEN_COLS;
    if (L.screens && fromTop) height = L.height + Math.round((height - L.height) / SCREEN_ROWS) * SCREEN_ROWS;
    width = Math.max(4, width); height = Math.max(4, height);
    if (width === L.width && height === L.height) return false;
    const dx = fromLeft ? width - L.width : 0, dy = fromTop ? height - L.height : 0;
    this.edit(() => {
      const map = new Uint8Array(width * height);
      for (let r = 0; r < height; r++) for (let c = 0; c < width; c++) {
        const oc = c - dx, or = r - dy;
        if (oc >= 0 && or >= 0 && oc < L.width && or < L.height) map[r * width + c] = L.map[or * L.width + oc];
      }
      L.map = map; L.width = width; L.height = height;
      for (const o of L.objects) { o.x += dx; o.y += dy; }
      L.objects = L.objects.filter(o => o.type === 'hook'
        ? o.x >= 0 && o.y >= 0 && o.x <= width && o.y <= height
        : o.x >= 0 && o.y >= 0 && o.x < width && (o.type === 'sign' ? o.y <= height : o.y < height));
      L.start = { x: Math.max(0, Math.min(width - 1, L.start.x + dx)), y: Math.max(0, Math.min(height - 1, L.start.y + dy)) };
      if (L.screens) {
        const sdx = dx / SCREEN_COLS, sdy = dy / SCREEN_ROWS;
        for (const sc of L.screens) { sc.x += sdx; sc.y += sdy; }
        L.screens = L.screens.filter(sc => sc.x >= 0 && sc.y >= 0 && sc.x < L.screenCols && sc.y < L.screenRows);
      }
    });
    return true;
  }

  // ---- play from here ----
  // Where the hero drops in when switching to play at a point: feet on the bottom of that
  // tile, moved up out of any solid blocks. Falls back to the start point.
  playSpot(px, py) {
    const L = this.level;
    const c = Math.max(0, Math.min(L.width - 1, Math.floor(px / T)));
    let r = Math.max(0, Math.min(L.height - 1, Math.floor(py / T)));
    const x = Math.min(c * T, L.pixelWidth - PLAYER_W);
    for (; r >= 0; r--) {
      const y = (r + 1) * T - STAND_H;
      if (y >= 0 && !solidBox(L, x, y, PLAYER_W, STAND_H)) return { x, y };
    }
    return L.startPosition(STAND_H);
  }
}


