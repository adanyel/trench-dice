import test from 'node:test';
import assert from 'node:assert/strict';
import { EFFECTS, coatFor, effectFor } from '../app/js/effects.js';
import { DICE } from '../app/js/looks.js';

test('any dice can be given any effect', () => {
  for (const { id: skin } of DICE) for (const { id, coat = null } of EFFECTS.slice(1)) {
    assert.equal(effectFor(skin, id), id);
    if (coat === null) assert.equal(coatFor(skin, id), null, `${skin} ${id}`);
  }
  assert.deepEqual(['blood', 'poison', 'molten'].map((id) => coatFor('marble', id)), [0, 1, 2]);
});

test('dice already wet with a liquid are not painted with it twice', () => {
  assert.deepEqual([coatFor('gore', 'blood'), coatFor('poison', 'poison')], [null, null]);
  assert.deepEqual([coatFor('gore', 'poison'), coatFor('poison', 'blood')], [1, 0]);
});

test('Marble, the first choice, gives off nothing of its own', () => {
  assert.equal(effectFor('marble', 'own'), null);
  assert.equal(coatFor('marble', 'own'), null);
});
