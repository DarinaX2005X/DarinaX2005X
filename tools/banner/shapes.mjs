// Where everything lies. The wide banner is composed on 846 px, the width GitHub gives it: one pixel of the world is one px there. The narrow one is for phones.
import { tmpdir } from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
export const SITE = path.resolve(process.env.SITE_DIR || fileURLToPath(new URL('../../../darina-portfolio', import.meta.url)));
export const WORK = path.join(tmpdir(), 'darina-banner');          // drawings on their way into the banner

export const S = .625, girl = [505, -6.5];                         // px of the banner per px of the first screen's page of 1440; corner of her drawing, on whole pixels of the screen
export const page = (x, y) => [girl[0] + (x - 832) * S, girl[1] + (y - 146) * S];
export const KEYS = { x: 684, y: 276, w: 664, h: 404, ratio: 1.6 };   // part of the page with the keyboard, and px of its picture per px of the page
export const FIG = { x: 808, y: 136.4, w: 576, h: 432, ratio: 4 / 2.4 };   // four px for one pixel of the drawing
export const PLANE = { x: 550, y: 156, w: 170, h: 110, ratio: 1.6 }, PLANE_NARROW = { x: 672, y: 140, w: 160, h: 106, ratio: 1.6 };

// line: first row of water, period: after so many px the clouds repeat, ride: scale and place of the keyboard, corner: where sun and moon have colours of their own,
// words: no star shines there, shift: how far the clouds have gone at the beginning
export const WIDE = { w: 846, h: 342.25, line: 296, period: 1152, ride: [1, 0, 0], disc: [820, 40], corner: [738, 118], words: [[38, 30, 304, 100], [38, 116, 390, 180], [38, 186, 378, 212], [38, 216, 228, 246]], shift: { all: -168 }, quiet: [300, 80, 0, 262],
  world: { axis: 408, disc: [820, 40], bodies: { sun: 24, moon: 24 }, calm: [-400, 40, 0, 1], dip: [20, 24], high: 3 }, clouds: { axis: 576 } };
export const NARROW = { w: 400, h: 504, line: 470, period: 384, ride: [.8, 52 - .8 * 418.125, 243 - .8 * 9.125], disc: [376, 252], corner: [330, 330], words: [[24, 14, 378, 100], [24, 110, 378, 174], [24, 178, 378, 202], [24, 206, 222, 232]], shift: { all: 0, high: 46 }, quiet: [500, 60, 0, 238],
  world: { axis: 27, disc: [376, 252], bodies: { sun: 17, moon: 16 }, calm: [700, 40, 0, 238], dip: [24, 32], high: 236 }, clouds: {} };
export const FORMATS = [[WIDE, ''], [NARROW, '-x']];
export const world = (L, night, more = {}) => ({ w: L.w, h: Math.ceil(L.h), night, grid: 1, river: Math.ceil(L.h) - L.line, ...L.world, ...more });
