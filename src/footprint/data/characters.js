// The twelve carbon characters, Wrapped-style: three measured axes, read
// straight off the audit, place every year in exactly one cell.
//
//   Weight  (3): featherweight / middleweight / heavyweight, split at the
//                6.6 t global average and 16 t (about Australia's
//                national inventory emissions per capita, net of the land
//                sink: 16.3 t in DCCEEW's June 2026 inventory, the
//                Australian average in benchmarks.js).
//   Shape   (2): specialist (top wedge >= 40% of the total) / generalist.
//   Rhythm  (2): spiky (worst month >= 2x the average month) / steady.
//
// 3 x 2 x 2 = 12. The cell names the character; the dominant wedge flavours
// the reading but never changes it. An audit at or under the 2.5 t lifestyle
// budget also unlocks The Pacifist Run, whatever its cell.
//
// The names are pop-culture shapes of consumption, chosen so each column of
// the matrix reads as an escalating triplet: Rerun -> Season Ticket -> Grind
// (one thing, steadily), Side Quest -> Festival Season -> Crossover Event
// (everything, in bursts), Slice of Life -> Playlist -> Completionist
// (everything, steadily), with Speedrun / Cheat Day / World Tour up the
// one-thing-in-bursts column.
//
// Each character's hex is its token tone (lib/token.js): lime, indigo,
// berry or amber, the site's companions, so the name, the token and the
// share card agree.
//
// Emblems are dot stencils ('#' cells): one bold, filled silhouette per
// character (a lightning bolt, a doughnut, an aeroplane, a trophy) traced
// onto a 26-cell grid, so the carbon particles pack densely into a shape you
// can name at a glance while still reading as dots of carbon. The
// WebGL field morphs its particles into them; the same stencils draw the
// static badges and share cards, so the character looks identical
// everywhere.

import { BENCHMARKS } from './benchmarks';

