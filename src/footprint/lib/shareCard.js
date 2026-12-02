// Canvas share cards, in the reveal's own look: the --night ground with a
// colour wash, the "Carbon Wrapped" badge, the big figure in the wide
// face, sentence-case labels in Plex Sans, and one colour per card picked
// from the site's companions. A 4:5 post card (1080 x 1350), a full-bleed
// 9:16 story (1080 x 1920) and a landscape banner (1200 x 627). Drawn in the
// browser; the Web Share API sends it where it exists, a download otherwise.

import { SHARE_ST, CARD_TEXT, NEEDLE, COVER, fill } from '../data/storyCopy';
import { BADGE } from '../data/characters';
import { drawEmblemDots, drawEmblemParticles, lighten, emblemPartner } from './emblem';

const W = 1080;
const H = 1350;
const INK = '#F4F6EE';
const MID = '#AEB8A7';
const BG = '#12120E'; // --night
const LIME = '#D0F055';

const WIDE = '"Special Gothic Expanded One", "Arial Black", sans-serif';
const SANS = '"IBM Plex Sans", sans-serif';

// The reveal's four washes: a headline ink and three band colours each,
// the same pairs story.css uses on the screens.
const TONES = {
  lime: { hd: '#D0F055', bands: ['#D0F055', '#6F6CEA', '#F2B52E'] },
  indigo: { hd: '#A9A9FF', bands: ['#6F6CEA', '#E85398', '#D0F055'] },
  berry: { hd: '#FF9CC8', bands: ['#E85398', '#6F6CEA', '#F2B52E'] },
  amber: { hd: '#F7CC5E', bands: ['#F2B52E', '#E85398', '#D0F055'] },
};
const KIND_TONE = { total: 'lime', hotspot: 'indigo', bench: 'amber', needle: 'lime' };
const HEX_TONE = { '#C1E043': 'lime', '#8184F1': 'indigo', '#E85398': 'berry', '#F2B52E': 'amber' };
const toneFor = (kind, d) => TONES[kind === 'character' ? (HEX_TONE[(d.hex || '').toUpperCase()] || 'lime') : KIND_TONE[kind] || 'lime'];

async function ensureFonts() {
  if (!document.fonts || !document.fonts.load) return;
  try {
    await Promise.all([
      document.fonts.load(`400 200px ${WIDE}`),
      document.fonts.load(`600 34px ${SANS}`),
      document.fonts.load(`400 34px ${SANS}`),
    ]);
  } catch { /* draw with fallbacks */ }
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
function roundedBar(ctx, x, y, w, h, r) {
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fill();
}

// One soft band of colour: the wash behind every screen of the reveal.
function band(ctx, cx, cy, rx, ry, rot, color, alpha) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
function wash(ctx, w, h, tone) {
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, w, h);
  const [a, b, c] = tone.bands;
  const s = Math.max(w, h);
  band(ctx, w * 0.1, h * 1.02, s * 0.62, s * 0.17, -0.3, a, 0.45);
  band(ctx, w * 0.98, h * 0.02, s * 0.56, s * 0.15, 0.26, b, 0.42);
  band(ctx, w * 0.95, h * 1.05, s * 0.45, s * 0.13, -0.1, c, 0.28);
}

