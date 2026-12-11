import { configureStore } from '@reduxjs/toolkit';
import toastReducer from './toastSlice';
import readingReducer from './readingSlice';

const store = configureStore({
  reducer: {
    toast: toastReducer,
    reading: readingReducer,
    // invoice: invoiceReducer,   // TV5
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export default store;
