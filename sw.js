// Advent 2027 · Service Worker (ihre App)
// VERSION bei jeder Änderung hochzählen!
const VERSION = "m5-5";
const PREFIX = "advent27-app-" + new URL(self.registration.scope).pathname + "|"; // je Repo getrennt (TEST und LIVE teilen sich die Herkunft)
const CACHE = PREFIX + VERSION;
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })))));
});
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener("message", (e) => { if (e.data === "skipWaiting") self.skipWaiting(); });

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;  // Worker-API nie cachen
  const scope = new URL(self.registration.scope);
  if (!url.pathname.startsWith(scope.pathname) || url.pathname.startsWith(scope.pathname + "werkstatt/")) return;
  if (/\/(content|portrait)\.enc$/.test(url.pathname)) {  // Inhalte und Puzzle-Bild: Netz zuerst, sonst Cache
    e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); } return r; })
      .catch(() => caches.match(e.request)));
    return;
  }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)));
});

// ---- Push (ohne Inhalt: neutraler Text) ----
self.addEventListener("push", (e) => {
  e.waitUntil(self.registration.showNotification("Advent 2027", { body: "Neuigkeiten in deinem Kalender ✨", icon: "icon-192.png", badge: "icon-192.png", tag: "kalender27" }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) if (c.url.startsWith(self.registration.scope) && !c.url.includes("/werkstatt/")) { await c.focus(); c.postMessage({ type: "push-open" }); return; }
    await self.clients.openWindow(self.registration.scope + "?n=1");
  })());
});
