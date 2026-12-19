---
---
// Both the product link and direct visits arrive here. Count a successful
// Unity start once. The notifier handles repeat visits from the same IP.
(() => {
  const endpoint = {{ site.notifier_api_url | jsonify }};
  if (!endpoint || location.origin !== {{ site.url | jsonify }}) return;
  async function record() {
    try {
      const url = new URL('/v1/plays', endpoint);
      if (url.protocol !== 'https:') return;
      await fetch(url.href, {
        method: 'POST', mode: 'cors', keepalive: true, credentials: 'omit',
        referrerPolicy: 'no-referrer', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ program: 'chatville' })
      });
    } catch { /* Statistics must never interrupt a game. */ }
  }
  if (window.chatvilleInstance) record();
  else window.addEventListener('chatville-ready', record, { once: true });
})();
