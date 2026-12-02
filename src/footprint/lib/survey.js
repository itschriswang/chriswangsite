// The guided audit's arithmetic: survey answers in, a priced profile out.
// Kept out of Onboarding.jsx so the tests can reach it (Node cannot parse
// JSX), and so the worked example can be built from the same answers a
// visitor gives, through the same function.
//
// Pure functions, no DOM.

import {
  COUNTRIES, ELECTRICITY, DIET_TYPES, GOODS,
  airportByCode, greatCircleKm, flightBandForKm, HOME_AIRPORT, ROUGH_FLIGHT_KM,
  PT_FARE_CAPS,
} from '../data/factors';
import { CONVERSIONS } from '../data/vendorMap';
import { priceEntry, monthsBetween, periodLabel } from './engine';

// An overseas order that arrives by air: the mass and distance the survey
// prices each one at, on the long-haul air-freight factor with RF. Stated on
// the method page, which derives its per-order figure from these two, and
// likely on the high side, since many small overseas parcels weigh well under
// 3 kg. No source in this repository fixes a typical parcel mass, so the
// assumption is kept and stated rather than swapped for an unsourced one.
export const INTL_ORDER = { kg: 3, km: 8000 };

// Local-date formatter. toISOString converts to UTC, which in Australian
// timezones lands on the previous calendar day and stretched the reporting
// window to thirteen months; format from local components instead.
export const localIso = (d) =>
  d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthShort = (key) => MONTH_SHORT[Number(key.slice(5, 7)) - 1];

// ---------------------------------------------------------------------------
// The reporting window. Two shapes:
//
// rolling   The last twelve complete months, ending on the last day of the
//           previous month. Always available, never forecasts anything.
// calendar  January to December. Offered from October, when the year is
//           nearly done and people want their year in review, through to
//           March, when last year is the year anyone means. Before the year
//           has ended, the months from the current one onward have not
//           finished, so they are flagged as a forecast (period.forecastFrom)
//           and the survey's usual weekly and quarterly rates carry through
//           them. From January to March the calendar year is the one just
//           closed and nothing is forecast.
// ---------------------------------------------------------------------------
export function rollingPeriod(today = new Date()) {
  const end = new Date(today.getFullYear(), today.getMonth(), 0);
  const start = new Date(end.getFullYear() - 1, end.getMonth() + 1, 1);
  return { kind: 'rolling', label: 'Last 12 months', start: localIso(start), end: localIso(end) };
}

export function calendarPeriod(today = new Date()) {
  const m = today.getMonth();
  if (m >= 3 && m <= 8) return null;
  const year = m <= 2 ? today.getFullYear() - 1 : today.getFullYear();
  const start = year + '-01-01', end = year + '-12-31';
  const period = { kind: 'calendar', label: periodLabel(start, end), start, end };
  if (m >= 9) period.forecastFrom = localIso(new Date(year, m, 1));
  return period;
}

// The window an answer set resolves to. 'calendar' falls back to rolling in
// the months it is not offered, so a stale draft can never build a year that
// is mostly forecast.
export function periodFor(kind, today = new Date()) {
  const cal = calendarPeriod(today);
  return kind === 'rolling' || !cal ? rollingPeriod(today) : cal;
}

// "Nov and Dec", "Dec", "Oct to Dec": the months a period flags as forecast,
// in the short form the labels and share cards print. Empty when none.
export function forecastText(period, long = false) {
  if (!period || !period.forecastFrom) return '';
  const months = monthsBetween(period.forecastFrom.slice(0, 7), period.end.slice(0, 7));
  if (!months.length) return '';
  const name = (k) => (long ? MONTH_LONG[Number(k.slice(5, 7)) - 1] : monthShort(k));
  if (months.length === 1) return name(months[0]);
  if (months.length === 2) return name(months[0]) + ' and ' + name(months[1]);
  return name(months[0]) + ' to ' + name(months[months.length - 1]);
}

