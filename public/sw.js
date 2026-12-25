const CACHE_NAME = "accident-reconstructor-v0.1.0";
const APP_SHELL = [
  "/accident-reconstructor/",
  "/accident-reconstructor/index.html",
  "/accident-reconstructor/manifest.webmanifest",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          // Other apps on this address keep their own caches.
          .filter(
            (key) =>
              key.startsWith("accident-reconstructor-") && key !== CACHE_NAME,
          )
          .map((key) => caches.delete(key)),
      ),
    ),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") {
    return;
  }
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request)),
  );
});
