# Action Game: Combat & Controls

## Overview
2D action platformer inspired by Mega Man X, Contra, Metroid, Castlevania and fighting games. Each series gives the game one layer:

| Layer | Source |
|---|---|
| How you move | Mega Man X (dash, dash jump, air dash, wall kick) |
| How you shoot | Contra (8-way aim, crouch) |
| How you explore | Metroid (crawl into tight spaces, gating) |
| How you beat strong enemies | Fighting games (motion specials, block, grab) and beat-'em-ups (combos, throws) |

**Status legend:** [DECIDED] = confirmed by David. [PROPOSED] = suggested, not yet confirmed.

**Last updated:** 12/05/2026, after the movement test room session. Everything marked [DECIDED] here is built and playable in `prototype/test-room.html`.

---

## 1. Controller layout [DECIDED]

| Button | Keyboard | Does |
|---|---|---|
| D-pad / stick | Arrows | Move and aim. Down crouches. |
| A | Z | Jump. Again in the air: double jump. On a wall: wall kick. |
| B | C | Dash. Hold a direction in the air to air dash that way. |
| X | X | Shoot. Hold to charge. |
| Y | V | Melee. Up or Down changes the attack. |
| LT | A | Block (electromagnetic shield). |
| RT | S | Grappling hook. |
| LB / RB | Q / W | Switch shot / melee weapon. Tap to cycle, hold for the menu (pauses). |

### Moves [DECIDED]

| Input | Does |
|---|---|
| Double-tap left or right | Dash that way (air dash in the air) |
| Double-tap Up | Dash straight up (ground or air) |
| Double-tap Down in the air | Dash straight down |
| Down + B | Slide, then crawl in low spaces |
| Down + A | Drop through a platform |
| Up + toward a wall | Climb (pulls up onto ledges) |
| Up under a ceiling | Hang and move along it |
| Toward + Y, up close | Grab and throw (any enemy) |
| ↓ ↘ → + Y | Rush kick (flying kick, breaks guard; crosses gaps in the air) |
| → ↓ ↘ + Y | Rising strike (anti-air launcher; gains height in the air) |

---

## 2. Movement [DECIDED]

| Move | Notes |
|---|---|
| Run, jump | Holding Jump longer jumps higher. Turning around on the ground first turns you in place (1 pixel), then you run. |
| Double jump | Restored on landing, wall touch, ceiling hang or leaving the grapple. |
| Dash | Mega Man X style: lasts while B is held (or the double-tapped direction), stops when released. Only starts on the press (no buffering). Dash jump keeps dash speed. |
| Air dash | 8 directions, same speed and distance as the ground dash. One per air time. |
| Wall slide, wall kick | Mega Man X. Climbing never catches you while rising from a kick, so kicks chain fast even holding Up + toward. |
| Climb any wall | Up + toward. Slower than wall kicking on purpose. |
| Ceiling hang | Up under a ceiling. Switching from Up to Down keeps your grip briefly (for the down kick). |
| Crouch | Down alone. Down + a direction walks and aims diagonally. |
| Slide into crawl | Down + B. Stays crawling under low ceilings. |

Air dash, climbing, double jump and the grapple are on from the start for testing. Each has an on/off switch so it can become an unlock later ("build first, lock later").

---

## 3. Grappling hook (RT) [DECIDED]

- **Aim:** the stick gives any angle; the d-pad gives 8 directions. No direction = straight ahead. Right after firing you can still correct the aim.
- **Length is how long you hold RT**, like the dash. Let go and it comes back. Max range is a tuning value (230 px default).
- **Sticks to anything:** walls, ceilings, floors, drop-through platforms, round hook points and enemies.
- **Pull in:** let go of RT right after it hooks (within about a quarter second).
- **Swing:** keep holding. Up/Down shorten or lengthen the rope. Jump off with a full jump.
- **Arriving at a wall or ceiling:** hold toward it (or Up at a ceiling) to stick. Round hook points just drop you off.
- **Holding RT while on a wall or ceiling** keeps the grapple attached, so letting go of the wall leaves you hanging from it.
- **Drop-through platforms:** hook the underside, then jump off the grapple to land on top.
- **Enemies:** fodder gets yanked to you; you get pulled to a fighter.

---

## 4. Shooting (X) [DECIDED]

- 8-way aim while moving (Contra). No standing-still aim button.
- Hold to charge; release a full charge for the charged shot.
- Works while crawling, climbing, hanging and swinging. Shots fire away from walls.
- Shot weapons (LB): Shot, Spread, Arc (a long lob, about 340 px on flat ground).
- No motion specials on Shoot: the charge shot is Shoot's special.

---

## 5. Melee (Y) [DECIDED]

