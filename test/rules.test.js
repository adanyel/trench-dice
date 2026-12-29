import test from 'node:test';
import assert from 'node:assert/strict';
import { atLeast, compare, forecast, gains, goals, likeliest, netInjury, outcome, shares, summary } from '../app/js/rules.js';
import { describe, isBloodbath, ownDice, remark } from '../app/js/words.js';

test('results change exactly at the thresholds of the rulebook', () => {
  const names = (kind, totals) => totals.map((t) => outcome(kind, t).name);
  assert.deepEqual(names('hit', [2, 6, 7, 11, 12]), ['Failure', 'Failure', 'Success', 'Success', 'Critical success']);
  assert.deepEqual(names('injury', [-1, 1, 2, 6, 7, 8, 9, 27]),
    ['No Effect', 'No Effect', 'Minor Hit', 'Minor Hit', 'Down', 'Down', 'Out of Action', 'Out of Action']);
});

test('armour and penalties together stop at -3, bonuses are applied first', () => {
  assert.equal(netInjury(-1, 2), -3);
  assert.equal(netInjury(-1, 3), -3);
  assert.equal(netInjury(1, 3), -2);
  assert.equal(netInjury(6, 0), 6);
  assert.equal(netInjury(6, 3), 3);
});

test('a forecast covers every total and moves with the modifier', () => {
  for (const base of [2, 3, 4]) for (let mod = -8; mod <= 8; mod++) for (let shift = -3; shift <= 6; shift++) {
    const { chances } = forecast({ kind: 'injury', base, mod, shift });
    assert.ok(Math.abs(atLeast(chances, -Infinity) - 1) < 1e-9);
  }
  const texts = (roll) => summary(forecast(roll)).map((row) => row[2]);
  assert.deepEqual(texts({ kind: 'hit', base: 2, mod: 0, shift: 0 }), ['58%', '2.8%']);
  assert.deepEqual(texts({ kind: 'injury', base: 2, mod: 0, shift: 1 }), ['42%', '31%', '28%']);
  assert.deepEqual(texts({ kind: 'injury', base: 2, mod: 0, shift: -3 }), ['2.8%', '14%', '67%', '17%']);
  assert.deepEqual(texts({ kind: 'injury', base: 2, mod: 0, shift: 6 }), ['97%', '2.8%', '0%']);
});

test('three dice are a Bloodbath unless they come from a DEADLY weapon', () => {
  const dice = [1, 2, 3], roll = { base: 3, mod: 0, dice };
  assert.equal(isBloodbath(roll), true); // rolls of the simple mode have no `deadly`
  assert.equal(isBloodbath({ ...roll, deadly: true }), false);
  assert.equal(isBloodbath({ ...roll, base: 4, deadly: true }), true);
  assert.equal(describe({ ...roll, deadly: true, injury: -2 }), 'Deadly, injury\u00a0−2');
  assert.equal(remark({ base: 2, mod: 1, dice }), '');
  assert.equal(remark({ base: 2, mod: 1, dice, kind: 'hit' }), 'Action');
  assert.equal(remark({ base: 2, mod: 1, dice, kind: 'injury', injury: -2 }), 'Injury −2');
});

test('the shares of the results always fill the whole strip', () => {
  for (const kind of ['hit', 'injury']) for (let mod = -8; mod <= 8; mod++) for (let shift = kind === 'hit' ? 0 : -3; shift <= (kind === 'hit' ? 0 : 6); shift++) {
    const parts = shares(forecast({ kind, base: 2, mod, shift }));
    assert.ok(Math.abs(parts.reduce((sum, { p }) => sum + p, 0) - 1) < 1e-9);
  }
  const hit = shares(forecast({ kind: 'hit', base: 2, mod: 0, shift: 0 }));
  assert.deepEqual(hit.map(({ name, p }) => [name, Math.round(p * 36)]), [['Failure', 15], ['Success', 20], ['Critical success', 1]]);
});

test('the likeliest result is the one with the largest percentage', () => {
  const top = (roll) => likeliest(forecast(roll));
  assert.deepEqual(top({ kind: 'hit', base: 2, mod: 0, shift: 0 }).sort(), ['Critical success', 'Success']);
  assert.deepEqual(top({ kind: 'hit', base: 2, mod: -2, shift: 0 }), ['Failure']);
  assert.deepEqual(top({ kind: 'injury', base: 2, mod: 0, shift: 0 }), ['Minor Hit']);
  assert.deepEqual(top({ kind: 'injury', base: 3, mod: 0, shift: 0 }), ['Out of Action']);
});

