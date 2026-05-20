import { apiClient } from './client';
import type { Transaction } from '@/types';

export const transactionsApi = {
  getAll: (): Promise<Transaction[]> =>
    apiClient.get<Transaction[]>('/transactions?_sort=date&_order=desc'),

  getById: (id: string): Promise<Transaction> =>
    apiClient.get<Transaction>(`/transactions/${id}`),

  create: (data: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>): Promise<Transaction> => {
    const now = new Date().toISOString();
    return apiClient.post<Transaction>('/transactions', {
      ...data,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
    });
  },

  update: (id: string, data: Partial<Transaction>): Promise<Transaction> => {
    const now = new Date().toISOString();
    return apiClient.patch<Transaction>(`/transactions/${id}`, {
      ...data,
      updatedAt: now,
    });
  },

  delete: (id: string): Promise<void> =>
    apiClient.delete<void>(`/transactions/${id}`),
};
