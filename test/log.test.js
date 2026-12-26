import test from 'node:test';
import assert from 'node:assert/strict';
import { createLog, nameOf, rollsOf, sideOf } from '../app/js/log.js';

const memory = (initial = {}) => {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
  };
};
const seven = { base: 2, mod: 0, dice: [4, 3], kept: [0, 1], total: 7 };

test('rolls survive a restart', () => {
  const storage = memory();
  createLog(storage).add(seven);
  const { current } = createLog(storage);
  assert.equal(current.rolls.length, 1);
  assert.deepEqual(current.rolls[0].dice, [4, 3]);
});

test('a new game keeps the old one', () => {
  const storage = memory();
  const log = createLog(storage, () => 1000);
  log.add(seven);
  log.newGame();
  log.newGame();
  assert.equal(log.current.rolls.length, 0);
  assert.equal(log.previous.length, 1);
  log.add(seven);
  log.newGame();
  assert.equal(new Set(log.previous.map((g) => g.id)).size, 2);
});

test('deleting removes only the chosen game', () => {
  let time = 0;
  const log = createLog(memory(), () => ++time);
  for (let i = 0; i < 3; i++) { log.add(seven); log.newGame(); }
  const [newest, middle, oldest] = log.previous;
  log.remove(middle.id);
  assert.deepEqual(log.previous, [newest, oldest]);
});

test('deleting the game being played leaves the one before it closed', () => {
  let time = 0;
  const log = createLog(memory(), () => ++time);
  log.add(seven);
  log.newGame();
  log.add(seven);
  const [before] = log.previous;
  log.remove(log.current.id);
  assert.equal(log.current.rolls.length, 0);
  log.add(seven);
  assert.deepEqual(log.previous, [before]);
  assert.equal(before.rolls.length, 1);
});

test('unreadable data is set aside, not lost', () => {
  for (const bad of ['{broken', '{"version":9}', '{"version":1,"games":[null]}']) {
    const storage = memory({ 'trench-dice': bad });
    createLog(storage, () => 5).add(seven);
    assert.equal(storage.data.get('trench-dice-unreadable-5'), bad);
  }
});

test('a full or blocked storage does not stop the rolls', () => {
  const blocked = { getItem() { throw new Error(); }, setItem() { throw new Error(); } };
  const log = createLog(blocked);
  log.add(seven);
  assert.equal(log.saved, false);
  assert.equal(log.current.rolls.length, 1);
});

test('rolls without a player belong to the first one', () => {
  const rolls = [seven, { ...seven, player: 1 }, { ...seven, player: 2 }];
  assert.equal(rollsOf(rolls, 1).length, 2);
  assert.equal(rollsOf(rolls, 2).length, 1);
});

test('a game keeps the sides it was played with', () => {
  assert.equal(sideOf([{}, { player: 2 }], 1), 'Faithful');
  assert.equal(sideOf([{}, { player: 2 }], 2), 'Heretics');
  const swapped = [{ player: 2, side: 'Heretics' }, { player: 1, side: 'Heretics' }];
  assert.equal(sideOf(swapped, 1), 'Heretics');
  assert.equal(sideOf(swapped, 2), 'Faithful');
});

test('names stay with their game', () => {
  const storage = memory();
  let time = 0;
  const log = createLog(storage, () => ++time);
  log.rename(undefined, { 1: ' Anna ', 2: '' }); // before the first roll
  assert.deepEqual(log.current.names, { 1: 'Anna' });
  log.add(seven);
  log.newGame();
  assert.equal(log.current.names, undefined);
  assert.equal(nameOf(log.previous[0], 1), 'Anna');
  assert.equal(nameOf(log.previous[0], 2), 'Heretics');
  log.rename(log.previous[0].id, { 1: 'Sara', 2: 'Luca' });
  assert.deepEqual(createLog(storage).previous[0].names, { 1: 'Sara', 2: 'Luca' });
});
