import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { LETTERS } from '../app/js/letters.js';

const css = readFileSync(new URL('../app/letters.css', import.meta.url), 'utf8');

test('every lettering has its typefaces, each with its licence', () => {
  for (const { id } of LETTERS) assert.ok(css.includes(`[data-letters="${id}"] { --title:`), id);
  for (const [, file] of css.matchAll(/url\(fonts\/([\w-]+)\.woff2\)/g)) {
    assert.ok(existsSync(new URL(`../app/fonts/${file}.woff2`, import.meta.url)), file);
    const family = file.replace(/-bold$/, '');
    assert.ok(['OFL', 'LICENSE'].some((kind) => existsSync(new URL(`../app/fonts/${kind}-${family}.txt`, import.meta.url))), `${family} has no licence`);
  }
});
