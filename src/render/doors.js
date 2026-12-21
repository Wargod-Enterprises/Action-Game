// Boss-style door: dark metal frame, silver shutter with a cyan stripe that rises as it opens.
// box in pixels; open 0 (closed) to 1 (fully open).
export function drawDoor(g, box, open = 0, frame = 0) {
  const { x, y, w, h } = box;
  g.fillStyle = '#10141c'; g.fillRect(x, y, w, h);                   // doorway
  const sh = Math.round(h * (1 - open));                              // shutter height
  if (sh > 0) {
    const gr = g.createLinearGradient(x, 0, x + w, 0);
    gr.addColorStop(0, '#5d6779'); gr.addColorStop(0.5, '#d5dce6'); gr.addColorStop(1, '#5d6779');
    g.fillStyle = gr; g.fillRect(x + 3, y, w - 6, sh);
    g.fillStyle = '#3a4456';
    for (let k = y + 6; k < y + sh - 2; k += 8) g.fillRect(x + 3, k, w - 6, 1);   // slats
    g.fillStyle = (frame >> 4) % 2 ? '#7fe3ff' : '#bff3ff';
    g.fillRect(x + w / 2 - 1.5, y + 4, 3, Math.max(0, sh - 8));                    // cyan stripe
  }
  g.fillStyle = '#283041'; g.fillRect(x, y, 3, h); g.fillRect(x + w - 3, y, 3, h);  // frame posts
  g.fillStyle = '#46536d'; g.fillRect(x, y - 3, w, 4);                              // lintel
}