function fitText(ctx, text, x, y, maxW, weight, family, startPx, minPx = 40) {
  let px = startPx;
  ctx.font = `${weight} ${px}px ${family}`;
  while (px > minPx && ctx.measureText(text).width > maxW) {
    px -= 4;
    ctx.font = `${weight} ${px}px ${family}`;
  }
  ctx.fillText(text, x, y);
  return px;
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = String(text).split(' ');
  let line = '', yy = y;
  for (const w of words) {
    const probe = line ? line + ' ' + w : w;
    if (ctx.measureText(probe).width > maxW && line) {
      ctx.fillText(line, x, yy);
      line = w;
      yy += lineH;
    } else line = probe;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}

// The lime "2026 Carbon Wrapped" badge, and under it the estimate note
// when the year was not over.
function badge(ctx, x, y, d, size = 30) {
  ctx.textBaseline = 'alphabetic';
  ctx.font = `400 ${size}px ${WIDE}`;
  const tag = fill(COVER.brand, { fy: d.fy || '' }).toUpperCase();
  const tw = ctx.measureText(tag).width;
  ctx.fillStyle = LIME;
  roundRectPath(ctx, x, y, tw + size * 1.3, size * 1.95, 8);
  ctx.fill();
  ctx.fillStyle = BG;
  ctx.fillText(tag, x + size * 0.65, y + size * 1.36);
  if (d.fyNote) {
    ctx.fillStyle = MID;
    ctx.font = `400 ${Math.round(size * 0.9)}px ${SANS}`;
    ctx.fillText(d.fyNote.charAt(0).toUpperCase() + d.fyNote.slice(1), x, y + size * 3.1);
  }
}

// The address, with the lime dot the cover uses.
function address(ctx, x, y, size = 30) {
  ctx.fillStyle = LIME;
  ctx.beginPath();
  ctx.arc(x + size * 0.28, y - size * 0.34, size * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = `600 ${size}px ${SANS}`;
  ctx.fillText(SHARE_ST.site, x + size * 1.05, y);
}

function kicker(ctx, text, d, y) {
  ctx.fillStyle = INK;
  ctx.font = `600 40px ${SANS}`;
  ctx.fillText(fill(text || '', { fy: d.fy || '' }), 84, y);
}

// The big figure in the wide face, its unit underneath in Plex Sans.
function bigNumber(ctx, value, unit, y, color, size = 300) {
  ctx.fillStyle = color;
  fitText(ctx, String(value), 78, y, W - 168, 400, WIDE, size, 120);
  ctx.fillStyle = MID;
  ctx.font = `600 42px ${SANS}`;
  ctx.fillText(unit, 84, y + 70);
}

// Rows of labelled bars: the visitor's own row in the card's colour, the
// rest in a quiet white.
function bars(ctx, rows, top, color, opts = {}) {
  const { barH = 26, gap = 92, maxW = W - 168 - 150 } = opts;
  const max = Math.max(...rows.map((r) => r.t), 0.001);
  rows.forEach((r, i) => {
    const y = top + i * gap;
    ctx.fillStyle = INK;
    ctx.font = `600 32px ${SANS}`;
    ctx.fillText(r.label, 84, y);
    ctx.fillStyle = 'rgba(244,246,238,0.1)';
    roundedBar(ctx, 84, y + 18, maxW, barH, barH / 2);
    ctx.fillStyle = r.mine ? color : 'rgba(244,246,238,0.42)';
    roundedBar(ctx, 84, y + 18, Math.max(barH, (r.t / max) * maxW), barH, barH / 2);
    ctx.fillStyle = r.mine ? INK : MID;
    ctx.font = `600 32px ${SANS}`;
    ctx.textAlign = 'right';
    ctx.fillText(r.value ?? (Math.round(r.t * 10) / 10).toFixed(1) + ' t', W - 84, y + 40);
    ctx.textAlign = 'left';
  });
}

const PAINTERS = {
  character(ctx, d, t) {
    kicker(ctx, d.title, d, 330);
    drawEmblemParticles(ctx, d.stencil, { x: 74, y: 380, size: 400, color: lighten(d.hex, 0.25), color2: lighten(emblemPartner(d.hex), 0.25) });
    ctx.fillStyle = INK;
    fitText(ctx, String(d.total), 540, 600, W - 540 - 84, 400, WIDE, 200, 100);
    ctx.fillStyle = MID;
    ctx.font = `600 38px ${SANS}`;
    ctx.fillText(CARD_TEXT.tonnes, 546, 660);
    if (d.badge) {
      drawEmblemDots(ctx, BADGE.stencil, { x: 544, y: 700, size: 60, color: lighten(BADGE.hex, 0.3) });
      ctx.fillStyle = INK;
      ctx.font = `600 32px ${SANS}`;
      ctx.fillText(BADGE.name, 620, 742);
    }
    ctx.fillStyle = t.hd;
    fitText(ctx, d.name, 80, 920, W - 168, 400, WIDE, 104, 56);
    ctx.fillStyle = INK;
    ctx.font = `400 40px ${SANS}`;
    wrapText(ctx, d.tagline, 84, 1000, W - 168, 54);
  },
  total(ctx, d, t) {
    kicker(ctx, d.title, d, 330);
    bigNumber(ctx, d.total, CARD_TEXT.tonnes, 590, t.hd);
    bars(ctx, d.cats.slice(0, 5).map((c, i) => ({ ...c, mine: i === 0 })), 780, t.hd);
  },
  hotspot(ctx, d, t) {
    kicker(ctx, d.title, d, 330);
    ctx.fillStyle = INK;
    fitText(ctx, d.label, 80, 500, W - 168, 400, WIDE, 120, 64);
    bigNumber(ctx, d.t, CARD_TEXT.tonnes, 770, t.hd, 280);
    ctx.fillStyle = t.hd;
    ctx.font = `600 44px ${SANS}`;
    ctx.fillText(d.pct + CARD_TEXT.ofYear, 84, 920);
    ctx.fillStyle = MID;
    ctx.font = `400 38px ${SANS}`;
    wrapText(ctx, d.quip, 84, 1000, W - 168, 52);
  },
  bench(ctx, d, t) {
    kicker(ctx, d.title, d, 330);
    bars(ctx, d.rows.map((r) => ({ ...r, mine: !r.dim })), 470, t.hd, { gap: 150, barH: 40 });
    ctx.fillStyle = MID;
    ctx.font = `400 30px ${SANS}`;
    wrapText(ctx, CARD_TEXT.benchNote, 84, 1100, W - 168, 42);
  },
  needle(ctx, d, t) {
    kicker(ctx, d.title, d, 330);
    d.actions.slice(0, 3).forEach((a, i) => {
      const y = 480 + i * 210;
      ctx.fillStyle = t.hd;
      ctx.font = `400 88px ${WIDE}`;
      ctx.fillText('-' + a.pct + '%', 84, y);
      ctx.fillStyle = INK;
      ctx.font = `600 38px ${SANS}`;
      ctx.fillText(a.action, 84, y + 58);
      ctx.fillStyle = MID;
      ctx.font = `400 32px ${SANS}`;
      ctx.fillText(a.t + ' t a year · ' + a.cost, 84, y + 106);
    });
    ctx.fillStyle = INK;
    ctx.font = `400 36px ${SANS}`;
    ctx.fillText(NEEDLE.punch, 84, 1150);
  },
};

// Everything but the ground, on a 1080 x 1350 frame: badge, the moment, the
// address. The post card and the story both draw it.
function cardContent(ctx, kind, d, t) {
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  badge(ctx, 84, 96, d);
  PAINTERS[kind](ctx, d, t);
  address(ctx, 84, H - 84);
}

export async function drawShareCard(kind, data) {
  await ensureFonts();
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const t = toneFor(kind, data);
  wash(ctx, W, H, t);
  cardContent(ctx, kind, data, t);
  return canvas;
}

// Instagram / TikTok story: 1080 x 1920, full bleed. The same moment as the
// post card, centred on a taller wash rather than floated as a card in a
// frame, so it reads like a screen of the reveal.
const SW = 1080;
const SH = 1920;

export async function drawStoryCard(kind, data) {
  await ensureFonts();
  const canvas = document.createElement('canvas');
  canvas.width = SW;
  canvas.height = SH;
  const ctx = canvas.getContext('2d');
  const t = toneFor(kind, data);
  wash(ctx, SW, SH, t);
  ctx.save();
  ctx.translate(0, (SH - H) / 2);
  cardContent(ctx, kind, data, t);
  ctx.restore();
  return canvas;
}

// The LinkedIn banner for the carbon status: 1200 x 627, the emblem on the
// left, the status and the total beside it.
const LW = 1200;
const LH = 627;

export async function drawLinkedInCard(d) {
  await ensureFonts();
  const canvas = document.createElement('canvas');
  canvas.width = LW;
  canvas.height = LH;
  const ctx = canvas.getContext('2d');
  const t = toneFor('character', d);
  wash(ctx, LW, LH, t);
  ctx.textBaseline = 'alphabetic';
  badge(ctx, 72, 56, d, 22);
  drawEmblemParticles(ctx, d.stencil, { x: 64, y: 160, size: 330, color: lighten(d.hex, 0.25), color2: lighten(emblemPartner(d.hex), 0.25) });
  ctx.fillStyle = INK;
  ctx.font = `600 28px ${SANS}`;
  ctx.fillText(fill(d.title || '', { fy: d.fy || '' }), 440, 220);
  ctx.fillStyle = t.hd;
  fitText(ctx, d.name, 438, 300, LW - 440 - 72, 400, WIDE, 64, 36);
  ctx.fillStyle = INK;
  ctx.font = `400 28px ${SANS}`;
  wrapText(ctx, d.tagline, 440, 350, LW - 440 - 72, 38);
  ctx.fillStyle = INK;
  ctx.font = `400 96px ${WIDE}`;
  ctx.fillText(String(d.total), 436, 490);
  const w = ctx.measureText(String(d.total)).width;
  ctx.fillStyle = MID;
  ctx.font = `600 28px ${SANS}`;
  ctx.fillText(CARD_TEXT.tonnes, 446 + w, 490);
  address(ctx, 440, 570, 24);
  return canvas;
}

// Whether the browser can hand a PNG file to the native share sheet (mobile
// Safari/Chrome). When true, "Share" reaches Instagram, LinkedIn and Messages
// directly; when false the sheet offers a straight download instead.
export function canShareImage() {
  try {
    const probe = new File([new Blob()], 'x.png', { type: 'image/png' });
    return !!(navigator.canShare && navigator.canShare({ files: [probe] }));
  } catch { return false; }
}

// Returns 'shared' | 'saved' | 'cancelled'. Tries the native share sheet first
// (so the user can pick Instagram Story / LinkedIn), and falls back to a
// download otherwise. The canonical page link rides beside the file so the
// shared post always leads back to the calculator.
export async function shareCanvas(canvas, filename, shareText) {
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
  if (!blob) return 'cancelled';
  const file = new File([blob], filename, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        text: shareText || SHARE_ST.shareText,
        url: SHARE_ST.shareUrl,
      });
      return 'shared';
    } catch (err) {
      if (err && err.name === 'AbortError') return 'cancelled';
      // Fall through to a download on any other failure.
    }
  }
  return downloadBlob(blob, filename) ? 'saved' : 'cancelled';
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return true;
}