// The window's months for the when-was-it picker, oldest first. Value is a
// mid-month date inside the window; `upcoming` marks a month the period
// flags as forecast, where a trip is one still to come.
export function monthOptionsFor(period) {
  return monthsBetween(period.start.slice(0, 7), period.end.slice(0, 7)).map((k) => ({
    value: k + '-15',
    key: k,
    label: MONTH_LONG[Number(k.slice(5, 7)) - 1] + ' ' + k.slice(0, 4),
    upcoming: !!period.forecastFrom && k >= period.forecastFrom.slice(0, 7),
  }));
}

// The home airport a fresh flight card opens from, given the visitor's
// region; the national NZ and US rows fall through to the country default.
export const homeAirportFor = (state, country) =>
  HOME_AIRPORT[state] || (COUNTRIES[country] || COUNTRIES.AU).homeAirport;

// Public-transport spend actually counted: capped at the state's weekly fare
// cap unless the visitor overrides it, because spend past the cap buys no
// extra travel and annualising it would overstate the kilometres.
export function effectivePtWeek(a) {
  const cap = PT_FARE_CAPS[a.state];
  return cap && !a.ptCapOverride ? Math.min(a.ptWeek, cap.weekly) : a.ptWeek;
}

// ---------------------------------------------------------------------------
// Flights. A card is one trip. Most are a plain there-and-back, but a trip
// can carry stops on the way out (Sydney, Tokyo, Shanghai, Seoul, home), and
// each stop can hold its own hotel nights, priced where they were slept.
// ---------------------------------------------------------------------------

// The airports a card visits in order, dropping empty or repeated picks.
const routeOf = (fl) => {
  const codes = [fl.from, ...(fl.stops || []).map((s) => s && s.code), fl.to];
  const out = [];
  for (const c of codes) {
    const p = airportByCode(c);
    if (p && (!out.length || out[out.length - 1].code !== p.code)) out.push(p);
  }
  return out;
};

const legMeta = (from, to, fl, ret) => {
  const km = greatCircleKm(from, to);
  // A sector inside one country is domestic wherever that country is; the
  // band logic prices long domestic sectors (a US transcontinental) at the
  // long-haul factor rather than stretching the short-sector domestic proxy.
  const international = from.country !== to.country;
  return {
    km,
    band: flightBandForKm(km, international),
    international,
    cabin: fl.cabin,
    return: ret,
    passengers: Math.max(1, Math.round(fl.pax || 1)),
    from: from.code,
    to: to.code,
  };
};

// A flight card turned into priced flight meta, or null when it is not a real
// trip yet (no destination, or the same city both ends). Distance is the
// great-circle between the two airports; the engine adds the DEFRA uplift.
// For a card with stops this describes the first sector only; flightLegs has
// the whole route.
export function flightMeta(fl) {
  const from = airportByCode(fl.from);
  const to = airportByCode(fl.to);
  if (!from || !to || from.code === to.code) return null;
  return legMeta(from, to, fl, fl.ret);
}

// Every sector a card flies, as priced flight meta. No stops: one sector,
// flown twice when the card is a return. With stops: one one-way sector per
// hop, plus the sector home from the last city when the card is a return.
export function flightLegs(fl) {
  const route = routeOf(fl);
  if (route.length < 2) return [];
  if (route.length === 2) return [legMeta(route[0], route[1], fl, fl.ret)];
  const legs = [];
  for (let i = 0; i < route.length - 1; i++) legs.push(legMeta(route[i], route[i + 1], fl, false));
  const last = route[route.length - 1];
  if (fl.ret && last.code !== route[0].code) legs.push(legMeta(last, route[0], fl, false));
  return legs;
}

// Kilometres a card flies in total, for the card's own readout.
export const flightTripKm = (fl) =>
  flightLegs(fl).reduce((s, l) => s + l.km * (l.return ? 2 : 1), 0);

// Hotel nights on a card, by the city they were slept in.
export function flightNights(fl) {
  const out = [];
  for (const s of fl.stops || []) {
    const p = airportByCode(s && s.code);
    if (p && s.nights > 0) out.push({ city: p.city, country: p.country, nights: Math.round(s.nights) });
  }
  const to = airportByCode(fl.to);
  if (to && fl.nights > 0) out.push({ city: to.city, country: to.country, nights: Math.round(fl.nights) });
  return out;
}

