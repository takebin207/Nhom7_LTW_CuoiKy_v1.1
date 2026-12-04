import axiosClient from './axiosClient';
import type { Building } from '../types';

export interface BuildingInput {
  name: string;
  address: string;
  elecPrice: number;
  waterPrice: number;
  serviceFee: number;
  elecTiers: { upTo: number; price: number }[];
}

const buildingApi = {
  getAll: () => axiosClient.get<Building[], Building[]>('/buildings'),
  create: (data: BuildingInput) => axiosClient.post<Building, Building>('/buildings', data),
  update: (id: string, data: BuildingInput) => axiosClient.put<Building, Building>(`/buildings/${id}`, data),
  remove: (id: string) => axiosClient.delete<{ message: string }, { message: string }>(`/buildings/${id}`),
};

export default buildingApi;
