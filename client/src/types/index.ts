// Kieu du lieu dung chung, moi thanh vien them kieu cua minh vao day (Room, Contract, Invoice...)

// admin: quan tri vien, duyet tai khoan chu tro
export type Role = 'admin' | 'owner' | 'landlord' | 'tenant';

export interface User {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  idCard?: string;
  role: Role;
  isActive: boolean;
  isApproved?: boolean; // false = tu dang ky, dang cho duyet (nguoi thue: chu tro duyet, chu tro: admin duyet)
  owner?: string; // nguoi thue thuoc chu tro nao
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

// Tai khoan nhan tien cua day tro (dung de tao ma VietQR tren hoa don)
export interface BankAccount {
  bin: string;
  accountNo: string;
  accountName: string;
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
  bank?: BankAccount | null;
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

export interface OverviewStats {
  totalRooms: number;
  rentedRooms: number;
  emptyRooms: number;
  totalTenants: number;
  repairingRooms?: number;
  pendingRepairs: number;
  totalDebt: number;
  monthlyRevenue?: number;
}

export interface RevenueItem {
  month: string;
  revenue: number;
}

export interface DebtorItem {
  _id: string;
  month: string;
  total: number;
  roomCode: string;
  tenantName: string;
  tenantEmail: string;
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

// --- TV5: Hoa don ---

export type InvoiceStatus = 'unpaid' | 'paid';

export interface InvoiceElecTierBreakdown {
  from: number;
  to: number | null;
  used: number;
  price: number;
  amount: number;
}

export interface InvoiceElecCharge {
  old: number;
  new: number;
  used: number;
  unitPrice: number;
  amount: number;
  tiers: InvoiceElecTierBreakdown[];
}

export interface InvoiceWaterCharge {
  old: number;
  new: number;
  used: number;
  unitPrice: number;
  amount: number;
}

export interface Invoice {
  _id: string;
  room: Room;
  contract: Contract;
  tenant: User;
  month: string;
  rent: number;
  elec: InvoiceElecCharge;
  water: InvoiceWaterCharge;
  serviceFee: number;
  total: number;
  status: InvoiceStatus;
  paidAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GenerateInvoicesResult {
  message: string;
  created: Invoice[];
  skipped: Array<{ roomId: string; roomCode: string; reason: string }>;
  missingReadings: Array<{ roomId: string; roomCode: string }>;
}
