import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAppDispatch, useAppSelector } from '@/app/store/hooks';
import {
  selectCurrentCategories,
  selectCurrentUser,
  selectBudgetMode,
  selectAllTransactions,
} from '@/app/store/selectors';
import {
  createTransaction,
  updateTransaction,
} from '@/app/store/slices/transactionsSlice';
import { createCategory } from '@/app/store/slices/categoriesSlice';
import { addToast } from '@/app/store/slices/uiSlice';
import { transactionSchema, categorySchema, type TransactionFormData, type CategoryFormData } from '@/schemas';
import type { TransactionType } from '@/types';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { CATEGORY_COLORS, CATEGORY_ICONS } from '@/constants';
import { todayISO } from '@/utils/calculations';
import styles from './TransactionFormPage.module.css';

// Inline форма создания категории внутри модального окна
function QuickCategoryForm({ type, onCreated, onCancel }: {
  type: TransactionType;
  onCreated: (id: string) => void;
  onCancel: () => void;
}) {
  const dispatch = useAppDispatch();
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, control, watch, formState: { errors } } = useForm<CategoryFormData>({
    resolver: zodResolver(categorySchema),
    defaultValues: { type, color: CATEGORY_COLORS[0], icon: '📦', budgetScope: 'both', isQuickAccess: false },
  });
  const selectedColor = watch('color');
  const selectedIcon = watch('icon');

  const onSubmit = async (data: CategoryFormData) => {
    setSaving(true);
    try {
      const result = await dispatch(createCategory(data)).unwrap();
      dispatch(addToast({ type: 'success', message: `Категория «${result.name}» создана` }));
      onCreated(result.id);
    } catch {
      dispatch(addToast({ type: 'error', message: 'Не удалось создать категорию' }));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={styles.catForm}>
      <Input label="Название категории" {...register('name')} error={errors.name?.message} required autoFocus />
      <div>
        <p className={styles.fieldLabel}>Цвет</p>
        <Controller name="color" control={control} render={({ field }) => (
          <div className={styles.colorGrid}>
            {CATEGORY_COLORS.map((c) => (
              <button key={c} type="button"
                className={[styles.colorDot, selectedColor === c ? styles.colorDotSelected : ''].join(' ')}
                style={{ background: c }} onClick={() => field.onChange(c)} />
            ))}
          </div>
        )} />
      </div>
      <div>
        <p className={styles.fieldLabel}>Иконка</p>
        <Controller name="icon" control={control} render={({ field }) => (
          <div className={styles.iconGrid}>
            {CATEGORY_ICONS.slice(0, 12).map((ic) => (
              <button key={ic} type="button"
                className={[styles.iconBtn, selectedIcon === ic ? styles.iconBtnSelected : ''].join(' ')}
                onClick={() => field.onChange(ic)}>{ic}</button>
            ))}
          </div>
        )} />
      </div>
      <div className={styles.catFormActions}>
        <Button type="button" variant="secondary" onClick={onCancel} disabled={saving}>Отмена</Button>
        <Button type="submit" loading={saving}>Создать и выбрать</Button>
      </div>
    </form>
  );
}

