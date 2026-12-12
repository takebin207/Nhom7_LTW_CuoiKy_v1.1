import axiosClient from './axiosClient';
import type { Paged, RepairRequest, RepairStatus } from '../types';

export interface RepairQuery {
  status?: string;
  page?: number;
  limit?: number;
}

const repairApi = {
  getAll: (params: RepairQuery = {}) =>
    axiosClient.get<Paged<RepairRequest>, Paged<RepairRequest>>('/repair-requests', { params }),

  create: (formData: FormData) =>
    axiosClient.post<RepairRequest, RepairRequest>('/repair-requests', formData),

  updateStatus: (id: string, data: { status: RepairStatus; note?: string }) =>
    axiosClient.patch<RepairRequest, RepairRequest>(`/repair-requests/${id}/status`, data),
};

export default repairApi;
