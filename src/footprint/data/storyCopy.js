// Editorial copy for the reveal story, the guided audit and the share cards.
// Words live here, not in components. Australian English, no em dashes,
// Chris's voice. Most strings come in two voices: 'example' narrates my
// 2026 worked example, 'own' narrates the visitor's audit back to them.

// The reveal is a parody of a year-end music recap, on purpose: one idea per
// screen, a big number, a short line, and a share button on the screens worth
// posting. It is also less gripping than anyone's own listening history, so
// every screen earns its place or goes: the supporting detail lives in the
// dashboard and on the method page, not here.
export const CHROME = {
  skip: 'Skip to the dashboard',
  progressLabel: 'Story progress',
  next: 'Next',
  share: 'Share this story',
  // The persistent way into the audit while the worked example plays.
  floatCta: 'Calculate your own',
};

// Chapter order for the progress bar. Moments that do not apply to the audit
// on screen (no guess on the example, no worst month, no American grid) are
// left out of the bar rather than shown as gaps.
// Beside the year wherever it is named (the cover, every share card) when
// the year was not over as the audit was built. Says the year includes an
// estimate for those months, so nobody reads the figure as that month alone.
export const FORECAST_NOTE = 'includes a {months} estimate';

export const CHAPTERS = [
  { id: 'st-cover', label: 'Open' },
  { id: 'st-year', label: 'The year' },
  { id: 'st-lockin', label: 'Your guess' },
  { id: 'st-total', label: 'The number' },
  { id: 'st-bench', label: 'In context' },
  { id: 'st-equiv', label: 'In real things' },
  { id: 'st-trips', label: 'Trips' },
  { id: 'st-top', label: 'Top sources' },
  { id: 'st-grid', label: 'Your grid' },
  { id: 'st-months', label: 'Worst month' },
  { id: 'st-character', label: 'Your status' },
  { id: 'st-needle', label: 'Cut it down' },
  { id: 'st-outro', label: 'Share' },
];

export const COVER = {
  // The tongue-in-cheek wrapper on the whole thing.
  brand: '{fy} Carbon Wrapped',
  h1: { example: 'Buckle up', own: 'Buckle up' },
  sub: {
    example: 'I help companies count their carbon. Here\'s mine.',
    own: 'Your year in carbon, from the answers you gave.',
  },
  start: 'Calculate your own',
  // The front door for anyone without an audit yet: their own year first,
  // mine only if they ask for it.
  gate: {
    h1: 'Your year in carbon',
    sub: 'Answer a few questions about your flights, driving, power and food, and get your year back in tonnes, Wrapped style. About three minutes. Your answers stay in your browser.',
    start: 'Start your audit',
    example: 'Or see mine first',
  },
  // The field behind the words, explained. {kg} is what one dot really
  // weighs on this screen: the field caps its dot count, so a heavy year on
  // a phone runs above the nominal 10 kg a dot.
  startNote: 'Every dot is {kg} kg of carbon',
};

export const YEAR = {
  headline: { example: 'It was a big year. I kept a tally.', own: 'It was a big year. We kept a tally.' },
  // Physical tallies, not a row count: how many ledger lines a year becomes
  // is an artifact of billing, so the moment leads with quantities that mean
  // something on their own. Labels keyed by tally id; only non-zero tallies
  // render, and the first one takes the big slot.
  tallies: {
    kmFlown: 'km flown',
    planet: 'That is {x} times around the planet.',
    kmGround: 'km on the ground',
    kwh: 'kWh through the meter',
    parcels: 'parcels delivered',
    nights: 'hotel nights',
    mealDays: 'days of meals',
  },
  tickerAria: 'A stream of the individual items behind this year.',
};

// The bearings on the guess slider. The visitor's own reveal adds a fourth:
// my year, on this calculator, read live from the worked example.
export const GUESS = {
  refs: [
    { id: 'peer', label: 'Chris\'s year', ownOnly: true },
  ],
};

