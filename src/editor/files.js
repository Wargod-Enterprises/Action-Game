import { Level } from '../world/level.js';
import { slug } from './model.js';

// Level files: saving into a folder (Chrome and Edge), downloading, opening, and the
// automatic working copy kept in the browser.

const AUTOSAVE_KEY = 'ag-editor-level';

export function autosave(level) {
  try { localStorage.setItem(AUTOSAVE_KEY, level.toText()); } catch (e) { /* storage full or off */ }
}
export function loadAutosave() {
  try {
    const text = localStorage.getItem(AUTOSAVE_KEY);
    return text ? Level.fromJSON(JSON.parse(text)) : null;
  } catch (e) { return null; }
}

export const fileName = level => slug(level.name) + '.json';
export const canSaveToFolder = () => typeof window.showDirectoryPicker === 'function';

let folder = null;   // the folder picked for saving, kept until the page closes
export const folderName = () => folder && folder.name;

// Saves into the picked folder (asks for one the first time, or when choose is true).
// Returns where it saved, or null if the person cancelled.
export async function saveToFolder(level, { choose = false } = {}) {
  if (!folder || choose) {
    try { folder = await window.showDirectoryPicker({ id: 'levels', mode: 'readwrite' }); }
    catch (e) { if (e.name === 'AbortError') return null; throw e; }
  }
  if ((await folder.queryPermission?.({ mode: 'readwrite' })) === 'prompt') await folder.requestPermission({ mode: 'readwrite' });
  const name = fileName(level);
  const file = await folder.getFileHandle(name, { create: true });
  const out = await file.createWritable();
  await out.write(level.toText());
  await out.close();
  return `${folder.name}/${name}`;
}

export function download(level) {
  const url = URL.createObjectURL(new Blob([level.toText()], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: fileName(level) });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return fileName(level);
}

export async function readFile(file) {
  return Level.fromJSON(JSON.parse(await file.text()));
}

// A level from the game's levels folder (works on the Pages site and a local server).
export async function fetchLevel(name) {
  const res = await fetch(`levels/${encodeURIComponent(name)}.json`, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`Couldn't load the level "${name}" (${res.status})`);
  return Level.fromJSON(await res.json());
}
