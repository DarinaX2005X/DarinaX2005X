// pack(): cuts the drawings into sprites (pack.py) and reads gulls and walkers from the sheet of the world, as small paths
import { execFileSync } from 'node:child_process'; import { writeFileSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
import * as G from './shapes.mjs';
const python = (...a) => execFileSync('python', a, { maxBuffer: 1e8 }).toString(), module = f => import(pathToFileURL(path.join(G.SITE, 'js/src/world', f)));
const [{ paletteAt }, { default: sheet }] = await Promise.all([module('light.js'), module('sheet.js')]);
export function pack() {
  writeFileSync(path.join(G.WORK, 'shapes.json'), JSON.stringify({ S: G.S, girl: G.girl, keys: G.KEYS, fig: G.FIG, planes: [G.PLANE, G.PLANE_NARROW], formats: G.FORMATS.map(f => f[0]) }));
  console.log(python(fileURLToPath(new URL('pack.py', import.meta.url)), G.WORK).trim());
  const [wide, ids] = JSON.parse(python('-c', 'import json, sys; from PIL import Image; im = Image.open(sys.argv[1]).convert("RGB"); print(json.dumps([im.width, list(im.getchannel("R").tobytes())]))', path.join(G.SITE, 'assets/world/life.png'))), out = {};
  for (const [m, night] of [['d', 0], ['n', 1]]) {
    const pal = new Uint8Array(2048); paletteAt(night, pal); out[m] = {};
    for (const n of Object.keys(sheet.life).filter(k => /^(gull|walk)/.test(k))) {
      const [x, y, w, h] = sheet.life[n], by = {}; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const id = ids[(y + j) * wide + x + i]; if (id) (by['#' + [0, 1, 2].map(k => pal[id * 4 + k].toString(16).padStart(2, '0')).join('')] ||= []).push(`M${i} ${j}h1v1h-1z`); }
      out[m][n] = Object.entries(by).map(([c, l]) => `<path fill="${c}" d="${l.join('')}"/>`).join('');
    }
  }
  writeFileSync(path.join(G.WORK, 'life.json'), JSON.stringify(out));
}
