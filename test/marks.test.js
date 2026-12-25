import test from 'node:test';
import assert from 'node:assert/strict';
import { MARKS, armourLeft, bloodOf, diceOf, tags, toggle, withoutDice } from '../app/js/marks.js';

const pick = (...ids) => ids.reduce(toggle, []);

test('each modifier is worth what the rulebook says', () => {
  const worth = Object.fromEntries(Object.values(MARKS).flat().flatMap(({ of }) => of).filter(({ dice }) => dice).map(({ id, dice }) => [id, dice]));
  assert.deepEqual(worth, { cover: -1, far: -1, high: 1, dive: 1, offhand: -1, obstacle: -1, fear: -1, block: -1, floored: -1, critical: 1, prone: 1, keen: 1, shotgun: -1 });
});

test('modifiers add up, and a CRITICAL weapon makes +2D of a critical success', () => {
  assert.equal(diceOf(pick('cover', 'far', 'high')), -1);
  assert.deepEqual(pick('keen'), ['critical', 'keen']);
  assert.equal(diceOf(pick('keen')), 2);
  assert.deepEqual(pick('critical', 'keen', 'critical'), []); // no critical success, no extra die
  assert.deepEqual(pick('critical', 'keen', 'keen'), ['critical']);
});

test('shooting and melee leave each other out, and so do the two kinds of weapon against armour', () => {
  assert.deepEqual(pick('cover', 'floored', 'fear'), ['floored', 'fear']);
  assert.deepEqual(pick('prone', 'shotgun'), ['shotgun']);
  assert.deepEqual(pick('pierce', 'ignore'), ['ignore']);
});

test('armour pierced is one less and never under 0, armour ignored is nothing', () => {
  assert.deepEqual([0, 1, 2, 3].map((n) => armourLeft(n, ['pierce'])), [0, 0, 1, 2]);
  assert.deepEqual([0, 1, 2, 3].map((n) => armourLeft(n, ['ignore'])), [0, 0, 0, 0]);
  assert.equal(armourLeft(3, []), 3);
});

test('FIRE, GAS and SHRAPNEL add a marker each and never change the roll', () => {
  const list = pick('fire', 'gas', 'shrapnel');
  assert.deepEqual([bloodOf(list), diceOf(list)], [3, 0]);
  assert.deepEqual(withoutDice(pick('critical', 'fire')), ['fire']);
});

test('the labels', () => {
  const texts = (...given) => tags(...given).map(({ text }) => text);
  assert.deepEqual(texts(pick('keen', 'pierce', 'fire'), { armour: 2 }), ['Critical +2D', 'Armour −2, pierced: −1', '+1 Blood Marker']);
  assert.deepEqual(texts([], { injury: -1 }), ['Injury −1']);
  assert.deepEqual(texts([], { armour: 3 }), ['Armour −3']);
  assert.deepEqual(texts(pick('ignore'), { armour: 3 }), ['Armour ignored']);
  assert.deepEqual(texts(pick('cover', 'high'), { armour: 0 }), ['Cover −1D', 'Higher ground +1D']);
  assert.deepEqual(texts(pick('keen', 'fire', 'gas'), { armour: 2 }, true), ['+2 Blood Markers']);
});
