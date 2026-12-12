import { cinemaChartOptions } from '../market-peek/chart/options.mjs';
import { CHART_COLORS } from '../market-peek/indicator-appearance.mjs';

const bridge = parent.BTCQuiz.connect(window);
window.chartClubArcade = {
  ...bridge,
  chartOptions: cinemaChartOptions,
  colors: CHART_COLORS.dark,
};
const $ = id => document.getElementById(id);
const ranking = $('ranking');
const heading = $('quiz').querySelector('.heading');
const toggle = document.createElement('button');
toggle.className = 'rank-toggle';
toggle.textContent = '순위';
toggle.setAttribute('aria-controls', 'ranking');
function showRanks(open) {
  document.body.classList.toggle('show-ranks', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.textContent = open ? '차트' : '순위';
}
showRanks(false);
toggle.onclick = () => showRanks(!document.body.classList.contains('show-ranks'));
heading.append(toggle);
const close = document.createElement('button');
close.className = 'arcade-close';
close.setAttribute('aria-label', '차트 퀴즈 닫기');
close.textContent = '×';
document.body.append(close);
close.onclick = bridge.close;
window.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || event.defaultPrevented || $('sheet').open ||
      document.querySelector('[aria-expanded="true"].wheel-picker')) return;
  event.preventDefault();
  if (document.body.classList.contains('show-ranks')) showRanks(false);
  else bridge.close();
});
ranking.querySelector('h1').textContent = '퀴즈 순위';
$('history').textContent = '차트 복기';
if (!bridge.user) {
  const guest = document.createElement('span');
  guest.className = 'guest-caption';
  guest.textContent = '관전 중';
  heading.querySelector('h1').after(guest);
}
window.focus();
import('./app.mjs').catch(() => { $('ohlc').textContent = '퀴즈를 불러오지 못했습니다. 다시 열어 주세요.'; });
