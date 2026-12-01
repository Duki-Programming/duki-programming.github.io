// Binance publishes completed USD-M futures candles as daily and monthly CSV archives.
const DAY = 86400;
const ROOT = 'https://data.binance.vision/data/futures/um';
const isoDay = time => new Date(time * 1000).toISOString().slice(0, 10);

function periods(interval, step, now) {
  const today = Math.floor(now / DAY) * DAY;
  if (step < DAY) {
    const days = Math.min(12, Math.ceil(500 * step / DAY)) + 1;
    return Array.from({length: days}, (_, index) => ['daily', isoDay(today - (index + 1) * DAY)]);
  }
  const first = new Date(today * 1000);
  first.setUTCDate(1);
  const files = [];
  for (let day = today - DAY; day >= first.getTime() / 1000; day -= DAY) files.push(['daily', isoDay(day)]);
  const months = interval === '1w' ? 12 : 4;
  for (let i = 0; i < months; i++) {
    first.setUTCMonth(first.getUTCMonth() - 1);
    files.push(['monthly', first.toISOString().slice(0, 7)]);
  }
  return files;
}

export async function readArchive(buffer) {
  // Each Binance ZIP has one deflated CSV with its sizes in the local header.
  const view = new DataView(buffer);
  if (view.byteLength < 30 || view.getUint32(0, true) !== 0x04034b50 ||
      view.getUint16(8, true) !== 8 || (view.getUint16(6, true) & 9)) throw Error('Invalid candle ZIP');
  const from = 30 + view.getUint16(26, true) + view.getUint16(28, true);
  const length = view.getUint32(18, true), plain = view.getUint32(22, true);
  if (plain > 2_000_000 || !plain || from + length > view.byteLength) throw Error('Invalid candle CSV size');
  const source = new Blob([buffer.slice(from, from + length)]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const csv = await new Response(source).text();
  if (csv.length !== plain) throw Error('Incomplete candle CSV');
  const bars = [];
  for (const row of csv.trim().split(/\r?\n/)) {
    const [stamp, open, high, low, close, volume] = row.split(',').slice(0, 6).map(Number);
    if (Number.isFinite(stamp) && stamp > 0) bars.push({time: stamp / 1000, open, high, low, close, volume});
  }
  return bars;
}

function completeWeeks(days) {
  const weeks = new Map();
  for (const day of days.sort((a, b) => a.time - b.time)) {
    const weekday = (new Date(day.time * 1000).getUTCDay() + 6) % 7;
    const start = day.time - weekday * DAY;
    if (!weeks.has(start)) weeks.set(start, []);
    weeks.get(start).push(day);
  }
  return [...weeks.entries()].filter(([, bars]) => bars.length === 7).map(([time, bars]) => ({
    time, open: bars[0].open, high: Math.max(...bars.map(b => b.high)), low: Math.min(...bars.map(b => b.low)),
    close: bars[6].close, volume: bars.reduce((sum, b) => sum + b.volume, 0)
  }));
}

export async function archivedFutures(symbol, interval, step, signal) {
  const files = periods(interval, step, Date.now() / 1000), result = [];
  const sourceInterval = interval === '1w' ? '1d' : interval;
  const name = encodeURIComponent(symbol);
  async function readNext() {
    while (files.length && !signal.aborted) {
      const [period, date] = files.shift();
      const url = ROOT + '/' + period + '/klines/' + name + '/' + sourceInterval + '/' + name + '-' + sourceInterval + '-' + date + '.zip';
      const response = await fetch(url, {signal, credentials: 'omit'});
      if (response.status === 404) continue;
      if (!response.ok) throw Error('Futures archive unavailable');
      result.push(...await readArchive(await response.arrayBuffer()));
    }
  }
  await Promise.all(Array.from({length: Math.min(files.length, 4)}, readNext));
  return interval === '1w' ? completeWeeks(result) : result;
}
