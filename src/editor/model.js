import { T, STAND_H, PLAYER_W, VIEW_COLS, VIEW_ROWS } from '../config/constants.js';
import { ENEMIES } from '../config/enemies.js';
import { Level, EMPTY, SOLID, PLATFORM, ENEMY_TYPES, DOOR_W, DOOR_H } from '../world/level.js';
import { solidBox } from '../world/collision.js';

// Level editing without any page or drawing: the palette tools, placing, erasing, moving,
// resizing, undo and redo. The editor page (editor.js) calls these; tests call them directly.

// Palette tools. kind: 'tile', 'enemy', 'hook', 'start', 'sign', 'zone', 'limit', 'door' or 'select'.
export const TOOLS = [
  { id: 'select', name: 'Select and move', kind: 'select' },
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
  // Camera (Mega Man X style, see world/camera.js)
  { id: 'zone', name: 'Camera zone (drag a box)', kind: 'zone' },
  { id: 'limit-v', name: 'Sideways scroll limit', kind: 'limit', dir: 'v' },
  { id: 'limit-h', name: 'Up-down scroll limit', kind: 'limit', dir: 'h' },
  { id: 'door', name: 'Door', kind: 'door' },
];
export const toolById = id => TOOLS.find(t => t.id === id);

// Settings each object type has, for the settings panel.
export const OBJECT_SETTINGS = {
  soldier: [{ key: 'aim', label: 'Shoots', options: [['high', 'High (crouch under)'], ['low', 'Low (jump over)']] }],
  sign: [{ key: 'text', label: 'Text', text: true }],
  zone: [{ key: 'w', label: 'Width (tiles)', number: true, min: 1 }, { key: 'h', label: 'Height (tiles)', number: true, min: 1 }],
  limit: [
    { key: 'dir', label: 'Stops', options: [['v', 'Sideways scrolling'], ['h', 'Up-down scrolling']] },
    { key: 'len', label: 'Length (tiles)', number: true, min: 1 },
  ],
};
export const CAMERA_KINDS = ['zone', 'limit', 'door'];

const SIGN_FONT_W = 6.6;   // average width of one sign letter, for clicking on signs

