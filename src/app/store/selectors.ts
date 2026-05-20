import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from './index';
import {
  filterByDateRange,
  filterByType,
  filterByCategory,
  filterBySearch,
  calculateBalance,
  calculateIncomeTotal,
  calculateExpenseTotal,
  groupExpenseByCategory,
  buildDynamicsData,
  getCategoryLimitStatuses,
  calculateDailyLimit,
  calculateGoalProgress,
  generateBudgetHints,
  getCurrentMonthRange,
} from '@/utils/calculations';

const selectTransactionsState = (state: RootState) => state.transactions;
const selectCategoriesState = (state: RootState) => state.categories;
const selectGoalsState = (state: RootState) => state.goals;
const selectAuthState = (state: RootState) => state.auth;

export const selectAllTransactions = (state: RootState) => state.transactions.items;
export const selectAllCategories = (state: RootState) => state.categories.items;
export const selectAllGoals = (state: RootState) => state.goals.items;
export const selectCurrentUser = (state: RootState) => state.auth.currentUser;
export const selectBudgetMode = (state: RootState) => state.auth.budgetMode;
export const selectFilters = (state: RootState) => state.transactions.filters;
export const selectTheme = (state: RootState) => state.ui.theme;
export const selectToasts = (state: RootState) => state.ui.toasts;

// Категории отфильтрованные по текущему режиму (personal/family + both)
export const selectCurrentCategories = createSelector(
  selectAllCategories,
  selectBudgetMode,
  (categories, mode) =>
    categories.filter((c) => c.budgetScope === mode || c.budgetScope === 'both')
);

// Транзакции текущего бюджетного режима
export const selectScopedTransactions = createSelector(
  selectAllTransactions,
  selectBudgetMode,
  (transactions, mode) => transactions.filter((t) => t.budgetScope === mode)
);

// Транзакции с применением всех фильтров
export const selectFilteredTransactions = createSelector(
  selectScopedTransactions,
  selectFilters,
  (transactions, filters) => {
    let result = transactions;
    result = filterByDateRange(result, filters.dateFrom, filters.dateTo);
    result = filterByType(result, filters.type);
    result = filterByCategory(result, filters.categoryId);
    result = filterBySearch(result, filters.search);
    return result;
  }
);

// Текущий баланс (все транзакции режима)
export const selectCurrentBalance = createSelector(selectScopedTransactions, calculateBalance);

// Итоги по всем транзакциям текущего режима (для Дашборда)
export const selectIncomeTotal = createSelector(selectScopedTransactions, calculateIncomeTotal);
export const selectExpenseTotal = createSelector(selectScopedTransactions, calculateExpenseTotal);

// Итоги по отфильтрованным транзакциям (для страницы транзакций)
export const selectFilteredIncomeTotal = createSelector(selectFilteredTransactions, calculateIncomeTotal);
export const selectFilteredExpenseTotal = createSelector(selectFilteredTransactions, calculateExpenseTotal);

// Транзакции текущего месяца
export const selectCurrentMonthTransactions = createSelector(
  selectScopedTransactions,
  (transactions) => {
    const { dateFrom, dateTo } = getCurrentMonthRange();
    return filterByDateRange(transactions, dateFrom, dateTo);
  }
);

// Расходы по категориям для диаграммы
export const selectExpenseByCategory = createSelector(
  selectFilteredTransactions,
  selectAllCategories,
  groupExpenseByCategory
);

// Динамика доходов/расходов за 6 месяцев
export const selectDynamicsData = createSelector(selectScopedTransactions, (transactions) =>
  buildDynamicsData(transactions, 6)
);

// Статус лимитов категорий текущего месяца
export const selectCategoryLimitStatuses = createSelector(
  selectScopedTransactions,
  selectAllCategories,
  (transactions, categories) => {
    const now = new Date();
    return getCategoryLimitStatuses(transactions, categories, now.getFullYear(), now.getMonth());
  }
);

// Дневной лимит до конца месяца
export const selectDailyLimit = createSelector(
  selectCurrentMonthTransactions,
  (monthTransactions) => {
    const monthlyIncome = calculateIncomeTotal(monthTransactions);
    return calculateDailyLimit(monthTransactions, monthlyIncome);
  }
);

// Прогресс по целям
export const selectGoalsProgress = createSelector(selectAllGoals, selectBudgetMode, (goals, mode) =>
  goals.filter((g) => g.budgetScope === mode).map(calculateGoalProgress)
);

// Подсказки бюджета
export const selectBudgetHints = createSelector(
  selectCurrentMonthTransactions,
  selectAllCategories,
  selectCategoryLimitStatuses,
  generateBudgetHints
);

// Последние 5 транзакций для дашборда (явная сортировка по дате)
export const selectRecentTransactions = createSelector(
  selectScopedTransactions,
  (transactions) =>
    [...transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)
);

// Загрузка данных
export const selectIsLoading = createSelector(
  selectTransactionsState,
  selectCategoriesState,
  selectGoalsState,
  selectAuthState,
  (tx, cat, goals, auth) => tx.loading || cat.loading || goals.loading || auth.loading
);

export const selectHasError = createSelector(
  selectTransactionsState,
  selectCategoriesState,
  selectGoalsState,
  (tx, cat, goals) => tx.error || cat.error || goals.error
);
