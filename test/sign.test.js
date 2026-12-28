import test from 'node:test';
import assert from 'node:assert/strict';
import { climbs, lowest } from '../app/js/sign.js';

// A cross, 11 x 11: the stem goes from 1 to 9, the arms are on row 3.
const SIZE = 11;
const cross = Uint8Array.from({ length: SIZE * SIZE }, (_, n) => {
  const x = n % SIZE, y = Math.floor(n / SIZE);
  return (x === 5 && y >= 1 && y <= 9) || (y === 3 && x >= 1 && x <= 9) ? 1 : 0;
});

test('a wet picture drips from its lowest points, the deepest first', () => {
  const [first, ...others] = lowest(cross, SIZE);
  assert.deepEqual(first, [5.5 / SIZE, 9.5 / SIZE]);
  assert.equal(others.length, 2);
  for (const [, v] of others) assert.equal(v, 3.5 / SIZE);
  assert.deepEqual(lowest(new Uint8Array(SIZE * SIZE), SIZE), []);
});

test('fire climbs from the upper edges of the picture and nowhere else', () => {
  const far = climbs(cross, SIZE), at = (x, y) => far[y * SIZE + x];
  assert.ok(at(2, 2) < at(2, 1) && at(2, 1) < at(2, 0));
  assert.equal(at(2, 6), 9); // under the arm
  assert.equal(at(0, 0), 9); // nothing below
});
