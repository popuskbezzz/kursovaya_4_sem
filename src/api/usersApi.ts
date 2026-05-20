import { apiClient } from './client';
import type { User } from '@/types';

export const usersApi = {
  getAll: (): Promise<User[]> => apiClient.get<User[]>('/users'),
};
