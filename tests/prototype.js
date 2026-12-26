// Runs the original prototype (prototype/test-room.html) in Node, without a browser,
// so tests can compare the new build against it frame by frame.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const HTML = new URL('../prototype/test-room.html', import.meta.url);

function stubElement() {
  const ctx = new Proxy({}, { get: (t, k) => k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : (t[k] ?? (() => {})), set: (t, k, v) => { t[k] = v; return true; } });
  return { addEventListener() {}, focus() {}, blur() {}, select() {}, getContext: () => ctx, style: {}, textContent: '', value: '', checked: false, innerHTML: '' };
}

// Fixes David agreed to after the prototype was finished. The prototype file itself stays
// unchanged as the reference; parity tests compare against the prototype with these applied.
export const AGREED_FIXES = [
  {
    name: 'Dash jump keeps dash speed (12/06/2026)',
    find: "if (pressed('a')) { jump(); pl.dashJ = true; return; }",
    replace: "if (pressed('a')) { jump(); pl.dashJ = true; gravity(); moveX(pl, pl.vx); if (moveY(pl, pl.vy)) pl.vy = 0; return; }",
  },
];

// Returns handles to the prototype's internal state: pl, enemies, keys, map, hooks, signs, update().
// random: a fixed value for Math.random (enemy timing), so the new build can match it exactly.
export function loadPrototype({ fixes = true, random = null } = {}) {
  const src = readFileSync(HTML, 'utf8');
  const scripts = [...src.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  let code = scripts[scripts.length - 1][1];
  if (fixes) for (const f of AGREED_FIXES) {
    if (code.split(f.find).length !== 2) throw new Error(`Agreed fix "${f.name}" no longer matches the prototype code`);
    code = code.replace(f.find, f.replace);
  }
  const end = code.lastIndexOf('}');
  code = code.slice(0, end) + `
globalThis.__P = {
  get pl() { return pl; }, get enemies() { return enemies; }, get hk() { return hk; },
  get frame() { return frame; }, get cfg() { return cfg; },
  get shots() { return shots; }, get hitstop() { return hitstop; }, get menu() { return menu; },
  keys, map, hooks, signs, SPAWNS, update, resetRoom,
};
` + code.slice(end);
  let sandbox;
  sandbox = {
    document: { getElementById: () => stubElement(), querySelectorAll: () => [] },
    localStorage: { getItem: () => null, setItem() {} },
    navigator: { getGamepads: () => [] },
    // The prototype times LB/RB holds with performance.now(); tests set __ms each frame.
    performance: { now: () => sandbox.__ms || 0 },
    requestAnimationFrame() {}, addEventListener() {}, setTimeout() {},
    console,
  };
  vm.createContext(sandbox);
  if (random !== null) vm.runInContext(`Math.random = () => ${Number(random)};`, sandbox);
  vm.runInContext(code, sandbox);
  sandbox.__P.setMs = ms => { sandbox.__ms = ms; };
  return sandbox.__P;
}
