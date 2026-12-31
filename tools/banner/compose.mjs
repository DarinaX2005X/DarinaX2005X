// compose(): the four banners from the sprites. Movement is CSS of transform and opacity, everything jumps on one clock, five times a second in the calm and ten when something happens, so the browser has little to do.
import { readFileSync, writeFileSync } from 'node:fs'; import path from 'node:path';
import * as G from './shapes.mjs'; import { words } from './words.mjs'; import { play } from './play.mjs'; import { both } from './both.mjs';
const r2 = v => +v.toFixed(2), r1 = v => +v.toFixed(1), json = f => JSON.parse(readFileSync(path.join(G.WORK, f), 'utf8'));
const INK = { day: { first: '#2546df', ink: '#132144', rope: ['#cf4517', '#ff9a58', '#a8380f'] }, night: { first: '#c4d2ff', ink: '#faf5ff', rope: ['#a8421c', '#e88f58', '#7c2c10'] } };

/** Collects the movements; equal ones are written once. Time is counted in ticks of a tenth of a second, so that everything that jumps jumps together. */
class Moves {
  constructor() { this.frames = new Map(); this.rules = new Map(); }
  name(text) { if (!this.frames.has(text)) this.frames.set(text, 'k' + this.frames.size.toString(36)); return this.frames.get(text); }
  add(text, ticks, { ease = 'step-end', wait = 0, times = 'infinite', fill = '' } = {}) {
    const rule = `${this.name(text)} ${r2(ticks / 10)}s ${ease}${wait ? ` ${r2(wait / 10)}s` : ''} ${times}${fill ? ' ' + fill : ''}`; if (!this.rules.has(rule)) this.rules.set(rule, 'm' + this.rules.size.toString(36)); return this.rules.get(rule);
  }
  /** visible from tick to tick */
  seen(spans, ticks, more) {
    const list = spans.map(s => [...s]).sort((a, b) => a[0] - b[0]).reduce((l, s) => { const p = l.at(-1); if (p && s[0] <= p[1]) p[1] = Math.max(p[1], s[1]); else l.push(s); return l; }, []), at = v => +(v / ticks * 100).toFixed(3) + '%', k = {};
    k['0%'] = +(list[0]?.[0] === 0); for (const [a, b] of list) { if (a) k[at(a)] = 1; if (b < ticks) k[at(b)] = 0; }
    const on = Object.keys(k).filter(p => k[p]), off = Object.keys(k).filter(p => !k[p]); return this.add(`${on.join()}{opacity:1}${off.join()}{opacity:0}`, ticks, more);
  }
  /** the drawings stand in a row, FAR apart; the row is shifted so that one of them is in the picture. stops: [tick, place in the row], place 0 is where nothing is shifted */
  row(stops, ticks, more) { const by = new Map(); for (const [t, i] of stops) by.set(i, [...(by.get(i) || []), `${+(t / ticks * 100).toFixed(3)}%`]); return this.add([...by].map(([i, l]) => `${l.join()}{transform:${i ? `translateX(${-i * FAR}px)` : 'none'}}`).join(''), ticks, more); }
  css() { return [...this.frames].map(([t, n]) => `@keyframes ${n}{${t}}`).join('') + [...this.rules].map(([r, n]) => `.${n}{animation:${r}}`).join(''); }
}
const FAR = 2000, ENTER = play.enter, LOOP = play.ticks, ROUND = play.round, later = { wait: ENTER };

