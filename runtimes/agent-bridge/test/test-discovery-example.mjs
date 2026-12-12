// A finite experiment for the fictional estuary case. Run with
// node --test runtimes/agent-bridge/test/test-discovery-example.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

const range = n => Array.from({ length: n }, (_, i) => i + 1);
const pairs = slots => slots.flatMap((a, i) => slots.slice(i + 1).map(b => [a, b]));
// Pick a schedule uniformly from a policy's list BEFORE observing any gaps.
// A hit needs an offset sensor reading and a reference at the same instant.
const policies = {
  fixed: [[3, 9]],
  grid: pairs([3, 6, 9, 12]),
  unrestricted: pairs(range(12)),
  spaced: range(6).map(i => [i, i + 6]),
};

function cases(available) {
  // 10 possible start times, all subsets of the 3 affected slots.
  return range(10).flatMap(start => Array.from({ length: 8 }, (_, mask) =>
    [start, start + 1, start + 2].filter((_, bit) => mask & (1 << bit))
  )).filter(slots => slots.length === available);
}

function minHits(schedules, scenarios) {
  return Math.min(...scenarios.map(slots =>
    schedules.filter(pair => pair.some(t => slots.includes(t))).length));
}

test('discovery example compares exact worst-case detection under the same two checks', t => {
  const scenarios = [3, 2, 1, 0].map(cases);
  assert.deepEqual(scenarios.map(rows => rows.length), [10, 30, 30, 10]);
  const expected = {
    fixed: [0, 0, 0, 0],
    grid: [3, 0, 0, 0],
    unrestricted: [30, 21, 11, 0],
    spaced: [3, 2, 1, 0],
  };
  for (const [policy, schedules] of Object.entries(policies)) {
    for (const pair of schedules) {
      assert.equal(new Set(pair).size, 2);
      assert.ok(pair.every(t => range(12).includes(t)));
    }
    const counts = scenarios.map(rows => minHits(schedules, rows));
    assert.deepEqual(counts, expected[policy]);
    t.diagnostic(policy + ' (3, 2, 1, 0 readings left): ' + counts.map(n => n + '/' + schedules.length).join(', '));
  }
  // A fixed pair has high average coverage under uniform starts, yet misses
  // four entire windows. Optimizing this mean would change the choice.
  assert.equal(cases(3).filter(slots => slots.includes(3) || slots.includes(9)).length, 6);
  // A dropout chosen after seeing a schedule could remove its single hit.
  assert.ok(policies.spaced.every(pair => cases(3).every(slots =>
    slots.filter(t => pair.includes(t)).length <= 1)));
});
