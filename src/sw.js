/* Офлайн-shell сайта «Интерактивная VR-модель МТЗ 82.1».
   Версию подставляет tools/build.py при сборке (хеш стилей/скриптов),
   поэтому после каждого изменения файлов кэш обновляется сам. */

const VERSION = "__SW_VERSION__";
const PREFIX = "mtz-";
const CACHE = PREFIX + VERSION;
const RUNTIME = PREFIX + "runtime-" + VERSION;

const CORE = [
  "./",
  "./en/",
  "./assets/css/fonts.css",
  "./assets/css/site.css",
  "./assets/css/extra.css",
  "./assets/js/app.js",
  "./assets/js/config.js",
  "./assets/js/viewer.js",
  "./assets/js/chat.js",
  "./assets/js/chat-facts.js",
  "./static/favicon.svg",
  "./static/icon-192.png",
  "./static/apple-touch-icon.png",
  "./static/manifest.webmanifest",
  "./404.html",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      // Отдельные неудачи не должны ломать установку: страница всё равно откроется.
      .then((cache) => Promise.allSettled(CORE.map((url) => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(PREFIX) && key !== CACHE && key !== RUNTIME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  /* Навигация: сначала сеть (свежий HTML), при офлайне — кэш страницы. */
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(async () => {
          return (
            (await caches.match(request)) ||
            (await caches.match("./")) ||
            new Response("Офлайн: страница ещё не сохранена.", {
              status: 503,
              headers: { "Content-Type": "text/plain; charset=utf-8" },
            })
          );
        })
    );
    return;
  }

  /* Статика: кэш сначала, сеть — при промахе; модели и картинки кэшируются
     только после успешного ответа. Runtime-кэш ограничивается списком ресурсов. */
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          if (response.ok && !response.headers.get("Content-Encoding")?.includes("br")) {
            const copy = response.clone();
            caches.open(RUNTIME).then(async (cache) => {
              await cache.put(request, copy);
              const keys = await cache.keys();
              if (keys.length > 40) {
                await Promise.all(keys.slice(0, keys.length - 40).map((key) => cache.delete(key)));
              }
            });
          }
          return response;
        })
        .catch(() => cached || Response.error());
    })
  );
});