function banner(mode, layout) {
  const M = new Moves(), m = mode === 'night' ? 'n' : 'd', night = mode === 'night', C = INK[mode], L = layout.shape, open = dir => ({ P: json(dir + '.json'), uri: n => 'data:image/webp;base64,' + readFileSync(path.join(G.WORK, dir, n + '.webp')).toString('base64') }), land = open(m + '-world' + layout.tail), craft = open(m + '-ride');
  const from = n => n in craft.P ? craft : n in land.P ? land : null, has = n => !!from(n), all = p => Object.keys(land.P).filter(n => n.replace(/\d+$/, '') === p);
  const img = (n, cls = '', off = false) => { const { P, uri } = from(n), s = P[n]; return `<image${cls ? ` class="${cls}"` : ''}${off ? ' opacity="0"' : ''} href="${uri(n)}" x="${r2(s.x)}" y="${r2(s.y)}" width="${r2(s.w)}" height="${r2(s.h)}"/>`; };
  const slot = (i, body) => body && (i ? `<g transform="translate(${i * FAR})">${body}</g>` : body), line = (bodies, cls, from = 0) => `<g class="${cls}">${bodies.map((b, i) => slot(i + from, b)).join('')}</g>`;
  /** somebody with one drawing at rest and others that take its place: list of [name or names, from, to]. A name without a drawing leaves the place empty */
  const actor = (rest, list, ticks = LOOP, more = later) => {
    const names = [], stops = []; let end = -1; for (const [n, a, b] of [...list].sort((a, b) => a[1] - b[1])) {
      const key = [n].flat().filter(has).join(); if (key && key !== rest && !names.includes(key)) names.push(key);
      if (a > end && end >= 0) stops.push([end, 0]); if (!stops.length && a > 0) stops.push([0, 0]); stops.push([a, key === rest ? 0 : key ? names.indexOf(key) + 1 : -1]); end = b;
    }
    if (end < ticks) stops.push([end, 0]); return line([rest ? img(rest) : '', ...names.map(l => l.split(',').map(n => img(n)).join(''))], M.row(stops.filter((s, i) => !i || s[1] !== stops[i - 1][1]), ticks, more));
  };
  const cycle = (names, long, more = {}) => actor(names[0], names.map((n, i) => [n, i * long, (i + 1) * long]), names.length * long, more), flick = (bodies, long) => line(bodies, M.row(bodies.map((_, i) => [i * long, i]), bodies.length * long));

  // ---------------------------------------------------------------- the world
  // everything passes to the right, because they fly to the left; what is nearer passes faster
  const drift = (n, step) => img('cloud-' + n, M.add(`to{transform:translate(${L.period}px)}`, L.period * step, { ease: `steps(${L.period})` }));
  // gulls circle left of the tower by day, people walk along the river; both step from pixel to pixel. Who moves alike is moved together: every movement costs the browser something
  const LIFE = json('life.json')[m], at_ = (x, y, s) => `<g transform="translate(${x} ${y})">${s}</g>`;
  const WING = [1, 0, 1, 2, 3, 2], flock = [[0, 0, 0], [21, -7, 2], [-16, 9, 3]], ring = [[26, 0], [12, 5], [-12, 5], [-26, 0], [-12, -5], [12, -5]], gulls = layout.gulls.map(([x, y]) => {
    const long = ring.reduce((s, [a]) => s + Math.abs(a), 0); let px = 0, py = 0, t = 0; const list = ring.map(([a, b]) => { const s = `${+(t / long * 100).toFixed(2)}%{transform:translate(${px}px,${py}px);animation-timing-function:steps(${Math.abs(a)})}`; px += a; py += b; t += Math.abs(a); return s; });
    return `<g shape-rendering="crispEdges" transform="translate(${x} ${y})"><g class="${M.add(list.join('') + 'to{transform:none}', long * 4)}">${flick(WING.map((_, k) => flock.map(([a, b, late]) => at_(a, b, LIFE['gull' + WING[(k + late) % 6]])).join('')), 2)}</g></g>`; }).join('');
  const people = '<g shape-rendering="crispEdges">' + layout.people.map(([dir, pace, walkers]) => { const far = L.w + 20, a = dir > 0 ? 0 : far, b = far - a; return `<g class="${M.add(`0%{transform:translate(${a}px)}to{transform:translate(${b}px)}`, far * pace, { ease: `steps(${far})`, wait: -layout.since * pace })}">${flick([0, 1].map(k => walkers.map(([x, kind], i) => { const p = x - (dir > 0 ? layout.since : far - layout.since); return at_(p, L.line - 13 - i % 2, LIFE[`walk${kind}${(k + i) % 2}`]) + at_(p - dir * far, L.line - 13 - i % 2, LIFE[`walk${kind}${(k + i) % 2}`]); }).join('')), pace * 2)}</g>`; }).join('') + '</g>';
  // a few large stars whose rays grow and shrink
  const sparks = night ? '<g fill="#f3ecff" shape-rendering="crispEdges">' + layout.sparks.map((list, i) => { const at = (d, o) => `<path opacity="${o}" d="${list.map(([x, y]) => d(x, y)).join('')}"/>`; return at((x, y) => `M${x} ${y}h1v1h-1z`, 1) + at((x, y) => `M${x - 1} ${y}h3v1h-3zM${x} ${y - 1}h1v3h-1z`, .75) + `<g class="${M.add('0%{opacity:0}40%{opacity:.6}55%{opacity:1}70%{opacity:.6}85%{opacity:0}', 40 * (i + 1), { wait: -i * 12 })}" opacity="0">${at((x, y) => `M${x - 3} ${y}h7v1h-7zM${x} ${y - 3}h1v7h-1z`, .6)}</g>`; }).join('') + '</g>' : '';
  const boat = layout.boat, way = boat.to - boat.from;
  const world = `<g class="px">${img('sky')}${img('disc')}${night ? actor('', all('star').map((n, i) => [n, i * 14, i * 14 + 10]), all('star').length * 14, {}) : cycle(all('ray'), 8)}`
    + '</g>' + sparks + '<g class="px">' + drift('high', 12) + drift('far', 24) + drift('mid', 16) + '</g>' + (layout.veil ? `<image href="${land.uri('veil')}" width="450" height="${L.line}" preserveAspectRatio="none"/>` : '') + `<g class="px">` + img('town') + (night ? all('lamps').map((n, i) => img(n, M.seen([[60 + i * 130, 260 + i * 130]], 610), true)).join('') + img('warm') : '') + people + (night ? '' : gulls)
    + img('water') + cycle(all('glint'), 4)
    + `<g transform="translate(${boat.at - 150})"><g class="${M.add(`0%{transform:translate(${boat.from - boat.at}px)}to{transform:translate(${boat.to - boat.at}px)}`, way * 4, { ease: `steps(${way})`, wait: (boat.from - boat.at) * 4 })}">${img('boat')}</g></g>` + drift('low', 6) + drift('foot', 4) + '</g>';

  // ------------------------------------------------------- the keyboard and she
  const A = play.acts, B = play.winds, n = p => A[p].map(([k, a, b]) => [p + k, a, b]), two = k => String(k).padStart(2, '0'), motion = play.motion(layout.tail), swept = (rest, list) => actor(rest, list, ROUND);
  const keys = img('keys') + (night ? img('glow', M.add('0%,to{opacity:0}12.5%,87.5%{opacity:.2}25%,75%{opacity:.45}37.5%,62.5%{opacity:.7}50%{opacity:.85}', 48), true) : '') + actor('', A.right.filter(([k]) => k !== 0).map(([k, a, b]) => ['kr' + k, a, b])) + actor('', A.left.filter(([k]) => k !== 1).map(([k, a, b]) => ['kl' + k, a, b])) + swept('', B.wave.map(([k, a, b]) => [['crest' + two(k), 'wave' + two(k)], a, b]))
    + `<path d="${motion.knot}" fill="none" stroke="${C.rope[2]}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  const share = t => `${+(t / LOOP * 100).toFixed(3)}%`, bow = `0%,${A.bow.map(([, b]) => share(b)).join()}{transform:none}${A.bow.map(([a]) => share(a)).join()}{transform:translateY(1.5px)}`; // her head goes down to the keys when she types
  const she = img('body') + actor('leg0', n('leg')) + cycle(['back0', 'back1', 'back2', 'back1'], 8) + actor('right0', [...n('right'), ...A.push.map(([, a, b]) => ['none', a, b])]) + actor('left1', n('left'))
    + `<g class="${M.add(bow, LOOP, later)}"><g class="${M.add('0%,to{transform:none}25%,75%{transform:translateY(-.75px)}50%{transform:translateY(-1.5px)}', 32)}">${img('head')}${swept('wind0', B.wind.map(([k, a, b]) => ['wind' + k, a, b]))}${actor('', n('glass'))}${actor('', n('eyes'))}</g></g>` + actor('', n('push'));

  // ------------------------------------------- the plane, its line, and how all of them come in
  const put = s => `transform:translate(${r1(s.x)}px,${r1(s.y)}px) rotate(${r1(s.a)}deg)`, at = (s, digits) => `${+(s.at * 100).toFixed(digits)}%`, about = ([x, y], cls, body) => `<g transform="translate(${r2(x)} ${r2(y)})"><g class="${cls}"><g transform="translate(${r2(-x)} ${r2(-y)})">${body}</g></g></g>`;
  const arrive = f => M.add(motion.enter.map(s => `${at(s, 1)}{${put(f(s))}}`).join(''), ENTER, { ease: 'linear', times: '1', fill: 'both' });
  // a place holds until the next one comes; between far places the browser takes the steps by itself. What repeats itself is left out
  const steps = f => { let last = ''; return motion.round.map((s, i, l) => { const v = f(s), same = v === last && (i < l.length - 1) && f(l[i + 1]) === v; last = v; return same ? '' : `${at(s, 2)}{${v}${s.hold > 1 && i < l.length - 1 && f(l[i + 1]) !== v ? `;animation-timing-function:steps(${s.hold})` : ''}}`; }).join(''); };
  const ride = about(motion.centre, arrive(s => s.ride), `<g class="${M.add(motion.hover.map(([t, x, y]) => `${+(t / ROUND * 100).toFixed(2)}%{transform:translate(${x}px,${y}px)}`).join(''), ROUND, later)}">${about(motion.centre, M.add(steps(s => put(s.lean)), ROUND, later), keys + she)}</g>`);
  const plane = about(motion.tail, arrive(s => s.plane), about(motion.tail, M.add(steps(s => put(s.plane)), ROUND, { wait: ENTER, fill: 'backwards' }), swept('plane0' + layout.tail, B.plane.map(([k, a, b]) => ['plane' + k + layout.tail, a, b]))));
  const rope = motion.ropes.map((q, i) => { // three lines, from slack to taut; each is only turned and stretched a little
    const seen = s => s.rope.sy >= q.from && s.rope.sy < q.to, t = s => `transform:translate(${r1(s.rope.x)}px,${r1(s.rope.y)}px) rotate(${r1(s.rope.a)}deg) scale(${r2(s.rope.sx)},${r2(s.rope.sy / q.sag)});opacity:${+seen(s)}`, first = motion.rest;
    // a line that is not to be seen needs no places
    const route = (list, digits, step) => list.map((s, j, l) => !j || j === l.length - 1 || [l[j - 1], s, l[j + 1]].some(seen) ? `${at(s, digits)}{${t(s)}${step && s.hold > 1 ? `;animation-timing-function:steps(${s.hold})` : ''}}` : '').join(''), calm = motion.round.some(seen); if (!calm && !motion.enter.some(seen)) return '';
    // the entrance and the round of the wind are two movements one after the other on the same line
    const cls = 'r' + i; M.rules.set(`${M.name(route(motion.enter, 1))} ${ENTER / 10}s linear both${calm ? `,${M.name(route(motion.round, 2, true))} ${ROUND / 10}s step-end ${ENTER / 10}s infinite` : ''}`, cls);
    return `<g class="${cls}" transform="translate(${r2(first.x)} ${r2(first.y)}) rotate(${r2(first.a)})"${i ? ' opacity="0"' : ''}><path d="${q.d}"/><path d="${q.d}" stroke="${C.rope[1]}" stroke-width="1" stroke-dasharray="1.7 1.5"/></g>`; }).join('');

  const [k, x, y] = L.ride, group = k === 1 ? s => s : s => `<g transform="translate(${r2(x)} ${r2(y)}) scale(${k})">${s}</g>`;
  const body = world + layout.words(C) + group(ride + `<g fill="none" stroke="${C.rope[0]}" stroke-width="2" stroke-linecap="round">${rope}</g>` + plane);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${layout.width}" height="${layout.height}" viewBox="0 0 ${L.w} ${L.h}" role="img" aria-label="Darina Berentayeva, full-stack developer and AI engineer in Astana, Kazakhstan"><title>Darina Berentayeva</title><defs><clipPath id="edge"><rect width="${L.w}" height="${L.h}" rx="${layout.round}"/></clipPath></defs><style>.px image{image-rendering:crisp-edges;image-rendering:pixelated}@media(prefers-reduced-motion:no-preference){${M.css()}}</style><g clip-path="url(#edge)">${body}</g></svg>\n`;
}