test('a Bloodbath and a DEADLY weapon bring their own dice', () => {
  assert.equal(ownDice({ base: 2 }), null);
  assert.equal(ownDice({ base: 3 }), 'blood');
  assert.equal(ownDice({ base: 3, deadly: true }), 'deadly');
  assert.equal(ownDice({ base: 4, deadly: true }), 'blood');
});

test('every result has a colour of its own, on the page and in the fire', async () => {
  const { readFileSync } = await import('node:fs');
  const read = (file) => readFileSync(new URL(`../app/${file}`, import.meta.url), 'utf8');
  const tones = new Set([['hit', [2, 7, 12]], ['injury', [0, 2, 7, 9]]].flatMap(([kind, totals]) => totals.map((t) => outcome(kind, t).tone)));
  assert.equal(tones.size, 4);
  for (const tone of tones) {
    assert.match(read('outcome.css'), new RegExp(`\\[data-came="${tone}"\\] \\{ --came:`));
    assert.match(read('js/themes.js'), new RegExp(`\\n  ${tone}: \\[\\[`));
  }
});

test('the modifiers are worth the difference from the same dice without them', () => {
  assert.deepEqual(gains(forecast({ kind: 'hit', base: 2, mod: 2, shift: 0 })), { 'Critical success': 10, Success: 33, Failure: -33 });
  assert.deepEqual(gains(forecast({ kind: 'injury', base: 2, mod: 0, shift: -1 })), { 'Out of Action': -11, Down: -6, 'Minor Hit': 14, 'No Effect': 3 });
  assert.deepEqual(gains(forecast({ kind: 'hit', base: 2, mod: 0, shift: 0 })), {});
});

test('the Chances view compares this roll with the ones a tap away', () => {
  const out = (line) => Math.round(line.shares.find(({ name }) => name === 'Out of Action').p * 1000) / 10;
  const plain = compare({ kind: 'injury', base: 2, mod: 0, shift: 0 });
  assert.deepEqual(plain.lines.map(({ mod, now }) => [mod, now]), [[-1, false], [0, true], [1, false], [2, false]]);
  assert.deepEqual(plain.lines.map(out), [10.6, 27.8, 52.3, 69.4]);
  for (const mod of [-8, -7, 6, 7, 8]) {
    const { lines } = compare({ kind: 'hit', base: 2, mod, shift: 0 });
    assert.deepEqual(lines.filter(({ now }) => now).map((line) => line.mod), [mod]);
    assert.ok(lines.every((line) => Math.abs(line.mod) <= 8));
  }
});

test('the figures over them agree with those under the chart', () => {
  for (const kind of ['hit', 'injury']) for (const mod of [-2, 0, 1, 3]) {
    const drawn = forecast({ kind, base: 2, mod, shift: 0 }), [good, best] = goals(drawn);
    assert.ok(Math.abs(good.p - atLeast(drawn.chances, 7)) < 1e-12);
    assert.ok(Math.abs(best.gain - (gains(drawn)[kind === 'hit' ? 'Critical success' : 'Out of Action'] ?? 0)) < 1e-9);
  }
});

test('a Bloodbath costs three Blood Markers on a target that is Down, six on any other', () => {
  const others = (roll) => compare({ kind: 'injury', shift: 0, ...roll }).others.map((o) => [o.cost, o.base, o.mod, o.short]);
  for (const [mod, three, six] of [[-2, -2, -2], [0, 0, 0], [2, 0, 0], [3, 0, 0], [4, 1, 0], [6, 3, 0], [7, 4, 1], [8, 5, 2]]) {
    assert.deepEqual(others({ base: 2, mod }), [[3, 3, three, mod < 3], [6, 3, six, mod < 6]]);
    assert.deepEqual(others({ base: 3, mod, deadly: true }), [[3, 4, three, mod < 3], [6, 4, six, mod < 6]]); // a DEADLY weapon keeps its own die
  }
  assert.deepEqual(others({ base: 3, mod: 1 }), [[3, 2, 4, false], [6, 2, 7, false]]);
  assert.deepEqual(others({ base: 4, mod: 0, deadly: true }), [[3, 3, 3, false], [6, 3, 6, false]]);
  assert.deepEqual(others({ base: 3, mod: 7 }), [[3, 2, 8, false], [6, 2, 8, false]]); // the counter stops at +8D
  assert.deepEqual(compare({ kind: 'hit', base: 2, mod: 3, shift: 0 }).others, []);
});
