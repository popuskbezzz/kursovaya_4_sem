import { useState, useMemo } from 'react';
import { useAppSelector } from '@/app/store/hooks';
import {
  selectScopedTransactions,
  selectAllCategories,
  selectCategoryLimitStatuses,
  selectDailyLimit,
  selectBudgetHints,
} from '@/app/store/selectors';
import {
  filterByDateRange,
  groupExpenseByCategory,
  buildDynamicsData,
  calculatePeriodTotals,
  detectRecurringExpenses,
  getMonthRange,
  getCurrentMonthRange,
  formatAmount,
} from '@/utils/calculations';
import { ExpenseChart } from '@/components/charts/ExpenseChart';
import { DynamicsChart } from '@/components/charts/DynamicsChart';
import { AmountDisplay } from '@/components/ui/AmountDisplay';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { Spinner } from '@/components/ui/Spinner';
import styles from './AnalyticsPage.module.css';

const PERIOD_OPTIONS = [
  { label: 'Текущий месяц', value: 'current' },
  { label: 'Прошлый месяц', value: 'prev' },
  { label: 'Последние 3 мес.', value: '3m' },
  { label: 'Последние 6 мес.', value: '6m' },
];

function getPeriodRange(period: string): { dateFrom: string; dateTo: string } {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  switch (period) {
    case 'prev': return getMonthRange(y, m - 1);
    case '3m': return { dateFrom: getMonthRange(y, m - 2).dateFrom, dateTo: getMonthRange(y, m).dateTo };
    case '6m': return { dateFrom: getMonthRange(y, m - 5).dateFrom, dateTo: getMonthRange(y, m).dateTo };
    default: return getCurrentMonthRange();
  }
}