const LAYOUTS = [
  { name: '', tail: '', width: 880, height: 356, shape: G.WIDE, round: 18, veil: true, words: C => words(C, 44, [37, 3.5], [164, .905], [204, .955], [237, .955]),
    boat: { from: -60, to: 900, at: 130 }, gulls: [[318, 254]], since: 300, people: [[1, 4, [[62, 0], [205, 1], [372, 2]]], [-1, 6, [[140, 2], [330, 3], [448, 0]]]], sparks: [[[316, 105], [690, 21]], [[438, 19], [22, 104]], [[523, 45], [713, 86]]] },
  { name: '-narrow', tail: '-x', width: 400, height: 504, shape: G.NARROW, round: 20, words: C => words(C, 30, [20, 4.83], [160, .909], [196, .998], [226, 1]),
    boat: { from: -60, to: 440, at: 92 }, gulls: [[92, 412]], since: 120, people: [[1, 4, [[96, 0], [24, 3]]], [-1, 6, [[150, 2]]]], sparks: [[[118, 262], [372, 306]], [[264, 270], [14, 296]]] },
];
export function compose() {
  for (const l of LAYOUTS) { const s = both(banner('day', l), banner('night', l)), f = `darina${l.name}.svg`; writeFileSync(new URL('../../assets/db01/' + f, import.meta.url), s); console.log(f, Math.round(s.length / 1024), 'KB'); }
}
