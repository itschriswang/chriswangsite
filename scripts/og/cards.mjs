// Share-thumbnail specs, one per page. The generator (generate.mjs) renders
// each to public/<out> at 1200x630 using the shared routine in draw.js.
//
// Copy rules follow the site: Australian English, no em dashes, active voice,
// headlines do not end in a full stop. Lead the headline with what the page
// IS so the link preview markets it. Chips are what the tool covers, never
// personal numbers. A card carries nothing else: no eyebrow, support line,
// monogram or footer.
//
// Home (/) and Work (/work/) intentionally share the profile card
// (public/og-image.png, `kind: 'profile'`); they are about Chris, not a
// single tool, so that card carries only my name, my role and what I work on,
// on the same ground and mesh as the rest. Page headlines are set in
// IBM Plex Sans bold, like the site's titles; only my name is set in CW Chisel,
// my own lettering.

export const CARDS = [
  {
    out: 'og-image.png',
    kind: 'profile',
    name: 'Chris Wang',
    role: 'Senior Sustainability Advisor',
    chips: ['GHG reporting', 'Climate disclosure', 'Decarbonisation'],
    meshSeed: 20261202,
  },
  {
    // Year in Carbon wears the reveal's own look (see drawWrapped in draw.js).
    out: 'og-footprint.png',
    kind: 'wrapped',
    badge: '2026 Carbon Wrapped',
    headline: ["What's your", 'year in carbon?'],
    // The one card with a line under its headline (my call, December 2026):
    // it says what the page is for someone who has never heard of it.
    sub: 'Your flights, driving, power and food, added up in tonnes',
    chips: ['Flights', 'Transport', 'Energy', 'Food', 'Freight', 'Goods'],
    meshSeed: 20260722,
  },
  {
    out: 'og-fashion.png',
    headline: ["What's behind", 'the label?'],
    chips: ['Disclosure', 'Materials', 'Owners', 'Claims', 'Carbon'],
    meshSeed: 4210,
  },
  {
    out: 'og-grid.png',
    headline: ['Run it now,', 'or wait?'],
    chips: ['NSW', 'VIC', 'QLD', 'SA', 'TAS'],
    meshSeed: 5030,
  },
  {
    out: 'og-daily.png',
    headline: ['Two climate games,', 'fresh every day'],
    chips: ['Guess the Footprint', 'Greenwash or Not'],
    meshSeed: 7220,
  },
  {
    out: 'og-super.png',
    headline: ["Where's your", 'super invested?'],
    chips: ['Energy', 'Banks', 'Mining', 'Property', 'Tech'],
    meshSeed: 9010,
  },
  {
    out: 'og-progress.png',
    headline: ['Is Australia', 'on track?'],
    chips: ['Grid', 'EV sales', 'Capacity', 'Emissions', 'Target'],
    meshSeed: 3030,
  },
  {
    out: 'og-targets.png',
    headline: ['Fifty promises,', 'one ledger'],
    chips: ['Net zero', 'Interim targets', 'Reported', 'The gap'],
    meshSeed: 2050,
  },
];
