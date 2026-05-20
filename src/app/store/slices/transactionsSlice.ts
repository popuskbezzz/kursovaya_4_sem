import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { Transaction, TransactionFilters } from '@/types';
import { DEFAULT_FILTERS } from '@/types';
import { transactionsApi } from '@/api';
import { getStoredFilters, setStoredFilters } from '@/utils/localStorage';

interface TransactionsState {
  items: Transaction[];
  loading: boolean;
  error: string | null;
  filters: TransactionFilters;
}

const initialState: TransactionsState = {
  items: [],
  loading: false,
  error: null,
  filters: getStoredFilters(),
};

export const fetchTransactions = createAsyncThunk(
  'transactions/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      return await transactionsApi.getAll();
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : 'Ошибка загрузки транзакций');
    }
  }
);

export const createTransaction = createAsyncThunk(
  'transactions/create',
  async (data: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>, { rejectWithValue }) => {
    try {
      return await transactionsApi.create(data);
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : 'Ошибка создания транзакции');
    }
  }
);

export const updateTransaction = createAsyncThunk(
  'transactions/update',
  async ({ id, data }: { id: string; data: Partial<Transaction> }, { rejectWithValue }) => {
    try {
      return await transactionsApi.update(id, data);
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : 'Ошибка обновления транзакции');
    }
  }
);

export const deleteTransaction = createAsyncThunk(
  'transactions/delete',
  async (id: string, { rejectWithValue }) => {
    try {
      await transactionsApi.delete(id);
      return id;
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : 'Ошибка удаления транзакции');
    }
  }
);

const transactionsSlice = createSlice({
  name: 'transactions',
  initialState,
  reducers: {
    setFilters(state, action: PayloadAction<Partial<TransactionFilters>>) {
      state.filters = { ...state.filters, ...action.payload };
      setStoredFilters(state.filters);
    },
    resetFilters(state) {
      state.filters = DEFAULT_FILTERS;
      setStoredFilters(DEFAULT_FILTERS);
    },
    clearError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // fetch
      .addCase(fetchTransactions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTransactions.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchTransactions.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      // create
      .addCase(createTransaction.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
      })
      .addCase(createTransaction.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      // update
      .addCase(updateTransaction.fulfilled, (state, action) => {
        const idx = state.items.findIndex((t) => t.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(updateTransaction.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      // delete
      .addCase(deleteTransaction.fulfilled, (state, action) => {
        state.items = state.items.filter((t) => t.id !== action.payload);
      })
      .addCase(deleteTransaction.rejected, (state, action) => {
        state.error = action.payload as string;
      });
  },
});

export const { setFilters, resetFilters, clearError } = transactionsSlice.actions;
export default transactionsSlice.reducer;
