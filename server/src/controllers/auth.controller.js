import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';

// payload chi co id va role, khong de email/password
const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });

const checkRegisterInput = ({ name, email, password, phone }) => {
  const errors = {};
  if (!name || !name.trim()) errors.name = 'Vui lòng nhập họ tên';
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) errors.email = 'Email không hợp lệ';
  if (!password || password.length < 6) errors.password = 'Mật khẩu tối thiểu 6 ký tự';
  if (phone && !/^0\d{9}$/.test(phone)) errors.phone = 'Số điện thoại không hợp lệ';
  return errors;
};

// POST /api/auth/register  -> chi tao tai khoan nguoi thue
export const register = async (req, res) => {
  const { name, email, password, phone } = req.body;

  const errors = checkRegisterInput(req.body);
  if (Object.keys(errors).length) throw new ApiError(400, 'Dữ liệu không hợp lệ', errors);

  const existed = await User.findOne({ email: email.toLowerCase() });
  if (existed) throw new ApiError(409, 'Email đã được sử dụng', { email: 'Email đã được sử dụng' });

  const user = await User.create({ name, email, password, phone, role: 'tenant' });
  res.status(201).json({ token: signToken(user), user });
};

// POST /api/auth/login
export const login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw new ApiError(400, 'Vui lòng nhập email và mật khẩu');

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.checkPassword(password))) {
    throw new ApiError(401, 'Email hoặc mật khẩu không đúng');
  }
  if (!user.isActive) throw new ApiError(403, 'Tài khoản đã bị khóa');

  res.json({ token: signToken(user), user });
};

// GET /api/auth/me
export const getMe = async (req, res) => {
  res.json(req.user);
};

// PATCH /api/auth/me  -> chi cho sua mot so truong
export const updateMe = async (req, res) => {
  const { name, phone } = req.body;
  const errors = {};
  if (name !== undefined && !name.trim()) errors.name = 'Họ tên không được để trống';
  if (phone && !/^0\d{9}$/.test(phone)) errors.phone = 'Số điện thoại không hợp lệ';
  if (Object.keys(errors).length) throw new ApiError(400, 'Dữ liệu không hợp lệ', errors);

  if (name !== undefined) req.user.name = name;
  if (phone !== undefined) req.user.phone = phone;
  await req.user.save();
  res.json(req.user);
};

// PATCH /api/auth/me/password
export const changePassword = async (req, res) => {
  const { oldPassword, newPassword } = req.body;
  if (!newPassword || newPassword.length < 6) {
    throw new ApiError(400, 'Dữ liệu không hợp lệ', { newPassword: 'Mật khẩu mới tối thiểu 6 ký tự' });
  }

  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.checkPassword(oldPassword || ''))) {
    throw new ApiError(400, 'Dữ liệu không hợp lệ', { oldPassword: 'Mật khẩu cũ không đúng' });
  }

  user.password = newPassword;
  await user.save();
  res.json({ message: 'Đổi mật khẩu thành công' });
};
