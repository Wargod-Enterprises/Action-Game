import { T } from '../config/constants.js';
import { ENEMIES } from '../config/enemies.js';

// Tile codes in memory, and their characters in level files.
export const EMPTY = 0, SOLID = 1, PLATFORM = 2;
const CHAR_TO_TILE = { '.': EMPTY, '#': SOLID, '=': PLATFORM };
const TILE_TO_CHAR = ['.', '#', '='];

export const ENEMY_TYPES = Object.keys(ENEMIES);

// Camera objects (Mega Man X style camera, see world/camera.js), placed like any object:
//   zone  { x, y, w, h }        the camera may scroll up and down inside it (and is kept inside it)
//   limit { x, y, len, dir }    a line the camera's edge will not cross: dir 'v' stops sideways
//                               scrolling at column x for rows y..y+len; 'h' stops up-down
//                               scrolling at row y for columns x..x+len
//   door  { x, y }              a boss-style shutter, DOOR_W x DOOR_H tiles from its top left:
//                               solid until the hero walks into it, then it opens, the camera
//                               scrolls through and it closes behind him
export const CAMERA_TYPES = ['zone', 'limit', 'door'];
export const DOOR_W = 2, DOOR_H = 4;

// A level: tile grid, start point and placed objects (grapple points, enemies, signs,
// camera zones, scroll limits and doors).
// Positions in level files are in tiles; this class also gives pixel positions.
export class Level {
  constructor(width, height) {
    this.name = 'Untitled';
    this.width = width; this.height = height;
    this.map = new Uint8Array(width * height);
    this.start = { x: 2, y: height - 2 };
    this.objects = [];
    // Tiles made solid while the game runs (closed doors), as map indexes. Not saved.
    this.blockers = null;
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
    // (Older files may have a "screens" list from the Mega Man Maker style camera; it is ignored.)
    return lv;
  }

  toJSON() {
    const tiles = [];
    for (let r = 0; r < this.height; r++) {
      let row = '';
      for (let c = 0; c < this.width; c++) row += TILE_TO_CHAR[this.map[r * this.width + c]];
      tiles.push(row);
    }
    return { format: 1, name: this.name, width: this.width, height: this.height, start: this.start, tiles, objects: this.objects };
  }

  // The file layout: one line per tile row and per object, so changes read well in a diff.
  toText() {
    const j = this.toJSON();
    return '{\n' +
      `  "format": ${j.format},\n  "name": ${JSON.stringify(j.name)},\n  "width": ${j.width},\n  "height": ${j.height},\n` +
      `  "start": ${JSON.stringify(j.start)},\n` +
      `  "tiles": [\n${j.tiles.map(r => '    ' + JSON.stringify(r)).join(',\n')}\n  ],\n` +
      `  "objects": [\n${j.objects.map(o => '    ' + JSON.stringify(o)).join(',\n')}\n  ]\n}\n`;
  }

  // Outside the level counts as solid, and so do closed doors while the game runs.
  tile(c, r) {
    if (c < 0 || c >= this.width || r < 0 || r >= this.height) return SOLID;
    const i = r * this.width + c;
    return this.blockers !== null && this.blockers.has(i) ? SOLID : this.map[i];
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
  // ---- camera objects ----
  get zones() { return this.objects.filter(o => o.type === 'zone'); }
  get limits() { return this.objects.filter(o => o.type === 'limit'); }
  get doors() { return this.objects.filter(o => o.type === 'door'); }
  doorBox(o) { return { x: o.x * T, y: o.y * T, w: DOOR_W * T, h: DOOR_H * T }; }
  // The map indexes a door covers (inside the level).
  doorCells(o) {
    const out = [];
    for (let r = o.y; r < o.y + DOOR_H; r++) for (let c = o.x; c < o.x + DOOR_W; c++)
      if (c >= 0 && r >= 0 && c < this.width && r < this.height) out.push(r * this.width + c);
    return out;
  }

  // The hero starts with its feet on the bottom of the start tile.
  startPosition(heroH) { return { x: this.start.x * T, y: (this.start.y + 1) * T - heroH }; }
}
