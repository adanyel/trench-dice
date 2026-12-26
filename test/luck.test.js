import test from 'node:test';
import assert from 'node:assert/strict';
import { chance, count, judge, luck, rarity, reach } from '../app/js/luck.js';

const rolled = (mod, total, more) => ({ base: 2, mod, total, ...more });

test('the chance of 7 or more counts the dice and the injury modifier', () => {
  assert.ok(Math.abs(chance(rolled(0, 7)) - 21 / 36) < 1e-9);
  assert.ok(Math.abs(chance(rolled(0, 7, { injury: -3 })) - 6 / 36) < 1e-9);
  assert.ok(Math.abs(chance(rolled(2, 7)) - 0.91) < 0.001);
});

test('missing a likely roll is unlucky, making an unlikely one is lucky', () => {
  assert.equal(judge(rolled(1, 6)), 'unlucky');
  assert.equal(judge(rolled(2, 5)), 'unlucky');
  assert.equal(judge(rolled(-1, 7)), 'lucky');
  assert.equal(judge(rolled(0, 8, { base: 3, mod: 0 })), '');
  assert.equal(judge(rolled(0, 5, { base: 3 })), 'unlucky');
  assert.equal(judge(rolled(0, 7, { injury: -3 })), 'lucky');
});

test('what was likely to happen does not count', () => {
  for (const total of [2, 6, 7, 12]) assert.equal(judge(rolled(0, total)), '');
  assert.equal(judge(rolled(2, 12)), '');
  assert.equal(judge(rolled(-2, 2)), '');
});

test('a single D6 has no luck', () => {
  for (const total of [1, 6]) assert.equal(judge({ base: 1, mod: 0, injury: 0, kind: 'die', total }), '');
});

test('the least likely rolls come first', () => {
  const rolls = [rolled(1, 4), rolled(3, 6), rolled(2, 3), rolled(-1, 9), rolled(-2, 7), rolled(0, 2)];
  const found = luck(rolls);
  assert.deepEqual(found.unlucky.map((r) => r.mod), [3, 2, 1]);
  assert.deepEqual(found.lucky.map((r) => r.mod), [-2, -1]);
  assert.equal(count(found), '3 unlucky, 2 lucky');
  assert.equal(count(luck([])), '0 unlucky, 0 lucky');
});

test('how rare: a total this bad or worse, or this good or better', () => {
  assert.equal(rarity(rolled(2, 3)), '1 in 259'); // five ways in 1,296
  assert.equal(rarity(rolled(0, 2)), '1 in 36');
  assert.equal(rarity(rolled(-1, 12)), '1 in 216');
  assert.equal(rarity(rolled(0, 9, { injury: -3 })), '1 in 36');
  assert.equal(rarity(rolled(8, 2)), '1 in 60,466,176');
});

test('the words say which totals the rarity counts', () => {
  assert.equal(reach(rolled(-1, 8)), '8 or more');
  assert.equal(rarity(rolled(-1, 8)), '1 in 5'); // 42 in 216, while 8 alone is 19 in 216
  assert.equal(reach(rolled(2, 3)), '3 or less');
});
