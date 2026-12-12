// Shared by the live cinema and the arcade. The quiz overrides only time
// labels so an anonymous question cannot disclose the trading date.
export function cinemaChartOptions(L, fontSize) {
  return {
    autoSize: true,
    layout: { background: { color: '#10171f' }, textColor: '#8b9aac', fontFamily: 'Segoe UI, sans-serif', fontSize, attributionLogo: true, panes: { separatorColor: '#25313e', separatorHoverColor: '#617387', enableResize: true } },
    grid: { vertLines: { color: '#1a2530' }, horzLines: { color: '#1a2530' } },
    rightPriceScale: { borderVisible: false, minimumWidth: 76 },
    timeScale: { borderVisible: false, timeVisible: true, secondsVisible: false, rightOffset: 5, barSpacing: 6 },
    crosshair: { mode: L.CrosshairMode.Normal, vertLine: { color: '#61798c', labelBackgroundColor: '#334657' }, horzLine: { color: '#61798c', labelBackgroundColor: '#334657' } },
    handleScroll: true, handleScale: true,
  };
}
