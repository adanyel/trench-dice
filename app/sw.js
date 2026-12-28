// Keeps a full copy of the app on the device, and always serves that one: offline and online it is the same.
// It never replaces the copy by itself. A new version is put in place by js/update.js, when somebody asks for it.
// Leave this file as it is if at all possible: browsers read it again each time the app is opened, and only a change here
// makes them do more than that.
const PREFIX = 'trench-dice-', CURRENT = `${PREFIX}current`;

// The version in use, null before the first copy is complete.
const inUse = async () => (await (await caches.open(CURRENT)).match('version'))?.text() ?? null;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    if (await inUse()) return; // there is a copy already: not a word to the network
    const list = await fetch('files.json', { cache: 'reload' });
    const { version, files } = await list.clone().json(), copy = await caches.open(PREFIX + version);
    await copy.addAll(Object.keys(files).map((file) => new Request(file, { cache: 'reload' })));
    await copy.put('files.json', list);
    await (await caches.open(CURRENT)).put('version', new Response(version));
  })());
});

// GitHub Pages shares one address between projects: only our own old copies go.
const tidy = async (version) => {
  if (!version) return;
  for (const key of await caches.keys()) if (key.startsWith(PREFIX) && key !== CURRENT && key !== PREFIX + version) await caches.delete(key);
};

let version = null; // read again each time the app is opened, so that a page never mixes two copies
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).pathname.endsWith('/files.json')) return;
  const opening = request.mode === 'navigate';
  event.respondWith((async () => {
    if (opening || !version) version = await inUse();
    const kept = version && !(new URL(request.url).search && !opening && request.cache === 'reload') // a file of the next version: see update.js
      && await (await caches.open(PREFIX + version)).match(request, { ignoreSearch: true });
    return kept || fetch(request);
  })());
  if (opening) event.waitUntil(inUse().then(tidy));
});