// The lock-in: own voice only, right before the number. Prediction error is
// the single most memorable stat a reveal can produce, so the visitor calls
// their year before it lands. Locked means locked.
export const LOCKIN = {
  headline: 'Call it before it lands',
  sub: 'How many tonnes was your year? A few reference points are marked on the scale.',
  sliderLabel: 'Your guess, in tonnes',
  marks: {
    budget: 'Safe share',
    global: 'World',
    peer: 'Chris',
    // The home mark reads the country off the benchmark data.
    home: { AU: 'Australia', NZ: 'NZ', US: 'US' },
  },
  marksAria: 'Marked on the scale: {list}.',
  unit: 't',
  lock: 'Lock it in',
  locked: 'Locked at {g} t.',
  // A returning visitor sees how last year's guess went before making this
  // year's. Read from the closed year, which keeps its guess.
  lastYear: 'Last year you guessed {g} t and landed at {t} t.',
  skip: 'Just show me',
  cta: 'Reveal it',
};

export const TOTAL = {
  chipsLabel: 'Tap a category to watch it take shape',
  chipsHint: 'Tap a category to watch it take shape.',
  kicker: { example: 'My {fy} in carbon', own: 'Your {fy} in carbon' },
  unit: 'tonnes CO₂-e',
  // One instant everyday anchor beside the number, so the unit means
  // something in the same breath it is read. "Equivalent to", so it never
  // reads as trips actually taken.
  anchor: 'Equivalent to about {n} {unit}.',
  // The plain verdict the number needs: over or inside the 2.5 t a year a
  // person can emit if warming is held near 1.5°C. The bench screen gives
  // the ratio, so this line carries no figure of its own.
  verdict: {
    over: 'Over the 2.5 t climate-safe share for one person.',
    within: 'Inside the 2.5 t climate-safe share for one person.',
  },
  // The unit, explained once, in a line: what CO₂-e is, and that it is the
  // unit everyone reports in, so the visitor meets it rather than a home-made
  // stand-in.
  eNote: 'CO₂-e is the global standard: every greenhouse gas, counted as carbon dioxide.',
  // The guess, settled. Shown only when a guess was locked in; "close" is
  // within ten percent either way. The verdict line above already says where
  // the year sits against 2.5 t, so these only settle the guess.
  guess: {
    under: 'You guessed {g} t. It ran {d} t bigger than that.',
    over: 'You guessed {g} t. It came in {d} t lighter than that.',
    close: 'You guessed {g} t. Within {pct}%. Not bad at all.',
  },
};

// The total re-counted in everyday things. Tangible, controllable units only:
// nothing a person cannot order or switch off themselves. Factors and
// assumptions live in data/equivalences.js and on the method page.
export const EQUIV_ST = {
  kicker: 'Put another way, that is',
  chipsLabel: 'Count the year in a different unit',
  // {n} pre-formatted.
  cadence: {
    day: 'About {n} a day, every day.',
    week: 'About {n} a week, every week.',
    year: 'Across the whole year.',
  },
};

// Decisions, not days. For anyone who flies, a handful of bookings usually
// decides most of the year. Numbers come from lib/decisions.js. Hotel nights
// and taxis abroad count with the trips.
export const TRIPS_ST = {
  headline: {
    example: '{n} {trips} made {pct}% of my year',
    own: '{n} {trips} made {pct}% of your year',
  },
  tripWord: ['trip', 'trips'],
  sub: {
    example: 'Flights, hotels and taxis abroad: {trip} t. Everything else in the year: {rest} t.',
    own: 'Flights, hotels and taxis abroad: {trip} t. Everything else in the year: {rest} t.',
  },
  bar: { trips: 'Trips', rest: 'Everything else' },
  barAria: 'Trips {trip} tonnes, everything else {rest} tonnes.',
};

// The top sources as a pack of trading cards: one card per category, the
// biggest first. Tap the card to flip to the next one.
export const TOP_ST = {
  headline: { example: 'My top sources', own: 'Your top sources' },
  pack: 'Trading card pack',
  // The edge strip on every card.
  strip: '{fy} Carbon Wrapped',
  rank: 'No. {n} source',
  stats: { t: 'Tonnes', pct: 'Of the year' },
  hint: 'Tap the card to flip',
  flip: 'Show the next card',
  listLabel: 'Every source, biggest first',
};

