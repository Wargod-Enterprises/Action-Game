# Megametroidvania: Brainstorm History

Summary of the original brainstorm chat (before 10/07/2026). `Design Doc.md` is the main reference; this file records how the ideas got there, including the ones that were cut, changed or moved to other games.

---

## 1. How the idea developed

| # | Idea | Outcome |
|---|---|---|
| 1 | Mega Man combined with a metroidvania, a "megametroidvania" | **Kept** as the core |
| 2 | Helldivers 2 enemy classes (light, medium, heavy, tank, air), merged into three groups | Changed several times (see below) |
| 3 | Primary, secondary and tertiary weapon slots, plus armor with stats you allocate | **Cut** as too complex |
| 4 | Dash as an attack | **Kept**: the dash does damage |
| 5 | Flipped proposal: dash and melee for infantry, buster for armored, an alternate buster mode for air | Changed again |
| 6 | Infantry and air merged, since the buster already hits fliers | Led to the armor tier system |
| 7 | **Three armor tiers:** weak (anything works), medium (buster or charge), heavy (charge only) | **Kept** |
| 8 | Wall jump | **Kept** |
| 9 | Skill trees for everything, with enemies that scale so late weak enemies match early heavy ones | **Kept** |
| 10 | Upgrades that break armor tiers are what drives progression | **Kept** |
| 11 | Identity: Mega Man plus beat-'em-up (dash and melee) plus metroidvania complexity and secrets | **Kept** |
| 12 | Bosses **don't** give powers; they drop items that NPCs trade for skill points (the "mage" example) | **Kept** |
| 13 | Contra influence: platform shooting, intensity, varied level types | **Kept** (but no one-hit deaths) |
| 14 | Cyberpunk setting, replacing the mage example | Working direction, **now undecided** |
| 15 | Vehicle levels like Contra's perspective changes, as horizontal or vertical shmups, Blade Runner style | **Kept**, to be used sparingly |
| 16 | Ideas from the *[2030] Army of One* story: "one alone, many tools," jammer zones, PMC contracts | Explored, then **separated** |
| 17 | The "eras" concept: falcon, dog and horse, then drones and a car, then cyberpunk versions | **Parked** as its own idea |
| 18 | Realization that too many ideas belonged to different games | Led to the split |
| 19 | `agent.txt` (2017): a high-tech world and the Agent's gear, trimmed to remove the experiment story and mutations | Became the **Agent game** |
| 20 | Tension between stealth and scanning on one side and Mega Man-style power growth on the other | Led to the final split |

---

## 2. The final split

### Game 1: the Action Game (this folder)
See `Design Doc.md`.

### Game 2: the Agent game (`Projects\Agent Game`)
- Based on the 2017 notes: a high-tech near-future world, the Agent's badge, weapon, vehicle and drone
- Shared modules (AI, communicator, scanner, beam, shield, self-destruct, stealth) as the upgrade system
- Stealth and tactics: scan, plan, execute; lethal combat
- Has its own design doc

### Parked
- **The eras game:** a bloodline across ninja, modern and cyberpunk eras, with companions that evolve from animals to machines
- ***Army of One*:** stays a story or movie. Still separating my own ideas from the AI-generated parts.

---

## 3. Controls redesign (11/23/2026 to 12/05/2026)

| # | Idea | Outcome |
|---|---|---|
| 1 | Weak enemies die in a few hits; strong enemies need fighting-game moves | **Kept** (fodder and fighters) |
| 2 | Fighting moves from motion inputs on the attack buttons (quarter-circle + Melee), not light/medium/heavy or punch/kick, so Jump keeps its own button | **Kept** |
| 3 | A separate Special button | **Cut** in favor of motions on Melee and Shoot |
| 4 | Motion specials in the air too | **Kept** |
| 5 | Mega Man X movement (dash, dash jump, air dash, wall jump) + Contra 8-way aim and prone (changed to crouch) + Metroid Morph Ball (changed to crawl) + specials | **Kept** |
| 6 | Standing-still aim button | **Cut** |
| 7 | Down + Dash = slide into crawl | **Kept** |
| 8 | Climb any wall | **Kept**, on from the start |
| 9 | Air dash and climbing on from the start; build mechanics first, lock them later | **Kept** |
| 10 | Grappling hook | **Kept** for movement and combat, on RT |
| 11 | Shoot on X, Melee on Y (swapped) | **Kept** |
| 12 | Block by holding away from the enemy | **Changed** to LT so movement isn't hindered |
| 13 | Grab by holding toward a close enemy + Melee, on any enemy | **Kept** |
| 14 | Move slower while blocking; block in the air | **Kept** |

