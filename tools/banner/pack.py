# python pack.py <work folder>: cuts the drawings into sprites, each with its place on the banner. A sprite carries only what differs from the picture at rest.
# Pixel art stays lossless, the plastic of the keys is compressed like a photograph.
from PIL import Image, ImageFilter
import numpy as np, io, json, os, sys
from concurrent.futures import ThreadPoolExecutor
os.chdir(sys.argv[1]); G = json.load(open('shapes.json')); S, (GX, GY) = G['S'], G['girl']
place = lambda x, y: (GX + (x - 832) * S, GY + (y - 146) * S)
L = lambda n: np.asarray(Image.open(f'{m}-{n}.png').convert('RGBA')).astype(int)
LOSSLESS = dict(lossless=True, quality=90, method=6)
def diff(a, b, t=12): return (np.abs(a[..., :3] * a[..., 3:] // 255 - b[..., :3] * b[..., 3:] // 255).max(2) > t) | (np.abs(a[..., 3] - b[..., 3]) > 100)
def only(a, mask): r = a.copy(); r[~mask] = 0; return r
def flat(a, n): return np.asarray(Image.fromarray(a[..., :3].astype('uint8')).quantize(n, dither=Image.Dither.NONE).convert('RGBA')).astype(int)

class Box:
    def __init__(self, name): self.name, self.places, self.jobs = name, {}, []; os.makedirs(name, exist_ok=True)
    def put(self, name, a, x, y, unit, up=1, crop=True, **k):
        """a: RGBA, its corner lies at x, y of the banner, one of its pixels is unit px wide there"""
        a = a.astype('uint8').copy(); a[a[..., 3] == 0] = 0
        if crop:
            ys, xs = np.where(a[..., 3] > 0)
            if not len(ys): return
            x0, y0 = xs.min(), ys.min(); a = a[y0:ys.max() + 1, x0:xs.max() + 1]; x += x0 * unit; y += y0 * unit
        im = Image.fromarray(a, 'RGBA'); w, h = im.width * unit, im.height * unit
        if (a[..., 3] == 255).all(): im = im.convert('RGB')
        if up > 1: im = im.resize((im.width * up, im.height * up), Image.NEAREST)
        self.places[name] = {k_: round(float(v), 3) for k_, v in dict(x=x, y=y, w=w, h=h).items()}; self.jobs.append((name, im, k or LOSSLESS))
    def save(self):
        def one(j): b = io.BytesIO(); j[1].save(b, 'WEBP', **j[2]); open(f'{self.name}/{j[0]}.webp', 'wb').write(b.getvalue()); return j[0], len(b.getvalue())
        with ThreadPoolExecutor(3) as pool: sizes = dict(pool.map(one, self.jobs))
        json.dump(self.places, open(f'{self.name}.json', 'w'), indent=0); print(self.name, len(sizes), 'sprites,', round(sum(sizes.values()) / 1024), 'KB')

def world(tail, name, F):
    W, H, LINE, period, disc, corner, shift = F['w'], int(np.ceil(F['h'])), F['line'], F['period'], F['disc'], F['corner'], F['shift']; box, T = Box(name), lambda n: L(n + tail); sky = T('sky')[:LINE]; rays = [T(f'rays{i}')[:LINE] for i in range(6)]
    if night: # no star shines through the moon, stands at its edge or behind the words
        Y, X = np.mgrid[:LINE, :W]; near = np.hypot(X - disc[0], Y - disc[1]) < 36; clear = T('nostar')[:LINE]
        for a, b, c_, d_ in F['words']: near |= (X >= a) & (X < c_) & (Y >= b) & (Y < d_)
        plain = np.where(near[..., None], clear, rays[0]); rays = [np.where(near[..., None], clear, r) for r in rays]
    else: plain = np.min(rays, axis=0)
    # the corner with the sun or the moon has colours of its own
    x0, y1 = corner; y0 = max(0, disc[1] - 60); rest = plain.copy(); rest[y0:y1, x0:] = plain[y0:y1, x0 - 1:x0]; q = flat(rest, 255); q[y0:y1, x0:] = q[y0:y1, x0 - 1:x0]; box.put('sky', q, 0, 0, 1, crop=False); box.put('disc', flat(plain[y0:y1, x0:], 200), x0, y0, 1, crop=False)
    for i, r in enumerate(rays): box.put(('star' if night else 'ray') + str(i), only(r, diff(r, plain, 3)), 0, 0, 1)
    town = T('town'); t = only(town[:LINE], diff(town[:LINE], T('nostar')[:LINE], 2))
    if tail: t[:LINE - 26, 380:] = 0 # the period of the narrow town is shorter than the banner: no second tower at the right edge
    c = T('cloud')
    for n in ('high', 'far', 'mid', 'low', 'foot'):
        a = T('cloud-' + n); end = LINE if n in ('high', 'far', 'mid') else H; d = only(a, diff(a, c, 0))[:end]; q = flat(d, 200 if n in ('far', 'mid') else 64); q[..., 3] = d[..., 3]; q = np.roll(q, shift.get(n, shift['all']), 1); box.put('cloud-' + n, np.tile(q, (1, 3, 1))[:, :period + W], -period, 0, 1) # one period and a view more: it passes without a joint
    # the river lies still, only what glints or breaks comes and goes: at every place the middle one of six moments
    air = [np.fromfile(f'{m}-air{i}{tail}.bin', 'uint8').reshape(H, W, 4)[::-1].astype(float) for i in range(6)]; R = []
    for i in range(6): w = T(f'water{i}')[LINE:].astype(float); q = air[i][LINE:]; w[..., :3] = np.clip(q[..., :3] + w[..., :3] * (1 - q[..., 3:] / 255), 0, 255); R.append(w.astype(int))
    R = np.stack(R); pick = np.argsort((R[..., :3] * [.3, .59, .11]).sum(-1), 0)[2]; calm = np.take_along_axis(R, pick[None, ..., None], 0)[0]; box.put('water', flat(calm, 64), 0, LINE, 1, crop=False)
    for i, w in enumerate(R): d = np.abs(w - calm).max(2) > (92 if night else 62); g = flat(only(w, d), 20 if night else 32); g[..., 3] = d * 255; box.put(f'glint{i}', g, 0, LINE, 1)
    if night: # warm air below the front edge, above the water: light that is added becomes a veil of its own colour
        q = air[0][:LINE]; C = np.array([255., 176., 120.]); under = np.where(t[..., 3:] > 0, t[..., :3], sky[..., :3]); al = (q[..., :3] / np.maximum(C - under, 30)).mean(2); g = np.zeros((LINE, W, 4)); g[..., :3] = C; g[..., 3] = np.clip(al * 255, 0, 255) // 6 * 6; g[g[..., 3] < 4] = 0; box.put('warm', g, 0, 0, 1)
    if night:
        for i in (1, 2, 3): a = T(f'lamps{i}')[:LINE]; w_ = only(a, diff(a, T('lamps0')[:LINE], 8)); w_[:, W - 14 if tail else W:] = 0; box.put(f'lamps{i}', w_, 0, 0, 1) # somebody comes home, somebody goes to bed
    box.put('town', t, 0, 0, 1); a = T('boat'); Y, X = np.mgrid[:H, :W]; box.put('boat', only(a, diff(a, T('water0'), 6) & (X > 143) & (X < 198) & (Y > LINE) & (Y < LINE + 26)), 0, 0, 1)
    if not tail: # a breath of the plain sky over the clouds behind the words
        a = np.asarray(Image.fromarray(plain[..., :3].astype('uint8')).crop((0, 0, 450, LINE)).resize((45, 30), Image.BOX).convert('RGBA')).copy(); X, Y = np.meshgrid((np.arange(45) + .5) * 10, (np.arange(30) + .5) * LINE / 30); s = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1)); a[..., 3] = (255 * .8 * s((440 - X) / 150) * s((290 - Y) / 45)).astype('uint8')
        Image.fromarray(a, 'RGBA').save(f'{name}/veil.webp', lossless=True, quality=100, method=6, exact=True)
    box.save()