| Input | Result |
|---|---|
| Y repeatedly | 3-hit combo |
| Up + Y | Launcher |
| Down + Y | Crouching sweep |
| Y in the air | Air attack; Down + Y = dive (bounces off enemies) |
| Dash, then Y | Dash strike |
| Y while crawling | Low jab |
| Y while hanging or swinging on the grapple | Kick forward; Down + Y kicks below |
| Y while climbing a wall | Kick out away from the wall |

### Combos (TMNT-inspired) [DECIDED]

| Move | Input | Notes |
|---|---|---|
| 4-hit combo | Y, Y, Y, Y | 4th hit knocks the enemy away |
| Heavy swing | Hold Y, release | Charged hit that knocks down |
| Power spin | Y + A together | Hits all around you. No health cost (no move costs health) |
| Rising uppercut | Up + Y | Stays on the ground, launches the enemy |
| Shoulder tackle | Dash, then Y | Ends the dash; shoves the enemy back and knocks them down. Big guard damage to a blocking fighter. Knockback is a tuning value |
| Air combo | A, then Y, Y | Two hits per jump; the second knocks down and away |
| Overhead slam | Grab, then Y | Over your head to the other side |
| Fling toss | Grab, then away + Y | Throws them behind you |
| Ground slam | Grab, then Down + Y | Bounces them up for a follow-up |
| Throw | Grab, then toward + Y (or wait) | Forward throw; thrown enemies hit others |
| Quick-rise | A right as you get hit | Recover early |

**Feel rules [DECIDED]:**
- Presses during a swing are remembered and the next attack starts the moment the hit ends.
- Any action (move, jump, dash, shoot, block, grapple) cancels the end of an attack.
- Each attack picks its stance from what you're holding when it starts (Down = crouched sweep, otherwise standing).
- Melee weapon types (RB): Fast, Heavy, Reach [PROPOSED roster].

**Specials:** quick motion + Y, on the ground and in the air. One air special per jump; landing, touching a wall or hitting an enemy gives it back. Motion window is about 14 frames (tunable). No name pops up when a special is used.

---

## 6. Defense [DECIDED]

- **Block (LT):** projects an electromagnetic shield in front. Covers the whole front plus a little past your centre.
- Works standing, crouching, crawling and in the air. You move slower while blocking and keep your facing.
- **The dash is a shield bash:** the same shield thrust forward, pointing in the dash direction (up dashes point it up). Dashing damages enemies.

---

## 7. Energy levels (look upgrades) [DECIDED]

Everything energy-based shares one look that upgrades in three levels:

| Level | Look |
|---|---|
| Normal (start) | White melee flash, cyan shots, pale shield |
| Fire (first upgrade) | Orange fire energy; hits 2x as hard, effects 1.3x bigger |
| Lightning (second upgrade) | Blue-white energy with crackling bolts; hits 3.5x as hard, effects 1.6x bigger |

Applies to melee, specials, the shield and dash, sparks, charge glow and every shot type.

---

## 8. Enemies: fodder and fighters [DECIDED direction]

- **Fodder:** dies in a few hits. Some shoot high (crouch under), some low (jump over).
- **Fighters:** block from the front (guard meter fills and breaks), wind up (flash), strike, then are open. Grabs and specials beat the block. Anti-air when you're above them.
- [PROPOSED] The armor tiers in the Design Doc may become "how strong an enemy is" (weak = fodder, medium = blocks, heavy = poise and counters).

---

## 9. Tuning defaults

From the test room (all adjustable there): run 2.6, jump 8.2, gravity 0.42, max fall 7.5, dash speed 5.2, dash length 22 frames, climb 1.4, wall slide 1.6, kick push 3.4, motion window 14 frames, LB/RB tap/hold 220 ms, grapple range 230 px, shoulder tackle knockback 9, heavy swing hold 22 frames. Units are pixels per frame at 60 fps on a 16 px tile grid.

---

## 10. Open questions
1. **Enemy roster:** bodies and reactions, plus a flier, a heavy armored enemy and a second fighter type (next).
2. Effects for shot weapons: one fixed effect each, or upgrades for any weapon?
3. Final melee roster beyond Fast, Heavy and Reach.
4. Weapon energy or ammo.
5. How weapons are acquired (bosses don't give powers).
6. Which abilities start locked, and where they unlock.
7. How armor tiers map onto fodder and fighters.

---

## 11. Reference: inspirations
- **Mega Man X:** dash, dash jump, wall kick, air dash (X2), Strike Chain (X2), hidden Hadouken.
- **Contra:** 8-way aim, crouch, wave intensity.
- **Metroid:** Morph Ball (as a crawl), Grapple Beam, Screw Attack.
- **Castlevania:** whip swing.
- **Fighting games:** motion inputs, block, throws; Smash Bros. Ultimate's Ryu and Ken.
- **Beat-'em-ups (Final Fight, Streets of Rage):** grab by walking into enemies, throwing them into crowds.
- **Guacamelee:** fighting moves double as traversal.
- **Bionic Commando:** grappling swing.
