// The first screen of the portfolio taken apart: the keyboard, she, the plane and the world can be drawn alone and in any pose.
import { makeScene } from 'ride/scene.js';
import { createWorld } from 'world/world.js';

for (const n of ['cyrillic', 'latin']) document.fonts.add(await new FontFace('Geologica', `url(/fonts/geologica-${n}.woff2)`, { weight: '100 900', ...(n === 'cyrillic' ? { unicodeRange: 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116' } : {}) }).load());

// view: part of the page of 1440 px, ratio: px of the picture per px of the page
window.ride = async ({ view, ratio, night, phone = false }) => {
  const c = document.createElement('canvas'), s = await makeScene(c, { view: { ...view, px: view.w, py: view.h }, ratio, night, lang: 'en', phone });
  const I = s.inner, all = { air: [I.air.mesh], keys: I.K.meshes, board: [I.board.top, I.board.under, I.rim.mesh, I.parts.mesh, I.love, I.board.shine], plane: [I.plane.mesh], line: [I.line.mesh], girl: [s.girl.mesh] }, dark = I.board.shine.hidden;
  s.step(0, 0, true);
  return Object.assign(s, {
    only(...names) { for (const n in all) for (const m of all[n]) m.hidden = !names.includes(n); if (names.includes('board')) I.board.shine.hidden = dark; },
    see(v) { s.resize({ ...v, px: v.w, py: v.h }, v.ratio); },
    shot() { s.draw(); return c.toDataURL('image/png'); },
  });
};
window.world = async ({ w, h, ...o }) => {
  const host = document.createElement('div'), c = document.createElement('canvas'); host.style.cssText = `position:absolute;left:0;top:0;width:${w}px;height:${h}px`; host.append(c); document.body.append(host);
  const world = await createWorld({ canvas: c, reduced: true, textures: new URL('/assets/world/', location.href), ...o });
  world.shot = () => { world.still(); return c.toDataURL('image/png'); }; return world;
};
window.ready = true;
