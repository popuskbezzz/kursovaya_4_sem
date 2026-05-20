import { useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/store/hooks';
import { selectGoalsProgress, selectCurrentUser } from '@/app/store/selectors';
import { createGoal, updateGoal, deleteGoal } from '@/app/store/slices/goalsSlice';
import { addToast } from '@/app/store/slices/uiSlice';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { goalSchema, type GoalFormData } from '@/schemas';
import type { Goal } from '@/types';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { AmountDisplay } from '@/components/ui/AmountDisplay';
import { Spinner } from '@/components/ui/Spinner';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { CATEGORY_COLORS } from '@/constants';
import { formatAmount } from '@/utils/calculations';
import styles from './GoalsPage.module.css';

function GoalForm({ initial, onSubmit, onCancel, loading }: {
  initial?: Partial<GoalFormData>;
  onSubmit: (data: GoalFormData) => void;
  onCancel: () => void;
  loading: boolean;
}) {
  const { register, handleSubmit, control, watch, formState: { errors } } = useForm<GoalFormData>({
    resolver: zodResolver(goalSchema),
    defaultValues: {
      budgetScope: 'personal',
      currentAmount: 0,
      color: CATEGORY_COLORS[0],
      ...initial,
    },
  });
  const selectedColor = watch('color');
  const scopeOptions = [
    { value: 'personal', label: 'Личный' },
    { value: 'family', label: 'Семейный' },
  ];

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={styles.form}>
      <Input label="Название цели" {...register('name')} error={errors.name?.message} required />
      <Input label="Целевая сумма (₽)" type="number" min={1} {...register('targetAmount', { valueAsNumber: true })} error={errors.targetAmount?.message} required />
      <Input label="Уже накоплено (₽)" type="number" min={0} {...register('currentAmount', { valueAsNumber: true })} error={errors.currentAmount?.message} />
      <Input label="Дата цели" type="date" {...register('deadline')} error={errors.deadline?.message} required />
      <Controller name="budgetScope" control={control} render={({ field }) => (
        <Select label="Бюджет" options={scopeOptions} {...field} />
      )} />
      <div>
        <p className={styles.label}>Цвет</p>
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
      <div className={styles.actions}>
        <Button type="button" variant="secondary" onClick={onCancel} disabled={loading}>Отмена</Button>
        <Button type="submit" loading={loading}>Сохранить</Button>
      </div>
    </form>
  );
}

export function GoalsPage() {
  const dispatch = useAppDispatch();
  const goalsProgress = useAppSelector(selectGoalsProgress);
  const currentUser = useAppSelector(selectCurrentUser);
  const loading = useAppSelector((s) => s.goals.loading);
  const error = useAppSelector((s) => s.goals.error);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (data: GoalFormData) => {
    if (!currentUser) return;
    setSaving(true);
    try {
      if (editingGoal) {
        await dispatch(updateGoal({ id: editingGoal.id, data })).unwrap();
        dispatch(addToast({ type: 'success', message: 'Цель обновлена' }));
      } else {
        await dispatch(createGoal({ ...data, userId: currentUser.id, icon: '🎯' })).unwrap();
        dispatch(addToast({ type: 'success', message: 'Цель создана' }));
      }
      setIsModalOpen(false);
      setEditingGoal(null);
    } catch {
      dispatch(addToast({ type: 'error', message: 'Не удалось сохранить цель' }));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setSaving(true);
    try {
      await dispatch(deleteGoal(deleteId)).unwrap();
      dispatch(addToast({ type: 'success', message: 'Цель удалена' }));
    } catch {
      dispatch(addToast({ type: 'error', message: 'Ошибка удаления' }));
    } finally {
      setSaving(false);
      setDeleteId(null);
    }
  };

  if (loading) return <Spinner fullPage />;
  if (error) return <ErrorBanner message={error} />;

  return (
    <div>
      <PageHeader
        title="Цели накопления"
        subtitle="Планируйте и отслеживайте финансовые цели"
        action={<Button onClick={() => { setEditingGoal(null); setIsModalOpen(true); }}>+ Новая цель</Button>}
      />

      {goalsProgress.length === 0 ? (
        <EmptyState icon="🎯" title="Целей пока нет" description="Создайте первую цель накопления, чтобы отслеживать прогресс" actionLabel="Создать цель" onAction={() => setIsModalOpen(true)} />
      ) : (
        <div className={styles.grid}>
          {goalsProgress.map(({ goal, percentage, remaining, monthsLeft, requiredMonthly }) => (
            <Card key={goal.id} className={styles.goalCard}>
              <div className={styles.goalHeader}>
                <div className={styles.goalIcon} style={{ background: goal.color + '22' }}>
                  <span>{goal.icon ?? '🎯'}</span>
                </div>
                <div className={styles.goalActions}>
                  <Button variant="ghost" size="sm" aria-label="Редактировать цель" onClick={() => {
                    setEditingGoal(goal);
                    setIsModalOpen(true);
                  }}>✎</Button>
                  <Button variant="ghost" size="sm" aria-label="Удалить цель" onClick={() => setDeleteId(goal.id)}>✕</Button>
                </div>
              </div>

              <h3 className={styles.goalName}>{goal.name}</h3>

              <div className={styles.progress}>
                <div className={styles.progressBar}>
                  <div
                    className={styles.progressFill}
                    style={{ width: `${percentage}%`, background: goal.color }}
                  />
                </div>
                <div className={styles.progressLabels}>
                  <span className={styles.progressPct}>{percentage}%</span>
                  <span className={styles.progressAmounts}>
                    {formatAmount(goal.currentAmount)} / {formatAmount(goal.targetAmount)}
                  </span>
                </div>
              </div>

              <div className={styles.goalStats}>
                <div className={styles.stat}>
                  <span className={styles.statLabel}>Осталось накопить</span>
                  <AmountDisplay amount={remaining} type="expense" size="sm" />
                </div>
                <div className={styles.stat}>
                  <span className={styles.statLabel}>Нужно в месяц</span>
                  <AmountDisplay amount={requiredMonthly} type="neutral" size="sm" />
                </div>
                <div className={styles.stat}>
                  <span className={styles.statLabel}>Месяцев осталось</span>
                  <span className={styles.statValue}>{monthsLeft}</span>
                </div>
              </div>

              <div className={styles.deadline}>
                До: {new Date(goal.deadline).toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' })}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => { setIsModalOpen(false); setEditingGoal(null); }}
        title={editingGoal ? 'Редактировать цель' : 'Новая цель'}>
        <GoalForm
          initial={editingGoal ? {
            name: editingGoal.name,
            targetAmount: editingGoal.targetAmount,
            currentAmount: editingGoal.currentAmount,
            deadline: editingGoal.deadline,
            budgetScope: editingGoal.budgetScope,
            color: editingGoal.color,
          } : undefined}
          onSubmit={handleSubmit}
          onCancel={() => { setIsModalOpen(false); setEditingGoal(null); }}
          loading={saving}
        />
      </Modal>

      <ConfirmDialog isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={handleDelete}
        loading={saving} title="Удалить цель?" message="Цель будет удалена безвозвратно." />
    </div>
  );
}
