import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const app = new URL('../app/', import.meta.url);

test('the offline copy lists every file the app uses', () => {
  const listed = readFileSync(new URL('sw.js', app), 'utf8')
    .match(/FILES = \[([^\]]+)\]/)[1].match(/'[^']+'/g).map((s) => s.slice(1, -1)).filter((f) => f !== './');
  const present = readdirSync(app, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && !/^\.|^sw\.js$|\.txt$|\.svg$/.test(f.name))
    .map((f) => `${f.parentPath ?? f.path}/${f.name}`.replace(/\/+/g, '/').split('/app/').at(-1));
  assert.deepEqual(listed.sort(), present.sort());
});
