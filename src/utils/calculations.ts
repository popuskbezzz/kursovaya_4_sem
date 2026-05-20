import type { Transaction, Category, Goal, CategoryLimitStatus, GoalProgress, ChartDataPoint, DynamicsDataPoint, BudgetHint, PeriodTotals, TransactionType, BudgetScope } from '@/types';
import { MONTHS_SHORT_RU, CATEGORY_COLORS } from '@/constants';

// --- Базовые расчёты ---

export function calculateBalance(transactions: Transaction[]): number {
  return transactions.reduce((acc, t) => {
    return t.type === 'income' ? acc + t.amount : acc - t.amount;
  }, 0);
}

export function calculateIncomeTotal(transactions: Transaction[]): number {
  return transactions
    .filter((t) => t.type === 'income')
    .reduce((acc, t) => acc + t.amount, 0);
}

export function calculateExpenseTotal(transactions: Transaction[]): number {
  return transactions
    .filter((t) => t.type === 'expense')
    .reduce((acc, t) => acc + t.amount, 0);
}

export function calculatePeriodTotals(transactions: Transaction[]): PeriodTotals {
  const income = calculateIncomeTotal(transactions);
  const expense = calculateExpenseTotal(transactions);
  return { income, expense, balance: income - expense };
}

// --- Фильтрация ---

export function filterByDateRange(
  transactions: Transaction[],
  dateFrom: string,
  dateTo: string
): Transaction[] {
  return transactions.filter((t) => {
    if (dateFrom && t.date < dateFrom) return false;
    if (dateTo && t.date > dateTo) return false;
    return true;
  });
}

export function filterByType(
  transactions: Transaction[],
  type: TransactionType | 'all'
): Transaction[] {
  if (type === 'all') return transactions;
  return transactions.filter((t) => t.type === type);
}

export function filterByCategory(
  transactions: Transaction[],
  categoryId: string | 'all'
): Transaction[] {
  if (categoryId === 'all') return transactions;
  return transactions.filter((t) => t.categoryId === categoryId);
}

export function filterByScope(
  transactions: Transaction[],
  scope: BudgetScope | 'all'
): Transaction[] {
  if (scope === 'all') return transactions;
  return transactions.filter((t) => t.budgetScope === scope);
}

export function filterBySearch(transactions: Transaction[], search: string): Transaction[] {
  if (!search.trim()) return transactions;
  const lower = search.toLowerCase();
  return transactions.filter((t) => t.comment?.toLowerCase().includes(lower));
}

// --- Группировка и аналитика ---

export function groupExpenseByCategory(
  transactions: Transaction[],
  categories: Category[]
): ChartDataPoint[] {
  const expenses = transactions.filter((t) => t.type === 'expense');
  const grouped: Record<string, number> = {};

  expenses.forEach((t) => {
    grouped[t.categoryId] = (grouped[t.categoryId] ?? 0) + t.amount;
  });

  return Object.entries(grouped)
    .map(([catId, value], idx) => {
      const cat = categories.find((c) => c.id === catId);
      return {
        label: cat?.name ?? 'Без категории',
        value,
        color: cat?.color ?? CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
      };
    })
    .sort((a, b) => b.value - a.value);
}

export function buildDynamicsData(transactions: Transaction[], monthsCount = 6): DynamicsDataPoint[] {
  const now = new Date();
  const result: DynamicsDataPoint[] = [];

  for (let i = monthsCount - 1; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const year = date.getFullYear();
    const month = date.getMonth();
    const prefix = `${year}-${String(month + 1).padStart(2, '0')}`;

    const monthTx = transactions.filter((t) => t.date.startsWith(prefix));
    result.push({
      month: `${MONTHS_SHORT_RU[month]} ${year}`,
      income: calculateIncomeTotal(monthTx),
      expense: calculateExpenseTotal(monthTx),
    });
  }

  return result;
}

// --- Лимиты категорий ---

export function getCategoryLimitStatuses(
  transactions: Transaction[],
  categories: Category[],
  year: number,
  month: number
): CategoryLimitStatus[] {
  const prefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  const monthTx = transactions.filter((t) => t.date.startsWith(prefix) && t.type === 'expense');

  return categories
    .filter((c) => c.type === 'expense' && c.limit != null && c.limit > 0)
    .map((cat) => {
      const spent = monthTx
        .filter((t) => t.categoryId === cat.id)
        .reduce((acc, t) => acc + t.amount, 0);
      const limit = cat.limit!;
      const percentage = Math.round((spent / limit) * 100);
      return {
        category: cat,
        spent,
        limit,
        percentage,
        isExceeded: spent > limit,
        isWarning: percentage >= 80 && spent <= limit,
      };
    });
}

