import { DEFAULTS } from './tuning.js';

// Same storage key as the prototype, so tuning saved there carries over.
export const STORAGE_KEY = 'ag-test-cfg';

export function loadSettings(storage = globalThis.localStorage) {
  const cfg = Object.assign({}, DEFAULTS);
  try {
    const saved = JSON.parse(storage?.getItem(STORAGE_KEY) || 'null');
    if (saved) Object.assign(cfg, saved);
  } catch (e) { /* no storage or bad data: use defaults */ }
  return cfg;
}

export function saveSettings(cfg, storage = globalThis.localStorage) {
  try { storage?.setItem(STORAGE_KEY, JSON.stringify(cfg)); } catch (e) { /* ignore */ }
}
