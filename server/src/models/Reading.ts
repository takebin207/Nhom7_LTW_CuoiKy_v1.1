import { Schema, model, type HydratedDocument, type Model, type Types } from 'mongoose';

export interface IReading {
  room: Types.ObjectId;
  month: string; // dinh dang YYYY-MM
  elecOld: number;
  elecNew: number;
  waterOld: number;
  waterNew: number;
}

export type ReadingDoc = HydratedDocument<IReading>;

const readingSchema = new Schema<IReading>(
  {
    room: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
    month: {
      type: String,
      required: [true, 'Vui lòng chọn tháng'],
      trim: true,
      match: [/^\d{4}-(0[1-9]|1[0-2])$/, 'Tháng phải có định dạng YYYY-MM'],
    },
    elecOld: { type: Number, required: true, min: [0, 'Chỉ số điện cũ không được âm'] },
    elecNew: { type: Number, required: true, min: [0, 'Chỉ số điện mới không được âm'] },
    waterOld: { type: Number, required: true, min: [0, 'Chỉ số nước cũ không được âm'] },
    waterNew: { type: Number, required: true, min: [0, 'Chỉ số nước mới không được âm'] },
  },
  { timestamps: true }
);

// Moi phong chi co 1 ban ghi chi so trong 1 thang
readingSchema.index({ room: 1, month: 1 }, { unique: true });

export default model<IReading, Model<IReading>>('Reading', readingSchema);
