import axiosClient from './axiosClient';
import type { Paged, Room } from '../types';

export interface RoomFilters {
  building?: string;
  status?: string;
  minPrice?: number;
  maxPrice?: number;
  minArea?: number;
  maxArea?: number;
  page?: number;
  limit?: number;
}

export interface RoomInput {
  building: string;
  code: string;
  price: number;
  area: number;
  floor: number;
  maxPeople: number;
  description: string;
  images: string[];
  status?: Room['status'];
}

const roomApi = {
  getAll: (params: RoomFilters = {}) => axiosClient.get<Paged<Room>, Paged<Room>>('/rooms', { params }),
  getById: (id: string) => axiosClient.get<Room, Room>(`/rooms/${id}`),
  create: (data: RoomInput) => axiosClient.post<Room, Room>('/rooms', data),
  update: (id: string, data: Partial<RoomInput>) => axiosClient.put<Room, Room>(`/rooms/${id}`, data),
  remove: (id: string) => axiosClient.delete<{ message: string }, { message: string }>(`/rooms/${id}`),
};

export default roomApi;
