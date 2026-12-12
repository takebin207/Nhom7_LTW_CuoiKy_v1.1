import { Schema, model, type HydratedDocument, type Model, type Types } from 'mongoose';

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

export interface IInvoice {
  room: Types.ObjectId;
  contract: Types.ObjectId;
  tenant: Types.ObjectId;
  month: string; // YYYY-MM
  rent: number;
  elec: InvoiceElecCharge;
  water: InvoiceWaterCharge;
  serviceFee: number;
  total: number;
  status: InvoiceStatus;
  paidAt?: Date;
}

export type InvoiceDoc = HydratedDocument<IInvoice>;

const elecTierBreakdownSchema = new Schema<InvoiceElecTierBreakdown>(
  {
    from: { type: Number, required: true, min: 0 },
    to: { type: Number, default: null },
    used: { type: Number, required: true, min: 0 },
    price: { type: Number, required: true, min: 0 },
    amount: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const elecChargeSchema = new Schema<InvoiceElecCharge>(
  {
    old: { type: Number, required: true, min: 0 },
    new: { type: Number, required: true, min: 0 },
    used: { type: Number, required: true, min: 0 },
    unitPrice: { type: Number, required: true, min: 0 },
    amount: { type: Number, required: true, min: 0 },
    tiers: { type: [elecTierBreakdownSchema], default: [] },
  },
  { _id: false }
);

const waterChargeSchema = new Schema<InvoiceWaterCharge>(
  {
    old: { type: Number, required: true, min: 0 },
    new: { type: Number, required: true, min: 0 },
    used: { type: Number, required: true, min: 0 },
    unitPrice: { type: Number, required: true, min: 0 },
    amount: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const invoiceSchema = new Schema<IInvoice>(
  {
    room: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
    contract: { type: Schema.Types.ObjectId, ref: 'Contract', required: true },
    tenant: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    month: {
      type: String,
      required: [true, 'Vui lòng chọn tháng hóa đơn'],
      trim: true,
      match: [/^\d{4}-(0[1-9]|1[0-2])$/, 'Tháng phải có định dạng YYYY-MM'],
    },
    rent: { type: Number, required: true, min: 0 },
    elec: { type: elecChargeSchema, required: true },
    water: { type: waterChargeSchema, required: true },
    serviceFee: { type: Number, required: true, min: 0, default: 0 },
    total: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['unpaid', 'paid'], default: 'unpaid' },
    paidAt: { type: Date },
  },
  { timestamps: true }
);

// Moi phong chi co toi da 1 hoa don trong 1 thang
invoiceSchema.index({ room: 1, month: 1 }, { unique: true });
invoiceSchema.index({ tenant: 1, month: -1 });
invoiceSchema.index({ status: 1, month: 1 });

export default model<IInvoice, Model<IInvoice>>('Invoice', invoiceSchema);
