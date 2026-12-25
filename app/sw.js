// Keeps a full copy of the app on the device.
// VERSION must change with every publication; the new copy takes over at the next opening.
const VERSION = 'dev';
const PREFIX = 'trench-dice-';
const CACHE = PREFIX + VERSION;

const FILES = [
  './',
  'index.html',
  'style.css',
  'themes.css',
  'dice.css',
  'advanced.css',
  'glass.css',
  'iron.css',
  'letters.css',
  'side.css',
  'outcome.css',
  'manifest.webmanifest',
  'js/advanced.js',
  'js/awake.js',
  'js/chart.js',
  'js/dice.js',
  'js/effects.js',
  'js/export.js',
  'js/fire.js',
  'js/log.js',
  'js/letters.js',
  'js/luck.js',
  'js/looks.js',
  'js/odds.js',
  'js/main.js',
  'js/place.js',
  'js/rules.js',
  'js/scenes.js',
  'js/sound.js',
  'js/steady.js',
  'js/symbols.js',
  'js/themes.js',
  'js/throw.js',
  'js/words.js',
  'fonts/grenze.woff2',
  'fonts/grenze-gotisch.woff2',
  'fonts/pirata-one.woff2',
  'fonts/texturina.woff2',
  'fonts/germania-one.woff2',
  'fonts/special-elite.woff2',
  'fonts/im-fell-english.woff2',
  'fonts/im-fell-english-sc.woff2',
  'fonts/unifraktur-cook.woff2',
  'fonts/almendra.woff2',
  'fonts/almendra-bold.woff2',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'pieces/knob.webp',
  'pieces/roll.webp',
  'pieces/blood.webp',
  'pieces/plate.webp',
  'pieces/steel.webp',
  'pieces/iron.webp',
  'pieces/brass.webp',
  'pieces/obsidian.webp',
  'pieces/marble.webp',
  'pieces/plague.webp',
  'pieces/lapis.webp',
  'pieces/ember.webp',
  'pieces/carved/dark-bones.webp',
  'pieces/carved/dark-coffins.webp',
  'pieces/carved/dark-crosses.webp',
  'pieces/carved/dark-goat.webp',
  'pieces/carved/dark-holes.webp',
  'pieces/carved/dark-nails.webp',
  'pieces/carved/dark-pentagram.webp',
  'pieces/carved/dark-pentagrams.webp',
  'pieces/carved/dark-sigil.webp',
  'pieces/carved/dark-skull.webp',
  'pieces/carved/dark-skulls.webp',
  'pieces/carved/gold-bones.webp',
  'pieces/carved/gold-coffins.webp',
  'pieces/carved/gold-crosses.webp',
  'pieces/carved/gold-goat.webp',
  'pieces/carved/gold-holes.webp',
  'pieces/carved/gold-nails.webp',
  'pieces/carved/gold-pentagram.webp',
  'pieces/carved/gold-pentagrams.webp',
  'pieces/carved/gold-sigil.webp',
  'pieces/carved/gold-skull.webp',
  'pieces/carved/gold-skulls.webp',
  'pieces/carved/pale-bones.webp',
  'pieces/carved/pale-coffins.webp',
  'pieces/carved/pale-crosses.webp',
  'pieces/carved/pale-goat.webp',
  'pieces/carved/pale-holes.webp',
  'pieces/carved/pale-nails.webp',
  'pieces/carved/pale-pentagram.webp',
  'pieces/carved/pale-pentagrams.webp',
  'pieces/carved/pale-sigil.webp',
  'pieces/carved/pale-skull.webp',
  'pieces/carved/pale-skulls.webp',
  'photo/light.jpg',
  'photo/shape.jpg',
  'previews/front.jpg',
  'previews/fire.jpg',
  'previews/hell.jpg',
  'previews/land.jpg',
  'previews/glass.jpg',
  'previews/gun.jpg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) =>
    cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })))));
});

// GitHub Pages shares one address between projects: only remove our own old copies.
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((key) => key.startsWith(PREFIX) && key !== CACHE).map((key) => caches.delete(key)))));
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(caches.open(CACHE)
    .then((cache) => cache.match(event.request, { ignoreSearch: true }))
    .then((hit) => hit ?? fetch(event.request)));
});
