import {
  INDICATOR_APPEARANCE,
  indicatorColorFields,
  indicatorColor,
} from "../market-peek/indicator-appearance.mjs";
import { INDICATORS, loadChart, saveChart, defaults, QuizChart } from "./chart.mjs";
import { mountReview, sideName } from "./replay.mjs";
import { periodName, preferredPeriod, savePeriod, setupPeriodPicker } from "./timeframes.mjs";
import { setupWheelPicker } from "./wheel-picker.mjs";
import { balanceWithRate, rateClass, rateText, startingCents } from "./returns.mjs";

// The shared chart indicators also use at() on Android Custom Tabs.
if (!Array.prototype.at) {
  Object.defineProperty(Array.prototype, "at", {
    configurable: true, writable: true,
    value(index) {
      const offset = Math.trunc(index) || 0;
      const i = offset < 0 ? this.length + offset : offset;
      return i >= 0 && i < this.length ? this[i] : undefined;
    },
  });
}

function requestId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, "0")).join("");
}

const arcade = window.chartClubArcade;
const $ = (id) => document.getElementById(id),
  sheet = $("sheet"),
  content = $("sheet-body");
const state = {
  tab: "quiz",
  league: localStorage.getItem("club.league") === "stock" ? "stock" : "coin",
  period: "day",
  leverage: 1,
  user: null,
  providers: [],
  daily: null,
  chart: null,
  revision: 0,
  chat: null,
};
const roomNames = {
  office: "사무실",
  outside: "거리",
  cinema: "차트 시네마",
  roof: "옥상",
  rooftop: "옥상",
  hall: "명예의 전당",
  news: "뉴스룸",
  trading: "트레이딩룸",
  office2f: "2층 복도",
  office_2f: "2층 복도",
  office_2f_chaos: "혼돈의 사무실",
  busy_office: "1층 오른쪽 사무실",
  omakase: "오사케",
  bluehour: "바 블루아워",
  elevator_up: "상행 엘리베이터",
  elevator_down: "하행 엘리베이터",
  hall_lobby: "명예의 전당 로비",
  hall_pnl: "수익금 전당",
  hall_roi: "수익률 전당",
};
const icons = {
  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 20q2 3 4 0",
  user: "M16 8a4 4 0 1 1-8 0a4 4 0 0 1 8 0M4 21v-2a8 8 0 0 1 16 0v2",
  friends: "M14 8a4 4 0 1 1-8 0a4 4 0 0 1 8 0M2 21v-2a8 7 0 0 1 16 0v2M17 4q6 2 2 8m0 3q4 1 3 6",
  chart: "M4 19V5m0 14h17M8 14l4-5 4 3 5-7",
  rank: "M3 21V11h5v10m2 0V4h5v17m2 0v-8h5v8",
};
for (const slot of document.querySelectorAll("[data-icon]")) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"),
    p = document.createElementNS(svg.namespaceURI, "path");
  for (const [a, v] of Object.entries({
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "1.7",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "aria-hidden": "true",
  }))
    svg.setAttribute(a, v);
  p.setAttribute("d", icons[slot.dataset.icon]);
  svg.append(p);
  slot.append(svg);
}
function el(tag, text, cls) {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  if (cls) n.className = cls;
  return n;
}
function note(text, className = "") {
  const n = $("feedback");
  n.className = className;
  n.textContent = text;
  n.hidden = false;
  clearTimeout(note.timer);
  note.timer = setTimeout(() => (n.hidden = true), 3500);
}
function error(e) {
  if (sheet.open) {
    let p = content.querySelector(".sheet-message");
    if (!p) {
      p = el("p", "", "sheet-message");
      p.setAttribute("role", "alert");
      content.prepend(p);
    }
    p.textContent = e.message;
  } else note(e.message);
}
function run(fn) {
  return (...args) =>
    Promise.resolve()
      .then(() => fn(...args))
      .catch(error);
}
function btn(text, fn, cls = "secondary") {
  const b = el("button", text, cls);
  b.type = "button";
  b.onclick = run(fn);
  return b;
}
function group(...nodes) {
  const box = el("div", undefined, "actions");
  box.append(...nodes);
  return box;
}
function row(...nodes) {
  const box = el("div", undefined, "row");
  box.append(...nodes);
  return box;
}
function label(main, sub) {
  const n = el("div", undefined, "grow");
  n.append(el("strong", main));
  if (sub) n.append(el("small", sub));
  return n;
}
function field(text, input) {
  const n = el("label", undefined, "field");
  n.append(el("span", text), input);
  return n;
}
let disposeReview;
function clearReview() {
  const dispose = disposeReview;
  disposeReview = undefined;
  dispose?.();
}
function modal(title, className = "") {
  clearReview();
  state.chat = null;
  sheet.className = className;
  sheet.querySelector("h2").textContent = title;
  content.replaceChildren();
  sheet.insertBefore($("feedback"), content);
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
  return content;
}
$("close").onclick = () => sheet.close();
sheet.addEventListener("close", () => {
  if (sheet.open) return;
  sheet.parentElement.append($("feedback"));
  clearReview();
  state.chat = null;
});
sheet.addEventListener("click", (e) => {
  if (e.target === sheet) {
    const r = sheet.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      sheet.close();
  }
});
async function api(op, body, query = {}) {
  if (arcade) {
    const data = JSON.parse(await arcade.request(op, body ?? query));
    if (!data.ok) throw Object.assign(new Error(data.message || "퀴즈를 불러오지 못했습니다."), { code: data.code });
    return data;
  }
  const u = new URL("/api/club/" + op, location.origin);
  for (const [k, v] of Object.entries(query)) u.searchParams.set(k, v);
  const options = {
    credentials: "same-origin",
    cache: "no-store",
    headers: { "X-BTC-Client": "godot" },
  };
  if (body !== undefined) {
    options.method = "POST";
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }
  const r = await fetch(u, options);
  if (!r.headers.get("content-type")?.includes("json")) throw new Error("서버 연결을 확인해 주세요.");
  const data = await r.json();
  if (!r.ok || !data.ok) {
    if (r.status === 401) state.user = null;
    throw Object.assign(new Error(data.message || "요청을 처리하지 못했습니다."), { code: data.code });
  }
  return data;
}
async function session() {
  const d = await api("session");
  state.user = d.user;
  state.providers = d.providers;
  if (d.user && !d.user.needs_nickname) {
    refreshPhoneRegistration().catch(() => {});
    checkNotices().catch(() => {});
  }
}
const deviceTheme = () => (!arcade && localStorage.getItem("club.theme") === "light" ? "light" : "dark");
function theme() {
  document.documentElement.classList.toggle("light", deviceTheme() === "light");
}
theme();
function draw(bars) {
  state.chart?.destroy();
  state.chart = null;
  $("chart").replaceChildren();
  for (const b of document.querySelectorAll(".charthead .tools button")) b.disabled = !bars?.length;
  if (bars?.length)
    state.chart = new QuizChart($("chart"), bars, loadChart(state.league), $("ohlc"), deviceTheme());
  else $("ohlc").textContent = "";
}
let chartRequest = 0, problemFrames = new Map(), displayedBars;
function frameRequest(league, day, slot, period, view) {
  return api("chart", undefined, { league, day, slot, period, view });
}
const quizPicker = setupPeriodPicker($("quiz-period"), {
  change: period => displayPeriod(period, true),
});
async function displayPeriod(period, remember = false) {
  const request = ++chartRequest, daily = state.daily, question = daily?.question;
  quizPicker.setValue(question ? period : undefined);
  displayedBars = undefined;
  if (!question) { draw(); return; }
  try {
    let bars = period === question.step ? question.bars : problemFrames.get(period);
    if (!bars) {
      draw();
      $("ohlc").textContent = periodName(period) + " 불러오는 중…";
      const frame = await frameRequest(state.league, daily.day, question.slot, period, "problem");
      if (request !== chartRequest || state.daily !== daily) return;
      bars = frame.problem;
      problemFrames.set(period, bars);
    }
    displayedBars = bars;
    draw(bars);
    if (remember) savePeriod(daily.league, period);
  } catch (e) {
    if (request !== chartRequest || state.daily !== daily) return;
    if (period !== question.step) {
      await displayPeriod(question.step);
      note(periodName(period) + "을 불러오지 못했습니다. 다시 선택해 주세요.", "game-font");
    } else error(e);
  }
}
let completedReview;
function clearCompletedReview() {
  if (!completedReview) return;
  completedReview.dispose?.();
  completedReview = undefined;
  $("completed-review").hidden = true;
  $("completed-body").replaceChildren();
}
function showCompletedReview(d) {
  const { league, day, answered, balance } = d, user = state.user?.user_id;
  const key = JSON.stringify([league, day, answered, balance, user, deviceTheme()]);
  if (completedReview?.key === key) return;
  clearCompletedReview();
  const view = { key, league, day, user, answered, balance, records: new Map(), tab: "answer", revision: 0 };
  if (d.replay?.day === day) view.records.set(d.replay.slot, d.replay);
  completedReview = view;
  $("completed-review").hidden = false;
  void showCompletedSlot(view, answered - 1);
}
$("review-prev").onclick = () => showCompletedSlot(completedReview, completedReview.slot - 1);
$("review-next").onclick = () => showCompletedSlot(completedReview, completedReview.slot + 1);
async function showCompletedSlot(view, slot) {
  if (view !== completedReview || slot < 0 || slot >= view.answered) return;
  const { league, day } = view, revision = ++view.revision;
  const body = $("completed-body");
  view.dispose?.();
  view.dispose = undefined;
  view.slot = slot;
  $("review-number").textContent = (slot + 1) + "/" + view.answered;
  $("review-prev").disabled = slot === 0;
  $("review-next").disabled = slot === view.answered - 1;
  body.replaceChildren(el("p", "정답 차트를 불러오는 중…", "review-entry"));
  try {
    const record = view.records.get(slot) ?? await api("replay", undefined, { league, day, slot });
    if (completedReview !== view || revision !== view.revision) return;
    view.records.set(slot, record);
    body.replaceChildren();
    view.dispose = renderReview(body, record, league, view.balance, {
      initialView: view.tab,
      onViewChange: tab => { view.tab = tab; },
      onPeriodChange: period => savePeriod(league, period),
    });
  } catch (e) {
    if (completedReview !== view || revision !== view.revision) return;
    body.replaceChildren(el("p", e.message, "sheet-message"), btn("정답 차트 다시 불러오기", () => showCompletedSlot(view, slot)));
  }
}
function showQuiz(d) {
  if (state.daily?.league !== d.league || state.daily?.day !== d.day || state.daily?.question?.slot !== d.question?.slot)
    problemFrames = new Map();
  state.daily = d;
  $("balance").replaceChildren(balanceWithRate(d.balance, startingCents));
  $("progress").textContent = d.question ? (d.answered + 1) + " / " + d.count : "";
  $("quiz-date").textContent = d.day + " · 한국시간";
  $("chart-name").textContent = state.league === "stock" ? "주식" : "코인";
  $("choice").hidden = !d.question;
  $("quiz").classList.toggle("answering", !!d.question);
  if (!d.question) multiplierPicker.close();
  const hasLastAnswer = d.complete && d.answered > 0;
  $("quiz-unavailable").hidden = !!d.question || hasLastAnswer;
  $("question-card").hidden = !d.question;
  if (hasLastAnswer) showCompletedReview(d);
  else clearCompletedReview();
  void displayPeriod(preferredPeriod(state.league, d.question?.step));
}
function needUser() {
  if (state.user && !state.user.needs_nickname) return true;
  account();
  return false;
}
function renderLeagues() {
  for (const b of document.querySelectorAll("[data-league]")) {
    b.classList.toggle("active", b.dataset.league === state.league);
    b.setAttribute("aria-pressed", String(b.dataset.league === state.league));
  }
}
async function loadTab() {
  const nonce = ++state.revision,
    tab = state.tab;
  document.documentElement.dataset.screen = tab;
  if (completedReview && (tab !== "quiz" || completedReview.league !== state.league ||
      (completedReview.user && completedReview.user !== state.user?.user_id))) clearCompletedReview();
  renderLeagues();
  document.querySelectorAll(".tab").forEach((n) => (n.hidden = n.id !== tab));
  document.querySelectorAll("nav button").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === tab);
    b.setAttribute("aria-current", b.dataset.tab === tab ? "page" : "false");
  });
  if (arcade) {
    $("ranking").hidden = false;
    run(loadRanks)();
  }
  if (tab === "quiz") {
    const d = await api("daily", undefined, { league: state.league });
    if (nonce === state.revision) showQuiz(d);
  }
  if (tab === "friends") {
    const list = $("friend-list");
    list.replaceChildren();
    if (!state.user) {
      list.append(
        el("p", "친구와 메시지를 주고받으려면 로그인해 주세요.", "empty"),
        btn("로그인", account, "primary"),
      );
      return;
    }
    const d = await api("friends");
    if (nonce !== state.revision) return;
    for (const p of d.incoming)
      list.append(
        row(
          label(p.nickname, "받은 요청"),
          btn("수락", async () => {
            await api("respond", { target: p.user_id, accept: true });
            await loadTab();
          }),
          btn("거절", async () => {
            await api("respond", { target: p.user_id, accept: false });
            await loadTab();
          }),
        ),
      );
    for (const p of d.outgoing) list.append(row(label(p.nickname, "친구 요청을 보냈습니다.")));
    for (const p of d.friends)
      list.append(
        row(
          label(
            p.nickname,
            p.status === "online"
              ? "접속 중 · " + (roomNames[p.room] || p.room)
              : p.status === "away"
                ? "자리 비움"
                : "오프라인",
          ),
          btn(p.unread ? "메시지 " + p.unread : "메시지", () => chat(p)),
        ),
      );
    if (!list.childElementCount)
      list.append(el("p", "아직 친구가 없습니다. 친구의 회원 ID로 요청을 보낼 수 있습니다.", "empty"));
  }
  if (tab === "ranking") await loadRanks();
}
// The cabinet keeps the ranking alongside a live chart. Changing its filters
// must not destroy the chart, its zoom, drawings, or a pending question.
let rankRevision = 0;
async function loadRanks() {
  const nonce = ++rankRevision;
  const list = $("rank-list");
  list.replaceChildren();
  if ($("scope").value === "friends" && !state.user) {
    list.append(btn("친구 순위 로그인", account, "primary"));
    return;
  }
  const d = await api("ranks", undefined, {
    league: state.league,
    period: state.period,
    scope: $("scope").value,
  });
  if (nonce !== rankRevision) return;
  if (d.mine)
    list.append(
      row(
        label("내 순위 · " + d.mine.rank + "위", d.mine.days + "일 완료"),
        el("strong", rateText(d.mine.net), rateClass(d.mine.net)),
      ),
    );
  for (const r of d.rows) {
    const medal = $("scope").value === "all" && r.rank <= 3;
    const rankLabel = medal ? ["금", "은", "동"][r.rank - 1] : String(r.rank);
    const number = el("b", rankLabel, "rank-no" + (medal ? " medal-" + r.rank : ""));
    number.setAttribute("aria-label", r.rank + "위");
    list.append(
      row(
        number,
        label(
          r.nickname,
          (medal && !arcade
            ? periodNames[state.period] +
              " " +
              (state.league === "coin" ? "코인" : "주식") +
              " " +
              r.rank +
              "위 · "
            : "") +
            r.days +
            "일 완료",
        ),
        el("strong", rateText(r.net), rateClass(r.net)),
      ),
    );
  }
  if (!d.rows.length) list.append(el("p", "이 기간에 오늘의 퀴즈를 마친 참가자가 없습니다.", "empty"));
}
function tab(name) {
  state.tab = name;
  if (sheet.open) sheet.close();
  return loadTab();
}
for (const b of document.querySelectorAll("[data-tab]")) b.onclick = run(() => tab(b.dataset.tab));
for (const b of document.querySelectorAll("[data-league]"))
  b.onclick = run(() => {
    state.league = b.dataset.league;
    localStorage.setItem("club.league", state.league);
    state.daily = null;
    return loadTab();
  });
