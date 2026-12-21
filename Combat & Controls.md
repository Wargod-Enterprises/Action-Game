# Action Game: Combat & Controls

## Overview
2D action platformer inspired by Mega Man X, Contra, Metroid, Castlevania and fighting games. Each series gives the game one layer:

| Layer | Source |
|---|---|
| How you move | Mega Man X (dash, dash jump, air dash, wall kick) |
| How you shoot | Contra (8-way aim, crouch) |
| How you explore | Metroid (crawl into tight spaces, gating) |
| How you get around | Castlevania and Bionic Commando (grapple swing) |
| How you beat strong enemies | Fighting games (motion specials, block, grab) and beat-'em-ups (combos, throws) |

**Status legend:** [DECIDED] = confirmed by David and built in the test room. [PROPOSED] = suggested, not yet confirmed. [OPEN] = not decided yet.

**Last updated:** 12/06/2026. This doc matches `prototype/test-room.html` exactly. The test room is the source of truth: if the two ever disagree, the test room wins and this doc gets fixed.

**Units:** the game runs at 60 updates per second. Times are in frames (60 frames = 1 second), speeds in pixels per frame, on a 16 px tile grid.

---

## 1. Controller layout [DECIDED]

Every action has its own button, so jump, dash, shoot, melee, block and grapple never share an input. Controllers use the standard Xbox-style layout through the browser's Gamepad API. The left stick and the d-pad both move.

| Controller | Keyboard | Does |
|---|---|---|
| D-pad / left stick | Arrows | Move and aim. Down crouches. The stick also aims the grapple at any angle. |
| A | Z (or Space) | Jump. Again in the air: double jump. On a wall: wall kick. |
| B | C (or Shift) | Dash. Hold a direction in the air to air dash that way. |
| X | X | Shoot. Hold to charge. |
| Y | V | Melee. Up or Down changes the attack. |
| LT | A | Block (EM shield). |
| RT | S | Grapple. Hold to throw it farther. Let go right after it hooks to pull in; keep holding to swing. |
| LB / RB | Q / W | Tap: next shot / melee weapon. Hold: weapon menu (pauses the game). |

There is no button to stand still and aim; crouching covers low shots.

### Moves at a glance [DECIDED]

| Input | Does |
|---|---|
| Double-tap left or right | Dash that way (air dash in the air) |
| Double-tap Up | Dash straight up (from standing too) |
| Double-tap Down in the air | Dash straight down |
| Down + B | Slide, then crawl in low spaces |
| Down + A on a platform | Drop through |
| Up + toward a wall | Climb (pulls you up onto ledges) |
| Up under a ceiling | Hang and move along it hand over hand |
| Y, Y, Y, Y | 4-hit combo: three punches, then a sword slash |
| Hold Y, release | Sword draw-and-cut |
| Y + A together | Sword whirlwind |
| Up + Y | Uppercut launcher |
| Down + Y | Crouching sweep |
| Dash, then Y | Shoulder tackle |
| A, then Y, Y | Air combo: punch, then a downward sword slash |
| Down + Y in the air | Plunging sword stab |
| Toward + Y, up close | Grab, then a slam or throw |
| ↓ ↘ → + Y | Rush kick |
| → ↓ ↘ + Y | Rising sword slash |
| A as you get hit | Quick-rise |

---

## 2. Movement [DECIDED]

Movement follows Mega Man X precision: no input buffering and no auto-help. Each rule below was set by playtest feedback.