// Playful one-liners per category, used on story bars and share cards.
export const CATEGORY_QUIPS = {
  flight: { example: 'The flights. Almost always the flights.', own: 'The flights. It is almost always the flights.' },
  diet: { example: 'Dinner, added up over a year.', own: 'Dinner, added up over a year.' },
  freight: { example: 'Every parcel to the door.', own: 'Every parcel to the door.' },
  electricity: { example: 'The power bill.', own: 'The power bill.' },
  gas: { example: 'Hot water and the cooktop.', own: 'Hot water and the cooktop.' },
  road: { example: 'Trains, buses and Ubers.', own: 'Cars, buses and trains.' },
  other: { example: 'Everything else.', own: 'Everything else.' },
  goods: { example: 'All the stuff I bought.', own: 'All the stuff you bought.' },
  hotel: { example: 'Nights away from home.', own: 'Nights away from home.' },
  dwelling: { example: 'The carbon poured into the walls.', own: 'The carbon poured into your walls.' },
};

export const MONTHS_ST = {
  kicker: { example: 'My heaviest month', own: 'Your heaviest month' },
  line: {
    example: '{t} t in one month, almost all of it flights.',
    own: '{t} t in one month. Bills spread out evenly; big trips spike.',
  },
  chartAria: 'One small bar per month; the worst month, {name} at {t} tonnes, is highlighted.',
};

export const BENCH_ST = {
  // The big figure leads: "58%" or "6.2×" of the climate-safe share, the one
  // comparison that says whether the year is a problem.
  lead: {
    under: 'of a climate-safe share',
    over: 'a climate-safe share',
  },
  // What the share is, in one plain line.
  shareLine: 'A climate-safe share is 2.5 t a person a year by 2030. If everyone lived on that, warming could stay near 1.5°C.',
  rows: {
    you: { example: 'Me', own: 'You' },
    // The home-country row's label comes from the benchmark data itself
    // (Australian, American or New Zealand average), set where the bench
    // rows are built in Story.jsx.
    global: 'World average',
    budget: 'Climate-safe share',
  },
  // Personal overshoot day: the date the 2.5 t share ran out at this pace.
  overshoot: {
    line: {
      example: 'At my pace, I had used up a whole year\'s share by {date}.',
      own: 'At your pace, you had used up a whole year\'s share by {date}.',
    },
    within: {
      example: 'I stayed inside the share all year.',
      own: 'You stayed inside the share all year. Hardly anyone does.',
    },
  },
  // Why someone can sit under the national average and still be well over
  // the share: the averages are a whole economy divided by its people.
  note: 'National and world averages spread a whole economy, industry and farming included, across its people, so most people land under them.',
};

// The grid swap. United States audits only, and only when the swing is worth a
// screen of its own: the American grid runs about 38 times from the lightest
// state to the heaviest, which makes the wire into the house one of the
// largest numbers in the year and the only one nobody chose. Australian and
// New Zealand audits never reach it, so their chapter count is unchanged.
export const GRID_ST = {
  tag: 'Where you plug in',
  headline: 'Same year, different grid',
  sub: 'Each row is your year exactly as you logged it. Only the power stations at the other end of your wire change.',
  rows: {
    clean: 'On {name}\u2019s grid',
    here: 'Where you live, {name}',
    dirty: 'On {name}\u2019s grid',
  },
  scaleLabel: 'Every state grid, lightest to heaviest',
  scaleAria: 'State electricity factors run from {clean} at {cleanV} to {dirty} at {dirtyV} kilograms of CO\u2082-e per kilowatt-hour. Your grid, {here}, sits at {hereV}.',
  yours: 'Yours',
  punchUnit: '\u00d7',
  punch: 'between the lightest state grid and the heaviest',
  swing: {
    line: 'Moving between those two states and changing nothing else moves your year by {swing}\u00a0t.',
  },
  note: 'Your electricity is re-priced on each state\u2019s own factor from the EPA eGRID2023 workbook, and every other line in the year stays as you logged it. A certified renewable plan, if you have one, nets off the same way it does above.',
};

