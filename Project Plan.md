# Action Game: Project Plan

**Last updated:** 12/06/2026 · **Engine:** browser JavaScript (decided 12/06/2026)

The test room (`prototype/test-room.html`) is rebuilt as a real project: small files by topic, the test room's tuning as the defaults, and automated tests that prove the feel carried over exactly. The prototype stays unchanged as the reference.

---

## Decisions
- **Browser JavaScript, no build step.** The files run as they are on GitHub Pages. Playing locally needs a small local server (the old prototype still opens by double-clicking).
- **The new test room is public** on the Pages site as `test-room.html`, even while it's a partial build. The design docs, the prototype and the tests stay off the site.
- **Same feel, checked by a machine.** A parity test plays the same button presses through the prototype and the new build and checks the hero matches every frame.
- **Every number has a name.** Tuning, move data, enemy stats and energy levels live in `src/config/`, with the prototype's exact values.
- **Saved tuning carries over:** the new build reads the same browser storage as the prototype.
- **Levels are files** in `levels/`, one JSON file per level, written by the level editor.
- **Camera like Mega Man X (decided 12/21/2026, replacing the Mega Man Maker style screens from 12/06).** The hero stays at the horizontal centre whichever way he faces (no lookahead). The camera follows at a max scroll speed of 5 px per frame (on the tuning board), so it lags a little on dashes and catches up, but never lets the hero within 120 px of the view's sides (72 px top and bottom). No vertical scrolling except inside camera zones the level places; outside zones the level is a stack of one-view-tall bands. Scroll limits are lines the camera's edge stops at. Doors are boss-style shutters: walking into one opens it, the camera scrolls through while the hero walks in, and it closes behind him.
- **Level editor as a Windows desktop program (decided 12/21/2026).** Electron, in `desktop/`. Runs offline, opens straight into the editor, keeps levels in `Documents\Megametroidvania\Levels` with normal Open, Save and Save As. A GitHub Actions workflow builds the installer on every push to main and posts it on the Releases page as "Latest Windows build". The editor is no longer on the Pages site; the test room still is.

---

## Structure

```
Action-Game/
  index.html                 Pages landing page
  test-room.html             New test room (public). ?level=name loads levels/name.json
  editor.html                Level editor (public)
  levels/test-room.json      The test room layout as a level file
  prototype/test-room.html   Original, unchanged reference (not on the site)
  src/
    main.js                  Starts the game in the page: screen, loop, input
    game.js                  One game: hero, level, effects, update order, camera
    core/      loop.js (fixed 60 updates per second), rng.js (repeatable random), math.js
    config/    tuning.js (tuning board defaults), constants.js (fixed values),
               tiers.js (energy levels), settings.js (browser storage), enemies.js (sizes, colours)
               later: moves.js, shots.js
    input/     devices.js (keyboard + controller), input.js (presses, double-taps, motion history)
    world/     level.js (reads level files), collision.js (pixel-by-pixel moves, platforms),
               camera.js (Mega Man X style camera), doors.js (doors that open and close)
    dev/       tuning-board.js (the tuning board, on the test room and in the desktop editor)
    player/    player.js (hero and helpers), movement.js (run, jump, dash, slide, crawl),
               walls.js (climb, ceiling hang)
               later: attack, special, grab, hurt
    effects/   particles.js (sparks, pop-up words)
    render/    renderer.js, background.js, level.js, hero.js (cyborg ninja), energy.js
               (energy balls, crackle, shield), effects.js, hud.js
               enemies.js (enemy bodies; step 5 adds bars and reactions)
               later: sword.js, menu.js, hitboxes.js
    editor/    model.js (placing, erasing, moving, resizing, undo; no page needed),
               view.js (grid, placed objects, previews, palette icons),
               files.js (save to a folder, download, open, browser copy), editor.js (the page)
    later:     grapple/, combat/, enemies/
  desktop/     the Windows app: main.js (window, Levels folder, file dialogs, menu), preload.js
               (what the page may ask for), copy-app.mjs, smoke.check.cjs (a test run of the app)
  assets/fonts the fonts, shipped so everything works offline
  .github/workflows/windows-desktop.yml  builds the installer and posts it on Releases
  tests/       harness.js, prototype.js (runs the old test room in Node),
               movement, level, parity and editor tests (npm test);
               browser/editor.check.cjs drives both pages in a headless browser (npm run check:browser);
               later grapple, combat, enemies and Playwright screenshot comparisons
  package.json Only for running tests
```

---

## Level files

One JSON file per level, readable in a diff:

- `name`, `width`, `height` (in 16 px tiles).
- `tiles`: one text row per tile row. `.` empty, `#` solid, `=` one-way platform.
- `start`: the tile the hero starts in (feet on the bottom of that tile).
- `objects`: a list, each with a `type`, a tile position and its own settings:
  - `hook`: a grapple point, placed on a grid corner.
  - `soldier` (`aim`: `high` or `low`), `drone`, `heavy`, `fighter`, `kicker`: ground enemies stand on the bottom of their tile; drones hover from the top of theirs.
  - `sign`: a text label (`text`).
  - `zone` (`w`, `h`): a camera zone, from its top-left tile.
  - `limit` (`dir` `v` or `h`, `len`): a scroll limit on a grid line: `v` stops sideways scrolling at column `x` for `len` rows from `y`; `h` stops up-down scrolling at row `y` for `len` columns from `x`.
  - `door`: a door 2 tiles wide and 4 tall, from its top-left tile.

---

