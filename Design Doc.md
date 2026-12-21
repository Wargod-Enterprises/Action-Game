# Action Game: Design Doc

**Created by:** David Anthony Martinez
**Working title:** Megametroidvania
**Doc started:** 10/07/2026

---

## Core idea
A **Mega Man X-style action platformer** with **Contra** shooting and intensity, **metroidvania** exploration, **fighting-game** moves and **beat-'em-up** close combat, driven by **RPG-style progression** (skill trees and scaling enemies).

> Mega Man X movement + Contra shooting + Metroid exploration + fighting-game specials + skill-tree progression.

This game split off from the stealth "Agent" concept (`Projects\Agent Game`). This one is about power growth and aggressive action, and the Agent game is about scanning, planning and stealth.

---

## Player moves
*Updated 12/06/2026.* Full detail and numbers in **[Combat & Controls](Combat%20%26%20Controls.md)**. Everything here is built and playable in the **[test room](prototype/test-room.html)**, which is the source of truth.

- **Movement:** run, jump, double jump, Mega Man X dash and dash jump, 8-way air dash, double-tap dashes (including straight up and down), wall slide and wall kick, climb any wall, hang from ceilings hand over hand, crouch, slide into crawl, drop through platforms.
- **Grapple (RT):** aim with the stick (any angle) or d-pad (8 ways), length set by how long you hold, sticks to any surface, pull in or swing, stay on walls and ceilings on arrival. Yanks light enemies to you; pulls you to heavy ones.
- **Shooting (X):** Contra 8-way aim, charge shot, three shot weapons (Shot, Spread, Arc). Works while crawling, climbing, hanging and swinging.
- **Melee (Y):** fists and kicks by default, three melee weapons (Fast, Heavy, Reach). 4-hit combo, uppercut launcher, sweep, shoulder tackle, air combo, low jab, and kicks while hanging, swinging and climbing. Grabs with slams and throws. Quick-rise.
- **Sword:** the sword on the hero's back comes out for the big moves: the combo finisher slash, the downward air slash, the draw-and-cut (hold Y), the whirlwind (Y + A), the plunging stab (Down + Y in the air) and the rising sword slash special.
- **Specials:** Rush kick (↓ ↘ → + Y) and Rising sword slash (→ ↓ ↘ + Y), on the ground or once per jump.
- **Defense (LT):** an EM shield that blocks from the front; the dash is a shield bash.
- **Hit pause:** a 1-frame freeze on melee hits and throws (tunable), none on shots.
- **Energy levels:** Normal, then Fire (2x damage), then Lightning (3.5x) as upgrades, for all energy effects, the sword and shots.

**Feel:** aggressive and up close, with precise Mega Man X movement that never stops during a fight.

### Controls
Modern controller: **A** jump, **B** dash, **X** shoot (hold to charge), **Y** melee, **LT** block, **RT** grapple, **LB** shot weapons, **RB** melee weapons, **d-pad or stick** move/aim/motions. Every action has its own button.

### Hero
A **metallic cyborg ninja** (it went robot, then exoskeleton, then settled here): silver plates over a black gunmetal suit, cyan glow lines and core, a hooded silver face mask with a glowing eye slit, a red headband and a red scarf that trails with speed, and a sword in a scabbard on the back. Drawn in code for now. See §10 of [Combat & Controls](Combat%20%26%20Controls.md).

---

