const VERSION = "schmankerl-11";
const BILDER = "schmankerl-bilder"; // bleibt über Updates erhalten
const SDK = ["app", "firestore", "auth"].map(m => `https://www.gstatic.com/firebasejs/12.12.1/firebase-${m}.js`);
const ASSETS = ["./", "manifest.json", "logo.webp", "icons/icon-192.png", ...SDK];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS.map(a => new Request(a, {cache: "reload"})))));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("schmankerl-") && k !== VERSION && k !== BILDER).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Netz zuerst; antwortet es nach 3 s nicht oder gar nicht, gilt der Cache
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  const eigen = url.origin === location.origin;
  if(e.request.method !== "GET" || !(eigen || url.hostname === "www.gstatic.com")) return;
  const netz = fetch(e.request, eigen ? {cache: "no-cache"} : undefined);
  e.waitUntil(netz.then(antwort => {
    if(!antwort.ok) return;
    const kopie = antwort.clone();
    return caches.open(url.pathname.includes("/bilder/") ? BILDER : VERSION).then(c => c.put(e.request, kopie));
  }).catch(() => {}));
  const ausCache = () => caches.match(e.request, {ignoreSearch: eigen});
  const geduld = new Promise(weiter => setTimeout(weiter, 3000)).then(ausCache).then(treffer => treffer ?? netz);
  e.respondWith(Promise.race([netz, geduld]).catch(() => ausCache().then(treffer => treffer ?? Response.error())));
});
