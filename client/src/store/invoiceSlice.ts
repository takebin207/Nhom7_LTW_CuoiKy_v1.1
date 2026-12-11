import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import invoiceApi, { type GenerateInvoicesInput, type InvoiceQuery } from '../api/invoiceApi';
import type { ApiError, GenerateInvoicesResult, Invoice, Paged } from '../types';

interface InvoiceState {
  items: Invoice[];
  total: number;
  page: number;
  totalPages: number;
  loading: boolean;
  error: ApiError | null;
  payingId: string | null;
  generating: boolean;
}

const initialState: InvoiceState = {
  items: [],
  total: 0,
  page: 1,
  totalPages: 1,
  loading: false,
  error: null,
  payingId: null,
  generating: false,
};

export const fetchInvoices = createAsyncThunk<Paged<Invoice>, InvoiceQuery | undefined, { rejectValue: ApiError }>(
  'invoice/fetchAll',
  async (params, { rejectWithValue }) => {
    try {
      return await invoiceApi.getAll(params || {});
    } catch (err) {
      return rejectWithValue(err as ApiError);
    }
  }
);

export const payInvoice = createAsyncThunk<Invoice, string, { rejectValue: ApiError }>(
  'invoice/pay',
  async (id, { rejectWithValue }) => {
    try {
      return await invoiceApi.markPaid(id);
    } catch (err) {
      return rejectWithValue(err as ApiError);
    }
  }
);

export const generateInvoicesThunk = createAsyncThunk<
  GenerateInvoicesResult,
  GenerateInvoicesInput,
  { rejectValue: ApiError }
>('invoice/generate', async (payload, { rejectWithValue }) => {
  try {
    return await invoiceApi.generate(payload);
  } catch (err) {
    return rejectWithValue(err as ApiError);
  }
});

const invoiceSlice = createSlice({
  name: 'invoice',
  initialState,
  reducers: {
    clearInvoiceError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchInvoices.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchInvoices.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.total = action.payload.total;
        state.page = action.payload.page;
        state.totalPages = action.payload.totalPages;
      })
      .addCase(fetchInvoices.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || { message: 'Không thể tải danh sách hóa đơn' };
      })
      .addCase(payInvoice.pending, (state, action) => {
        state.payingId = action.meta.arg;
      })
      .addCase(payInvoice.fulfilled, (state, action) => {
        state.payingId = null;
        state.items = state.items.map((item) =>
          item._id === action.payload._id ? action.payload : item
        );
      })
      .addCase(payInvoice.rejected, (state) => {
        state.payingId = null;
      })
      .addCase(generateInvoicesThunk.pending, (state) => {
        state.generating = true;
      })
      .addCase(generateInvoicesThunk.fulfilled, (state) => {
        state.generating = false;
      })
      .addCase(generateInvoicesThunk.rejected, (state) => {
        state.generating = false;
      });
  },
});

export const { clearInvoiceError } = invoiceSlice.actions;
export default invoiceSlice.reducer;
