/**
 * VAMS Service Worker
 * Pre-caches local app shell assets and caches visited CDN libraries and map tiles
 * so field staff can continue inspecting and updating records in low-connectivity areas.
 */
const SHELL_CACHE = "vams-shell-v2";
const RUNTIME_CACHE = "vams-runtime-v1";
const TILE_CACHE = "vams-tiles-v1";

// Resolve relative shell paths cleanly whether hosted at "/" or a subpath ("./")
const BASE_URL = new URL("./", self.location.href).href;
const resolveAssetUrl = (assetPath) => new URL(assetPath, BASE_URL).href;

const SHELL_ASSETS = [
  "./",
  "./index.html",
  "./login.html",
  "./manifest.json",
  "./assets/css/style.css",
  "./assets/icons/vams-icon.svg",
  "./assets/js/translations.js",
  "./assets/js/storage.js",
  "./assets/js/auth.js",
  "./assets/js/notifications.js",
  "./assets/js/dashboard.js",
  "./assets/js/assets.js",
  "./assets/js/maintenance.js",
  "./assets/js/map.js",
  "./assets/js/qr.js",
  "./assets/js/reports.js",
  "./assets/js/app.js"
];

// Optional modules/datasets cached on best-effort basis so a missing file never fails SW install
const OPTIONAL_ASSETS = [
  "./assets/js/geography.js",
  "./assets/js/import.js",
  "./assets/data/villages_lgd.js",
  "./assets/data/data_sources.js"
];

const CDN_ASSETS = [
  "https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css",
  "https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css",
  "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css",
  "https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js",
  "https://cdn.jsdelivr.net/npm/chart.js@4.4.4/dist/chart.umd.min.js",
  "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js",
  "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.3/jspdf.plugin.autotable.min.js"
];

async function cacheAssetSafely(cache, assetUrl, fetchOptions = {}) {
  try {
    const res = await fetch(assetUrl, fetchOptions);
    if (res && res.ok) {
      await cache.put(assetUrl, res);
      return true;
    }
  } catch (_) {
    // Best-effort caching: ignore unreachable or missing optional/CDN resources
  }
  return false;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then(async (cache) => {
      await cache.addAll(SHELL_ASSETS.map(resolveAssetUrl));
      await Promise.allSettled(
        OPTIONAL_ASSETS.map((path) => cacheAssetSafely(cache, resolveAssetUrl(path)))
      );
      // Warm CDN cache on best-effort basis so offline startup still succeeds even if a CDN is unreachable during install
      await Promise.allSettled(
        CDN_ASSETS.map((url) => cacheAssetSafely(cache, url, { mode: "cors" }))
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  const validCaches = new Set([SHELL_CACHE, RUNTIME_CACHE, TILE_CACHE]);
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => !validCaches.has(k)).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // OpenStreetMap tiles: network-first with cache fallback for previously visited village areas
  if (url.hostname.endsWith("tile.openstreetmap.org")) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(TILE_CACHE).then((cache) => cache.put(request, copy));
          }
          return res;
        })
        .catch(async () => (await caches.match(request)) || Response.error())
    );
    return;
  }

  // Same-origin app shell & navigation requests: cache-first with background refresh
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((res) => {
            if (res && res.ok) {
              const copy = res.clone();
              caches.open(SHELL_CACHE).then((cache) => cache.put(request, copy));
            }
            return res;
          })
          .catch(async () => {
            if (cached) return cached;
            if (request.mode === "navigate") {
              return (
                (await caches.match(request, { ignoreSearch: true })) ||
                (await caches.match(resolveAssetUrl("./index.html"))) ||
                (await caches.match(resolveAssetUrl("./"))) ||
                Response.error()
              );
            }
            return (await caches.match(request, { ignoreSearch: true })) || Response.error();
          });

        return cached || networkFetch;
      })
    );
    return;
  }

  // External CDN assets (fonts, CSS, JS): cache-first, falling back to network and storing in runtime cache
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((res) => {
          if (res && (res.ok || res.type === "opaque")) {
            const copy = res.clone();
            caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
          }
          return res;
        })
        .catch(() => cached || Response.error());
    })
  );
});
