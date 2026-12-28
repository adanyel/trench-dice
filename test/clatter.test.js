import test from 'node:test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { knock, VOICED } from '../app/js/clatter.js';
import { CALLS, another } from '../app/js/sound.js';
import { DICE } from '../app/js/looks.js';

// The same chance at every run, or a test would fail now and then.
const seeded = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const chance = seeded(Number(process.env.SEED ?? 1));

test('every kind of dice has a sound that starts at once and dies out', () => {
  for (const skin of DICE.map(({ id }) => id)) {
    const data = knock(skin, 44100, chance), peak = (list) => list.reduce((most, x) => Math.max(most, Math.abs(x)), 0);
    assert.ok(data.every(Number.isFinite), skin);
    assert.ok(Math.abs(peak(data) - 1) < 0.05, `${skin}: ${peak(data)}`);
    assert.ok(data.length <= 44100 * 0.65, `${skin} goes on too long`);
    assert.ok(peak(data.slice(0, 900)) > 0.4, `${skin} starts late`);
    assert.ok(peak(data.slice(-400)) < 0.1, `${skin} is cut short`);
  }
});

test('every kind of dice has a sound of its own', () => {
  assert.deepEqual([...VOICED].sort(), DICE.map(({ id }) => id).sort());
  assert.ok(knock('brass', 44100).length > knock('bone', 44100).length);
});

test('no two kinds of dice sound the same', () => {
  // 14 bands of pitch by 12 slices of time, in dB, the mean of four knocks.
  const rate = 22050, bands = Array.from({ length: 14 }, (_, i) => 80 * 55 ** (i / 13)), slices = 12, long = Math.floor(rate * 0.05);
  const picture = (skin) => {
    const mean = new Float64Array(bands.length * slices);
    for (let take = 0; take < 4; take++) {
      const data = knock(skin, rate, chance), one = new Float64Array(mean.length);
      bands.forEach((hertz, b) => {
        const w = (2 * Math.PI * hertz) / rate, alpha = Math.sin(w) / 4;
        for (let i = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0; i < long * slices; i++) {
          const x = data[i] ?? 0, y = (alpha * (x - x2) + 2 * Math.cos(w) * y1 - (1 - alpha) * y2) / (1 + alpha);
          [x2, x1, y2, y1] = [x1, x, y1, y];
          one[b * slices + Math.floor(i / long)] += (y * y) / long;
        }
      });
      const loud = one.map((x) => 10 * Math.log10(x + 1e-7)), top = Math.max(...loud);
      loud.forEach((x, i) => { mean[i] += Math.max(-36, x - top) / 4; });
    }
    return mean;
  };
  const all = VOICED.map((skin) => [skin, picture(skin)]);
  all.forEach(([a, one], i) => all.slice(i + 1).forEach(([b, other]) => {
    const apart = Math.sqrt(one.reduce((sum, x, k) => sum + (x - other[k]) ** 2, 0) / one.length);
    assert.ok(apart > 2, `${a} and ${b}: ${apart.toFixed(1)} dB`); // two knocks of the same dice are about 1 apart
  }));
});

test('the blow is the loudest and nothing swells after it, or it sounds like a scratched record', () => {
  const rate = 22050, step = Math.floor(rate * 0.008);
  const energy = (list) => list.reduce((sum, x) => sum + x * x, 0);
  for (const skin of VOICED) {
    for (let take = 0; take < 4; take++) {
      const data = knock(skin, rate, chance), early = energy(data.slice(0, rate * 0.09)), after = energy(data.slice(rate * 0.09));
      assert.ok(after < early * 0.6, `${skin} goes on: ${after / early}`);
      const slices = Array.from({ length: Math.floor(data.length / step) }, (_, i) => energy(data.slice(i * step, (i + 1) * step)));
      assert.ok(slices.indexOf(Math.max(...slices)) < 6, `${skin} swells`);
    }
  }
});

test('nothing rings high once it has landed', () => {
  const rate = 44100;
  for (const skin of DICE.map(({ id }) => id)) {
    // After the first blow, what is left between 1.5 and 5 kHz against what is left under it.
    const tail = knock(skin, rate, chance).slice(4410, 4410 + 4096);
    let high = 0, low = 0;
    for (let k = 10; k < 465; k++) {
      let re = 0, im = 0;
      tail.forEach((x, i) => { re += x * Math.cos((2 * Math.PI * k * i) / 4096); im += x * Math.sin((2 * Math.PI * k * i) / 4096); });
      if ((k * rate) / 4096 > 1500) high += re * re + im * im;
      else low += re * re + im * im;
    }
    assert.ok(high <= low * 0.35, `${skin}: ${high / low}`);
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