const periodNames = { day: "일간", week: "주간", month: "월간" };
for (const [id, name] of Object.entries(periodNames)) {
  const b = btn(
    name,
    async () => {
      state.period = id;
      for (const other of $("periods").children) other.classList.toggle("active", other === b);
      await loadRanks();
    },
    id === "day" ? "active" : "",
  );
  $("periods").append(b);
}
$("scope").onchange = run(loadRanks);
const multiplierPicker = setupWheelPicker($("multiplier"), {
  values: Array.from({ length: 10 }, (_, i) => i + 1),
  formatValue: value => value + "배",
  change(value) {
    state.leverage = value;
    multiplierPicker.setValue(value);
  },
});
multiplierPicker.setValue(state.leverage);
function renderReview(box, record, league, balance, options) {
  const settled = record.balance ?? balance;
  const result = { ...record, balance: settled, startingBalance: record.startingBalance ?? (settled - record.profit) };
  return mountReview(box, result, loadChart(league), deviceTheme(), {
    ...options, period: preferredPeriod(league, record.step),
    fetchFrame: period => frameRequest(league, record.day, record.slot, period, "answer"),
  });
}
function openReview(record, league, { advance, onList, balance } = {}) {
  const box = modal((record.slot + 1) + "번 문제 복기", "game-font");
  let removeChart;
  disposeReview = () => {
    removeChart?.();
    advance?.();
  };
  removeChart = renderReview(box, record, league, balance, {
    onComplete: advance ? () => sheet.close() : undefined, onList,
    onPeriodChange: advance ? period => savePeriod(league, period) : undefined,
  });
}
for (const b of document.querySelectorAll("[data-side]"))
  b.onclick = run(() => {
    if (!needUser() || !state.daily?.question) return;
    const d = state.daily,
      side = b.dataset.side,
      lev = side === "skip" ? 1 : state.leverage,
      league = state.league;
    const data = {
      day: d.day,
      slot: d.question.slot,
      league,
      side,
      leverage: lev,
      request: requestId(),
    };
    const box = modal("선택 확정", "game-font");
    box.append(
      el(
        "p",
        data.slot +
          1 +
          "번 문제 · " +
          sideName[side] +
          (side === "skip" ? "" : " " + lev + "배") +
          "로 제출할까요?",
      ),
    );
    const send = btn(
      "제출",
      async () => {
        send.disabled = true;
        try {
          const next = await api("answer", data);
          if (state.league !== league || state.tab !== "quiz") return;
          ++state.revision;
          if (arcade) run(loadRanks)();
          const advance = () => {
            if (state.league === league && state.tab === "quiz" &&
                state.daily?.day === d.day && state.daily.question?.slot === data.slot) showQuiz(next);
          };
          if (next.replay && send.isConnected && sheet.open) openReview(next.replay, league, { advance, balance: next.balance });
          else {
            if (send.isConnected && sheet.open) sheet.close();
            advance();
          }
        } catch (e) {
          if (e.code === "order" || e.code === "day") {
            sheet.close();
            await loadTab();
          }
          throw e;
        } finally {
          send.disabled = false;
        }
      },
      "primary",
    );
    box.append(
      group(
        btn("돌아가기", () => sheet.close()),
        send,
      ),
    );
  });
