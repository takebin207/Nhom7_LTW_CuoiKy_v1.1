import { Schema, model, type HydratedDocument, type Model, type Types } from 'mongoose';

export type ContractStatus = 'active' | 'ended';

export interface IContract {
  room: Types.ObjectId;
  tenant: Types.ObjectId;
  startDate: Date;
  endDate: Date;
  rentPrice: number;
  deposit: number;
  status: ContractStatus;
  endedAt?: Date;
  note: string;
}

export type ContractDoc = HydratedDocument<IContract>;

const contractSchema = new Schema<IContract>(
  {
    room: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
    tenant: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    rentPrice: { type: Number, required: true, min: 0 },
    deposit: { type: Number, required: true, min: 0, default: 0 },
    status: { type: String, enum: ['active', 'ended'], default: 'active' },
    endedAt: { type: Date },
    note: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

contractSchema.index({ room: 1, status: 1 });
contractSchema.index({ tenant: 1, status: 1 });

export default model<IContract, Model<IContract>>('Contract', contractSchema);
