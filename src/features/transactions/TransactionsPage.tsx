import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/store/hooks';
import {
  selectFilteredTransactions,
  selectAllCategories,
  selectCurrentCategories,
  selectFilters,
} from '@/app/store/selectors';
import { deleteTransaction, setFilters, resetFilters } from '@/app/store/slices/transactionsSlice';
import { addToast } from '@/app/store/slices/uiSlice';
import type { TransactionFilters } from '@/types';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Spinner } from '@/components/ui/Spinner';
import { ConfirmDialog } from '@/components/ui/Modal';
import { AmountDisplay } from '@/components/ui/AmountDisplay';
import { Badge } from '@/components/ui/Badge';
import { PageHeader } from '@/components/ui/PageHeader';
import { formatDate } from '@/utils/calculations';
import { useDebounce } from '@/hooks/useDebounce';
import styles from './TransactionsPage.module.css';

export function TransactionsPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const transactions = useAppSelector(selectFilteredTransactions);
  const categories = useAppSelector(selectAllCategories);
  const currentCategories = useAppSelector(selectCurrentCategories);
  const filters = useAppSelector(selectFilters);
  const loading = useAppSelector((s) => s.transactions.loading);
  const error = useAppSelector((s) => s.transactions.error);

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [searchInput, setSearchInput] = useState(filters.search);
  const debouncedSearch = useDebounce(searchInput, 300);

  // Синхронизируем debounced поиск с фильтрами
  useEffect(() => {
    dispatch(setFilters({ search: debouncedSearch }));
  }, [debouncedSearch, dispatch]);

  const handleFilterChange = (patch: Partial<TransactionFilters>) => {
    dispatch(setFilters(patch));
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleteLoading(true);
    try {
      await dispatch(deleteTransaction(deleteId)).unwrap();
      dispatch(addToast({ type: 'success', message: 'Транзакция удалена' }));
    } catch {
      dispatch(addToast({ type: 'error', message: 'Не удалось удалить транзакцию' }));
    } finally {
      setDeleteLoading(false);
      setDeleteId(null);
    }
  };

  const categoryOptions = [
    { value: 'all', label: 'Все категории' },
    ...currentCategories.map((c) => ({ value: c.id, label: `${c.icon} ${c.name}` })),
  ];

  const typeOptions = [
    { value: 'all', label: 'Все операции' },
    { value: 'income', label: 'Доходы' },
    { value: 'expense', label: 'Расходы' },
  ];

  const hasFilters = filters.type !== 'all' || filters.categoryId !== 'all' || filters.dateFrom || filters.dateTo || filters.search;

  if (loading) return <Spinner fullPage />;

  return (
    <div>
      <PageHeader
        title="Транзакции"
        subtitle={`${transactions.length} операций`}
        action={
          <Link to="/transactions/new">
            <Button>+ Добавить</Button>
          </Link>
        }
      />

      {error && <ErrorBanner message={error} />}

      {/* Фильтры */}
      <div className={styles.filters}>
        <div className={styles.filterSearch}>
          <Input
            placeholder="Поиск по комментарию..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            aria-label="Поиск по комментарию"
          />
        </div>
        <div className={styles.filterRow}>
          <Select
            options={typeOptions}
            value={filters.type}
            onChange={(e) => handleFilterChange({ type: e.target.value as TransactionFilters['type'] })}
            aria-label="Тип операции"
          />
          <Select
            options={categoryOptions}
            value={filters.categoryId}
            onChange={(e) => handleFilterChange({ categoryId: e.target.value })}
            aria-label="Категория"
          />
        </div>
        <div className={styles.filterRow}>
          <Input
            type="date"
            value={filters.dateFrom}
            onChange={(e) => handleFilterChange({ dateFrom: e.target.value })}
            aria-label="Дата с"
          />
          <Input
            type="date"
            value={filters.dateTo}
            onChange={(e) => handleFilterChange({ dateTo: e.target.value })}
            aria-label="Дата по"
          />
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={() => {
              dispatch(resetFilters());
              setSearchInput('');
            }}>
              Сбросить
            </Button>
          )}
        </div>
      </div>

      {/* Список */}
      {transactions.length === 0 ? (
        <EmptyState
          icon="🔍"
          title="Операции не найдены"
          description={hasFilters ? 'Попробуйте изменить фильтры' : 'Добавьте первую транзакцию'}
          actionLabel={hasFilters ? undefined : 'Добавить операцию'}
          onAction={hasFilters ? undefined : () => navigate('/transactions/new')}
        />
      ) : (
        <ul className={styles.list}>
          {transactions.map((tx) => {
            const cat = categories.find((c) => c.id === tx.categoryId);
            return (
              <li key={tx.id} className={styles.item}>
                <span className={styles.icon}>{cat?.icon ?? '💰'}</span>
                <div className={styles.info}>
                  <div className={styles.topRow}>
                    <span className={styles.category}>{cat?.name ?? 'Без категории'}</span>
                    <AmountDisplay amount={tx.amount} type={tx.type} size="md" showSign />
                  </div>
                  <div className={styles.bottomRow}>
                    <span className={styles.date}>{formatDate(tx.date)}</span>
                    {tx.comment && <span className={styles.comment}>· {tx.comment}</span>}
                    <Badge
                      label={tx.budgetScope === 'personal' ? 'Личный' : 'Семейный'}
                      variant="neutral"
                      size="sm"
                    />
                    {tx.isRecurring && <Badge label="Регулярный" variant="info" size="sm" />}
                  </div>
                </div>
                <div className={styles.actions}>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate(`/transactions/${tx.id}/edit`)}
                    aria-label="Редактировать"
                  >
                    ✎
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteId(tx.id)}
                    aria-label="Удалить"
                  >
                    ✕
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        loading={deleteLoading}
        title="Удалить транзакцию?"
        message="Транзакция будет удалена безвозвратно. Это действие нельзя отменить."
      />
    </div>
  );
}
