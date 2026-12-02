"""Fit CW Chisel to the one word it sets on this site: the Chris Wang wordmark.

    python3 scripts/wordmark/fit.py [input] [output]

Defaults: both are src/assets/fonts/CWChisel-Wordmark.woff2, and the script is
idempotent (it sets absolute positions and spacing from measurements), so
running it on its own output changes nothing. Needs fonttools, brotli, numpy
and pillow.

What it does
  1. Subsets the font to the word's nine letters and the space. Nothing else
     on the site uses this face, so nothing else ships.
  2. Sits every letter on shared lines: flat feet on the baseline, round and
     pointed ones a hair below it, the lowercase on one x-height, the capitals
     on one cap height, the h's ascender a little above the caps. Each letter
     is moved and, where it must be, scaled very slightly in height (never by
     more than 6%), never redrawn.
  3. Spaces each pair optically: the white area between two letters, row by
     row across the band they share, with open shapes (the mouth of the C, the
     arm of the r) counted only to a fixed depth, so the gap reads even rather
     than measuring even. Every letter in the word is different, so each gap
     is built into the letter's own advance and no kerning is needed: the word
     spaces the same in every browser and on a canvas.
  4. Sets the word space optically between the s and the W, and trims the
     outside edges so the mark starts and ends on its ink.
"""
import sys
import os
from io import BytesIO
import numpy as np
from PIL import Image, ImageDraw
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.pens.basePen import BasePen

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DEFAULT = os.path.join(ROOT, 'src', 'assets', 'fonts', 'CWChisel-Wordmark.woff2')

WORD = 'Chris Wang'

# Lines, in font units (1000 to the em).
BASE, XH, CAP, ASC = 0, 574, 700, 756
OVER = 10            # round and pointed letters dip below and rise above a line by this much

# How each letter meets the lines: (bottom, top).
SIT = {
    'C': ('round', 'cap_round'),
    'h': ('flat', 'asc'),
    'r': ('flat', 'x'),
    'i': ('flat', 'x'),          # measured on the stem; the dot moves with it
    's': ('round', 'x_round'),
    'W': ('round', 'cap'),       # pointed feet dip like round ones
    'a': ('round', 'x_round'),
    'n': ('flat', 'x_round'),
    'g': (None, 'x_round'),      # the descender keeps its length; only the bowl is placed
}
TARGET = {'flat': BASE, 'round': BASE - OVER, 'x': XH, 'x_round': XH + OVER,
          'cap': CAP, 'cap_round': CAP + OVER, 'asc': ASC}
MAX_SCALE = 0.06

# Spacing, in units of the font's own stem-to-stem gap (n beside n).
STEM_GAP = 90        # n to n as first drawn: 45 + 45 units of side bearing
TIGHT = 0.90         # the wordmark's letter gap, as a share of STEM_GAP's optical gap
DEPTH = 1.20         # open space (the C's mouth, the r's arm) counts up to this many gaps deep
NEAREST = 0.55       # and no two letters come closer than this many gaps at their nearest point
WORD_GAP = 2.4       # the word space, in letter gaps
OUTER = 8            # units of side bearing before the C and after the g
SETTLE = (2, 0.004)  # corrections smaller than this (units, scale) are left alone, so a rerun changes nothing


class Flatten(BasePen):
    """Outline to polygons, curves sampled finely enough for 1 unit pixels."""
    def __init__(self, glyphset):
        super().__init__(glyphset)
        self.polys, self.cur = [], []
    def _moveTo(self, p):
        self.cur = [p]
    def _lineTo(self, p):
        self.cur.append(p)
    def _curveToOne(self, p1, p2, p3):
        p0 = self.cur[-1]
        for t in np.linspace(0, 1, 24)[1:]:
            mt = 1 - t
            self.cur.append((mt**3*p0[0] + 3*mt*mt*t*p1[0] + 3*mt*t*t*p2[0] + t**3*p3[0],
                             mt**3*p0[1] + 3*mt*mt*t*p1[1] + 3*mt*t*t*p2[1] + t**3*p3[1]))
    def _qCurveToOne(self, p1, p2):
        p0 = self.cur[-1]
        for t in np.linspace(0, 1, 16)[1:]:
            mt = 1 - t
            self.cur.append((mt*mt*p0[0] + 2*mt*t*p1[0] + t*t*p2[0], mt*mt*p0[1] + 2*mt*t*p1[1] + t*t*p2[1]))
    def _closePath(self):
        if len(self.cur) > 2:
            self.polys.append(self.cur)
        self.cur = []
    _endPath = _closePath


