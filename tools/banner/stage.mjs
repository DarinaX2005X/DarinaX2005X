// stage(async page => ...): a page with window.ride() and window.world(), see stage.js. The modules come from the portfolio as they are; a few places are opened, so that
// layers can be hidden and every part can be moved. A place that has changed there stops the work instead of giving a wrong picture.
import { createRequire } from 'node:module'; import { existsSync, readFileSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { SITE } from './shapes.mjs';
const OPEN = {
  'ride/scene.js': [['const api = {', 'const api = { inner: { air, K, board, rim, parts, love, plane, line, glow, ring, fingers, fly },']],
  'ride/figure.js': [
    ['flat out int vK;', 'flat out int vK; uniform float off[20];'],
    ["vertex('gl_Position.z-=.0045*gl_Position.w;')", "vertex('gl_Position.z-=.0045*gl_Position.w; if(off[k]>.5)gl_Position=vec4(2.,2.,2.,1.);')"],   // hidden, but its shade stays
    ['gloss: 0, low: 0 }', 'gloss: 0, low: 0, off: new Float32Array(N) }'],
    ['parts[n] = {', 'parts[n] = { hide(v) { u.off[k] = +v; },'],
  ],
  'world/world.js': [
    ['axis: given = null,', 'axis: given = null, grid = 0, calm = null, dip = [0, 0], high = null, hide = [], bodies = {}, even = false,'],
    ['const u = k / dpr,', 'const u = grid || k / dpr,'],
    ['    if (disc) {', '    if (calm) view.calm = calm; if (high !== null) view.high = high; view.hide = hide; view.even = even; if (bodies.sun) view.sun.r = bodies.sun; if (bodies.moon) view.moon.r = bodies.moon;\n    if (disc) {'],
    ['H - sky.rows.foot[1] + s.foot[1], sky.rows.foot', "view.hide.includes('foot') ? 9999 : H - sky.rows.foot[1] + s.foot[1] + dip[0], sky.rows.foot"],
    ['H - sky.rows.low[1] - (view.phone ? 0 : 2) + s.low[1], sky.rows.low', "view.hide.includes('low') ? 9999 : H - sky.rows.low[1] - (view.phone ? 0 : 2) + s.low[1] + dip[1], sky.rows.low"],
    ['gl.uniform4i(q.u.uBoat, boat[1], line + boat[2] - bh, bw, bh)', "gl.uniform4i(q.u.uBoat, boat[1], view.hide.includes('boat') ? -9999 : line + boat[2] - bh, bw, bh)"],
    ['    if (count) {', "    if (view.hide.includes('life')) count = 0;\n    if (count) {"],
    ['for (const g of gulls) {', "for (const g of view.hide.includes('gulls') ? [] : gulls) {"],
    ['    if (!view.phone) {\n      const way', "    if (!view.phone && !view.hide.includes('jet')) {\n      const way"],
    ['const world = {', 'const world = { set(o) { if (o.hide) view.hide = hide = o.hide; if (o.tick !== undefined) tick = o.tick; if (o.boat) boat = o.boat; if (o.calm) view.calm = calm = o.calm; dirty = true; },'],
  ],
  'world/paint.js': [
    ['  gl.uniform4iv(q.u.uTown, towns);', "  const no = n => view.hide?.includes(n); if (no('town')) for (let i = 0; i < 6; i++) towns[i * 4 + 3] = 0; for (const [i, n] of ['mid', 'far', 'high'].entries()) if (no(n)) airs[i * 4 + 3] = 0;\n  gl.uniform4iv(q.u.uTown, towns);"],
    ['v < .66 ? lit : 0, L.rise > 0 ?', "v < .66 && !no('sun') ? lit : 0, L.rise > 0 && !no('moon') ?"],
    ['gl.uniform1f(q.u.uStars, p.stars)', "gl.uniform1f(q.u.uStars, no('stars') ? 0 : p.stars)"],
    ['export function shared(gl, q, {W, H, line}, tick, L) {', 'export function shared(gl, q, {W, H, line, even}, tick, L) {\n  gl.uniform1f(q.u.uEven, even ? 1 : 0);'],
  ],
  'world/shaders.js': [
    ['uniform sampler2D uPalette, uChance;', 'uniform sampler2D uPalette, uChance; uniform float uEven;'],
    ['vec2 s = uSun - vec2(p), m = uMoon - vec2(p);', 'vec2 s = uEven > 0. ? vec2(260., -190.) : uSun - vec2(p), m = uEven > 0. ? vec2(150., -110.) : uMoon - vec2(p);'],   // clouds that pass for ever are lit from the same side everywhere
    ['if (high < 3.) { color.rgb', 'if (false) { color.rgb'],   // here the picture ends below, no other section follows
    ['float fade = n == 0', 'float fade = -9. + 0. * high; if (false) fade = n == 0'],
  ],
};
const from = { name: 'portfolio', setup(b) {
  b.onResolve({ filter: /^(ride|world)\// }, a => ({ path: path.join(SITE, 'js/src', a.path) }));
  b.onResolve({ filter: /^\/js\/world\.js$/ }, () => ({ path: path.join(SITE, 'js/src/world/index.js') }));
  b.onLoad({ filter: /[\\/](ride|world)[\\/]\w+\.js$/ }, a => {
    const n = path.relative(path.join(SITE, 'js/src'), a.path).replaceAll('\\', '/'); let t = readFileSync(a.path, 'utf8').replaceAll('\r\n', '\n');
    for (const [old, now] of OPEN[n] || []) { if (t.split(old).length !== 2) throw Error(`${n} has changed at: ${old}`); t = t.replace(old, () => now); } return { contents: t, loader: 'js' };
  });
} };
const chrome = async work => { const { chromium } = createRequire(path.join(process.env.PLAYWRIGHT_DIR || '.', 'x.js'))('playwright'), b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }); try { return await work(b); } finally { await b.close(); } };
const types = { '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };
export async function stage(work, browser = chrome) {
  const { build } = createRequire(path.join(SITE, 'tools/node_modules/x.js'))('esbuild'), code = (await build({ entryPoints: [fileURLToPath(new URL('stage.js', import.meta.url))], bundle: true, write: false, format: 'esm', target: 'es2022', charset: 'utf8', logLevel: 'warning', plugins: [from] })).outputFiles[0].text;
  await browser(async b => {
    const c = await b.newContext({ viewport: { width: 1000, height: 700 }, deviceScaleFactor: 1 }), p = await c.newPage(); p.on('pageerror', e => console.error(e.message));
    await c.route('**/*', r => {
      const u = new URL(r.request().url()).pathname, f = path.join(SITE, u); if (u === '/') return r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html><body style="margin:0"><script type="module" src="/stage.js"></script>' });
      return u === '/stage.js' ? r.fulfill({ contentType: 'text/javascript; charset=utf-8', body: code }) : existsSync(f) ? r.fulfill({ path: f, contentType: types[path.extname(f)] }) : r.fulfill({ status: 404, body: '' });
    });
    await p.goto('https://parts.invalid/'); await p.waitForFunction(() => window.ready, null, { timeout: 20000 }); await work(p); await c.close();
  });
}
