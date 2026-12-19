import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = name => readFileSync(new URL('../assets/js/' + name + '.js', import.meta.url), 'utf8');
const production = 'https://games.example';
const game = source('chatville-plays')
  .replace(/^---\r?\n---\r?\n/, '')
  .replace('{{ site.notifier_api_url | jsonify }}', '"https://metrics.example"')
  .replace('{{ site.url | jsonify }}', JSON.stringify(production));

function openGame({ origin = production, alreadyReady = false } = {}) {
  const calls = [];
  const window = new EventTarget();
  if (alreadyReady) window.chatvilleInstance = {};
  vm.runInNewContext(game, {
    URL, window, location: { origin },
    fetch: async (url, options) => { calls.push({ url, ...options }); throw Error('offline'); }
  });
  return { calls, ready: () => window.dispatchEvent(new Event('chatville-ready')) };
}

test('one minimal play event after a successful start, even if the script loads late', () => {
  for (const alreadyReady of [false, true]) {
    const { calls, ready } = openGame({ alreadyReady });
    assert.equal(calls.length, alreadyReady ? 1 : 0);
    ready();
    ready();
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, 'https://metrics.example/v1/plays');
    assert.equal(calls[0].method, 'POST');
    assert.equal(calls[0].credentials, 'omit');
    assert.equal(calls[0].referrerPolicy, 'no-referrer');
    assert.deepEqual(JSON.parse(calls[0].body), { program: 'chatville' });
  }
});

test('local previews and failed Unity loads never count as plays', () => {
  const local = openGame({ origin: 'http://localhost:4000' });
  local.ready();
  assert.equal(local.calls.length, 0);
  assert.equal(openGame().calls.length, 0);
});

test('ChatVille shows only valid totals and refreshes after returning from the game', async () => {
  const window = new EventTarget();
  const numbers = ['visitors','views','plays'].map(programStat => ({ dataset: { programStat }, textContent: '—' }));
  const root = { dataset: { programStats: 'chatville' }, querySelectorAll: () => numbers };
  const document = {
    currentScript: { dataset: { api: 'https://metrics.example' } }, documentElement: { lang: 'ko' },
    querySelector: () => null, querySelectorAll: () => [root]
  };
  const calls = [];
  let refresh;
  const row = { program: 'chatville', visitors: 12, views: 1234, downloads: 0, plays: -1 };
  vm.runInNewContext(source('program-stats'), {
    URL, document, window, AbortSignal, clearTimeout, setTimeout: fn => { refresh = fn; },
    fetch: async (url, options) => {
      calls.push([url, options.cache]);
      return { ok: true, json: async () => ({ programs: [row] }) };
    }
  });
  await refresh();
  assert.deepEqual(numbers.map(n => n.textContent), ['12','1,234','—']);
  row.plays = 5;
  refresh = null;
  window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
  await refresh();
  assert.deepEqual(numbers.map(n => n.textContent), ['12','1,234','5']);
  assert.deepEqual(calls, [
    ['https://metrics.example/v1/public/stats','default'],
    ['https://metrics.example/v1/public/stats','reload']
  ]);
});
