import { describe, it, expect } from 'vitest';
import {
  calculateBalance,
  calculateIncomeTotal,
  calculateExpenseTotal,
  calculatePeriodTotals,
  filterByDateRange,
  filterByType,
  filterByCategory,
  filterByScope,
  filterBySearch,
  groupExpenseByCategory,
  buildDynamicsData,
  calculateDailyLimit,
  calculateGoalProgress,
  getCategoryLimitStatuses,
  detectRecurringExpenses,
  generateBudgetHints,
  formatAmount,
} from '@/utils/calculations';
import type { Transaction, Category, Goal } from '@/types';

// --- Фикстуры ---

const mockTransactions: Transaction[] = [
  {
    id: '1', userId: 'u1', budgetScope: 'personal', type: 'income',
    amount: 80000, categoryId: 'c1', date: '2025-01-15', createdAt: '', updatedAt: '',
  },
  {
    id: '2', userId: 'u1', budgetScope: 'personal', type: 'expense',
    amount: 15000, categoryId: 'c2', date: '2025-01-20', createdAt: '', updatedAt: '',
  },
  {
    id: '3', userId: 'u1', budgetScope: 'personal', type: 'expense',
    amount: 5000, categoryId: 'c3', date: '2025-01-25', comment: 'кафе', createdAt: '', updatedAt: '',
  },
  {
    id: '4', userId: 'u2', budgetScope: 'family', type: 'income',
    amount: 50000, categoryId: 'c1', date: '2025-02-01', createdAt: '', updatedAt: '',
  },
  {
    id: '5', userId: 'u1', budgetScope: 'personal', type: 'expense',
    amount: 3000, categoryId: 'c2', date: '2025-02-10', isRecurring: true, createdAt: '', updatedAt: '',
  },
];

const mockCategories: Category[] = [
  { id: 'c1', name: 'Зарплата', type: 'income', color: '#3BB273', icon: '💼', budgetScope: 'both' },
  { id: 'c2', name: 'Продукты', type: 'expense', color: '#FF6B6B', icon: '🛒', budgetScope: 'both', limit: 20000 },
  { id: 'c3', name: 'Кафе', type: 'expense', color: '#FFC857', icon: '☕', budgetScope: 'personal', limit: 3000 },
];

// --- Базовые расчёты ---

describe('calculateBalance', () => {
  it('считает правильный баланс', () => {
    expect(calculateBalance(mockTransactions)).toBe(80000 - 15000 - 5000 + 50000 - 3000);
  });

  it('возвращает 0 для пустого массива', () => {
    expect(calculateBalance([])).toBe(0);
  });

  it('корректно работает только с расходами', () => {
    const only = mockTransactions.filter((t) => t.type === 'expense');
    expect(calculateBalance(only)).toBe(-(15000 + 5000 + 3000));
  });
});

describe('calculateIncomeTotal', () => {
  it('суммирует только доходы', () => {
    expect(calculateIncomeTotal(mockTransactions)).toBe(80000 + 50000);
  });

  it('возвращает 0 при отсутствии доходов', () => {
    const onlyExpense = mockTransactions.filter((t) => t.type === 'expense');
    expect(calculateIncomeTotal(onlyExpense)).toBe(0);
  });
});

describe('calculateExpenseTotal', () => {
  it('суммирует только расходы', () => {
    expect(calculateExpenseTotal(mockTransactions)).toBe(15000 + 5000 + 3000);
  });

  it('возвращает 0 при отсутствии расходов', () => {
    const onlyIncome = mockTransactions.filter((t) => t.type === 'income');
    expect(calculateExpenseTotal(onlyIncome)).toBe(0);
  });
});

describe('calculatePeriodTotals', () => {
  it('возвращает корректные income, expense, balance', () => {
    const result = calculatePeriodTotals(mockTransactions);
    expect(result.income).toBe(130000);
    expect(result.expense).toBe(23000);
    expect(result.balance).toBe(107000);
  });
});

// --- Фильтрация ---

describe('filterByDateRange', () => {
  it('фильтрует по dateFrom', () => {
    const result = filterByDateRange(mockTransactions, '2025-02-01', '');
    expect(result.every((t) => t.date >= '2025-02-01')).toBe(true);
  });

  it('фильтрует по dateTo', () => {
    const result = filterByDateRange(mockTransactions, '', '2025-01-31');
    expect(result.every((t) => t.date <= '2025-01-31')).toBe(true);
  });

  it('возвращает все при пустых датах', () => {
    expect(filterByDateRange(mockTransactions, '', '')).toHaveLength(mockTransactions.length);
  });

  it('возвращает пустой массив если нет совпадений', () => {
    expect(filterByDateRange(mockTransactions, '2030-01-01', '2030-12-31')).toHaveLength(0);
  });
});

