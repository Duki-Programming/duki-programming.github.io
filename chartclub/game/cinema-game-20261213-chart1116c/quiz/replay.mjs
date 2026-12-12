import { QuizChart } from "./chart.mjs";
import { appendCandle, nativeFrame, periodName, setupPeriodPicker } from "./timeframes.mjs";
import { balanceWithRate } from "./returns.mjs";

export const sideName = { long: "롱", short: "숏", skip: "스킵" };
const labels = { take_profit: "익절!", stop_loss: "손절!", expiry: "만기 정산", skip: "스킵" };
const colors = { take_profit: "#60bd91", stop_loss: "#e58570", expiry: "#d3ad65", skip: "#a6a9ba" };
const price = value => Number(value.toFixed(4)).toString();

const instruments = {
  BTCUSDT: "비트코인 · BTC/USDT", ETHUSDT: "이더리움 · ETH/USDT",
  AAPL: "애플 · AAPL", AMZN: "아마존 · AMZN", GOOGL: "알파벳(구글) · GOOGL", NFLX: "넷플릭스 · NFLX",
};

export function mountReview(content, record, config, theme, {
  onComplete, onList, onPeriodChange, period = record.step, fetchFrame, initialView = "answer", onViewChange,
} = {}) {
  const root = document.getElementById("quiz-review").content.firstElementChild.cloneNode(true);
  content.append(root);
  const problem = root.querySelector('[data-pane="problem"]'), answer = root.querySelector('[data-pane="answer"]');
  const badge = answer.querySelector(".review-badge"), summary = answer.querySelector(".review-result");
  const play = root.querySelector('[data-action="play"]'), list = root.querySelector('[data-action="list"]');
  const status = root.querySelector(".frame-status");
  const { reason, side } = record, label = labels[reason];
  const entryPrice = record.bars[record.entry].close;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const frames = new Map([[record.step, nativeFrame(record)]]);
  let data, bars, problemChart, answerChart, markers, entryMark, frame, previous, elapsed, hold, next;
  let revision = 0, playing = false, loading = false, picking = false, wantsPlayback = !!onComplete;
  answer.querySelector(".review-symbol").textContent = instruments[record.symbol] ?? record.symbol;
  root.querySelector(".review-entry").textContent =
    record.date.slice(0, 10) + " · 내 선택 " + sideName[side] +
    (side === "skip" ? "" : " " + record.leverage + "배") + " · 진입 기준 " + price(entryPrice);
  list.hidden = !onList;
  list.onclick = onList;
  play.hidden = !!onComplete;

  function chartIn(pane, candles) {
    return new QuizChart(pane.querySelector(".review-canvas"), candles, config, pane.querySelector(".review-quote"), theme);
  }
  function showSettlement(flash) {
    const fillTime = data.updates[data.settlement].time, above = record.exitPrice >= entryPrice;
    const entry = fillTime === entryMark.time ? { ...entryMark, position: above ? "atPriceBottom" : "atPriceTop" } : entryMark;
    markers.setMarkers([entry, {
      time: fillTime, position: above ? "atPriceTop" : "atPriceBottom", price: record.exitPrice,
      shape: "circle", color: colors[reason], text: (data.nativeOnly ? periodName(record.step) + " 판정" : side === "skip" ? "판정" : label) + " " + price(record.exitPrice),
    }]);
    const when = (record.exit - record.entry) + "번째 " + periodName(record.step);
    summary.replaceChildren("정답 " + sideName[record.bestSide] + " · 잔액 ", balanceWithRate(record.balance, record.startingBalance),
      "\n" + (side === "skip" ? "판정" : label) + " · 진입 후 " + when + " · " +
      (side === "skip" ? "판정가 " : "청산가 ") + price(record.exitPrice) +
      (data.nativeOnly ? " (" + periodName(record.step) + " 기준, 분봉 체결 시각 미확인)" : ""));
    if (flash) {
      badge.dataset.reason = reason;
      badge.textContent = label;
      badge.hidden = false;
    }
  }
  function schedule() {
    cancelAnimationFrame(frame);
    previous = null;
    if (playing && !loading && !picking && !document.hidden && !answer.hidden) frame = requestAnimationFrame(tick);
  }
  function focusRange() {
    const entry = data.problem.length - 1;
    const end = Math.round((data.updates.at(-1).time - data.problem[0].time) / data.period);
    const right = end - entry < 65 ? end : Math.min(end, bars.length + 4);
    answerChart.chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, Math.min(entry - 32, right - 45), right - 90), to: right + 3 });
  }
  function tick() {
    const now = performance.now(), dt = previous === null ? 0 : Math.min(now - previous, 150);
    previous = now;
    elapsed += dt;
    if (hold >= 0) hold += dt;
    const due = hold < 0
      ? Math.min(data.settlement + 1, Math.floor(elapsed / Math.min(240, 3200 / (data.settlement + 1))))
      : Math.min(data.updates.length, data.settlement + 1 + Math.floor(hold / 160));
    const limit = reducedMotion.matches ? (hold < 0 ? data.settlement + 1 : data.updates.length) : due;
    if (next < limit) {
      const from = data.updates[next].time === bars.at(-1).time ? bars.length - 1 : bars.length;
      while (next < limit) appendCandle(bars, data.updates[next++]);
      answerChart.setBars(bars, from);
      focusRange();
      if (hold < 0 && next === data.settlement + 1) {
        showSettlement(true);
        previous = null;
        hold = 0;
      }
    }
    if (hold >= 2000 && next === data.updates.length) {
      playing = wantsPlayback = false;
      badge.hidden = true;
      onComplete?.();
    } else frame = requestAnimationFrame(tick);
  }
  function showAnswer(animate) {
    cancelAnimationFrame(frame);
    answerChart?.destroy();
    bars = [...data.problem];
    if (!animate) for (const update of data.updates) appendCandle(bars, update);
    answerChart = chartIn(answer, bars);
    answerChart.chart.timeScale().applyOptions({ shiftVisibleRangeOnNewBar: false });
    focusRange();
    entryMark = { time: data.problem.at(-1).time, price: entryPrice, position: side === "short" ? "atPriceTop" : "atPriceBottom",
      shape: side === "skip" ? "circle" : side === "short" ? "arrowDown" : "arrowUp",
      color: "#9b96d4", text: side === "skip" ? "관망" : sideName[side] + " 진입" };
    markers = window.LightweightCharts.createSeriesMarkers(answerChart.candles, [entryMark]);
    if (side !== "skip") {
      const direction = side === "long" ? 1 : -1;
      for (const [title, change, color] of [["익절", 0.05, colors.take_profit], ["손절", -0.05, colors.stop_loss]]) {
        answerChart.candles.createPriceLine({ price: entryPrice * (1 + direction * change), title, color,
          lineWidth: 1, lineStyle: 2, axisLabelVisible: true });
      }
    }
    playing = wantsPlayback = animate;
    badge.hidden = true;
    elapsed = next = 0;
    hold = -1;
    if (animate) {
      summary.textContent = "진입 이후 캔들을 재생하고 있습니다.";
      schedule();
    } else showSettlement(false);
  }
  function select(view) {
    onViewChange?.(view);
    problem.hidden = view !== "problem";
    answer.hidden = view !== "answer";
    for (const tab of root.querySelectorAll("[data-view]"))
      tab.setAttribute("aria-pressed", String(tab.dataset.view === view));
    play.hidden = !!onComplete || answer.hidden;
    if (!problem.hidden && data && !problemChart) problemChart = chartIn(problem, data.problem);
    schedule();
  }
  async function changePeriod(value, remember = false) {
    const request = ++revision;
    picker.setValue(value);
    loading = true;
    root.setAttribute("aria-busy", "true");
    schedule();
    play.disabled = true;
    status.hidden = frames.has(value);
    status.textContent = periodName(value) + " 불러오는 중…";
    try {
      if (!frames.has(value)) frames.set(value, await fetchFrame(value));
      if (request !== revision) return;
      data = frames.get(value);
      status.hidden = true;
      if (remember) onPeriodChange?.(value);
    } catch {
      if (request !== revision) return;
      data ??= frames.get(record.step);
      status.textContent = periodName(value) + "을 불러오지 못했습니다. 다시 선택해 주세요.";
      status.hidden = false;
    }
    picker.setValue(data.period);
    problemChart?.destroy();
    problemChart = null;
    loading = play.disabled = false;
    root.setAttribute("aria-busy", "false");
    showAnswer(wantsPlayback);
    if (!problem.hidden) problemChart = chartIn(problem, data.problem);
  }
  for (const tab of root.querySelectorAll("[data-view]")) tab.onclick = () => select(tab.dataset.view);
  play.onclick = () => showAnswer(true);
  document.addEventListener("visibilitychange", schedule);
  const picker = setupPeriodPicker(root.querySelector(".wheel-picker"), {
    change: value => changePeriod(value, true),
    onOpenChange(open) {
      picking = open;
      schedule();
    },
  });
  void changePeriod(record.step);
  if (initialView === "problem") select(initialView);
  if (period !== record.step) void changePeriod(period);
  return () => {
    revision++;
    playing = false;
    picker.close();
    cancelAnimationFrame(frame);
    document.removeEventListener("visibilitychange", schedule);
    problemChart?.destroy();
    answerChart?.destroy();
  };
}