| Move | How it works |
|---|---|
| Run | Run speed 2.6. Turning around on the ground moves you only 1 pixel on the turning frame, then you run. |
| Jump | Jump power 8.2, gravity 0.42, max fall speed 7.5. Let go of A early for a short hop. You can still jump for 6 frames after running off a ledge. |
| Double jump | A again in the air (90% of a full jump). Comes back on landing, a wall kick, a ceiling hang or leaving the grapple. |
| Dash | B on the ground. Speed 5.2, lasts while B is held, up to 22 frames. Let go to stop. Starts only on the frame you press (no buffer, no early cut). Can't dash while crouched (Down + B is the slide). |
| Dash jump | Jump out of a dash, or run off a ledge mid-dash, and you keep dash speed in the air. Holding B as you jump does the same. You leave the ground on the frame you press Jump, at dash speed (fixed 12/06/2026; the original prototype lost dash speed here). |
| Air dash | B in the air, aimed in 8 directions by the held direction (no direction = forward). Same speed and length as the ground dash in every direction. One per air time. An upward air dash keeps 40% of its speed when it ends; the others stop dead. |
| Double-tap dash | Double-tap left or right (within 15 frames) to dash that way; holding the second tap keeps it going. Double-tap Up to dash straight up, also from standing. Double-tap Down in the air to dash straight down. |
| Wall slide | Hold toward a wall while falling: slide speed 1.6. Sliding gives back the air dash and the air special. |
| Wall kick | A against a wall. Push 3.4 away from the wall, 95% of a jump upward. Fires instantly, even while holding Up and toward the wall. Gives back the double jump, air dash and air special. Holding B during the kick makes it a dash jump. |
| Climb | Up + toward any wall, at climb speed 1.4. Never catches you while rising from a wall kick: it only grabs when you are falling and the kick push has ended, so kicks chain fast. Climbing to the top pulls you onto the ledge; climbing into a ceiling switches to a hang. B dashes off the wall. |
| Ceiling hang | Up under a ceiling. Move along it at 1.7 (1.2x climb speed), arms going hand over hand. Switching from Up to Down keeps the grip for 7 frames, so Down + Y can kick below. B dashes off. |
| Crouch | Down alone on the ground. Down + left or right walks and aims diagonally instead. Block, shoot and the sweep all work crouched. |
| Slide | Down + B. Speed 5.7 (1.1x dash speed) for the dash length. Turns into a crawl if there's no room to stand when it ends. The slide also hurts enemies like the dash does. |
| Crawl | Speed 1.3. B slides again. You stand up when you let go of Down and there's room. You can shoot, block and low jab while crawling. |
| Drop through | Down + A on a one-way platform. |
| Falling off the level | Puts you back at the start. |

**Hitting something in the air** (a hit or a blocked hit) gives back the air dash and the air special, but not the double jump.

Air dash, double jump, double-tap dash, climbing and the grapple each have an on/off switch, all on for now. They become unlocks later ("build first, lock later").

---

## 3. Grappling hook (RT) [DECIDED]

The grapple is a hold-to-throw hook. Tapping pulls you in; holding lets you swing.

- **Aim:** the stick gives any angle; the d-pad gives 8 directions; no direction = straight ahead. You can still change the angle until the hook has flown 60 px. No lock-on, no target marker, no surface search.
- **Length is how long you hold RT,** like the dash. The hook flies at 15 px per frame only while RT is held, up to 230 px. Let go before it hooks and it comes back.
- **Sticks to any surface:** walls, ceilings, floors, drop-through platforms, round hook points and enemies. (With the "grapple any surface" switch off, it only catches hook points and enemies.)
- **Pull in:** let go of RT within 14 frames of the hook attaching and you are pulled to it at 12 px per frame. Reaching a hook point gives you a little hop; reaching a platform drops you on top of it.
- **Swing:** keep holding RT after it hooks. Left and right pump the swing. Up shortens the rope, Down lengthens it (up to 230 px). A jumps off with a full jump.
- **Arriving at a wall or ceiling:** hold toward the wall (or Up at a ceiling) as you arrive and you stay on it, climbing or hanging. Round hook points stay as swing points; you don't grab them.
- **Staying on the rope from a wall or ceiling:** while climbing or hanging, throw the grapple at the surface and keep holding RT. Let go of the wall and you stay hanging from the rope.
- **Drop-through platforms:** hook the underside, then jump off the rope to land on top.
- **Enemies:** soldiers and drones get yanked to you (and land in a brief stagger). Fighters, kickers and heavies are too heavy: you get pulled to them.
- **Kicks on the rope** keep your swing going (see Melee).
- Can't be thrown while grabbing, hurt, sliding or crawling.

---

