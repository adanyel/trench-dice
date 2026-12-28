import test from 'node:test';
import assert from 'node:assert/strict';
import { COLOURS, DICE, currentLook, effectOf, hue, ink, secondDice, secondLight, skinOf } from '../app/js/looks.js';

const light = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [low, high] = [light(a), light(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
};

test('letters stay readable on any colour the player picks', () => {
  const colours = Object.values(COLOURS).flatMap((c) => c.swatches);
  for (let r = 0; r < 256; r += 51) for (let g = 0; g < 256; g += 51) for (let b = 0; b < 256; b += 51) {
    colours.push(`#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`);
  }
  for (const colour of colours) assert.ok(contrast(colour, ink(colour)) >= 3.8, `${colour}: ${contrast(colour, ink(colour))}`);
});

test('hue and saturation', () => {
  assert.deepEqual(hue('#ff0000'), [0, 1]);
  assert.deepEqual(hue('#0000ff'), [240, 1]);
  assert.deepEqual(hue('#00ff00'), [120, 1]);
  assert.deepEqual(hue('#808080'), [0, 0]);
});

test('the second player starts with other dice and keeps their own once chosen', () => {
  assert.equal(secondDice({ skin: 'marble' }, { skin: null }).skin, 'lapis');
  assert.equal(secondDice({ skin: 'lapis' }, { skin: null }).skin, 'brass');
  assert.equal(secondDice({ skin: 'lapis' }, { skin: 'ember' }).skin, 'ember');
});

test('two players never get the same light, whatever dice they pick', () => {
  const dice = '#a3191a';
  for (const { id: a } of DICE) for (const { id: b } of DICE) {
    const first = DICE.find((d) => d.id === a), colour = first.strength ? first.tint ?? dice : null;
    const light = secondLight({ skin: a, dice }, { skin: b, dice });
    assert.notEqual(light?.colour ?? null, colour, `${a} and ${b}`);
  }
});

test('dice of similar colours still give two lights that differ', () => {
  const dice = '#a3191a';
  for (const [a, b] of [['bone', 'ember'], ['marble', 'ember'], ['iron', 'deadly'], ['iron', 'obsidian'], ['lapis', 'obsidian'], ['blood', 'ember']]) {
    const picked = DICE.find((d) => d.id === b);
    assert.notEqual(secondLight({ skin: a, dice }, { skin: b, dice }).colour, picked.tint, `${a} and ${b}`);
  }
  assert.equal(secondLight({ skin: 'bone', dice }, { skin: 'lapis', dice }).colour, '#2f5fd0');
});

test('a Bloodbath and a DEADLY weapon have dice of their own', () => {
  assert.deepEqual([skinOf(null), skinOf('blood'), skinOf('deadly')], ['marble', 'gore', 'deadly']);
});

test('normal rolls, a Bloodbath and a DEADLY weapon each have an effect of their own', () => {
  assert.deepEqual([null, 'blood', 'deadly'].map(effectOf), ['own', 'own', 'own']);
  assert.equal(currentLook().stain, 'own');
});
