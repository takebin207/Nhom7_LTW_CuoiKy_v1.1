import { configureStore } from '@reduxjs/toolkit';
import toastReducer from './toastSlice';
import readingReducer from './readingSlice';
import invoiceReducer from './invoiceSlice';

const store = configureStore({
  reducer: {
    toast: toastReducer,
    reading: readingReducer,
    invoice: invoiceReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export default store;