## 4. Shooting (X) [DECIDED]

- **8-way aim while moving** (Contra). Crouching shoots forward low. Crawling shoots forward. Hanging can't shoot upward. On a wall (climbing, or holding toward it in the air) you shoot away from it.
- Works while dashing, air dashing, climbing, hanging, swinging, being pulled in and crawling. Not while blocking or mid-swing (shooting during an attack's recovery cancels it).
- **Normal shot:** 1 damage, 8 guard damage, speed 8.5. Up to 4 on screen at once.
- **Charge shot:** hold X for 45 frames, then release. 5 damage, 45 guard damage, speed 7, pierces through enemies, bigger knockback.
- **Shot weapons (LB):**

| Weapon | Fires |
|---|---|
| Shot | One straight shot |
| Spread | Three shots about 15 degrees apart |
| Arc | A lob: speed 6.5 plus 6.5 upward, gravity 0.25, lasts 180 frames (about 340 px on flat ground) |

- Charging shows a faint glow around the hero after 15 frames and a full flashing aura at full charge. No charge meter.
- The charge shot is Shoot's special; there are no motion specials on Shoot.

---

## 5. Block (LT) [DECIDED]

- An **EM shield** projected from the open hand: a curved energy barrier a bit larger than the body, coloured by the energy level.
- **Blocks from the front only:** everything in front of you, plus a little past your centre. Blocks bullets, shockwaves and melee strikes. A blocked hit pushes you back slightly.
- Works standing, crouching, crawling and in the air. You move at 40% speed while blocking (50% of crawl speed when crawling) and keep your facing. Pressing block during a dash ends the dash.
- **The dash is a shield bash:** the same shield thrust forward along the dash direction (pointing up on up dashes). Dashing, air dashing and sliding into an enemy hits it (1 damage, 8 guard damage, small knockback).

---

## 6. Melee (Y) [DECIDED]

Fists and kicks are the default; the sword comes out for the big moves.

### Melee weapons (RB)

Melee weapons set the speed and reach of punches and kicks.

| Weapon | Range (px) | Damage | Guard damage | Startup / active / recovery (frames) |
|---|---|---|---|---|
| Fast | 26 | 2 | 12 | 3 / 5 / 7 |
| Heavy | 30 | 4 | 30 | 8 / 6 / 14 |
| Reach | 50 | 2 | 14 | 6 / 6 / 10 |

### Feel rules
- A Y press during a swing is remembered, and the next attack starts the moment the hit ends. It uses the direction you hold at that moment.
- Any action cancels an attack's recovery: moving, jump, dash, shoot, block or grapple. Jump and dash out of recovery work as a normal jump or dash.
- Each attack picks its stance from what you hold when it starts (Down = crouched sweep, otherwise standing). Ground attacks stand you up.
- Specials and the sword whirlwind can be started at any point of a melee attack; they cancel it.
- No move costs health.

### Ground moves

| Input | Move | Notes |
|---|---|---|
| Y, Y, Y, Y | 4-hit combo | Three punches (light push), then a **sword slash** finisher: 1.5x damage, knocks the enemy away, 4 frames more recovery |
| Hold Y 22+ frames, release | **Sword draw-and-cut** | While you hold, the hand goes to the hilt over the shoulder. Then a big cut: 2.5x damage, 60 guard damage before the sword bonus, knocks down. Fixed timing 6 / 6 / 14. Ground only |
| Y + A together | **Sword whirlwind** | Both within 3 frames. A 24-frame spin that hits all around you once: 3 damage, 55 guard damage, knocks enemies away from you. Works on the ground, in the air (you hang in place) and out of a dash |
| Up + Y | Uppercut launcher | Stays on the ground, launches the enemy high. 1.2x guard damage |
| Down + Y | Sweep | Done crouched. Low hitbox, pops the enemy up a little |
| Dash, then Y | Shoulder tackle | Stops the dash, shoves the enemy back (tackle knockback 9) and knocks it down. Weapon damage +1, 50 guard damage |
| Toward + Y, up close | Grab | See Grabs |

### Air moves

| Input | Move | Notes |
|---|---|---|
| A, then Y, Y | Air combo | A punch, then a **downward sword slash** that reaches below you and drives the enemy down and away. Two hits per jump |
| Down + Y in the air | **Plunging sword stab** | Straight down, blade past the feet. 3 damage, 30 guard damage. Bounces off enemies |

### Moves while holding on

| Where | Y does |
|---|---|
| Crawling | Low jab. Press again once it lands to keep jabbing |
| Hanging from a ceiling | Kick forward; Down + Y kicks below. Hands keep hold |
| Swinging on the rope | Kick forward; Down + Y kicks below. Keeps your swing going |
| Climbing a wall | Kick out away from the wall |
| Getting hit | Not Y: press A early (about the first 10 frames) to quick-rise |

### Sword moves
The sword comes out for six moves: the 4th combo hit, the 2nd air hit, the draw-and-cut, the whirlwind, the plunging stab and the rising slash.

- The 4th combo hit, the 2nd air hit and the draw-and-cut reach **12 px further** than the fist and do **1.5x guard damage**.
- The blade glows in the energy level's colour and leaves a **slash trail** along its arc. At Lightning it crackles.
- The scabbard on the back shows **empty** while the sword is out.
- The plunging stab and the rising slash carry an energy ball at the blade tip above Normal level.

### Grabs
- **Toward + Y up close** (on the ground) grabs and holds for 45 frames.
- Then: **Y** = overhead slam (over your head to the other side, knocks down, you turn around). **Away + Y** = fling behind you. **Down + Y** = ground slam (bounces the enemy up for a follow-up). **Toward + Y**, or waiting, = throw forward.
- Thrown and flung enemies knock into others on the way (3 damage, 40 guard damage).
- The grab's own button press doesn't count as a follow-up.
- **Who can be grabbed:** soldiers, fighters and kickers. Heavies and drones can't. A fighter can't be grabbed mid-strike.
- Grab damage (not raised by energy level): throw or fling 2 (6 on a fighter or kicker); overhead slam 3 (7); ground slam 2 (5).

### Specials (motion + Y)

| Input | Special | Does | Look |
|---|---|---|---|
| ↓ ↘ → + Y | Rush kick | Flies forward at speed 9 for 16 frames. 4 damage, 45 guard damage | Flying kick pose, leaning back, energy at the foot |
| → ↓ ↘ + Y | **Rising sword slash** | Leaps up (speed 10.5) while drifting forward. 4 damage, 45 guard damage, launches high | Blade sweeps from low forward to overhead |

- Motion inputs read the last 14 frames of directions (a numpad-style buffer), relative to the way you face. If both match, the rising slash wins.
- Work on the ground and in the air. **One air special per jump;** landing, a wall slide or kick, a ceiling hang, the grapple or hitting an enemy gives it back.
- No move names appear on screen.

---

## 7. Hit pause [DECIDED]

- A short freeze when a hit connects: **1 frame** by default, tunable 0 to 6.
- Full hit pause on melee hits, sword hits, specials, dash bumps, grab slams and throws, and thrown enemies hitting others.
- **1 frame less** when the hit is blocked by a fighter's guard or shrugged off by a heavy.
- **Shots get none.**
- The whole game freezes (enemies, shots, effects); the picture still draws. A button you press during the freeze still counts when it ends.

---

## 8. Energy levels [DECIDED]

Energy levels are upgrades that change the damage, size and colour of everything energy-based: melee flashes, the sword, specials, the dash and shield, sparks, charge glow and every shot type.

| Level | Damage and guard damage | Effect size | Look |
|---|---|---|---|
| Normal (start) | 1x | 1x | White swing flash on punches, cyan shots, pale shield |
| Fire (first upgrade) | 2x | 1.3x | Orange fire glow, energy balls at the fist or foot |
| Lightning (second upgrade) | 3.5x | 1.6x | Blue-white glow with crackling bolts |

The multiplier applies to every hit on an enemy except grab slam and throw damage.

---

## 9. Enemies [DECIDED for the test room]

Weak enemies go down in a few hits or shots; strong ones block, poise through hits or punish, so you reach for combos, grabs, guard breaks and specials.

| Enemy | Size (px) | HP | Behavior | Hits you for | Answer |
|---|---|---|---|---|---|
| Soldier (orange) | 16 x 24 | 4 | Walks toward you and fires a rifle shot every 2.3 to 3.3 seconds. High shooters stand (crouch under), low shooters crouch (jump over); the rifle height shows where the shot goes | 8 per shot | A few shots or hits. Grabbable, yanked by the grapple |
| Drone (blue-grey) | 22 x 14 | 3 | Hovers above and to the side of you and fires an aimed shot every 2.2 to 3 seconds; its eye flashes before firing | 8 per shot | Shoot it or yank it in with the grapple. Can't be grabbed |
| Heavy (grey) | 30 x 44 | 24 | Slow. Raises both arms (40-frame windup), then slams: a hit around its feet plus a shockwave both ways along the floor | 16 slam, 12 shockwave | Strong hits (see poise). Jump or block the wave. Can't be grabbed |
| Fighter (purple) | 22 x 38 | 40 | Guards from the front. Winds up (flashes yellow, 26 frames), lunges with a punch, then is open for 36 frames. Punches upward if you're above it | 14 | Break the guard, grab, specials, or punish after the strike |
| Kicker (teal) | 20 x 36 | 28 | Faster, short windup (14 frames), lunging kick. Jump-kicks to meet you if you're above it. Hops back half the time after attacking. Also guards from the front | 10 | Same as the fighter; don't jump in carelessly |

**Shared rules:**
- **Guard (fighter and kicker):** they block hits from the front while walking or winding up. A blocked hit fills the guard meter by its guard damage (times the energy level); at 100 the guard breaks: dazed stars, open for 110 frames. The meter drains slowly while they walk. Grabs and hits from behind get past the guard.
- **Poise (heavy):** light hits do half damage and don't flinch it. A hit is strong enough if it knocks down, launches, does 4+ damage after the energy multiplier, or does 40+ guard damage. In practice: the draw-and-cut, tackle, launcher, rising slash, whirlwind, rush kick, charge shot, thrown enemies, the Heavy weapon's big hits, or anything at Fire or Lightning.
- **Reactions:** hurt enemies recoil for about 18 frames; knocked-down enemies lie flat for 35 frames (45 for fighters, kickers and heavies).
- Enemies only hurt you with shots, strikes and shockwaves; touching them doesn't.
- The test arena is crowded on purpose (standing still there cost about 78 HP in 10 seconds), so real levels should space encounters out.

**Player health:** 100 HP. Getting hit knocks you back, then you're invincible (blinking) for 50 frames. In the test room, reaching 0 refills your health.

---

## 10. Hero look [DECIDED]

The hero is a **metallic cyborg ninja**, drawn in code from shapes (no sprites yet). It went robot, then exoskeleton, then settled here.

- **Palette:** silver metal plates, black gunmetal suit, cyan glow lines and core, red headband and a trailing red scarf.
- **Head:** a slightly small head. Hood with a silver face mask, a dark eye band with a glowing cyan eye slit, a red headband and a mask seam. Two red scarf tails trail behind and stretch and wave more the faster you move.
- **Body:** a neck with a cyan line, a black suit torso with an angled silver chest plate, a glowing spine line, a pulsing core and a silver shoulder plate. The sword sits in a scabbard on the back, red-wrapped hilt over the shoulder.
- **Limbs:** dark metal struts with a silver plate on the upper segment, a cyan circuit line and metal joints; silver boots. Metal uses vertical gradients plus white glints.
- **Poses:** every state has its own pose: run, jump, fall, crouch, crawl, slide, climb, ceiling hang (hand over hand), rope swing, each attack, grab, hurt, rush kick (flying kick, leaning back, energy at the foot), hand on the hilt while holding for the draw-and-cut, and the dash as a shield bash (shield pointed along the dash, body leans only on sideways dashes, with an after-image).
- **Gun arm:** when shooting, the front arm points along the aim with a cyan muzzle at the hand.
- **Effects:** punches and kicks show a white swing flash at Normal and energy balls at the fist or foot at Fire and Lightning. Shots, charge glow, shield and sword glow all use the level's colours.

**Hitbox:** 20 px wide; 36 px tall standing, 22 crouched, 14 sliding or crawling.

**Enemies** are drawn the same way, each in its own colour: soldiers with a rifle, a bulky purple fighter that holds up a guard, a slimmer teal kicker with a headband, a big-shouldered grey heavy with an orange visor, and a disc drone with a spinning rotor and a red eye. They flash white when hit, tilt back when hurt, lie flat when knocked down, flash purple with dazed stars when their guard breaks, and show a faint red box where a strike will land. Each has a health bar; fighters and kickers also show a guard bar.

---

## 11. HUD and on-screen text [DECIDED]

- A very transparent box in the top-left with the HP bar (green, red below 40) and the current shot and melee weapon names.
- No state text, no move names, no charge meter, no input display, no room label.
- Short pop-up words for feedback only: "Blocked", "Clang" (hit a guard), "Guard break!", "Fighter down", and the weapon name when you tap LB or RB.
- **Weapon menu:** hold LB or RB for 220 ms. The game pauses; Up and Down choose, release to confirm.

---

## 12. Tuning defaults

The values David tuned by feel. These are the starting defaults for the real game.

| Setting | Default | Board range |
|---|---|---|
| Run speed | 2.6 | 1 to 5 |
| Jump power | 8.2 | 5 to 12 |
| Gravity | 0.42 | 0.2 to 0.8 |
| Max fall speed | 7.5 | 4 to 12 |
| Dash speed | 5.2 | 3 to 9 |
| Dash length | 22 frames | 8 to 40 |
| Climb speed | 1.4 | 0.5 to 4 |
| Wall slide speed | 1.6 | 0.5 to 4 |
| Wall kick push | 3.4 | 1 to 6 |
| Shoulder tackle knockback | 9 | 3 to 12 |
| Hit pause | 1 frame | 0 to 6 |
| Motion input window | 14 frames | 6 to 30 |
| LB/RB tap or hold | 220 ms | 120 to 400 |
| Grapple range | 230 px | 120 to 360 |
| Camera max scroll speed | 5 px per frame | 1 to 12 (added 12/21/2026, not in the prototype) |

**Fixed values (not on the board):** full charge 45 frames, double-tap window 15 frames, draw-and-cut hold 22 frames, grapple pull-in window 14 frames, tile 16 px, view 960 x 544.

**Switches, all on by default:** double jump, double-tap dash, air dash, climbing, grapple, grapple any surface. The board also has a hitbox view (off) and the energy level picker (Normal), remembers settings in the browser and has a Copy settings button.

---

## 13. Open questions
1. **Melee weapons and the sword:** should Fast, Heavy and Reach also change the sword that comes out (katana, heavy blade, chain-sword)?
2. **Unlock order:** which abilities the player starts with and which are found.
3. **Art:** keep drawing the hero in code, or move to sprites.
4. Effects for shot weapons: one fixed effect each, or upgrades for any weapon?
5. Final melee and shot weapon rosters beyond Fast, Heavy, Reach and Shot, Spread, Arc.
6. Weapon energy or ammo.
7. How weapons are acquired (bosses don't give powers).
8. How the old armor tiers (Design Doc) map onto the enemy roster.

---

## 14. Reference: inspirations
- **Mega Man X:** dash, dash jump, wall kick, air dash (X2), Strike Chain (X2), hidden Hadouken.
- **Contra:** 8-way aim, crouch, wave intensity.
- **Metroid:** Morph Ball (as a crawl), Grapple Beam, Screw Attack.
- **Castlevania:** whip swing.
- **Fighting games:** motion inputs, block, throws; Smash Bros. Ultimate's Ryu and Ken.
- **Beat-'em-ups (TMNT arcade games, Final Fight, Streets of Rage):** combo strings, grabbing enemies up close, throwing them into crowds.
- **Guacamelee:** fighting moves double as traversal.
- **Bionic Commando:** grappling swing.
