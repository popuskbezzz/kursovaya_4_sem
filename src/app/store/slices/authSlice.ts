import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { User, BudgetScope } from '@/types';
import { usersApi } from '@/api';
import {
  getStoredUserId,
  getStoredBudgetMode,
  setStoredUserId,
  setStoredBudgetMode,
} from '@/utils/localStorage';

interface AuthState {
  users: User[];
  currentUser: User | null;
  budgetMode: BudgetScope;
  loading: boolean;
  error: string | null;
}

const initialState: AuthState = {
  users: [],
  currentUser: null,
  budgetMode: getStoredBudgetMode(),
  loading: false,
  error: null,
};

export const fetchUsers = createAsyncThunk('auth/fetchUsers', async (_, { rejectWithValue }) => {
  try {
    return await usersApi.getAll();
  } catch (err) {
    return rejectWithValue(err instanceof Error ? err.message : 'Ошибка загрузки пользователей');
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    loginUser(state, action: PayloadAction<User>) {
      state.currentUser = action.payload;
      setStoredUserId(action.payload.id);
    },
    logoutUser(state) {
      state.currentUser = null;
      setStoredUserId(null);
    },
    setBudgetMode(state, action: PayloadAction<BudgetScope>) {
      state.budgetMode = action.payload;
      setStoredBudgetMode(action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUsers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUsers.fulfilled, (state, action) => {
        state.loading = false;
        state.users = action.payload;
        // Восстанавливаем сессию после загрузки пользователей
        const userId = getStoredUserId();
        if (userId) {
          state.currentUser = action.payload.find((u) => u.id === userId) ?? null;
        }
      })
      .addCase(fetchUsers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { loginUser, logoutUser, setBudgetMode } = authSlice.actions;
export default authSlice.reducer;
