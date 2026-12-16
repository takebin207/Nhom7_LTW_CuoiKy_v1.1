import { Schema, model, type HydratedDocument, type Model, type Types } from 'mongoose';
import bcrypt from 'bcryptjs';

// admin: quan tri vien, duyet tai khoan chu tro moi dang ky
export type Role = 'admin' | 'owner' | 'landlord' | 'tenant';

export interface IUser {
  name: string;
  email: string;
  password: string;
  phone?: string;
  idCard?: string; // CCCD, nguoi thue moi can
  role: Role;
  isActive: boolean;
  isApproved: boolean; // nguoi thue tu dang ky cho chu tro duyet, chu tro tu dang ky cho admin duyet
  owner?: Types.ObjectId; // nguoi thue thuoc chu tro nao (chi role tenant)
}

interface IUserMethods {
  checkPassword(plain: string): Promise<boolean>;
}

type UserModel = Model<IUser, object, IUserMethods>;
export type UserDoc = HydratedDocument<IUser, IUserMethods>;

const userSchema = new Schema<IUser, UserModel, IUserMethods>(
  {
    name: { type: String, required: [true, 'Vui lòng nhập họ tên'], trim: true, maxlength: 60 },
    email: {
      type: String,
      required: [true, 'Vui lòng nhập email'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Email không hợp lệ'],
    },
    password: { type: String, required: true, minlength: 6, select: false },
    phone: { type: String, trim: true, match: [/^0\d{9}$/, 'Số điện thoại phải gồm 10 số, bắt đầu bằng 0'] },
    idCard: { type: String, trim: true },
    role: { type: String, enum: ['admin', 'owner', 'landlord', 'tenant'], default: 'tenant' },
    isActive: { type: Boolean, default: true },
    // mac dinh true de tai khoan cu va tai khoan chu tro tao khong bi anh huong; chi dang ky moi la false
    isApproved: { type: Boolean, default: true },
    owner: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  },
  { timestamps: true }
);

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.method('checkPassword', function (plain: string) {
  return bcrypt.compare(plain, this.password);
});

// khong bao gio tra password ra ngoai
userSchema.set('toJSON', {
  transform: (doc, ret) => {
    const { password: _password, __v: _v, ...rest } = ret;
    return rest;
  },
});

export default model<IUser, UserModel>('User', userSchema);
