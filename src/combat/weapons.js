import { SHOTS, MELEE } from '../config/moves.js';
import { pcx } from '../player/player.js';
import { pop } from '../effects/particles.js';

// Weapon switching: tap LB/RB to cycle the shot/melee weapon, hold (cfg.tapHoldMs) for the
// paused menu. Time comes from G.clock (ms), so tests can drive it frame by frame.
export function weaponSwitch(G) {
  const pl = G.player, I = G.input, now = G.clock();
  for (const [k, kind] of [['lb', 'shot'], ['rb', 'melee']]) {
    if (I.pressed(k)) G.holdStart[k] = now;
    if (I.held(k) && G.holdStart[k] >= 0 && !G.menu && now - G.holdStart[k] >= G.cfg.tapHoldMs) G.menu = { kind, k };
    if (I.released(k)) {
      if (G.menu && G.menu.k === k) G.menu = null;
      else if (G.holdStart[k] >= 0) {
        if (kind === 'shot') { pl.sw = (pl.sw + 1) % 3; pop(G, pcx(pl), pl.y - 12, SHOTS[pl.sw], '#7fe3ff'); }
        else { pl.mw = (pl.mw + 1) % 3; pop(G, pcx(pl), pl.y - 12, MELEE[pl.mw].n, '#c58bff'); }
      }
      G.holdStart[k] = -1;
    }
  }
}

// In the menu: Up and Down choose.
export function menuInput(G) {
  const I = G.input, pl = G.player;
  const d = (I.pressed('d') ? 1 : 0) - (I.pressed('u') ? 1 : 0);
  if (!d) return;
  if (G.menu.kind === 'shot') pl.sw = (pl.sw + d + 3) % 3; else pl.mw = (pl.mw + d + 3) % 3;
}