$("reset-chart").onclick = () => state.chart?.fit();
$("drawing").onclick = () => {
  const box = modal("차트 그리기", "game-font");
  for (const [kind, name] of [
    ["trend", "추세선"],
    ["fib", "피보나치 되돌림"],
  ])
    box.append(
      btn(name, () => {
        sheet.close();
        state.chart.mode = kind;
        state.chart.start = null;
        state.chart.done = () => note("차트에 표시했습니다.", "game-font");
        note("차트에서 시작점과 끝점을 차례로 누르세요.", "game-font");
      }),
    );
  box.append(
    btn("그린 선 지우기", () => {
      state.chart.clear();
      sheet.close();
    }),
  );
};
$("rules").onclick = () =>
  modal("채점 규칙", "game-font").append(
    el(
      "p",
      "각 리그는 한국시간 자정에 5문제가 열립니다. 모두 같은 과거 차트를 보고 $1,000의 모의 자산으로 시작합니다. 채점 기준은 코인 1시간봉, 주식 일봉입니다.",
    ),
    el(
      "p",
      "마지막 공개 봉의 종가가 진입가입니다. 이후 48봉 안에 먼저 닿은 +5% 또는 −5%에서 정산합니다. 가격이 기준을 건너뛰고 열리면 시가를 적용합니다. 어느 쪽에도 닿지 않으면 마지막 종가로 정산합니다.",
    ),
    el(
      "p",
      "진입과 정산 시 각각 거래금액의 0.04%를 반영합니다. 배율은 1배부터 10배까지이며 잔액의 최저값은 0입니다. 스킵하면 잔액이 유지됩니다.",
    ),
    el(
      "p",
      "하루를 마치거나 잔액이 0이 되면 순위에 반영합니다. 주간·월간은 완료한 날짜의 수익률 합계입니다. 동점이면 같은 점수를 먼저 달성한 사람이 앞섭니다. 제출한 문제는 참여 기록에서 바로 다시 볼 수 있습니다.",
    ),
  );