export const NEEDLE = {
  // The other half of the public-transport factor split: a bus runs about four
  // times a train per passenger-kilometre, so which one a fare buys is worth
  // saying out loud. Priced from the visitor's own kilometres, and shown only
  // when they logged some.
  modeSwap: {
    kicker: 'Bus or train',
    bus: {
      example: 'My {km}\u00a0km on the bus cost {asIs}\u00a0t. The same kilometres by train would have cost {swapped}\u00a0t.',
      own: 'Your {km}\u00a0km on the bus cost {asIs}\u00a0t. The same kilometres by train would cost {swapped}\u00a0t.',
    },
    rail: {
      example: 'My {km}\u00a0km by train cost {asIs}\u00a0t. The same kilometres on the bus would have cost {swapped}\u00a0t.',
      own: 'Your {km}\u00a0km by train cost {asIs}\u00a0t. The same kilometres on the bus would cost {swapped}\u00a0t.',
    },
    tail: 'A bus carries about {x} times the carbon of a train per passenger-kilometre.',
  },
  headline: 'How I could have cut it',
  headlineOwn: 'How to cut yours',
  sub: {
    example: 'Tap to switch them on.',
    own: 'Tap to switch them on.',
  },
  // The closing line on the "Biggest cuts" share card.
  punch: 'Ranked by how much of the year each one cuts.',
  ofYear: 'of the year',
  perYear: 't / yr',
  // The live readout under the cards: the year re-priced with the switched-on
  // changes applied in the pathway's sequence, so overlapping levers compose
  // instead of double counting.
  live: {
    label: { example: 'My year, rebuilt', own: 'Your year, rebuilt' },
    none: 'Tap a card and watch the number fall.',
    cut: '{cut} t off · down {pct}%',
    note: 'Some of these overlap, so switching on more than one never double counts.',
    benchTick: '2.5 t safe share',
    on: 'On',
    off: 'Off',
  },
  cta: 'Plan more cuts',
};

export const OUTRO = {
  headline: 'Whew, what a year',
  sub: {
    example: 'Yours takes about three minutes.',
    own: 'Share your cards, or see what would bring it down.',
  },
  galleryLabel: 'Shareable cards',
  explore: 'See the detail',
  start: 'Calculate your own',
  // The front door for anyone without an audit yet: their own year first,
  // mine only if they ask for it.
  gate: {
    h1: 'Your year in carbon',
    sub: 'Answer a few questions about your flights, driving, power and food, and get your year back in tonnes, Wrapped style. About three minutes. Your answers stay in your browser.',
    start: 'Start your audit',
    example: 'Or see mine first',
  },
  again: 'Watch it again',
  // Worked example only: the bridge for the reader who came for the
  // professional work rather than their own number.
  bridge: {
    line: 'Under the fun, it is built the way I build a company\'s carbon inventory.',
    cta: 'See my work samples',
  },
};

