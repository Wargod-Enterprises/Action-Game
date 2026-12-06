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
- **Camera like Mega Man Maker (decided 12/06/2026).** A level is a grid of screens, each exactly one view (60 x 34 tiles). The camera stays centred on the hero but only shows the hero's screen and screens connected to it. Side by side screens are connected by default (the camera scrolls across); above and below are not (crossing is a screen transition: the action freezes and the camera slides over in 56 frames). Screens that are off are walls at the sides and top, and a pit below. Levels without a screen list, like the test room, have every screen on and connected.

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
    world/     level.js (reads level files, screens), collision.js (pixel-by-pixel moves, platforms),
               screens.js (Mega Man Maker style camera, transitions, walls and pits)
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
  dev/         tuning-board.js (step 6)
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

---

## Level editor (Mega Man Maker style)

A page for building levels by clicking, and testing them instantly.

- **Screens tool:** click inside a screen to switch it on or off (placing anything switches its screen on), click the edge between two screens to make it connected (dashed cyan) or a transition (solid orange).
- **Palette:** tiles (solid, one-way platform, eraser), enemies (soldier high, soldier low, drone, heavy, fighter, kicker), grapple point, start point, sign.
- **Placing:** click to place on the grid, drag to paint tiles, right-click to erase. Scroll the level with the arrow keys, the mouse wheel or by dragging the view. Undo and redo.
- **Edit and play with one button:** Tab (or the controller's View button) switches between editing and playing at any spot. Going to play drops the hero in at the editor cursor, with every enemy back at its placed spot. Going back to edit keeps the view where the hero was.
- **Per-object settings:** select an object to open its settings: a soldier's aim, a sign's text, and so on. The level itself has a name and a size (add or remove rows and columns).
- **Saving as files in the repo:**
  - Save writes `levels/<name>.json`. In Chrome or Edge you pick the repo's `levels` folder once and Save writes straight into it. Other browsers download the file instead.
  - From the public site, files reach the repo by uploading them on GitHub (Add file, Upload files, into `levels/`) or by sending them to Claude.
  - Open loads any level file. The current work is also kept in the browser automatically, so a closed tab loses nothing.
- Enemies and grapple points can be placed from the start; they act once their build steps are done.

---

## Build order

Each step is tested before the next starts.

1. **Core, input, collision, level files, movement and the hero's look.** Run, jump, double jump, dash, dash jump, air dash, double-tap dashes, wall slide and kick, climb, ceiling hang, crouch, slide, crawl, drop through. The cyborg ninja with all movement poses. The test room loaded from `levels/test-room.json`. Parity tests against the prototype.
2. **Level editor** as described above.
3. **Grapple.**
4. **Combat:** block, shooting, melee, sword, grabs, specials, hit pause, energy levels, HUD weapon names and the weapon menu.
5. **Enemies.**
6. **Tuning board,** then screenshots compared against the prototype.

Then: levels with spaced-out encounters, ability unlocks and progression.

---

## Status
- [x] Docs match the test room (merged 12/06/2026).
- [x] Step 1 (12/06/2026): movement, level files and the hero's look. The test room loads from `levels/test-room.json`. Parity tests show the hero matches the prototype on every frame across 10 spots in the room (random button runs and scripted moves).
- [x] Step 2 (12/06/2026): level editor at `editor.html`, public on the Pages site. Palette of blocks, platforms, eraser, all five enemies, grapple point, start point and signs; click to place, drag to paint, right-click to erase, undo and redo; Tab or the controller's View button plays from the mouse spot and back; settings for soldiers' aim and sign text; level name and size; save to a folder (Chrome, Edge), download, open, and a working copy kept in the browser. The game camera now also scrolls up and down for levels taller than the screen.
- [x] Camera like Mega Man Maker (12/06/2026): screens, connections, screen transitions, walls and pits at screens that are off, and the Screens tool in the editor. Learned from Mega Man Maker's level files: screens of one view each, connected side by side and not above and below by default, settings stored only when changed.
- [ ] Step 3: grapple.

## Fixes made on purpose
Changes from the prototype that David asked for. The prototype file stays unchanged; the parity tests apply the same fixes to it (`tests/prototype.js`) and check everything else still matches.

- **Dash jump (12/06/2026):** pressing Jump during a ground dash now keeps dash speed in the air, like Mega Man X. The hero leaves the ground on the frame Jump is pressed, the same as a jump from standing. The prototype waited one frame on the ground, which cleared the dash jump and dropped to run speed.
- **Camera (12/06/2026):** the prototype's camera followed the hero with a 60 px lead in the facing direction and only scrolled sideways. The camera is now centred on the hero and works by screens, like Mega Man Maker (see Decisions). Movement is unchanged; the parity tests still match every frame.
