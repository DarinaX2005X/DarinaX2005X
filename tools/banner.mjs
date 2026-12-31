// node tools/banner.mjs: draws the banner of the README, wide and for phones  ->  assets/db01/darina.svg and darina-narrow.svg. Each of them is day on a light page and night on a dark one
// It is the first screen of the portfolio taken apart: the scene itself is drawn by the modules of the darina-portfolio repository, which is expected next to this one
// (or in SITE_DIR). Also needs Playwright with Chrome (PLAYWRIGHT_DIR) and Python with Pillow and numpy.
// The delivered pictures are plain SVG: no scripts, no fonts, nothing from outside.
import { draw } from './banner/parts.mjs';
import { pack } from './banner/pack.mjs';
import { compose } from './banner/compose.mjs';
await draw(); pack(); compose();
