import { apiClient } from './client';
import type { Goal } from '@/types';

export const goalsApi = {
  getAll: (): Promise<Goal[]> => apiClient.get<Goal[]>('/goals'),

  create: (data: Omit<Goal, 'id'>): Promise<Goal> =>
    apiClient.post<Goal>('/goals', {
      ...data,
      id: crypto.randomUUID(),
    }),

  update: (id: string, data: Partial<Goal>): Promise<Goal> =>
    apiClient.patch<Goal>(`/goals/${id}`, data),

  delete: (id: string): Promise<void> =>
    apiClient.delete<void>(`/goals/${id}`),
};
