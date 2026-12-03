import axios, { AxiosError } from 'axios';
import type { ApiError } from '../types';

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// interceptor tra ve res.data nen khi goi phai ghi kieu 2 lan: get<T, T>(...)
axiosClient.interceptors.response.use(
  (res) => res.data,
  (err: AxiosError<Partial<ApiError>>) => {
    const status = err.response?.status;
    // token het han -> bao cho AuthContext dang xuat
    if (status === 401 && localStorage.getItem('token')) {
      window.dispatchEvent(new Event('auth:logout'));
    }
    const data = err.response?.data || {};
    const apiError: ApiError = {
      status,
      message: data.message || 'Không kết nối được máy chủ',
      errors: data.errors,
    };
    return Promise.reject(apiError);
  }
);

export default axiosClient;
