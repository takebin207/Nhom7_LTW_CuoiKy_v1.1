import type { Request, Response } from 'express';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { Types } from 'mongoose';
import Building from '../models/Building.js';
import User, { type UserDoc } from '../models/User.js';
import ApiError from '../utils/ApiError.js';

interface RegisterBody {
  name?: string;
  email?: string;
  password?: string;
  phone?: string;
  role?: string; // 'tenant' (mac dinh) hoac 'owner'
  building?: string; // nguoi thue chon nha tro muon vao
}

// payload chi co id va role, khong de email/password
const signToken = (user: UserDoc) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET as string, {
    expiresIn: (process.env.JWT_EXPIRES_IN || '1d') as SignOptions['expiresIn'],
  });

const checkRegisterInput = ({ name, email, password, phone }: RegisterBody) => {
  const errors: Record<string, string> = {};
  if (!name || !name.trim()) errors.name = 'Vui lòng nhập họ tên';
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) errors.email = 'Email không hợp lệ';
  if (!password || password.length < 6) errors.password = 'Mật khẩu tối thiểu 6 ký tự';
  if (phone && !/^0\d{9}$/.test(phone)) errors.phone = 'Số điện thoại không hợp lệ';
  return errors;
};

// Chu tro dang hoat dong cua mot day tro (de gan nguoi thue tu dang ky)
const findActiveOwnerOfBuilding = async (buildingId: string) => {
  if (!Types.ObjectId.isValid(buildingId)) return null;
  const building = await Building.findById(buildingId).select('owner');
  if (!building) return null;
  return User.findOne({ _id: building.owner, role: 'owner', isActive: true, isApproved: true }).select('_id');
};

// POST /api/auth/register
// - nguoi thue: chon nha tro, cho chu tro nha do duyet
// - chu tro: cho quan tri vien duyet
export const register = async (req: Request, res: Response) => {
  const body: RegisterBody = req.body || {};
  const role = body.role === 'owner' ? 'owner' : 'tenant';

  const errors = checkRegisterInput(body);
  let ownerId: Types.ObjectId | undefined;
  if (role === 'tenant') {
    const owner = body.building ? await findActiveOwnerOfBuilding(body.building) : null;
    if (!owner) errors.building = 'Vui lòng chọn nhà trọ bạn muốn thuê';
    else ownerId = owner._id;
  }
  if (Object.keys(errors).length) throw new ApiError(400, 'Dữ liệu không hợp lệ', errors);

  const { name, email, password, phone } = body;
  const existed = await User.findOne({ email: email!.toLowerCase() });
  if (existed) throw new ApiError(409, 'Email đã được sử dụng', { email: 'Email đã được sử dụng' });

  // tai khoan tu dang ky chua dang nhap duoc cho toi khi duoc duyet
  const user = await User.create({ name, email, password, phone, role, owner: ownerId, isApproved: false });
  res.status(201).json({
    message:
      role === 'owner'
        ? 'Đăng ký thành công. Tài khoản chủ trọ sẽ dùng được sau khi quản trị viên duyệt.'
        : 'Đăng ký thành công. Tài khoản sẽ dùng được sau khi chủ trọ duyệt.',
    user,
  });
};

// POST /api/auth/login
export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body || {};
  if (!email || !password) throw new ApiError(400, 'Vui lòng nhập email và mật khẩu');

  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
  if (!user || !(await user.checkPassword(password))) {
    throw new ApiError(401, 'Email hoặc mật khẩu không đúng');
  }
  if (!user.isActive) throw new ApiError(403, 'Tài khoản đã bị khóa');
  if (!user.isApproved) {
    const approver = user.role === 'owner' ? 'quản trị viên' : 'chủ trọ';
    throw new ApiError(403, `Tài khoản đang chờ ${approver} duyệt`);
  }

  res.json({ token: signToken(user), user });
};

// GET /api/auth/me
export const getMe = async (req: Request, res: Response) => {
  res.json(req.user);
};

// PATCH /api/auth/me  -> chi cho sua mot so truong
export const updateMe = async (req: Request, res: Response) => {
  const { name, phone } = req.body || {};
  const errors: Record<string, string> = {};
  if (name !== undefined && !String(name).trim()) errors.name = 'Họ tên không được để trống';
  if (phone && !/^0\d{9}$/.test(phone)) errors.phone = 'Số điện thoại không hợp lệ';
  if (Object.keys(errors).length) throw new ApiError(400, 'Dữ liệu không hợp lệ', errors);

  const user = req.user!;
  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  await user.save();
  res.json(user);
};

// PATCH /api/auth/me/password
export const changePassword = async (req: Request, res: Response) => {
  const { oldPassword, newPassword } = req.body || {};
  if (!newPassword || newPassword.length < 6) {
    throw new ApiError(400, 'Dữ liệu không hợp lệ', { newPassword: 'Mật khẩu mới tối thiểu 6 ký tự' });
  }

  const user = await User.findById(req.user!._id).select('+password');
  if (!user || !(await user.checkPassword(oldPassword || ''))) {
    throw new ApiError(400, 'Dữ liệu không hợp lệ', { oldPassword: 'Mật khẩu cũ không đúng' });
  }

  user.password = newPassword;
  await user.save();
  res.json({ message: 'Đổi mật khẩu thành công' });
};
