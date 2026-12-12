import axiosClient from './axiosClient';
import type { GenerateInvoicesResult, Invoice, Paged } from '../types';

export interface InvoiceQuery {
  month?: string;
  status?: string;
  building?: string;
  q?: string;
  page?: number;
  limit?: number;
}

export interface GenerateInvoicesInput {
  month: string;
  building?: string;
  room?: string;
}

const invoiceApi = {
  getAll: (params: InvoiceQuery = {}) =>
    axiosClient.get<Paged<Invoice>, Paged<Invoice>>('/invoices', { params }),
  getById: (id: string) => axiosClient.get<Invoice, Invoice>(`/invoices/${id}`),
  generate: (data: GenerateInvoicesInput) =>
    axiosClient.post<GenerateInvoicesResult, GenerateInvoicesResult>('/invoices/generate', data),
  markPaid: (id: string) => axiosClient.patch<Invoice, Invoice>(`/invoices/${id}/pay`),
};

export default invoiceApi;
