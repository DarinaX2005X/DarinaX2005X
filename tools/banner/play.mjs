// What happens in the banner. Time is counted in ticks of a tenth of a second. First they fly in. Then the wind has a round of 12 seconds and she one of 24.
// The wind takes the plane once in every round: it darts forward, the paper trembles, the line tightens and swings, the board leans after it, and from the corner where
// the line is tied a ring of light runs through all keys. Her hair blows, she looks after the plane and smiles. In between she types with her eyes on the keys,
// keeps time with a foot and pushes her glasses up.
import { readFileSync } from 'node:fs'; import path from 'node:path'; import { WORK, page } from './shapes.mjs';
const LOOP = 240, ROUND = 120, ENTER = 30, WIND = 8;
const run = (from, frames, each = 1) => { let t = from; return frames.map(f => { const [k, long] = Array.isArray(f) ? f : [f, each], s = [k, t, t + long]; t += long; return s; }); };
const look = (col, row) => 3 + (row + 2) * 5 + col + 2, PLANE = look(-2, -1), blink = t => run(t, [2, 1]);
const burst = [44, 158, 208], types = t => ({ right: run(t, [1, 0, 2, 0, 3, 1, 2], 2), left: run(t + 1, [0, 1, 2, 1, 3, 0, 2], 2), eyes: [...run(t, [[look(-1, 2), 5], [look(0, 2), 5], [look(1, 2), 3], [look(-1, 2), 2]]), ...blink(t + 15)] }), typing = burst.map(types);
const acts = {
  right: typing.flatMap(b => b.right), left: typing.flatMap(b => b.left), bow: burst.map(t => [t, t + 15]),
  eyes: [[PLANE, 10, 24], [2, 24, 32], ...blink(84), [2, 100, 105], ...blink(118), [PLANE, 130, 146], ...blink(146), ...blink(196), ...typing.flatMap(b => b.eyes)],
  leg: [...run(66, [1, 0, 1, 0, 1, 2, 1], 3), ...run(182, [1, 0, 1, 0, 1, 2, 1], 3)],
  push: run(96, [[0, 2], [1, 2], [2, 4], [1, 2], [0, 2]]), glass: [[0, 93, 100], [1, 100, 103]],
};
const winds = { wind: [...run(WIND + 2, [1, 2, 3, 1, 2, 3, 1, 2, 3], 2), ...run(70, [1, 2, 3], 3)], wave: Array.from({ length: 14 }, (_, i) => [i, WIND + 3 + i, WIND + 4 + i]), plane: run(WIND, Array.from({ length: 19 }, (_, i) => i % 3 + 1)) };

// ------------------------------------------------------------------ movement
const { sin, cos, PI, hypot, atan2, max, min, sqrt, exp } = Math, D = PI / 180, turned = ([x, y], a, [ox, oy]) => { const c = cos(a * D), s = sin(a * D); return [ox + (x - ox) * c - (y - oy) * s, oy + (x - ox) * s + (y - oy) * c]; };
const soft = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); }, bump = (t, a, b, c, d) => soft((t - a) / (b - a)) * (1 - soft((t - c) / (d - c)));
const since = t => ((t * 10 - WIND) % ROUND + ROUND) % ROUND / 10, pull = t => bump(since(t), 0, .34, .9, 1.7), shake = t => bump(since(t), 0, .12, 1, 1.85);
// the board follows the pull like something heavy on a spring
const LEAN = (() => { const out = [0]; let lean = 0, fall = 0; for (let i = 1; i <= ROUND * 10; i++) { fall += ((pull(i / 100) - lean) * 44 - fall * 7) * .01; lean += fall * .01; out.push(Math.abs(lean) < .004 && i > 500 ? 0 : lean); } return t => out[Math.round(t * 100)] || 0; })();

