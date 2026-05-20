import { describe, it, expect } from 'vitest';
import { transactionSchema, categorySchema, goalSchema } from '@/schemas';

describe('transactionSchema', () => {
  const validTransaction = {
    type: 'expense' as const,
    amount: 5000,
    categoryId: 'cat-1',
    date: '2025-01-15',
    budgetScope: 'personal' as const,
  };

  it('принимает корректную транзакцию', () => {
    expect(transactionSchema.safeParse(validTransaction).success).toBe(true);
  });

  it('отклоняет нулевую сумму', () => {
    const result = transactionSchema.safeParse({ ...validTransaction, amount: 0 });
    expect(result.success).toBe(false);
  });

  it('отклоняет отрицательную сумму', () => {
    const result = transactionSchema.safeParse({ ...validTransaction, amount: -100 });
    expect(result.success).toBe(false);
  });

  it('отклоняет пустую категорию', () => {
    const result = transactionSchema.safeParse({ ...validTransaction, categoryId: '' });
    expect(result.success).toBe(false);
  });

  it('отклоняет пустую дату', () => {
    const result = transactionSchema.safeParse({ ...validTransaction, date: '' });
    expect(result.success).toBe(false);
  });

  it('принимает comment как необязательный', () => {
    const result = transactionSchema.safeParse({ ...validTransaction, comment: undefined });
    expect(result.success).toBe(true);
  });

  it('отклоняет слишком длинный комментарий', () => {
    const result = transactionSchema.safeParse({ ...validTransaction, comment: 'a'.repeat(201) });
    expect(result.success).toBe(false);
  });
});

describe('categorySchema', () => {
  const validCategory = {
    name: 'Продукты',
    type: 'expense' as const,
    color: '#FF6B6B',
    icon: '🛒',
    budgetScope: 'both' as const,
  };

  it('принимает корректную категорию', () => {
    expect(categorySchema.safeParse(validCategory).success).toBe(true);
  });

  it('отклоняет пустое название', () => {
    const result = categorySchema.safeParse({ ...validCategory, name: '' });
    expect(result.success).toBe(false);
  });

  it('отклоняет название длиннее 50 символов', () => {
    const result = categorySchema.safeParse({ ...validCategory, name: 'a'.repeat(51) });
    expect(result.success).toBe(false);
  });

  it('принимает необязательный лимит', () => {
    const result = categorySchema.safeParse({ ...validCategory, limit: 10000 });
    expect(result.success).toBe(true);
  });

  it('отклоняет отрицательный лимит', () => {
    const result = categorySchema.safeParse({ ...validCategory, limit: -1000 });
    expect(result.success).toBe(false);
  });
});

describe('goalSchema', () => {
  const validGoal = {
    name: 'Отпуск',
    targetAmount: 100000,
    currentAmount: 30000,
    deadline: '2026-06-01',
    budgetScope: 'personal' as const,
    color: '#3BB273',
  };

  it('принимает корректную цель', () => {
    expect(goalSchema.safeParse(validGoal).success).toBe(true);
  });

  it('отклоняет нулевую целевую сумму', () => {
    const result = goalSchema.safeParse({ ...validGoal, targetAmount: 0 });
    expect(result.success).toBe(false);
  });

  it('отклоняет отрицательный текущий накопленный', () => {
    const result = goalSchema.safeParse({ ...validGoal, currentAmount: -100 });
    expect(result.success).toBe(false);
  });

  it('отклоняет пустое название', () => {
    const result = goalSchema.safeParse({ ...validGoal, name: '' });
    expect(result.success).toBe(false);
  });
});
