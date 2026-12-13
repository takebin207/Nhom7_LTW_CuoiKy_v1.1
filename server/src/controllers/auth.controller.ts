import type { Request, Response } from 'express';
import jwt, { type SignOptions } from 'jsonwebtoken';
import User, { type UserDoc } from '../models/User.js';
import ApiError from '../utils/ApiError.js';

interface RegisterBody {
  name?: string;
  email?: string;
  password?: string;
  phone?: string;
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

// POST /api/auth/register  -> chi tao tai khoan nguoi thue
export const register = async (req: Request, res: Response) => {
  const body: RegisterBody = req.body || {};

  const errors = checkRegisterInput(body);
  if (Object.keys(errors).length) throw new ApiError(400, 'Dữ liệu không hợp lệ', errors);

  const { name, email, password, phone } = body;
  const existed = await User.findOne({ email: email!.toLowerCase() });
  if (existed) throw new ApiError(409, 'Email đã được sử dụng', { email: 'Email đã được sử dụng' });

  // tai khoan tu dang ky chua dang nhap duoc, phai cho chu tro duyet
  const user = await User.create({ name, email, password, phone, role: 'tenant', isApproved: false });
  res.status(201).json({
    message: 'Đăng ký thành công. Tài khoản sẽ dùng được sau khi chủ trọ duyệt.',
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
  if (!user.isApproved) throw new ApiError(403, 'Tài khoản đang chờ chủ trọ duyệt');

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
