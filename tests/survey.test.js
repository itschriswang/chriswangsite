// The guided audit's arithmetic: which window it counts, how a move during
// the year is priced, and how a multi-city trip becomes sectors and nights.
// The worked example is built through the same function, so these also pin
// what the example claims.

import test from 'node:test';
import assert from 'node:assert/strict';

import { aggregate, projectPathway, periodLabel } from '../src/footprint/lib/engine';
import { ELECTRICITY, GAS, gasS3 } from '../src/footprint/data/factors';
import {
  DEFAULTS, buildProfileFromOnboarding, calendarPeriod, rollingPeriod, periodFor, forecastText,
  monthOptionsFor, moveSplit, flightLegs, flightNights, flightLabel,
} from '../src/footprint/lib/survey';
import { buildSeedProfile, SEED_ANSWERS, SEED_AS_AT } from '../src/footprint/data/seedProfile';
import { tripsOf } from '../src/footprint/lib/trips';
import { close } from './support/profiles';

const on = (y, m, d) => new Date(y, m - 1, d);

test('the calendar year is offered from October to March, and forecasts only what has not finished', () => {
  assert.equal(calendarPeriod(on(2026, 6, 15)), null);
  assert.equal(calendarPeriod(on(2026, 9, 30)), null);

  const dec = calendarPeriod(on(2026, 12, 1));
  assert.deepEqual([dec.label, dec.start, dec.end, dec.forecastFrom], ['2026', '2026-01-01', '2026-12-31', '2026-12-01']);
  assert.equal(forecastText(dec), 'Dec');
  assert.equal(forecastText(calendarPeriod(on(2026, 11, 20))), 'Nov and Dec');
  assert.equal(forecastText(calendarPeriod(on(2026, 10, 2)), true), 'October to December');

  // In January the year anyone means is the one just closed, with nothing left to forecast.
  const jan = calendarPeriod(on(2027, 1, 20));
  assert.equal(jan.label, '2026');
  assert.equal(jan.forecastFrom, undefined);
  assert.equal(forecastText(jan), '');
});

test('the rolling window is the last twelve complete months, and the fallback when the calendar year is not on offer', () => {
  const p = rollingPeriod(on(2026, 12, 1));
  assert.deepEqual([p.start, p.end], ['2025-12-01', '2026-11-30']);
  assert.equal(periodFor('calendar', on(2026, 6, 15)).kind, 'rolling');
  assert.equal(periodFor('rolling', on(2026, 12, 1)).kind, 'rolling');
  assert.equal(periodFor('calendar', on(2026, 12, 1)).kind, 'calendar');
});

test('a calendar year reads as its year, a July start as a financial year', () => {
  assert.equal(periodLabel('2026-01-01', '2026-12-31'), '2026');
  assert.equal(periodLabel('2025-07-01', '2026-06-30'), 'FY2026');
  assert.equal(periodLabel('2025-12-01', '2026-11-30'), 'Dec 2025 to Nov 2026');
});

test('the month picker marks the months still to come', () => {
  const opts = monthOptionsFor(calendarPeriod(on(2026, 11, 3)));
  assert.equal(opts.length, 12);
  assert.deepEqual(opts.filter((m) => m.upcoming).map((m) => m.key), ['2026-11', '2026-12']);
  assert.equal(opts[0].value, '2026-01-15');
});

const moved = {
  ...DEFAULTS, periodKind: 'calendar', state: 'VIC', householdSize: 1,
  moved: true, prevState: 'NSW', moveMonth: '2026-08', prevHouseholdSize: 2,
  kwhQuarter: 900, gasQuarter: 0, kwhQuarterPrev: 600, gasQuarterPrev: 3000,
};

test('a move prices each home on its own grid, for its own months, across its own household', () => {
  const today = on(2026, 12, 1);
  const split = moveSplit(moved, periodFor('calendar', today));
  assert.equal(split.prev.months.length, 7);
  assert.equal(split.cur.months.length, 5);
  assert.equal(split.prev.span, 'Jan to Jul');
  assert.equal(split.cur.span, 'Aug to Dec');

  const profile = buildProfileFromOnboarding(moved, { today });
  const elec = profile.entries.filter((e) => e.category === 'electricity');
  assert.equal(elec.length, 2);
  const prev = elec.find((e) => e.meta.state === 'NSW');
  const cur = elec.find((e) => e.meta.state === 'VIC');
  // 600 kWh a quarter for seven months, half of it mine, on the NSW grid.
  assert.equal(prev.meta.kwh, 1400);
  close(prev.tco2e, (1400 / 2) * (ELECTRICITY.NSW.s2 + ELECTRICITY.NSW.s3) / 1000, 1e-4);
  // 900 kWh a quarter for five months, all of it mine, on the Victorian grid.
  assert.equal(cur.meta.kwh, 1500);
  close(cur.tco2e, 1500 * (ELECTRICITY.VIC.s2 + ELECTRICITY.VIC.s3) / 1000, 1e-4);

  const gas = profile.entries.filter((e) => e.category === 'gas');
  assert.equal(gas.length, 1, 'no gas at the current home adds no line');
  close(gas[0].tco2e, (7000 / 2) * (GAS.s1_per_MJ + gasS3('NSW')) / 1000, 1e-4);

  // The monthly spread puts each home's energy in its own months.
  const agg = aggregate(profile);
  close(agg.byMonth['2026-03'].electricity, prev.tco2e / 7, 1e-9);
  close(agg.byMonth['2026-10'].electricity, cur.tco2e / 5, 1e-9);
  assert.equal(agg.byMonth['2026-10'].gas, undefined);
});

