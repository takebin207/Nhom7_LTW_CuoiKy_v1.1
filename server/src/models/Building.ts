import { Schema, model, type HydratedDocument, type Model, type Types } from 'mongoose';

export interface ElecTier {
  upTo: number;
  price: number;
}

export interface IBuilding {
  name: string;
  address: string;
  owner: Types.ObjectId;
  elecPrice: number;
  waterPrice: number;
  serviceFee: number;
  elecTiers: ElecTier[];
}

export type BuildingDoc = HydratedDocument<IBuilding>;

const tierSchema = new Schema<ElecTier>(
  {
    upTo: { type: Number, required: true, min: 0 },
    price: { type: Number, required: true, min: 0 },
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
  },
  { timestamps: true }
);

export default model<IBuilding, Model<IBuilding>>('Building', buildingSchema);
