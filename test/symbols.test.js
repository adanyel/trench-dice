import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { DICE } from '../app/js/looks.js';
import { PIPS, SIXES, faceArt, inkOn } from '../app/js/symbols.js';

const used = (art) => [...art.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
const exists = (file) => assert.ok(existsSync(new URL(`../app/${file}`, import.meta.url)), file);
const inks = new Set(DICE.map((d) => d.id).flatMap((skin) => [inkOn(skin, true), inkOn(skin, false)]));

test('every face shows its value, whatever the symbol', () => {
  for (const ink of inks) for (const { id } of PIPS) for (let value = 1; value <= 6; value++) {
    const art = faceArt(value, { pips: id, ink });
    const marks = id === 'dots' ? art.match(/<circle/g) : used(art);
    assert.equal(marks.length, value, `${id} ${value}`);
    used(art).forEach(exists);
  }
});

test('a colour of the player\'s own goes on dots and symbols alike, photographs included', () => {
  for (const ink of ['#c8281a', 'metal-silver']) for (const modelled of [true, false]) for (const { id } of PIPS) for (let value = 1; value <= 6; value++) {
    const art = faceArt(value, { pips: id, ink, modelled });
    assert.equal(used(art).length, value);
    used(art).forEach(exists); // the pale ones, until they are dyed
  }
});

test('what runs down a face goes around its dots', () => {
  for (let value = 1; value <= 6; value++) assert.match(faceArt(value, { coat: 1 }), new RegExp(`--liquid:1;--on:${value - 1}"`));
  assert.match(faceArt(6, { six: 'goat', coat: 0 }), /--on:6"/);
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

test('photographed dice have every face in their picture', () => {
  const cell = (art) => { const [, c, r] = art.match(/--column:(\d);--row:(\d)/); return 5 * r + +c; };
  for (let value = 1; value <= 6; value++) assert.equal(cell(faceArt(value, { modelled: true })), value - 1);
  SIXES.slice(1).forEach(({ id }, i) => {
    const art = faceArt(6, { six: id, modelled: true });
    assert.equal(cell(art), 6 + i);
    assert.match(art, new RegExp(`--six:${i}"`));
  });
  const skulls = faceArt(4, { pips: 'skulls', ink: 'dark', modelled: true });
  assert.equal(cell(skulls), 21); // also in dice.css, for dice not thrown yet
  assert.equal(used(skulls).length, 4);
  for (const { id } of DICE) if (!['bone', 'blood', 'plain'].includes(id)) exists(`pieces/dice/${id}.webp`);
});

test('only a six with a picture of its own glows', () => {
  for (const modelled of [true, false]) {
    assert.ok(faceArt(6, { six: 'goat', modelled }).includes('embers'));
    assert.ok(!faceArt(6, { modelled }).includes('embers'));
    assert.ok(!faceArt(5, { six: 'goat', modelled }).includes('embers'));
  }
});
