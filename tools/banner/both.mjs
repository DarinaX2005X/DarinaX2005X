// both(day, night), or node tools/banner/both.mjs tools/showcase/day.svg tools/showcase/night.svg assets/db01/showcase.svg: one picture that is day on a light page and night on a dark one.
// Two files with <source media="(max-width: 600px) and (prefers-color-scheme: dark)"> do not work on GitHub: for people with a fixed theme
// it replaces the whole condition, the width included. A picture knows the theme of the page it stands on, so README.md only has to choose by width.
import { readFileSync, writeFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url';

export function both(day, night) {
  const data = [], hide = s => s.replace(/data:image\/[a-z+]+;base64,[A-Za-z0-9+/=]+/g, d => `~${data.includes(d) ? data.indexOf(d) : data.push(d) - 1}~`), show = s => s.replace(/~(\d+)~/g, (_, i) => data[i]);
  const parts = s => {
    const at = s.indexOf('</title>') + 8, rest = s.slice(at, s.lastIndexOf('</svg>')), style = /<style>([\s\S]*?)<\/style>/, defs = /<defs>([\s\S]*?)<\/defs>/;
    return { head: s.slice(0, at), style: rest.match(style)[1], defs: rest.match(defs)[1], body: rest.replace(style, '').replace(defs, '') };
  };
  const d = parts(hide(day)), n = parts(hide(night)); if (d.head !== n.head) throw new Error('The two drawings have different sizes or titles');

  // a drawing that both have is kept once; the night borrows it
  let shared = 0; const borrow = s => s.replace(/<image [^>]*\/>/g, tag => {
    if (!(d.defs + d.body).includes(tag)) return tag; let id = `both${shared++}`; const named = tag.match(/ id="([^"]+)"/);
    if (named) { shared--; id = named[1]; } else for (const k of ['defs', 'body']) if (d[k].includes(tag)) { d[k] = d[k].replace(tag, tag.replace('<image', `<image id="${id}"`)); break; }
    return `<use href="#=${id}"/>`;
  });
  n.defs = borrow(n.defs); n.body = borrow(n.body);

  // everything that has a name gets another one at night
  const found = (s, re) => new Set([...s.matchAll(re)].map(m => m[1])), moves = found(n.style, /@keyframes ([\w-]+)/g), classes = found(n.style, /\.([a-z][\w-]*)/gi), ids = found(n.defs + n.body, / id="([^"]+)"/g), own = (set, w) => set.has(w) ? 'n-' + w : w;
  n.style = n.style.replace(/\.([a-z][\w-]*)/gi, (_, w) => '.' + own(classes, w)).replace(/@keyframes ([\w-]+)/g, (_, w) => '@keyframes ' + own(moves, w)).replace(/animation:([^;}]+)/g, (_, v) => 'animation:' + v.replace(/[\w-]+/g, w => own(moves, w)));
  const rename = s => s.replace(/ class="([^"]+)"/g, (_, v) => ` class="${v.split(' ').map(w => own(classes, w)).join(' ')}"`).replace(/ id="([^"]+)"/g, (_, w) => ` id="${own(ids, w)}"`).replace(/url\(#([^)]+)\)/g, (_, w) => `url(#${own(ids, w)})`).replace(/href="#([^"]+)"/g, (_, w) => `href="#${w[0] === '=' ? w.slice(1) : own(ids, w)}"`);
  return show(`${d.head}<style>${d.style}${n.style}.night{display:none}@media(prefers-color-scheme:dark){.day{display:none}.night{display:inline}}</style><defs>${d.defs}${rename(n.defs)}</defs><g class="day">${d.body}</g><g class="night">${rename(n.body)}</g></svg>`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) { const [a, b, out] = process.argv.slice(2), s = both(readFileSync(a, 'utf8'), readFileSync(b, 'utf8')); writeFileSync(out, s); console.log(out, Math.round(s.length / 1024), 'KB'); }
