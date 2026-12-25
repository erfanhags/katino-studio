self.addEventListener("install", (e) =>
  e.waitUntil(caches.open(version).then((c) => c.addAll(assets))),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("katino-") && key !== version)
          await caches.delete(key);
      await clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || e.request.method !== "GET") return;
  const name = url.pathname.split("/").pop() || "index.html";
  if (assets.includes(name))
    e.respondWith(
      caches
        .open(version)
        .then(async (c) => (await c.match(name)) || fetch(e.request)),
    );
});
