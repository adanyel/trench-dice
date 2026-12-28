import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createUpdate, watchNews } from '../app/js/update.js';

const hash = (text) => createHash('sha256').update(text).digest('hex').slice(0, 16);

// A device with version 1 on it, and a network with whatever is published.
async function setting(published, { broken } = {}) {
  const stores = new Map(), asked = [], heard = [], out = { stores, asked, heard, reloads: 0, controlled: true, network: true };
  const caches = {
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const store = stores.get(name);
      return { match: async (key) => store.get(key)?.clone(), put: async (key, value) => { store.set(key, value); } };
    },
    delete: async (name) => stores.delete(name),
  };
  const list = (version, files) => JSON.stringify({ version, files: Object.fromEntries(Object.entries(files).map(([f, text]) => [f, hash(text)])) });
  const first = { 'a.js': 'one', 'b.js': 'same' }, copy = await caches.open('trench-dice-v1');
  for (const [file, text] of Object.entries(first)) await copy.put(file, new Response(text));
  await copy.put('files.json', new Response(list('v1', first)));
  await (await caches.open('trench-dice-current')).put('version', new Response('v1'));
  out.version = async () => (await (await caches.open('trench-dice-current')).match('version')).text();
  out.tap = createUpdate({
    caches,
    async fetch(address) {
      if (address.startsWith('a.js')) await new Promise((done) => setTimeout(done, 20)); // a slow one: it must not speak after a failure
      if (!out.network) throw new TypeError('offline');
      const file = address.split('?')[0];
      asked.push(file);
      return new Response(file === 'files.json' ? list(published.version, published.files) : file === broken ? 'half' : published.files[file]);
    },
    ready: () => out.controlled,
    tell: (state) => { if (heard.at(-1) !== state) heard.push(state); },
    reload: () => out.reloads++,
  });
  return out;
}
const NEXT = { version: 'v2', files: { 'a.js': 'two', 'b.js': 'same', 'c.js': 'new' } };

test('it never asks the network by itself', async () => {
  const s = await setting(NEXT);
  await new Promise((done) => setTimeout(done, 5));
  assert.deepEqual([s.asked, s.heard, s.reloads], [[], [], 0]);
});

test('with nothing new a tap reads the list alone and leaves the page as it is', async () => {
  const s = await setting({ version: 'v1', files: { 'a.js': 'one', 'b.js': 'same' } });
  await s.tap();
  assert.deepEqual([s.asked, s.heard, s.reloads], [['files.json'], ['checking', 'latest'], 0]);
});

test('a tap downloads only what has changed, then opens the new version', async () => {
  const s = await setting(NEXT);
  await s.tap();
  assert.deepEqual([s.asked.sort(), s.heard, s.reloads, await s.version()], [['a.js', 'c.js', 'files.json'], ['checking', 'loading'], 1, 'v2']);
  const texts = await Promise.all(['a.js', 'b.js', 'c.js'].map((file) => s.stores.get('trench-dice-v2').get(file).clone().text()));
  assert.deepEqual(texts, ['two', 'same', 'new']);
});

test('if a file arrives wrong the old version stays whole', async () => {
  const s = await setting(NEXT, { broken: 'c.js' });
  await s.tap();
  await new Promise((done) => setTimeout(done, 40));
  assert.deepEqual([s.heard.at(-1), s.reloads, await s.version(), s.stores.has('trench-dice-v2')], ['failed', 0, 'v1', false]);
});

test('without a network it says so, and can be tried again', async () => {
  const s = await setting(NEXT);
  s.network = false;
  await s.tap();
  assert.deepEqual([s.heard, await s.version()], [['checking', 'offline'], 'v1']);
  s.network = true;
  await s.tap();
  assert.equal(await s.version(), 'v2');
});

test('a page that comes straight from the network is only opened again', async () => {
  const s = await setting(NEXT);
  s.controlled = false;
  await s.tap();
  assert.deepEqual([s.asked, s.reloads], [[], 1]);
});

test('a new version noticed by sw.js is mentioned, and no longer once it is in place', async () => {
  const store = new Map([['version', 'v1'], ['newest', 'v1']]), said = [];
  const caches = { open: async () => ({ match: async (key) => store.has(key) ? new Response(store.get(key)) : undefined }) };
  const worker = new EventTarget(), copy = Object.assign(new EventTarget(), { installing: null });
  const later = () => new Promise((done) => setTimeout(done, 5));
  await watchNews({ caches, copy, there: (is) => said.push(is) });
  copy.installing = worker;
  copy.dispatchEvent(new Event('updatefound'));
  store.set('newest', 'v2');
  worker.dispatchEvent(new Event('statechange'));
  await later();
  store.set('version', 'v2');
  worker.dispatchEvent(new Event('statechange'));
  await later();
  assert.deepEqual(said, [false, true, false]);
});
