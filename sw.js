const VERSION = "schmankerl-5";
const ASSETS = ["./", "manifest.json", "logo.webp", "icons/icon-192.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS.map(a => new Request(a, {cache: "reload"})))));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("schmankerl-") && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Netz zuerst, Cache nur als Offline-Ersatz
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  const eigen = url.origin === location.origin;
  if(e.request.method !== "GET" || !(eigen || url.hostname === "www.gstatic.com")) return;
  e.respondWith(fetch(e.request, eigen ? {cache: "no-cache"} : undefined).then(antwort => {
    if(antwort.ok){
      const kopie = antwort.clone();
      e.waitUntil(caches.open(VERSION).then(c => c.put(e.request, kopie)));
    }
    return antwort;
  }).catch(() => caches.match(e.request, {ignoreSearch: eigen}).then(treffer => treffer ?? Response.error())));
});
