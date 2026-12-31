// draw(): every layer and every state once, day and night, as pictures into the work folder. d-, n-: day, night; -x: for the narrow banner
import { mkdirSync, writeFileSync } from 'node:fs'; import path from 'node:path';
import { stage } from './stage.mjs'; import * as G from './shapes.mjs';
const save = (n, data) => writeFileSync(path.join(G.WORK, n), data), png = d => Buffer.from(d.split(',')[1], 'base64');

export async function draw(browser) {
  mkdirSync(G.WORK, { recursive: true });
  for (const night of [0, 1]) await stage(async p => {
    const m = night ? 'n-' : 'd-', many = (o, tail = '') => { for (const n in o) save(m + n + tail + '.png', png(o[n])); };
    for (const [L, tail] of G.FORMATS) {
      many(await p.evaluate(async ([o, quiet]) => {
        const w = await world(o), r = {}, all = ['mid', 'far', 'high', 'town', 'foot', 'low', 'boat', 'life', 'gulls', 'jet', 'sun', 'moon', 'stars'], shot = (n, see, more) => { w.set({ hide: all.filter(x => !see.includes(x)), ...more }); r[n] = w.shot(); }, open = w.view.calm, lights = ['sun', 'moon', 'stars'], river = ['town', 'mid', 'far', 'high', ...lights];
        shot('sky', lights, { calm: quiet, tick: 24 }); shot('nostar', ['sun', 'moon']); for (let i = 0; i < 6; i++) shot('rays' + i, lights, { tick: 24 + i * 9 }); w.set({ calm: open });
        shot('town', ['town', 'life', 'sun', 'moon'], { tick: 90 }); if (o.night) for (let i = 0; i < 4; i++) shot('lamps' + i, ['town', 'moon'], { tick: 90 + i * 520 });
        for (let i = 0; i < 6; i++) shot('water' + i, river, { tick: 60 + i * 4 }); shot('boat', [...river, 'boat'], { tick: 60, boat: ['launch', 150, 17] }); w.dispose(); return r;
      }, [G.world(L, night), L.quiet]), tail);
      many(await p.evaluate(async o => {   // the clouds on their whole period
        const w = await world(o), r = {}, all = ['mid', 'far', 'high', 'town', 'foot', 'low', 'boat', 'life', 'sun', 'moon', 'stars'], shot = (n, x) => { w.set({ hide: all.filter(y => y !== x) }); r[n] = w.shot(); };
        shot('cloud'); for (const n of ['mid', 'far', 'high', 'foot', 'low']) shot('cloud-' + n, n); w.dispose(); return r;
      }, G.world(L, night, { w: L.period, even: true, ...L.clouds })), tail);
    }
    await p.evaluate(async ([night, V]) => { window.S = await ride({ view: V, ratio: V.ratio, night }); }, [night, G.KEYS]);
    many(await p.evaluate(() => {   // the keyboard alone: at rest, under every finger, with more light, and the ring of light that starts at the corner where the line is tied, ten pictures a second
      const r = {}, { fingers, glow, ring } = S.inner, P = S.girl.parts, arms = (a, b) => { P['arm-right'].frame = a; P['arm-left'].frame = b; fingers(); S.step(0, 0); }; S.only('keys', 'board'); r.keys = S.shot();
      for (const k of [1, 2, 3]) { arms(k, 1); r['kr' + k] = S.shot(); } for (const k of [0, 2, 3]) { arms(0, k); r['kl' + k] = S.shot(); } arms(0, 1);
      const was = glow.slice(); glow.forEach((v, i) => { glow[i] = v * 1.4; }); S.step(0, 0); r.glow = S.shot(); glow.set(was); S.step(0, 0);
      ring(3.2, 1.3, 1); for (let i = 0; i < 14; i++) { S.step(1 / 20, 0); S.step(1 / 20, 0); r['wave' + String(i).padStart(2, '0')] = S.shot(); } for (let i = 0; i < 40; i++) S.step(1 / 24, 0); return r;
    }));
    many(await p.evaluate(V => {   // she, every part that ever moves by itself
      S.see(V); S.only('girl'); const P = S.girl.parts, all = Object.keys(P), r = {}, show = list => { for (const n of all) P[n].hide(!list.includes(n)); }, set = (n, f) => { P[n].frame = f; };
      const still = ['hips', 'chest', 'collar'], head = ['ears', 'face', 'hair-front', 'brows', 'sockets', 'eyes', 'glasses'], wind = ['strands', 'hair-back'], legs = ['leg-far', 'leg-near'];
      P['arm-push'].show(true); show(still); r['g-still'] = S.shot();
      for (let k = 0; k < 6; k++) { for (const n of legs) set(n, k); show([...still, ...legs]); r['g-leg' + k] = S.shot(); } for (const n of legs) set(n, 0);
      for (let k = 0; k < 3; k++) { set('shirt-back', k); show([...still, 'shirt-back']); r['g-back' + k] = S.shot(); } set('shirt-back', 0);
      for (const [part, name, rest] of [['arm-right', 'right', 0], ['arm-left', 'left', 1]]) { for (let k = 0; k < 4; k++) { set(part, k); show([...still, 'shirt-back', part]); r[`g-${name}${k}`] = S.shot(); } set(part, rest); }
      show(head); r['g-head'] = S.shot(); for (let k = 0; k < 4; k++) { for (const n of wind) set(n, k); show([...head, ...wind]); r['g-wind' + k] = S.shot(); } for (const n of wind) set(n, 0);
      show([...head, ...wind]); for (let k = 1; k < 28; k++) { set('eyes', k); r['g-eyes' + k] = S.shot(); } set('eyes', 0);
      for (const [k, y] of [[0, 2], [1, -1]]) { P.glasses.move(0, y); r['g-glass' + k] = S.shot(); } P.glasses.move(0, 0);
      for (let k = 0; k < 3; k++) { set('arm-push', k); show(['arm-push']); r['g-push' + k] = S.shot(); } return r;
    }, G.FIG));
    // what the keyboard does to the river below it: light that is added cannot be read from a picture, so the bytes themselves are taken
    for (const [L, tail] of G.FORMATS) {
      const [k, x, y] = L.ride, at = (a, b) => { const q = G.page(a, b); return [x + q[0] * k, y + q[1] * k]; }, u = G.S * k, h = Math.ceil(L.h);
      const air = await p.evaluate(([w, h, line, u, spot]) => {
        S.see({ x: 0, y: 0, w, h, ratio: 1 }); S.only('air'); S.behind({ win: [0, 0, 1, h], page: [0, 0, u], grid: 1, water: [line, h], spot, boat: [0, 0, 0, 0] }); const gl = S.R.gl, r = [];
        for (let i = 0; i < 6; i++) { S.step(1 / 3, 0); S.draw(); const b = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); let s = ''; for (let k = 0; k < b.length; k += 32768) s += String.fromCharCode(...b.subarray(k, k + 32768)); r.push(btoa(s)); } return r;
      }, [L.w, h, L.line, u, [at(1040, 0)[0], 330 * u, at(0, 640)[1]]]); air.forEach((d, i) => save(`${m}air${i}${tail}.bin`, Buffer.from(d, 'base64')));
    }
    // the plane and the middle of its line, beside the name and, for the phone, above the corner of the keyboard
    for (const [V, tail] of [[G.PLANE, ''], [G.PLANE_NARROW, '-x']]) {
      if (tail) await p.evaluate(async ([night, V]) => { S.close(); window.S = await ride({ view: V, ratio: V.ratio, night, phone: true }); }, [night, V]);
      many(await p.evaluate(V => {   // at rest, and three times trembling in the wind
        S.see(V); S.only('plane'); const { plane, fly } = S.inner, o = S.P.plane, { pitch, roll } = o, r = { plane0: S.shot() };
        for (const [i, [a, b, c]] of [[2.4, 5, 0], [-2.4, -5, 2.1], [0, 2, 4.2]].entries()) { Object.assign(o, { pitch: pitch + 5 + a, roll: roll + 5 + b }); plane.mesh.uniforms.flap = [c, .15]; fly(0, 0); r['plane' + (i + 1)] = S.shot(); }
        Object.assign(o, { pitch, roll }); plane.mesh.uniforms.flap = [0, 0]; fly(0, 0); return r;
      }, V), tail);
      save(`line${tail}.json`, JSON.stringify(await p.evaluate(() => { const a = S.inner.line.mesh.shape.attributes.position[0], K = 7, out = []; for (let j = 0; j < a.length / 3 / K; j++) { const c = { x: 0, y: 0, z: 0 }; for (let i = 0; i < K; i++) for (const [n, k] of ['x', 'y', 'z'].entries()) c[k] += a[(j * K + i) * 3 + n] / K; out.push(S.screen(c).slice(0, 2).map(v => +v.toFixed(2))); } return out; })));
    }
  }, browser);
}
