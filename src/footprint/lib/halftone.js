// Halftone sampling for the carbon field's category shapes. A shape is a
// filled outline; its dots sit on an even hexagonal lattice inside it, the way
// a halftone screen fills a printed silhouette, so the edge reads crisp and
// the fill reads even whatever the dot count. Random jitter inside coarse
// cells (the old way) made every shape look moth-eaten.
//
// Coordinates are the field's: x right, y up, -1 to 1 across the shape's box.

// Hex lattice points over the box at spacing s, row by row from the top.
function lattice(s) {
  const pts = [];
  const dy = (s * Math.sqrt(3)) / 2;
  let row = 0;
  for (let y = 1 - dy / 2; y > -1; y -= dy, row++) {
    const off = row % 2 ? s / 2 : 0;
    for (let x = -1 + s / 2 + off; x < 1; x += s) pts.push({ x, y });
  }
  return pts;
}

// Exactly n points inside the shape (inside(x, y) -> boolean), on the
// coarsest lattice that still holds n, so the dots are as large and evenly
// spaced as the count allows. Any surplus is thinned evenly, never from one
// end, so the whole silhouette stays drawn. The array carries the lattice
// spacing as .spacing, so the caller can size the dots to the gaps.
export function latticePoints(inside, n) {
  if (!(n > 0)) return [];
  const within = (s) => lattice(s).filter((p) => inside(p.x, p.y));
  let lo = 0.004, hi = 1;
  // Coarsest spacing whose lattice still fits n points inside the shape.
  for (let k = 0; k < 28; k++) {
    const mid = (lo + hi) / 2;
    if (within(mid).length >= n) lo = mid; else hi = mid;
  }
  const pts = within(lo);
  const out = [];
  if (pts.length <= n) out.push(...pts);
  else for (let k = 0; k < n; k++) out.push(pts[Math.floor((k * pts.length) / n)]);
  out.spacing = lo;
  return out;
}

// A shape is { fill: [svg path], cut: [svg path] } in a 0-100 box, y down.
// The cuts (windows, an eye, tape) are knocked out of the fill. Rendered once
// to a small alpha mask; browser only.
export function shapeMask(shape, res = 160) {
  const c = document.createElement('canvas');
  c.width = res; c.height = res;
  const ctx = c.getContext('2d');
  ctx.scale(res / 100, res / 100);
  ctx.fillStyle = '#000';
  (shape.fill || []).forEach((d) => ctx.fill(new Path2D(d)));
  ctx.globalCompositeOperation = 'destination-out';
  (shape.cut || []).forEach((d) => ctx.fill(new Path2D(d)));
  const a = ctx.getImageData(0, 0, res, res).data;
  return (x, y) => {
    const px = Math.floor(((x + 1) / 2) * res);
    const py = Math.floor(((1 - y) / 2) * res);
    if (px < 0 || py < 0 || px >= res || py >= res) return false;
    return a[(py * res + px) * 4 + 3] > 127;
  };
}

// n points spaced evenly by distance along an ordered run of points (each
// { x, y, gap } where gap marks the start of a new outline, so no distance is
// counted across the jump between two separate outlines).
export function evenAlong(points, n) {
  if (!(n > 0) || !points.length) return [];
  const cum = [0];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    cum.push(cum[i - 1] + (b.gap ? 0 : Math.hypot(b.x - a.x, b.y - a.y)));
  }
  const total = cum[cum.length - 1];
  if (!(total > 0)) return points.slice(0, n);
  const out = [];
  // The gap between neighbouring dots, so the caller can size them to it.
  out.spacing = total / n;
  let j = 0;
  for (let k = 0; k < n; k++) {
    const want = ((k + 0.5) / n) * total;
    while (j < cum.length - 1 && cum[j + 1] < want) j++;
    out.push(points[Math.min(j + 1, points.length - 1)]);
  }
  return out;
}

// The shape traced as an outline: every path's edge walked in order, kept only
// where it is the visible edge (a wheel's arc hidden inside the car body is
// dropped), then n dots spaced evenly along what is left. For a category with
// too few dots to fill its silhouette: a line of dots reads where a sparse
// fill would not. Browser only.
export function outlinePoints(shape, inside, n) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden');
  document.body.appendChild(svg);
  const run = [];
  const edge = (x, y) => {
    const e = 0.035;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) {
      if (!inside(x + dx * e, y + dy * e)) return true;
    }
    return false;
  };
  try {
    // Under 120 dots the details (a car's windows, a parcel's label) would
    // take dots the outer outline needs, so only the outline is traced.
    for (const d of [...(shape.fill || []), ...(n >= 120 ? shape.cut || [] : [])]) {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', d);
      svg.appendChild(path);
      const len = path.getTotalLength();
      const steps = Math.max(24, Math.round(len * 3));
      let gap = true;
      for (let k = 0; k <= steps; k++) {
        const q = path.getPointAtLength((k / steps) * len);
        const x = q.x / 50 - 1, y = 1 - q.y / 50;
        if (edge(x, y)) { run.push({ x, y, gap }); gap = false; } else gap = true;
      }
    }
  } finally {
    svg.remove();
  }
  return evenAlong(run, n);
}
