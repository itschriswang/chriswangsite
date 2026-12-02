import { useEffect, useRef } from 'react';
import { Chart, BarController, BarElement, LinearScale, CategoryScale, Tooltip } from 'chart.js';
import { CATEGORIES } from './data/factors';
import { CHART_UI } from './data/copy';
import { fill } from './data/storyCopy';
import { prefersReducedMotion } from '../utils/media';

// Register only what these charts use; chart.js/auto doubles the bundle.
Chart.register(BarController, BarElement, LinearScale, CategoryScale, Tooltip);

const SANS = "'IBM Plex Sans',system-ui,sans-serif";
const TOOLTIP_STYLE = {
  backgroundColor: 'rgba(18,18,14,0.96)', titleColor: '#F4F6EE', bodyColor: 'rgba(244,246,238,0.85)',
  titleFont: { family: SANS, size: 11 }, bodyFont: { family: SANS, size: 11 },
  borderColor: 'rgba(181,196,43,0.5)', borderWidth: 1,
};
const AXIS_TICKS = { font: { family: SANS, size: 11 }, color: '#65695B' };
const GRID = { color: 'rgba(39,46,9,0.06)' };

// The one month list the footprint charts and dashboard both read from.
export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const monthLabel = (key) => {
  const [y, m] = key.split('-');
  return MONTH_NAMES[Number(m) - 1].slice(0, 3) + ' ' + y.slice(2);
};


// ---------------------------------------------------------------------------
// Monthly stacked bars by category.
// ---------------------------------------------------------------------------
export function TrendChart({ agg }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  useEffect(() => {
    const ctx = canvasRef.current;
    if (!ctx) return;
    const ch = new Chart(ctx.getContext('2d'), {
      type: 'bar',
      data: { labels: [], datasets: [] },
      options: {
        responsive: true, maintainAspectRatio: false,
        animation: prefersReducedMotion() ? false : { duration: 350 },
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            ...TOOLTIP_STYLE,
            callbacks: {
              label: (c) => ' ' + c.dataset.label + ': ' + (Math.round(c.raw * 100) / 100).toFixed(2) + ' t',
              footer: (items) => fill(CHART_UI.monthTotal, { t: (Math.round(items.reduce((s, i) => s + i.raw, 0) * 100) / 100).toFixed(2) }),
            },
            footerFont: { family: SANS, size: 11 },
          },
        },
        scales: {
          // Horizontal month labels with auto-skip: on a phone the twelve
          // labels would otherwise rotate and collide.
          x: { stacked: true, grid: { display: false }, ticks: { ...AXIS_TICKS, maxRotation: 0, autoSkip: true, autoSkipPadding: 10 } },
          y: { stacked: true, grid: GRID, ticks: AXIS_TICKS, title: { display: true, text: 'tCO₂-e / month', font: { size: 11 }, color: '#65695B' } },
        },
      },
    });
    chartRef.current = ch;
    return () => { ch.destroy(); chartRef.current = null; };
  }, []);

  useEffect(() => {
    const ch = chartRef.current;
    if (!ch) return;
    ch.data.labels = agg.months.map(monthLabel);
    ch.data.datasets = CATEGORIES
      .filter((cat) => agg.months.some((m) => (agg.byMonth[m][cat.id] || 0) > 0))
      .map((cat) => ({
        label: cat.label,
        data: agg.months.map((m) => agg.byMonth[m][cat.id] || 0),
        // Months the audit flags as forecast draw paler, so the part of the
        // year that had not happened yet reads as different at a glance.
        backgroundColor: agg.months.map((m) => ((agg.forecastMonths || []).includes(m) ? cat.hex + '73' : cat.hex)),
        // 2px surface gap between stacked segments and bars.
        borderColor: '#FFFFFF', borderWidth: 1,
        maxBarThickness: 44,
      }));
    ch.update(prefersReducedMotion() ? 'none' : undefined);
  }, [agg]);

  return (
    <div className="fp-chart-wrap" style={{ height: 260 }}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={'Stacked monthly bar chart of the footprint by category. Worst month ' + (agg.worstMonth ? monthLabel(agg.worstMonth.month) + ' at ' + agg.worstMonth.total.toFixed(2) + ' tonnes.' : 'not available.')}
      />
    </div>
  );
}
