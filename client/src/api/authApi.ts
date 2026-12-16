import axiosClient from './axiosClient';
import type { User } from '../types';

export interface AuthResponse {
  token: string;
  user: User;
}

export interface RegisterResponse {
  message: string;
  user: User;
}

export interface RegisterData {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: 'tenant' | 'owner';
  building?: string; // nguoi thue chon nha tro muon vao
}

const authApi = {
  login: (data: { email: string; password: string }) => axiosClient.post<AuthResponse, AuthResponse>('/auth/login', data),
  register: (data: RegisterData) => axiosClient.post<RegisterResponse, RegisterResponse>('/auth/register', data),
  getMe: () => axiosClient.get<User, User>('/auth/me'),
  updateMe: (data: { name: string; phone: string }) => axiosClient.patch<User, User>('/auth/me', data),
  changePassword: (data: { oldPassword: string; newPassword: string }) =>
    axiosClient.patch<{ message: string }, { message: string }>('/auth/me/password', data),
};

export default authApi;