def raster(font, name):
    """Ink mask at 1 unit to the pixel. Row r is y = TOP - r; column c is x = c - PAD."""
    pen = Flatten(font.getGlyphSet())
    font.getGlyphSet()[name].draw(pen)
    PAD, TOP, H, W = 200, 1000, 1400, 1400
    mask = np.zeros((H, W), bool)
    for poly in pen.polys:   # even-odd: counters and the i's dot fall out right
        im = Image.new('1', (W, H), 0)
        ImageDraw.Draw(im).polygon([(x + PAD, TOP - y) for x, y in poly], fill=1)
        mask ^= np.asarray(im, bool)
    return mask, PAD, TOP


def profile(mask, PAD, TOP):
    """Left and right ink edge per unit of height, keyed by y."""
    rows = np.flatnonzero(mask.any(1))
    L, R = {}, {}
    for r in rows:
        cols = np.flatnonzero(mask[r])
        L[TOP - r] = cols[0] - PAD
        R[TOP - r] = cols[-1] - PAD
    return L, R


def stem_extent(font, name):
    """Bottom and top of a letter, leaving out a separate dot above the x-height."""
    pen = Flatten(font.getGlyphSet())
    font.getGlyphSet()[name].draw(pen)
    ys = [y for poly in pen.polys if min(p[1] for p in poly) < XH * 0.8 for _, y in poly]
    return min(ys), max(ys)


def transform_glyph(font, name, fn):
    g = font['glyf'][name]
    if not g.numberOfContours:
        return
    coords = g.coordinates
    for i in range(len(coords)):
        coords[i] = tuple(int(round(v)) for v in fn(*coords[i]))
    g.recalcBounds(font['glyf'])
    # The left side bearing in hmtx must match the outline: drawing (and some
    # browsers) place the glyph by it, not by the outline's own coordinates.
    adv, _ = font['hmtx'][name]
    font['hmtx'][name] = (adv, g.xMin)


def reload(font):
    # fontTools caches a glyph's drawing the first time it is drawn, so after
    # moving outlines the font is round-tripped before anything is measured.
    buf = BytesIO()
    font.save(buf)
    buf.seek(0)
    return TTFont(buf)


