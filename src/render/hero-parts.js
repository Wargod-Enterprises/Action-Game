// Cyborg ninja body parts, drawn from shapes. Silver plates, black gunmetal suit,
// cyan glow lines and core, red headband and scarf, sword on the back.
export const COL = { body: '#cfd6e4', head: '#dfe5ee', plate: '#ffffff', visor: '#7fe3ff', core: '#7fe3ff', arm: '#151a24', hand: '#cfd6e4', leg: '#151a24', joint: '#8a95a8', glow: '#7fe3ffaa', boot: '#cfd6e4', gun: '#7fe3ff', dark: '#0b0f16', scarf: '#e0303f', scarf2: '#a81f2c' };

// Metal shading: a vertical sheen from bright highlight to dark base (silver plates or gunmetal suit).
export function metal(g, y, h, kind) {
  const gr = g.createLinearGradient(0, y, 0, y + h);
  if (kind === 'dark') { gr.addColorStop(0, '#3a4456'); gr.addColorStop(0.45, '#1a2030'); gr.addColorStop(1, '#090c12'); }
  else { gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, '#d5dce6'); gr.addColorStop(0.7, '#8e99ab'); gr.addColorStop(1, '#5d6779'); }
  return gr;
}
export function shine(g, x, y, len) { g.fillStyle = '#ffffffcc'; g.fillRect(x, y, len, 1); }   // specular glint

// Limb: black suit, a silver armour plate on the upper segment, a glowing cyan circuit line
// and small metal joints. pts = [x0, y0, x1, y1, ...].
export function limb(g, pts, col, w) {
  const body = col === COL.arm || col === COL.leg;
  g.lineCap = 'round'; g.lineJoin = 'round';
  let minY = pts[1], maxY = pts[1];
  for (let i = 1; i < pts.length; i += 2) { minY = Math.min(minY, pts[i]); maxY = Math.max(maxY, pts[i]); }
  g.strokeStyle = body ? metal(g, minY - w, maxY - minY + w * 2, 'dark') : col; g.lineWidth = w;
  g.beginPath(); g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.stroke();
  if (!body) return;
  const [x0, y0, x1, y1] = pts;
  const px0 = x0 + (x1 - x0) * 0.3, py0 = y0 + (y1 - y0) * 0.3, px1 = x0 + (x1 - x0) * 0.7, py1 = y0 + (y1 - y0) * 0.7;
  g.strokeStyle = metal(g, Math.min(py0, py1) - w / 2, Math.abs(py1 - py0) + w, 'silver'); g.lineWidth = w - 0.5;
  g.beginPath(); g.moveTo(px0, py0); g.lineTo(px1, py1); g.stroke();
  g.strokeStyle = '#ffffffcc'; g.lineWidth = 0.8;   // glint along the plate
  g.beginPath(); g.moveTo(px0 - 0.8, py0 - 0.8); g.lineTo(px1 - 0.8, py1 - 0.8); g.stroke();
  g.strokeStyle = COL.glow; g.lineWidth = 1;
  g.beginPath(); g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.stroke();
  g.fillStyle = COL.joint;
  for (let i = 2; i < pts.length - 2; i += 2) { g.beginPath(); g.arc(pts[i], pts[i + 1], w * 0.4, 0, 6.28); g.fill(); }
}

export function neck(g, x, y, w, h) {   // black suit neck with a cyan circuit line
  g.fillStyle = metal(g, y, h, 'dark'); g.fillRect(x, y, w, h);
  g.fillStyle = COL.glow; g.fillRect(x + w / 2 - 0.5, y, 1, h);
}

// Masked hood with a glowing eye slit, plus a red scarf trailing behind that flows with speed.
export function head(g, G, x, y, w, h) {
  const pl = G.player, frame = G.frame;
  const speed = Math.min(1, Math.abs(pl.vx) / 5 + Math.abs(pl.vy) / 10);
  for (const [len, yo, col] of [[16, 0.35, COL.scarf], [12, 0.6, COL.scarf2]]) {
    const L = len + speed * 10;
    g.strokeStyle = col; g.lineWidth = 2.5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x + 1, y + h * yo);
    for (let k = 1; k <= 4; k++) g.lineTo(x + 1 - L * k / 4, y + h * yo + Math.sin(frame * 0.3 + k * 1.3 + yo * 5) * (1.5 + k * 0.6) + k * (1 - speed));
    g.stroke();
  }
  g.fillStyle = metal(g, y, h, 'dark'); g.fillRect(x, y + 1, w, h - 1);                       // hood
  g.fillStyle = metal(g, y + h * 0.3, h * 0.7, 'silver'); g.fillRect(x + 3, y + h * 0.3, w - 3, h * 0.7);   // face mask
  shine(g, x + 2, y + 2, w - 4);
  g.fillStyle = COL.dark; g.fillRect(x + 4, y + h * 0.42, w - 4, Math.max(2, h * 0.2));     // eye band
  g.fillStyle = COL.visor; g.fillRect(x + w - 6, y + h * 0.45, 5, Math.max(1.5, h * 0.13));  // glowing eye slit
  g.fillStyle = COL.scarf; g.fillRect(x, y + h * 0.28, w, 2);                                // headband
  g.fillStyle = COL.plate; g.fillRect(x + 4, y + h * 0.82, w - 6, 1.2);                       // mask seam
}

// Torso: black suit, angled silver chest plate, glowing spine line, pulsing core,
// sword in its scabbard on the back (shown empty when swordOut).
export function torso(g, G, x, y, w, h, swordOut = false) {
  g.strokeStyle = COL.dark; g.lineWidth = 2.5;                                      // scabbard
  g.beginPath(); g.moveTo(x + 2, y + h - 2); g.lineTo(x - (swordOut ? 2 : 5), y - (swordOut ? 1 : 8)); g.stroke();
  if (!swordOut) {
    g.fillStyle = COL.body; g.fillRect(x - 6, y - 4, 3, 1.5);                       // guard
    g.fillStyle = COL.scarf2; g.fillRect(x - 7, y - 9, 2, 3);                       // hilt wrap
  }
  g.fillStyle = metal(g, y, h, 'dark'); g.fillRect(x, y, w, h);
  g.fillStyle = metal(g, y, h * 0.7, 'silver');
  g.beginPath(); g.moveTo(x + 1, y + 1); g.lineTo(x + w, y + 1); g.lineTo(x + w - 1, y + h * 0.55); g.lineTo(x + 3, y + h * 0.7); g.closePath(); g.fill();   // chest plate
  g.fillStyle = COL.glow; g.fillRect(x + 1, y + 2, 1.2, h - 3);                     // spine glow
  g.fillStyle = (G.frame >> 3) % 2 ? COL.core : '#e8f7ff'; g.beginPath(); g.arc(x + w / 2 + 1, y + 5, 1.8, 0, 6.28); g.fill();
  shine(g, x + 2, y + 2, w - 3);                                                     // chest glint
  g.fillStyle = metal(g, y - 1, 3, 'silver'); g.fillRect(x + w - 4, y - 1, 5, 3);   // shoulder plate
  shine(g, x + w - 4, y - 1, 4);
}
