const RELEASE = "game-20261201-chart1111b";
const ASSETS = ["app-game-20261201-chart1111b/icon-180.png", "app-game-20261201-chart1111b/icon-192.png", "app-game-20261201-chart1111b/icon-512.png", "app-game-20261201-chart1111b/loading-city.png", "app-game-20261201-chart1111b/loading-coupe-paint.png", "app-game-20261201-chart1111b/loading-coupe-trim.png", "app-game-20261201-chart1111b/loading-font.ttf", "app-game-20261201-chart1111b/loading-luxury-paint.png", "app-game-20261201-chart1111b/loading-luxury-trim.png", "app-game-20261201-chart1111b/loading-road.png", "app-game-20261201-chart1111b/loading-sedan-paint.png", "app-game-20261201-chart1111b/loading-sedan-trim.png", "app-game-20261201-chart1111b/loading-taxi.png", "app-game-20261201-chart1111b/loading-wedge-paint.png", "app-game-20261201-chart1111b/loading-wedge-trim.png", "app-game-20261201-chart1111b/preview.png", "cinema-game-20261201-chart1111b/LICENSE-lightweight-charts.txt", "cinema-game-20261201-chart1111b/cinema.css", "cinema-game-20261201-chart1111b/cinema.mjs", "cinema-game-20261201-chart1111b/compositor.mjs", "cinema-game-20261201-chart1111b/crypto-feed.mjs", "cinema-game-20261201-chart1111b/cursor-default.png", "cinema-game-20261201-chart1111b/cursor-default.png.import", "cinema-game-20261201-chart1111b/cursor-hand-rest.png", "cinema-game-20261201-chart1111b/cursor-hand-rest.png.import", "cinema-game-20261201-chart1111b/cursor-hand.png", "cinema-game-20261201-chart1111b/cursor-hand.png.import", "cinema-game-20261201-chart1111b/drawing-geometry.mjs", "cinema-game-20261201-chart1111b/drawing-history.mjs", "cinema-game-20261201-chart1111b/drawing-permissions.mjs", "cinema-game-20261201-chart1111b/drawings.mjs", "cinema-game-20261201-chart1111b/futures-archive.mjs", "cinema-game-20261201-chart1111b/host-requests.mjs", "cinema-game-20261201-chart1111b/keyboard.mjs", "cinema-game-20261201-chart1111b/lightweight-charts.js", "cinema-game-20261201-chart1111b/market-peek-sources.json", "cinema-game-20261201-chart1111b/market-peek/chart.mjs", "cinema-game-20261201-chart1111b/market-peek/chart/indicator-band.mjs", "cinema-game-20261201-chart1111b/market-peek/chart/indicator-controls.mjs", "cinema-game-20261201-chart1111b/market-peek/chart/indicator-values.mjs", "cinema-game-20261201-chart1111b/market-peek/chart/scale-controls.mjs", "cinema-game-20261201-chart1111b/market-peek/chart/scale-math.mjs", "cinema-game-20261201-chart1111b/market-peek/controls.css", "cinema-game-20261201-chart1111b/market-peek/core.mjs", "cinema-game-20261201-chart1111b/market-peek/i18n.mjs", "cinema-game-20261201-chart1111b/market-peek/indicator-appearance.mjs", "cinema-game-20261201-chart1111b/market-peek/indicators.mjs", "cinema-game-20261201-chart1111b/market-peek/locales/en.mjs", "cinema-game-20261201-chart1111b/market-peek/markets/exchanges.mjs", "cinema-game-20261201-chart1111b/market-peek/markets/streams.mjs", "cinema-game-20261201-chart1111b/market-peek/trading/chart-lines.mjs", "cinema-game-20261201-chart1111b/market-peek/trading/line-labels.mjs", "cinema-game-20261201-chart1111b/market-peek/trading/model.mjs", "cinema-game-20261201-chart1111b/market-peek/trading/order-side.mjs", "cinema-game-20261201-chart1111b/market-peek/trading/position-return.mjs", "cinema-game-20261201-chart1111b/market-peek/trading/position-size.mjs", "cinema-game-20261201-chart1111b/market-peek/trading/symbols.mjs", "cinema-game-20261201-chart1111b/market-peek/trading/unit-control.mjs", "cinema-game-20261201-chart1111b/market-peek/window/geometry.mjs", "cinema-game-20261201-chart1111b/pens.mjs", "cinema-game-20261201-chart1111b/tool-menu.mjs", "cinema-game-20261201-chart1111b/view-state.mjs", "cinema-game-20261201-chart1111b/youtube-state.mjs", "cinema-game-20261201-chart1111b/youtube.mjs", "config.js", "game-20261201-chart1111b.audio.position.worklet.js", "game-20261201-chart1111b.audio.worklet.js", "game-20261201-chart1111b.js", "game-20261201-chart1111b.pck", "game-20261201-chart1111b.png", "game-20261201-chart1111b.wasm", "index.html", "manifest.webmanifest", "title-night.gif"];
/* Generated release manifest is prepended by package_pages.py. */
const CACHE_PREFIX = 'btc-office-app-';
const CACHE_NAME = CACHE_PREFIX + RELEASE;
const base = new URL('./', self.location.href);
const shell = new URL('index.html', base).href;
const allowed = new Set(ASSETS.map(path => new URL(path, base).href));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Limit concurrent copies of large runtime files on mobile.
    const queue = [...ASSETS];
    await Promise.all(Array.from({length:4}, async () => {
      while (queue.length) {
        const url = new URL(queue.shift(), base).href;
        const response = await fetch(url, {cache:/\/(index\.html|config\.js|manifest\.webmanifest)$/.test(url) ? 'reload' : 'force-cache'});
        if (!response.ok || response.type === 'opaque') throw Error('Incomplete app download');
        await cache.put(url, response);
      }
    }));
    // Let existing games finish with their current engine before an update activates.
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== base.origin) return;
  // The worker only handles packaged game assets, never accounts, quotes or other pages.
  const navigation = request.mode === 'navigate' && (url.pathname === base.pathname || url.pathname === new URL(shell).pathname);
  if (!navigation && (!allowed.has(url.href) || request.headers.has('range'))) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    if (navigation) {
      try {
        // Pages may cache the HTML for ten minutes. Revalidate the shell on each visit.
        const response = await fetch(request, {cache: 'no-cache'});
        if (response.ok) return response;
      } catch {}
      return await cache.match(shell) || Response.error();
    }
    const saved = await cache.match(url.href);
    if (saved) return saved;
    const response = await fetch(request);
    if (response.ok && response.type !== 'opaque') await cache.put(url.href, response.clone());
    return response;
  })());
});
