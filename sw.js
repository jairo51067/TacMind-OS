// Modo sin conexión: primero la red (siempre lo último), y la copia guardada si no hay internet.
const CACHE = "tacmind-v2.0.0";
const SHELL = [
  "./", "./index.html", "./manifest.webmanifest", "./kb-manifest.json",
  "./css/tokens.css", "./css/app.css",
  "./js/theme-init.js", "./js/app.js", "./js/store.js", "./js/md-parser.js", "./js/md-render.js",
  "./js/prompt.js", "./js/seed-data.js",
  "./icons/icon-192.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(SHELL);
    try {
      const manifest = await (await fetch("./kb-manifest.json", { cache: "no-cache" })).json();
      await Promise.allSettled(manifest.files.map((f) => cache.add("./" + f)));
    } catch { /* los temas se guardarán al abrirlos */ }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin || url.pathname.includes("/api/")) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      else if (response.status === 404) await cache.delete(request);
      return response;
    } catch {
      return (await cache.match(request, { ignoreSearch: true })) ||
        (request.mode === "navigate" ? await cache.match("./index.html") : null) ||
        Response.error();
    }
  })());
});
