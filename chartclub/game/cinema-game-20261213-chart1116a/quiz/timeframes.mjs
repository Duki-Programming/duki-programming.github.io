const labels = new Map([[300, "5분봉"], [900, "15분봉"], [1800, "30분봉"], [3600, "1시간봉"],
  [7200, "2시간봉"], [14400, "4시간봉"], [86400, "일봉"], [604800, "주봉"]]);

export const periodName = period => labels.get(period);
export function preferredPeriod(league, fallback) {
  const saved = Number(localStorage.getItem("club.period." + league));
  return labels.has(saved) ? saved : fallback;
}
export function savePeriod(league, period) {
  localStorage.setItem("club.period." + league, String(period));
}
export const periods = [...labels.keys()];
export function nativeFrame(record) {
  return { period: record.step, problem: record.bars.slice(0, record.entry + 1),
    updates: record.bars.slice(record.entry + 1), settlement: record.exit - record.entry - 1 };
}
export function appendCandle(bars, update) {
  if (bars.at(-1)?.time === update.time) bars[bars.length - 1] = update;
  else bars.push(update);
}
