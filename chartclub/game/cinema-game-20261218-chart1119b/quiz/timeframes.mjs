import { setupWheelPicker } from "./wheel-picker.mjs";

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
export function setupPeriodPicker(button, { change, onOpenChange }) {
  const group = document.createElement("div");
  group.className = "period-buttons";
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", button.getAttribute("aria-label"));
  const wheel = setupWheelPicker(button, { values: periods, formatValue: periodName, change, onOpenChange });
  for (const [period, label] of labels) {
    const option = document.createElement("button");
    option.type = "button";
    option.textContent = period < 86400 ? label.slice(0, -1) : label;
    option.setAttribute("aria-label", label);
    option.disabled = true;
    option.onclick = () => {
      if (option.getAttribute("aria-pressed") !== "true") change(period);
    };
    group.append(option);
  }
  button.after(group);
  return {
    setValue(period) {
      wheel.setValue(period);
      for (const [i, option] of Array.from(group.children).entries()) {
        option.disabled = button.disabled;
        option.setAttribute("aria-pressed", String(periods[i] === period));
      }
    },
    close: wheel.close,
  };
}
export function nativeFrame(record) {
  return { period: record.step, problem: record.bars.slice(0, record.entry + 1),
    updates: record.bars.slice(record.entry + 1), settlement: record.exit - record.entry - 1 };
}
export function appendCandle(bars, update) {
  if (bars.at(-1)?.time === update.time) bars[bars.length - 1] = update;
  else bars.push(update);
}