const S = {
  // speedrun: a lightning bolt.
  'speedrun': [
    '...........###....',
    '...........###....',
    '..........####....',
    '.........####.....',
    '........#####.....',
    '.......#####......',
    '......######......',
    '......#####.......',
    '.....######.......',
    '....#######.......',
    '...###############',
    '..###############.',
    '..##############..',
    '.##############...',
    '##############....',
    '.......######.....',
    '.......######.....',
    '.......#####......',
    '.......####.......',
    '......####........',
    '......###.........',
    '......##..........',
    '.....##...........',
    '.....##...........',
    '.....#............',
  ],
  // rerun: a circular arrow, on repeat.
  'rerun': [
    '............##........',
    '..........######......',
    '......###########.....',
    '.....##############...',
    '....#################.',
    '...#################..',
    '..#######...#######...',
    '.######.....#####.....',
    '.#####......####......',
    '.#####......###.......',
    '#####.............###.',
    '#####............####.',
    '#####............#####',
    '#####............#####',
    '.####............####.',
    '.#####..........#####.',
    '.######........######.',
    '..######......######..',
    '..##################..',
    '...################...',
    '....##############....',
    '......##########......',
    '........######........',
  ],
  // side-quest: a flag, planted off the main road.
  'side-quest': [
    '###...............',
    '##################',
    '#################.',
    '#################.',
    '################..',
    '###############...',
    '##############....',
    '##############....',
    '###############...',
    '################..',
    '#################.',
    '##################',
    '##################',
    '###...............',
    '###...............',
    '###...............',
    '###...............',
    '###...............',
    '###...............',
    '###...............',
    '###...............',
    '###...............',
    '###...............',
    '###...............',
    '###...............',
  ],
  // slice-of-life: a pizza slice.
  'slice-of-life': [
    '........######........',
    '....##############....',
    '.####################.',
    '####.....####.....####',
    '.#...############...#.',
    '..##################..',
    '..##################..',
    '...################...',
    '...####...#########...',
    '....##....###..###....',
    '....##....###...##....',
    '.....##..####...#.....',
    '.....########..##.....',
    '......##########......',
    '......##########......',
    '.......###..###.......',
    '.......##...###.......',
    '........#...##........',
    '........##..##........',
    '.........####.........',
    '.........####.........',
    '..........##..........',
    '..........##..........',
  ],
  // cheat-day: a doughnut with a bite out of it.
  'cheat-day': [
    '.......######.........',
    '.....########.........',
    '....##########........',
    '...############.......',
    '..##############......',
    '.################.....',
    '.################.....',
    '###################...',
    '#########....#######..',
    '########......######..',
    '########......#######.',
    '########......########',
    '########......########',
    '#########....#########',
    '######################',
    '.####################.',
    '.####################.',
    '..##################..',
    '...################...',
    '....##############....',
    '.....############.....',
    '.......########.......',
  ],
  // season-ticket: a ticket stub.
  'season-ticket': [
    '########################',
    '#######.################',
    '#######.################',
    '########################',
    '#######.################',
    '.######.###############.',
    '..####################..',
    '..#####.##############..',
    '.######.###############.',
    '########################',
    '#######.################',
    '#######.################',
    '########################',
    '########################',
  ],
  // festival-season: a firework.
  'festival-season': [
    '.........##.........',
    '.........##.........',
    '..#......##......#..',
    '...##....##....##...',
    '...###..####..###...',
    '....############....',
    '.....##########.....',
    '.....##########.....',
    '....############....',
    '####################',
    '####################',
    '....############....',
    '.....##########.....',
    '.....##########.....',
    '....############....',
    '...###..####..###...',
    '...##....##....##...',
    '..#......##......#..',
    '.........##.........',
    '.........##.........',
  ],
  // playlist: two beamed notes.
  'playlist': [
    '.................###',
    '.............#######',
    '.........###########',
    '......##############',
    '......##############',
    '......########....##',
    '......####........##',
    '......###.........##',
    '......###.........##',
    '......###.........##',
    '......###.........##',
    '......###.........##',
    '......###.......####',
    '......###.....######',
    '......###....#######',
    '...##.###....#######',
    '.########...########',
    '#########....######.',
    '#######.......####..',
    '#######.............',
    '######..............',
    '.###................',
  ],
  // world-tour: an aeroplane.
  'world-tour': [
    '...........##...........',
    '..........####..........',
    '..........####..........',
    '..........####..........',
    '..........####..........',
    '..........####..........',
    '..........####..........',
    '..........####..........',
    '..........####..........',
    '.........######.........',
    '.......##########.......',
    '......############......',
    '....################....',
    '..####################..',
    '.######################.',
    '#######...####...#######',
    '####......####......####',
    '..........####..........',
    '..........####..........',
    '..........####..........',
    '..........####..........',
    '.........######.........',
    '........########........',
    '.......##########.......',
    '.......##......##.......',
  ],
  // grind: a cog.
  'grind': [
    '............##............',
    '...........####...........',
    '...........####...........',
    '.....#.....####.....#.....',
    '....####.########.####....',
    '...####################...',
    '....##################....',
    '....##################....',
    '.....################.....',
    '....#######....#######....',
    '....######......######....',
    '.########........########.',
    '#########........#########',
    '#########........#########',
    '.########........########.',
    '....######......######....',
    '....#######....#######....',
    '.....################.....',
    '....##################....',
    '....##################....',
    '...####################...',
    '....####.########.####....',
    '.....#.....####.....#.....',
    '...........####...........',
    '...........####...........',
    '............##............',
  ],
  // crossover-event: two linked rings.
  'crossover-event': [
    '.....######..######.....',
    '...##################...',
    '..####################..',
    '.#####...######...#####.',
    '#####....######....#####',
    '####....########....####',
    '###.....########.....###',
    '###.....###..###.....###',
    '###.....###..###.....###',
    '###.....########.....###',
    '####....########....####',
    '#####....######....#####',
    '.#####...######...#####.',
    '..####################..',
    '...##################...',
    '.....######..######.....',
  ],
  // completionist: a trophy.
  'completionist': [
    '....############....',
    '...##############...',
    '####################',
    '####################',
    '##.##############.##',
    '##.##############.##',
    '####################',
    '.##################.',
    '..################..',
    '....############....',
    '....############....',
    '.....##########.....',
    '......########......',
    '.......######.......',
    '........####........',
    '........####........',
    '........####........',
    '........####........',
    '........####........',
    '....############....',
    '....############....',
    '....############....',
    '....############....',
  ],
  // pacifist-run: a leaf, the rare result.
  'pacifist-run': [
    '...............######',
    '............#########',
    '.........############',
    '........#############',
    '.......##############',
    '.....################',
    '.....###############.',
    '....################.',
    '...#########..######.',
    '..#########..#######.',
    '..########..#######..',
    '.########..########..',
    '.#######..########...',
    '.######..#########...',
    '######..#########....',
    '#####..#########.....',
    '####..#########......',
    '###..#########.......',
    '##..#########........',
    '#..########..........',
    '#.#######............',
    '######...............',
  ],
};

