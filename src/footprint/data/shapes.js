// Category shapes for the carbon field: when a visitor focuses a category on
// the total reveal, that category's dots gather into a recognisable
// silhouette instead of an abstract cluster. Each shape is a bold filled
// outline in a 0-100 box (y down), with optional cuts knocked out of it
// (windows, an eye, a parcel's tape), filled with dots on an even lattice by
// lib/halftone.js. Bold on purpose: a thin stroke vanishes between dots.
// Purely visual: nothing here touches a number.

const PLANE = {
  fill: [
    'M50 4 C55 4 57 10 57 18 L57 38 L95 60 L95 68 L57 57 L57 78 L69 87 L69 94 L50 89 L31 94 L31 87 L43 78 L43 57 L5 68 L5 60 L43 38 L43 18 C43 10 45 4 50 4 Z',
  ],
};

const BOLT = {
  fill: ['M60 3 L18 57 L46 57 L36 97 L82 39 L54 39 L66 3 Z'],
};

const FLAME = {
  fill: [
    'M50 3 C57 22 79 34 79 62 C79 83 66 97 50 97 C34 97 21 83 21 62 C21 48 29 39 36 30 C38 40 42 46 47 49 C44 32 44 18 50 3 Z',
  ],
  cut: ['M50 62 C56 70 60 75 60 82 C60 88 56 92 50 92 C44 92 40 88 40 82 C40 75 44 70 50 62 Z'],
};

const CAR = {
  fill: [
    'M5 70 L5 54 C5 48 9 46 15 45 L28 43 L39 28 C41 25 44 24 48 24 L68 24 C72 24 75 26 77 29 L87 43 C92 44 95 47 95 53 L95 70 Z',
    'M16 72 A11 11 0 1 0 38 72 A11 11 0 1 0 16 72 Z',
    'M62 72 A11 11 0 1 0 84 72 A11 11 0 1 0 62 72 Z',
  ],
  cut: [
    'M42 41 L49 31 L58 31 L58 41 Z',
    'M63 31 L71 31 L78 41 L63 41 Z',
  ],
};

const PARCEL = {
  fill: ['M6 14 L94 14 L94 32 L6 32 Z', 'M12 36 L88 36 L88 90 L12 90 Z'],
  cut: ['M44 14 L56 14 L56 32 L44 32 Z', 'M24 50 L50 50 L50 64 L24 64 Z'],
};

const BAG = {
  fill: [
    'M15 36 L85 36 L91 95 L9 95 Z',
    'M31 38 L31 26 C31 13 39 6 50 6 C61 6 69 13 69 26 L69 38 L60 38 L60 26 C60 18 56 15 50 15 C44 15 40 18 40 26 L40 38 Z',
  ],
};

const BED = {
  fill: [
    'M5 18 L15 18 L15 90 L5 90 Z',
    'M15 46 L95 46 L95 76 L15 76 Z',
    'M85 76 L95 76 L95 90 L85 90 Z',
    'M20 34 C20 29 23 28 27 28 L42 28 C46 28 48 30 48 34 L48 42 L20 42 Z',
  ],
};

// Diet wears the shape of the diet actually picked: a drumstick for the meat
// eaters, a fish for pescetarians, a leaf for the plant-based.
const DRUMSTICK = {
  fill: [
    'M16 24 C24 6 52 5 63 17 C74 29 68 49 55 58 C44 65 29 62 21 53 C11 43 11 33 16 24 Z',
    'M49 53 L58 44 L81 67 L72 76 Z',
    'M77 70 A8 8 0 1 0 93 70 A8 8 0 1 0 77 70 Z',
    'M66 82 A8 8 0 1 0 82 82 A8 8 0 1 0 66 82 Z',
  ],
};

const FISH = {
  fill: ['M6 50 C19 25 52 19 72 40 L92 22 L88 50 L92 78 L72 60 C52 81 19 75 6 50 Z'],
  cut: ['M21 45 A5 5 0 1 0 31 45 A5 5 0 1 0 21 45 Z'],
};

const LEAF = {
  fill: ['M92 6 C92 52 68 84 32 84 C26 84 21 83 18 81 L9 94 L4 90 L14 77 C9 62 13 40 34 25 C51 13 72 8 92 6 Z'],
  cut: ['M21 75 C41 55 61 33 84 13 L87 16 C64 37 44 59 24 78 Z'],
};

// Three bars through the centre, at 0, 60 and 120 degrees.
const bar = (deg) => {
  const a = (deg * Math.PI) / 180;
  const ux = Math.sin(a), uy = -Math.cos(a), px = -uy, py = ux;
  const L = 44, W = 8;
  const pt = (s, t) => (50 + ux * s + px * t).toFixed(2) + ' ' + (50 + uy * s + py * t).toFixed(2);
  return 'M' + pt(L, -W) + ' L' + pt(L, W) + ' L' + pt(-L, W) + ' L' + pt(-L, -W) + ' Z';
};
const ASTERISK = { fill: [bar(0), bar(60), bar(120)] };

const DIET_SHAPES = {
  highMeat: DRUMSTICK,
  medMeat: DRUMSTICK,
  lowMeat: DRUMSTICK,
  pescetarian: FISH,
  vegetarian: LEAF,
  vegan: LEAF,
};

// The shape map the total reveal hands the carbon field: one shape per
// category that can appear, with diet resolved from the audit's diet type.
export function categoryShapes(dietType) {
  return {
    electricity: BOLT,
    gas: FLAME,
    flight: PLANE,
    road: CAR,
    freight: PARCEL,
    diet: DIET_SHAPES[dietType] || LEAF,
    goods: BAG,
    hotel: BED,
    other: ASTERISK,
  };
}
