import { emptyState } from './devices.js';
import { HISTORY_FRAMES } from '../config/constants.js';

// Motion inputs in numpad notation relative to facing (6 = forward, 2 = down).
export const QCF = [2, 3, 6], DP = [6, 2, 3];
const numpad = (d, face) => 5 + d.h * face - d.v * 3;

// One frame's buttons plus the previous frame's, for press and release edges.
export class Input {
  constructor() { this.cur = emptyState(); this.prev = emptyState(); this.history = []; }
  // Start of an update: take this frame's state and record the direction.
  begin(state) {
    this.cur = state;
    this.history.push({ h: this.dirH(), v: this.dirV() });
    if (this.history.length > HISTORY_FRAMES) this.history.shift();
  }
  // End of an update: this frame becomes the previous one. Skipped during hit pause,
  // so a button pressed during the freeze still counts as pressed when it ends.
  end() { this.prev = this.cur; }
  held(k) { return this.cur[k]; }
  pressed(k) { return this.cur[k] && !this.prev[k]; }
  released(k) { return !this.cur[k] && this.prev[k]; }
  dirH() { return (this.cur.r ? 1 : 0) - (this.cur.l ? 1 : 0); }
  dirV() { return (this.cur.d ? 1 : 0) - (this.cur.u ? 1 : 0); }
  motion(seq, frames, face) {
    const dirs = this.history.slice(-frames).map(d => numpad(d, face));
    let i = 0;
    for (const n of dirs) if (n === seq[i] && ++i === seq.length) return true;
    return false;
  }
  clearHistory() { this.history.length = 0; }
}