export const SHARE_ST = {
  button: 'Share this card',
  copyLink: 'Copy link',
  copyLinkDone: 'Link copied',
  // The share sheet: pick a size, preview it, then share or save.
  sheet: {
    title: 'Share this',
    sub: 'Nothing leaves your device until you share it.',
    previewAlt: 'Preview of the share image',
    rendering: 'Drawing your card…',
    share: 'Share',
    shareHint: 'Opens your phone\'s share menu.',
    save: 'Save image',
    saveHint: 'Saves the PNG, ready to post yourself.',
    saved: 'Saved to your device.',
    shared: 'Shared.',
    close: 'Close',
    formatLabel: 'Format',
    formats: {
      story: 'Instagram story',
      post: 'Square post',
      linkedin: 'LinkedIn',
    },
    formatNote: {
      story: '9:16 · Instagram or TikTok stories',
      post: '4:5 · Instagram, Facebook or a message',
      linkedin: 'Landscape banner sized for the LinkedIn feed',
    },
  },
  // The spread: up to three cards dealt beside a headline, the total on top, as one
  // 4:3 image for LinkedIn or anywhere a single post works better.
  spread: {
    open: 'Make a landscape post',
    title: 'Make a landscape post',
    sub: 'Pick up to three cards. Each goes on a phone, your total on top. Sized for LinkedIn.',
    pickLabel: 'Cards to include',
    limit: 'Three at most. Take one out to add another.',
    previewAlt: 'Preview of the landscape post',
    note: '1200 × 900 · LinkedIn and X',
    // Under the headline: what the tool is, and where to find it, in the
    // sharer's voice like the headline.
    line: 'My flights, driving, power and food, added up in tonnes.',
    cta: 'I worked out mine at',
    tag: '{fy} Carbon Wrapped',
    pickLabelHead: 'Headline',
    // The headline on the image, picked by the visitor from the ones true
    // for their year (lib/spreadCopy.js); a new post opens on one at random.
    // `when` names the fact a headline needs; one without fits any year.
    // {my} is "My" or "Sam's", so a named visitor's post carries their name.
    // Written in the sharer's voice: the post is theirs.
    headlines: [
      { text: ['{my} carbon footprint,', 'wrapped'] },
      { text: ['{my} {fy},', 'in tonnes'] },
      { text: ['{t} tonnes.', 'That was my year.'] },
      { text: ['The receipts', 'are in'] },
      { text: ['{my} year in', 'carbon, itemised'] },
      { text: ['Carbon status:', '{status}'], when: 'status' },
      { text: ['Mostly', '{topLower}'], when: 'top' },
      { text: ['{tripN} {tripWord}.', '{tripPct}% of my year.'], when: 'trips' },
    ],
  },
  // Card footers and titles by moment.
  site: 'itschriswang.com/year-in-carbon',
  // What rides beside the card file through the native share sheet: a human
  // sentence and the canonical page link.
  shareText: 'My year in carbon. Work out yours:',
  shareUrl: 'https://itschriswang.com/year-in-carbon/',
  method: 'Home energy, travel, freight and diet · published factors, no offsets',
  // The kicker on each card, in the sharer's voice (the card is theirs).
  // {fy} is the year.
  cards: {
    total: { example: 'My {fy} in carbon', own: 'My {fy} in carbon' },
    hotspot: { example: 'My biggest source', own: 'My biggest source' },
    bench: { example: 'How my year compares', own: 'How my year compares' },
    needle: { example: 'What would cut it most', own: 'What would cut it most' },
    character: { example: 'My carbon status', own: 'My carbon status' },
  },
};

// The playful verdict, in the slot a music recap gives its "sound status".
// How it is worked out lives on the method page.
export const CHARACTER_ST = {
  kicker: { example: 'My carbon status', own: 'Your carbon status' },
  badge: {
    kicker: 'Rare result',
    note: 'Inside the 2.5 t climate-safe share.',
  },
  // The verdict's bridge to action. {label} is the biggest category.
  hook: {
    example: 'Want it lower? Start with {label}.',
    own: 'Want it lower? Start with {label}.',
  },
};

