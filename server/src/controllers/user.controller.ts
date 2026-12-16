import type { Request, Response } from 'express';
import type { QueryFilter } from 'mongoose';
import User, { type IUser } from '../models/User.js';
import Contract from '../models/Contract.js';
import ApiError from '../utils/ApiError.js';
import { getPaging, pagedResult, escapeRegex } from '../utils/pagination.js';

interface TenantBody {
  name?: string;
  email?: string;
  password?: string;
  phone?: string;
  idCard?: string;
  isActive?: boolean;
}

// Moi thao tac chi tren nguoi thue cua chu tro dang dang nhap
const tenantOf = (req: Request, id?: unknown) => ({ _id: id, role: 'tenant' as const, owner: req.user!._id });

// GET /api/users?q=&status=&page=&limit=   (chu tro xem danh sach nguoi thue cua minh)
export const getUsers = async (req: Request, res: Response) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const status = req.query.status;
  const { page, limit, skip } = getPaging(req.query);

  const filter: QueryFilter<IUser> = { role: 'tenant', owner: req.user!._id };
  if (q) {
    const regex = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }
  if (status === 'active') {
    filter.isActive = true;
    filter.isApproved = true;
  }
  if (status === 'locked') filter.isActive = false;
  if (status === 'pending') filter.isApproved = false;

  const [items, total] = await Promise.all([
    // Danh sach khong tra CCCD, chi trang sua nguoi thue moi can
    User.find(filter).select('-idCard').sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  res.json(pagedResult(items, total, page, limit));
};

// GET /api/users/:id
export const getUserById = async (req: Request, res: Response) => {
  const user = await User.findOne(tenantOf(req, req.params.id));
  if (!user) throw new ApiError(404, 'Không tìm thấy người thuê');
  res.json(user);
};

const validateTenant = (body: TenantBody, isCreate: boolean) => {
  const { name, email, password, phone, idCard } = body;
  const errors: Record<string, string> = {};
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
export const createUser = async (req: Request, res: Response) => {
  const body: TenantBody = req.body || {};
  const errors = validateTenant(body, true);
  if (Object.keys(errors).length) throw new ApiError(400, 'Dữ liệu không hợp lệ', errors);

  const { name, email, password, phone, idCard } = body;
  const existed = await User.findOne({ email: email!.toLowerCase() });
  if (existed) throw new ApiError(409, 'Email đã được sử dụng', { email: 'Email đã được sử dụng' });

  const user = await User.create({ name, email, password, phone, idCard, role: 'tenant', owner: req.user!._id });
  res.status(201).json(user);
};

// PATCH /api/users/:id  (sua thong tin, khoa / mo khoa)
export const updateUser = async (req: Request, res: Response) => {
  const body: TenantBody = req.body || {};
  const errors = validateTenant(body, false);
  if (Object.keys(errors).length) throw new ApiError(400, 'Dữ liệu không hợp lệ', errors);

  const user = await User.findOne(tenantOf(req, req.params.id));
  if (!user) throw new ApiError(404, 'Không tìm thấy người thuê');

  const { name, phone, idCard, isActive } = body;
  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (idCard !== undefined) user.idCard = idCard;
  if (typeof isActive === 'boolean') {
    if (!isActive && user.isActive) {
      const hasActiveContract = await Contract.exists({ tenant: user._id, status: 'active' });
      if (hasActiveContract) {
        throw new ApiError(400, 'Không thể khóa người thuê đang có hợp đồng hiệu lực');
      }
    }
    user.isActive = isActive;
  }

  await user.save();
  res.json(user);
};

// PATCH /api/users/:id/approve  (chu tro duyet tai khoan nguoi thue tu dang ky)
export const approveUser = async (req: Request, res: Response) => {
  const user = await User.findOne(tenantOf(req, req.params.id));
  if (!user) throw new ApiError(404, 'Không tìm thấy người thuê');
  if (user.isApproved) throw new ApiError(400, 'Tài khoản này đã được duyệt');

  user.isApproved = true;
  await user.save();
  res.json(user);
};

// DELETE /api/users/:id/reject  (tu choi -> xoa han, vi tai khoan chua duyet khong co hop dong hay hoa don nao)
export const rejectUser = async (req: Request, res: Response) => {
  const user = await User.findOne(tenantOf(req, req.params.id));
  if (!user) throw new ApiError(404, 'Không tìm thấy người thuê');
  if (user.isApproved) throw new ApiError(400, 'Chỉ từ chối được tài khoản đang chờ duyệt');

  await user.deleteOne();
  res.json({ message: `Đã từ chối và xóa tài khoản ${user.email}` });
};

// DELETE /api/users/:id  -> chi khoa tai khoan, khong xoa han vi con lien quan hop dong, hoa don
export const deleteUser = async (req: Request, res: Response) => {
  const user = await User.findOne(tenantOf(req, req.params.id));
  if (!user) throw new ApiError(404, 'Không tìm thấy người thuê');

  const hasActiveContract = await Contract.exists({ tenant: user._id, status: 'active' });
  if (hasActiveContract) {
    throw new ApiError(400, 'Không thể khóa người thuê đang có hợp đồng hiệu lực');
  }

  user.isActive = false;
  await user.save();
  res.json({ message: 'Đã khóa tài khoản', user });
};
