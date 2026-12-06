// Energy levels (upgrades): 0 Normal, 1 Fire, 2 Lightning.
// Colours for melee, specials, dash, shield and shots; power and size multipliers.
export const TIERS = [
  { name: 'Normal', aura1: '#ffffff40', aura2: '#ffffff30', mid1: '#e8eef8', mid2: '#ffffff', sparks: ['#ffffff', '#cfd6e4', '#e8eef8'],
    bolt: false, flash: true, shot: '#7fe3ff', shotGlow: null, big: '#7fe3ff', bigGlow: '#7fe3ff40', chargeA: '#7fe3ff88', chargeB: '#e8f7ff88',
    trail: '#2f7dff33', fill1: '#ffffff30', fill2: '#e8eef828', edge: '#e8eef8', inner: '#ffffff66' },
  { name: 'Fire', aura1: '#ff7a1a99', aura2: '#ffb27a99', mid1: '#ffb27a', mid2: '#fff1d6', sparks: ['#ffb27a', '#fff1d6', '#ff7a1a'],
    bolt: false, flash: false, shot: '#ffb27a', shotGlow: '#ff7a1a55', big: '#ff7a1a', bigGlow: '#ff7a1a66', chargeA: '#ffb27a99', chargeB: '#fff1d699',
    trail: '#ff7a1a33', fill1: '#ff7a1a40', fill2: '#ffb27a33', edge: '#ffb27a', inner: '#fff1d688' },
  { name: 'Lightning', aura1: '#3a9cff66', aura2: '#9fdcff66', mid1: '#9fdcff', mid2: '#e8f7ff', sparks: ['#9fdcff', '#ffffff', '#5ab8ff'],
    bolt: true, flash: false, shot: '#9fdcff', shotGlow: '#9fdcff55', big: '#3a9cff', bigGlow: '#3a9cff66', chargeA: '#5ab8ff99', chargeB: '#e8f7ff99',
    trail: '#3a9cff33', fill1: '#3a9cff40', fill2: '#5ab8ff33', edge: '#9fdcff', inner: '#e8f7ff88' },
];
export const TIER_POWER = [1, 2, 3.5];   // damage and guard damage
export const TIER_SIZE = [1, 1.3, 1.6];  // effect size

export const tierOf = cfg => TIERS[cfg.tier] || TIERS[0];
export const tierPower = cfg => TIER_POWER[cfg.tier] || 1;
export const tierSize = cfg => TIER_SIZE[cfg.tier] || 1;
