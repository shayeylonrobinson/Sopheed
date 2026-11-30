importScripts("./version.js?v=18");
const CACHE_NAME = `sopheed-v${self.APP_CACHE_VERSION}`;
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./styles.css?v=18",
  "./app.js",
  "./app.js?v=18",
  "./config.js",
  "./config.js?v=18",
  "./auth.js",
  "./auth.js?v=18",
  "./sync.js",
  "./sync.js?v=18",
  "./version.js",
  "./version.js?v=18",
  "./manifest.webmanifest",
  "./manifest.webmanifest?v=18",
  "./icons/icon.svg",
  "./icons/icon.svg?v=18",
  "./icons/icon-192.png",
  "./icons/icon-192.png?v=18",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) return;

  // Navigations go to the network first so a new deployment shows up right away.
  // Offline, fall back to the cached app shell.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request, { cache: "reload" })
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match("./index.html")))
    );
    return;
  }

  // Static assets also go to the network first. Cache-busted URLs (?v=18)
  // guarantee a fresh file after a deployment; the cache is the offline fallback.
  event.respondWith(
    fetch(request, { cache: "reload" })
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});
