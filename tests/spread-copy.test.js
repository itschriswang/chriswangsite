// The headlines a visitor can pick for their landscape post
// (lib/spreadCopy.js): every option fills completely, one that needs a fact
// only appears when the year has it, and the copy keeps the writing rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spreadHeadlines, factTags } from '../src/footprint/lib/spreadCopy';
import { SHARE_ST } from '../src/footprint/data/storyCopy';

const FULL = {
  total: 15.3868,
  top: { id: 'flight', label: 'Flights', pct: 59 },
  trips: { count: 10, pct: 65 },
  status: 'The Cheat Day',
};
const BARE = { total: 4.2, top: null, trips: null, status: '' };

test('every option fills completely', () => {
  for (const facts of [FULL, BARE, { ...FULL, trips: { count: 1, pct: 30 } }]) {
    for (const name of ['', 'Sam']) {
      for (const h of spreadHeadlines(facts, { fy: '2026', name })) {
        const t = h.join(' ');
        assert.equal(h.length, 2);
        assert.ok(!/[{}]/.test(t), 'unfilled placeholder: ' + t);
        assert.ok(!/undefined|null|NaN/.test(t), 'missing value: ' + t);
      }
    }
  }
});

test('an option that needs a fact never appears without it', () => {
  const bare = spreadHeadlines(BARE, { fy: '2026' }).map((h) => h.join(' '));
  assert.ok(bare.every((t) => !/status|Mostly|trips?\./.test(t)), bare.join(' | '));
  const full = spreadHeadlines(FULL, { fy: '2026' }).map((h) => h.join(' '));
  assert.ok(full.length > bare.length);
  assert.ok(full.includes('Carbon status: The Cheat Day'));
  assert.ok(full.includes('Mostly flights'));
  assert.ok(full.includes('Ten trips. 65% of my year.'));
  assert.ok(factTags(FULL).has('trips') && !factTags(BARE).has('trips'));
});

test('one trip reads as one trip, and a name is used', () => {
  const t = spreadHeadlines({ ...FULL, trips: { count: 1, pct: 45 } }, { fy: '2026', name: 'Sam' }).map((h) => h.join(' ')).join(' | ');
  assert.ok(t.includes('One trip. 45% of my year.'), t);
  assert.ok(t.includes('Sam’s carbon footprint, wrapped'), t);
});

test('the copy keeps the writing rules', () => {
  for (const t of SHARE_ST.spread.headlines.flatMap((h) => h.text)) {
    assert.ok(!t.includes('—'), 'em dash: ' + t);
    assert.ok(!/\s–\s/.test(t), 'en dash separator: ' + t);
  }
});