// Axis thresholds. The benchmark lines are the published figures used
// everywhere on this page. HEAVY_T is an editorial round number at about
// Australia's national inventory emissions per capita, net of the land
// sink (16.3 t in DCCEEW's June 2026 inventory, the Australian average in
// benchmarks.js). It is not read from that benchmark, so a refresh of the
// average does not move a label. The share and
// spike cut-offs are stated editorial rules: they decide which label an
// audit gets, never any number.
export const BUDGET_T = BENCHMARKS.find((b) => b.id === 'budget2030').tco2e;
export const GLOBAL_T = BENCHMARKS.find((b) => b.id === 'global').tco2e;
export const HEAVY_T = 16;
export const SPECIALIST_SHARE = 0.4;
export const SPIKE_MULTIPLE = 2;

// The Pacifist Run: not a cell but an unlock, carried by any audit at or
// under the 2.5 t lifestyle budget on top of whatever character it
// classifies as.
export const BADGE = {
  id: 'pacifist-run', name: 'The Pacifist Run', hex: '#C1E043', stencil: S['pacifist-run'],
  tagline: 'Finished the year, harmed almost nothing.',
};

// The roster, one character per cell, ordered for the 3 x 4 matrix:
// weight rows (feather, middle, heavy) by temperament columns
// (specialist-spiky, specialist-steady, generalist-spiky, generalist-steady).
export const CHARACTERS = [
  {
    id: 'speedrun', name: 'The Speedrun', hex: '#C1E043', stencil: S['speedrun'],
    weight: 'feather', shape: 'specialist', rhythm: 'spiky',
    tagline: 'A small year, done in one go.',
    line: 'Under the world average, and most of it landed in one burst. Quick run, roll credits.',
  },
  {
    id: 'rerun', name: 'The Rerun', hex: '#C1E043', stencil: S['rerun'],
    weight: 'feather', shape: 'specialist', rhythm: 'steady',
    tagline: 'The same small habit, all year.',
    line: 'Nothing big and nothing new. One small thing on repeat, which is why the total stays low.',
  },
  {
    id: 'side-quest', name: 'The Side Quest', hex: '#8184F1', stencil: S['side-quest'],
    weight: 'feather', shape: 'generalist', rhythm: 'spiky',
    tagline: 'A light year with one detour.',
    line: 'A little of everything, plus one trip or splurge that took over for a while.',
  },
  {
    id: 'slice-of-life', name: 'The Slice of Life', hex: '#C1E043', stencil: S['slice-of-life'],
    weight: 'feather', shape: 'generalist', rhythm: 'steady',
    tagline: 'A bit of everything, not much of anything.',
    line: 'Nothing dramatic happened. It still adds up, just slowly.',
  },
  {
    id: 'cheat-day', name: 'The Cheat Day', hex: '#E85398', stencil: S['cheat-day'],
    weight: 'middle', shape: 'specialist', rhythm: 'spiky',
    tagline: 'Disciplined all week, undone in a day.',
    line: 'Most days barely register. A handful of big ones make up most of the total.',
  },
  {
    id: 'season-ticket', name: 'The Season Ticket', hex: '#F2B52E', stencil: S['season-ticket'],
    weight: 'middle', shape: 'specialist', rhythm: 'steady',
    tagline: 'Same seat, every week.',
    line: 'One habit does most of the work: the commute, the power bill, the weekly order. It adds up by turning up.',
  },
  {
    id: 'festival-season', name: 'The Festival Season', hex: '#E85398', stencil: S['festival-season'],
    weight: 'middle', shape: 'generalist', rhythm: 'spiky',
    tagline: 'Quiet, then one huge stretch.',
    line: 'An ordinary year that got loud for a few weeks.',
  },
  {
    id: 'playlist', name: 'The Playlist', hex: '#8184F1', stencil: S['playlist'],
    weight: 'middle', shape: 'generalist', rhythm: 'steady',
    tagline: 'A bit of everything, on shuffle.',
    line: 'No single category runs the show.',
  },
  {
    id: 'world-tour', name: 'The World Tour', hex: '#8184F1', stencil: S['world-tour'],
    weight: 'heavy', shape: 'specialist', rhythm: 'spiky',
    tagline: 'A big year, mostly in departure lounges.',
    line: 'One category, usually flights, carries a big total. The quiet weeks hardly count. The trips do.',
  },
  {
    id: 'grind', name: 'The Grind', hex: '#F2B52E', stencil: S['grind'],
    weight: 'heavy', shape: 'specialist', rhythm: 'steady',
    tagline: 'Big, steady, every week.',
    line: 'A big total built the slow way: the same category, week in, week out. It never spiked and it never stopped.',
  },
  {
    id: 'crossover-event', name: 'The Crossover Event', hex: '#E85398', stencil: S['crossover-event'],
    weight: 'heavy', shape: 'generalist', rhythm: 'spiky',
    tagline: 'Everything, all at once.',
    line: 'Heavy across the board, then a stretch where it all piled up together.',
  },
  {
    id: 'completionist', name: 'The Completionist', hex: '#F2B52E', stencil: S['completionist'],
    weight: 'heavy', shape: 'generalist', rhythm: 'steady',
    tagline: 'Maxed out in every category.',
    line: 'Every category high, all year. Nobody wants this one, and no single change fixes it.',
  },
];

