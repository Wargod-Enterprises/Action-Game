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
*Updated 12/05/2026.* Full detail in **[Combat & Controls](Combat%20%26%20Controls.md)**. Everything here is playable in the **[test room](prototype/test-room.html)**.

- **Movement:** run, jump, double jump, Mega Man X dash and dash jump, 8-way air dash, double-tap dashes (including straight up and down), wall slide and wall kick, climb any wall, hang from ceilings, crouch, slide into crawl.
- **Grapple (RT):** aim with stick or d-pad, length set by how long you hold, sticks to any surface, pull in or swing, stick to walls and ceilings on arrival.
- **Shooting (X):** Contra 8-way aim, charge shot, works while crawling, climbing, hanging and swinging.
- **Melee (Y):** combo, launcher, sweep, air attack, dive, dash strike, plus attacks while crawling, hanging, swinging and climbing. Motion specials: Rush kick and Rising strike. TMNT-style combos: 4-hit combo, heavy swing, power spin, shoulder tackle, air combo, grab slams and throws, quick-rise.
- **Defense (LT):** electromagnetic shield block; the dash is a shield bash.
- **Energy levels:** Normal, then Fire, then Lightning as upgrades, for all energy effects and shots.

**Feel:** aggressive and up close, with precise Mega Man X movement that never stops during a fight.

### Controls
Modern controller: **A** jump, **B** dash, **X** shoot (hold to charge), **Y** melee, **LT** block, **RT** grapple, **LB** shot weapons, **RB** melee weapons, **d-pad** move/aim/motions.

---

## Enemies: fodder and fighters
*Added 12/05/2026 (David's direction).* Weak enemies go down in a few hits or shots, keeping the Contra pace. Strong enemies need fighting-game moves: they block, absorb hits and counter, and you beat them with specials, grabs and combos. See §3 of [Combat & Controls](Combat%20%26%20Controls.md).

## Enemies: armor tiers
*Under review:* the table below predates the fodder/fighter direction and the expanded weapon list. A proposed change is for tiers to describe how strong an enemy is (weak = fodder, medium = blocks, heavy = poise and counters) instead of which tool hurts it. Not yet decided.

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
- **Build first, lock later (12/05/2026):** every mechanic is built and working first, then locked behind unlocks. Air dash and climbing are on from the start for now; each ability gets an on/off switch so unlocking it later is just flipping that switch.

---

## Bosses & quests
- Bosses **don't** give you their powers (a deliberate break from Mega Man).
- Bosses drop **items** that belong to NPCs. Returning an item earns progression: skill points, upgrades, or new abilities taught by the NPC.
- Ability gating for the metroidvania map still works, just indirectly: NPC rewards open new areas.
- Idea: different NPCs give different kinds of rewards (skill points, weapon upgrades, map info for hidden rooms).

---

## Exploration (metroidvania)
- A connected map with backtracking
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
**Undecided.** Cyberpunk was the working direction (a vertical megacity, neon, rain, Blade Runner vehicles), but it's open now that the Agent game has its own high-tech world.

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
8. **Combat open questions:** see section 12 of [Combat & Controls](Combat%20%26%20Controls.md) (effects, quick-slot count, melee roster, weapon energy, how weapons are acquired, armor tiers vs. fodder and fighters, specials roster).

---

## Next step
The movement test room is built (`prototype/test-room.html`). Melee combos are in (TMNT-inspired). Next: **enemies** (bodies, a flier, a heavy armored enemy, a second fighter), then a small real level.
