import axiosClient from './axiosClient';
import type { BankAccount, Building } from '../types';

export interface BuildingInput {
  name: string;
  address: string;
  elecPrice: number;
  waterPrice: number;
  serviceFee: number;
  elecTiers: { upTo: number; price: number }[];
  bank: BankAccount | null; // null = khong dung thanh toan QR
}

// nha tro hien o trang dang ky (khong can dang nhap)
export interface PublicBuilding {
  _id: string;
  name: string;
  address: string;
}

const buildingApi = {
  getPublic: () => axiosClient.get<PublicBuilding[], PublicBuilding[]>('/buildings/public'),
  getAll: () => axiosClient.get<Building[], Building[]>('/buildings'),
  create: (data: BuildingInput) => axiosClient.post<Building, Building>('/buildings', data),
  update: (id: string, data: BuildingInput) => axiosClient.put<Building, Building>(`/buildings/${id}`, data),
  remove: (id: string) => axiosClient.delete<{ message: string }, { message: string }>(`/buildings/${id}`),
};

export default buildingApi;
