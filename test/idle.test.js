import assert from 'node:assert/strict';
import { test } from 'node:test';
import { REST_MS, whenIdle } from '../app/js/idle.js';

test('rests half a minute after the last touch, never while busy, and starts again at once', (t) => {
  let now = 0, busy = false;
  t.mock.timers.enable({ apis: ['setTimeout'] });
  t.mock.method(performance, 'now', () => now);
  const pass = (ms) => { for (; ms > 0; ms -= 500) { now += 500; t.mock.timers.tick(500); } };
  const page = new EventTarget(), said = [];
  whenIdle((on) => said.push(on), () => busy, page);
  pass(REST_MS - 1000);
  page.dispatchEvent(new Event('pointerdown'));
  pass(REST_MS - 1000);
  assert.deepEqual(said, []);
  pass(2000);
  assert.deepEqual(said, [true]);
  page.dispatchEvent(new Event('pointerdown'));
  assert.deepEqual(said, [true, false]);
  busy = true;
  pass(REST_MS * 2);
  assert.deepEqual(said, [true, false]);
  busy = false;
  pass(2000);
  assert.deepEqual(said, [true, false, true]);
});