function motion(tail_) {
  const line = JSON.parse(readFileSync(path.join(WORK, `line${tail_}.json`), 'utf8')).map(p => page(...p)), tail = line[0], eye = line.at(-5), centre = page(1026, 514), chord = [tail[0] - eye[0], tail[1] - eye[1]], c0 = hypot(...chord), a0 = atan2(chord[1], chord[0]), LONG = c0 * 1.16, sag0 = sqrt(LONG ** 2 - c0 ** 2), u = min(1, c0 / 107); // a shorter line leaves less room
  // the calm: it hovers in a slow eight, the plane sways, until the wind comes
  const calm = t => ({ ride: { x: 1.4 * sin(2 * PI * t / 12), y: 3 * sin(2 * PI * t / 6), a: 0 }, lean: { x: -6 * LEAN(t), y: -2.6 * LEAN(t), a: 1.6 * LEAN(t) },
    plane: { x: 1.5 * sin(2 * PI * t / 6 + .4) - 11 * u * pull(t), y: 2.2 * sin(2 * PI * t / 6 + 1.1) + 1.1 * sin(2 * PI * t / 4) - 5 * u * pull(t), a: 2.2 * sin(2 * PI * t / 6 + 2.3) + 1.1 * sin(2 * PI * t / 3) + 2 * shake(t) * sin(31 * since(t)) },
    swing: (1 + (since(t) > 1.1 ? .36 * exp(-1.1 * (since(t) - 1.1)) * sin(2 * PI * 1.15 * (since(t) - 1.1)) : 0)) * (1 + .1 * shake(t) * sin(41 * since(t))) });
  const zero = calm(0), none = { x: 0, y: 0, a: 0 };
  // the entrance: the plane comes from the right with a taut line, the keyboard swings in behind it, passes its place a little and settles
  const enter = t => {
    const s = 1 - (1 - min(1, t / 2.35)) ** 3, over = -13 * bump(t, 1.35, 1.95, 2.0, 2.75) + 2.5 * bump(t, 2.3, 2.6, 2.65, 3), lead = 15.5 * u * (1 - soft((t - 1.35) / .6)) - 5 * u * bump(t, 1.6, 2.05, 2.1, 2.8), k = soft((t - 2.2) / .8), far = 1 - s;
    const ride = { x: 540 * far + over, y: 62 * far - 9 * sin(PI * min(1, t / 2.1)) * (1 - k), a: 7.5 * far ** .7 - 2.4 * bump(t, 1.0, 1.7, 1.8, 2.5) + .9 * bump(t, 2.0, 2.45, 2.5, 3) };
    // the sway of the calm lies on top of this from the first moment on, so nothing jumps when the one passes into the other
    return { ride, plane: { x: ride.x - lead, y: 34 * far - 12 * sin(PI * min(1, t / 1.9)) * (1 - k), a: 9 * far - 5 * bump(t, .9, 1.5, 1.7, 2.4) } };
  };
  const rope = ({ ride, lean = none, plane, swing = 1 }) => {
    const l = turned(eye, lean.a, centre), e = turned([l[0] + lean.x, l[1] + lean.y], ride.a, centre), E = [e[0] + ride.x, e[1] + ride.y], p = [tail[0] + plane.x, tail[1] + plane.y], v = [p[0] - E[0], p[1] - E[1]], c = hypot(...v); let a = atan2(v[1], v[0]) / D; while (a - a0 / D > 180) a -= 360; while (a - a0 / D < -180) a += 360;
    return { x: E[0], y: E[1], a, sx: c / c0, sy: sqrt(max(.02 * LONG ** 2, LONG ** 2 - c * c)) / sag0 * swing };
  };
  const flown = Array.from({ length: 41 }, (_, i) => { const s = enter(i / 40 * ENTER / 10), p = s.plane; return { ...s, at: i / 40, rope: rope({ ride: s.ride, plane: { x: p.x + zero.plane.x, y: p.y + zero.plane.y, a: p.a + zero.plane.a } }) }; });
  // the round of the wind: twenty places a second when the plane darts off, ten while it trembles, five in the calm, where the browser counts by itself between far places. hold: so many steps to the next one
  const times = []; for (let t = 0; t < ROUND;) { const long = t < WIND || t >= WIND + 32 ? 4 : t < WIND + 5 ? .5 : 1; times.push([t, long]); t += long; } times.push([ROUND, 1]);
  const round = times.map(([t, long]) => { const s = calm(t / 10); return { ...s, at: t / ROUND, hold: long > 1 ? long / 2 : 1, rope: rope(s) }; });
  // the shape of the line in its own frame: along the straight way from the eyelet to the plane, and how far it hangs below it
  const own = line.slice(0, -4).map(([x, y]) => { const dx = x - eye[0], dy = y - eye[1]; return [dx * cos(a0) + dy * sin(a0), -dx * sin(a0) + dy * cos(a0)]; });
  const curve = sag => { const q = own.filter((_, i) => i % 6 === 0 || i === own.length - 1).map(([x, y]) => [x, y * sag]), n = v => +v.toFixed(1); let d = `M${q[0].map(n).join(' ')}`; for (let i = 0; i < q.length - 1; i++) { const a = q[max(0, i - 1)], b = q[i], c = q[i + 1], e = q[min(q.length - 1, i + 2)]; d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`; } return d; };
  const ropes = [[1, .8, 9], [.62, .46, .8], [.3, 0, .46]].map(([sag, from, to]) => ({ sag, from, to, d: curve(sag) }));
  // it hovers in half pixels, on a screen of double density every step is one pixel
  const hover = []; for (let t = 0; t < ROUND; t += 2) { const { ride } = calm(t / 10), x = Math.round(ride.x * 2) / 2, y = Math.round(ride.y * 2) / 2, last = hover.at(-1); if (!last || last[1] !== x || last[2] !== y) hover.push([t, x, y]); }
  const knot = `M${line.slice(-5).map(p => p.map(v => +v.toFixed(1)).join(' ')).join('L')}L${(line.at(-1)[0] + .5).toFixed(1)} ${(line.at(-1)[1] + 1).toFixed(1)}`;
  return { tail, eye, centre, enter: flown, round, hover, ropes, rest: rope({ ride: none, plane: none }), knot };
}
export const play = { ticks: LOOP, round: ROUND, enter: ENTER, acts, winds, motion };