export const flightLabel = (fl) => {
  const route = routeOf(fl);
  if (route.length < 2) return 'Flight';
  // Each city once, and not the two ends: a trip that passes through Tokyo
  // twice, or doubles back to its destination, still reads as one route.
  const ends = [route[0].city, route[route.length - 1].city];
  const via = [...new Set(route.slice(1, -1).map((p) => p.city))].filter((c) => !ends.includes(c));
  return route[0].city + ' to ' + route[route.length - 1].city
    + (via.length ? ' via ' + via.join(', ') : '')
    + (fl.ret ? ' return' : '');
};

// ---------------------------------------------------------------------------
// A move during the year. The current home sets settings.state; the earlier
// one prices its own months on its own grid and household. moveMonth is the
// first month in the current home (YYYY-MM). Returns null when the answers
// do not describe a real move inside the window.
// ---------------------------------------------------------------------------
export function moveSplit(a, period) {
  if (!a.moved || !a.moveMonth) return null;
  const months = monthsBetween(period.start.slice(0, 7), period.end.slice(0, 7));
  const at = months.indexOf(a.moveMonth);
  if (at <= 0) return null;
  const regions = Object.entries(ELECTRICITY).filter(([, r]) => r.country === a.country);
  const prevState = regions.some(([k]) => k === a.prevState) ? a.prevState : a.state;
  const span = (list) => (list.length === 1
    ? monthShort(list[0])
    : monthShort(list[0]) + ' to ' + monthShort(list[list.length - 1]));
  return {
    prev: {
      state: prevState, householdSize: Math.max(1, a.prevHouseholdSize || 1),
      months: months.slice(0, at), span: span(months.slice(0, at)),
      kwhQuarter: a.kwhQuarterPrev, gasQuarter: a.gasQuarterPrev,
    },
    cur: {
      state: a.state, householdSize: Math.max(1, a.householdSize || 1),
      months: months.slice(at), span: span(months.slice(at)),
      kwhQuarter: a.kwhQuarter, gasQuarter: a.gasQuarter,
    },
  };
}

const lastDayOf = (monthKey) => {
  const [y, m] = monthKey.split('-').map(Number);
  return localIso(new Date(y, m, 0));
};

const shiftMonths = (isoDate, delta, day) => {
  const d = new Date(isoDate + 'T00:00:00');
  return localIso(new Date(d.getFullYear(), d.getMonth() + delta, day));
};

// The optional "More detail" step. Every field defaults to zero, so skipping
// it (or finishing without touching it) adds exactly nothing to the audit:
// no average-person spending is ever substituted in.
export const ADVANCED_DEFAULTS = {
  clothingMode: 'items',
  clothingItems: { tops: 0, jumpers: 0, trousers: 0, dresses: 0, coats: 0, shoes: 0 },
  clothingMonth: 0, electronicsMonth: 0, entertainmentMonth: 0, healthMonth: 0, otherGoodsMonth: 0,
  // Home embodied carbon is opt-in and new-build only: off by default, and an
  // existing (already-built) home stays off, so skipping adds nothing.
  homeNewBuild: false, homeAreaM2: 0,
};

// Typical starting gas figure per country, in the local unit (roughly the
// same energy either way; a coarse starting point like the presets).
export const GAS_DEFAULTS = { AU: 3000, NZ: 850, US: 30 };

