import axiosClient from './axiosClient';

const authApi = {
  login: (data) => axiosClient.post('/auth/login', data),
  register: (data) => axiosClient.post('/auth/register', data),
  getMe: () => axiosClient.get('/auth/me'),
  updateMe: (data) => axiosClient.patch('/auth/me', data),
  changePassword: (data) => axiosClient.patch('/auth/me/password', data),
};

export default authApi;
