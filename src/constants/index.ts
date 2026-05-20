export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export const CATEGORY_COLORS = [
  '#FF6B6B', '#FF8E53', '#FFC857', '#2EC4B6',
  '#3BB273', '#4ECDC4', '#45B7D1', '#96CEB4',
  '#DDA0DD', '#98D8C8', '#F7DC6F', '#82E0AA',
];

// Общий список иконок для форм категорий и транзакций
export const CATEGORY_ICONS: string[] = [
  '🛒','🚗','💡','☕','🎬','👗','💊','📚','📱','🏃',
  '🏠','📦','💼','💻','🏘️','💳','💰','🎵','✈️','🍕',
  '🎁','⚽','📷','🌿','🏖️','🔨','🎯','🐶','🚀','💎',
];

export const MONTHS_RU = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
];

export const MONTHS_SHORT_RU = [
  'Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн',
  'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек',
];

export const BUDGET_SCOPE_LABELS: Record<string, string> = {
  personal: 'Личный бюджет',
  family: 'Семейный бюджет',
  both: 'Общий',
  all: 'Все',
};

export const TRANSACTION_TYPE_LABELS: Record<string, string> = {
  income: 'Доход',
  expense: 'Расход',
  all: 'Все',
};