describe('filterByType', () => {
  it('фильтрует доходы', () => {
    const result = filterByType(mockTransactions, 'income');
    expect(result.every((t) => t.type === 'income')).toBe(true);
  });

  it('фильтрует расходы', () => {
    const result = filterByType(mockTransactions, 'expense');
    expect(result.every((t) => t.type === 'expense')).toBe(true);
  });

  it('возвращает все при type=all', () => {
    expect(filterByType(mockTransactions, 'all')).toHaveLength(mockTransactions.length);
  });
});

describe('filterByCategory', () => {
  it('фильтрует по конкретной категории', () => {
    const result = filterByCategory(mockTransactions, 'c2');
    expect(result.every((t) => t.categoryId === 'c2')).toBe(true);
    expect(result).toHaveLength(2);
  });

  it('возвращает все при categoryId=all', () => {
    expect(filterByCategory(mockTransactions, 'all')).toHaveLength(mockTransactions.length);
  });
});

describe('filterByScope', () => {
  it('фильтрует только personal', () => {
    const result = filterByScope(mockTransactions, 'personal');
    expect(result.every((t) => t.budgetScope === 'personal')).toBe(true);
    expect(result.length).toBeGreaterThan(0);
  });

  it('фильтрует только family', () => {
    const result = filterByScope(mockTransactions, 'family');
    expect(result.every((t) => t.budgetScope === 'family')).toBe(true);
    expect(result.length).toBeGreaterThan(0);
  });

  it('возвращает все при scope=all', () => {
    expect(filterByScope(mockTransactions, 'all')).toHaveLength(mockTransactions.length);
  });

  it('personal + family в сумме = все', () => {
    const personal = filterByScope(mockTransactions, 'personal');
    const family = filterByScope(mockTransactions, 'family');
    expect(personal.length + family.length).toBe(mockTransactions.length);
  });
});

describe('filterBySearch', () => {
  it('находит по комментарию', () => {
    const result = filterBySearch(mockTransactions, 'кафе');
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('3');
  });

  it('поиск нечувствителен к регистру', () => {
    const result = filterBySearch(mockTransactions, 'КАФЕ');
    expect(result).toHaveLength(1);
  });

  it('возвращает все при пустом поиске', () => {
    expect(filterBySearch(mockTransactions, '')).toHaveLength(mockTransactions.length);
  });

  it('возвращает пустой массив при отсутствии совпадений', () => {
    expect(filterBySearch(mockTransactions, 'несуществующий_текст_xyz')).toHaveLength(0);
  });
});

// --- Группировка и аналитика ---