export function TransactionFormPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id;

  const currentUser = useAppSelector(selectCurrentUser);
  const budgetMode = useAppSelector(selectBudgetMode);
  const allCategories = useAppSelector(selectCurrentCategories);
  const transactions = useAppSelector(selectAllTransactions);

  const [saving, setSaving] = useState(false);
  const [showCatModal, setShowCatModal] = useState(false);

  const existingTx = transactions.find((t) => t.id === id);

  const { register, handleSubmit, control, watch, setValue, formState: { errors } } = useForm<TransactionFormData>({
    resolver: zodResolver(transactionSchema),
    defaultValues: existingTx
      ? {
          type: existingTx.type,
          amount: existingTx.amount,
          categoryId: existingTx.categoryId,
          date: existingTx.date,
          comment: existingTx.comment,
          budgetScope: existingTx.budgetScope,
          isRecurring: existingTx.isRecurring ?? false,
        }
      : {
          type: 'expense',
          date: todayISO(),
          budgetScope: budgetMode,
          isRecurring: false,
        },
  });

  const watchedType = watch('type');

  // Фильтрация категорий по выбранному типу
  const filteredCategories = allCategories.filter((c) => c.type === watchedType);

  const categoryOptions = [
    ...filteredCategories.map((c) => ({ value: c.id, label: `${c.icon} ${c.name}` })),
  ];

  const scopeOptions = [
    { value: 'personal', label: 'Личный бюджет' },
    { value: 'family', label: 'Семейный бюджет' },
  ];

  // Когда тип меняется — сбрасываем категорию
  useEffect(() => {
    setValue('categoryId', '');
  }, [watchedType, setValue]);

  const onSubmit = async (data: TransactionFormData) => {
    if (!currentUser) return;
    setSaving(true);
    try {
      if (isEdit && existingTx) {
        await dispatch(updateTransaction({ id: existingTx.id, data })).unwrap();
        dispatch(addToast({ type: 'success', message: 'Транзакция обновлена' }));
      } else {
        await dispatch(createTransaction({
          ...data,
          userId: currentUser.id,
          budgetScope: data.budgetScope,
        })).unwrap();
        dispatch(addToast({ type: 'success', message: 'Транзакция добавлена' }));
      }
      navigate('/transactions');
    } catch {
      dispatch(addToast({ type: 'error', message: 'Не удалось сохранить транзакцию' }));
    } finally {
      setSaving(false);
    }
  };

  // После создания категории — автоматически выбираем её
  const handleCategoryCreated = (newCatId: string) => {
    setValue('categoryId', newCatId);
    setShowCatModal(false);
  };

  return (
    <div>
      <PageHeader
        title={isEdit ? 'Редактировать операцию' : 'Новая операция'}
      />

      <Card className={styles.formCard}>
        <form onSubmit={handleSubmit(onSubmit)} className={styles.form}>
          {/* Тип операции */}
          <div className={styles.typeToggle}>
            <Controller name="type" control={control} render={({ field }) => (
              <>
                <button
                  type="button"
                  className={[styles.typeBtn, field.value === 'expense' ? styles.typeBtnExpense : ''].join(' ')}
                  onClick={() => field.onChange('expense')}
                >
                  ↓ Расход
                </button>
                <button
                  type="button"
                  className={[styles.typeBtn, field.value === 'income' ? styles.typeBtnIncome : ''].join(' ')}
                  onClick={() => field.onChange('income')}
                >
                  ↑ Доход
                </button>
              </>
            )} />
          </div>

          <Input
            label="Сумма (₽)"
            type="number"
            min={0.01}
            step={0.01}
            placeholder="0"
            required
            {...register('amount', { valueAsNumber: true })}
            error={errors.amount?.message}
          />

          {/* Категория с кнопкой создания */}
          <div className={styles.categoryField}>
            <Controller
              name="categoryId"
              control={control}
              render={({ field }) => (
                <Select
                  label="Категория"
                  options={categoryOptions}
                  placeholder="Выберите категорию"
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  required
                  error={errors.categoryId?.message}
                />
              )}
            />
            <button
              type="button"
              className={styles.addCatBtn}
              onClick={() => setShowCatModal(true)}
              title="Создать новую категорию"
            >
              + Новая
            </button>
          </div>

          <Input
            label="Дата"
            type="date"
            required
            {...register('date')}
            error={errors.date?.message}
          />

          <Controller
            name="budgetScope"
            control={control}
            render={({ field }) => (
              <Select label="Бюджет" options={scopeOptions} {...field} />
            )}
          />

          <Textarea
            label="Комментарий (необязательно)"
            placeholder="Например: Пятёрочка, Магнит, АЗС..."
            {...register('comment')}
            error={errors.comment?.message}
          />

          <label className={styles.checkboxLabel}>
            <input type="checkbox" {...register('isRecurring')} />
            <span>Регулярная операция (ежемесячная)</span>
          </label>

          <div className={styles.formActions}>
            <Button type="button" variant="secondary" onClick={() => navigate(-1)}>
              Отмена
            </Button>
            <Button type="submit" loading={saving} size="lg">
              {isEdit ? 'Сохранить изменения' : 'Добавить операцию'}
            </Button>
          </div>
        </form>
      </Card>

      {/* Модальное окно быстрого создания категории */}
      <Modal
        isOpen={showCatModal}
        onClose={() => setShowCatModal(false)}
        title="Новая категория"
        size="sm"
      >
        <QuickCategoryForm
          type={watchedType as TransactionType}
          onCreated={handleCategoryCreated}
          onCancel={() => setShowCatModal(false)}
        />
      </Modal>
    </div>
  );
}
