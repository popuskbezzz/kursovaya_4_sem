import type { AppSettings, TransactionFilters, BudgetScope, ThemeType } from '@/types';
import { LS_KEYS, DEFAULT_FILTERS } from '@/types';

export function getStoredUserId(): string | null {
  try {
    return localStorage.getItem(LS_KEYS.USER_ID);
  } catch {
    return null;
  }
}

export function setStoredUserId(id: string | null): void {
  try {
    if (id === null) {
      localStorage.removeItem(LS_KEYS.USER_ID);
    } else {
      localStorage.setItem(LS_KEYS.USER_ID, id);
    }
  } catch {
    // localStorage недоступен
  }
}

export function getStoredBudgetMode(): BudgetScope {
  try {
    const val = localStorage.getItem(LS_KEYS.BUDGET_MODE);
    if (val === 'personal' || val === 'family') return val;
    return 'personal';
  } catch {
    return 'personal';
  }
}

export function setStoredBudgetMode(mode: BudgetScope): void {
  try {
    localStorage.setItem(LS_KEYS.BUDGET_MODE, mode);
  } catch {}
}

export function getStoredTheme(): ThemeType {
  try {
    const val = localStorage.getItem(LS_KEYS.THEME);
    if (val === 'light' || val === 'dark') return val;
    return 'light';
  } catch {
    return 'light';
  }
}

export function setStoredTheme(theme: ThemeType): void {
  try {
    localStorage.setItem(LS_KEYS.THEME, theme);
  } catch {}
}


export function getStoredFilters(): TransactionFilters {
  try {
    const raw = localStorage.getItem(LS_KEYS.LAST_FILTERS);
    if (!raw) return DEFAULT_FILTERS;
    return { ...DEFAULT_FILTERS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_FILTERS;
  }
}

export function setStoredFilters(filters: TransactionFilters): void {
  try {
    localStorage.setItem(LS_KEYS.LAST_FILTERS, JSON.stringify(filters));
  } catch {}
}

export function clearAllStoredData(): void {
  try {
    Object.values(LS_KEYS).forEach((key) => localStorage.removeItem(key));
  } catch {}
}

export function loadAppSettings(): AppSettings {
  return {
    userId: getStoredUserId(),
    budgetMode: getStoredBudgetMode(),
    theme: getStoredTheme(),
    lastFilters: getStoredFilters(),
  };
}
