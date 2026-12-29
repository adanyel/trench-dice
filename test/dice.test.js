import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_MOD, average, keep, odds, percent, rarity, roll, rollDice, oneIn } from '../app/js/dice.js';

const total = (dice, mod, base = 2) => keep(dice, base, mod).reduce((s, i) => s + dice[i], 0);

test('rulebook examples', () => {
  assert.equal(total([4, 3], 0), 7);
  assert.equal(total([5, 1, 4], 1), 9);
  assert.equal(total([5, 5, 1], -1), 6);
});

test('ties keep one position each, first rolled first', () => {
  assert.deepEqual(keep([5, 5, 1], 2, -1), [0, 2]);
  assert.deepEqual(keep([6, 6, 6, 6], 2, 2), [0, 1]);
  assert.deepEqual(keep([2, 2, 2, 2], 3, -1), [0, 1, 2]);
});

test('every modifier rolls the right number of dice and keeps the right ones', () => {
  for (const base of [2, 3, 4]) {
    for (let mod = -MAX_MOD; mod <= MAX_MOD; mod++) {
      const r = roll({ base, mod });
      const sorted = [...r.dice].sort((a, b) => a - b);
      const expected = mod < 0 ? sorted.slice(0, base) : sorted.slice(-base);
      assert.equal(r.dice.length, base + Math.abs(mod));
      assert.equal(new Set(r.kept).size, base);
      assert.equal(r.total, expected.reduce((a, b) => a + b, 0));
    }
  }
});

test('the injury modifier changes the total only', () => {
  const sixes = () => [5, 5, 5, 5];
  assert.equal(roll({ base: 3, injury: -2 }, sixes).total, 16);
  assert.equal(roll({ base: 4, injury: 1 }, sixes).total, 25);
  assert.equal(roll({ base: 3, mod: 1, injury: 1 }, sixes).dice.length, 4);
});

test('averages match the reference table', () => {
  const table = {
    2: [4.07, 4.656, 5.542, 7, 8.458, 9.344, 9.93],
    3: [6.726, 7.57, 8.755, 10.5, 12.245, 13.43, 14.274],
  };
  for (const base of [2, 3]) {
    table[base].forEach((value, i) => {
      assert.ok(Math.abs(average(base, i - 3) - value) < 0.0006, `${base}D, mod ${i - 3}`);
    });
  }
  assert.ok(Math.abs(average(2, 8) - 11.22) < 0.0006);
});

test('odds match the reference table and always add up to 1', () => {
  const from = (base, mod, total) => odds(base, mod).reduce((s, [t, p]) => (t >= total ? s + p : s), 0);
  const seven = [0.094, 0.174, 0.319, 0.583, 0.806, 0.91, 0.958];
  const twelve = [0.0001, 0.0008, 0.0046, 0.0278, 0.0741, 0.1319, 0.1962];
  seven.forEach((p, i) => assert.ok(Math.abs(from(2, i - 3, 7) - p) < 0.0006));
  twelve.forEach((p, i) => assert.ok(Math.abs(from(2, i - 3, 12) - p) < 0.00006));
  assert.equal(from(3, 0, 18), 1 / 216);
  for (const base of [2, 3, 4]) for (let mod = -MAX_MOD; mod <= MAX_MOD; mod++) {
    assert.ok(Math.abs(from(base, mod, 0) - 1) < 1e-9);
    assert.equal(odds(base, mod).length, 5 * base + 1);
  }
});

test('bytes from 252 to 255 are thrown away', () => {
  const batches = [[252, 253], [254, 255], [0, 251]];
  assert.deepEqual(rollDice(2, () => batches.shift()), [1, 6]);
});

test('of the 256 bytes, exactly 42 give each face and 4 are thrown away', () => {
  const counts = Array(7).fill(0);
  let fed = 0;
  for (let b = 0; b < 256; b++) {
    // The byte on trial, then a 0, which is a 1: a byte thrown away shows as a second one asked for.
    const queue = [b, 0];
    const [die] = rollDice(1, () => [queue.shift()]);
    if (queue.length) counts[die]++;
    else fed++;
  }
  assert.deepEqual(counts, [0, 42, 42, 42, 42, 42, 42]);
  assert.equal(fed, 4);
});

