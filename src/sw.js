/* Офлайн-shell сайта «Интерактивная VR-модель МТЗ 82.1».
   Версию подставляет tools/build.py при сборке (хеш стилей/скриптов),
   поэтому после каждого изменения файлов кэш обновляется сам. */

const VERSION = "__SW_VERSION__";
const PREFIX = "mtz-";
const CACHE = PREFIX + VERSION;
const RUNTIME = PREFIX + "runtime-" + VERSION;
const MODEL_URLS = new Set(
  ["tractor.glb", "plow.glb", "blade.glb", "trailer.glb", "mower.glb"].map(
    (name) => new URL(`./models/${name}`, self.registration.scope).href
  )
);

async function storeRuntime(request, response) {
  const cache = await caches.open(RUNTIME);
  await cache.put(request, response);
  const keys = await cache.keys();
  if (keys.length > 40) {
    await Promise.all(keys.slice(0, keys.length - 40).map((key) => cache.delete(key)));
  }
}

self.addEventListener("message", (event) => {
  const data = event.data;
  if (data?.type === "ACTIVATE_UPDATE") {
    event.waitUntil(self.skipWaiting());
    return;
  }
  if (data?.type !== "CACHE_MODEL" || !(data.buffer instanceof ArrayBuffer)) return;

  const url = new URL(data.url, self.location.href);
  if (!MODEL_URLS.has(url.href) || data.buffer.byteLength === 0) return;

  const response = new Response(data.buffer, {
    status: 200,
    headers: { "Content-Type": "model/gltf-binary" },
  });
  event.waitUntil(
    storeRuntime(new Request(url.href), response).catch((error) => {
      console.error("[MTZ SW] Could not cache a successfully parsed model", error);
    })
  );
});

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
  "./assets/draco/draco_wasm_wrapper.js",
  "./assets/draco/draco_decoder.wasm",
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
      .then((cache) =>
        Promise.allSettled(
          CORE.map((url) => cache.add(new Request(url, { cache: "reload" })))
        )
      )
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
    const navigation = fetch(new Request(request, { cache: "no-cache" }));
    event.waitUntil(
      navigation
        .then((response) => {
          if (!response.ok) return undefined;
          const copy = response.clone();
          return caches
            .open(CACHE)
            .then((cache) => cache.put(request, copy))
            .catch((error) => console.error("[MTZ SW] Navigation cache write failed", error));
        })
        .catch(() => undefined)
    );
    event.respondWith(
      navigation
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
  const cachedResponse = caches.match(request);
  const networkRequest = new Request(request, { cache: "reload" });
  const networkResponse = cachedResponse.then(async (cached) => {
    if (cached) return null;
    const response = await fetch(networkRequest);
    return { response, cacheCopy: response.clone() };
  });
  const cacheWrite = networkResponse
    .then(
      (result) => {
        if (!result || result.response.status !== 200) return undefined;
        return storeRuntime(request, result.cacheCopy);
      },
      () => undefined
    )
    .catch((error) => console.error("[MTZ SW] Runtime cache write failed", error));
  event.waitUntil(cacheWrite);
  event.respondWith(
    Promise.all([cachedResponse, networkResponse])
      .then(([cached, network]) => cached || network?.response || Response.error())
      .catch(() => Response.error())
  );
});
