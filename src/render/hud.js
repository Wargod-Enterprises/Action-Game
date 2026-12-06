import { MAX_HP } from '../config/constants.js';

// A very transparent box with the HP bar. Step 4 adds the shot and melee weapon names
// and the paused weapon menu.
export function drawHUD(g, G) {
  const pl = G.player;
  g.fillStyle = '#0b0e1455'; g.fillRect(10, 10, 300, 50);
  g.font = '500 13px "Chakra Petch",sans-serif';
  g.fillStyle = '#cfd6e4'; g.fillText('HP', 20, 30);
  g.fillStyle = '#000'; g.fillRect(44, 20, 150, 12);
  g.fillStyle = pl.hp > 40 ? '#4dd68a' : '#ff5a5a'; g.fillRect(44, 20, 150 * pl.hp / MAX_HP, 12);
}
