import test from 'node:test';
import assert from 'node:assert/strict';
import { nameOf, sideOf } from '../app/js/log.js';
import { USUAL, isSeating } from '../app/js/seats.js';
import { swapped } from '../app/js/turn.js';

test('a saved table is only trusted when every player has a side', () => {
  for (const [count, seats] of Object.entries(USUAL)) assert.ok(isSeating(seats, Number(count)));
  assert.ok(isSeating(['N', 'N', 'F', 'F'], 4)); // two teams
  for (const [seats, count] of [[undefined, 2], ['NF', 2], [['N'], 2], [['N', 'X'], 2], [['N', 'toString'], 2]]) assert.ok(!isSeating(seats, count));
});

test('a page on its side asks the opposite of the screen', () => {
  assert.equal(swapped('(orientation: landscape) and (max-height: 500px) and (max-width: 740px)'), '(orientation: portrait) and (max-width: 500px) and (max-height: 740px)');
  assert.equal(swapped('(prefers-reduced-motion: reduce)'), '(prefers-reduced-motion: reduce)');
  assert.equal(swapped(swapped('(min-height: 501px)')), '(min-height: 501px)');
});

test('three or four players are numbered, two are the sides of the war', () => {
  const rolls = [{ player: 1 }, { player: 3 }];
  assert.equal(sideOf(rolls, 1), 'Player 1');
  assert.equal(sideOf([{ player: 1 }, { player: 2 }], 2), 'Heretics');
  assert.equal(nameOf({ rolls, names: { 3: 'Sara' } }, 3), 'Sara');
  assert.equal(nameOf({ rolls, names: { 3: 'Sara' } }, 2), 'Player 2');
});
