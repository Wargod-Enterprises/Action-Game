import { DEFAULTS } from '../config/tuning.js';
import { saveSettings } from '../config/settings.js';

// The tuning board from the prototype: sliders, ability switches, energy level, Reset room,
// Default settings and Copy settings. Changes apply to the running game at once and are
// remembered in the browser (or the desktop app).
export const SLIDERS = [
  ['runSpeed', 'Run speed', 1, 5, 0.1], ['jumpPower', 'Jump power', 5, 12, 0.1],
  ['gravity', 'Gravity', 0.2, 0.8, 0.01], ['maxFall', 'Max fall speed', 4, 12, 0.5],
  ['dashSpeed', 'Dash speed', 3, 9, 0.1], ['dashFrames', 'Dash length (frames)', 8, 40, 1],
  ['climbSpeed', 'Climb speed', 0.5, 4, 0.1], ['wallSlide', 'Wall slide speed', 0.5, 4, 0.1],
  ['kickPush', 'Wall kick push', 1, 6, 0.1], ['tackle', 'Shoulder tackle knockback', 3, 12, 0.5],
  ['hitPause', 'Hit pause on melee hits (frames)', 0, 6, 1], ['motionWindow', 'Melee motion window (frames)', 6, 30, 1],
  ['tapHoldMs', 'LB/RB tap or hold (ms)', 120, 400, 10], ['grappleLen', 'Grapple range', 120, 360, 10],
  ['cameraSpeed', 'Camera max scroll speed (px per frame)', 1, 12, 0.5],
];
export const TOGGLES = [
  ['doubleJump', 'Double jump'], ['tapDash', 'Double-tap to dash'], ['airDash', 'Air dash'],
  ['climb', 'Climbing (walls and ceilings)'], ['grapple', 'Grappling hook'],
  ['grappleAny', 'Grapple any surface (off = hook points only)'], ['hitboxes', 'Show hitboxes'],
];

// Builds the board inside `box`. cfg is the live settings object the game reads.
// onReset: called by "Reset room". backToGame: called after a button, to return focus.
export function mountTuningBoard(box, { cfg, onReset, backToGame }) {
  const id = k => `tb_${k}`;
  box.innerHTML = `
    <div class="sliders">${SLIDERS.map(([k, label, min, max, step]) =>
      `<div class="sl"><label for="${id(k)}">${label}</label><input type="range" id="${id(k)}" min="${min}" max="${max}" step="${step}"><output id="${id(k)}_o"></output></div>`).join('')}</div>
    <div class="tg">${TOGGLES.map(([k, label]) => `<label><input type="checkbox" id="${id(k)}"> ${label}</label>`).join('')}</div>
    <p class="note" style="margin:4px 0 0">Energy level (simulates upgrades):</p>
    <div class="tg">${['Normal', 'Fire', 'Lightning'].map((n, i) => `<label><input type="radio" name="tb_tier" value="${i}"> ${n}</label>`).join('')}</div>
    <div class="btns"><button type="button" class="main" id="tb_reset">Reset room</button><button type="button" id="tb_defaults">Default settings</button><button type="button" id="tb_copy">Copy settings</button></div>
    <textarea id="tb_out" readonly aria-label="Current settings"></textarea>
    <p class="note">Settings are remembered here. When something feels right, copy the settings and paste them to Claude so they go into the design doc.</p>`;
  const $ = k => box.querySelector('#' + k);
  const out = $('tb_out');
  const changed = () => { out.value = JSON.stringify(cfg, null, 1); saveSettings(cfg); };
  function sync() {
    for (const [k] of SLIDERS) { $(id(k)).value = cfg[k]; $(id(k) + '_o').textContent = cfg[k]; }
    for (const [k] of TOGGLES) $(id(k)).checked = !!cfg[k];
    for (const r of box.querySelectorAll('input[name=tb_tier]')) r.checked = +r.value === cfg.tier;
    out.value = JSON.stringify(cfg, null, 1);
  }
  for (const [k] of SLIDERS) $(id(k)).addEventListener('input', e => { cfg[k] = parseFloat(e.target.value); $(id(k) + '_o').textContent = cfg[k]; changed(); });
  for (const [k] of TOGGLES) $(id(k)).addEventListener('change', e => { cfg[k] = e.target.checked; changed(); });
  for (const r of box.querySelectorAll('input[name=tb_tier]')) r.addEventListener('change', e => { cfg.tier = +e.target.value; changed(); });
  const done = e => { e.currentTarget.blur(); backToGame?.(); };
  $('tb_reset').addEventListener('click', e => { onReset?.(); done(e); });
  $('tb_defaults').addEventListener('click', e => { for (const k of Object.keys(cfg)) delete cfg[k]; Object.assign(cfg, DEFAULTS); sync(); changed(); done(e); });
  $('tb_copy').addEventListener('click', async e => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText(out.value); b.textContent = 'Copied'; }
    catch (err) { out.focus(); out.select(); b.textContent = 'Selected: press Ctrl+C'; }
    setTimeout(() => { b.textContent = 'Copy settings'; }, 1800);
  });
  sync();
  return { sync };
}

// The board's look, shared by the pages that show it.
export const TUNING_CSS = `
.sl{display:grid;grid-template-columns:minmax(0,1fr) 140px 52px;gap:10px;align-items:center;padding:5px 0;border-bottom:1px solid var(--line)}
.sl label{font-size:14px}.sl output{font:500 13px "Chakra Petch",sans-serif;text-align:right}
.sl input{width:100%;accent-color:var(--acc);height:28px}
.tg{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
.tg label{display:flex;align-items:center;gap:8px;border:1px solid var(--line);border-radius:8px;padding:8px 12px;min-height:44px;cursor:pointer;font-size:14px}
.tg input{width:18px;height:18px;accent-color:var(--acc)}
.btns{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.btns button{font:500 14px Inter,sans-serif;min-height:44px;padding:0 16px;border-radius:8px;border:1px solid var(--line);background:light-dark(#f3f4f7,#262b34);color:var(--ink);cursor:pointer}
.btns button.main{background:var(--acc);border-color:var(--acc);color:#1a0d00}
#tb_out{width:100%;min-height:90px;margin-top:10px;font:12px/1.4 ui-monospace,monospace;background:light-dark(#f6f7f9,#14171c);color:var(--ink);border:1px solid var(--line);border-radius:8px;padding:8px}
@media(max-width:600px){.sl{grid-template-columns:minmax(0,1fr) 110px 44px}}
`;
export function addTuningStyles(doc = document) {
  if (doc.getElementById('tuning-css')) return;
  const st = doc.createElement('style'); st.id = 'tuning-css'; st.textContent = TUNING_CSS; doc.head.append(st);
}
