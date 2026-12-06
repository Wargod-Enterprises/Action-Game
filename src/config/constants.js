// Fixed values (not on the tuning board).
export const T = 16;                 // tile size in pixels
export const VW = 960, VH = 544;     // view size
export const STAND_H = 36, CROUCH_H = 22, LOW_H = 14;   // hero heights
export const PLAYER_W = 20;          // hero width
export const CHARGE_FULL = 45;       // frames to fully charge a shot
export const TAP_FRAMES = 15;        // window for double-taps
export const HEAVY_HOLD = 22;        // hold Melee this long, then release, for the draw-and-cut
export const GRAPPLE_TAP = 14;       // RT released within this many frames of hooking = pull in
export const COYOTE_FRAMES = 6;      // jump still allowed this long after leaving a ledge
export const HISTORY_FRAMES = 40;    // direction history kept for motion inputs
export const MAX_HP = 100;

// Screens (Mega Man Maker style camera): a screen is exactly one view.
export const SCREEN_COLS = VW / T, SCREEN_ROWS = VH / T;   // 60 x 34 tiles
export const TRANSITION_FRAMES = 56;   // a screen transition slides the camera over this many frames
