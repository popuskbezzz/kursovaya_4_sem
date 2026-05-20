import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type { Goal } from '@/types';
import { goalsApi } from '@/api';

interface GoalsState {
  items: Goal[];
  loading: boolean;
  error: string | null;
}

const initialState: GoalsState = {
  items: [],
  loading: false,
  error: null,
};

export const fetchGoals = createAsyncThunk('goals/fetchAll', async (_, { rejectWithValue }) => {
  try {
    return await goalsApi.getAll();
  } catch (err) {
    return rejectWithValue(err instanceof Error ? err.message : 'Ошибка загрузки целей');
  }
});

export const createGoal = createAsyncThunk(
  'goals/create',
  async (data: Omit<Goal, 'id'>, { rejectWithValue }) => {
    try {
      return await goalsApi.create(data);
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : 'Ошибка создания цели');
    }
  }
);

export const updateGoal = createAsyncThunk(
  'goals/update',
  async ({ id, data }: { id: string; data: Partial<Goal> }, { rejectWithValue }) => {
    try {
      return await goalsApi.update(id, data);
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : 'Ошибка обновления цели');
    }
  }
);

export const deleteGoal = createAsyncThunk(
  'goals/delete',
  async (id: string, { rejectWithValue }) => {
    try {
      await goalsApi.delete(id);
      return id;
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : 'Ошибка удаления цели');
    }
  }
);

const goalsSlice = createSlice({
  name: 'goals',
  initialState,
  reducers: {
    clearError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchGoals.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchGoals.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchGoals.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(createGoal.fulfilled, (state, action) => {
        state.items.push(action.payload);
      })
      .addCase(createGoal.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      .addCase(updateGoal.fulfilled, (state, action) => {
        const idx = state.items.findIndex((g) => g.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(updateGoal.rejected, (state, action) => {
        state.error = action.payload as string;
      })
      .addCase(deleteGoal.fulfilled, (state, action) => {
        state.items = state.items.filter((g) => g.id !== action.payload);
      })
      .addCase(deleteGoal.rejected, (state, action) => {
        state.error = action.payload as string;
      });
  },
});

export const { clearError: clearGoalsError } = goalsSlice.actions;
export default goalsSlice.reducer;
