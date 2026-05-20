import { describe, it, expect, vi } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import authReducer from '@/app/store/slices/authSlice';
import transactionsReducer from '@/app/store/slices/transactionsSlice';
import categoriesReducer from '@/app/store/slices/categoriesSlice';
import goalsReducer from '@/app/store/slices/goalsSlice';
import uiReducer from '@/app/store/slices/uiSlice';
import { LoginPage } from '@/features/auth/LoginPage';
import { TransactionsPage } from '@/features/transactions/TransactionsPage';

// Мок всех API-запросов — json-server не запущен в тестах
vi.mock('@/api', () => ({
  usersApi: {
    getAll: vi.fn().mockResolvedValue([
      { id: 'u1', name: 'Алексей Мельников', role: 'owner', color: '#3B82F6', initials: 'АМ' },
      { id: 'u2', name: 'Мария Мельникова', role: 'member', color: '#8B5CF6', initials: 'ММ' },
    ]),
  },
  transactionsApi: { getAll: vi.fn().mockResolvedValue([]) },
  categoriesApi: { getAll: vi.fn().mockResolvedValue([]) },
  goalsApi: { getAll: vi.fn().mockResolvedValue([]) },
  ApiError: class ApiError extends Error {},
}));

function createStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      transactions: transactionsReducer,
      categories: categoriesReducer,
      goals: goalsReducer,
      ui: uiReducer,
    },
  });
}

async function renderWith(ui: React.ReactNode, store = createStore()) {
  await act(async () => {
    render(
      <Provider store={store}>
        <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          {ui}
        </MemoryRouter>
      </Provider>
    );
  });
}

// --- LoginPage ---

describe('LoginPage', () => {
  it('отображает название приложения', async () => {
    await renderWith(<LoginPage />);
    expect(screen.getByText('Казна')).toBeInTheDocument();
  });

  it('отображает дисклеймер демо-режима', async () => {
    await renderWith(<LoginPage />);
    expect(screen.getByText('Учебный демо-режим')).toBeInTheDocument();
  });

  it('подсказывает выбрать демо-профиль', async () => {
    await renderWith(<LoginPage />);
    expect(screen.getByText('Выберите демо-профиль:')).toBeInTheDocument();
  });

  it('отображает пользователей после загрузки из API', async () => {
    await renderWith(<LoginPage />);
    expect(screen.getByText('Алексей Мельников')).toBeInTheDocument();
    expect(screen.getByText('Мария Мельникова')).toBeInTheDocument();
  });

  it('каждый пользователь — кнопка', async () => {
    await renderWith(<LoginPage />);
    const buttons = screen.getAllByRole('button');
    expect(buttons.length).toBeGreaterThanOrEqual(2);
  });
});

// --- TransactionsPage (пустой список — начальное состояние store) ---
// Рендерим страницу напрямую, без AppLayout — fetchTransactions не вызывается,
// items остаётся [], loading = false, поэтому EmptyState отображается.

describe('TransactionsPage — пустой список', () => {
  it('отображает заголовок "Транзакции"', async () => {
    await renderWith(<TransactionsPage />);
    expect(screen.getByText('Транзакции')).toBeInTheDocument();
  });

  it('отображает EmptyState при отсутствии транзакций', async () => {
    await renderWith(<TransactionsPage />);
    expect(screen.getByText('Операции не найдены')).toBeInTheDocument();
  });

  it('предлагает добавить первую транзакцию', async () => {
    await renderWith(<TransactionsPage />);
    expect(screen.getByText('Добавьте первую транзакцию')).toBeInTheDocument();
  });

  it('отображает кнопку "+ Добавить"', async () => {
    await renderWith(<TransactionsPage />);
    expect(screen.getByText('+ Добавить')).toBeInTheDocument();
  });
});
