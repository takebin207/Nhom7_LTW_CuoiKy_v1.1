import { Schema, model, type HydratedDocument, type Model, type Types } from 'mongoose';

export type RepairStatus = 'new' | 'processing' | 'done';

export interface RepairHistoryItem {
  status: RepairStatus;
  note: string;
  at: Date;
}

export interface IRepairRequest {
  room: Types.ObjectId;
  tenant: Types.ObjectId;
  title: string;
  description: string;
  images: string[];
  status: RepairStatus;
  history: RepairHistoryItem[];
}

export type RepairRequestDoc = HydratedDocument<IRepairRequest>;

const historySchema = new Schema<RepairHistoryItem>(
  {
    status: { type: String, enum: ['new', 'processing', 'done'], required: true },
    note: { type: String, default: '', trim: true },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const repairRequestSchema = new Schema<IRepairRequest>(
  {
    room: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
    tenant: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: [true, 'Vui lòng nhập tiêu đề'], trim: true },
    description: { type: String, required: [true, 'Vui lòng nhập mô tả sự cố'], trim: true },
    images: { type: [String], default: [] },
    status: { type: String, enum: ['new', 'processing', 'done'], default: 'new' },
    history: { type: [historySchema], default: [] },
  },
  { timestamps: true }
);

repairRequestSchema.index({ tenant: 1, createdAt: -1 });
repairRequestSchema.index({ status: 1, createdAt: -1 });

export default model<IRepairRequest, Model<IRepairRequest>>('RepairRequest', repairRequestSchema);
