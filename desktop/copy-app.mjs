// Copies the game files the desktop app ships into desktop/app/ (run before building).
import { cpSync, rmSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..'), out = path.join(here, 'app');
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const f of ['editor.html', 'test-room.html', 'src', 'levels', 'assets']) cpSync(path.join(root, f), path.join(out, f), { recursive: true });
console.log('Copied the game into', out);