def ride():
    box = Box(m + '-ride'); native = lambda n: L(n)[2::4, 2::4]   # one pixel of the drawing for one pixel
    def frames(add, P, name, src, n, ref):
        alive = None
        for k in range(n): f = P(src + str(k)); d = diff(f, ref); add(f'{name}{k}', only(f, d)); d = d & (f[..., 3] > 0); alive = d if alive is None else alive & d
        return alive
    # ---- she
    fig, keys = G['fig'], G['keys']; X, Y = place(fig['x'], fig['y']); P = lambda n: native('g-' + n); add = lambda n, a: box.put(n, a, X, Y, 1.5, up=4); still, back0, head = P('still'), P('back0'), P('head'); add('body', still)
    covers = [still[..., 3] > 0, frames(add, P, 'leg', 'leg', 6, still), frames(add, P, 'back', 'back', 3, still), frames(add, P, 'left', 'left', 4, back0)]; frames(add, P, 'right', 'right', 4, back0)
    add('head', head); h = head[..., 3] > 0; covers.append(h & np.roll(h, -1, 0) & np.roll(h, -2, 0)); frames(add, P, 'wind', 'wind', 4, head); face = P('wind0')
    for k in range(1, 28): f = P(f'eyes{k}'); add(f'eyes{k}', only(f, diff(f, face, 6)))
    for k in (0, 1): f = P(f'glass{k}'); add(f'glass{k}', only(f, diff(f, face, 6)))
    for k in range(3): add(f'push{k}', P(f'push{k}'))
    hers = np.any(covers, axis=0)
    # ---- the keyboard
    R, KX, KY = keys['ratio'], keys['x'], keys['y']; k0 = L('keys'); kh, kw = k0.shape[:2]; unit = S / R; x, y = place(KX, KY)
    def cover(mask, f): # what always lies under her is not kept
        a = Image.fromarray((mask * 255).astype('uint8')).filter(ImageFilter.MinFilter(3)); k = 2.4 * R; a = a.resize((round(a.width * k), round(a.height * k)), Image.BILINEAR); o = Image.new('L', (kw, kh)); o.paste(a, (round((f['x'] - KX) * R), round((f['y'] - KY) * R))); return np.asarray(o) > 250
    hidden = cover(hers, fig); rest = k0.copy(); rest[hidden] = 0; box.put('keys', rest, x, y, unit, quality=78, alpha_quality=88, method=6)
    def change(name, a, sc=1., q=70, thr=16, grow=5, rows=(0, kh)):
        d = diff(a, k0, thr) & ~hidden; d[:rows[0]] = False; d[rows[1]:] = False; M = Image.fromarray((d * 255).astype('uint8')).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(grow)); w, h = round(kw * sc), round(kh * sc)
        s = np.asarray(Image.fromarray(a.astype('uint8'), 'RGBA').resize((w, h), Image.LANCZOS)).copy().astype(int); al = s[..., 3]; al = np.where(al > 235, 255, np.where(al < 20, 0, al // 32 * 32)); s[..., 3] = np.where(np.asarray(M.resize((w, h), Image.BILINEAR)) > 100, al, 0); box.put(name, s, x, y, unit * kw / w, quality=q, method=6)
    for n in ('kr1', 'kr2', 'kr3', 'kl0', 'kl2', 'kl3'): change(n, L(n))
    split = round((419 - KY) * R)
    for i in range(14): a = L(f'wave{i:02d}'); change(f'wave{i:02d}', a, .625, 48, 34 if night else 22, 7, (split, kh)); change(f'crest{i:02d}', a, .4, 40, 34, 7, (0, split)) # each picture is seen for a tenth of a second; the far rows are small
    if night: # more light in the gaps, as light alone, so that nothing below it gets softer
        g = L('glow'); p = lambda a: a[..., :3] * a[..., 3:] / 255; d = np.clip(p(g) - p(k0), 0, 255); d[hidden] = 0; sc = .3; w, h = round(kw * sc), round(kh * sc); d = np.stack([np.asarray(Image.fromarray(d[..., i].astype('float32')).resize((w, h), Image.BOX)) for i in range(3)], -1); A = d.max(2); o = np.zeros((h, w, 4)); o[..., :3] = d / np.maximum(A, 1)[..., None] * 255; o[..., 3] = np.clip(A * 1.5, 0, 255); o[A < 8] = 0; o[..., 3] = o[..., 3] // 12 * 12; box.put('glow', o, x, y, unit * kw / w, quality=30, alpha_quality=40, method=6)
    for tail, v in zip(('', '-x'), G['planes']): px, py = place(v['x'], v['y']); [box.put(f'plane{k}{tail}', L(f'plane{k}{tail}'), px, py, S / v['ratio'], quality=88 if k == 0 else 74, alpha_quality=92, method=6) for k in range(4)]
    box.save()

for m, night in (('d', False), ('n', True)):
    for tail, f in zip(('', '-x'), G['formats']): world(tail, m + '-world' + tail, f)
    ride()
