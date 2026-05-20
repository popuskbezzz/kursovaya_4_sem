import { useEffect, useRef } from 'react';
import {
  Chart, LineController, CategoryScale, LinearScale,
  PointElement, LineElement, Tooltip, Legend, Filler,
} from 'chart.js';
import type { DynamicsDataPoint } from '@/types';
import { useAppSelector } from '@/app/store/hooks';
import { selectTheme } from '@/app/store/selectors';
import styles from './Charts.module.css';

Chart.register(LineController, CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler);

export function DynamicsChart({ data }: { data: DynamicsDataPoint[] }) {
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
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const h = canvas.parentElement?.clientHeight ?? 260;

    const gIncome = ctx.createLinearGradient(0, 0, 0, h);
    gIncome.addColorStop(0, isDark ? 'rgba(52,199,89,0.28)' : 'rgba(22,163,74,0.22)');
    gIncome.addColorStop(0.65, isDark ? 'rgba(52,199,89,0.06)' : 'rgba(22,163,74,0.04)');
    gIncome.addColorStop(1, 'rgba(0,0,0,0)');

    const gExpense = ctx.createLinearGradient(0, 0, 0, h);
    gExpense.addColorStop(0, isDark ? 'rgba(255,69,58,0.28)' : 'rgba(220,38,38,0.20)');
    gExpense.addColorStop(0.65, isDark ? 'rgba(255,69,58,0.06)' : 'rgba(220,38,38,0.04)');
    gExpense.addColorStop(1, 'rgba(0,0,0,0)');

    const incomeColor  = isDark ? '#34c759' : '#16a34a';
    const expenseColor = isDark ? '#ff453a' : '#dc2626';
    const gridColor    = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)';
    const tickColor    = isDark ? '#636366' : '#9ca3af';
    const tooltipBg    = isDark ? 'rgba(28,28,30,0.96)' : 'rgba(15,17,23,0.92)';
    const tooltipTitle = isDark ? '#e5e7eb' : '#f9fafb';
    const tooltipBody  = isDark ? '#8e8e93' : '#d1d5db';

    chartRef.current = new Chart(canvas, {
      type: 'line',
      data: {
        labels: data.map((d) => d.month),
        datasets: [
          {
            label: 'Доходы',
            data: data.map((d) => d.income),
            borderColor: incomeColor,
            backgroundColor: gIncome,
            fill: true,
            tension: 0.42,
            pointRadius: 4,
            pointHoverRadius: 6,
            pointBackgroundColor: incomeColor,
            pointBorderColor: isDark ? '#1c1c1e' : '#ffffff',
            pointBorderWidth: 2,
            pointHoverBorderWidth: 2,
            borderWidth: 2,
          },
          {
            label: 'Расходы',
            data: data.map((d) => d.expense),
            borderColor: expenseColor,
            backgroundColor: gExpense,
            fill: true,
            tension: 0.42,
            pointRadius: 4,
            pointHoverRadius: 6,
            pointBackgroundColor: expenseColor,
            pointBorderColor: isDark ? '#1c1c1e' : '#ffffff',
            pointBorderWidth: 2,
            pointHoverBorderWidth: 2,
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 650, easing: 'easeInOutQuart' },
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              padding: 20,
              usePointStyle: true,
              pointStyle: 'circle',
              pointStyleWidth: 8,
              font: { size: 12, family: 'Inter, -apple-system, sans-serif' },
              color: tickColor,
            },
          },
          tooltip: {
            backgroundColor: tooltipBg,
            titleColor: tooltipTitle,
            bodyColor: tooltipBody,
            padding: { x: 14, y: 10 },
            cornerRadius: 12,
            displayColors: true,
            boxWidth: 8, boxHeight: 8, boxPadding: 5,
            callbacks: {
              label: (ctx) =>
                `  ${ctx.dataset.label}: ${(ctx.parsed.y ?? 0).toLocaleString('ru-RU')} ₽`,
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            border: { display: false },
            grid: { color: gridColor },
            ticks: {
              callback: (v) => {
                const n = v as number;
                if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
                if (n >= 1_000) return `${(n / 1_000).toFixed(0)}k`;
                return `${n}`;
              },
              font: { size: 11, family: 'Inter, -apple-system, sans-serif' },
              color: tickColor,
              maxTicksLimit: 5,
            },
          },
          x: {
            border: { display: false },
            grid: { display: false },
            ticks: {
              font: { size: 11, family: 'Inter, -apple-system, sans-serif' },
              color: tickColor,
            },
          },
        },
      },
    });

    return () => { chartRef.current?.destroy(); chartRef.current = null; };
  }, [data, theme]);

  return <div className={styles.lineWrapper}><canvas ref={canvasRef} /></div>;
}
