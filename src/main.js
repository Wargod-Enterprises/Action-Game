import { Level } from './world/level.js';
import { loadSettings } from './config/settings.js';
import { createGame, update } from './game.js';
import { draw } from './render/renderer.js';
import { startLoop } from './core/loop.js';
import { listenKeyboard, firstGamepad, readDevices } from './input/devices.js';

// Starts the game on the page's canvas. ?level=name loads levels/name.json.
export async function start({ canvas, padStatus, onError }) {
  const name = new URLSearchParams(location.search).get('level') || 'test-room';
  let level;
  try {
    const res = await fetch(`levels/${encodeURIComponent(name)}.json`);
    if (!res.ok) throw new Error(`Couldn't load the level "${name}" (${res.status})`);
    level = Level.fromJSON(await res.json());
  } catch (e) { onError?.(e.message); throw e; }

  const G = createGame({ level, cfg: loadSettings(), fxSeed: (Math.random() * 1e9) | 0 });
  const g = canvas.getContext('2d');
  const kb = listenKeyboard(window);
  let padSeen = null;
  startLoop(() => {
    const pad = firstGamepad(), padName = pad ? pad.id : '';
    if (padName !== padSeen && padStatus) {
      padSeen = padName;
      padStatus.textContent = padName ? 'Controller: ' + padName.slice(0, 60) : 'No controller detected: press any button on it, or use the keyboard';
    }
    update(G, readDevices(kb.keys, pad));
  }, () => draw(g, G));
  canvas.addEventListener('pointerdown', () => canvas.focus());
  canvas.focus();
  return G;
}
