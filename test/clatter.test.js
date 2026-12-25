import test from 'node:test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { knock, material } from '../app/js/clatter.js';
import { CALLS, another } from '../app/js/sound.js';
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

test('the voice has every call it may pick and never repeats itself', () => {
  for (const event in CALLS) {
    const heard = new Set();
    let last;
    for (let i = 0; i < 2000; i++) {
      const call = another(event, last);
      assert.notEqual(call.file, last?.file);
      if (CALLS[event].length > 2) assert.notEqual(call.words, last?.words);
      heard.add(call.file);
      last = call;
    }
    assert.equal(heard.size, CALLS[event].length * 6);
    for (const file of heard) assert.ok(existsSync(new URL(`../app/voice/${file}.mp3`, import.meta.url)), file);
  }
});
