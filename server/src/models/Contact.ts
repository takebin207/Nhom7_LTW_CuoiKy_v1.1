import { Schema, model, type Model, type Types } from 'mongoose';

export type ContactStatus = 'new' | 'done';

export interface IContact {
  room: Types.ObjectId;
  name: string;
  phone: string;
  message: string;
  status: ContactStatus;
}

const contactSchema = new Schema<IContact>(
  {
    room: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
    name: { type: String, required: [true, 'Vui lòng nhập họ tên'], trim: true },
    phone: {
      type: String,
      required: [true, 'Vui lòng nhập số điện thoại'],
      trim: true,
      match: [/^0\d{9}$/, 'Số điện thoại không hợp lệ'],
    },
    message: { type: String, trim: true, default: '' },
    status: { type: String, enum: ['new', 'done'], default: 'new' },
  },
  { timestamps: true }
);

export default model<IContact, Model<IContact>>('Contact', contactSchema);