// --- Дневной лимит до конца месяца ---

export function calculateDailyLimit(
  transactions: Transaction[],
  monthlyIncomePlan: number
): number {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const today = now.getDate();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysLeft = daysInMonth - today + 1;

  if (daysLeft <= 0) return 0;

  const prefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  const monthTx = transactions.filter((t) => t.date.startsWith(prefix));
  const monthExpense = calculateExpenseTotal(monthTx);
  const monthIncome = calculateIncomeTotal(monthTx);

  // Сколько осталось потратить: доход месяца (или план) минус уже потраченное
  const budget = Math.max(monthlyIncomePlan, monthIncome);
  const remaining = Math.max(0, budget - monthExpense);
  return Math.round(remaining / daysLeft);
}

// --- Цели накопления ---

export function calculateGoalProgress(goal: Goal): GoalProgress {
  const percentage = goal.targetAmount > 0
    ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100))
    : 0;

  const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
  const deadlineDate = new Date(goal.deadline);
  const now = new Date();
  const monthsLeft = Math.max(
    0,
    (deadlineDate.getFullYear() - now.getFullYear()) * 12 +
    (deadlineDate.getMonth() - now.getMonth())
  );
  const requiredMonthly = monthsLeft > 0 ? Math.ceil(remaining / monthsLeft) : remaining;

  return { goal, percentage, remaining, monthsLeft, requiredMonthly };
}

// --- Повторяющиеся расходы ---

export function detectRecurringExpenses(transactions: Transaction[]): Transaction[] {
  return transactions.filter((t) => t.isRecurring === true && t.type === 'expense');
}

// --- Подсказки бюджета (правилами, не ИИ) ---

export function generateBudgetHints(
  transactions: Transaction[],
  categories: Category[],
  limitStatuses: CategoryLimitStatus[]
): BudgetHint[] {
  const hints: BudgetHint[] = [];
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const prefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  const monthTx = transactions.filter((t) => t.date.startsWith(prefix));

  // Превышение лимита
  limitStatuses.filter((s) => s.isExceeded).forEach((s) => {
    hints.push({
      id: `limit-exceeded-${s.category.id}`,
      type: 'warning',
      message: `Превышен лимит в категории «${s.category.name}»: потрачено ${formatAmount(s.spent)} из ${formatAmount(s.limit)}`,
    });
  });

  // Предупреждение о приближении к лимиту
  limitStatuses.filter((s) => s.isWarning).forEach((s) => {
    hints.push({
      id: `limit-warning-${s.category.id}`,
      type: 'warning',
      message: `Использовано ${s.percentage}% лимита категории «${s.category.name}»`,
    });
  });

  // Баланс месяца
  const income = calculateIncomeTotal(monthTx);
  const expense = calculateExpenseTotal(monthTx);
  if (income > 0 && expense > income) {
    hints.push({
      id: 'balance-negative',
      type: 'warning',
      message: `Расходы за месяц превышают доходы на ${formatAmount(expense - income)}`,
    });
  }

  // Позитивная подсказка
  if (income > 0 && expense <= income * 0.7) {
    hints.push({
      id: 'balance-good',
      type: 'success',
      message: `Отлично! Расходы составляют менее 70% доходов за месяц`,
    });
  }

  // Самая затратная категория
  const byCategory = groupExpenseByCategory(monthTx, categories);
  if (byCategory.length > 0) {
    const top = byCategory[0];
    hints.push({
      id: 'top-category',
      type: 'info',
      message: `Наибольшие расходы в этом месяце: «${top.label}» — ${formatAmount(top.value)}`,
    });
  }

  return hints.slice(0, 4); // не более 4 подсказок
}

// --- Вспомогательные функции форматирования ---

export function formatAmount(amount: number, currency = '₽'): string {
  return `${amount.toLocaleString('ru-RU')} ${currency}`;
}

export function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function formatDateShort(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
}

export function getMonthRange(year: number, month: number): { dateFrom: string; dateTo: string } {
  const from = new Date(year, month, 1);
  const to = new Date(year, month + 1, 0);
  return {
    dateFrom: from.toISOString().slice(0, 10),
    dateTo: to.toISOString().slice(0, 10),
  };
}

export function getCurrentMonthRange(): { dateFrom: string; dateTo: string } {
  const now = new Date();
  return getMonthRange(now.getFullYear(), now.getMonth());
}

export function isoDateToInput(dateStr: string): string {
  // YYYY-MM-DD → already correct for <input type="date">
  return dateStr.slice(0, 10);
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}