export const OB = {
  title: 'Your year in carbon',
  intro: 'About three minutes. Rough answers are fine. If your power and gas bills are handy, the numbers on them make it sharper.',
  // Neutral, spoiler-free footer line. The running total is deliberately not
  // shown: seeing it here would spoil the reveal that follows.
  keepForReveal: 'The total waits for the reveal',
  stepOf: 'Step {n} of {total}',
  // Gentle per-step confirmations, no tonnes: progress, never a total.
  progress: {
    you: 'Basics set',
    energy: 'Home energy added',
    travel: 'Getting-around added',
    flights: { none: 'No flights yet', some: '{n} flight{s} added' },
    food: 'Food and parcels added',
    advanced: 'Optional detail (skip any time)',
  },
  stepLabels: ['You', 'Trips', 'Getting around', 'Home energy', 'Food & parcels', 'More detail'],
  // One playful, sourced fact per step: about the world, never about the
  // visitor's own numbers, so the reveal keeps its punch. Figures match the
  // factor set this calculator prices from. The first two steps carry a
  // home-country fact (the place and energy steps are where country lands),
  // the rest are shared.
  factKicker: 'While you are here',
  factsByCountry: (() => {
    const rideshare = {
      text: 'Per kilometre, rideshare carries about six and a half times the carbon of the train.',
      src: 'NGA 2026 and DESNZ / DEFRA 2026 factors',
    };
    const diet = {
      text: 'The gap between a high-meat year and a vegan year is about 1.6 tonnes, roughly 8,000 km of petrol driving.',
      src: 'Scarborough et al. 2014',
    };
    const spend = {
      text: 'Every $100 a month of general spending adds roughly 0.12 tonnes a year.',
      src: 'US EPA supply-chain factors',
    };
    // Step order: you, trips, travel, energy, food, detail. The country
    // facts ride on the steps where country and energy actually land.
    const build = (you, energy, flight) => [you, flight, rideshare, energy, diet, spend];
    return {
      AU: build(
        { text: 'On the government\'s own count, Australia emits about 16 tonnes of CO₂-e a person each year, with every industry and the land sector in it.', src: 'DCCEEW National Greenhouse Gas Inventory, June 2026' },
        { text: 'The same home reads very differently by state: Tasmania\'s grid factor is under a third of Victoria\'s.', src: 'DCCEEW NGA Factors 2026' },
        { text: 'One Sydney to London economy return is about 4 tonnes with the high-altitude effect counted: more than a year of electricity for most whole households.', src: 'DESNZ / DEFRA 2026 factors' },
      ),
      NZ: build(
        { text: 'The average New Zealander sits near 15 tonnes of CO₂-e a year, more than twice the world average, and much of it is agricultural methane.', src: 'EDGAR / JRC 2025' },
        { text: 'New Zealand\'s grid is about 85% renewable: a kilowatt-hour there carries about a tenth of the carbon of the same kilowatt-hour in Sydney.', src: 'MfE Measuring Emissions Catalogue 2026' },
        { text: 'One Auckland to London economy return is about 4.6 tonnes with the high-altitude effect counted: several years of electricity for a typical New Zealand home.', src: 'DESNZ / DEFRA 2026 factors' },
      ),
      US: build(
        { text: 'The average American sits near 17 tonnes of CO₂-e a year, more than two and a half times the world average.', src: 'EDGAR / JRC 2025' },
        { text: 'The US grid averages about 0.37 kg of CO₂-e per kilowatt-hour, but state grids run from a small fraction of that to well over double.', src: 'US EIA and EPA eGRID' },
        { text: 'One New York to London economy return is about 1.4 tonnes with the high-altitude effect counted: a few months of driving in a typical American car.', src: 'DESNZ / DEFRA 2026 factors' },
      ),
    };
  })(),
  // Each screen's colour wash: the survey wears the reveal's look, a new
  // colour for every step. Keys are the full audit's step numbers in the
  // order they are asked (you, trips, getting around, home energy, food,
  // detail), plus the path chooser, the quick estimate and the last screen.
  // No line above the question: the step's title is the heading.
  screens: {
    chooser: { tone: 'mix' },
    express: { tone: 'lime' },
    0: { tone: 'lime' },
    1: { tone: 'indigo' },
    2: { tone: 'berry' },
    3: { tone: 'amber' },
    4: { tone: 'lime' },
    5: { tone: 'indigo' },
    done: { tone: 'mix' },
  },
  // The corner swarm that thickens as answers land: felt mass, never a number.
  swarmLabel: 'Your year, gathering',
  done: {
    title: 'That\'s everything',
    sub: 'The reveal takes about a minute. Skip it and everything is still in the detail below.',
    ready: 'Nothing left to fill in.',
    watch: 'Watch your reveal',
    skip: 'Straight to the detail',
  },
};

export const DASH_EXTRA = {
  compare: {
    vsExample: "Overlay Chris's 2026",
    vsOwn: 'Overlay your year',
    note: 'Priced on the same boundary and factors. Diamonds mark the overlaid year.',
    overlaid: 'Overlaid: {label}, {t} t total.',
  },
  replayChip: 'Watch the reveal again',
  characterLabel: 'Result',
};

// Strings drawn onto the canvas share cards.
export const CARD_TEXT = {
  tonnes: 'tonnes CO₂-e',
  ofYear: '% of the year',
  benchNote: 'National averages count whole economies, so they take in more than this calculator does.',
};

// Counts in a headline read as words up to twelve ("Five trips"), numerals
// after that.
const NUM_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
export const countWord = (n, capital = false) => {
  const w = n >= 0 && n < NUM_WORDS.length ? NUM_WORDS[n] : String(n);
  return capital ? w.charAt(0).toUpperCase() + w.slice(1) : w;
};

// Small helpers shared by story components.
export const fill = (tpl, vals) => tpl.replace(/\{(\w+)\}/g, (_, k) => String(vals[k] ?? ''));
