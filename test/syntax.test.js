import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const folder = new URL('../app/js/', import.meta.url);

test('every script can be read by the browser', () => {
  for (const file of readdirSync(folder).filter((f) => f.endsWith('.js'))) {
    assert.doesNotThrow(() => execFileSync(process.execPath, ['--check', fileURLToPath(new URL(file, folder))], { stdio: 'pipe' }), file);
  }
});
