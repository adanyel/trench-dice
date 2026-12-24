import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { DICE } from '../app/js/looks.js';
import { PIPS, SIXES, faceArt, inkOn } from '../app/js/symbols.js';

const used = (art) => [...art.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
const exists = (file) => assert.ok(existsSync(new URL(`../app/${file}`, import.meta.url)), file);
const inks = new Set([...DICE.map((d) => d.id), 'deadly'].flatMap((skin) => [inkOn(skin, true), inkOn(skin, false)]));

test('every face shows its value, whatever the symbol', () => {
  for (const ink of inks) for (const { id } of PIPS) for (let value = 1; value <= 6; value++) {
    const art = faceArt(value, { pips: id, ink });
    const marks = id === 'dots' ? art.match(/<circle/g) : used(art);
    assert.equal(marks.length, value, `${id} ${value}`);
    used(art).forEach(exists);
  }
});

test('only the six gets a picture of its own', () => {
  for (const ink of inks) for (const { id } of SIXES.slice(1)) {
    assert.deepEqual(used(faceArt(6, { pips: 'skulls', six: id, ink })), [`pieces/carved/${ink}-${id}.webp`]);
    used(faceArt(6, { six: id, ink })).forEach(exists);
    assert.equal(faceArt(5, { pips: 'dots', six: id }), faceArt(5));
  }
});

test('an unknown choice falls back to dots', () => {
  assert.equal(faceArt(6, { pips: 'gone', six: 'gone' }), faceArt(6));
});

test('symbols are light on dark dice and dark on light ones', () => {
  assert.deepEqual(['bone', 'brass', 'marble', 'plague'].map((s) => inkOn(s)), Array(4).fill('dark'));
  assert.deepEqual([inkOn('iron'), inkOn('deadly'), inkOn('blood'), inkOn('plain', true), inkOn('plain', false)], ['pale', 'pale', 'gold', 'dark', 'pale']);
});
