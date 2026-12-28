import test from 'node:test';
import assert from 'node:assert/strict';
import { createUpdate } from '../app/js/update.js';

const target = (more = {}) => Object.assign(new EventTarget(), more);
const later = () => new Promise((done) => setTimeout(done, 5));

function setting({ waiting = null, onUpdate = () => {} } = {}) {
  const heard = [], workers = target({ controller: {} }), page = target({ hidden: false });
  const copy = target({ waiting, installing: null, updates: 0, async update() { this.updates++; await onUpdate(copy); } });
  const out = { heard, workers, page, copy, reloads: 0, time: 0 };
  out.tap = createUpdate({ workers, page, register: async () => copy, tell: (s) => heard.push(s), reload: () => out.reloads++, now: () => out.time });
  return out;
}
const worker = (state, workers) => target({ state, postMessage(message) { this.got = message; workers?.().dispatchEvent(new Event('controllerchange')); } });

test('with nothing new it says so and leaves the page alone', async () => {
  const s = setting();
  await s.tap();
  assert.deepEqual([s.heard, s.reloads, s.copy.updates], [['checking', 'latest'], 0, 1]);
});

test('a new version is fetched, takes over and opens at once', async () => {
  let s;
  const fresh = worker('installing', () => s.workers);
  s = setting({ onUpdate(copy) {
    copy.installing = fresh;
    setTimeout(() => { copy.installing = null; copy.waiting = fresh; fresh.state = 'installed'; fresh.dispatchEvent(new Event('statechange')); }, 2);
  } });
  await s.tap();
  assert.deepEqual([s.heard, fresh.got, s.reloads], [['checking', 'loading'], 'take over', 1]);
});

test('one that has already arrived is announced and needs no network', async () => {
  let s;
  const fresh = worker('installed', () => s.workers);
  s = setting({ waiting: fresh });
  await later();
  assert.deepEqual(s.heard, ['ready']);
  await s.tap();
  assert.deepEqual([s.copy.updates, s.reloads], [0, 1]);
});

test('without a network, or if it breaks off, it can be tried again', async () => {
  const s = setting({ onUpdate() { throw new TypeError('offline'); } });
  await s.tap();
  await s.tap();
  assert.deepEqual(s.heard, ['checking', 'offline', 'checking', 'offline']);
  const broken = setting({ onUpdate(copy) { copy.installing = worker('redundant'); } });
  await broken.tap();
  assert.deepEqual([broken.heard.at(-1), broken.reloads], ['failed', 0]);
});

test('an app left open looks for news when it comes back, once an hour at most', async () => {
  const s = setting(), back = () => s.page.dispatchEvent(new Event('visibilitychange'));
  await later();
  back();
  s.time = 3600001;
  back();
  back();
  assert.equal(s.copy.updates, 1);
});
