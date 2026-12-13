import axiosClient from './axiosClient';
import type { Paged, User } from '../types';

export interface UserQuery {
  q?: string;
  status?: string;
  page?: number;
  limit?: number;
}

export interface TenantData {
  name?: string;
  email?: string;
  password?: string;
  phone?: string;
  idCard?: string;
  isActive?: boolean;
}

const userApi = {
  getAll: (params: UserQuery) => axiosClient.get<Paged<User>, Paged<User>>('/users', { params }),
  getById: (id: string) => axiosClient.get<User, User>(`/users/${id}`),
  create: (data: TenantData) => axiosClient.post<User, User>('/users', data),
  update: (id: string, data: TenantData) => axiosClient.patch<User, User>(`/users/${id}`, data),
  approve: (id: string) => axiosClient.patch<User, User>(`/users/${id}/approve`),
  reject: (id: string) => axiosClient.delete<{ message: string }, { message: string }>(`/users/${id}/reject`),
  lock: (id: string) => axiosClient.delete<{ message: string; user: User }, { message: string; user: User }>(`/users/${id}`),
};

export default userApi;
