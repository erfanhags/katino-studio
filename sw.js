// The large caption engine is cached only after someone chooses it.
const optional = (name) =>
  name.startsWith("vision_") ||
  name.includes(".jsep.") ||
  name === "transformers.min.js" ||
  name === "writer.js";
self.addEventListener("install", (e) =>
  e.waitUntil(
    caches
      .open(version)
      .then((c) => c.addAll(assets.filter((n) => !optional(n))))
      .then(() => self.skipWaiting()),
  ),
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
  const name =
    url.pathname.slice(new URL(self.registration.scope).pathname.length) ||
    "index.html";
  if (assets.includes(name))
    e.respondWith(
      caches.open(version).then(async (cache) => {
        const hit = await cache.match(name);
        if (hit) return hit;
        const response = await fetch(e.request);
        if (response.ok && optional(name))
          await cache.put(name, response.clone()).catch(() => {});
        return response;
      }),
    );
});
