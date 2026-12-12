import {
  INDICATORS,
  indicatorDefaults,
  normalizeIndicators,
  calculateIndicator,
} from "../market-peek/indicators.mjs";
import { INDICATOR_APPEARANCE, indicatorColor } from "../market-peek/indicator-appearance.mjs";

export { INDICATORS };
const storageKey = "club.chart.v1";
export function loadChart(league) {
  let raw = {};
  try {
    raw = JSON.parse(localStorage.getItem(storageKey) || "{}")[league] || {};
  } catch {}
  return {
    indicators: normalizeIndicators(raw.indicators),
    volume: raw.volume !== false,
    pane: Math.max(55, Math.min(160, Number(raw.pane) || 78)),
    width: Math.max(1, Math.min(4, Math.round(Number(raw.width) || 2))),
    levels: raw.levels !== false,
    references: raw.references && typeof raw.references === "object" ? raw.references : {},
  };
}
export function saveChart(league, value) {
  let all = {};
  try {
    all = JSON.parse(localStorage.getItem(storageKey) || "{}");
  } catch {}
  localStorage.setItem(storageKey, JSON.stringify({ ...all, [league]: value }));
}
export function defaults() {
  return {
    indicators: indicatorDefaults(),
    volume: true,
    pane: 78,
    width: 2,
    levels: true,
    references: {},
  };
}
export class QuizChart {
  constructor(element, bars, config, quote, theme = "dark") {
    const L = window.LightweightCharts,
      dark = theme === "dark";
    const arcade = window.chartClubArcade;
    this.bars = bars;
    this.indicatorPlots = [];
    const step = bars.length > 1 ? bars[1].time - bars[0].time : 1;
    const barNumber = time => Math.round((time - bars[0].time) / step) + 1;
    this.lines = [];
    this.start = null;
    this.mode = "";
    const panes = INDICATORS.filter(
      (spec) =>
        spec.placement === "pane" &&
        config.indicators[spec.id].enabled &&
        !config.indicators[spec.id].hidden,
    );
    const viewportHeight = CSS.supports("height", "1dvh") ? "30dvh" : "30vh";
    element.style.height = "calc(clamp(205px, " + viewportHeight + ", 300px) + " + panes.length * config.pane + "px)";
    const options = arcade ? arcade.chartOptions(L, 12) : {
      autoSize: true,
      layout: {
        background: { color: dark ? "#172526" : "#fffef7" },
        textColor: dark ? "#a3b4ac" : "#53685b",
        attributionLogo: true,
        fontFamily: getComputedStyle(element).fontFamily,
        fontSize: 10,
        panes: { separatorColor: dark ? "#364543" : "#cdd9cf" },
      },
      grid: {
        vertLines: { color: dark ? "#233432" : "#edf0e9" },
        horzLines: { color: dark ? "#233432" : "#edf0e9" },
      },
      rightPriceScale: { borderVisible: false },
      handleScale: { pinch: true },
      handleScroll: { horzTouchDrag: true, vertTouchDrag: false },
    };
    this.chart = L.createChart(element, {
      ...options,
      timeScale: {
        ...options.timeScale,
        borderVisible: false,
        timeVisible: false,
        tickMarkFormatter: time => String(barNumber(time)),
      },
      localization: { timeFormatter: time => "봉 " + barNumber(time) },
    });
    const { up, down } = arcade?.colors ?? { up: "#6bcca2", down: "#dc8c76" };
    this.candles = this.chart.addSeries(L.CandlestickSeries, {
      upColor: up,
      downColor: down,
      wickUpColor: up,
      wickDownColor: down,
      borderVisible: false,
    });
    this.volumeColors = arcade ? [up + "32", down + "32"] : ["#447964", "#835d51"];
    if (config.volume) {
      const vol = this.chart.addSeries(L.HistogramSeries, {
        priceScaleId: "volume",
        priceFormat: { type: "volume" },
        lastValueVisible: false,
        priceLineVisible: false,
      });
      vol.priceScale().applyOptions({ scaleMargins: { top: 0.83, bottom: 0 } });
      this.volume = vol;
    }
    let index = 0;
    for (const spec of INDICATORS) {
      const values = config.indicators[spec.id];
      if (!values.enabled || values.hidden) continue;
      const pane = spec.placement === "pane" ? ++index : 0,
        data = calculateIndicator(spec.id, bars, values);
      let primary;
      const plots = [];
      for (const key of Object.keys(data)) {
        const histogram = key === "histogram",
          color = indicatorColor(spec.id, key, values, theme);
        const series = this.chart.addSeries(
          histogram ? L.HistogramSeries : L.LineSeries,
          {
            color,
            lineWidth: config.width,
            priceLineVisible: false,
            lastValueVisible: false,
            title: spec.short,
          },
          pane,
        );
        plots.push({ key, series, histogram });
        primary ??= series;
      }
      this.indicatorPlots.push({ id: spec.id, plots, values, theme });
      if (primary && config.levels)
        for (const level of INDICATOR_APPEARANCE[spec.id].levels || []) {
          primary.createPriceLine({
            price: Number.isFinite(config.references[spec.id]?.[level.key])
              ? config.references[spec.id][level.key]
              : level.value,
            color: indicatorColor(spec.id, level.key, values, theme),
            lineWidth: 1,
            lineStyle: 2,
            axisLabelVisible: false,
            title: "",
          });
        }
      if (pane && !arcade) this.chart.panes()[pane]?.setHeight(config.pane);
    }
    if (arcade && panes.length) {
      // Apply size ratios after every sub-chart exists. Adding a new pane
      // otherwise squeezes previously configured indicators down to a line.
      const priceHeight = Math.max(2 * config.pane, element.clientHeight - panes.length * config.pane - 30);
      this.chart.panes().forEach((pane, i) => pane.setStretchFactor(i ? config.pane : priceHeight));
    }
    const show = (b) => {
      if (b)
        quote.textContent =
          "시 " +
          b.open.toFixed(2) +
          "　고 " +
          b.high.toFixed(2) +
          "　저 " +
          b.low.toFixed(2) +
          "　종 " +
          b.close.toFixed(2);
    };
    this.showQuote = show;
    this.setBars(bars);
    this.chart.subscribeCrosshairMove((param) =>
      show(param.seriesData.get(this.candles) || this.bars.at(-1)),
    );
    this.chart.subscribeClick((param) => {
      if (!this.mode || !param.time || !param.point || (param.paneIndex ?? 0) !== 0) return;
      const value = this.candles.coordinateToPrice(param.point.y);
      if (value === null) return;
      const point = { time: param.time, value };
      if (!this.start) {
        this.start = point;
        return;
      }
      const [a, b] = [this.start, point].sort((x, y) => x.time - y.time);
      if (a.time === b.time) return;
      const segment = (v, w) => {
        const s = this.chart.addSeries(L.LineSeries, {
          color: "#e9bd70",
          lineWidth: 2,
          priceLineVisible: false,
          lastValueVisible: false,
          crosshairMarkerVisible: false,
        });
        s.setData([
          { time: a.time, value: v },
          { time: b.time, value: w },
        ]);
        this.lines.push(s);
      };
      if (this.mode === "trend") segment(a.value, b.value);
      else
        for (const ratio of [0, 0.236, 0.382, 0.5, 0.618, 1]) {
          const p = this.start.value + (value - this.start.value) * ratio;
          segment(p, p);
        }
      this.start = null;
      this.mode = "";
      this.done?.();
    });
    this.fit();
  }
  fit() {
    this.chart
      .timeScale()
      .setVisibleLogicalRange({ from: Math.max(0, this.bars.length - 150), to: this.bars.length + 2 });
  }
  setBars(bars, from) {
    this.bars = bars;
    if (from !== undefined && bars.length - from > 180) from = undefined;
    const changed = from === undefined ? bars : bars.slice(from);
    const apply = (series, points) => {
      if (from === undefined) series.setData(points);
      else for (const p of points) series.update(p);
    };
    apply(this.candles, changed);
    if (this.volume) apply(this.volume, changed.map(b => ({ time: b.time, value: b.volume,
      color: this.volumeColors[b.close >= b.open ? 0 : 1] })));
    for (const { id, plots, values, theme } of this.indicatorPlots) {
      const data = calculateIndicator(id, bars, values);
      for (const { key, series, histogram } of plots) {
        let points = data[key];
        if (from !== undefined) points = points.filter(p => p.time >= changed[0].time);
        apply(series, histogram ? points.map(p => ({ ...p, color: indicatorColor(id, key, values, theme, p.value) })) : points);
      }
    }
    this.showQuote(bars.at(-1));
  }
  clear() {
    for (const s of this.lines) this.chart.removeSeries(s);
    this.lines = [];
    this.mode = "";
    this.start = null;
  }
  destroy() {
    this.chart.remove();
  }
}
