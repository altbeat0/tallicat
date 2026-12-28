/* Offline support: keeps a full copy of the app on the phone.
   VERSION is filled in by "node tools/stamp.js". Run it after changing any file listed below. */
const VERSION = '3bdf231c5f';
const CACHE = 'tallykitten-' + VERSION;
const FILES = ['./', 'index.html', 'styles.css', 'logic.js', 'motion.js', 'lines.js', 'scenes.js', 'cat.js', 'app.js', 'manifest.json', 'fonts/nunito.woff2', 'icons/favicon-32.png', 'icons/favicon-96.png', 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  // Only this app's old copies: TallyCat can live on the same address.
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('tallykitten-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