export async function downloadCanvas(canvas, filename) {
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
  return blob ? downloadBlob(blob, filename) : false;
}

// One entry point for the share sheet: draw the card at the requested format.
// 'post' is the 4:5 feed card, 'story' the 9:16 story frame, 'linkedin' the
// 1200x627 banner (its own data shape).
export async function renderShare(format, kind, data, linkedIn) {
  if (format === 'linkedin') return drawLinkedInCard(linkedIn);
  if (format === 'story') return drawStoryCard(kind, data);
  return drawShareCard(kind, data);
}

// ---------------------------------------------------------------------------
// The spread: a landscape post (1200 x 627, drawn at 2x) with up to four of
// the visitor's cards fanned out beside a headline, for LinkedIn or anywhere
// a single wide image works better than a story. The cards are the same 4:5
// cards the share sheet draws, so a spread never says anything a card does
// not.
// ---------------------------------------------------------------------------
const PW = 2400;
const PH = 1254;


export async function drawSpread(picks, meta) {
  await ensureFonts();
  try { if (document.fonts && document.fonts.load) await document.fonts.load(`400 80px ${WIDE}`); } catch { /* fallback face */ }
  const cards = [];
  for (const p of picks.slice(0, 4)) {
    const d = { ...p.data, fy: meta.fy, fyNote: meta.fyNote };
    cards.push(await drawShareCard(p.kind, d));
  }
  const S = SHARE_ST.spread;
  const canvas = document.createElement('canvas');
  canvas.width = PW;
  canvas.height = PH;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, PW, PH);
  // The colour wash the reveal stands on: lime low left, indigo high right,
  // berry low right.
  band(ctx, 260, 1260, 1100, 300, -0.28, '#D0F055', 0.42);
  band(ctx, 2300, 40, 1000, 280, 0.24, '#6F6CEA', 0.45);
  band(ctx, 2200, 1300, 800, 240, -0.1, '#E85398', 0.3);

  // Left: the tag, the headline, one plain line, the address.
  const x = 128;
  ctx.textBaseline = 'alphabetic';
  ctx.font = `400 30px ${WIDE}`;
  const tag = fill(S.tag, { fy: meta.fy }).toUpperCase();
  const tw = ctx.measureText(tag).width;
  ctx.fillStyle = '#D0F055';
  roundRectPath(ctx, x, 350, tw + 40, 58, 8);
  ctx.fill();
  ctx.fillStyle = BG;
  ctx.fillText(tag, x + 20, 390);

  // The headline the visitor picked (lib/spreadCopy.js lists the ones true
  // for their year). No line under it: the cards say the rest.
  const head = meta.headline || ['My carbon footprint,', 'wrapped'];
  ctx.fillStyle = INK;
  fitText(ctx, head[0], x, 570, 900, 400, WIDE, 112);
  ctx.fillStyle = '#D0F055';
  fitText(ctx, head[1], x, 690, 900, 400, WIDE, 112);
  const last = 690;

  ctx.fillStyle = '#D0F055';
  ctx.beginPath();
  ctx.arc(x + 9, last + 118, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = `600 36px ${SANS}`;
  ctx.fillText(SHARE_ST.site, x + 34, last + 130);

  // Right: the cards, fanned like a dealt hand.
  const n = cards.length;
  if (n) {
    // Sized so every card keeps its headline figure in view: they touch and
    // tilt, but never cover each other's number.
    const cw = [600, 520, 410, 318][n - 1];
    const ch = cw * (H / W);
    const area = { x0: 1060, x1: PW - 50 };
    const step = n > 1 ? Math.min(cw * 1.04, (area.x1 - area.x0 - cw) / (n - 1)) : 0;
    const start = area.x0 + (area.x1 - area.x0 - (cw + step * (n - 1))) / 2;
    const tilt = [[0], [-3, 3], [-4, 0, 4], [-5, -1.5, 1.5, 5]][n - 1];
    const lift = [[0], [30, -10], [40, -20, 30], [50, -10, 20, -30]][n - 1];
    cards.forEach((card, i) => {
      const cx = start + i * step + cw / 2;
      const cy = PH / 2 + lift[i];
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((tilt[i] * Math.PI) / 180);
      roundRectPath(ctx, -cw / 2, -ch / 2, cw, ch, 28);
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = 50;
      ctx.shadowOffsetY = 24;
      ctx.fillStyle = BG;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.save();
      roundRectPath(ctx, -cw / 2, -ch / 2, cw, ch, 28);
      ctx.clip();
      ctx.drawImage(card, -cw / 2, -ch / 2, cw, ch);
      ctx.restore();
      roundRectPath(ctx, -cw / 2, -ch / 2, cw, ch, 28);
      ctx.strokeStyle = 'rgba(244,246,238,0.22)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    });
  }
  return canvas;
}