test('the pathway opens on the audited year when the year was lived on two grids', () => {
  const profile = buildProfileFromOnboarding(moved, { today: on(2026, 12, 1) });
  const agg = aggregate(profile);
  const pathway = projectPathway(profile, agg);
  close(pathway.bau[0], agg.total, 1e-3);
  assert.equal(pathway.yearPrefix, '');
  assert.equal(pathway.years[0], 2026);
});

test('a move outside the window, or switched off, is one home all year', () => {
  const today = on(2026, 12, 1);
  assert.equal(moveSplit({ ...moved, moved: false }, periodFor('calendar', today)), null);
  assert.equal(moveSplit({ ...moved, moveMonth: '2026-01' }, periodFor('calendar', today)), null);
  assert.equal(moveSplit({ ...moved, moveMonth: '2025-08' }, periodFor('calendar', today)), null);
  const profile = buildProfileFromOnboarding({ ...moved, moved: false }, { today });
  assert.equal(profile.entries.filter((e) => e.category === 'electricity').length, 4);
  assert.ok(profile.entries.every((e) => !e.meta.state));
});

const circuit = {
  from: 'SYD', to: 'ICN', ret: true, cabin: 'economy', month: '2026-01-15', pax: 1, nights: 4,
  stops: [{ code: 'HND', nights: 3 }, { code: 'PVG', nights: 2 }, { code: 'HND', nights: 0 }],
};

test('a multi-city card flies each hop once and comes home from the last city', () => {
  const legs = flightLegs(circuit);
  assert.deepEqual(legs.map((l) => l.from + '-' + l.to), ['SYD-HND', 'HND-PVG', 'PVG-HND', 'HND-ICN', 'ICN-SYD']);
  assert.ok(legs.every((l) => l.return === false));
  assert.equal(flightLabel(circuit), 'Sydney to Seoul via Tokyo, Shanghai return');
  assert.deepEqual(flightNights(circuit).map((s) => s.country + s.nights), ['JP3', 'CN2', 'KR4']);

  // One way with stops stops at the last city; a plain return stays one row.
  assert.equal(flightLegs({ ...circuit, ret: false }).length, 4);
  const plain = flightLegs({ from: 'SYD', to: 'SIN', ret: true, cabin: 'economy', pax: 1 });
  assert.equal(plain.length, 1);
  assert.equal(plain[0].return, true);
  // An unpicked stop is ignored, not priced as a flight to nowhere.
  assert.equal(flightLegs({ from: 'SYD', to: 'SIN', ret: true, stops: [{ code: '', nights: 0 }] }).length, 1);
});

test('a card is one trip however many sectors it has, and a trip still to come is marked planned', () => {
  const today = on(2026, 11, 3);
  const answers = {
    ...DEFAULTS, periodKind: 'calendar', kwhQuarter: 0, gasQuarter: 0,
    flights: [circuit, { from: 'MEL', to: 'SYD', ret: true, cabin: 'economy', month: '2026-12-15', pax: 1, nights: 0, stops: [] }],
  };
  const profile = buildProfileFromOnboarding(answers, { today });
  const trips = tripsOf(profile.entries);
  assert.equal(trips.length, 2);
  assert.equal(trips[0].legs.length, 5);
  assert.ok(trips[0].hotelT > 0);
  const dec = profile.entries.find((e) => e.category === 'flight' && e.date === '2026-12-15');
  assert.equal(dec.meta.planned, true);
  assert.ok(!profile.entries.find((e) => e.category === 'flight' && e.date === '2026-01-15').meta.planned);

  // A month carried over from another window is treated as undated, never dropped.
  const stale = buildProfileFromOnboarding({ ...answers, flights: [{ ...circuit, month: '2025-06-15' }] }, { today });
  const agg = aggregate(stale);
  assert.equal(stale.entries.filter((e) => e.category === 'flight').length, 5);
  assert.ok(agg.byCategory.flight > 0);
});

test('the worked example is the survey\'s own output for my answers', () => {
  const seed = buildSeedProfile();
  const built = buildProfileFromOnboarding(SEED_ANSWERS, { today: SEED_AS_AT, idPrefix: 'seed-' });
  assert.deepEqual(seed.entries, built.entries);
  assert.equal(seed.kind, 'example');
  assert.equal(seed.period.label, '2026');
  assert.equal(forecastText(seed.period), 'Dec');
  assert.ok(seed.entries.every((e) => e.quality === 'estimated'), 'survey answers are estimates, all of them');
  assert.deepEqual(aggregate(seed).forecastMonths, ['2026-12']);
  // The one flight in the forecast month is the one already booked.
  assert.equal(seed.entries.filter((e) => e.meta.planned).length, 1);
  const homes = seed.entries.filter((e) => e.category === 'electricity').map((e) => e.meta.state);
  assert.deepEqual(homes, ['NSW', 'VIC']);
});

test('the retired new-build home line is never produced, even from an old answer set', () => {
  const profile = buildProfileFromOnboarding({ ...DEFAULTS, homeNewBuild: true, homeAreaM2: 200 }, { today: on(2026, 12, 1) });
  assert.ok(!profile.entries.some((e) => e.category === 'dwelling'));
});
