# Action Game: Handoff to Claude Code

Dec 5, 2026 · David

## Overview

The combat and movement design is locked in a playable browser test room, and the next step is to rebuild it as a real project in Claude Code. This doc has everything a fresh Claude Code session needs to do that without the chat history.

- **Game:** working title Megametroidvania, by David (Wargod Enterprises). A 2D action platformer that mixes Mega Man X movement (dash, dash jump, air dash, wall kick), Contra 8-way shooting with crouch, Metroid exploration with a crawl in place of the morph ball, Castlevania-style traversal, and fighting game melee (combos, motion-input specials, grabs).
- **Enemy design rule:** weak enemies go down in a few hits or shots; strong ones block, poise through hits or punish, so you reach for combos, grabs, guard breaks and specials.
- **What exists:** one self-contained HTML5 canvas file (about 1,990 lines of JavaScript) with the full moveset, five enemy types, a tuning board and three energy levels. Everything in it has been playtested by David and tested headlessly.
- **What the handoff is for:** carry the exact feel over into a structured codebase, keep docs in the repo, and build levels and progression on top. Every ability is available from the start in the test room; in the game they will be unlocked, not built later.

## Where things live

The test room in `prototype/test-room.html` is the source of truth.

| Item | Where | State |
| --- | --- | --- |
| Test room (playable) | `prototype/test-room.html`, also the [Action Game Test Room artifact](https://claude.ai/artifact/C4P7otVrxtg3nBgmntJ2r6) | Current: includes the sword moves. About 1,990 lines |
| Repo | GitHub: Wargod-Enterprises/Action-Game | |
| `Combat & Controls.md` | Repo | Behind: missing the cyborg ninja look, the enemy roster, hit pause and the sword |
| `Design Doc.md`, `Brainstorm History.md`, `README.md` | Repo | Behind on the same items; README links the test room |
| `_config.yml` | Repo | Keeps `prototype/` off the GitHub Pages site |
| `index.html` (repo root) | Repo | GitHub Pages landing page |

## Moving into Claude Code

1. **Access:** the Claude GitHub App is installed on the Action-Game repo, so Claude Code on the web can clone and push.
2. **Decide the engine** before any rebuild (see Open decisions). Browser JavaScript keeps the current code; Godot means a port.
3. **First prompt for Claude Code:**

> Read HANDOFF.md and prototype/test-room.html. Update Combat & Controls.md, Design Doc.md and Brainstorm History.md so they match the test room exactly (the cyborg ninja look, enemies, hit pause, sword moves). Then propose a project structure for the game in [engine], with the test room's tuning values as defaults. Don't build until I confirm the plan.

## Controls

Every action has its own button, so jump, dash, shoot, melee, block and grapple never share an input. Controller uses the standard Xbox-style layout through the Gamepad API (analog stick and d-pad both work).

| Controller | Keyboard | Does |
| --- | --- | --- |
| D-pad / left stick | Arrows | Move and aim (8-way shots, analog grapple aim). Down crouches |
| A | Z | Jump. Again in the air: double jump. On a wall: wall kick |
| B | C | Dash. Hold a direction in the air to air dash that way |
| X | X | Shoot. Hold to charge |
| Y | V | Melee. Up or Down changes the attack |
| LT | A | Block (EM shield) |
| RT | S | Grapple. Hold to throw farther; let go right after it hooks to pull in; keep holding to swing |
| LB / RB | Q / W | Tap: next shot / melee weapon. Hold: paused weapon menu |

There is no button to stand still and aim; crouching covers low shots.

## Movement rules

Movement follows Mega Man X precision: no buffering, no auto-help, and each rule below was set by playtest feedback. Keep these exactly.

- **Turning:** turning around moves the hero only 1 pixel on the turning frame, not a full step.
- **Jump and double jump:** A jumps; A again in the air double jumps.
- **Dash (MMX style):** B dashes and lasts as long as B is held, up to the dash length. Let go to stop. Press only: no input buffer, no early cut.
- **Dash jump:** jumping out of a dash keeps dash speed in the air.
- **Air dash:** 8-way, pointed by the held direction, same speed and length as the ground dash in every direction.
- **Double-tap dash:** double-tap left or right to dash that way; double-tap Up to dash straight up (also from standing); double-tap Down in the air to dash straight down.
- **Wall kick:** A against a wall. It must fire instantly even while holding Up and toward the wall. Never change how wall kicks work.
- **Climb:** any wall, from the start. Needs Up + toward the wall. It never catches you while rising from a wall kick (climb only engages when falling and after the kick push ends).
- **Ceiling hang:** Up under a ceiling. Arms move hand over hand while moving. Switching from Up to Down keeps the grip for 7 frames, so Down + Y can kick below.
- **Slide and crawl:** Down + B slides; the slide becomes a crawl in low spaces. You can shoot, block and melee (low jab) while crawling.
- **Crouch:** Down. Block, shoot and the sweep work crouched. Letting go of Down stands you up, even mid-attack.
- **Drop through:** Down + A on a one-way platform.
- **Hitting something in the air** refreshes the air dash and the air special.

## Grapple rules

The grapple is a hold-to-throw hook on RT that sticks to any surface; tapping pulls you in, holding lets you swing. Describe it as "pull in", never "zip" or "reel in".

- **Aim:** the analog stick gives any angle; the d-pad gives 8 directions. You can still change the angle for a moment after throwing (until the hook has flown 60px). No lock-on, no target marker, no surface search.
- **Length:** the hook flies only while RT is held, up to 230px. Letting go before it hooks pulls it back.
- **Pull in:** let go of RT within 14 frames of the hook attaching and you are pulled to it.
- **Swing:** keep holding RT after it hooks to swing on the rope. Jumping off the swing is a full jump.
- **Sticks to any surface,** including one-way platforms you can drop through. Jump off the rope to land on top of a one-way platform.
- **Arriving at a wall or ceiling:** hold toward the surface as you arrive and the hook lets go while you stay on it (climbing a wall, or hanging with Up). Dedicated grapple points (the circles) stay as swing points; you don't grab them.
- **Staying on the rope from a wall or ceiling:** while climbing or hanging, throw the grapple at the surface you're on and keep holding RT; let go of the wall and you stay hanging from the rope.
- **Enemies:** soldiers and drones get yanked to you; fighters, kickers and heavies pull you to them.
- **Kicks while hanging from the rope** keep your swing going.

## Combat

Combat layers Mega Man shooting, an EM shield, a beat-'em-up melee kit and two fighting game specials; fists and kicks are the default and the sword comes out for the big moves.

### Shooting (X)

- 8-way aim with the d-pad or stick; crouching shoots forward low; on a wall you shoot away from it. Up to 4 normal shots on screen.
- Normal shot: 1 damage, 8 guard damage. Hold X 45 frames for a charge shot: 5 damage, 45 guard damage, pierces.
- Shot weapons (LB): **Shot** (straight), **Spread** (three shots, about 15 degrees apart), **Arc** (lobbed: speed 6.5 plus 6.5 upward, gravity 0.25, lasts 180 frames).
- Charging shows a glow around the hero; there is no charge meter or input display in the HUD.

### Block (LT)

- An EM shield projected from the open hand, blue-white and a bit larger than the body. Blocks hits from the front only.
- Works standing, crouching, crawling and in the air. You move at 40% speed while blocking.

### Melee (Y)

Melee weapons (RB) set speed and reach: Fast (range 26, 2 damage, 3/5/7 frames startup/active/recovery), Heavy (range 30, 4 damage, 8/6/14), Reach (range 50, 2 damage, 6/6/10). A press during a swing is queued and fires the moment the hit ends; jump or dash cancels recovery. No move costs health.

| Input | Move | Notes |
| --- | --- | --- |
| Y, Y, Y, Y | 4-hit combo | Three punches, then a **sword slash** finisher (knocks back) |
| Hold Y, release | **Sword draw-and-cut** | Hold 22+ frames: hand goes to the hilt over the shoulder. 2.5x damage, knocks down |
| Y + A together | **Sword whirlwind** | Within 3 frames. Hits all around you |
| Up + Y | Uppercut launcher | Stays on the ground, launches the enemy |
| Down + Y | Sweep | Done crouched |
| Dash, then Y | Shoulder tackle | Stops the dash, shoves the enemy back and knocks it down |
| A, then Y, Y | Air combo | A punch, then a **downward sword slash**. Two hits per jump |
| Down + Y in the air | **Plunging sword stab** | Straight down; bounces off enemies |
| Y while crawling | Low jab | Repeatable |
| Y while hanging or on the rope | Kick (Down + Y kicks below) | Hands keep hold |
| Y while climbing | Kick out away from the wall | |
| A as you get hit | Quick-rise | |

**Sword hits** reach 12px further and do 1.5x guard damage. The blade glows in the energy level's color and leaves a slash trail. The scabbard on the back shows empty while it's drawn.

### Grabs

Toward + Y up close grabs for 45 frames. Then: Y = overhead slam, away + Y = fling behind, Down + Y = ground slam, toward + Y or waiting = throw. Heavies and fliers can't be grabbed. The grab's own button press doesn't count as a follow-up.

### Specials (one each per jump)

| Input | Special | Look |
| --- | --- | --- |
| ↓ ↘ → + Y | Rush kick | Flying kick pose, energy at the foot |
| → ↓ ↘ + Y | **Rising sword slash** | Blade sweeps from low forward to overhead |

Motion inputs read a 14-frame input history (a numpad-style buffer). No move names appear on screen.

### Hit pause and energy levels

- Hit pause: 1 frame on melee hits and throws (tunable 0 to 6); blocked hits get 1 less; shots get none.
- Energy levels are upgrades that change damage, size and color of everything (melee, specials, dash, shield, shots):

| Level | Damage and guard damage | Effect size | Look |
| --- | --- | --- | --- |
| Normal | 1x | 1x | White swing flash, cyan shots |
| Fire | 2x | 1.3x | Orange fire glow |
| Lightning | 3.5x | 1.6x | Blue-white glow with crackling bolts |

## Enemies

Five enemy types cover the weak-to-strong range; the weak ones fall to a few hits or shots, the strong ones force combos, grabs and guard breaks.

| Enemy | Size (px) | HP | Behavior | Answer |
| --- | --- | --- | --- | --- |
| Soldier (orange) | 16 x 24 | 4 | Rifle. High shooters stand, low shooters crouch; rifle height shows where the shot goes | A few shots or hits. Grabbable, yanked by the grapple |
| Drone (blue-grey) | 22 x 14 | 3 | Hovers and fires aimed shots; its eye flashes before firing | Shoot it or pull it in with the grapple. Can't be grabbed |
| Heavy (grey) | 30 x 44 | 24 | Poise: weak hits do half damage and no flinch. Its slam sends a shockwave both ways along the floor (12 damage) | Strong hits: knockdowns, launchers, charge shots, Fire or Lightning, big guard-damage moves. Jump or block the wave. Can't be grabbed |
| Fighter (purple) | 22 x 38 | 40 | Blocks from the front (guard bar), winds up flashing yellow, strikes, then is open | Break the guard (sword, charge shot, tackle), grab, specials, or punish after the strike |
| Kicker (teal) | 20 x 36 | 28 | Fast, short windup, jump-kicks anti-air, hops back half the time. Also blocks from the front | Same as the fighter; don't jump in carelessly |

Shared rules: a blocked hit fills the guard meter, and at 100 the guard breaks (dazed stars, 110 frames open). Guard meter drains slowly. Knocked-down enemies lie flat; hurt enemies recoil. The test arena is crowded (standing still there cost about 78 HP in 10 seconds), so real levels should space encounters out.

## Hero look and visual rules

The hero is a metallic cyborg ninja, drawn in code from shapes (no sprites yet); it went robot, then exoskeleton, then settled here.

- **Palette:** silver metal plates, black gunmetal suit, cyan glow lines and core, red headband and a trailing red scarf that flows with speed.
- **Body:** hood with a silver face mask and glowing eye slit; a neck; a slightly small head; chest plate with a glowing spine line and a pulsing core; shoulder plate; sword in a scabbard on the back.
- **Limbs:** dark metal struts with a silver plate on the upper segment, a cyan circuit line and metal joints. Metal uses vertical gradients plus white glints.
- **Poses:** every state has its own pose: run, jump, fall, crouch, crawl, slide, climb, ceiling hang (hand over hand), rope swing, each attack, grab, hurt, rush kick (flying kick, energy at the foot), and the dash as a shield bash (shield pointed along the dash, body leans only on sideways dashes).
- **Effects:** melee and specials show energy balls at the fist or foot (white flash at Normal, fire or lightning above). Shots and charge shots use the same level colors.
- **HUD:** a very transparent box with the HP bar and the current shot and melee weapon names. No state text, no move names, no charge meter, no input display, no room label.
- **Enemies** are drawn the same way, each with its own color and a health bar; fighters also show a guard bar.

## Tuning defaults and constants

These are the values David tuned by feel at 60 updates per second; carry them over as the starting defaults. Speeds are in pixels per frame.

| Setting | Default | Notes |
| --- | --- | --- |
| Run speed | 2.6 | |
| Jump power | 8.2 | Upward speed at jump |
| Gravity | 0.42 | Per frame |
| Max fall speed | 7.5 | |
| Dash speed | 5.2 | Ground, air and dash jump |
| Dash length | 22 frames | Max while holding B |
| Tackle knockback | 9 | Shoulder tackle push |
| Hit pause | 1 frame | Slider 0 to 6 |
| Climb speed | 1.4 | |
| Wall slide speed | 1.6 | |
| Wall kick push | 3.4 | Sideways push off the wall |
| Motion input window | 14 frames | Specials |
| Tap vs hold (LB/RB) | 220 ms | Longer opens the menu |
| Grapple max length | 230 px | |
| Double-tap window | 15 frames | Double-tap dashes |
| Full charge | 45 frames | Charge shot |
| Heavy hold | 22 frames | Draw-and-cut |
| Grapple pull-in window | 14 frames | Release after hooking |
| Tile size | 16 px | Test level is 170 x 34 tiles, view 960 x 544 |
| Hero height | 36 standing, 22 crouched, 14 sliding or crawling | |

Toggles, all on by default: grapple sticks anywhere, double-tap dash, double jump, air dash, climb, grapple. The tuning board also has a hitbox view and the energy level picker, saves to browser storage, and has a Copy settings button.

## Prototype code structure and testing

The test room is one HTML file with plain JavaScript on a canvas, a fixed 60 updates per second loop and pixel-stepped collision. Its sections map naturally onto modules for the real project.

| Section | What it holds | Likely module |
| --- | --- | --- |
| Settings | `DEF` tuning values, constants, saved settings | config |
| Level | Tile map (solid, one-way platform = tile 2), grapple points, spawns | level |
| Collision | `moveX` / `moveY` with sub-pixel remainders, one-way platform checks | physics |
| Input | Keyboard + Gamepad API, pressed/released edges, double-tap and motion-input history | input |
| Player state machine | normal, dash, airdash, slide, crawl, climb, hang, atk, dive, special, grab, hurt, swing, pullin, power | player |
| Damage | `hitEnemy` (block, guard break, heavy poise), player damage, hit pause | combat |
| Weapons, shooting, melee | Weapon switching and menu, shots, attack data, hitboxes, sword geometry | combat |
| Grapple | Hook flight, attach, swing, pull in, stick to surfaces | grapple |
| Enemies | Per-type AI (walker, drone, heavy slam, fighter, kicker), shots, shockwaves | enemies |
| Drawing | Background, tiles, hero (limb, head, body, sword helpers), enemies, effects, HUD, menu | render |
| Tuning board | Page UI: sliders, toggles, energy picker, Copy settings | dev tools |

Testing approach that worked well: a headless Node harness stubs the canvas, input and timing, runs the real game code and scripts inputs frame by frame (wall kick timing, grapple cases, dashes, combos, sword moves, plus a random-input fuzz run). Playwright screenshots check how poses and effects look. Use open floor around tiles 76 to 98 for tests; other spots sit inside the tunnel or near a pit and give false results. Keep this kind of test suite in the real project.

## Working with David

David designs by playing and giving short feedback; these habits kept the test room sessions on track.

- **Discuss before building.** When he shares an idea, talk it through and offer to build. Build only after he confirms.
- **Deliver finished results,** tested, rather than a plan of how you'd do it.
- **Change only what he asked.** Every other feel detail stays. If a request can be read two ways, ask one short question first (a wrong guess on the dash cost two rounds).
- **Revert cleanly when asked.** He tries ideas and takes some back (aim assist, a dash buffer).
- **He isn't a programmer.** Explain in plain game terms, not code terms.
- **Words:** no em dashes in text written for him. The grapple "pulls in", never "zips" or "reels in".
- **Feel references:** Mega Man X for movement precision, Contra for 8-way shooting, Metroid for exploration, Castlevania for traversal, TMNT arcade games for beat-'em-up combo ideas.
- He likes replies to end with the current date.

## Open decisions and next steps

The engine choice comes first, because it decides whether the test room code is kept or ported.

**Open decisions**

- [ ] **Engine:** stay in browser JavaScript (keeps the current code, easy to share on GitHub Pages) or move to Godot (better tools for levels, sprites and exporting to PC or console, but a full port).
- [ ] **Melee weapons and the sword:** whether Fast, Heavy and Reach should also change the sword that comes out (katana, heavy blade, chain-sword).
- [ ] **Unlock order:** which abilities the player starts with and which are found (all are built and on in the test room).
- [ ] **Art:** keep drawing the hero in code, or move to sprites.

**Next steps**

1. Update the repo docs to match the test room.
2. Choose the engine and agree on a project structure before writing code.
3. Rebuild the test room in the new structure with the same tuning, and port the headless tests so the feel can be checked automatically.
4. Then levels, encounter spacing, ability unlocks and progression.