function checkbox(text, checked, change) {
  const l = el("label", undefined, "line"),
    c = el("input");
  c.type = "checkbox";
  c.checked = !!checked;
  c.onchange = run(() => change(c.checked));
  l.append(el("span", text), c);
  return l;
}
function number(labelText, value, min, max, step, change) {
  const n = el("input");
  n.type = "number";
  Object.assign(n, { value, min, max, step });
  n.onchange = () => {
    const clamped = Math.max(
      min,
      Math.min(max, Number.isFinite(n.valueAsNumber) ? n.valueAsNumber : value),
    );
    n.value = clamped;
    change(clamped);
  };
  return field(labelText, n);
}
function indicatorFields(spec, cfg) {
  const fields = document.createDocumentFragment();
  const opt = cfg.indicators[spec.id];
  fields.append(
    checkbox("사용", opt.enabled, (v) => (opt.enabled = v)),
    checkbox("숨기기", opt.hidden, (v) => (opt.hidden = v)),
  );
  for (const p of spec.params)
    fields.append(number(p.label, opt[p.key], p.min, p.max, p.step, (v) => (opt[p.key] = v)));
  const appearance = INDICATOR_APPEARANCE[spec.id];
  for (const ref of appearance.levels || []) {
    const value = cfg.references[spec.id]?.[ref.key] ?? ref.value;
    fields.append(number(ref.label, value, -10000, 10000, 0.1, (v) => {
      (cfg.references[spec.id] ||= {})[ref.key] = v;
    }));
  }
  for (const { key, label: caption } of indicatorColorFields(spec.id)) {
    if (appearance.fills?.some((fill) => fill.key === key)) continue;
    const color = el("input");
    color.type = "color";
    color.value = indicatorColor(spec.id, key, opt, deviceTheme());
    color.oninput = () => (opt.colors[key] = color.value);
    fields.append(field(caption + " 색", color));
  }
  return fields;
}
$("indicators").onclick = () => {
  const box = modal("보조지표", "game-font indicator-settings");
  const league = state.league, cfg = loadChart(league);
  function saveAndDraw(value) {
    saveChart(league, value);
    draw(displayedBars);
  }
  box.append(
    checkbox("거래량", cfg.volume, (v) => (cfg.volume = v)),
    checkbox("기준선", cfg.levels, (v) => (cfg.levels = v)),
    number("선 두께", cfg.width, 1, 4, 1, (v) => (cfg.width = v)),
    number("지표 패널 높이", cfg.pane, 55, 160, 1, (v) => (cfg.pane = v)),
  );
  for (const spec of INDICATORS) {
    const { id } = spec;
    const details = el("details"), summary = el("summary", spec.short + " · " + spec.name);
    const fields = el("div");
    fields.append(indicatorFields(spec, cfg));
    function closeIndicator() {
      const saved = loadChart(league);
      cfg.indicators[id] = saved.indicators[id];
      cfg.references[id] = saved.references[id];
      details.open = false;
      fields.replaceChildren(indicatorFields(spec, cfg));
      summary.focus({ preventScroll: true });
    }
    const actions = group(
      btn("적용", () => {
        const saved = loadChart(league);
        saved.indicators[id] = cfg.indicators[id];
        saved.references[id] = cfg.references[id];
        saveAndDraw(saved);
        closeIndicator();
      }, "primary"),
      btn("취소", closeIndicator),
    );
    details.append(summary, fields, actions);
    box.append(details);
  }
  function applyAll(value) {
    saveAndDraw(value);
    sheet.close();
  }
  const footer = group(
    btn("전체 초기화", () => applyAll(defaults())),
    btn("적용", () => applyAll(cfg), "primary"),
  );
  footer.setAttribute("role", "group");
  footer.setAttribute("aria-label", "보조지표 전체 설정");
  box.append(footer);
};
const loginChannel = "BroadcastChannel" in window ? new BroadcastChannel("club-login") : null;
let loginWindow = null, loginAttempt = 0, finishedFlow = "", receivedFlow = "", loginTimer = 0, polling = false;
let nativeSheetFlow = "";
async function login(provider) {
  const attempt = ++loginAttempt;
  const popup = window.open("about:blank", "club-account");
  let d;
  try {
    d = await api("auth/" + provider, {});
  } catch (e) {
    if (attempt !== loginAttempt) return;
    popup?.close();
    throw e;
  }
  if (attempt !== loginAttempt) return;
  loginWindow = popup;
  sessionStorage.setItem("club.flow", JSON.stringify({ ...d, expires: Date.now() + 600000 }));
  if (popup) {
    popup.opener = null;
    popup.location.replace(d.url);
  } else {
    const a = el("a", "로그인 페이지 열기");
    a.href = d.url;
    a.target = "_blank";
    a.rel = "noopener";
    content.append(a);
  }
  note("열린 창에서 로그인을 마쳐 주세요.");
  watchLogin();
}
function finishWindow(flow) {
  sessionStorage.removeItem("club.flow");
  receivedFlow = flow;
  finishedFlow = "";
  nativeSheetFlow = "";
  loginChannel?.postMessage({ event: "received", flow });
  try { loginWindow?.close(); } catch {}
  loginWindow = null;
}
async function checkReturnedLogin(flow, sheetOpen = false) {
  if (receivedFlow === flow) return true;
  const pending = JSON.parse(sessionStorage.getItem("club.flow") || "null");
  // A replaced or cleared attempt no longer needs its native sheet.
  if (!pending || pending.flow !== flow) return sheetOpen;
  if (sheetOpen) nativeSheetFlow = flow;
  finishedFlow = flow;
  await watchLogin();
  return receivedFlow === flow;
}
// The iOS sheet can cover the web view. Its timer asks the original page to check
// with its own poll proof and returns true only when that flow has settled.
window.chartClubCheckLogin = (flow) => checkReturnedLogin(flow, true);
window.addEventListener("club-login-return", async ({ detail }) => {
  if (!detail?.flow) return;
  if (nativeSheetFlow === detail.flow) nativeSheetFlow = "";
  // Older iOS builds also send this event if the browser closes before the
  // provider reply arrives. Closing a window does not settle a login.
  const settled = await checkReturnedLogin(detail.flow);
  if (!settled && !detail.completed && JSON.parse(sessionStorage.getItem("club.flow") || "null")?.flow === detail.flow) {
    note("로그인 결과를 확인하고 있습니다. 인증을 마치지 않았다면 다시 로그인해 주세요.");
  }
});
if (loginChannel) loginChannel.onmessage = ({ data }) => {
  if (data?.event !== "finished") return;
  if (data.flow === receivedFlow) loginChannel.postMessage({ event: "received", flow: receivedFlow });
  else void checkReturnedLogin(data.flow);
};
async function watchLogin() {
  clearTimeout(loginTimer);
  if (polling) return;
  let saved = sessionStorage.getItem("club.flow");
  if (!saved) return;
  const d = JSON.parse(saved);
  if (Date.now() > d.expires) {
    finishWindow(d.flow);
    error(new Error("로그인 요청이 만료되었습니다. 다시 로그인해 주세요."));
    return;
  }
  if (document.hidden && finishedFlow !== d.flow) return;
  polling = true;
  let consumed = false;
  try {
    if (!d.exchanged) {
      const p = await api("auth/poll", { flow: d.flow, poll_token: d.poll_token });
      if (sessionStorage.getItem("club.flow") !== saved || p.pending) return;
      // The server has exchanged this proof for a session cookie exactly once.
      // If the session read is interrupted, retry the read, not the exchange.
      saved = JSON.stringify({ ...d, exchanged: true });
      sessionStorage.setItem("club.flow", saved);
    }
    await session();
    if (sessionStorage.getItem("club.flow") !== saved) return;
    finishWindow(d.flow);
    consumed = true;
    if (!state.user) throw new Error("로그인 정보를 불러오지 못했습니다. 다시 로그인해 주세요.");
    if (sheet.open) sheet.close();
    if (state.user.needs_nickname) account();
    note("로그인 성공!", "game-font");
    await loadTab();
  } catch (e) {
    if (!consumed && sessionStorage.getItem("club.flow") !== saved) return;
    if (!consumed && ["login_failed", "login_expired", "login_poll", "account_banned"].includes(e.code)) finishWindow(d.flow);
    error(e);
  } finally {
    polling = false;
    const next = JSON.parse(sessionStorage.getItem("club.flow") || "null");
    if (next && next.flow !== nativeSheetFlow) loginTimer = setTimeout(watchLogin, 1800);
  }
}
function account() {
  if (arcade) {
    note("퀴즈에 참여하고 기록을 보려면 게임에 로그인해 주세요.", "game-font");
    return;
  }
  const box = modal("계정 및 설정");
  if (!state.user) {
    box.append(el("p", "게임에서 사용하던 계정으로 로그인하세요."));
    for (const p of state.providers.filter((p) => p.enabled))
      box.append(
        btn((p.id === "google" ? "Google" : "카카오") + " 로그인", () => login(p.id), "primary"),
      );
  } else if (state.user.needs_nickname) {
    const n = el("input");
    n.value = state.user.nickname;
    n.maxLength = 24;
    box.append(
      field("닉네임", n),
      btn(
        "저장",
        async () => {
          await api("nickname", { nickname: n.value });
          await session();
          sheet.close();
          await loadTab();
        },
        "primary",
      ),
    );
  } else {
    box.append(
      label(state.user.nickname, "회원 ID " + state.user.user_id),
      btn("회원 ID 복사", async () => {
        await navigator.clipboard.writeText(state.user.user_id);
        note("회원 ID를 복사했습니다.");
      }),
      btn("알림·차단 설정", preferences),
      btn("로그아웃", async () => {
        await api("logout", {});
        state.user = null;
        clearCompletedReview();
        const reg = await navigator.serviceWorker?.getRegistration().catch(() => null);
        const sub = await reg?.pushManager?.getSubscription().catch(() => null);
        await sub?.unsubscribe().catch(() => {});
        sheet.close();
        await loadTab();
      }),
    );
  }
  box.append(
    checkbox("밝은 화면", deviceTheme() === "light", (v) => {
      localStorage.setItem("club.theme", v ? "light" : "dark");
      theme();
      if (state.daily?.complete && state.daily.answered && state.tab === "quiz") void showCompletedReview(state.daily);
      else if (state.daily) draw(displayedBars);
    }),
  );
  const a = el("a", "Chart Club 게임 열기");
  a.href = "https://duki-programming.github.io/chartclub/game/";
  a.target = "_blank";
  a.rel = "noopener";
  box.append(a);
}
$("account").onclick = account;
$("add-friend").onclick = () => {
  if (!needUser()) return;
  const box = modal("친구 추가"),
    n = el("input");
  n.autocapitalize = "none";
  box.append(
    field("친구의 회원 ID", n),
    btn(
      "친구 요청 보내기",
      async () => {
        await api("request", { target: n.value.trim() });
        sheet.close();
        await loadTab();
      },
      "primary",
    ),
  );
};
async function chat(person) {
  if (!state.user) return;
  const box = modal(person.nickname);
  state.chat = person.user_id;
  const thread = el("div", undefined, "stack");
  let first = 0,
    last = 0;
  const line = (m) => {
    const mine = m.sender === state.user.user_id,
      n = el("div", undefined, "msg" + (mine ? " mine" : ""));
    n.append(el("span", m.kind === "invite" ? "게임 접속 초대" : m.body));
    if (m.kind === "invite") {
      const a = el("a", " 게임 열기");
      a.href = "https://duki-programming.github.io/chartclub/game/";
      a.target = "_blank";
      a.rel = "noopener";
      n.append(a);
    }
    if (mine)
      n.append(
        btn("삭제", async () => {
          await api("erase", { id: m.id });
          await chat(person);
        }),
      );
    return n;
  };
  async function messages(older = false) {
    const d = await api("thread", undefined, {
      target: person.user_id,
      ...(older ? { before: first } : {}),
    });
    if (state.chat !== person.user_id) return;
    if (older) {
      thread.prepend(...d.messages.map(line));
    } else thread.replaceChildren(...d.messages.map(line));
    if (d.messages.length) {
      first = d.messages[0].id;
      last = Math.max(last, d.messages.at(-1).id);
      await api("read", { target: person.user_id, id: last });
    }
    more.hidden = d.messages.length < 50;
  }
  const more = btn("이전 메시지", () => messages(true));
  const input = el("textarea");
  input.rows = 2;
  input.maxLength = 500;
  const send = btn(
    "보내기",
    async () => {
      const body = input.value.trim();
      if (!body) return;
      send.disabled = true;
      const key = input.dataset.key || requestId();
      input.dataset.key = key;
      try {
        await api("send", { target: person.user_id, body, kind: "message", request: key });
        input.value = "";
        delete input.dataset.key;
        await messages();
      } finally {
        send.disabled = false;
      }
    },
    "primary",
  );
  input.oninput = () => delete input.dataset.key;
  const menu = btn("친구 관리", () => {
    const b = modal("친구 관리"),
      reason = el("textarea");
    b.append(
      label(person.nickname),
      btn("차단", async () => {
        await api("block", { target: person.user_id, blocked: true });
        sheet.close();
        await loadTab();
      }),
      btn("친구 삭제", async () => {
        await api("remove", { target: person.user_id });
        sheet.close();
        await loadTab();
      }),
      field("신고 사유", reason),
      btn("신고 접수", async () => {
        await api("report", { target: person.user_id, reason: reason.value });
        sheet.close();
        note("신고를 접수했습니다.");
      }),
    );
  });
  box.append(
    group(
      btn("게임에 초대", async () => {
        await api("send", { target: person.user_id, kind: "invite", request: requestId() });
        await messages();
      }),
      menu,
    ),
    more,
    thread,
    field("메시지", input),
    send,
  );
  await messages();
  state.refreshChat = async () => {
    if (state.chat === person.user_id && !input.value && !document.hidden) await messages();
  };
}
const names = {
  poke: "찌르기",
  friend: "친구 요청·수락",
  message: "친구 메시지",
  invite: "게임 초대",
  online: "친구 접속",
  daily: "오늘의 차트 퀴즈",
};
async function notices(highlight = "") {
  if (!needUser()) return;
  const box = modal("알림"),
    d = await api("notices");
  box.append(btn("알림 설정", preferences));
  if (!d.notices.length) box.append(el("p", "아직 받은 알림이 없습니다.", "empty"));
  for (const n of d.notices) {
    const item = btn("", () => follow(n.kind, n.other, n.id, true), "secondary notice-row");
    item.append(label(n.body || names[n.kind] || "새 알림", new Date(n.created).toLocaleString("ko-KR")));
    if (String(n.id) === highlight) item.setAttribute("aria-current", "true");
    box.append(item);
  }
  box.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest" });
}
async function follow(kind, id, noticeId, fromList = false) {
  if (kind === "daily") return tab("quiz");
  if (!needUser()) return;
  if (kind === "poke" && !fromList) return notices(String(noticeId));
  await tab("friends");
  if (kind === "friend_request") return;
  const d = await api("friends"),
    p = d.friends.find((p) => p.user_id === id);
  if (p) await chat(p);
}
$("bell").onclick = run(() => notices());
const iosPush = window.webkit?.messageHandlers?.chartClubPush;
// The original Xcode app has haptics but no push bridge. Keep it useful while open.
let noticeUser, cursor = 0, checking = false, nativePushActive = false;
async function checkNotices() {
  const user = state.user;
  if (arcade || !user || user.needs_nickname || checking || document.hidden ||
      !window.webkit?.messageHandlers?.chartClubWheelHaptic || nativePushActive) return;
  checking = true;
  try {
    const same = noticeUser === user;
    const { notices } = await api("notices", undefined, { after: same ? cursor : 0 });
    if (user !== state.user) return;
    const latest = notices.find(n => ["poke", "friend_request", "friend_accepted"].includes(n.kind));
    if (same && latest?.body && !nativePushActive) note(latest.body, "game-font");
    noticeUser = user;
    cursor = notices[0]?.id ?? (same ? cursor : 0);
  } finally {
    checking = false;
  }
}
async function refreshPhoneRegistration() {
  nativePushActive = false;
  if (!iosPush) return;
  const user = state.user, settings = await api("settings");
  if (state.user !== user || !settings.deviceActive || !settings.applePush) return;
  const endpoint = await iosPush.postMessage("refresh");
  if (state.user !== user) return;
  if (endpoint) await api("device", { endpoint });
  else await api("device", { remove: true });
  nativePushActive = !!endpoint;
}
async function preferences() {
  const box = modal("알림 및 차단"),
    d = await api("settings");
  const prefs = Object.fromEntries(Object.entries(d.prefs).map(([k, v]) => [k, !!v]));
  for (const [k, t] of Object.entries(names))
    box.append(
      checkbox(t, prefs[k], async (v) => {
        prefs[k] = v;
        await api("preferences", prefs);
      }),
    );
  if (iosPush && (d.applePush || d.deviceActive)) {
    box.append(btn(d.deviceActive ? "이 기기 푸시 끄기" : "이 기기 푸시 켜기", async () => {
      if (d.deviceActive) {
        await api("device", { remove: true });
        noticeUser = null;
      }
      else {
        const user = state.user;
        const endpoint = await iosPush.postMessage("enable");
        if (state.user !== user) return;
        if (!endpoint) throw new Error("아이폰 설정에서 차트 퀴즈 클럽의 알림을 허용해 주세요.");
        await api("device", { endpoint });
      }
      nativePushActive = !d.deviceActive;
      await preferences();
    }));
  } else if ("serviceWorker" in navigator && "PushManager" in window && d.publicKey) {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    const registered = sub && d.deviceActive;
    box.append(
      btn(registered ? "이 기기 푸시 끄기" : "이 기기 푸시 켜기", async () => {
        if (registered) {
          await api("device", { endpoint: sub.endpoint, remove: true });
          await sub.unsubscribe();
        } else {
          const key = Uint8Array.from(atob(d.publicKey.replace(/-/g, "+").replace(/_/g, "/")), (s) =>
            s.charCodeAt(0),
          );
          sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
          await api("device", { endpoint: sub.endpoint });
        }
        await preferences();
      }),
    );
  } else
    box.append(
      el(
        "p",
        "푸시를 지원하는 브라우저에서 차트 퀴즈 클럽을 홈 화면에 설치하면 기기 알림을 받을 수 있습니다.",
        "note",
      ),
    );
  for (const id of d.blocks)
    box.append(
      row(
        label("차단한 회원", id),
        btn("해제", async () => {
          await api("block", { target: id, blocked: false });
          await preferences();
        }),
      ),
    );
}
$("history").onclick = run(async () => {
  if (!needUser()) return;
  const league = state.league, box = modal("참여 기록", "game-font");
  const list = el("div", undefined, "list review-history");
  let cursor, selected, selection = 0;
  const more = btn("이전 기록 더 보기", loadPage);
  more.hidden = true;
  box.append(list, more);

  async function loadPage() {
    more.disabled = true;
    try {
      const query = cursor ? { league, before: cursor } : { league };
      const d = await api("history", undefined, query);
      if (!list.isConnected || !sheet.open) return;
      if (!list.children.length && !d.history.length) list.append(el("p", "아직 제출한 문제가 없습니다.", "empty"));
      for (const a of d.history) {
        const title = a.day + " · " + (a.slot + 1) + "번 문제";
        const item = btn("", async () => {
          const current = ++selection;
          const record = await api("replay", undefined, { league, day: a.day, slot: a.slot });
          if (current !== selection || !item.isConnected || !sheet.open) return;
          selected?.removeAttribute("aria-current");
          selected = item;
          item.setAttribute("aria-current", "true");
          const scroll = sheet.scrollTop;
          openReview(record, league, { balance: a.balance, onList: () => {
            modal("참여 기록", "game-font").append(list, more);
            sheet.scrollTop = scroll;
            item.focus({ preventScroll: true });
          } });
        }, "row");
        const details = label(title, sideName[a.side] + (a.side === "skip" ? "" : " " + a.leverage + "배") + " · 잔액 ");
        details.querySelector("small").append(balanceWithRate(a.balance, a.startingBalance));
        item.append(details, el("span", "복기 ›"));
        list.append(item);
      }
      cursor = d.nextBefore;
      more.hidden = !cursor;
    } finally {
      more.disabled = false;
    }
  }
  await loadPage();
});
async function start() {
  if (arcade) {
    state.user = arcade.user;
    return loadTab();
  }
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});
  const link = new URL(location.href).searchParams;
  const entry = link.get("tab");
  if (entry === "friends" || entry === "ranking") state.tab = entry;
  const auth = session().catch(() => {});
  if (state.tab !== "quiz") await auth;
  await Promise.all([auth, loadTab()]);
  if (state.user?.needs_nickname) account();
  watchLogin();
  if (link.has("notice")) await follow(link.get("notice"), link.get("user") || "", link.get("id") || "");
}
window.addEventListener("club-push-open", event => {
  if (!arcade) run(async () => {
    await ready;
    await notices(String(event.detail?.id || ""));
  })();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    if (!arcade) watchLogin();
    if (!sheet.open) run(loadTab)();
  }
});
setInterval(() => {
  if (document.hidden) return;
  checkNotices().catch(() => {});
  if (sheet.open && state.chat) run(state.refreshChat || (() => {}))();
  else if (!sheet.open && state.tab === "friends") run(loadTab)();
  else if (
    !sheet.open &&
    state.tab === "quiz" &&
    state.daily &&
    new Date(Date.now() + 32400000).toISOString().slice(0, 10) !== state.daily.day
  )
    run(loadTab)();
}, 15000);
const ready = run(start)();