---

## 4. Test room session (12/05/2026)

Built a playable test room and changed things by feel:

| Change | Outcome |
|---|---|
| Double jump, double-tap dashes (left, right, up; down in the air) | **Added** |
| Dash works exactly like Mega Man X: hold to keep going, release to stop, no buffering | **Kept** after trying other versions |
| Air dash in 8 directions, same speed and distance as ground dash | **Kept** |
| Air dash could be cut short by another direction | **Removed** |
| Shoot-button motion special (fireball) | **Removed**: the charge shot is Shoot's special |
| Grapple: aim assist and target marker | **Tried, removed**; analog stick aiming plus a short re-aim window instead |
| Grapple length set by how long RT is held; sticks to any surface including drop-through platforms | **Kept** |
| Grapple to a wall or ceiling, hold toward it to stick; hold RT to stay hanging from it | **Kept** |
| Climbing that grabs while rising from a wall kick | **Fixed**: kicks chain fast |
| Melee while crawling, hanging, swinging and climbing | **Added** |
| Melee presses remembered, any action cancels recovery, stance chosen per attack | **Added** |
| Rush strike changed to a flying Rush kick | **Kept** |
| Character art with animated arms and legs | **Added** (placeholder) |
| Block became an electromagnetic shield; dash became a shield bash | **Kept** |
| Energy look upgrades: Normal, then Fire, then Lightning | **Kept** |
| Move names popping up on screen | **Removed** |
| TMNT-style combos (4-hit, heavy swing, power spin, tackle, air combo, grab slams, quick-rise) | **Added** |
| Moves costing health | **Removed**: no move costs health |
| Turning around moves only a pixel first | **Added** |
| Each energy level hits much harder (2x Fire, 3.5x Lightning) | **Added** |

---

## 5. Test room: enemies, hit pause, the look and the sword (12/05/2026)

Later in the test room work, the enemy roster, hit pause, the hero's look and the sword moves went in:

| Change | Outcome |
|---|---|
| Enemy roster: soldiers (high and low shooters), a hovering drone, an armored heavy with a floor shockwave, the purple fighter and a fast teal kicker | **Added**: covers weak to strong |
| Heavy poise: light hits do half damage and don't flinch it | **Added** |
| Grabs work on soldiers, fighters and kickers; heavies and fliers can't be grabbed | **Changed** from "any enemy" |
| Grapple on enemies: soldiers and drones get yanked; fighters, kickers and heavies pull you in | **Kept** |
| Hit pause on melee hits and throws, tunable 0 to 6 frames, 1 less when blocked, none on shots | **Added**, default 1 frame |
| Hero look: robot, then exoskeleton, then a metallic cyborg ninja (silver plates, black suit, cyan glow, red headband and scarf, sword on the back) | **Kept** the cyborg ninja |
| The sword comes out for the big moves; fists and kicks stay the default | **Kept** |
| Heavy swing became the sword draw-and-cut (hand to the hilt while holding) | **Changed** |
| Power spin became the sword whirlwind | **Changed** |
| 4th combo hit and the 2nd air combo hit became sword slashes | **Changed** |
| Dive became the plunging sword stab | **Changed** |
| Rising strike became the rising sword slash | **Changed** |
| Dash strike became the shoulder tackle | **Changed** |
| Sword hits reach further and do more guard damage; the scabbard shows empty while the sword is out | **Added** |
| Arena crowding: standing still cost about 78 HP in 10 seconds | **Noted**: real levels should space encounters out |

---

## 6. Status at the end of the brainstorm (10/07/2026)
- `Design Doc.md` created as the main reference.
- Nothing built yet. No code or prototype.
- Planned next step: a **browser prototype** of the test room (all moves, one enemy per armor tier including a flier, debug toggle for armor-breaking upgrades), or work through the open decisions starting with the setting.

## 7. Status now (12/06/2026)
- The playable test room (`prototype/test-room.html`) has the full moveset, the sword moves, five enemy types, hit pause, the three energy levels and a tuning board. It is the source of truth for combat and controls.
- `Combat & Controls.md` and `Design Doc.md` match the test room.
- Next: choose the engine, agree on a project structure, and rebuild the test room in it with the same tuning and automated tests.
