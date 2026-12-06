// Fixed 60 updates per second, drawing once per screen refresh.
// Catches up at most 5 updates per refresh, like the prototype.
export function startLoop(update, draw) {
  const STEP = 1000 / 60;
  let last = performance.now(), acc = 0, running = true;
  function frame(now) {
    if (!running) return;
    acc += Math.min(100, now - last); last = now;
    let n = 0;
    while (acc >= STEP && n < 5) { update(); acc -= STEP; n++; }
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return () => { running = false; };
}