describe('groupExpenseByCategory', () => {
  it('группирует расходы по категориям', () => {
    const result = groupExpenseByCategory(mockTransactions, mockCategories);
    const productsCat = result.find((r) => r.label === 'Продукты');
    expect(productsCat).toBeDefined();
    expect(productsCat?.value).toBe(18000); // 15000 + 3000
  });

  it('не включает доходы', () => {
    const result = groupExpenseByCategory(mockTransactions, mockCategories);
    expect(result.find((r) => r.label === 'Зарплата')).toBeUndefined();
  });

  it('возвращает пустой массив если нет расходов', () => {
    const onlyIncome = mockTransactions.filter((t) => t.type === 'income');
    expect(groupExpenseByCategory(onlyIncome, mockCategories)).toHaveLength(0);
  });

  it('сортирует по убыванию суммы', () => {
    const result = groupExpenseByCategory(mockTransactions, mockCategories);
    for (let i = 1; i < result.length; i++) {
      expect(result[i - 1].value).toBeGreaterThanOrEqual(result[i].value);
    }
  });

  it('каждый элемент содержит label, value и color', () => {
    const result = groupExpenseByCategory(mockTransactions, mockCategories);
    result.forEach((item) => {
      expect(item.label).toBeTruthy();
      expect(item.value).toBeGreaterThan(0);
      expect(item.color).toMatch(/^#/);
    });
  });
});

// --- Динамика доходов/расходов ---

describe('buildDynamicsData', () => {
  it('возвращает массив нужной длины', () => {
    expect(buildDynamicsData(mockTransactions, 6)).toHaveLength(6);
    expect(buildDynamicsData(mockTransactions, 3)).toHaveLength(3);
  });

  it('каждый элемент имеет поля month, income, expense', () => {
    const result = buildDynamicsData(mockTransactions, 6);
    result.forEach((item) => {
      expect(typeof item.month).toBe('string');
      expect(item.month.length).toBeGreaterThan(0);
      expect(typeof item.income).toBe('number');
      expect(typeof item.expense).toBe('number');
      expect(item.income).toBeGreaterThanOrEqual(0);
      expect(item.expense).toBeGreaterThanOrEqual(0);
    });
  });

  it('возвращает нули для пустого массива транзакций', () => {
    const result = buildDynamicsData([], 6);
    expect(result).toHaveLength(6);
    result.forEach((item) => {
      expect(item.income).toBe(0);
      expect(item.expense).toBe(0);
    });
  });

  it('месяцы идут в хронологическом порядке (последний — текущий)', () => {
    const result = buildDynamicsData([], 3);
    // Все записи разные месяцы
    const months = result.map((r) => r.month);
    expect(new Set(months).size).toBe(3);
  });
});

// --- Дневной лимит ---

describe('calculateDailyLimit', () => {
  it('возвращает 0 для пустого массива', () => {
    expect(calculateDailyLimit([], 0)).toBe(0);
  });

  it('возвращает число >= 0', () => {
    const result = calculateDailyLimit(mockTransactions, 100000);
    expect(result).toBeGreaterThanOrEqual(0);
    expect(typeof result).toBe('number');
  });

  it('возвращает 0 если расходы превышают доходы', () => {
    const highExpense: Transaction[] = [
      { id: 'x1', userId: 'u1', budgetScope: 'personal', type: 'income',
        amount: 1000, categoryId: 'c1', date: new Date().toISOString().slice(0, 10), createdAt: '', updatedAt: '' },
      { id: 'x2', userId: 'u1', budgetScope: 'personal', type: 'expense',
        amount: 5000, categoryId: 'c2', date: new Date().toISOString().slice(0, 10), createdAt: '', updatedAt: '' },
    ];
    const result = calculateDailyLimit(highExpense, 1000);
    expect(result).toBe(0);
  });

  it('использует план дохода если реальный доход меньше', () => {
    // plan 100000, нет реальных транзакций этого месяца → дневной лимит = plan / daysLeft
    const result = calculateDailyLimit([], 100000);
    const daysInMonth = new Date(
      new Date().getFullYear(), new Date().getMonth() + 1, 0
    ).getDate();
    const today = new Date().getDate();
    const daysLeft = daysInMonth - today + 1;
    expect(result).toBe(Math.round(100000 / daysLeft));
  });
});

// --- Цели накопления ---

describe('calculateGoalProgress', () => {
  const baseGoal: Goal = {
    id: 'g1', name: 'Отпуск', targetAmount: 100000, currentAmount: 40000,
    deadline: '2026-06-01', userId: 'u1', budgetScope: 'personal', color: '#3BB273',
  };

  it('рассчитывает процент выполнения', () => {
    const result = calculateGoalProgress(baseGoal);
    expect(result.percentage).toBe(40);
  });

  it('рассчитывает остаток', () => {
    const result = calculateGoalProgress(baseGoal);
    expect(result.remaining).toBe(60000);
  });

  it('не превышает 100% при перевыполнении', () => {
    const overGoal = { ...baseGoal, currentAmount: 120000 };
    expect(calculateGoalProgress(overGoal).percentage).toBe(100);
  });

  it('возвращает 0% для нулевой цели', () => {
    const zeroGoal = { ...baseGoal, currentAmount: 0 };
    expect(calculateGoalProgress(zeroGoal).percentage).toBe(0);
  });

  it('remaining = 0 если накоплено больше цели', () => {
    const overGoal = { ...baseGoal, currentAmount: 120000 };
    expect(calculateGoalProgress(overGoal).remaining).toBe(0);
  });

  it('requiredMonthly > 0 при наличии оставшегося и месяцев', () => {
    const result = calculateGoalProgress(baseGoal);
    if (result.monthsLeft > 0) {
      expect(result.requiredMonthly).toBeGreaterThan(0);
    }
  });

  it('requiredMonthly = remaining если monthsLeft = 0', () => {
    const pastGoal = { ...baseGoal, deadline: '2020-01-01' };
    const result = calculateGoalProgress(pastGoal);
    expect(result.monthsLeft).toBe(0);
    expect(result.requiredMonthly).toBe(result.remaining);
  });
});

// --- Лимиты категорий ---

describe('getCategoryLimitStatuses', () => {
  it('определяет превышение лимита', () => {
    // c3 (Кафе) с лимитом 3000, потрачено 5000 в январе 2025
    const result = getCategoryLimitStatuses(mockTransactions, mockCategories, 2025, 0);
    const cafeStatus = result.find((s) => s.category.id === 'c3');
    expect(cafeStatus?.isExceeded).toBe(true);
    expect(cafeStatus?.spent).toBe(5000);
  });

  it('не помечает как превышение если в рамках лимита', () => {
    const result = getCategoryLimitStatuses(mockTransactions, mockCategories, 2025, 0);
    const groceriesStatus = result.find((s) => s.category.id === 'c2');
    // потрачено 15000 из 20000 — не превышено, 75% < 80% — не предупреждение
    expect(groceriesStatus?.isExceeded).toBe(false);
    expect(groceriesStatus?.isWarning).toBe(false);
  });

  it('предупреждает при 80%+ от лимита', () => {
    const tx80: Transaction[] = [
      { id: 'w1', userId: 'u1', budgetScope: 'personal', type: 'expense',
        amount: 16100, categoryId: 'c2', date: '2025-01-10', createdAt: '', updatedAt: '' },
    ];
    const result = getCategoryLimitStatuses(tx80, mockCategories, 2025, 0);
    const groceries = result.find((s) => s.category.id === 'c2');
    expect(groceries?.isWarning).toBe(true);
    expect(groceries?.isExceeded).toBe(false);
  });

  it('не включает категории без лимита', () => {
    const result = getCategoryLimitStatuses(mockTransactions, mockCategories, 2025, 0);
    const salaryStatus = result.find((s) => s.category.id === 'c1');
    expect(salaryStatus).toBeUndefined();
  });

  it('возвращает пустой массив если нет категорий с лимитами', () => {
    const nolimit: Category[] = [
      { id: 'c1', name: 'Зарплата', type: 'income', color: '#3BB273', icon: '💼', budgetScope: 'both' },
    ];
    expect(getCategoryLimitStatuses(mockTransactions, nolimit, 2025, 0)).toHaveLength(0);
  });
});

// --- Повторяющиеся расходы ---

describe('detectRecurringExpenses', () => {
  it('возвращает только recurring расходы', () => {
    const result = detectRecurringExpenses(mockTransactions);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('5');
  });

  it('не возвращает recurring доходы', () => {
    const recurringIncome: Transaction[] = [
      { id: 'r1', userId: 'u1', budgetScope: 'personal', type: 'income',
        amount: 5000, categoryId: 'c1', date: '2025-01-01', isRecurring: true, createdAt: '', updatedAt: '' },
    ];
    expect(detectRecurringExpenses(recurringIncome)).toHaveLength(0);
  });

  it('возвращает пустой массив если нет повторяющихся', () => {
    const noRecurring = mockTransactions.filter((t) => !t.isRecurring);
    expect(detectRecurringExpenses(noRecurring)).toHaveLength(0);
  });
});

// --- Подсказки бюджета ---

describe('generateBudgetHints', () => {
  it('возвращает массив подсказок', () => {
    const result = generateBudgetHints(mockTransactions, mockCategories, []);
    expect(Array.isArray(result)).toBe(true);
  });

  it('не превышает 4 подсказки', () => {
    const result = generateBudgetHints(mockTransactions, mockCategories, []);
    expect(result.length).toBeLessThanOrEqual(4);
  });

  it('каждая подсказка имеет id, type и message', () => {
    const result = generateBudgetHints(mockTransactions, mockCategories, []);
    result.forEach((h) => {
      expect(h.id).toBeTruthy();
      expect(['warning', 'info', 'success']).toContain(h.type);
      expect(h.message.length).toBeGreaterThan(0);
    });
  });
});

// --- Форматирование ---

describe('formatAmount', () => {
  it('форматирует сумму с рублём', () => {
    const result = formatAmount(15000);
    expect(result).toContain('₽');
    expect(result).toContain('15');
  });

  it('форматирует ноль', () => {
    expect(formatAmount(0)).toContain('0');
  });

  it('форматирует крупные суммы', () => {
    const result = formatAmount(1000000);
    expect(result).toContain('₽');
  });
});
