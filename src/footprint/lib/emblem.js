// Emblem helpers: turn a character's dot stencil into point clouds (for the
// WebGL field to morph into) and draw it as a static dot matrix (badges,
// share cards, reduced-motion fallbacks). One source of shape, three outputs.

// Cells of the stencil as normalized coordinates in [-1, 1], y up.
export function stencilCells(stencil) {
  const rows = stencil.length;
  const cols = Math.max(...stencil.map((r) => r.length));
  const span = Math.max(rows, cols);
  const cells = [];
  stencil.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      if (row[c] === '#') {
        cells.push({
          x: ((c + 0.5) - cols / 2) / (span / 2),
          y: (rows / 2 - (r + 0.5)) / (span / 2),
        });
      }
    }
  });
  return cells;
}

// n jittered targets sampled over the stencil cells, deterministic enough
// for a morph target (particles land in-cell, spread by jitter).
export function stencilPoints(stencil, n) {
  const cells = stencilCells(stencil);
  if (!cells.length) return [];
  const rows = stencil.length;
  const cols = Math.max(...stencil.map((r) => r.length));
  const jitter = 0.85 / Math.max(rows, cols);
  const pts = [];
  for (let i = 0; i < n; i++) {
    const cell = cells[i % cells.length];
    // Halton-ish jitter from the index keeps re-renders stable.
    const a = ((i * 0.618033) % 1) * 2 - 1;
    const b = ((i * 0.754877) % 1) * 2 - 1;
    pts.push({ x: cell.x + a * jitter, y: cell.y + b * jitter });
  }
  return pts;
}

// Draw the stencil as a rounded dot matrix onto a 2D canvas context.
// (x, y) is the top-left of a size x size box; the emblem centres in it.
export function drawEmblemDots(ctx, stencil, { x, y, size, color, color2 = null, alpha = 1 }) {
  const rows = stencil.length;
  const cols = Math.max(...stencil.map((r) => r.length));
  const span = Math.max(rows, cols);
  const cell = size / span;
  const r = cell * 0.34;
  const ox = x + (size - cols * cell) / 2;
  const oy = y + (size - rows * cell) / 2;
  ctx.save();
  ctx.globalAlpha = alpha;
  if (color2) {
    // The emblem's two-colour blend, top left to bottom right, the same
    // pairing the particle field uses.
    const g = ctx.createLinearGradient(x, y, x + size, y + size);
    g.addColorStop(0.15, color);
    g.addColorStop(0.95, color2);
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = color;
  }
  stencil.forEach((row, ri) => {
    for (let ci = 0; ci < row.length; ci++) {
      if (row[ci] !== '#') continue;
      ctx.beginPath();
      ctx.arc(ox + (ci + 0.5) * cell, oy + (ri + 0.5) * cell, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.restore();
}

// Lighten a hex colour toward white; the dark story scenes need brighter
// steps than the light-surface palette.
export function lighten(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const mix = (v) => Math.round(v + (255 - v) * amount);
  const r = mix((n >> 16) & 255), g = mix((n >> 8) & 255), b = mix(n & 255);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

// Each character colour's partner for the emblem's blend: the next companion
// round the scheme (lime to indigo, indigo to berry, berry to amber, amber
// back to berry), so an emblem shimmers between two of the site's own colours.
const PARTNER = { '#C1E043': '#8184F1', '#8184F1': '#E85398', '#E85398': '#F2B52E', '#F2B52E': '#E85398' };
export const emblemPartner = (hex) => PARTNER[(hex || '').toUpperCase()] || hex;

// The emblem as the particle field draws it, for the share cards: the same
// jittered points the WebGL field settles into (stencilPoints), at varied
// sizes with soft edges and a little alpha play, blended between the two
// colours across the shape. A grid of identical dots reads as a stamp; this
// reads as the carbon the reveal shows.
export function drawEmblemParticles(ctx, stencil, { x, y, size, color, color2 = null, n = 2600 }) {
  const pts = stencilPoints(stencil, n);
  if (!pts.length) return;
  const rows = stencil.length;
  const cols = Math.max(...stencil.map((r) => r.length));
  const cell = size / Math.max(rows, cols);
  const cx = x + size / 2;
  const cy = y + size / 2;
  const half = (size / 2) * 0.96;
  const rgb = (hex) => {
    const v = parseInt(hex.slice(1), 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  };
  const a = rgb(color);
  const b = rgb(color2 || color);
  ctx.save();
  pts.forEach((p, i) => {
    const s1 = (i * 0.618033) % 1;
    const s2 = (i * 0.754877) % 1;
    const px = cx + p.x * half;
    const py = cy - p.y * half;
    const u = Math.min(1, Math.max(0, (p.x - p.y) / 1.8 + 0.5 + (s1 - 0.5) * 0.18));
    const r = cell * (0.12 + s2 * 0.16);
    const col = a.map((c, k) => Math.round(c + (b[k] - c) * u));
    const g = ctx.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},${0.75 + s1 * 0.25})`);
    g.addColorStop(0.62, `rgba(${col[0]},${col[1]},${col[2]},${0.6 + s1 * 0.25})`);
    g.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}
