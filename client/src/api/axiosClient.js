import axios from 'axios';

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

axiosClient.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const status = err.response?.status;
    // token het han -> bao cho AuthContext dang xuat
    if (status === 401 && localStorage.getItem('token')) {
      window.dispatchEvent(new Event('auth:logout'));
    }
    const data = err.response?.data || {};
    return Promise.reject({
      status,
      message: data.message || 'Không kết nối được máy chủ',
      errors: data.errors,
    });
  }
);

export default axiosClient;
