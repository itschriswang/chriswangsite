// The halftone lattice behind the reveal's category shapes (lib/halftone.js):
// exactly the dots asked for, all inside the shape, evenly spaced.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { latticePoints } from '../src/footprint/lib/halftone';

const disc = (x, y) => x * x + y * y <= 0.8 * 0.8;
const ring = (x, y) => { const r = Math.hypot(x, y); return r <= 0.9 && r >= 0.5; };

test('returns exactly n points, every one inside the shape', () => {
  for (const n of [1, 12, 70, 300, 820, 1400]) {
    for (const inside of [disc, ring]) {
      const pts = latticePoints(inside, n);
      assert.equal(pts.length, n, `${n} points`);
      for (const p of pts) assert.ok(inside(p.x, p.y));
    }
  }
});

test('no two dots crowd closer than the lattice spacing', () => {
  const pts = latticePoints(disc, 400);
  assert.ok(pts.spacing > 0);
  let min = Infinity;
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) min = Math.min(min, Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y));
  }
  assert.ok(min >= pts.spacing * 0.999, `closest pair ${min} vs spacing ${pts.spacing}`);
});

test('nothing asked for, nothing drawn', () => {
  assert.equal(latticePoints(disc, 0).length, 0);
});

test('evenAlong spaces dots by distance and never bridges two outlines', async () => {
  const { evenAlong } = await import('../src/footprint/lib/halftone');
  const line = (x0, gap0) => Array.from({ length: 101 }, (_, i) => ({ x: x0 + i / 100, y: 0, gap: i === 0 && gap0 }));
  const run = [...line(0, true), ...line(5, true)];
  const pts = evenAlong(run, 10);
  assert.equal(pts.length, 10);
  assert.equal(pts.filter((p) => p.x < 2).length, 5, 'half the dots on each equal-length outline');
});
