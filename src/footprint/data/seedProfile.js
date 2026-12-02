// Chris's audit, calendar 2026: the worked example.
//
// Built from survey answers, through the same function a visitor's own
// answers go through (buildProfileFromOnboarding in lib/survey.js), so the
// example shows exactly what the guided audit produces and nothing a visitor
// could not reproduce. The answers below are the ones I gave: rounded weekly
// and quarterly figures and a list of trips. No merchants, amounts,
// addresses or references ship here.
//
// The year was not finished when this was built. The audit is taken as at
// 1 December 2026, so December is flagged as forecast and carries the same
// weekly and quarterly rates as the months before it, plus the one flight
// already booked.
//
// Entries are priced by the engine at build time, so the example always
// reflects the current factor set.

import { DEFAULTS, buildProfileFromOnboarding } from '../lib/survey';

// The date the answers were given as at. Fixed, so the example does not
// change shape with the day it is viewed.
export const SEED_AS_AT = new Date(2026, 11, 1);

export const SEED_ANSWERS = {
  ...DEFAULTS,
  periodKind: 'calendar',
  country: 'AU',
  // Melbourne since August; Sydney before that. Each home is priced on its
  // own grid for the months lived there.
  state: 'VIC', householdSize: 2,
  moved: true, prevState: 'NSW', moveMonth: '2026-08', prevHouseholdSize: 2,
  dwelling: 'apartment', dwellingAnswered: true,
  dietType: 'medMeat', fuelType: 'petrol',
  gpChoice: 'no', greenpowerPct: 0,
  // Sydney apartment, off the bills: about 3.9 kWh a day of electricity, and
  // about 45 MJ a day of gas for hot water and the cooktop.
  energyPresetPrev: null, kwhQuarterPrev: 350, gasQuarterPrev: 4120,
  // Melbourne apartment, off the bills: about 3.9 kWh a day of electricity.
  // Hot water is centralised, gas-heated and billed in litres (about 130 a
  // day), entered here as gas at 0.49724 MJ a litre, the conversion factor
  // Victorian bulk hot water gas tariffs bill on.
  energyPreset: null, kwhQuarter: 360, gasQuarter: 6000,
  // No car of my own: one weekend's hire, about 230 km with five of us in it,
  // spread over the year (the survey's top occupancy answer is four or more).
  // Rideshare and fares as rough weekly spend. Trains in Sydney for the first
  // part of the year, then the bus about six times a week in Melbourne, which
  // averages out near $16 a week and an even mix.
  carKmWeek: 4, carOccupancy: 4, rideshareWeek: 20, ptWeek: 16, ptMix: 'mixed',
  flights: [
    // January through North Asia: one trip, out through Seoul to Tokyo,
    // across to Xiamen, and home through Tokyo and Seoul.
    {
      from: 'SYD', to: 'ICN', ret: true, cabin: 'economy', month: '2026-01-15', pax: 1, nights: 3,
      stops: [{ code: 'ICN', nights: 0 }, { code: 'HND', nights: 7 }, { code: 'XMN', nights: 0 }, { code: 'HND', nights: 0 }],
    },
    // The Philippines in February: Manila, Cebu and Palawan.
    {
      from: 'SYD', to: 'MNL', ret: true, cabin: 'economy', month: '2026-02-15', pax: 1, nights: 1,
      stops: [{ code: 'MNL', nights: 0 }, { code: 'CEB', nights: 2 }, { code: 'PPS', nights: 4 }],
    },
    { from: 'SYD', to: 'SIN', ret: true, cabin: 'economy', month: '2026-04-15', pax: 1, nights: 4, stops: [] },
    // Domestic: Melbourne and Adelaide from Sydney, the move south at the end
    // of July, then Sydney from Melbourne.
    { from: 'SYD', to: 'MEL', ret: true, cabin: 'economy', month: '2026-04-15', pax: 1, nights: 2, stops: [] },
    { from: 'SYD', to: 'ADL', ret: true, cabin: 'economy', month: '2026-06-15', pax: 1, nights: 0, stops: [] },
    { from: 'SYD', to: 'MEL', ret: true, cabin: 'economy', month: '2026-07-15', pax: 1, nights: 0, stops: [] },
    { from: 'SYD', to: 'MEL', ret: false, cabin: 'economy', month: '2026-07-15', pax: 1, nights: 0, stops: [] },
    { from: 'MEL', to: 'SYD', ret: true, cabin: 'economy', month: '2026-09-15', pax: 1, nights: 0, stops: [] },
    { from: 'MEL', to: 'SYD', ret: true, cabin: 'economy', month: '2026-11-15', pax: 1, nights: 0, stops: [] },
    // Booked for December; the flight back is in January, so next year's.
    { from: 'MEL', to: 'SYD', ret: false, cabin: 'economy', month: '2026-12-15', pax: 1, nights: 0, stops: [] },
  ],
  hotelNightsOther: 0,
  parcelsMonth: 3, intlOrdersMonth: 2,
  // The optional detail as anyone would answer it: clothing from the survey's
  // own 'A big year' starting counts, and rough round monthly figures for the
  // rest. Not my bank records: those stay out of the public example.
  clothingMode: 'items',
  clothingItems: { tops: 12, jumpers: 4, trousers: 6, dresses: 5, coats: 2, shoes: 5 },
  electronicsMonth: 90, entertainmentMonth: 120, healthMonth: 60, otherGoodsMonth: 180,
};

export function buildSeedProfile() {
  const built = buildProfileFromOnboarding(SEED_ANSWERS, { today: SEED_AS_AT, idPrefix: 'seed-' });
  return {
    ...built,
    kind: 'example',
    settings: { ...built.settings, name: 'Chris' },
    plan: {
      enabled: ['sea-not-air', 'diet-low', 'uber-to-pt'],
      note: 'The changes I have committed to. The flight ones are still off, and the gap between my line and the benchmark is that decision.',
    },
  };
}

export const SEED_SETTINGS = buildSeedProfile().settings;
export const SEED_PERIOD = buildSeedProfile().period;
