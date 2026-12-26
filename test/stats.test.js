import test from 'node:test';
import assert from 'node:assert/strict';
import { record } from '../app/js/stats.js';

const action = (total, mod = 0) => ({ kind: 'hit', base: 2, mod, injury: 0, total });
const injury = (total, more) => ({ kind: 'injury', base: 2, mod: 0, injury: 0, total, ...more });
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);

test('five actions with two dice, all missed', () => {
  const { made, expected, drift, streak } = record(Array.from({ length: 5 }, () => action(5)));
  assert.equal(made, 0);
  near(expected, (5 * 21) / 36);
  near(drift, -expected);
  assert.equal(streak.count, 5);
  near(streak.p, (15 / 36) ** 5);
});

test('the run of misses ends with a success; between equal ones the least likely counts', () => {
  const { streak, drifts } = record([action(5), action(6), action(7), action(4, 2), action(3), action(9)]);
  assert.deepEqual([streak.from, streak.count], [3, 2]);
  assert.equal(drifts.length, 6);
  assert.equal(record([action(8)]).streak.count, 0);
});

test('Out of Action counts injuries alone, each with its own odds', () => {
  const { injuries, out, outExpected } = record([action(12), injury(9), injury(8, { injury: -1 }), { base: 3, mod: 0, total: 10 }]);
  assert.equal(injuries, 3);
  assert.equal(out, 2);
  near(outExpected, 10 / 36 + 6 / 36 + 160 / 216);
});

test('a single die is left out, and no rolls are no trouble', () => {
  const { rolls, made, expected, drift } = record([{ kind: 'die', base: 1, mod: 0, injury: 0, total: 6 }]);
  assert.deepEqual([rolls.length, made, expected, drift], [0, 0, 0, 0]);
});
