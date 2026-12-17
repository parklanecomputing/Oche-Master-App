/*
 * Oche Master service worker. It is a template: the build replaces the two placeholders below with the real
 * version and the list of files to keep, and writes the result to dist/sw.js (see src/sw/buildSw.ts).
 *
 * The strategy is "offline first": every file of the app is stored when the worker installs, so the app opens with
 * no connection from then on. A new build has a new version, which installs a new cache and deletes the old one.
 */
const VERSION = '1e127b627d12';
const FILES = ["apple-touch-icon.png","assets/index-DJ-1Cys6.js","assets/index-l-pJsMK8.css","icon-192.png","icon-512.png","icon-maskable-512.png","icon.svg","index.html","manifest.webmanifest"];
const CACHE = 'oche-' + VERSION;

// Paths are relative to where this worker lives, so the app works from any folder (a site root or a sub-path).
const scoped = (path) => new URL(path, self.registration.scope).href;

self.addEventListener('install', (event) => {
  // cache: 'reload' goes to the server, not the browser's own HTTP cache. A host such as GitHub Pages marks every file
  // fresh for ten minutes, so without this a new version installed soon after a visit stores the OLD files under its own name.
  const fresh = (path) => new Request(scoped(path), { cache: 'reload' });
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map(fresh))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('oche-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    // every page of this single-page app is the same document
    event.respondWith(caches.match(scoped('index.html'), { ignoreVary: true }).then((hit) => hit || fetch(request)));
    return;
  }

  // ignoreVary: a server may send "Vary: Origin" for module scripts, which would stop a file stored at install time matching
  event.respondWith(
    caches.match(request, { ignoreVary: true }).then(
      (hit) =>
        hit ||
        fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        }),
    ),
  );
});