// Matrix layout helpers for the twelve-up grid.
export const WEIGHT_ROWS = ['feather', 'middle', 'heavy'];
export const TEMPERAMENT_COLS = [
  { shape: 'specialist', rhythm: 'spiky' },
  { shape: 'specialist', rhythm: 'steady' },
  { shape: 'generalist', rhythm: 'spiky' },
  { shape: 'generalist', rhythm: 'steady' },
];

// The dominant wedge flavours the reading: one line naming it, one hint
// that is actually actionable for that wedge.
export const WEDGE_FLAVOUR = {
  flight: 'The category that decides it: the flights.',
  road: 'The category that decides it: the kilometres.',
  home: 'The category that decides it: the home energy.',
  diet: 'The category that decides it: the food.',
  freight: 'The category that decides it: the parcels.',
  goods: 'The category that decides it: the things you buy.',
  none: '',
};
export const WEDGE_HINT = {
  flight: 'One fewer long-haul return does more than everything else combined.',
  road: 'Share the ride, shift to transport, then an EV, in that order.',
  home: 'Electrify the lot, then put solar over the new load.',
  diet: 'A bit less of the heaviest meals. Nobody is taking your dinner.',
  freight: 'Sea shipping cuts the freight roughly ninety percent.',
  goods: 'Buy less and keep it longer. The lowest-carbon phone is the one you already own.',
  none: 'The biggest one or two categories decide most of the total.',
};

export const characterById = (id) => CHARACTERS.find((c) => c.id === id) || CHARACTERS[7];

const cellFor = (weight, shape, rhythm) =>
  CHARACTERS.find((c) => c.weight === weight && c.shape === shape && c.rhythm === rhythm);

// Classification. Reads the three axes off the aggregate and returns the
// matching cell plus the measured values, so the reveal can show the meters
// that produced the verdict rather than asserting it.
export function classifyCharacter(agg) {
  const total = agg.total || 0;

  // Nothing logged classifies as nothing: fall to the neutral cell with the
  // meters zeroed rather than crowning an empty audit.
  if (total <= 0.005) {
    return {
      ...characterById('playlist'),
      topShare: 0, topGroup: 'none', badge: false,
      flavour: '', hint: WEDGE_HINT.none,
      axes: {
        weight: { level: 'feather', total: 0 },
        shape: { level: 'generalist', topShare: 0, topGroup: 'none' },
        rhythm: { level: 'steady', spikeX: 0, worstT: 0 },
      },
    };
  }

  const share = (id) => (agg.byCategory[id] || 0) / total;
  const groups = [
    ['flight', share('flight')],
    ['road', share('road')],
    ['diet', share('diet')],
    ['freight', share('freight')],
    ['home', share('electricity') + share('gas') + share('other') + share('dwelling')],
    // The optional consumption basket, when it is switched on.
    ['goods', share('goods') + share('hotel')],
  ].sort((a, b) => b[1] - a[1]);
  const [topGroup, topShare] = groups[0];

  const weight = total <= GLOBAL_T ? 'feather' : total <= HEAVY_T ? 'middle' : 'heavy';
  const shape = topShare >= SPECIALIST_SHARE ? 'specialist' : 'generalist';

  // Rhythm: the worst month against the average month over the audit window.
  const monthCount = Math.max(1, (agg.months && agg.months.length) || 12);
  const meanMonth = total / monthCount;
  const worstT = (agg.worstMonth && agg.worstMonth.total) || 0;
  const spikeX = meanMonth > 0 ? worstT / meanMonth : 0;
  const rhythm = monthCount > 1 && spikeX >= SPIKE_MULTIPLE ? 'spiky' : 'steady';

  return {
    ...cellFor(weight, shape, rhythm),
    topShare: Math.round(topShare * 100),
    topGroup,
    badge: total <= BUDGET_T,
    flavour: WEDGE_FLAVOUR[topGroup] || WEDGE_FLAVOUR.none,
    hint: WEDGE_HINT[topGroup] || WEDGE_HINT.none,
    axes: {
      weight: { level: weight, total },
      shape: { level: shape, topShare, topGroup },
      rhythm: { level: rhythm, spikeX, worstT },
    },
  };
}
