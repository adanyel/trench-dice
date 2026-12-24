import test from 'node:test';
import assert from 'node:assert/strict';
import { PIPS, SIXES, faceArt, symbolSheet } from '../app/js/symbols.js';

const drawn = new Set([...symbolSheet().matchAll(/<symbol id="([^"]+)"/g)].map((m) => m[1]));
const used = (art) => [...art.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);

test('every face shows its value, whatever the symbol', () => {
  for (const { id } of PIPS) for (let value = 1; value <= 6; value++) {
    const art = faceArt(value, { pips: id });
    const marks = id === 'dots' ? art.match(/<circle/g) : used(art);
    assert.equal(marks.length, id === 'dots' ? value : 2 * value, `${id} ${value}`); // the edge of the cut draws them twice
    for (const name of used(art)) assert.ok(drawn.has(name), name);
  }
});

test('only the six gets a picture of its own', () => {
  for (const { id } of SIXES.slice(1)) {
    assert.deepEqual(used(faceArt(6, { pips: 'skulls', six: id })), [`mark-${id}`, `mark-${id}`]);
    assert.ok(drawn.has(`mark-${id}`), id);
    assert.equal(faceArt(5, { pips: 'dots', six: id }), faceArt(5));
  }
});

test('an unknown choice falls back to dots', () => {
  assert.equal(faceArt(6, { pips: 'gone', six: 'gone' }), faceArt(6));
});
