import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { ReadingCellError, ReadingRoomInfo } from '../types';

export type ReadingField = 'elecOld' | 'elecNew' | 'waterOld' | 'waterNew';

export interface ReadingRowItem {
  room: ReadingRoomInfo;
  month: string;
  elecOld: string;
  elecNew: string;
  waterOld: string;
  waterNew: string;
  hasInvoice: boolean;
  saved: boolean;
}

interface ReadingState {
  rows: ReadingRowItem[];
  rowErrors: Record<string, Record<string, string>>;
}

const initialState: ReadingState = {
  rows: [],
  rowErrors: {},
};

// Ham kiem tra 1 dong chi so (requireFilled = true khi bam Luu tat ca)
export const validateReadingRow = (row: ReadingRowItem, requireFilled = false): Record<string, string> => {
  const errors: Record<string, string> = {};
  const fields: ReadingField[] = ['elecOld', 'elecNew', 'waterOld', 'waterNew'];

  for (const field of fields) {
    const val = row[field].trim();
    if (val === '') {
      if (requireFilled) errors[field] = 'Vui lòng nhập số';
      continue;
    }
    const num = Number(val);
    if (Number.isNaN(num) || num < 0) {
      errors[field] = 'Chỉ số phải >= 0';
    }
  }

  if (!errors.elecOld && !errors.elecNew && row.elecOld !== '' && row.elecNew !== '') {
    if (Number(row.elecNew) < Number(row.elecOld)) {
      errors.elecNew = 'Điện mới phải >= điện cũ';
    }
  }

  if (!errors.waterOld && !errors.waterNew && row.waterOld !== '' && row.waterNew !== '') {
    if (Number(row.waterNew) < Number(row.waterOld)) {
      errors.waterNew = 'Nước mới phải >= nước cũ';
    }
  }

  return errors;
};

const readingSlice = createSlice({
  name: 'reading',
  initialState,
  reducers: {
    setRows: (state, action: PayloadAction<ReadingRowItem[]>) => {
      state.rows = action.payload;
      state.rowErrors = {};
    },

    updateCell: (
      state,
      action: PayloadAction<{ roomId: string; field: ReadingField; value: string }>
    ) => {
      const { roomId, field, value } = action.payload;
      const row = state.rows.find((item) => item.room._id === roomId);
      if (!row || row.hasInvoice) return;

      row[field] = value;

      // Validate ngay khi nguoi dung go
      const errs = validateReadingRow(row, false);
      if (Object.keys(errs).length > 0) {
        state.rowErrors[roomId] = errs;
      } else {
        delete state.rowErrors[roomId];
      }
    },

    setRowErrors: (state, action: PayloadAction<ReadingCellError[]>) => {
      const grouped: Record<string, Record<string, string>> = {};
      for (const err of action.payload) {
        if (!grouped[err.room]) grouped[err.room] = {};
        grouped[err.room][err.field] = err.message;
      }
      state.rowErrors = grouped;
    },
  },
});

export const { setRows, updateCell, setRowErrors } = readingSlice.actions;
export default readingSlice.reducer;
