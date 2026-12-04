import axiosClient from './axiosClient';
import type { Contact, Paged } from '../types';

const contactApi = {
  create: (data: { room: string; name: string; phone: string; message: string }) =>
    axiosClient.post<Contact, Contact>('/contacts', data),
  getAll: (params: { status?: string; page?: number; limit?: number }) =>
    axiosClient.get<Paged<Contact>, Paged<Contact>>('/contacts', { params }),
  markDone: (id: string) => axiosClient.patch<Contact, Contact>(`/contacts/${id}`),
};

export default contactApi;
