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

// `h` lets the landscape post draw the same frame at a phone screen's
// proportions; the card sits centred on the taller wash either way.
export async function drawStoryCard(kind, data, h = SH) {
  await ensureFonts();
  const canvas = document.createElement('canvas');
  canvas.width = SW;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const t = toneFor(kind, data);
  wash(ctx, SW, h, t);
  ctx.save();
  ctx.translate(0, (h - H) / 2);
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
// The spread: a 4:3 post (1200 x 900, drawn at 2x) with up to three of the
// visitor's cards dealt beside a headline, the total on top, for LinkedIn or anywhere a
// single image works better than a story. 4:3 rather than 1.91:1 because the
// feed shows it larger on a phone, so the cards' numbers stay readable. The
// cards are the same 4:5 cards the share sheet draws, so a spread never says
// anything a card does not.
// ---------------------------------------------------------------------------
const PW = 2400;
const PH = 1800;
export const SPREAD_MAX = 3;

// A phone at the post's scale: a dark body, the screen inset, and a rim
// light that catches the top left corner rather than a flat outline.
const PHONE_W = 600;
const PHONE_H = 1298;
const PHONE_PAD = 18;
const PHONE_SCREEN_H = Math.round(SW * (PHONE_H - PHONE_PAD * 2) / (PHONE_W - PHONE_PAD * 2));

function drawPhone(ctx, screen, x, y, rot) {
  const w = PHONE_W, h = PHONE_H, pad = PHONE_PAD;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate((rot * Math.PI) / 180);
  ctx.translate(-w / 2, -h / 2);
  const body = ctx.createLinearGradient(0, 0, w * 0.5, h);
  body.addColorStop(0, '#1c1d18');
  body.addColorStop(0.4, '#070706');
  body.addColorStop(1, '#050504');
  roundRectPath(ctx, 0, 0, w, h, 88);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.save();
  roundRectPath(ctx, pad, pad, w - pad * 2, h - pad * 2, 72);
  ctx.clip();
  ctx.drawImage(screen, pad, pad, w - pad * 2, h - pad * 2);
  ctx.restore();
  const rim = ctx.createLinearGradient(0, 0, w, h * 0.55);
  rim.addColorStop(0, 'rgba(255,255,255,0.4)');
  rim.addColorStop(0.09, 'rgba(255,255,255,0.08)');
  rim.addColorStop(0.22, 'rgba(255,255,255,0)');
  rim.addColorStop(0.72, 'rgba(255,255,255,0)');
  rim.addColorStop(0.88, 'rgba(255,255,255,0.04)');
  rim.addColorStop(1, 'rgba(255,255,255,0.16)');
  roundRectPath(ctx, 1.25, 1.25, w - 2.5, h - 2.5, 87);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

export async function drawSpread(picks, meta) {
  await ensureFonts();
  try { if (document.fonts && document.fonts.load) await document.fonts.load(`400 80px ${WIDE}`); } catch { /* fallback face */ }
  const cards = [];
  // Each card as its full-screen story, at a phone screen's proportions.
  for (const p of picks.slice(0, SPREAD_MAX)) {
    const d = { ...p.data, fy: meta.fy, fyNote: meta.fyNote };
    cards.push(await drawStoryCard(p.kind, d, PHONE_SCREEN_H));
  }
  const S = SHARE_ST.spread;
  const canvas = document.createElement('canvas');
  canvas.width = PW;
  canvas.height = PH;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, PW, PH);
  // The colour wash the reveal stands on: indigo high right, lime low left,
  // berry low right.
  band(ctx, 2150, 60, 1000, 300, 0.2, '#6F6CEA', 0.5);
  band(ctx, 160, 1800, 1100, 320, -0.28, '#D0F055', 0.4);
  band(ctx, 2250, 1820, 800, 240, -0.1, '#E85398', 0.3);

  // Left: the badge, the headline, what the tool is, where to find it.
  const x = 120;
  const colW = 860;
  ctx.textBaseline = 'alphabetic';

  // The headline the visitor picked (lib/spreadCopy.js lists the ones true
  // for their year), wrapped word by word, its second half in lime. A long
  // one shrinks until it fits in four lines.
  const head = meta.headline || ['My carbon footprint,', 'wrapped'];
  const words = [
    ...String(head[0]).split(' ').filter(Boolean).map((t) => ({ t, c: INK })),
    ...String(head[1]).split(' ').filter(Boolean).map((t) => ({ t, c: LIME })),
  ];
  let px = 128;
  let lines;
  for (;;) {
    ctx.font = `400 ${px}px ${WIDE}`;
    const space = ctx.measureText(' ').width;
    lines = [[]];
    let lw = 0;
    for (const w of words) {
      const ww = ctx.measureText(w.t).width;
      const cur = lines[lines.length - 1];
      if (cur.length && lw + space + ww > colW) { lines.push([w]); lw = ww; }
      else { cur.push(w); lw += (cur.length > 1 ? space : 0) + ww; }
    }
    const widest = Math.max(...lines.map((l) => l.reduce((n, w, i) => n + ctx.measureText(w.t).width + (i ? space : 0), 0)));
    if ((lines.length <= 4 && widest <= colW) || px <= 72) break;
    px -= 6;
  }
  const lineH = Math.round(px * 1.0);
  ctx.font = `400 46px ${SANS}`;
  const subLines = (() => {
    const out = [''];
    for (const w of S.line.split(' ')) {
      const probe = out[out.length - 1] ? out[out.length - 1] + ' ' + w : w;
      if (ctx.measureText(probe).width > colW - 20 && out[out.length - 1]) out.push(w);
      else out[out.length - 1] = probe;
    }
    return out.length;
  })();
  // The block's height, so it sits centred down the left side.
  const blockH = 72 + 56 + lines.length * lineH + 60 + subLines * 70 + 84 + 74;
  let y = Math.round((PH - blockH) / 2);

  ctx.font = `400 32px ${WIDE}`;
  const tag = fill(S.tag, { fy: meta.fy }).toUpperCase();
  const tw = ctx.measureText(tag).width;
  ctx.fillStyle = LIME;
  roundRectPath(ctx, x, y, tw + 48, 72, 10);
  ctx.fill();
  ctx.fillStyle = BG;
  ctx.fillText(tag, x + 24, y + 48);
  y += 72 + 56;

  ctx.font = `400 ${px}px ${WIDE}`;
  const space = ctx.measureText(' ').width;
  lines.forEach((l) => {
    y += lineH;
    let lx = x;
    l.forEach((w) => {
      ctx.fillStyle = w.c;
      ctx.fillText(w.t, lx, y - Math.round(px * 0.16));
      lx += ctx.measureText(w.t).width + space;
    });
  });

  ctx.fillStyle = '#C2CAB6';
  ctx.font = `400 46px ${SANS}`;
  y = wrapText(ctx, S.line, x, y + 60 + 46, colW - 20, 70);
  ctx.fillStyle = LIME;
  ctx.font = `600 46px ${SANS}`;
  ctx.fillText(S.cta, x, y + 120);
  ctx.fillStyle = INK;
  ctx.font = `600 50px ${SANS}`;
  ctx.fillText(SHARE_ST.site, x, y + 194);

  // Right: the cards, each on a phone, dealt like a hand. The total leads on
  // the left, on top of the others, because it is the number that matters;
  // the middle phone sits over the last, and the last runs off the edge.
  const n = cards.length;
  if (n) {
    const ti = picks.findIndex((p) => p.kind === 'total');
    const front = ti >= 0 ? ti : 0;
    const rest = cards.map((c, i) => i).filter((i) => i !== front);
    // Painted back to front.
    const slots = n === 1
      ? [{ i: front, x: 1360, y: 250, rot: -4 }]
      : n === 2
        ? [{ i: rest[0], x: 1620, y: 200, rot: 3 }, { i: front, x: 1100, y: 290, rot: -5 }]
        : [{ i: rest[1], x: 1460, y: 200, rot: -1 }, { i: rest[0], x: 1850, y: 280, rot: 5 }, { i: front, x: 1020, y: 300, rot: -5 }];
    slots.forEach(({ i, x: px0, y: py0, rot }) => drawPhone(ctx, cards[i], px0, py0, rot));
  }
  return canvas;
}
