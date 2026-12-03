import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type ToastType = 'success' | 'error';

export interface Toast {
  id: number;
  message: string;
  type: ToastType;
}

let nextId = 1;

const toastSlice = createSlice({
  name: 'toast',
  initialState: [] as Toast[],
  reducers: {
    addToast: {
      reducer: (state, action: PayloadAction<Toast>) => [...state, action.payload],
      prepare: (message: string, type: ToastType = 'success') => ({ payload: { id: nextId++, message, type } }),
    },
    removeToast: (state, action: PayloadAction<number>) => state.filter((t) => t.id !== action.payload),
  },
});

export const { addToast, removeToast } = toastSlice.actions;
export default toastSlice.reducer;
