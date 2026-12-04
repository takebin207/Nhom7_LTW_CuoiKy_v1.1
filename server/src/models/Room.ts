import { Schema, model, type HydratedDocument, type Model, type Types } from 'mongoose';

export type RoomStatus = 'empty' | 'rented' | 'repairing';

export interface IRoom {
  building: Types.ObjectId;
  code: string;
  price: number;
  area: number;
  floor: number;
  maxPeople: number;
  status: RoomStatus;
  description: string;
  images: string[];
}

export type RoomDoc = HydratedDocument<IRoom>;

const roomSchema = new Schema<IRoom>(
  {
    building: { type: Schema.Types.ObjectId, ref: 'Building', required: true },
    code: { type: String, required: [true, 'Vui lòng nhập mã phòng'], trim: true },
    price: { type: Number, required: true, min: 0 },
    area: { type: Number, required: true, min: 0 },
    floor: { type: Number, required: true, min: 0 },
    maxPeople: { type: Number, required: true, min: 1, default: 2 },
    status: { type: String, enum: ['empty', 'rented', 'repairing'], default: 'empty' },
    description: { type: String, default: '', trim: true },
    images: { type: [String], default: [] },
  },
  { timestamps: true }
);

roomSchema.index({ building: 1, code: 1 }, { unique: true });

export default model<IRoom, Model<IRoom>>('Room', roomSchema);
