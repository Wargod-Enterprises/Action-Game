import { drawBackground, drawLevel, drawEffects, drawHitboxes } from './world.js';
import { drawHero } from './hero.js';
import { drawHUD, drawMenu } from './hud.js';
import { drawHook } from '../player/grapple.js';
import { drawEnemy } from './enemies.js';

// Draws one picture of the game. Reads the game state, never changes it.
export function draw(g, G) {
  drawBackground(g, G);
  g.save(); g.translate(-Math.round(G.camX), -Math.round(G.camY || 0));
  drawLevel(g, G);
  for (const e of G.enemies) if (!e.dead) drawEnemy(g, e, G.frame);
  drawHook(g, G);
  drawHero(g, G);
  drawEffects(g, G);
  if (G.cfg.hitboxes) drawHitboxes(g, G);
  g.restore();
  drawHUD(g, G);
  if (G.menu) drawMenu(g, G);
}
