// Renders the profile share card, public/og-image.png (1200x630): the link
// preview for the home and work pages, drawn as a business card. A lime card
// with the footer's folder-tab notch, on the site's one dark (--night), set in
// the site's own self-hosted faces. Copy lives in CARD below and follows the
// writing rules in CLAUDE.md; keep it in step with the hero and the og:image:alt
// in index.html and work/index.html.
//
//   node scripts/og/profile-card.mjs
//
// Needs Playwright with a Chromium (require('playwright') must resolve) and the
// installed @fontsource packages. Not part of the site build.

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const OUT = path.join(ROOT, 'public', 'og-image.png');
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const CARD = {
  name: 'Chris Wang',
  title: 'Senior Sustainability Advisor',
  line: 'Greenhouse gas reporting and net zero modelling',
  contact: ['itschriswang.com', 'Melbourne, Australia', 'linkedin.com/in/itschriswang'],
  initials: 'CW',
};

const font = (pkg, file) => fs.readFileSync(path.join(ROOT, 'node_modules', '@fontsource', pkg, 'files', file)).toString('base64');
const face = (family, weight, data) => `@font-face{font-family:'${family}';font-weight:${weight};src:url(data:font/woff2;base64,${data}) format('woff2')}`;
const FACES = [
  face('Space Grotesk', 500, font('space-grotesk', 'space-grotesk-latin-500-normal.woff2')),
  face('Space Grotesk', 700, font('space-grotesk', 'space-grotesk-latin-700-normal.woff2')),
  face('IBM Plex Sans', 400, font('ibm-plex-sans', 'ibm-plex-sans-latin-400-normal.woff2')),
  face('IBM Plex Sans', 500, font('ibm-plex-sans', 'ibm-plex-sans-latin-500-normal.woff2')),
  face('JetBrains Mono', 500, font('jetbrains-mono', 'jetbrains-mono-latin-500-normal.woff2')),
].join('');

// Colours are the tokens in src/styles/global.css (:root).
const CSS = `
${FACES}
*{ box-sizing:border-box; margin:0; }
html,body{ width:1200px; height:630px; background:#12120E; }
body{ display:grid; place-items:center; }
.card{
  position:relative; width:1060px; height:540px; color:#272E09;
  background:linear-gradient(150deg,#D0F055 0%,#C1E043 45%,#B9CF6A 100%);
  --tab-w:572px; --tab-h:150px; --r:26px; --fillet:20px;
  clip-path:shape(from 0 var(--r),
    arc to var(--r) 0 of var(--r) cw,
    line to calc(var(--tab-w) - var(--r)) 0,
    arc to var(--tab-w) var(--r) of var(--r) cw,
    line to var(--tab-w) calc(var(--tab-h) - var(--fillet)),
    arc to calc(var(--tab-w) + var(--fillet)) var(--tab-h) of var(--fillet) ccw,
    line to calc(100% - var(--r)) var(--tab-h),
    arc to 100% calc(var(--tab-h) + var(--r)) of var(--r) cw,
    line to 100% calc(100% - var(--r)),
    arc to calc(100% - var(--r)) 100% of var(--r) cw,
    line to var(--r) 100%,
    arc to 0 calc(100% - var(--r)) of var(--r) cw,
    close);
  padding:40px 56px 46px;
  display:flex; flex-direction:column;
}
.name{ font:700 96px/1 'Space Grotesk',sans-serif; letter-spacing:-0.035em; }
.mark{ position:absolute; right:56px; top:calc(var(--tab-h) + 40px); width:76px; height:76px; border-radius:14px;
  background:#12120E; color:#D0F055; display:grid; place-items:center; font:700 32px/1 'Space Grotesk',sans-serif; letter-spacing:-0.03em; }
.title{ margin-top:auto; font:500 40px/1.15 'Space Grotesk',sans-serif; letter-spacing:-0.02em; }
.line{ margin-top:12px; font:400 26px/1.35 'IBM Plex Sans',sans-serif; color:#3A4210; }
.rule{ height:1px; background:rgba(39,46,9,0.28); margin:34px 0 20px; }
.contact{ display:flex; gap:44px; font:500 21px/1 'JetBrains Mono',monospace; color:#272E09; letter-spacing:-0.01em; }
`;

const html = `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>
<div class="card">
  <div class="name">${CARD.name}</div>
  <div class="mark">${CARD.initials}</div>
  <div class="title">${CARD.title}</div>
  <div class="line">${CARD.line}</div>
  <div class="rule"></div>
  <div class="contact">${CARD.contact.map((c) => `<span>${c}</span>`).join('')}</div>
</div></body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: OUT });
await browser.close();
console.log('wrote ' + path.relative(ROOT, OUT));
