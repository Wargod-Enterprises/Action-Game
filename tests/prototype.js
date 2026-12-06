// Runs the original prototype (prototype/test-room.html) in Node, without a browser,
// so tests can compare the new build against it frame by frame.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const HTML = new URL('../prototype/test-room.html', import.meta.url);

function stubElement() {
  const ctx = new Proxy({}, { get: (t, k) => k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : (t[k] ?? (() => {})), set: (t, k, v) => { t[k] = v; return true; } });
  return { addEventListener() {}, focus() {}, blur() {}, select() {}, getContext: () => ctx, style: {}, textContent: '', value: '', checked: false, innerHTML: '' };
}

// Returns handles to the prototype's internal state: pl, enemies, keys, map, hooks, signs, update().
export function loadPrototype() {
  const src = readFileSync(HTML, 'utf8');
  const scripts = [...src.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  let code = scripts[scripts.length - 1][1];
  const end = code.lastIndexOf('}');
  code = code.slice(0, end) + `
globalThis.__P = {
  get pl() { return pl; }, get enemies() { return enemies; }, get hk() { return hk; },
  get frame() { return frame; }, get cfg() { return cfg; },
  keys, map, hooks, signs, SPAWNS, update, resetRoom,
};
` + code.slice(end);
  const sandbox = {
    document: { getElementById: () => stubElement(), querySelectorAll: () => [] },
    localStorage: { getItem: () => null, setItem() {} },
    navigator: { getGamepads: () => [] },
    performance: { now: () => 0 },
    requestAnimationFrame() {}, addEventListener() {}, setTimeout() {},
    console,
  };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.__P;
}
