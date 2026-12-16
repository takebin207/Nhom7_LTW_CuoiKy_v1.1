import axiosClient from './axiosClient';
import type { Paged, User } from '../types';
import type { UserQuery } from './userApi';

// chu tro kem so day tro, so nguoi thue (de admin biet ai dang dung)
export interface OwnerAccount extends User {
  buildingCount: number;
  tenantCount: number;
}

const adminApi = {
  getOwners: (params: UserQuery) => axiosClient.get<Paged<OwnerAccount>, Paged<OwnerAccount>>('/admin/owners', { params }),
  approve: (id: string) => axiosClient.patch<User, User>(`/admin/owners/${id}/approve`),
  reject: (id: string) => axiosClient.delete<{ message: string }, { message: string }>(`/admin/owners/${id}/reject`),
  setActive: (id: string, isActive: boolean) => axiosClient.patch<User, User>(`/admin/owners/${id}/active`, { isActive }),
};

export default adminApi;
