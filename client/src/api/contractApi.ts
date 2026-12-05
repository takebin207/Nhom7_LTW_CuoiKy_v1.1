import axiosClient from './axiosClient';
import type { Contract, Paged } from '../types';

export interface ContractQuery {
  status?: string;
  building?: string;
  q?: string;
  page?: number;
  limit?: number;
}

export interface ContractInput {
  room: string;
  tenant: string;
  startDate: string;
  endDate: string;
  rentPrice?: number;
  deposit?: number;
  note?: string;
}

const contractApi = {
  getAll: (params: ContractQuery = {}) =>
    axiosClient.get<Paged<Contract>, Paged<Contract>>('/contracts', { params }),
  getMy: () => axiosClient.get<Contract | null, Contract | null>('/contracts/me'),
  create: (data: ContractInput) => axiosClient.post<Contract, Contract>('/contracts', data),
  end: (id: string) => axiosClient.patch<Contract, Contract>(`/contracts/${id}/end`),
};

export default contractApi;
