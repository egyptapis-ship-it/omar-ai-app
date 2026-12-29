/* Omar AI - service worker.
   Makes the app installable and opens it with no network at all.
   The page itself is network-first so a new version shows up as soon as it is
   online. Everything else (artwork, icons, manifest) is stale-while-revalidate:
   the phone gets the cached copy straight away and the new file lands in the
   background, so replacing chat-bg.jpg, settings-bg.jpg, splash.jpg or an icon
   at the same path always reaches an installed phone on the next open.
   Bump CACHE when a deploy has to invalidate everything at once. */
const CACHE = "omar-ai-v3";
const SHELL = [
  "./",
  "index.html",
  "manifest.json",
  "icon.png",
  "icon-192.png",
  "icon-512.png",
  "chat-bg.jpg",
  "settings-bg.jpg",
  "splash.jpg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) =>
      Promise.all(SHELL.map((u) =>
        /* cache: "reload" so a new CACHE really starts from the network */
        fetch(new Request(u, { cache: "reload" }))
          .then((res) => (res && res.ok ? c.put(u, res) : null))
          .catch(() => null)
      ))
    ).catch(() => {}).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE && k.indexOf("omar-ai-") === 0).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  /* the page: network first, cache only as the offline copy */
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put("index.html", copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match("index.html").then((hit) => hit || caches.match("./")))
    );
    return;
  }

  /* everything else: stale-while-revalidate */
  event.respondWith(
    caches.open(CACHE).then((cache) =>
      cache.match(req).then((hit) => {
        const fresh = fetch(new Request(req, { cache: "no-cache" }))
          .then((res) => {
            if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
            return res;
          })
          .catch(() => hit);
        return hit || fresh;
      })
    )
  );
});
