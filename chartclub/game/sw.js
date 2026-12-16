const RELEASE = "game-20261217-chart1118b";
const ASSETS = ["app-game-20261217-chart1118b/icon-180.png", "app-game-20261217-chart1118b/icon-192.png", "app-game-20261217-chart1118b/icon-512.png", "app-game-20261217-chart1118b/loading-city.png", "app-game-20261217-chart1118b/loading-coupe-paint.png", "app-game-20261217-chart1118b/loading-coupe-trim.png", "app-game-20261217-chart1118b/loading-font.ttf", "app-game-20261217-chart1118b/loading-luxury-paint.png", "app-game-20261217-chart1118b/loading-luxury-trim.png", "app-game-20261217-chart1118b/loading-road.png", "app-game-20261217-chart1118b/loading-sedan-paint.png", "app-game-20261217-chart1118b/loading-sedan-trim.png", "app-game-20261217-chart1118b/loading-taxi.png", "app-game-20261217-chart1118b/loading-wedge-paint.png", "app-game-20261217-chart1118b/loading-wedge-trim.png", "app-game-20261217-chart1118b/preview.png", "cinema-game-20261217-chart1118b/LICENSE-lightweight-charts.txt", "cinema-game-20261217-chart1118b/arcade.mjs", "cinema-game-20261217-chart1118b/cinema.css", "cinema-game-20261217-chart1118b/cinema.mjs", "cinema-game-20261217-chart1118b/compositor.mjs", "cinema-game-20261217-chart1118b/crypto-feed.mjs", "cinema-game-20261217-chart1118b/cursor-default.png", "cinema-game-20261217-chart1118b/cursor-default.png.import", "cinema-game-20261217-chart1118b/cursor-hand-rest.png", "cinema-game-20261217-chart1118b/cursor-hand-rest.png.import", "cinema-game-20261217-chart1118b/cursor-hand.png", "cinema-game-20261217-chart1118b/cursor-hand.png.import", "cinema-game-20261217-chart1118b/drawing-geometry.mjs", "cinema-game-20261217-chart1118b/drawing-history.mjs", "cinema-game-20261217-chart1118b/drawing-permissions.mjs", "cinema-game-20261217-chart1118b/drawings.mjs", "cinema-game-20261217-chart1118b/futures-archive.mjs", "cinema-game-20261217-chart1118b/host-requests.mjs", "cinema-game-20261217-chart1118b/keyboard.mjs", "cinema-game-20261217-chart1118b/lightweight-charts.js", "cinema-game-20261217-chart1118b/market-peek-sources.json", "cinema-game-20261217-chart1118b/market-peek/chart.mjs", "cinema-game-20261217-chart1118b/market-peek/chart/indicator-band.mjs", "cinema-game-20261217-chart1118b/market-peek/chart/indicator-controls.mjs", "cinema-game-20261217-chart1118b/market-peek/chart/indicator-values.mjs", "cinema-game-20261217-chart1118b/market-peek/chart/options.mjs", "cinema-game-20261217-chart1118b/market-peek/chart/scale-controls.mjs", "cinema-game-20261217-chart1118b/market-peek/chart/scale-math.mjs", "cinema-game-20261217-chart1118b/market-peek/controls.css", "cinema-game-20261217-chart1118b/market-peek/core.mjs", "cinema-game-20261217-chart1118b/market-peek/i18n.mjs", "cinema-game-20261217-chart1118b/market-peek/indicator-appearance.mjs", "cinema-game-20261217-chart1118b/market-peek/indicators.mjs", "cinema-game-20261217-chart1118b/market-peek/locales/en.mjs", "cinema-game-20261217-chart1118b/market-peek/markets/exchanges.mjs", "cinema-game-20261217-chart1118b/market-peek/markets/streams.mjs", "cinema-game-20261217-chart1118b/market-peek/trading/chart-lines.mjs", "cinema-game-20261217-chart1118b/market-peek/trading/line-labels.mjs", "cinema-game-20261217-chart1118b/market-peek/trading/model.mjs", "cinema-game-20261217-chart1118b/market-peek/trading/order-side.mjs", "cinema-game-20261217-chart1118b/market-peek/trading/position-return.mjs", "cinema-game-20261217-chart1118b/market-peek/trading/position-size.mjs", "cinema-game-20261217-chart1118b/market-peek/trading/symbols.mjs", "cinema-game-20261217-chart1118b/market-peek/trading/unit-control.mjs", "cinema-game-20261217-chart1118b/market-peek/window/geometry.mjs", "cinema-game-20261217-chart1118b/pens.mjs", "cinema-game-20261217-chart1118b/quiz/app.mjs", "cinema-game-20261217-chart1118b/quiz/arcade.css", "cinema-game-20261217-chart1118b/quiz/chart.mjs", "cinema-game-20261217-chart1118b/quiz/fonts/Galmuri9.woff2", "cinema-game-20261217-chart1118b/quiz/fonts/OFL-Galmuri9.txt", "cinema-game-20261217-chart1118b/quiz/index.html", "cinema-game-20261217-chart1118b/quiz/replay.mjs", "cinema-game-20261217-chart1118b/quiz/returns.mjs", "cinema-game-20261217-chart1118b/quiz/start.mjs", "cinema-game-20261217-chart1118b/quiz/style.css", "cinema-game-20261217-chart1118b/quiz/timeframes.mjs", "cinema-game-20261217-chart1118b/quiz/wheel-picker.mjs", "cinema-game-20261217-chart1118b/tool-menu.mjs", "cinema-game-20261217-chart1118b/view-state.mjs", "cinema-game-20261217-chart1118b/youtube-state.mjs", "cinema-game-20261217-chart1118b/youtube.mjs", "config.js", "game-20261217-chart1118b.audio.position.worklet.js", "game-20261217-chart1118b.audio.worklet.js", "game-20261217-chart1118b.js", "game-20261217-chart1118b.pck", "game-20261217-chart1118b.png", "game-20261217-chart1118b.wasm", "index.html", "manifest.webmanifest", "title-night.gif"];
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
