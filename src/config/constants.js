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

// Camera (Mega Man X style, see world/camera.js). The follow speed is on the tuning board.
export const VIEW_COLS = VW / T, VIEW_ROWS = VH / T;   // one view: 60 x 34 tiles
export const CAMERA_KEEP_X = 120, CAMERA_KEEP_Y = 72;  // the hero never gets closer than this to the view's edge
// Doors: the shutter opens, the camera scrolls through while the hero walks, it closes.
export const DOOR_OPEN_FRAMES = 16;   // shutter opening or closing
export const DOOR_SCROLL = 8;         // camera speed while scrolling through a door (px per frame)
export const DOOR_WALK = 1.5;         // the hero's walk through a door (px per frame)
