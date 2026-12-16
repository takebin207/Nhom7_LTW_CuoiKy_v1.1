import type { Request, Response } from 'express';
import Building from '../models/Building.js';
import Room from '../models/Room.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';

const validateBuilding = (body: {
  name?: string;
  address?: string;
  elecPrice?: number;
  waterPrice?: number;
  serviceFee?: number;
  elecTiers?: unknown;
  bank?: unknown;
}) => {
  const errors: Record<string, string> = {};
  if (!body.name?.trim()) errors.name = 'Vui lòng nhập tên dãy trọ';
  if (!body.address?.trim()) errors.address = 'Vui lòng nhập địa chỉ';
  for (const field of ['elecPrice', 'waterPrice', 'serviceFee'] as const) {
    if (body[field] !== undefined && (typeof body[field] !== 'number' || body[field]! < 0)) {
      errors[field] = 'Giá trị không hợp lệ';
    }
  }
  if (body.elecTiers !== undefined) {
    if (!Array.isArray(body.elecTiers)) errors.elecTiers = 'Bậc giá điện không hợp lệ';
    else if (body.elecTiers.some((tier) => typeof tier !== 'object' || tier === null)) {
      errors.elecTiers = 'Bậc giá điện không hợp lệ';
    }
  }
  // bank = null nghia la xoa tai khoan; neu gui len thi phai du 3 truong hop le
  if (body.bank !== undefined && body.bank !== null) {
    const bank = body.bank as { bin?: unknown; accountNo?: unknown; accountName?: unknown };
    if (typeof bank !== 'object') errors.bank = 'Tài khoản ngân hàng không hợp lệ';
    else {
      if (typeof bank.bin !== 'string' || !/^\d{6}$/.test(bank.bin)) errors['bank.bin'] = 'Vui lòng chọn ngân hàng';
      if (typeof bank.accountNo !== 'string' || !/^\d{6,19}$/.test(bank.accountNo.trim())) {
        errors['bank.accountNo'] = 'Số tài khoản chỉ gồm 6–19 chữ số';
      }
      if (typeof bank.accountName !== 'string' || !bank.accountName.trim() || bank.accountName.trim().length > 50) {
        errors['bank.accountName'] = 'Vui lòng nhập tên chủ tài khoản (tối đa 50 ký tự)';
      }
    }
  }
  return errors;
};

// GET /api/buildings/public  (khong can dang nhap) - danh sach nha tro de nguoi thue chon khi dang ky
export const getPublicBuildings = async (_req: Request, res: Response) => {
  const ownerIds = await User.find({ role: 'owner', isActive: true, isApproved: true }).distinct('_id');
  const items = await Building.find({ owner: { $in: ownerIds } }).select('name address').sort({ name: 1 });
  res.json(items);
};

export const getBuildings = async (req: Request, res: Response) => {
  const items = await Building.find({ owner: req.user!._id }).sort({ name: 1 });
  res.json(items);
};

export const createBuilding = async (req: Request, res: Response) => {
  const body = req.body || {};
  const errors = validateBuilding(body);
  if (Object.keys(errors).length) throw new ApiError(400, 'Dữ liệu không hợp lệ', errors);
  const building = await Building.create({ ...body, owner: req.user!._id });
  res.status(201).json(building);
};

export const updateBuilding = async (req: Request, res: Response) => {
  const body = req.body || {};
  const errors = validateBuilding(body);
  if (Object.keys(errors).length) throw new ApiError(400, 'Dữ liệu không hợp lệ', errors);
  const building = await Building.findOneAndUpdate(
    { _id: req.params.id, owner: req.user!._id },
    body,
    { new: true, runValidators: true }
  );
  if (!building) throw new ApiError(404, 'Không tìm thấy dãy trọ');
  res.json(building);
};

export const deleteBuilding = async (req: Request, res: Response) => {
  const building = await Building.findOne({ _id: req.params.id, owner: req.user!._id });
  if (!building) throw new ApiError(404, 'Không tìm thấy dãy trọ');
  const roomCount = await Room.countDocuments({ building: building._id });
  if (roomCount > 0) throw new ApiError(400, 'Không thể xóa dãy trọ còn phòng');
  await building.deleteOne();
  res.json({ message: 'Đã xóa dãy trọ' });
};