export function newLevel(width = 60, height = 34) {
  const lv = new Level(width, height);
  lv.name = 'New level';
  lv.fill(0, height - 4, width, 4, SOLID);
  lv.start = { x: 3, y: height - 5 };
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
    Object.assign(this.level, { name: lv.name, width: lv.width, height: lv.height, map: lv.map, start: lv.start, objects: lv.objects });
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
    if (o.type === 'zone') return { x: o.x * T, y: o.y * T, w: o.w * T, h: o.h * T };
    if (o.type === 'limit') return o.dir === 'h' ? { x: o.x * T, y: o.y * T - 5, w: o.len * T, h: 10 } : { x: o.x * T - 5, y: o.y * T, w: 10, h: o.len * T };
    if (o.type === 'door') return this.level.doorBox(o);
    return null;
  }
  startBox() { const p = this.level.startPosition(STAND_H); return { x: p.x, y: p.y, w: PLAYER_W, h: STAND_H }; }

  // What is under a point (pixels): an object index, 'start', or null. Topmost first;
  // signs come after the start point, and camera zones last (anywhere inside them).
  hitTest(px, py) {
    const inBox = b => b && px >= b.x && px < b.x + b.w && py >= b.y && py < b.y + b.h;
    const objs = this.level.objects, late = ['sign', 'zone'];
    for (let i = objs.length - 1; i >= 0; i--) if (!late.includes(objs[i].type) && inBox(this.objectBox(objs[i]))) return i;
    if (inBox(this.startBox())) return 'start';
    for (const type of late) for (let i = objs.length - 1; i >= 0; i--) if (objs[i].type === type && inBox(this.objectBox(objs[i]))) return i;
    return null;
  }
  // A camera zone whose border is within `near` px of the point.
  zoneEdgeAt(px, py, near = 12) {
    const objs = this.level.objects;
    for (let i = objs.length - 1; i >= 0; i--) {
      if (objs[i].type !== 'zone') continue;
      const b = this.objectBox(objs[i]);
      const inside = px > b.x - near && px < b.x + b.w + near && py > b.y - near && py < b.y + b.h + near;
      const deep = px > b.x + near && px < b.x + b.w - near && py > b.y + near && py < b.y + b.h - near;
      if (inside && !deep) return i;
    }
    return null;
  }

  // ---- placing ----
  // Uses the tool at a point in pixels. Returns the index of a new object, or null.
  apply(tool, px, py) {
    const c = Math.floor(px / T), r = Math.floor(py / T);
    const L = this.level;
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
      case 'zone':   // a click makes a zone one view in size; dragging uses placeZone
        return this.placeZone(px, py, px + (VIEW_COLS - 1) * T, py + (VIEW_ROWS - 1) * T);
      case 'limit': {   // on the nearest grid line, one view long, centred on the click
        if (!this.inside(c, r)) return null;
        const o = tool.dir === 'h'
          ? { type: 'limit', dir: 'h', x: Math.max(0, c - VIEW_COLS / 2), y: Math.round(py / T), len: VIEW_COLS }
          : { type: 'limit', dir: 'v', x: Math.round(px / T), y: Math.max(0, r - VIEW_ROWS / 2), len: VIEW_ROWS };
        L.objects.push(o);
        return L.objects.length - 1;
      }
      case 'door': {   // stands on the bottom of the clicked tile
        if (!this.inside(c, r)) return null;
        const o = { type: 'door', x: Math.min(c, L.width - DOOR_W), y: Math.max(0, r - DOOR_H + 1) };
        const b = L.doorBox(o);
        this.removeWhere(d => d.type === 'door' && overlaps(L.doorBox(d), b));   // no doors on top of each other
        L.objects.push(o);
        return L.objects.length - 1;
      }
    }
    return null;
  }

  // A camera zone from one corner tile to the other (dragged). Returns its index.
  placeZone(px0, py0, px1, py1) {
    const L = this.level;
    const cl = v => Math.max(0, Math.min(L.width - 1, v)), rl = v => Math.max(0, Math.min(L.height - 1, v));
    const c0 = cl(Math.floor(Math.min(px0, px1) / T)), c1 = cl(Math.floor(Math.max(px0, px1) / T));
    const r0 = rl(Math.floor(Math.min(py0, py1) / T)), r1 = rl(Math.floor(Math.max(py0, py1) / T));
    L.objects.push({ type: 'zone', x: c0, y: r0, w: c1 - c0 + 1, h: r1 - r0 + 1 });
    return L.objects.length - 1;
  }

  removeWhere(test) {
    const before = this.level.objects.length;
    this.level.objects = this.level.objects.filter(o => !test(o));
    return before !== this.level.objects.length;
  }

  // Right-click: remove the object under the point, or else clear the tile. Camera zones
  // are only removed by right-clicking their border, so erasing inside one is safe.
  eraseAt(px, py) {
    const hit = this.hitTest(px, py);
    if (typeof hit === 'number' && this.level.objects[hit].type !== 'zone') { this.level.objects.splice(hit, 1); return 'object'; }
    const c = Math.floor(px / T), r = Math.floor(py / T);
    if (this.inside(c, r) && this.level.map[r * this.level.width + c] !== EMPTY) { this.level.setTile(c, r, EMPTY); return 'tile'; }
    const z = this.zoneEdgeAt(px, py);
    if (z !== null) { this.level.objects.splice(z, 1); return 'object'; }
    return null;
  }

  // Where on an object the mouse grabbed it, so dragging keeps that spot under the mouse.
  grabOffset(target, px, py) {
    if (target === 'start' || target === null) return { x: 0, y: 0 };
    const o = this.level.objects[target];
    if (!o) return { x: 0, y: 0 };
    if (o.type === 'hook' || o.type === 'limit') return { x: px / T - o.x, y: py / T - o.y };
    return { x: Math.floor(px / T) - o.x, y: Math.floor(py / T) - o.y };
  }

  // Moves an object (or the start point) so it sits at the point, snapped to the grid.
  // grab: from grabOffset, the spot on the object the mouse holds (default: its corner).
  moveTo(target, px, py, grab = null) {
    const L = this.level;
    const g = grab || { x: 0, y: 0 };
    const c = Math.floor(px / T) - (grab ? g.x : 0), r = Math.floor(py / T) - (grab ? g.y : 0);
    const clampC = (v, w = 1) => Math.max(0, Math.min(L.width - w, v)), clampR = (v, h = 1) => Math.max(0, Math.min(L.height - h, v));
    if (target === 'start') { if (this.inside(c, r)) L.start = { x: c, y: r }; return; }
    const o = L.objects[target];
    if (!o) return;
    if (o.type === 'hook' || o.type === 'limit') {
      o.x = Math.max(0, Math.min(L.width, Math.round(px / T - g.x)));
      o.y = Math.max(0, Math.min(L.height, Math.round(py / T - g.y)));
    } else if (o.type === 'sign') {
      o.x = clampC(c); o.y = Math.max(1, Math.min(L.height, grab ? r : r + 1));
    } else if (o.type === 'zone') {
      o.x = clampC(c, Math.min(o.w, L.width)); o.y = clampR(r, Math.min(o.h, L.height));
    } else if (o.type === 'door') {
      o.x = clampC(c, DOOR_W); o.y = clampR(r, DOOR_H);
    } else if (this.inside(c, r)) { o.x = c; o.y = r; }
  }

  setSetting(index, key, value) {
    const o = this.level.objects[index];
    const spec = o && (OBJECT_SETTINGS[o.type] || []).find(sp => sp.key === key);
    if (spec && spec.number) {
      value = Math.round(Number(value));
      if (!Number.isFinite(value)) return;
      value = Math.max(spec.min ?? 0, Math.min(2000, value));
    }
    if (!o || o[key] === value) return;
    this.edit(() => { o[key] = value; });
  }

  // ---- level size ----
  // New width and height in tiles. fromLeft / fromTop: add or remove on that side
  // instead of the right / bottom; everything placed moves with the tiles.
  resize(width, height, { fromLeft = false, fromTop = false } = {}) {
    width = Math.max(4, Math.min(2000, Math.round(width)));
    height = Math.max(4, Math.min(500, Math.round(height)));
    const L = this.level;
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
      L.objects = L.objects.filter(o => o.type === 'hook' || o.type === 'limit'
        ? o.x >= 0 && o.y >= 0 && o.x <= width && o.y <= height
        : o.x >= 0 && o.y >= 0 && o.x < width && (o.type === 'sign' ? o.y <= height : o.y < height));
      L.start = { x: Math.max(0, Math.min(width - 1, L.start.x + dx)), y: Math.max(0, Math.min(height - 1, L.start.y + dy)) };
      for (const o of L.objects) if (o.type === 'zone') { o.w = Math.min(o.w, width - o.x); o.h = Math.min(o.h, height - o.y); }   // zones trimmed to the level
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

const overlaps = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
