// Kieu du lieu dung chung, moi thanh vien them kieu cua minh vao day (Room, Contract, Invoice...)

export type Role = 'owner' | 'landlord' | 'tenant';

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

export interface ElecTier {
  upTo: number;
  price: number;
}

export interface Building {
  _id: string;
  name: string;
  address: string;
  owner: string;
  elecPrice: number;
  waterPrice: number;
  serviceFee: number;
  elecTiers: ElecTier[];
  createdAt?: string;
  updatedAt?: string;
}

export type RoomStatus = 'empty' | 'rented' | 'repairing';

export interface Room {
  _id: string;
  building: Building;
  code: string;
  price: number;
  area: number;
  floor: number;
  maxPeople: number;
  status: RoomStatus;
  description: string;
  images: string[];
  createdAt?: string;
  updatedAt?: string;
}

export type ContactStatus = 'new' | 'done';

export interface Contact {
  _id: string;
  room: Room;
  name: string;
  phone: string;
  message: string;
  status: ContactStatus;
  createdAt: string;
  updatedAt: string;
}

export type ContractStatus = 'active' | 'ended';

export interface Contract {
  _id: string;
  room: Room;
  tenant: User;
  startDate: string;
  endDate: string;
  rentPrice: number;
  deposit: number;
  status: ContractStatus;
  endedAt?: string;
  note: string;
  createdAt: string;
  updatedAt: string;
}

// --- TV4: Chi so dien nuoc & Yeu cau sua chua ---

export interface ReadingRoomInfo {
  _id: string;
  code: string;
  building?: {
    _id: string;
    name: string;
  };
}

export interface ReadingRowApi {
  room: ReadingRoomInfo;
  month: string;
  elecOld: number;
  elecNew: number | null;
  waterOld: number;
  waterNew: number | null;
  hasInvoice?: boolean;
  saved?: boolean;
}

export interface ReadingCellError {
  room: string;
  field: string;
  message: string;
}

export type RepairStatus = 'new' | 'processing' | 'done';

export interface RepairHistoryItem {
  status: RepairStatus;
  note: string;
  at: string;
}

export interface RepairRequest {
  _id: string;
  room: Room;
  tenant: User;
  title: string;
  description: string;
  images: string[];
  status: RepairStatus;
  history: RepairHistoryItem[];
  createdAt: string;
  updatedAt: string;
}
