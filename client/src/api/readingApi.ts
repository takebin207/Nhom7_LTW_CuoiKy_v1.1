import axiosClient from './axiosClient';
import type { ReadingRowApi } from '../types';

export interface ReadingBulkItem {
  room: string;
  elecOld: number;
  elecNew: number;
  waterOld: number;
  waterNew: number;
}

export interface BulkSaveReadingResponse {
  message: string;
  count: number;
}

const readingApi = {
  getByMonth: (params: { month: string; building?: string }) =>
    axiosClient.get<ReadingRowApi[], ReadingRowApi[]>('/readings', { params }),

  bulkSave: (data: { month: string; items: ReadingBulkItem[] }) =>
    axiosClient.post<BulkSaveReadingResponse, BulkSaveReadingResponse>('/readings/bulk', data),
};

export default readingApi;
