import test from 'node:test';
import assert from 'node:assert/strict';
import { commaDecimals, day, toCsv } from '../app/js/export.js';

const at = new Date(2026, 11, 24, 21, 5, 9).getTime();
const miss = { at, base: 2, mod: 2, injury: 0, dice: [1, 2, 3, 2], kept: [1, 2], total: 5, kind: 'hit', deadly: false, player: 2 };
const bath = { at, base: 4, mod: 0, injury: -1, dice: [6, 5, 4, 3], kept: [0, 1, 2, 3], total: 17 };

test('one line for each roll, games numbered from the oldest', () => {
  const lines = toCsv([{ rolls: [miss] }, { rolls: [] }, { rolls: [bath] }]).trimEnd().split('\r\n');
  assert.equal(lines.length, 3);
  assert.equal(lines[1], '1,2026-12-24,21:05:09,Heretics,Action,no,no,2,0,1 2 3 2,2 3,5,91,unlucky');
  assert.match(lines[2], /^2,2026-12-24,21:05:09,,,yes,yes,0,-1,6 5 4 3,6 5 4 3,17,/);
  for (const line of lines) assert.equal(line.split(',').length, 14);
});

test('a single D6 has no chance of 7 or more', () => {
  const line = toCsv([{ rolls: [{ at, base: 1, mod: 0, injury: 0, dice: [5], kept: [0], total: 5, kind: 'die' }] }]).split('\r\n')[1];
  assert.equal(line, '1,2026-12-24,21:05:09,,D6,no,no,0,0,5,5,5,,');
});

test('semicolons where decimals take a comma', () => {
  assert.equal(commaDecimals('it-IT'), true);
  assert.equal(commaDecimals('en-GB'), false);
  const line = toCsv([{ rolls: [{ ...miss, mod: 1, dice: [1, 2, 3] }] }], true).split('\r\n')[1];
  assert.match(line, /;80,6;unlucky$/);
  assert.equal(line.split(';').length, 14);
});

test('the date is the one on the phone', () => assert.equal(day(at), '2026-12-24'));
