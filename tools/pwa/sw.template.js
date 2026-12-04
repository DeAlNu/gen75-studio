// Gen75 Studio service worker. This file is only a template: at build time the plugin in
// tools/pwa/plugin.ts fills in VERSION and FILES and writes it out as dist/sw.js.
//
// Rules it follows:
// - Every app file is saved at install time, so the app runs without internet.
// - A new version waits. The page never reloads on its own, because that could happen in the
//   middle of a write to the keyboard; the user decides, through a SKIP_WAITING message.
// - Only same origin GET requests are served. Everything else goes to the network untouched.
// - A lost cache (removed while another tab still used this worker, or evicted by the browser)
//   is refilled without waiting for a new install.
'use strict';

const VERSION = '__VERSION__';
const FILES = __FILES__;
const PREFIX = 'gen75-studio-';
const CACHE = PREFIX + VERSION;

const scope = new URL(self.registration.scope);
const shell = new URL('index.html', scope);

const absolute = (path) => new URL(path, scope).href;

// Only the app root and index.html are answered with the app shell.
const isShellPath = (url) => url.pathname === scope.pathname || url.pathname === shell.pathname;

// cache: 'reload' bypasses the HTTP cache so files of one build never mix with another.
const precache = () =>
  caches.open(CACHE).then((cache) => cache.addAll(FILES.map((path) => new Request(absolute(path), { cache: 'reload' }))));

// Refill only when the cache is missing. Uses has(), not open(), because open() creates an empty cache.
const heal = () => caches.has(CACHE).then((exists) => (exists ? undefined : precache()));

// ignoreVary is required: the dev server answers with "Vary: Origin", and module scripts marked
// crossorigin send an Origin header the install time requests did not have. Without it the match
// misses and the page fails to load offline. Safe because each address has one content per version.
// Looks up through caches.match with cacheName so a lost cache is not recreated empty.
const lookup = (request) => caches.match(request, { cacheName: CACHE, ignoreVary: true });

self.addEventListener('install', (event) => {
  event.waitUntil(precache());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data.type !== 'string') return;
  const reply = event.ports && event.ports[0];
  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (data.type === 'VERSION' && reply) {
    reply.postMessage({ version: VERSION });
  } else if (data.type === 'HEAL') {
    const job = heal().then(
      () => true,
      () => false,
    );
    event.waitUntil(job);
    if (reply) job.then((ok) => reply.postMessage({ ok }));
  }
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== scope.origin) return;

  if (request.mode === 'navigate') {
    if (!isShellPath(url)) return;
    // The refill is not awaited: this load falls back to the network, the next one works offline.
    event.waitUntil(heal().catch(() => undefined));
    event.respondWith(lookup(shell.href).then((hit) => hit || fetch(request)));
    return;
  }

  event.respondWith(lookup(request).then((hit) => hit || fetch(request)));
});
