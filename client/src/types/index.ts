// Kieu du lieu dung chung, moi thanh vien them kieu cua minh vao day (Room, Contract, Invoice...)

export type Role = 'owner' | 'tenant';

export interface User {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  idCard?: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  totalPages: number;
}

// loi tung truong cua form: { email: 'Email khong hop le' }
export type FormErrors = Record<string, string>;

// axiosClient reject voi dang nay
export interface ApiError {
  status?: number;
  message: string;
  errors?: FormErrors;
}
