import axiosClient from './axiosClient';
import type { OverviewStats, RevenueItem, DebtorItem } from '../types';

export const statsApi = {
  getOverview: () => axiosClient.get<OverviewStats, OverviewStats>('/stats/overview'),
  getRevenue: (year: string) =>
    axiosClient.get<{ year: string; items: RevenueItem[] }, { year: string; items: RevenueItem[] }>(
      `/stats/revenue?year=${year}`
    ),
  getDebtors: () =>
    axiosClient.get<{ items: DebtorItem[]; total: number }, { items: DebtorItem[]; total: number }>(
      '/stats/debtors'
    ),
  remindDebtor: (invoiceId: string) =>
    axiosClient.post<{ message: string; previewUrl?: string }, { message: string; previewUrl?: string }>(
      '/stats/debtors/remind',
      { invoiceId }
    ),
};