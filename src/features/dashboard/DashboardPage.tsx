import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAppSelector } from '@/app/store/hooks';
import {
  selectCurrentBalance,
  selectIncomeTotal,
  selectExpenseTotal,
  selectBudgetHints,
  selectDailyLimit,
  selectRecentTransactions,
  selectAllCategories,
  selectCategoryLimitStatuses,
  selectBudgetMode,
} from '@/app/store/selectors';
import { AmountDisplay } from '@/components/ui/AmountDisplay';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDateShort } from '@/utils/calculations';
import styles from './DashboardPage.module.css';

export function DashboardPage() {
  const balance = useAppSelector(selectCurrentBalance);
  const income = useAppSelector(selectIncomeTotal);
  const expense = useAppSelector(selectExpenseTotal);
  const budgetMode = useAppSelector(selectBudgetMode);
  const hints = useAppSelector(selectBudgetHints);
  const dailyLimit = useAppSelector(selectDailyLimit);
  const recentTx = useAppSelector(selectRecentTransactions);
  const categories = useAppSelector(selectAllCategories);
  const loading = useAppSelector((s) => s.transactions.loading);
  const error = useAppSelector((s) => s.transactions.error);
  const limitStatuses = useAppSelector(selectCategoryLimitStatuses);

  const exceededLimits = useMemo(
    () => limitStatuses.filter((s) => s.isExceeded || s.isWarning),
    [limitStatuses]
  );

  if (loading) return <Spinner fullPage />;
  if (error) return <ErrorBanner message={error} />;

  return (
    <div className={styles.page}>
      {/* Баланс */}
      <Card className={styles.balanceCard}>
        <div className={styles.balanceTop}>
          <p className={styles.balanceLabel}>Текущий баланс</p>
          <span className={styles.modeBadge}>
            {budgetMode === 'personal' ? '👤 Личный' : '👨‍👩‍👧 Семейный'}
          </span>
        </div>
        <AmountDisplay amount={Math.abs(balance)} type={balance >= 0 ? 'income' : 'expense'} size="xl" showSign={false} />
        <div className={styles.balanceSub}>
          {balance < 0 && <span className={styles.balanceNegNote}>Расходы превышают доходы</span>}
        </div>

        <div className={styles.totals}>
          <div className={styles.totalItem}>
            <span className={styles.totalIcon}>↑</span>
            <div>
              <div className={styles.totalLabel}>Доходы</div>
              <AmountDisplay amount={income} type="income" size="md" />
            </div>
          </div>
          <div className={styles.totalDivider} />
          <div className={styles.totalItem}>
            <span className={styles.totalIcon}>↓</span>
            <div>
              <div className={styles.totalLabel}>Расходы</div>
              <AmountDisplay amount={expense} type="expense" size="md" />
            </div>
          </div>
        </div>
      </Card>

      <div className={styles.grid}>
        {/* Дневной лимит */}
        <Card>
          <p className={styles.metaLabel}>Можно тратить сегодня</p>
          <AmountDisplay
            amount={dailyLimit}
            type={dailyLimit > 500 ? 'income' : 'expense'}
            size="lg"
          />
          <p className={styles.metaHint}>до конца месяца</p>
        </Card>

        {/* Быстрая кнопка */}
        <Card className={styles.quickAction}>
          <p className={styles.metaLabel}>Новая операция</p>
          <Link to="/transactions/new">
            <Button fullWidth>+ Добавить</Button>
          </Link>
        </Card>
      </div>

      {/* Подсказки бюджета */}
      {hints.length > 0 && (
        <Card>
          <h3 className={styles.sectionTitle}>Подсказки бюджета</h3>
          <div className={styles.hints}>
            {hints.map((h) => (
              <div key={h.id} className={[styles.hint, styles[`hint-${h.type}`]].join(' ')}>
                <span>{h.type === 'warning' ? '⚠' : h.type === 'success' ? '✓' : 'ℹ'}</span>
                <span>{h.message}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Превышения лимитов */}
      {exceededLimits.length > 0 && (
        <Card>
          <h3 className={styles.sectionTitle}>Лимиты категорий</h3>
          <div className={styles.limits}>
            {exceededLimits.map((s) => (
              <div key={s.category.id} className={styles.limitRow}>
                <span>{s.category.icon} {s.category.name}</span>
                <div className={styles.limitBar}>
                  <div
                    className={[styles.limitFill, s.isExceeded ? styles.limitExceeded : styles.limitWarning].join(' ')}
                    style={{ width: `${Math.min(100, s.percentage)}%` }}
                  />
                </div>
                <span className={styles.limitPct}>{s.percentage}%</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Последние транзакции */}
      <Card padding="none">
        <div className={styles.sectionHeader}>
          <h3 className={styles.sectionTitle}>Последние операции</h3>
          <Link to="/transactions" className={styles.seeAll}>Все →</Link>
        </div>
        {recentTx.length === 0 ? (
          <EmptyState icon="💸" title="Операций пока нет" description="Добавьте первую транзакцию" />
        ) : (
          <ul className={styles.txList}>
            {recentTx.map((tx) => {
              const cat = categories.find((c) => c.id === tx.categoryId);
              return (
                <li key={tx.id} className={styles.txItem}>
                  <span className={styles.txIcon}>{cat?.icon ?? '💰'}</span>
                  <div className={styles.txInfo}>
                    <span className={styles.txCat}>{cat?.name ?? 'Без категории'}</span>
                    {tx.comment && <span className={styles.txComment}>{tx.comment}</span>}
                  </div>
                  <div className={styles.txRight}>
                    <AmountDisplay amount={tx.amount} type={tx.type} size="sm" showSign />
                    <span className={styles.txDate}>{formatDateShort(tx.date)}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
