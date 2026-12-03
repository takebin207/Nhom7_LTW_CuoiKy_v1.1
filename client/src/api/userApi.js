import axiosClient from './axiosClient';

const userApi = {
  getAll: (params) => axiosClient.get('/users', { params }),
  getById: (id) => axiosClient.get(`/users/${id}`),
  create: (data) => axiosClient.post('/users', data),
  update: (id, data) => axiosClient.patch(`/users/${id}`, data),
  lock: (id) => axiosClient.delete(`/users/${id}`),
};

export default userApi;
