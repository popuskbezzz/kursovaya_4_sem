import { apiClient } from './client';
import type { Category } from '@/types';

export const categoriesApi = {
  getAll: (): Promise<Category[]> => apiClient.get<Category[]>('/categories'),

  create: (data: Omit<Category, 'id'>): Promise<Category> =>
    apiClient.post<Category>('/categories', {
      ...data,
      id: crypto.randomUUID(),
    }),

  update: (id: string, data: Partial<Category>): Promise<Category> =>
    apiClient.patch<Category>(`/categories/${id}`, data),

  delete: (id: string): Promise<void> =>
    apiClient.delete<void>(`/categories/${id}`),
};
