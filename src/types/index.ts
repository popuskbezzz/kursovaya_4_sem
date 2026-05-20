export type BudgetScope = 'personal' | 'family';
export type TransactionType = 'income' | 'expense';
export type UserRole = 'owner' | 'member';
export type ThemeType = 'light' | 'dark';

export interface User {
  id: string;
  name: string;
  initials: string;
  role: UserRole;
  color: string; // avatar background color
}

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  color: string;
  icon: string; // emoji
  budgetScope: BudgetScope | 'both';
  limit?: number; // monthly limit in RUB, only for expense
  isQuickAccess?: boolean;
}

export interface Transaction {
  id: string;
  userId: string;
  budgetScope: BudgetScope;
  type: TransactionType;
  amount: number;
  categoryId: string;
  date: string; // ISO date string YYYY-MM-DD
  comment?: string;
  isRecurring?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string; // ISO date string
  userId: string;
  budgetScope: BudgetScope;
  color: string;
  icon?: string;
}

export interface AppSettings {
  userId: string | null;
  budgetMode: BudgetScope;
  theme: ThemeType;
  lastFilters: TransactionFilters;
}

export interface TransactionFilters {
  type: TransactionType | 'all';
  categoryId: string | 'all';
  dateFrom: string;
  dateTo: string;
  search: string;
}

export interface CategoryLimitStatus {
  category: Category;
  spent: number;
  limit: number;
  percentage: number;
  isExceeded: boolean;
  isWarning: boolean; // > 80%
}

export interface GoalProgress {
  goal: Goal;
  percentage: number;
  remaining: number;
  monthsLeft: number;
  requiredMonthly: number;
}

export interface ChartDataPoint {
  label: string;
  value: number;
  color: string;
}

export interface DynamicsDataPoint {
  month: string; // e.g. "Янв 2025"
  income: number;
  expense: number;
}

export interface BudgetHint {
  id: string;
  type: 'warning' | 'info' | 'success';
  message: string;
}

export interface PeriodTotals {
  income: number;
  expense: number;
  balance: number;
}

// API response types
export interface ApiError {
  message: string;
  status?: number;
}

// localStorage keys
export const LS_KEYS = {
  USER_ID: 'budget_app_userId',
  BUDGET_MODE: 'budget_app_budgetMode',
  THEME: 'budget_app_theme',
  LAST_FILTERS: 'budget_app_lastFilters',
} as const;

// Default filter values
export const DEFAULT_FILTERS: TransactionFilters = {
  type: 'all',
  categoryId: 'all',
  dateFrom: '',
  dateTo: '',
  search: '',
};
