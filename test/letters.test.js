import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { LETTERS, updated } from '../app/js/letters.js';

const css = readFileSync(new URL('../app/letters.css', import.meta.url), 'utf8');

test('every lettering has its typefaces, each with its licence', () => {
  for (const { id } of LETTERS) assert.ok(css.includes(`[data-letters="${id}"] { --title:`), id);
  for (const [, file] of css.matchAll(/url\(fonts\/([\w-]+)\.woff2\)/g)) {
    assert.ok(existsSync(new URL(`../app/fonts/${file}.woff2`, import.meta.url)), file);
    const family = file.replace(/-bold$/, '');
    assert.ok(['OFL', 'LICENSE'].some((kind) => existsSync(new URL(`../app/fonts/${kind}-${family}.txt`, import.meta.url))), `${family} has no licence`);
  }
});

test('the old usual looks give way to the new ones, any other choice stays', () => {
  assert.deepEqual(updated({ letters: 'trench', size: null, old: '100' }), { letters: null, size: null });
  assert.deepEqual(updated({ letters: 'rebel', size: null, old: '90' }), { letters: 'rebel', size: 100 });
  assert.deepEqual(updated({ letters: 'gore', size: null, old: '130' }), { letters: 'gore', size: 140 });
  assert.deepEqual(updated({ letters: 'trench', size: '80', old: null }), { letters: 'trench', size: '80' });
  assert.deepEqual(updated({ letters: null, size: null, old: null }), { letters: null, size: null });
});
