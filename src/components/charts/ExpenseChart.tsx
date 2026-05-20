import { useEffect, useRef } from 'react';
import { Chart, DoughnutController, ArcElement, Tooltip, Legend } from 'chart.js';
import type { ChartDataPoint } from '@/types';
import { formatAmount } from '@/utils/calculations';
import { useAppSelector } from '@/app/store/hooks';
import { selectTheme } from '@/app/store/selectors';
import styles from './Charts.module.css';

Chart.register(DoughnutController, ArcElement, Tooltip, Legend);

export function ExpenseChart({ data }: { data: ChartDataPoint[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart | null>(null);
  const theme = useAppSelector(selectTheme);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const existing = Chart.getChart(canvas);
    if (existing) existing.destroy();
    chartRef.current = null;
    if (data.length === 0) return;

    const isDark = theme === 'dark';
    const total = data.reduce((s, d) => s + d.value, 0);
    const totalLabel = formatAmount(total);
    const textPrimary  = isDark ? '#f1f3f5' : '#1a1d23';
    const textTertiary = isDark ? '#6b7280' : '#9ca3af';
    const tooltipBg    = isDark ? 'rgba(30,33,42,0.95)' : 'rgba(15,17,23,0.90)';

    const centerPlugin = {
      id: 'center',
      beforeDraw(chart: Chart) {
        const { ctx, chartArea: a } = chart;
        if (!a) return;
        const cx = (a.left + a.right) / 2;
        const cy = (a.top + a.bottom) / 2;
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = textPrimary;
        ctx.font = '600 18px Inter, -apple-system, sans-serif';
        ctx.fillText(totalLabel, cx, cy - 10);
        ctx.fillStyle = textTertiary;
        ctx.font = '400 11px Inter, -apple-system, sans-serif';
        ctx.fillText('расходы', cx, cy + 10);
        ctx.restore();
      },
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const options: any = {
      responsive: true,
      maintainAspectRatio: true,
      cutout: '72%',
      animation: { duration: 700, easing: 'easeInOutQuart' },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: tooltipBg,
          titleColor: isDark ? '#e5e7eb' : '#f1f3f5',
          bodyColor:  isDark ? '#9ca3af' : '#d1d5db',
          padding: { x: 14, y: 10 },
          cornerRadius: 12,
          displayColors: true,
          boxWidth: 8,
          boxHeight: 8,
          boxPadding: 5,
          callbacks: {
            label: (ctx: { parsed: number; label: string }) => {
              const pct = total > 0 ? Math.round((ctx.parsed / total) * 100) : 0;
              return `  ${formatAmount(ctx.parsed)}  ·  ${pct}%`;
            },
          },
        },
      },
    };

    chartRef.current = new Chart(canvas, {
      type: 'doughnut',
      plugins: [centerPlugin],
      data: {
        labels: data.map((d) => d.label),
        datasets: [{
          data: data.map((d) => d.value),
          backgroundColor: data.map((d) => d.color),
          hoverBackgroundColor: data.map((d) => d.color),
          borderWidth: isDark ? 2 : 3,
          borderColor: isDark ? '#1a1d23' : '#ffffff',
          hoverBorderWidth: isDark ? 2 : 3,
          hoverBorderColor: isDark ? '#1a1d23' : '#ffffff',
          hoverOffset: 8,
        }],
      },
      options,
    });

    return () => { chartRef.current?.destroy(); chartRef.current = null; };
  }, [data, theme]);

  return <div className={styles.doughnutWrapper}><canvas ref={canvasRef} /></div>;
}
