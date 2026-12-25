import assert from 'node:assert/strict';
import { test } from 'node:test';
import { facing, sideOf, solidSides } from '../app/js/solid.js';

const drawn = (value) => solidSides(value).split('<svg class="facet"').slice(1);
const values = [1, 2, 3, 4, 5, 6].flatMap((tens) => [1, 2, 3, 4, 5, 6].map((units) => tens * 10 + units));
const numbers = (text) => text.match(/matrix3d\(([^)]*)\)/)[1].split(',').map(Number);

test('the D66 has every value from 11 to 66 once', () => {
  assert.deepEqual([...new Set(values.map(sideOf))].sort((a, b) => a - b), Array.from({ length: 36 }, (_, i) => i));
  const printed = [...solidSides(11).matchAll(/<text y="13">(\d\d)</g)].map((m) => +m[1]);
  assert.deepEqual(printed.sort((a, b) => a - b), values);
});

test('the side with the value rolled ends flat towards the player, with its number upright', () => {
  for (const value of values) {
    const side = numbers(drawn(value)[sideOf(value)]), turn = numbers(facing(value));
    assert.ok(drawn(value)[sideOf(value)].includes(`>${value}<`));
    const seen = (col) => [0, 1, 2].map((row) => [0, 1, 2].reduce((sum, k) => sum + turn[k * 4 + row] * side[col * 4 + k], 0));
    [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((axis, col) => seen(col).forEach((x, i) => assert.ok(Math.abs(x - axis[i]) < 1e-3, `${value}`)));
  }
});
