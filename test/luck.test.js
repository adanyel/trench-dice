import test from 'node:test';
import assert from 'node:assert/strict';
import { chance, count, fate, fateName, judge, luck } from '../app/js/luck.js';

const rolled = (mod, total, more) => ({ base: 2, mod, total, ...more });

test('the chance of 7 or more counts the dice and the injury modifier', () => {
  assert.ok(Math.abs(chance(rolled(0, 7)) - 21 / 36) < 1e-9);
  assert.ok(Math.abs(chance(rolled(0, 7, { injury: -3 })) - 6 / 36) < 1e-9);
  assert.ok(Math.abs(chance(rolled(2, 7)) - 0.91) < 0.001);
});

test('missing a likely roll is unlucky, making an unlikely one is lucky', () => {
  assert.equal(judge(rolled(1, 6)), 'unlucky');
  assert.equal(judge(rolled(2, 5)), 'unlucky');
  assert.equal(judge(rolled(-2, 7)), 'lucky');
  assert.equal(judge(rolled(0, 8, { base: 3, mod: 0 })), '');
  assert.equal(judge(rolled(0, 5, { base: 3 })), 'unlucky');
  assert.equal(judge(rolled(0, 7, { injury: -3 })), 'lucky');
});

test('what was likely to happen does not count', () => {
  for (const total of [2, 6, 7, 12]) assert.equal(judge(rolled(0, total)), '');
  assert.equal(judge(rolled(2, 12)), '');
  assert.equal(judge(rolled(-2, 2)), '');
  assert.equal(judge(rolled(-1, 8)), ''); // 32%: hard, but nothing strange
  assert.equal(judge(rolled(0, 6, { base: 3, injury: -2 })), ''); // 74%
});

test('a single D6 has no luck', () => {
  for (const total of [1, 6]) assert.equal(judge({ base: 1, mod: 0, injury: 0, kind: 'die', total }), '');
});

test('the least likely rolls come first', () => {
  const rolls = [rolled(1, 4), rolled(3, 6), rolled(2, 3), rolled(-2, 9), rolled(-3, 7), rolled(0, 2)];
  const found = luck(rolls);
  assert.deepEqual(found.unlucky.map((r) => r.mod), [3, 2, 1]);
  assert.deepEqual(found.lucky.map((r) => r.mod), [-3, -2]);
  assert.equal(count(found), '3 unlucky, 2 lucky');
  assert.equal(count(luck([])), '0 unlucky, 0 lucky');
});

test('an injury judges Down and Out of Action each on its own', () => {
  const said = (injury, total, more) => {
    const odd = fate({ kind: 'injury', base: 2, mod: 0, injury, total, ...more });
    return odd ? `${fateName(odd)} ${odd.goal}+ ${Math.round(odd.p * 100)}` : '';
  };
  assert.deepEqual([0, -1, -2, -3].map((armour) => said(armour, 9)), ['', 'Lucky 9+ 17', 'Lucky 9+ 8', 'Super lucky 9+ 3']);
  assert.deepEqual([0, -1, -2, -3].map((armour) => said(armour, 8)), ['', '', '', 'Lucky 7+ 17']);
  assert.equal(said(-3, 2), ''); // a Minor Hit is never lucky
  const blood = { base: 3 }, both = { base: 4, deadly: true };
  assert.deepEqual([6, 8, 9].map((total) => said(0, total, blood)), ['Unlucky 7+ 91', '', '']);
  assert.deepEqual([6, 8, 9].map((total) => said(0, total, both)), ['Unlucky 7+ 99', 'Unlucky 9+ 95', '']);
  assert.equal(said(0, 8, { ...both, kind: undefined }), 'Unlucky 9+ 95'); // the simple mode
});

test('an action is only made or missed', () => {
  const action = (mod, total) => fate({ kind: 'hit', base: 2, mod, injury: 0, total });
  assert.equal(action(3, 7), null); // 9 or more had 80%, but a success is a success
  assert.equal(action(0, 12), null);
  assert.equal(fateName(action(-2, 9)), 'Lucky');
  assert.equal(action(-2, 9).goal, 7);
  assert.equal(fateName(action(-5, 7)), 'Super lucky');
});
