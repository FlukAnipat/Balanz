const CACHE = "balanz-shell-v10";
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const response = await fetch("/");
    await cache.put("/", response.clone());
    const html = await response.text();
    const assets = [...new Set([...html.matchAll(/(?:src|href)="([^"]*\/_next\/static\/[^"]+)"/g)].map(match => match[1].replaceAll("&amp;", "&")))];
    await cache.addAll(["/icon.svg?v=2", "/icon-192.png?v=2", "/icon-512.png?v=2", "/icon-maskable-192.png?v=2", "/icon-maskable-512.png?v=2", "/apple-touch-icon.png?v=2", ...assets]);
  })());
  self.skipWaiting();
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith("balanz-") && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;
  // Cache static bundles as they are used, but never cache API or navigation responses with user data.
  if (new URL(event.request.url).pathname.startsWith("/api/")) return;
  event.respondWith(fetch(event.request).then(response => {
    if (response.ok && (event.request.mode === "navigate" || new URL(event.request.url).pathname.startsWith("/_next/static/"))) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE).then(cache => cache.put(event.request, copy)));
    }
    return response;
  }).catch(() => caches.match(event.request).then(cached => cached || (event.request.mode === "navigate" ? caches.match("/") : undefined)).then(response => response || Response.error())));
});
