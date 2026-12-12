const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const percent = new Intl.NumberFormat("en-US", {
  style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2, signDisplay: "exceptZero",
});
export const startingCents = 100000;
export const rateText = (net, basis = startingCents) => percent.format(basis ? net / basis : 0);
export const rateClass = net => net > 0 ? "positive" : net < 0 ? "negative" : "flat";

export function balanceWithRate(balance, basis) {
  const amount = document.createElement("span");
  amount.className = "balance-and-rate";
  amount.textContent = usd.format(balance / 100);
  if (Number.isFinite(basis)) {
    const rate = document.createElement("span"), net = balance - basis;
    rate.className = "return-rate " + rateClass(net);
    rate.textContent = "(" + rateText(net, basis) + ")";
    amount.append(" ", rate);
  }
  return amount;
}
