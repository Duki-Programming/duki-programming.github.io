const RELEASE = "game-20261213-chart1116f";
const ASSETS = ["app-game-20261213-chart1116f/icon-180.png", "app-game-20261213-chart1116f/icon-192.png", "app-game-20261213-chart1116f/icon-512.png", "app-game-20261213-chart1116f/loading-city.png", "app-game-20261213-chart1116f/loading-coupe-paint.png", "app-game-20261213-chart1116f/loading-coupe-trim.png", "app-game-20261213-chart1116f/loading-font.ttf", "app-game-20261213-chart1116f/loading-luxury-paint.png", "app-game-20261213-chart1116f/loading-luxury-trim.png", "app-game-20261213-chart1116f/loading-road.png", "app-game-20261213-chart1116f/loading-sedan-paint.png", "app-game-20261213-chart1116f/loading-sedan-trim.png", "app-game-20261213-chart1116f/loading-taxi.png", "app-game-20261213-chart1116f/loading-wedge-paint.png", "app-game-20261213-chart1116f/loading-wedge-trim.png", "app-game-20261213-chart1116f/preview.png", "cinema-game-20261213-chart1116f/LICENSE-lightweight-charts.txt", "cinema-game-20261213-chart1116f/arcade.mjs", "cinema-game-20261213-chart1116f/cinema.css", "cinema-game-20261213-chart1116f/cinema.mjs", "cinema-game-20261213-chart1116f/compositor.mjs", "cinema-game-20261213-chart1116f/crypto-feed.mjs", "cinema-game-20261213-chart1116f/cursor-default.png", "cinema-game-20261213-chart1116f/cursor-default.png.import", "cinema-game-20261213-chart1116f/cursor-hand-rest.png", "cinema-game-20261213-chart1116f/cursor-hand-rest.png.import", "cinema-game-20261213-chart1116f/cursor-hand.png", "cinema-game-20261213-chart1116f/cursor-hand.png.import", "cinema-game-20261213-chart1116f/drawing-geometry.mjs", "cinema-game-20261213-chart1116f/drawing-history.mjs", "cinema-game-20261213-chart1116f/drawing-permissions.mjs", "cinema-game-20261213-chart1116f/drawings.mjs", "cinema-game-20261213-chart1116f/futures-archive.mjs", "cinema-game-20261213-chart1116f/host-requests.mjs", "cinema-game-20261213-chart1116f/keyboard.mjs", "cinema-game-20261213-chart1116f/lightweight-charts.js", "cinema-game-20261213-chart1116f/market-peek-sources.json", "cinema-game-20261213-chart1116f/market-peek/chart.mjs", "cinema-game-20261213-chart1116f/market-peek/chart/indicator-band.mjs", "cinema-game-20261213-chart1116f/market-peek/chart/indicator-controls.mjs", "cinema-game-20261213-chart1116f/market-peek/chart/indicator-values.mjs", "cinema-game-20261213-chart1116f/market-peek/chart/options.mjs", "cinema-game-20261213-chart1116f/market-peek/chart/scale-controls.mjs", "cinema-game-20261213-chart1116f/market-peek/chart/scale-math.mjs", "cinema-game-20261213-chart1116f/market-peek/controls.css", "cinema-game-20261213-chart1116f/market-peek/core.mjs", "cinema-game-20261213-chart1116f/market-peek/i18n.mjs", "cinema-game-20261213-chart1116f/market-peek/indicator-appearance.mjs", "cinema-game-20261213-chart1116f/market-peek/indicators.mjs", "cinema-game-20261213-chart1116f/market-peek/locales/en.mjs", "cinema-game-20261213-chart1116f/market-peek/markets/exchanges.mjs", "cinema-game-20261213-chart1116f/market-peek/markets/streams.mjs", "cinema-game-20261213-chart1116f/market-peek/trading/chart-lines.mjs", "cinema-game-20261213-chart1116f/market-peek/trading/line-labels.mjs", "cinema-game-20261213-chart1116f/market-peek/trading/model.mjs", "cinema-game-20261213-chart1116f/market-peek/trading/order-side.mjs", "cinema-game-20261213-chart1116f/market-peek/trading/position-return.mjs", "cinema-game-20261213-chart1116f/market-peek/trading/position-size.mjs", "cinema-game-20261213-chart1116f/market-peek/trading/symbols.mjs", "cinema-game-20261213-chart1116f/market-peek/trading/unit-control.mjs", "cinema-game-20261213-chart1116f/market-peek/window/geometry.mjs", "cinema-game-20261213-chart1116f/pens.mjs", "cinema-game-20261213-chart1116f/quiz/app.mjs", "cinema-game-20261213-chart1116f/quiz/arcade.css", "cinema-game-20261213-chart1116f/quiz/chart.mjs", "cinema-game-20261213-chart1116f/quiz/fonts/Galmuri9.woff2", "cinema-game-20261213-chart1116f/quiz/fonts/OFL-Galmuri9.txt", "cinema-game-20261213-chart1116f/quiz/index.html", "cinema-game-20261213-chart1116f/quiz/replay.mjs", "cinema-game-20261213-chart1116f/quiz/returns.mjs", "cinema-game-20261213-chart1116f/quiz/start.mjs", "cinema-game-20261213-chart1116f/quiz/style.css", "cinema-game-20261213-chart1116f/quiz/timeframes.mjs", "cinema-game-20261213-chart1116f/quiz/wheel-picker.mjs", "cinema-game-20261213-chart1116f/tool-menu.mjs", "cinema-game-20261213-chart1116f/view-state.mjs", "cinema-game-20261213-chart1116f/youtube-state.mjs", "cinema-game-20261213-chart1116f/youtube.mjs", "config.js", "game-20261213-chart1116f.audio.position.worklet.js", "game-20261213-chart1116f.audio.worklet.js", "game-20261213-chart1116f.js", "game-20261213-chart1116f.pck", "game-20261213-chart1116f.png", "game-20261213-chart1116f.wasm", "index.html", "manifest.webmanifest", "title-night.gif"];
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