export const DEFAULTS = {
  // Which window the audit covers; resolved by periodFor, which falls back
  // to the rolling twelve months when the calendar year is not on offer.
  periodKind: 'calendar',
  country: 'AU', state: 'NSW', householdSize: 2, dwelling: 'apartment', roofOwn: true, dietType: 'medMeat', fuelType: 'petrol',
  // A move during the year: the earlier home's place, household and bills.
  // Ignored unless `moved` is on and moveMonth sits inside the window.
  moved: false, prevState: '', moveMonth: '', prevHouseholdSize: 2,
  energyPresetPrev: null, kwhQuarterPrev: 1000, gasQuarterPrev: GAS_DEFAULTS.AU,
  // The quick path never shows the dwelling and roof questions, so its answers
  // are an assumption rather than an answer. Recorded here and carried onto
  // the profile, so the results page can offer the correction instead of the
  // quick path spending a question on it.
  dwellingAnswered: false,
  // gpChoice is the picked chip; greenpowerPct is what the engine prices from.
  // 'no' and 'unsure' are distinct choices that both price at 0% renewable.
  gpChoice: 'no', greenpowerPct: 0, energyPreset: null, kwhQuarter: 1000, gasQuarter: GAS_DEFAULTS.AU, carKmWeek: 0, carOccupancy: 1,
  rideshareWeek: 0, ptWeek: 0, ptCapOverride: false, ptMix: 'mixed',
  // Parcels start at zero like every other count: a figure the visitor never
  // confirmed must not ship into the audit as if they had.
  parcelsMonth: 0, intlOrdersMonth: 0, flights: [], hotelNightsOther: 0,
  // Rough return counts, the fallback for a year nobody can name trip by trip.
  roughDom: 0, roughShort: 0, roughLong: 0,
  ...ADVANCED_DEFAULTS,
};

