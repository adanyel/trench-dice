import test from 'node:test';
import assert from 'node:assert/strict';
import { knock, material } from '../app/js/clatter.js';
import { DICE } from '../app/js/looks.js';

test('every kind of dice has a sound that starts at once and dies out', () => {
  for (const skin of [...DICE.map(({ id }) => id), 'deadly']) {
    const data = knock(material(skin), 44100), peak = (list) => list.reduce((most, x) => Math.max(most, Math.abs(x)), 0);
    assert.ok(data.every(Number.isFinite), skin);
    assert.ok(Math.abs(peak(data) - 1) < 0.05, `${skin}: ${peak(data)}`);
    assert.ok(peak(data.slice(0, 900)) > 0.4, `${skin} starts late`);
    assert.ok(peak(data.slice(-400)) < 0.1, `${skin} is cut short`);
  }
});

test('metal rings, meat only thuds', () => {
  assert.equal(material('brass'), 'metal');
  assert.equal(material('blood'), 'flesh');
  assert.ok(knock('metal', 44100).length > knock('bone', 44100).length);
});
