import { T, SCREEN_COLS, SCREEN_ROWS } from '../config/constants.js';
import { ENEMIES } from '../config/enemies.js';

// Tile codes in memory, and their characters in level files.
export const EMPTY = 0, SOLID = 1, PLATFORM = 2;
const CHAR_TO_TILE = { '.': EMPTY, '#': SOLID, '=': PLATFORM };
const TILE_TO_CHAR = ['.', '#', '='];

export const ENEMY_TYPES = Object.keys(ENEMIES);

// A level: tile grid, start point and placed objects (grapple points, enemies, signs).
// Positions in level files are in tiles; this class also gives pixel positions.
export class Level {
  constructor(width, height) {
    this.name = 'Untitled';
    this.width = width; this.height = height;
    this.map = new Uint8Array(width * height);
    this.start = { x: 2, y: height - 2 };
    this.objects = [];
    // Screens, Mega Man Maker style. null = every screen on and connected every way (the
    // camera roams the whole level). Otherwise a list of the screens that are on:
    // { x, y } in screens, plus right: false (not connected to the screen on its right;
    // side by side is connected by default) and down: true (connected to the screen below;
    // above and below is not connected by default).
    this.screens = null;
  }

  static fromJSON(data) {
    if (!data || !Array.isArray(data.tiles)) throw new Error('Level file has no tiles');
    const lv = new Level(data.width, data.height);
    lv.name = data.name || 'Untitled';
    if (data.tiles.length !== lv.height) throw new Error(`Level has ${data.tiles.length} rows, expected ${lv.height}`);
    data.tiles.forEach((row, r) => {
      if (row.length !== lv.width) throw new Error(`Row ${r} has ${row.length} tiles, expected ${lv.width}`);
      for (let c = 0; c < lv.width; c++) {
        const t = CHAR_TO_TILE[row[c]];
        if (t === undefined) throw new Error(`Unknown tile "${row[c]}" at column ${c}, row ${r}`);
        lv.map[r * lv.width + c] = t;
      }
    });
    if (data.start) lv.start = { x: data.start.x, y: data.start.y };
    lv.objects = (data.objects || []).map(o => Object.assign({}, o));
    lv.screens = Array.isArray(data.screens) ? data.screens.map(sc => Object.assign({}, sc)) : null;
    return lv;
  }

  toJSON() {
    const tiles = [];
    for (let r = 0; r < this.height; r++) {
      let row = '';
      for (let c = 0; c < this.width; c++) row += TILE_TO_CHAR[this.map[r * this.width + c]];
      tiles.push(row);
    }
    const out = { format: 1, name: this.name, width: this.width, height: this.height, start: this.start, tiles, objects: this.objects };
    if (this.screens) out.screens = this.screens;
    return out;
  }

  // The file layout: one line per tile row and per object, so changes read well in a diff.
  toText() {
    const j = this.toJSON();
    return '{\n' +
      `  "format": ${j.format},\n  "name": ${JSON.stringify(j.name)},\n  "width": ${j.width},\n  "height": ${j.height},\n` +
      `  "start": ${JSON.stringify(j.start)},\n` +
      `  "tiles": [\n${j.tiles.map(r => '    ' + JSON.stringify(r)).join(',\n')}\n  ],\n` +
      `  "objects": [\n${j.objects.map(o => '    ' + JSON.stringify(o)).join(',\n')}\n  ]` +
      (j.screens ? `,\n  "screens": [\n${j.screens.map(o => '    ' + JSON.stringify(o)).join(',\n')}\n  ]` : '') + '\n}\n';
  }

  // Outside the level counts as solid.
  tile(c, r) {
    return (c < 0 || c >= this.width || r < 0 || r >= this.height) ? SOLID : this.map[r * this.width + c];
  }
  setTile(c, r, v) {
    if (c >= 0 && c < this.width && r >= 0 && r < this.height) this.map[r * this.width + c] = v;
  }
  fill(c, r, w, h, v) {
    for (let j = r; j < r + h; j++) for (let i = c; i < c + w; i++) this.setTile(i, j, v);
  }

  get pixelWidth() { return this.width * T; }
  get pixelHeight() { return this.height * T; }
  // Grapple points sit on grid corners.
  get hooks() { return this.objects.filter(o => o.type === 'hook').map(o => [o.x * T, o.y * T]); }
  get signs() { return this.objects.filter(o => o.type === 'sign').map(o => [o.x * T, o.y * T, o.text || '']); }
  get enemies() { return this.objects.filter(o => ENEMY_TYPES.includes(o.type)); }
  // Where a placed enemy's body is, in pixels: ground enemies stand on the bottom of their
  // tile, drones hover from the top of theirs.
  enemyBox(o) {
    const k = ENEMIES[o.type];
    return { x: o.x * T, y: k.fly ? o.y * T : (o.y + 1) * T - k.h, w: k.w, h: k.h };
  }
  // ---- screens ----
  get screenCols() { return Math.ceil(this.width / SCREEN_COLS); }
  get screenRows() { return Math.ceil(this.height / SCREEN_ROWS); }
  screenAt(sx, sy) {
    if (sx < 0 || sy < 0 || sx >= this.screenCols || sy >= this.screenRows) return null;
    if (!this.screens) return { x: sx, y: sy, all: true };
    return this.screens.find(sc => sc.x === sx && sc.y === sy) || null;
  }
  isScreenOn(sx, sy) { return !!this.screenAt(sx, sy); }
  // Connected to the neighbour on the right / below (both must be on).
  connectedRight(sx, sy) {
    const a = this.screenAt(sx, sy);
    return !!a && this.isScreenOn(sx + 1, sy) && (a.all || a.right !== false);
  }
  connectedDown(sx, sy) {
    const a = this.screenAt(sx, sy);
    return !!a && this.isScreenOn(sx, sy + 1) && (a.all || a.down === true);
  }
  // Whether two edge-sharing screens are connected.
  connected(a, b) {
    if (a.y === b.y && Math.abs(a.x - b.x) === 1) return this.connectedRight(Math.min(a.x, b.x), a.y);
    if (a.x === b.x && Math.abs(a.y - b.y) === 1) return this.connectedDown(a.x, Math.min(a.y, b.y));
    return false;
  }
  // Pixel box of a screen.
  screenBox(sx, sy) { return { x: sx * SCREEN_COLS * T, y: sy * SCREEN_ROWS * T, w: SCREEN_COLS * T, h: SCREEN_ROWS * T }; }
  screenOfPixel(px, py) { return { x: Math.floor(px / (SCREEN_COLS * T)), y: Math.floor(py / (SCREEN_ROWS * T)) }; }

  // The hero starts with its feet on the bottom of the start tile.
  startPosition(heroH) { return { x: this.start.x * T, y: (this.start.y + 1) * T - heroH }; }
}
