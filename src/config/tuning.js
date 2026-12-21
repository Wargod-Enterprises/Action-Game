// Tuning board defaults: the values David tuned by feel in the prototype test room.
// 60 updates per second; speeds are pixels per frame, times are frames.
export const DEFAULTS = Object.freeze({
  runSpeed: 2.6, jumpPower: 8.2, gravity: 0.42, maxFall: 7.5,
  dashSpeed: 5.2, dashFrames: 22, tackle: 9, hitPause: 1, climbSpeed: 1.4, wallSlide: 1.6, kickPush: 3.4,
  motionWindow: 14, tapHoldMs: 220, grappleLen: 230,
  cameraSpeed: 5,   // camera's max scroll speed (px per frame); added after the prototype, Mega Man X style
  // Ability switches (later: unlocks). All on in the test room.
  grappleAny: true, tapDash: true, doubleJump: true, airDash: true,
  climb: true, grapple: true,
  // Dev view
  hitboxes: false, tier: 0,
});