## Enemies: fodder and fighters
*Added 12/05/2026 (David's direction); the roster below is built in the test room.* Weak enemies go down in a few hits or shots, keeping the Contra pace. Strong enemies block, poise through hits or punish, and you beat them with combos, grabs, guard breaks and specials. Full stats in §9 of [Combat & Controls](Combat%20%26%20Controls.md).

| Enemy | Role | HP | Answer |
|---|---|---|---|
| Soldier (orange) | Fodder. High shooters stand (crouch under), low shooters crouch (jump over) | 4 | A few shots or hits; grab or yank it |
| Drone (blue-grey) | Flier. Hovers and fires aimed shots | 3 | Shoot it or yank it in with the grapple |
| Heavy (grey) | Armored. Poise: shrugs off light hits. Ground slam sends shockwaves along the floor | 24 | Strong hits, Fire or Lightning; jump or block the wave |
| Fighter (purple) | Brawler. Guards from the front, winds up, strikes, then is open | 40 | Guard break, grab, specials, punish |
| Kicker (teal) | Fast fighter. Anti-air jump kick, hops back | 28 | Same as the fighter; don't jump in carelessly |

The test arena is deliberately crowded; real levels should space encounters out.

## Enemies: armor tiers
*Under review:* the table below predates the fodder/fighter direction and the enemy roster in the test room. In the test room, how strong an enemy is already works like the proposed change: weak = fodder (soldier, drone), medium = blocks (fighter, kicker), heavy = poise (heavy), and every tool hurts every enemy. Whether to keep the tool-based tiers below is not yet decided.

Enemy *type* (ground or air) doesn't change the rules, because the buster already hits fliers. **Armor** decides what works:

| Armor | Hurt by (at the start of the game) |
|---|---|
| **Weak** | Dash, melee, buster, charge shot |
| **Medium** | Buster, charge shot (melee and dash *clang* off) |
| **Heavy** | Charge shot only (buster bounces off) |

- Any enemy can have any tier: a weak flying drone, a heavy armored gunship, and so on.
- Each tier needs clear visuals (color or plating) so players can read it at a glance.
- Wrong-tool feedback: sparks, a clang sound, and possibly a small stagger for the player.

---

## Progression
- **Skill tree per move** (dash, melee, buster, charge, movement).
- **Upgrades break the armor rules, and that's built into the progression.** Examples:
  - Melee tree goes up to "cuts medium armor"
  - Dash tree goes up to "rams through medium armor"
  - Buster tree goes up to "chips heavy armor"
- **Enemies scale through the game.** A late-game weak enemy can be as tough as an early heavy enemy, but you've grown too, so it still *feels* weak.
- The armor tier rules stay the same throughout the game; only the numbers (health and damage) scale.
- **Build first, lock later (12/05/2026):** every mechanic is built and working first, then locked behind unlocks. In the test room every ability is on; double jump, double-tap dash, air dash, climbing and the grapple each have an on/off switch so unlocking them later is just flipping that switch.
- **Energy levels** (Normal, Fire, Lightning) are upgrades: each hits harder and looks bigger.

---

## Bosses & quests
- Bosses **don't** give you their powers (a deliberate break from Mega Man).
- Bosses drop **items** that belong to NPCs. Returning an item earns progression: skill points, upgrades, or new abilities taught by the NPC.
- Ability gating for the metroidvania map still works, just indirectly: NPC rewards open new areas.
- Idea: different NPCs give different kinds of rewards (skill points, weapon upgrades, map info for hidden rooms).

---

## Exploration (metroidvania)
- A connected map with backtracking
- **Camera like Mega Man X (12/21/2026):** the hero stays at the horizontal centre and the camera follows with a little lag on dashes. It only scrolls up and down inside camera zones. Scroll limits and boss-style doors divide areas. See [Project Plan](Project%20Plan.md).
- Hidden items and secret rooms
- Areas gated by movement upgrades (wall jump, dash and so on) and NPC rewards

---

## Contra influences
- **More enemies on screen** than Mega Man; waves to plow through with dash and melee
- **Set pieces:** big multi-part bosses, chase sequences
- **Run-and-gun momentum**
- **Not** taking one-hit deaths, since there's a health bar to support the progression

### Vehicle sections
Occasional shmup-style sections, like Contra's perspective changes:
- **Horizontal:** a chase through traffic lanes
- **Vertical:** climbing or descending, with enemies coming from above or below
- Vehicle style leans toward **Blade Runner** (moody flying cars).
- The armor tier rules apply here too (rapid fire vs. a charged or missile shot).
- Use sparingly, for transitions between areas or story set pieces. Could later become fast travel.

---

## Setting
**Undecided.** Cyberpunk was the working direction (a vertical megacity, neon, rain, Blade Runner vehicles), but it's open now that the Agent game has its own high-tech world. The test room uses a dark night-city backdrop and the hero is a cyborg ninja, which fit a cyberpunk setting but don't decide it.

---

## Inspirations
*Mega Man X*, *Mega Man ZX*, *Contra*, beat-'em-ups, *Hollow Knight*, *Axiom Verge*, *Blade Runner* (vehicles and mood)

---

## Open decisions
1. **Setting:** cyberpunk or something new?
2. **Story & protagonist:** undecided.
3. **Skill tree contents:** what each tree unlocks, and at what point upgrades break which tier.
4. **How skill points are earned:** kills/XP, items from exploration, NPC quests, or a mix.
5. **What unlocks hidden rooms:** movement abilities, NPC rewards, something else?
6. **Vehicle progression:** separate upgrades, or shared with the player's stats?
7. **Title:** undecided.
8. **Combat open questions:** see §13 of [Combat & Controls](Combat%20%26%20Controls.md) (sword vs. melee weapons, unlock order, art, shot effects, weapon rosters, weapon energy, how weapons are acquired, armor tiers vs. the enemy roster).
9. **Engine:** browser JavaScript (keeps the test room code) or Godot (a full port).

---

## Prototype: the test room
`prototype/test-room.html` is one playable browser file with the full moveset, all five enemy types, a tuning board and the three energy levels. Left to right, the room has: a starting area with a low ceiling to hang from and a block to climb, a wall kick shaft, a crawl tunnel, a staircase of drop-through platforms, a grapple pit with hook points and a drone over it, and the arena (two soldiers, another drone, a heavy, a fighter and a kicker).

---

## Next step
The test room is done (moves, sword, enemies, hit pause, energy levels). Next: choose the engine and agree on a project structure, rebuild the test room in it with the same tuning and automated tests, then build a small real level with spaced-out encounters, ability unlocks and progression.
