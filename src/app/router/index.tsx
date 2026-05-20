import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { ProtectedRoute } from '@/features/auth/ProtectedRoute';
import { LoginPage } from '@/features/auth/LoginPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { TransactionsPage } from '@/features/transactions/TransactionsPage';
import { TransactionFormPage } from '@/features/transactions/TransactionFormPage';
import { CategoriesPage } from '@/features/categories/CategoriesPage';
import { AnalyticsPage } from '@/features/analytics/AnalyticsPage';
import { GoalsPage } from '@/features/goals/GoalsPage';
import { SettingsPage } from '@/features/settings/SettingsPage';

export const router = createBrowserRouter(
  [
    {
      path: '/login',
      element: <LoginPage />,
    },
    {
      path: '/',
      element: (
        <ProtectedRoute>
          <AppLayout />
        </ProtectedRoute>
      ),
      children: [
        { index: true, element: <Navigate to="/dashboard" replace /> },
        { path: 'dashboard', element: <DashboardPage /> },
        { path: 'transactions', element: <TransactionsPage /> },
        { path: 'transactions/new', element: <TransactionFormPage /> },
        { path: 'transactions/:id/edit', element: <TransactionFormPage /> },
        { path: 'categories', element: <CategoriesPage /> },
        { path: 'analytics', element: <AnalyticsPage /> },
        { path: 'goals', element: <GoalsPage /> },
        { path: 'settings', element: <SettingsPage /> },
      ],
    },
    {
      path: '*',
      element: <Navigate to="/dashboard" replace />,
    },
  ],
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  { future: { v7_startTransition: true } } as any
);
