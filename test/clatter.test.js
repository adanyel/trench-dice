import test from 'node:test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { knock, VOICED } from '../app/js/clatter.js';
import { CALLS, another } from '../app/js/sound.js';
import { DICE } from '../app/js/looks.js';

test('every kind of dice has a sound that starts at once and dies out', () => {
  for (const skin of [...DICE.map(({ id }) => id), 'deadly']) {
    const data = knock(skin, 44100), peak = (list) => list.reduce((most, x) => Math.max(most, Math.abs(x)), 0);
    assert.ok(data.every(Number.isFinite), skin);
    assert.ok(Math.abs(peak(data) - 1) < 0.05, `${skin}: ${peak(data)}`);
    assert.ok(data.length <= 44100 * 0.65, `${skin} goes on too long`);
    assert.ok(peak(data.slice(0, 900)) > 0.4, `${skin} starts late`);
    assert.ok(peak(data.slice(-400)) < 0.1, `${skin} is cut short`);
  }
});

test('every kind of dice has a sound of its own', () => {
  assert.deepEqual([...VOICED].sort(), [...DICE.map(({ id }) => id), 'deadly'].sort());
  assert.ok(knock('brass', 44100).length > knock('bone', 44100).length);
});

test('nothing rings high once it has landed', () => {
  const rate = 44100;
  for (const skin of [...DICE.map(({ id }) => id), 'deadly']) {
    // After the first blow, what is left between 1.5 and 5 kHz against what is left under it.
    const tail = knock(skin, rate).slice(4410, 4410 + 4096);
    let high = 0, low = 0;
    for (let k = 10; k < 465; k++) {
      let re = 0, im = 0;
      tail.forEach((x, i) => { re += x * Math.cos((2 * Math.PI * k * i) / 4096); im += x * Math.sin((2 * Math.PI * k * i) / 4096); });
      if ((k * rate) / 4096 > 1500) high += re * re + im * im;
      else low += re * re + im * im;
    }
    assert.ok(high < low * 0.35, `${skin}: ${high / low}`);
  }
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
