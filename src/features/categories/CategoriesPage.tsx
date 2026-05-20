import { useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/store/hooks';
import { selectAllCategories, selectAllTransactions } from '@/app/store/selectors';
import { createCategory, updateCategory, deleteCategory } from '@/app/store/slices/categoriesSlice';
import { addToast } from '@/app/store/slices/uiSlice';
import type { Category } from '@/types';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { categorySchema, type CategoryFormData } from '@/schemas';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';
import { CATEGORY_COLORS, CATEGORY_ICONS } from '@/constants';
import styles from './CategoriesPage.module.css';

function CategoryForm({ initial, onSubmit, onCancel, loading }: {
  initial?: Partial<CategoryFormData>;
  onSubmit: (data: CategoryFormData) => void;
  onCancel: () => void;
  loading: boolean;
}) {
  const { register, handleSubmit, control, watch, formState: { errors } } = useForm<CategoryFormData>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      type: 'expense',
      color: CATEGORY_COLORS[0],
      icon: '📦',
      budgetScope: 'both',
      isQuickAccess: false,
      ...initial,
    },
  });

  const selectedColor = watch('color');
  const selectedIcon = watch('icon');

  const typeOptions = [
    { value: 'expense', label: 'Расход' },
    { value: 'income', label: 'Доход' },
  ];
  const scopeOptions = [
    { value: 'personal', label: 'Личный' },
    { value: 'family', label: 'Семейный' },
    { value: 'both', label: 'Оба' },
  ];

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={styles.form}>
      <Input label="Название" {...register('name')} error={errors.name?.message} required />
      <Controller
        name="type"
        control={control}
        render={({ field }) => (
          <Select label="Тип" options={typeOptions} {...field} error={errors.type?.message} />
        )}
      />
      <Controller
        name="budgetScope"
        control={control}
        render={({ field }) => (
          <Select label="Бюджет" options={scopeOptions} {...field} />
        )}
      />
      <Input
        label="Месячный лимит (₽, необязательно)"
        type="number"
        min={0}
        {...register('limit', { valueAsNumber: true })}
        error={errors.limit?.message}
        placeholder="Без лимита"
      />

      <div>
        <p className={styles.formLabel}>Цвет</p>
        <Controller
          name="color"
          control={control}
          render={({ field }) => (
            <div className={styles.colorGrid}>
              {CATEGORY_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={[styles.colorDot, selectedColor === c ? styles.colorDotSelected : ''].join(' ')}
                  style={{ background: c }}
                  onClick={() => field.onChange(c)}
                />
              ))}
            </div>
          )}
        />
      </div>

      <div>
        <p className={styles.formLabel}>Иконка</p>
        <Controller
          name="icon"
          control={control}
          render={({ field }) => (
            <div className={styles.iconGrid}>
              {CATEGORY_ICONS.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  className={[styles.iconBtn, selectedIcon === ic ? styles.iconBtnSelected : ''].join(' ')}
                  onClick={() => field.onChange(ic)}
                >
                  {ic}
                </button>
              ))}
            </div>
          )}
        />
      </div>

      <div className={styles.formActions}>
        <Button type="button" variant="secondary" onClick={onCancel}>Отмена</Button>
        <Button type="submit" loading={loading}>Сохранить</Button>
      </div>
    </form>
  );
}

export function CategoriesPage() {
  const dispatch = useAppDispatch();
  const categories = useAppSelector(selectAllCategories);
  const transactions = useAppSelector(selectAllTransactions);
  const loading = useAppSelector((s) => s.categories.loading);

  const [tab, setTab] = useState<'expense' | 'income'>('expense');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const filtered = categories.filter((c) => c.type === tab);

  const txCountForCat = (id: string) => transactions.filter((t) => t.categoryId === id).length;

  const handleSubmit = async (data: CategoryFormData) => {
    setSaving(true);
    try {
      if (editingCat) {
        await dispatch(updateCategory({ id: editingCat.id, data })).unwrap();
        dispatch(addToast({ type: 'success', message: 'Категория обновлена' }));
      } else {
        await dispatch(createCategory(data)).unwrap();
        dispatch(addToast({ type: 'success', message: 'Категория создана' }));
      }
      setIsModalOpen(false);
      setEditingCat(null);
    } catch {
      dispatch(addToast({ type: 'error', message: 'Не удалось сохранить категорию' }));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setSaving(true);
    try {
      await dispatch(deleteCategory(deleteId)).unwrap();
      dispatch(addToast({ type: 'success', message: 'Категория удалена' }));
    } catch {
      dispatch(addToast({ type: 'error', message: 'Ошибка удаления' }));
    } finally {
      setSaving(false);
      setDeleteId(null);
    }
  };

  const deleteCat = categories.find((c) => c.id === deleteId);
  const deleteTxCount = deleteId ? txCountForCat(deleteId) : 0;

  if (loading) return <Spinner fullPage />;

  return (
    <div>
      <PageHeader
        title="Категории"
        action={
          <Button onClick={() => { setEditingCat(null); setIsModalOpen(true); }}>
            + Новая категория
          </Button>
        }
      />

      <div className={styles.tabs}>
        <button className={[styles.tab, tab === 'expense' ? styles.tabActive : ''].join(' ')} onClick={() => setTab('expense')}>Расходы</button>
        <button className={[styles.tab, tab === 'income' ? styles.tabActive : ''].join(' ')} onClick={() => setTab('income')}>Доходы</button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon="📂" title="Категорий нет" description="Создайте первую категорию" actionLabel="Создать" onAction={() => setIsModalOpen(true)} />
      ) : (
        <div className={styles.grid}>
          {filtered.map((cat) => {
            const count = txCountForCat(cat.id);
            return (
              <Card key={cat.id} className={styles.catCard}>
                <div className={styles.catHeader}>
                  <div className={styles.catIconWrap} style={{ background: cat.color + '22' }}>
                    <span className={styles.catIcon}>{cat.icon}</span>
                  </div>
                  <div className={styles.catActions}>
                    <Button variant="ghost" size="sm" aria-label="Редактировать категорию" onClick={() => { setEditingCat(cat); setIsModalOpen(true); }}>✎</Button>
                    <Button variant="ghost" size="sm" aria-label="Удалить категорию" onClick={() => setDeleteId(cat.id)}>✕</Button>
                  </div>
                </div>
                <div className={styles.catName}>{cat.name}</div>
                {cat.limit && <div className={styles.catLimit}>Лимит: {cat.limit.toLocaleString('ru-RU')} ₽</div>}
                <div className={styles.catCount}>{count} операций</div>
                {cat.budgetScope !== 'both' && (
                  <div className={styles.catScope}>{cat.budgetScope === 'personal' ? 'Личный' : 'Семейный'}</div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setEditingCat(null); }}
        title={editingCat ? 'Редактировать категорию' : 'Новая категория'}
      >
        <CategoryForm
          initial={editingCat ?? undefined}
          onSubmit={handleSubmit}
          onCancel={() => { setIsModalOpen(false); setEditingCat(null); }}
          loading={saving}
        />
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        loading={saving}
        title="Удалить категорию?"
        message={deleteTxCount > 0
          ? `Категория «${deleteCat?.name}» используется в ${deleteTxCount} транзакциях. После удаления они останутся без категории. Продолжить?`
          : `Категория «${deleteCat?.name}» будет удалена безвозвратно.`
        }
      />
    </div>
  );
}