// Chance alone goes over 1000 once in 300 runs, over 1500 about once in a million.
test('every face comes up equally often', () => {
  const counts = Array(7).fill(0);
  for (let i = 0; i < 600; i++) for (const d of rollDice(1000)) counts[d]++;
  for (let face = 1; face <= 6; face++) {
    assert.ok(Math.abs(counts[face] - 100000) < 1500, `face ${face}: ${counts[face]}`);
  }
});

test('only a certain roll reads 100%, only an impossible one 0%', () => {
  const from = (base, mod, total) => odds(base, mod).reduce((s, [t, p]) => (t >= total ? s + p : s), 0);
  assert.deepEqual([5, 6, 7, 8].map((mod) => percent(from(2, mod, 7))), ['99.1%', '99.5%', '99.8%', '99.9%']);
  assert.equal(percent(from(2, 0, 7)), '58%');
  for (const base of [2, 3, 4]) for (let mod = -MAX_MOD; mod <= MAX_MOD; mod++) {
    assert.equal(percent(from(base, mod, base)), '100%');
    assert.equal(percent(1 - from(base, mod, base)), '0%');
    for (let total = base + 1; total <= 6 * base; total++) {
      assert.ok(!['0%', '100%'].includes(percent(from(base, mod, total))), `${base}D, mod ${mod}, ${total}+`);
    }
  }
});

test('every face comes from exactly 42 of the 256 bytes', () => {
  const all = Uint8Array.from({ length: 256 }, (_, i) => i);
  const faces = rollDice(252, () => all);
  for (let face = 1; face <= 6; face++) assert.equal(faces.filter((d) => d === face).length, 42);
});

test('dice stay in the order they fell', () => {
  const bytes = (faces) => () => faces.map((f) => f - 1);
  const good = roll({ mod: 2 }, bytes([2, 6, 1, 4])), bad = roll({ mod: -2 }, bytes([3, 6, 3, 3]));
  assert.deepEqual([good.dice, good.kept, good.total], [[2, 6, 1, 4], [1, 3], 10]);
  assert.deepEqual([bad.dice, bad.kept], [[3, 6, 3, 3], [0, 2]]);
});

test('percentages never round up to certain', () => {
  assert.deepEqual([0, 0.0004, 0.9996, 1].map(percent), ['0%', '<0.1%', '>99.9%', '100%']);
});

test('odds as rolls: 1 in 5, 1 in 36, 1 in 1.3k', () => {
  const said = [[1 / 36, '1 in 36'], [0.2, '1 in 5'], [1 / 6, '1 in 6'], [0.5, '1 in 2'], [0.66, '2 in 3'], [0.6, '3 in 5'], [0.9, '9 in 10'],
    [0.93, '9 in 10'], [0.99, '99 in 100'], [1 / 324, '1 in 320'], [1 / 1296, '1 in 1.3k'], [1 / 6 ** 10, '1 in 60M'], [0, 'never'], [1, 'always']];
  for (const [p, text] of said) assert.equal(oneIn(p), text);
});

test('odds as rolls stay close to the odds', () => {
  for (const base of [2, 3, 4]) for (let mod = -MAX_MOD; mod <= MAX_MOD; mod++) for (const [, p] of odds(base, mod)) {
    const [, times, of, unit] = oneIn(p).match(/^(\d+) in ([\d.]+)([kM]?)$/);
    const back = times / (of * ({ k: 1e3, M: 1e6 }[unit] ?? 1));
    assert.ok(Math.abs(back - p) < 0.03 && Math.abs(back / p - 1) < 0.15, `${p} is not ${oneIn(p)}`);
  }
});

test('the X of "1 in X" over the bars is close to the odds and never says that likely is certain', () => {
  for (const [p, text] of [[1 / 216, '216'], [1 / 6, '6'], [0.24, '4.2'], [0.8, '1.3'], [0.99, '1.1'], [1, '1'], [0, ''], [1 / 1296, '1.3k'], [1 / 6 ** 10, '60M']]) assert.equal(rarity(p), text);
  for (const base of [2, 3, 4]) for (let mod = -MAX_MOD; mod <= MAX_MOD; mod++) for (const [, p] of odds(base, mod)) {
    const [, x, unit] = rarity(p).match(/^([\d.]+)([kM]?)$/);
    assert.ok(Math.abs(x * ({ k: 1e3, M: 1e6 }[unit] ?? 1) * p - 1) < 0.11, `${p} is not 1 in ${rarity(p)}`);
  }
});