export function AnalyticsPage() {
  const [period, setPeriod] = useState('current');
  const allTransactions = useAppSelector(selectScopedTransactions);
  const categories = useAppSelector(selectAllCategories);
  const limitStatuses = useAppSelector(selectCategoryLimitStatuses);
  const dailyLimit = useAppSelector(selectDailyLimit);
  const hints = useAppSelector(selectBudgetHints);
  const loading = useAppSelector((s) => s.transactions.loading);

  const { dateFrom, dateTo } = useMemo(() => getPeriodRange(period), [period]);

  const periodTransactions = useMemo(
    () => filterByDateRange(allTransactions, dateFrom, dateTo),
    [allTransactions, dateFrom, dateTo]
  );

  const totals = useMemo(() => calculatePeriodTotals(periodTransactions), [periodTransactions]);
  const expenseByCategory = useMemo(
    () => groupExpenseByCategory(periodTransactions, categories),
    [periodTransactions, categories]
  );
  const dynamics = useMemo(() => buildDynamicsData(allTransactions, 6), [allTransactions]);
  const recurring = useMemo(() => detectRecurringExpenses(allTransactions), [allTransactions]);

  const recurringTotal = recurring.reduce((sum, t) => sum + t.amount, 0);

  if (loading) return <Spinner fullPage />;

  return (
    <div className={styles.page}>
      <PageHeader title="Аналитика" />

      {/* Выбор периода */}
      <div className={styles.periodTabs}>
        {PERIOD_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            className={[styles.periodBtn, period === opt.value ? styles.periodBtnActive : ''].join(' ')}
            onClick={() => setPeriod(opt.value)}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Итоги периода */}
      <div className={styles.totalsGrid}>
        <div className={styles.statCard}>
          <p className={styles.statLabel}>Доходы</p>
          <AmountDisplay amount={totals.income} type="income" size="lg" />
        </div>
        <div className={styles.statCard}>
          <p className={styles.statLabel}>Расходы</p>
          <AmountDisplay amount={totals.expense} type="expense" size="lg" />
        </div>
        <div className={styles.statCard}>
          <p className={styles.statLabel}>Баланс периода</p>
          <AmountDisplay amount={Math.abs(totals.balance)} type={totals.balance >= 0 ? 'income' : 'expense'} size="lg" />
        </div>
        <div className={styles.statCard}>
          <p className={styles.statLabel}>Можно тратить сегодня</p>
          <AmountDisplay amount={dailyLimit} type={dailyLimit > 500 ? 'income' : 'expense'} size="lg" />
        </div>
      </div>

      {/* Диаграмма расходов по категориям */}
      <div className={styles.section}>
        <div className={styles.sectionHeader}>
          <h3 className={styles.sectionTitle}>Расходы по категориям</h3>
          {expenseByCategory.length > 0 && (
            <span className={styles.sectionSub}>{expenseByCategory.length} категорий</span>
          )}
        </div>
        {expenseByCategory.length === 0 ? (
          <EmptyState icon="📊" title="Нет данных о расходах" description="Добавьте транзакции за выбранный период" />
        ) : (
          <div className={styles.expenseLayout}>
            <ExpenseChart data={expenseByCategory} />
            <div className={styles.legend}>
              {expenseByCategory.slice(0, 8).map((item) => {
                const pct = totals.expense > 0 ? Math.round((item.value / totals.expense) * 100) : 0;
                return (
                  <div key={item.label} className={styles.legendRow}>
                    <div className={styles.legendDot} style={{ background: item.color }} />
                    <span className={styles.legendName}>{item.label}</span>
                    <div className={styles.legendTrack}>
                      <div className={styles.legendFill} style={{ width: `${pct}%`, background: item.color }} />
                    </div>
                    <div className={styles.legendRight}>
                      <span className={styles.legendAmount}>{formatAmount(item.value)}</span>
                      <span className={styles.legendPct}>{pct}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* График динамики */}
      <div className={styles.section}>
        <div className={styles.sectionHeader}>
          <h3 className={styles.sectionTitle}>Динамика за 6 месяцев</h3>
        </div>
        {dynamics.every((d) => d.income === 0 && d.expense === 0) ? (
          <EmptyState icon="📈" title="Нет данных для графика" description="Добавьте транзакции за несколько месяцев" />
        ) : (
          <DynamicsChart data={dynamics} />
        )}
      </div>

      {/* Лимиты категорий */}
      {limitStatuses.length > 0 && (
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <h3 className={styles.sectionTitle}>Статус лимитов</h3>
            <span className={styles.sectionSub}>текущий месяц</span>
          </div>
          <div className={styles.limitList}>
            {limitStatuses.map((s) => (
              <div key={s.category.id} className={styles.limitItem}>
                <div className={styles.limitHeader}>
                  <span className={styles.limitName}>{s.category.icon} {s.category.name}</span>
                  <span className={s.isExceeded ? styles.limitExceeded : s.isWarning ? styles.limitWarning : styles.limitOk}>
                    {formatAmount(s.spent)} / {formatAmount(s.limit)}
                  </span>
                </div>
                <div className={styles.limitBar}>
                  <div
                    className={[styles.limitFill, s.isExceeded ? styles.fillExceeded : s.isWarning ? styles.fillWarning : styles.fillOk].join(' ')}
                    style={{ width: `${Math.min(100, s.percentage)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Регулярные расходы */}
      {recurring.length > 0 && (
        <div className={styles.section}>
          <div className={styles.recurringHeader}>
            <div className={styles.sectionHeader} style={{ marginBottom: 0 }}>
              <h3 className={styles.sectionTitle}>Регулярные расходы</h3>
            </div>
            <span className={styles.recurringTotal}>
              {formatAmount(recurringTotal)} / мес.
            </span>
          </div>
          <div className={styles.recurringList}>
            {recurring.slice(0, 6).map((tx) => {
              const cat = categories.find((c) => c.id === tx.categoryId);
              return (
                <div key={tx.id} className={styles.recurringItem}>
                  <div className={styles.recurringIcon}>{cat?.icon ?? '💳'}</div>
                  <div className={styles.recurringInfo}>
                    <p className={styles.recurringName}>{cat?.name ?? 'Без категории'}</p>
                    {tx.comment && <p className={styles.recurringComment}>{tx.comment}</p>}
                  </div>
                  <AmountDisplay amount={tx.amount} type="expense" size="sm" />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Подсказки бюджета */}
      {hints.length > 0 && (
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <h3 className={styles.sectionTitle}>Подсказки</h3>
          </div>
          <div className={styles.hintList}>
            {hints.map((h) => (
              <div key={h.id} className={[styles.hint, styles[`hint-${h.type}`]].join(' ')}>
                <span className={styles.hintIcon}>
                  {h.type === 'warning' ? '⚠' : h.type === 'success' ? '✓' : 'ℹ'}
                </span>
                <span>{h.message}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
