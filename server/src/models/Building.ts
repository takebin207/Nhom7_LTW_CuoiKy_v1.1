import { Schema, model, type HydratedDocument, type Model, type Types } from 'mongoose';

export interface ElecTier {
  upTo: number;
  price: number;
}

// Tai khoan nhan tien cua chu tro, dung de tao ma VietQR tren hoa don
export interface BankAccount {
  bin: string; // ma ngan hang NAPAS 6 so, vd 970436 (Vietcombank)
  accountNo: string;
  accountName: string;
}

export interface IBuilding {
  name: string;
  address: string;
  owner: Types.ObjectId;
  elecPrice: number;
  waterPrice: number;
  serviceFee: number;
  elecTiers: ElecTier[];
  bank?: BankAccount | null;
}

export type BuildingDoc = HydratedDocument<IBuilding>;

const tierSchema = new Schema<ElecTier>(
  {
    upTo: { type: Number, required: true, min: 0 },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const bankSchema = new Schema<BankAccount>(
  {
    bin: { type: String, required: true, match: [/^\d{6}$/, 'Mã ngân hàng không hợp lệ'] },
    accountNo: { type: String, required: true, trim: true, match: [/^\d{6,19}$/, 'Số tài khoản chỉ gồm 6–19 chữ số'] },
    accountName: { type: String, required: true, trim: true, uppercase: true, maxlength: 50 },
  },
  { _id: false }
);

const buildingSchema = new Schema<IBuilding>(
  {
    name: { type: String, required: [true, 'Vui lòng nhập tên dãy trọ'], trim: true },
    address: { type: String, required: [true, 'Vui lòng nhập địa chỉ'], trim: true },
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    elecPrice: { type: Number, required: true, min: 0, default: 3500 },
    waterPrice: { type: Number, required: true, min: 0, default: 100000 },
    serviceFee: { type: Number, required: true, min: 0, default: 0 },
    elecTiers: { type: [tierSchema], default: [] },
    bank: { type: bankSchema, default: null },
  },
  { timestamps: true }
);

export default model<IBuilding, Model<IBuilding>>('Building', buildingSchema);
