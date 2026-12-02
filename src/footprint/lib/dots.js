// What one swarm dot weighs. 10 kg where the year fits, otherwise the next
// round weight up (20, 25, 50...) that keeps the field under its ceiling (900
// dots on a phone, 1,400 otherwise) so a heavy year still runs smoothly, or
// down (5, 2, 1) for a year so light it would draw under 240. The legend on
// the cover reads this, so a dot is always a round weight, never 12 kg.
const DOT_STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];
const SWARM_MIN = 240;
export function swarmKgPerDot(total, small) {
  const kg = Math.max(0, total) * 1000;
  const cap = small ? 900 : 1400;
  let i = DOT_STEPS.indexOf(10);
  while (i < DOT_STEPS.length - 1 && kg / DOT_STEPS[i] > cap) i++;
  while (i > 0 && kg / DOT_STEPS[i] < SWARM_MIN && kg / DOT_STEPS[i - 1] <= cap) i--;
  return DOT_STEPS[i];
}
