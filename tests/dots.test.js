// What one dot weighs on the reveal's cover (lib/dots.js): always a round
// weight, never more dots than the field's ceiling, 10 kg wherever it fits.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { swarmKgPerDot } from '../src/footprint/lib/dots';

const ROUND = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];

test('10 kg wherever the year fits under the ceiling', () => {
  assert.equal(swarmKgPerDot(8.5, true), 10);
  assert.equal(swarmKgPerDot(13.9, false), 10);
});

test('a heavy year steps up to the next round weight, not 12 kg', () => {
  assert.equal(swarmKgPerDot(10.8, true), 20);
  assert.equal(swarmKgPerDot(15.4, false), 20);
  assert.equal(swarmKgPerDot(40, true), 50);
});

test('a very light year steps down so the disc still reads', () => {
  assert.equal(swarmKgPerDot(1.5, false), 5);
});

test('every weight is round and keeps the field under its ceiling', () => {
  for (let t = 0.2; t < 120; t += 0.37) {
    for (const small of [true, false]) {
      const kg = swarmKgPerDot(t, small);
      assert.ok(ROUND.includes(kg), `${t} t -> ${kg} kg`);
      assert.ok((t * 1000) / kg <= (small ? 900 : 1400), `${t} t at ${kg} kg overflows`);
    }
  }
});