def fit(src, dst):
    assert DEPTH > 1, 'DEPTH must exceed 1: open space counted no deeper than the target gap can never reach it'
    font = TTFont(src)
    font.flavor = None
    cmap = font.getBestCmap()
    names = {c: cmap[ord(c)] for c in set(WORD)}

    # 1. Subset to the word.
    opts = subset.Options()
    opts.layout_features = []
    opts.name_IDs = ['*']
    opts.notdef_outline = True
    opts.drop_tables += ['GPOS', 'GSUB', 'GDEF', 'kern']
    sub = subset.Subsetter(opts)
    sub.populate(unicodes=[ord(c) for c in set(WORD)])
    sub.subset(font)
    cmap = font.getBestCmap()
    names = {c: cmap[ord(c)] for c in set(WORD)}

    # The reference letter gap comes from the n against itself, read before
    # anything moves (n survives the subset, so this reads the same on a rerun
    # once its advance has been set: see below).
    # 2. Sit every letter on the lines.
    for ch, (bot, top) in SIT.items():
        n = names[ch]
        y0, y1 = stem_extent(font, n)
        t1 = TARGET[top]
        if bot is None:
            dy = t1 - y1
            if abs(dy) > SETTLE[0]:
                transform_glyph(font, n, lambda x, y, dy=dy: (x, y + dy))
            continue
        t0 = TARGET[bot]
        k = (t1 - t0) / (y1 - y0)
        k = max(1 - MAX_SCALE, min(1 + MAX_SCALE, k))
        if abs(y0 - t0) <= SETTLE[0] and abs(k - 1) <= SETTLE[1]:
            continue
        transform_glyph(font, n, lambda x, y, y0=y0, t0=t0, k=k: (x, t0 + (y - y0) * k))

    # The C starts on its ink.
    c = names['C']
    xmin = font['glyf'][c].xMin
    if xmin != OUTER:
        transform_glyph(font, c, lambda x, y: (x - xmin + OUTER, y))
    font = reload(font)

    # 3. Optical spacing.
    prof = {}
    for ch, n in names.items():
        if ch == ' ':
            continue
        m, PAD, TOP = raster(font, n)
        prof[ch] = profile(m, PAD, TOP)

    def band_top(a, b):
        ta = max(prof[a][0]); tb = max(prof[b][0])
        return min(ta, tb, CAP)

    def mean_gap(a, b, S, depth):
        La, Ra = prof[a]; Lb, Rb = prof[b]
        top = band_top(a, b)
        vals = []
        for y in range(BASE, int(top) + 1):
            if y in Ra and y in Lb:
                vals.append(min(S + Lb[y] - Ra[y], depth))
            else:
                vals.append(depth)
        return float(np.mean(vals))

    def nearest(a, b):
        # The advance at which the two letters would touch, over every row they share.
        La, Ra = prof[a]; Lb, Rb = prof[b]
        return max(Ra[y] - Lb[y] for y in Ra if y in Lb)

    def solve(a, b, target, depth, floor):
        lo, hi = -400.0, 1600.0
        for _ in range(60):
            mid = (lo + hi) / 2
            if mean_gap(a, b, mid, depth) < target:
                lo = mid
            else:
                hi = mid
        return int(round(max((lo + hi) / 2, nearest(a, b) + floor)))

    # The reference gap: the n beside itself at the font's own stem-to-stem
    # gap, held as a constant so a rerun on the fitted font reads the same.
    nn = STEM_GAP + max(prof['n'][1].values()) - min(prof['n'][0].values())
    T = mean_gap('n', 'n', nn, 10**6) * TIGHT
    D = T * DEPTH
    F = T * NEAREST

    hm = font['hmtx']

    letters = [ch for ch in WORD]
    for a, b in zip(letters, letters[1:]):
        if ' ' in (a, b):
            continue
        hm[names[a]] = (solve(a, b, T, D, F), font['glyf'][names[a]].xMin)
    # The word space: the s's own advance is a letter gap to its ink, the space
    # takes the rest of an optical word gap from the s to the W.
    s, w = names['s'], names['W']
    adv_s = max(prof['s'][1].values()) + int(round(T / 2))
    sw = solve('s', 'W', T * WORD_GAP, T * WORD_GAP * 1.6, T * WORD_GAP * 0.6)
    hm[s] = (adv_s, font['glyf'][s].xMin)
    hm[names[' ']] = (max(0, sw - adv_s), 0)
    # The g ends on its ink.
    g = names['g']
    hm[g] = (font['glyf'][g].xMax + OUTER, font['glyf'][g].xMin)
    for ch, n in names.items():
        if ch != ' ':
            adv = hm[n][0]
            hm[n] = (adv, font['glyf'][n].xMin)

    font['hhea'].advanceWidthMax = max(v[0] for v in hm.metrics.values())
    font['head'].recalcBBoxes = True
    font.flavor = 'woff2' if dst.endswith('.woff2') else None
    font.save(dst)

    report = []
    for a, b in zip(letters, letters[1:]):
        if ' ' in (a, b):
            continue
        report.append(f'{a}{b} {hm[names[a]][0]}')
    print('letter gap', round(T, 1), 'units; word space', hm[names[' ']][0], '|', ', '.join(report))


if __name__ == '__main__':
    src = sys.argv[1] if len(sys.argv) > 1 else DEFAULT
    dst = sys.argv[2] if len(sys.argv) > 2 else DEFAULT
    fit(src, dst)
