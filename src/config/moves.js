// Combat data from the prototype test room.
export const SHOTS = ['Shot', 'Spread', 'Arc'];
// Melee weapons (RB). rng = range px, su/ac/rc = startup/active/recovery frames, gd = guard damage.
export const MELEE = [
  { n: 'Fast', rng: 26, dmg: 2, su: 3, ac: 5, rc: 7, gd: 12 },
  { n: 'Heavy', rng: 30, dmg: 4, su: 8, ac: 6, rc: 14, gd: 30 },
  { n: 'Reach', rng: 50, dmg: 2, su: 6, ac: 6, rc: 10, gd: 14 },
];
// Sword geometry, relative to the body facing right: the hand sits on a 10 px arm from the
// shoulder (4, 12) and the blade runs on from the hand at the same angle (0 = forward, -PI/2 = up).
export const SWORD_LEN = 24;
export const SWORD_ARC = { combo: [-1.3, 0.7], air: [-1.5, 1.3], heavy: [-2.1, 0.25] };   // start/end of each slash
// Enemies that guard from the front, and those too heavy to grab, yank or throw lightly.
export const GUARDS = ['fighter', 'kicker'];
export const HEAVIES = ['fighter', 'kicker', 'heavy'];
