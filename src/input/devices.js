// Keyboard and controller (Gamepad API, standard Xbox-style layout) -> one button state per frame.
export const BUTTONS = ['l', 'r', 'u', 'd', 'a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt'];
export const KEYMAP = {
  ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd',
  KeyZ: 'a', Space: 'a', KeyC: 'b', ShiftLeft: 'b', ShiftRight: 'b',
  KeyX: 'x', KeyV: 'y', KeyA: 'lt', KeyS: 'rt', KeyQ: 'lb', KeyW: 'rb',
};

export function emptyState() {
  const s = { ax: 0, ay: 0 };   // ax/ay = analog stick direction, 0 when centred
  for (const k of BUTTONS) s[k] = false;
  return s;
}

// Listens to the keyboard on `target` (window). Returns the live key table and a stop function.
export function listenKeyboard(target) {
  const keys = {};
  const down = e => {
    const k = KEYMAP[e.code]; if (!k) return;
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON' || tag === 'SELECT') return;
    keys[k] = true; e.preventDefault();
  };
  const up = e => { const k = KEYMAP[e.code]; if (k) keys[k] = false; };
  const blur = () => { for (const k in keys) keys[k] = false; };
  target.addEventListener('keydown', down);
  target.addEventListener('keyup', up);
  target.addEventListener('blur', blur);
  return { keys, stop() { target.removeEventListener('keydown', down); target.removeEventListener('keyup', up); target.removeEventListener('blur', blur); } };
}

export function firstGamepad() {
  try {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const q of pads) if (q && q.connected) return q;
  } catch (e) { /* not available */ }
  return null;
}

// Combines the keyboard table and a gamepad (or null) into one button state.
export function readDevices(keys, pad) {
  const s = emptyState();
  for (const k of BUTTONS) s[k] = !!keys[k];
  if (pad) {
    const B = i => !!(pad.buttons[i] && (pad.buttons[i].pressed || pad.buttons[i].value > 0.3));
    const ax = pad.axes || [];
    s.a ||= B(0); s.b ||= B(1); s.x ||= B(2); s.y ||= B(3);
    s.lb ||= B(4); s.rb ||= B(5); s.lt ||= B(6); s.rt ||= B(7);
    const mx = ax[0] || 0, my = ax[1] || 0;
    if (Math.hypot(mx, my) > 0.35) { s.ax = mx; s.ay = my; }
    s.u ||= B(12) || my < -0.5; s.d ||= B(13) || my > 0.5;
    s.l ||= B(14) || mx < -0.5; s.r ||= B(15) || mx > 0.5;
  }
  return s;
}
