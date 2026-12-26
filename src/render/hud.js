import { MAX_HP, VW, VH } from '../config/constants.js';
import { SHOTS, MELEE } from '../config/moves.js';

// A very transparent box with the HP bar and the current shot and melee weapons.
export function drawHUD(g, G) {
  const pl = G.player;
  g.fillStyle = '#0b0e1455'; g.fillRect(10, 10, 300, 50);
  g.font = '500 13px "Chakra Petch",sans-serif';
  g.fillStyle = '#cfd6e4'; g.fillText('HP', 20, 30);
  g.fillStyle = '#000'; g.fillRect(44, 20, 150, 12);
  g.fillStyle = pl.hp > 40 ? '#4dd68a' : '#ff5a5a'; g.fillRect(44, 20, 150 * pl.hp / MAX_HP, 12);
  g.fillStyle = '#7fe3ff'; g.fillText('Shot (LB): ' + SHOTS[pl.sw], 20, 50);
  g.fillStyle = '#c58bff'; g.fillText('Melee (RB): ' + MELEE[pl.mw].n, 160, 50);
}

// The paused weapon menu (hold LB or RB).
export function drawMenu(g, G) {
  const pl = G.player, menu = G.menu;
  const list = menu.kind === 'shot' ? SHOTS : MELEE.map(m => m.n), cur = menu.kind === 'shot' ? pl.sw : pl.mw;
  g.fillStyle = '#000000aa'; g.fillRect(0, 0, VW, VH);
  g.fillStyle = '#1c2027'; g.fillRect(VW / 2 - 150, 150, 300, 60 + list.length * 36);
  g.textAlign = 'center';
  g.font = '700 18px "Chakra Petch",sans-serif'; g.fillStyle = '#fff';
  g.fillText((menu.kind === 'shot' ? 'Shot' : 'Melee') + ' weapons (paused)', VW / 2, 182);
  g.font = '500 16px "Chakra Petch",sans-serif';
  list.forEach((n, i) => { g.fillStyle = i === cur ? '#ff7a1a' : '#cfd6e4'; g.fillText((i === cur ? '> ' : '') + n, VW / 2, 222 + i * 36); });
  g.font = '500 13px "Chakra Petch",sans-serif'; g.fillStyle = '#8f9bb4';
  g.fillText('Up/Down to choose, release to confirm', VW / 2, 222 + list.length * 36);
  g.textAlign = 'left';
}