// opts.today fixes "now" (the worked example is built as at a stated date,
// and the tests need a clock that does not move); opts.idPrefix gives the
// entries stable ids instead of random ones.
export function buildProfileFromOnboarding(a, opts = {}) {
  const period = opts.period || periodFor(a.periodKind, opts.today || new Date());
  const move = moveSplit(a, period);
  const settings = {
    name: '', country: a.country, state: a.state, householdSize: a.householdSize, dwelling: a.dwelling,
    roofOwn: a.roofOwn,
    dwellingAssumed: !a.dwellingAnswered,
    dietType: a.dietType, fuelType: a.fuelType, greenpowerPct: a.greenpowerPct,
    carOccupancy: a.carOccupancy,
    ...(move ? { previousHome: { state: move.prev.state, householdSize: move.prev.householdSize, until: move.prev.months[move.prev.months.length - 1] } } : {}),
  };
  const home = COUNTRIES[a.country] || COUNTRIES.AU;
  const upcomingFrom = period.forecastFrom ? period.forecastFrom.slice(0, 7) : null;
  let n = 0;
  // Guided-audit answers are survey answers, so every entry lands in the
  // 'estimated' quality tier until a real bill or itinerary replaces it.
  // meta.synthetic marks an invented-or-absent date; a draft that carries a
  // real user-given date overrides it to false.
  const E = (draft) => priceEntry({
    quality: 'estimated',
    ...(opts.idPrefix ? { id: opts.idPrefix + (++n) } : {}),
    ...draft,
    meta: { synthetic: true, ...draft.meta },
  }, settings);
  const entries = [];
  const qEnds = [-9, -6, -3, 0].map((d) => shiftMonths(period.end, d, 28));
  const gasNote = (amount) => (home.gasUnit === 'MJ' ? '' : ' (' + amount + ' ' + home.gasUnit + ', converted to MJ)');

  if (move) {
    // One entry per home per fuel, covering that home's months at its own
    // quarterly rate, priced on its own grid and split across the adults who
    // lived there.
    [['prev', 'Previous home'], ['cur', 'Current home']].forEach(([key, name]) => {
      const h = move[key];
      const months = h.months.length;
      const where = (ELECTRICITY[h.state] || {}).label || h.state;
      const date = lastDayOf(h.months[months - 1]);
      const homeMeta = { wholeHousehold: true, state: h.state, householdSize: h.householdSize };
      if (h.kwhQuarter > 0) {
        entries.push(E({
          category: 'electricity', date, period_months: months,
          label: 'Electricity, ' + name.toLowerCase() + ', ' + h.span + ' (onboarding)',
          meta: { kwh: Math.round((h.kwhQuarter / 3) * months), ...homeMeta },
          notes: 'From the guided audit: ' + name.toLowerCase() + ' (' + where + '), ' + months + ' month' + (months > 1 ? 's' : '')
            + ' at a typical quarterly household bill of ' + h.kwhQuarter.toLocaleString() + ' kWh, counted as your share.',
        }));
      }
      if (h.gasQuarter > 0) {
        const amount = Math.round((h.gasQuarter / 3) * months);
        entries.push(E({
          category: 'gas', date, period_months: months,
          label: 'Gas, ' + name.toLowerCase() + ', ' + h.span + ' (onboarding)',
          meta: { mj: Math.round(amount * home.mjPerGasUnit), gasAmount: amount, gasUnit: home.gasUnit, ...homeMeta },
          notes: 'From the guided audit: ' + name.toLowerCase() + ' (' + where + '), ' + months + ' month' + (months > 1 ? 's' : '')
            + ' at a typical quarterly household bill' + gasNote(h.gasQuarter) + ', counted as your share.',
        }));
      }
    });
  } else {
    if (a.kwhQuarter > 0) {
      qEnds.forEach((date, i) => entries.push(E({
        category: 'electricity', date, period_months: 3, label: 'Electricity, quarter ' + (i + 1) + ' (onboarding)',
        meta: { kwh: a.kwhQuarter, wholeHousehold: true },
        notes: 'From the guided audit: a typical quarterly household bill, counted as your share. Replace with real bills as they arrive.',
      })));
    }
    if (a.gasQuarter > 0) {
      // Bills read in the local unit (MJ, kWh or therms); the engine prices a
      // single unit, so the quantity converts to MJ here and the note keeps
      // the figure as it was typed.
      const mj = Math.round(a.gasQuarter * home.mjPerGasUnit);
      qEnds.forEach((date, i) => entries.push(E({
        category: 'gas', date, period_months: 3, label: 'Gas, quarter ' + (i + 1) + ' (onboarding)',
        meta: { mj, gasAmount: a.gasQuarter, gasUnit: home.gasUnit, wholeHousehold: true },
        notes: 'From the guided audit: a typical quarterly household bill' + gasNote(a.gasQuarter) + ', counted as your share.',
      })));
    }
  }
  if (a.carKmWeek > 0) {
    entries.push(E({
      category: 'road', date: period.end, period_months: 12, label: 'Driving, typical year (onboarding)',
      meta: { mode: 'car', fuel: a.fuelType, km: Math.round(a.carKmWeek * 52), occupants: a.carOccupancy },
      notes: 'From the guided audit: ' + a.carKmWeek + ' km a week, annualised'
        + (a.carOccupancy > 1 ? ', split across ' + a.carOccupancy + ' occupants on average.' : '.'),
    }));
  }
  if (a.rideshareWeek > 0) {
    entries.push(E({
      category: 'road', date: period.end, period_months: 12, label: 'Rideshare, typical year (onboarding)',
      meta: { mode: 'rideshare', km: Math.round((a.rideshareWeek * 52) / CONVERSIONS.ridesharePerKm.value) },
      notes: 'Spend-converted at about $' + CONVERSIONS.ridesharePerKm.value.toFixed(2) + ' per km.',
    }));
  }
  const ptWeekEff = effectivePtWeek(a);
  if (ptWeekEff > 0) {
    const cap = PT_FARE_CAPS[a.state];
    const capped = cap && !a.ptCapOverride && a.ptWeek > cap.weekly;
    const capNote = capped
      ? ' Weekly spend capped at the ' + a.state + (cap.approx ? ' effective fare ceiling of about $' : ' weekly fare cap of $') + cap.weekly + '.'
      : '';
    const totalKm = Math.round((ptWeekEff * 52) / CONVERSIONS.ptPerKm.value);
    // A bus runs about four times the rail factor per passenger-km, so the
    // fares split by the mode the visitor actually rides rather than pricing
    // every trip as rail.
    const busShare = a.ptMix === 'bus' ? 1 : a.ptMix === 'rail' ? 0 : 0.5;
    [
      ['pt', Math.round(totalKm * (1 - busShare)), 'Indicative rail factor.'],
      ['bus', Math.round(totalKm * busShare), 'Indicative local bus factor.'],
    ].forEach(([mode, km, basis]) => {
      if (!(km > 0)) return;
      entries.push(E({
        category: 'road', date: period.end, period_months: 12,
        label: (mode === 'bus' ? 'Bus' : 'Public transport') + ', typical year (onboarding)',
        meta: { mode, km },
        notes: 'Fares converted at about ' + Math.round(CONVERSIONS.ptPerKm.value * 100) + 'c per km. ' + basis + capNote,
      }));
    });
  }
  // A flight given a month lands in that month as a real point event; one
  // left open carries no invented date and spreads evenly across the year
  // (like the other typical-year entries) until a dated trip replaces it. A
  // month outside the window (a draft carried across a change of window)
  // counts as left open, so the trip is never silently dropped.
  // Hotel nights ride with their trip: priced at the per-room-night factor
  // of the country they were slept in and dated to the same month.
  // Each card is one trip: its sectors and its hotel nights share a trip
  // key, so the plan's "drop the biggest trip" takes all of it.
  a.flights.forEach((fl, idx) => {
    const legs = flightLegs(fl);
    if (!legs.length) return;
    const dated = !!fl.month && fl.month >= period.start && fl.month <= period.end;
    const upcoming = dated && upcomingFrom && fl.month.slice(0, 7) >= upcomingFrom;
    const trip = 'card-' + idx;
    const tripName = flightLabel(fl).replace(/ return$/, '');
    const when = dated ? { date: fl.month } : { date: period.end, period_months: 12 };
    const stamp = dated ? { synthetic: false } : {};
    const note = upcoming
      ? 'From the guided audit: a trip still to come this year, counted as planned. Swap in the exact itinerary once it is flown.'
      : dated
        ? 'From the guided audit, dated to the month you gave. Swap in the exact itinerary when you have it.'
        : 'From the guided audit: a typical-year itinerary, spread across the year. Log the real trip with its date to replace it.';
    legs.forEach((meta, i) => {
      const from = airportByCode(meta.from), to = airportByCode(meta.to);
      entries.push(E({
        category: 'flight', ...when,
        label: legs.length === 1 ? flightLabel(fl) : from.city + ' to ' + to.city,
        meta: { ...meta, trip, ...(i === 0 ? { tripName } : {}), ...(upcoming ? { planned: true } : {}), ...stamp },
        notes: note,
      }));
    });
    flightNights(fl).forEach((stay) => {
      entries.push(E({
        category: 'hotel', ...when,
        label: 'Hotel nights, ' + stay.city + ' (onboarding)',
        meta: { trip, nights: stay.nights, country: stay.country, ...(upcoming ? { planned: true } : {}), ...stamp },
        notes: 'From the guided audit: ' + stay.nights + ' night' + (stay.nights > 1 ? 's' : '')
          + ' in ' + stay.city + ', priced at the ' + stay.country + ' per-room-night factor.',
      }));
    });
  });
  // Rough flight counts: N economy returns priced at a stated representative
  // sector, one entry per bucket, spread across the year like every other
  // typical-year estimate. Passengers scales the pax-km, so N returns and
  // one N-seat itinerary price identically; the label carries the count.
  [
    ['roughDom', ROUGH_FLIGHT_KM.dom, false, 'Domestic returns'],
    ['roughShort', ROUGH_FLIGHT_KM.short, true, 'Short overseas returns'],
    ['roughLong', ROUGH_FLIGHT_KM.long, true, 'Long overseas returns'],
  ].forEach(([key, km, intl, label]) => {
    const count = Math.round(a[key] || 0);
    if (!(count > 0)) return;
    entries.push(E({
      category: 'flight', date: period.end, period_months: 12,
      label: label + ' × ' + count + ' (rough count)',
      meta: { km, band: flightBandForKm(km, intl), international: intl, cabin: 'economy', return: true, passengers: count, rough: true },
      notes: 'From a rough count: ' + count + ' economy return' + (count > 1 ? 's' : '') + ' priced at a representative '
        + km.toLocaleString() + ' km sector each way, with RF. Name the real trips to replace this.',
    }));
  });
  if (a.hotelNightsOther > 0) {
    entries.push(E({
      category: 'hotel', date: period.end, period_months: 12, label: 'Hotel nights, no flight (onboarding)',
      meta: { nights: Math.round(a.hotelNightsOther), country: a.country },
      notes: 'From the guided audit: nights with no flight attached, priced at the home-country per-room-night factor.',
    }));
  }
  if (a.parcelsMonth > 0) {
    entries.push(E({
      category: 'freight', date: period.end, period_months: 12, label: 'Parcels, typical year (onboarding)',
      meta: { parcels: Math.round(a.parcelsMonth * 12) },
      notes: 'Indicative per-parcel factor.',
    }));
  }
  if (a.intlOrdersMonth > 0) {
    entries.push(E({
      category: 'freight', date: period.end, period_months: 12, label: 'Overseas orders, air express (onboarding)',
      meta: { mode: 'air', tonneKm: Math.round(a.intlOrdersMonth * 12 * (INTL_ORDER.kg / 1000) * INTL_ORDER.km) },
      notes: 'Assumes ' + INTL_ORDER.kg + ' kg per order air freighted about ' + INTL_ORDER.km.toLocaleString('en-AU')
        + ' km at the long-haul air-freight factor with RF. Likely high for a small parcel.',
    }));
  }
  entries.push(E({
    category: 'diet', date: period.end, period_months: 12, label: DIET_TYPES[a.dietType].label,
    meta: { dietType: a.dietType, days: 365 },
    notes: 'From the guided audit: typical week, scaled to the year. Coarse by design.',
  }));

  // Optional detail. Clothing counted by item prices each bucket at the
  // ADEME per-garment factor; spend stays available as the fallback. Either
  // way, an untouched or skipped step adds nothing here.
  if (a.clothingMode === 'items') {
    const items = Object.fromEntries(
      Object.entries(a.clothingItems).filter(([, v]) => v > 0).map(([k, v]) => [k, Math.round(v)]),
    );
    if (Object.keys(items).length) {
      entries.push(E({
        category: 'goods', date: period.end, period_months: 12, label: 'Clothing and footwear, by item (onboarding)',
        meta: { kind: 'clothingItems', items },
        notes: 'From the optional detail: items bought new in the last 12 months, each priced on the ADEME per-garment life-cycle factor.',
      }));
    }
  }
  [
    ['clothing', a.clothingMode === 'items' ? 0 : a.clothingMonth],
    ['electronics', a.electronicsMonth],
    ['entertainment', a.entertainmentMonth],
    ['health', a.healthMonth],
    ['other', a.otherGoodsMonth],
  ].forEach(([kind, monthly]) => {
    if (!(monthly > 0)) return;
    entries.push(E({
      category: 'goods', date: period.end, period_months: 12, label: GOODS[kind].label + ' (onboarding)',
      meta: { kind, spendAud: Math.round(monthly * 12) },
      notes: 'From the optional detail: about $' + monthly + ' a month, a spend-based screening estimate.',
    }));
  });

  // Optional home embodied carbon: only for a home built or bought new. The
  // whole-home upfront figure is split per adult and amortised over 50 years
  // by the engine, so it lands as a small annual share, not a one-off spike.
  if (a.homeNewBuild && a.homeAreaM2 > 0) {
    entries.push(E({
      category: 'dwelling', date: period.end, period_months: 12, label: 'Home embodied carbon (onboarding)',
      meta: { dwelling: a.dwelling, areaM2: Math.round(a.homeAreaM2), wholeHousehold: true },
      notes: 'From the optional detail: a ' + (a.dwelling === 'apartment' ? 'new apartment' : 'new-build home')
        + ' of about ' + Math.round(a.homeAreaM2) + ' m², its upfront (A1-A5) carbon amortised over 50 years and split per adult. Indicative only.',
    }));
  }
  return {
    schema: 'cw-footprint/2',
    kind: 'own',
    settings, period, entries,
    plan: { enabled: [] },
    pastYears: [],
  };
}
