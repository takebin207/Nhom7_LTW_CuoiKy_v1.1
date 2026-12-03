import { configureStore } from '@reduxjs/toolkit';
import toastReducer from './toastSlice';

const store = configureStore({
  reducer: {
    toast: toastReducer,
    // reading: readingReducer,   // TV4
    // invoice: invoiceReducer,   // TV5
  },
});

export default store;
