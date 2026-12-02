// The headline on a visitor's landscape post. The visitor picks it from the
// options that are true for their year (a carbon status only when there is
// one, a trip share only when they flew), and a new post opens on one of
// them at random, so two people sharing the reveal rarely post the same
// words. Plain module (no JSX) so the choices are tested: every option fills
// completely, and one that needs a fact only appears when the year has it.

import { SHARE_ST, TRIPS_ST, fill, countWord } from '../data/storyCopy';

// Which `when` tags a year satisfies. facts: { total, top: { id, label, pct },
// trips: { count, pct }, status }.
export function factTags(f) {
  const tags = new Set();
  if (f.top && f.top.label && f.top.pct > 0) tags.add('top');
  if (f.trips && f.trips.count > 0 && f.trips.pct > 0) tags.add('trips');
  if (f.status) tags.add('status');
  return tags;
}

function values(f, fy, name) {
  const top = f.top || {};
  return {
    my: name ? name + '’s' : 'My',
    fy: fy || '',
    t: f.total != null ? (Math.round(f.total * 10) / 10).toFixed(1) : '',
    topLower: (top.label || '').toLowerCase(),
    tripN: f.trips ? countWord(f.trips.count, true) : '',
    tripWord: f.trips && f.trips.count === 1 ? TRIPS_ST.tripWord[0] : TRIPS_ST.tripWord[1],
    tripPct: f.trips ? String(f.trips.pct) : '',
    status: f.status || '',
  };
}

// Every headline that is true for this year, filled: [[line1, line2], ...].
export function spreadHeadlines(facts, { fy, name } = {}) {
  const tags = factTags(facts || {});
  const v = values(facts || {}, fy, name);
  return SHARE_ST.spread.headlines
    .filter((h) => !h.when || tags.has(h.when))
    .map((h) => h.text.map((x) => fill(x, v)));
}

// A random starting choice for a new post.
export const randomIndex = (n) => Math.floor(Math.random() * Math.max(1, n));
