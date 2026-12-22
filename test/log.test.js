import test from 'node:test';
import assert from 'node:assert/strict';
import { createLog, drift } from '../app/js/log.js';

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

test('drift compares each roll with its own average', () => {
  assert.equal(drift([]), 0);
  assert.equal(drift([seven]), 0);
  assert.ok(Math.abs(drift([{ base: 2, mod: -1, total: 7 }]) - 1.458) < 0.001);
  assert.equal(drift([{ base: 3, mod: 0, injury: -2, total: 8.5 }]), 0);
});
