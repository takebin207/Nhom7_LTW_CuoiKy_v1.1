import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { getPaging, pagedResult, escapeRegex } from '../utils/pagination.js';

// GET /api/users?q=&status=&page=&limit=   (chu tro xem danh sach nguoi thue)
export const getUsers = async (req, res) => {
  const { q, status } = req.query;
  const { page, limit, skip } = getPaging(req.query);

  const filter = { role: 'tenant' };
  if (q) {
    const regex = new RegExp(escapeRegex(q.trim()), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }
  if (status === 'active') filter.isActive = true;
  if (status === 'locked') filter.isActive = false;

  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  res.json(pagedResult(items, total, page, limit));
};

// GET /api/users/:id
export const getUserById = async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, role: 'tenant' });
  if (!user) throw new ApiError(404, 'Không tìm thấy người thuê');
  res.json(user);
};

const validateTenant = (body, isCreate) => {
  const { name, email, password, phone, idCard } = body;
  const errors = {};
  if (isCreate || name !== undefined) {
    if (!name || !name.trim()) errors.name = 'Vui lòng nhập họ tên';
  }
  if (isCreate && (!email || !/^\S+@\S+\.\S+$/.test(email))) errors.email = 'Email không hợp lệ';
  if (isCreate && (!password || password.length < 6)) errors.password = 'Mật khẩu tối thiểu 6 ký tự';
  if (phone && !/^0\d{9}$/.test(phone)) errors.phone = 'Số điện thoại không hợp lệ';
  if (idCard && !/^\d{12}$/.test(idCard)) errors.idCard = 'CCCD gồm 12 chữ số';
  return errors;
};

// POST /api/users  (chu tro tao tai khoan cho nguoi thue)
export const createUser = async (req, res) => {
  const errors = validateTenant(req.body, true);
  if (Object.keys(errors).length) throw new ApiError(400, 'Dữ liệu không hợp lệ', errors);

  const { name, email, password, phone, idCard } = req.body;
  const existed = await User.findOne({ email: email.toLowerCase() });
  if (existed) throw new ApiError(409, 'Email đã được sử dụng', { email: 'Email đã được sử dụng' });

  const user = await User.create({ name, email, password, phone, idCard, role: 'tenant' });
  res.status(201).json(user);
};

// PATCH /api/users/:id  (sua thong tin, khoa / mo khoa)
export const updateUser = async (req, res) => {
  const errors = validateTenant(req.body, false);
  if (Object.keys(errors).length) throw new ApiError(400, 'Dữ liệu không hợp lệ', errors);

  const user = await User.findOne({ _id: req.params.id, role: 'tenant' });
  if (!user) throw new ApiError(404, 'Không tìm thấy người thuê');

  const { name, phone, idCard, isActive } = req.body;
  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (idCard !== undefined) user.idCard = idCard;
  if (typeof isActive === 'boolean') user.isActive = isActive;
  // TODO (TV3): khong cho khoa nguoi dang co hop dong active

  await user.save();
  res.json(user);
};

// DELETE /api/users/:id  -> chi khoa tai khoan, khong xoa han vi con lien quan hop dong, hoa don
export const deleteUser = async (req, res) => {
  const user = await User.findOneAndUpdate(
    { _id: req.params.id, role: 'tenant' },
    { isActive: false },
    { new: true }
  );
  if (!user) throw new ApiError(404, 'Không tìm thấy người thuê');
  res.json({ message: 'Đã khóa tài khoản', user });
};
