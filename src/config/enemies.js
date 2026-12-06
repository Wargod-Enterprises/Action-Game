// Enemy types, from the prototype test room. Step 5 adds their behavior numbers.
// code = the prototype's one-letter type.
export const ENEMIES = {
  soldier: { code: 'f', name: 'Soldier', w: 16, h: 24, hp: 4,
    col: { body: '#e86a2c', dark: '#8a3a14', limb: '#5a2a12', eye: '#ffeeaa' } },
  drone: { code: 'd', name: 'Drone', w: 22, h: 14, hp: 3, fly: true,
    col: { body: '#5f7a99', dark: '#34465c', limb: '#22303f', eye: '#ff5a5a' } },
  heavy: { code: 'H', name: 'Heavy', w: 30, h: 44, hp: 24,
    col: { body: '#7d8796', dark: '#4a525e', limb: '#2e343c', eye: '#ffb03a' } },
  fighter: { code: 'F', name: 'Fighter', w: 22, h: 38, hp: 40,
    col: { body: '#8b4fd6', dark: '#4c2a80', limb: '#35205a', eye: '#ffeeaa' } },
  kicker: { code: 'K', name: 'Kicker', w: 20, h: 36, hp: 28,
    col: { body: '#2fb59a', dark: '#1a6b5a', limb: '#124a3e', eye: '#ffeeaa' } },
};