## Level editor (Mega Man Maker style)

A page for building levels by clicking, and testing them instantly.

- **Camera tools:** Camera zone (drag a box where the camera may scroll up and down; a click makes one view), Sideways and Up-down scroll limits (click a grid line), Door (click the floor where it stands). Zones and limits have size settings.
- **Palette:** tiles (solid, one-way platform, eraser), enemies (soldier high, soldier low, drone, heavy, fighter, kicker), grapple point, start point, sign.
- **Placing:** click to place on the grid, drag to paint tiles, right-click to erase. Scroll the level with the arrow keys, the mouse wheel or by dragging the view. Undo and redo.
- **Edit and play with one button:** Tab (or the controller's View button) switches between editing and playing at any spot. Going to play drops the hero in at the editor cursor, with every enemy back at its placed spot. Going back to edit keeps the view where the hero was.
- **Per-object settings:** select an object to open its settings: a soldier's aim, a sign's text, and so on. The level itself has a name and a size (add or remove rows and columns).
- **Saving (desktop app):** levels are kept in `Documents\Megametroidvania\Levels` (the test room is copied there on first run). Open, Save and Save As work like any Windows program and start in that folder; Ctrl+S, Ctrl+Shift+S, Ctrl+O and Ctrl+N work too. The window title shows the file, with a * while there are unsaved changes. The current work is also kept by the app, so closing it loses nothing; next time it opens where you left off. To add a level to the repo, upload its file to `levels/` on GitHub (or send it to Claude).
- **In a browser** (for working on the code): the same editor page saves into a picked folder in Chrome or Edge, or downloads the file.
- Enemies and grapple points work in play mode.

---

## Build order

Each step is tested before the next starts.

1. **Core, input, collision, level files, movement and the hero's look.** Run, jump, double jump, dash, dash jump, air dash, double-tap dashes, wall slide and kick, climb, ceiling hang, crouch, slide, crawl, drop through. The cyborg ninja with all movement poses. The test room loaded from `levels/test-room.json`. Parity tests against the prototype.
2. **Level editor** as described above.
3. **Grapple.**
4. **Combat:** block, shooting, melee, sword, grabs, specials, hit pause, energy levels, HUD weapon names and the weapon menu.
5. **Enemies.**
6. **Screenshots compared against the prototype** (the tuning board is done: on the test room and in the desktop editor).

Then: levels with spaced-out encounters, ability unlocks and progression.

---

## Status
- [x] Docs match the test room (merged 12/06/2026).
- [x] Step 1 (12/06/2026): movement, level files and the hero's look. The test room loads from `levels/test-room.json`. Parity tests show the hero matches the prototype on every frame across 10 spots in the room (random button runs and scripted moves).
- [x] Step 2 (12/06/2026): level editor at `editor.html`, public on the Pages site. Palette of blocks, platforms, eraser, all five enemies, grapple point, start point and signs; click to place, drag to paint, right-click to erase, undo and redo; Tab or the controller's View button plays from the mouse spot and back; settings for soldiers' aim and sign text; level name and size; save to a folder (Chrome, Edge), download, open, and a working copy kept in the browser. The game camera now also scrolls up and down for levels taller than the screen.
- [x] Camera like Mega Man Maker (12/06/2026), then replaced by the Mega Man X camera.
- [x] Camera like Mega Man X, desktop editor, Windows installer on Releases, tuning board with camera speed, fonts shipped for offline use (12/21/2026).
- [x] Step 3 (12/26/2026): grapple. Throw, re-aim, pull in, swing, rope length, sticking to walls, ceilings and platforms, hanging from the rope, and the enemy pulls (ready for step 5). Parity tests compare the hook every frame too, with RT in the random runs and scripted moves for each grapple rule.
- [x] Step 4 (12/26/2026): combat. Block, shooting (Shot, Spread, Arc, charge shot), melee (4-hit combo, launcher, sweep, shoulder tackle, air combo, crawl jab, kicks while hanging, swinging and climbing), the sword moves (combo finisher, downward air slash, draw-and-cut, whirlwind, plunging stab, rising slash), specials, grabs and throws, quick-rise, hit pause, energy levels, weapon switching and the paused menu, the HUD weapon names and every combat pose. Parity tests cover every button in random play plus scripted moves for each attack. Hits, grabs and guards need enemies, so they are checked against the prototype in step 5.
- [x] Step 5 (12/26/2026): enemies. Soldiers, drones, the heavy (poise, shockwave), the fighter and the kicker, with their windups, strikes, reactions, guard breaks, grabs and throws, grapple pulls, health and guard bars. Parity tests compare every enemy every frame across the room with every button, with Math.random fixed low and high in both builds so both sides of every chance happen, plus scripted fights. The rebuild of the test room is complete.
- [ ] Step 6: screenshots compared against the prototype.

## Fixes made on purpose
Changes from the prototype that David asked for. The prototype file stays unchanged; the parity tests apply the same fixes to it (`tests/prototype.js`) and check everything else still matches.

- **Dash jump (12/06/2026):** pressing Jump during a ground dash now keeps dash speed in the air, like Mega Man X. The hero leaves the ground on the frame Jump is pressed, the same as a jump from standing. The prototype waited one frame on the ground, which cleared the dash jump and dropped to run speed.
- **Camera (12/21/2026):** the prototype's camera snapped to the hero with a 60 px lead in the facing direction. The camera now works like Mega Man X (see Decisions). Movement is unchanged: the parity tests check the hero every frame and never the camera.
