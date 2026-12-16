import type { Request, Response } from 'express';
import type { QueryFilter } from 'mongoose';
import User, { type IUser } from '../models/User.js';
import Building from '../models/Building.js';
import ApiError from '../utils/ApiError.js';
import { escapeRegex, getPaging, pagedResult } from '../utils/pagination.js';

// Quan tri vien chi quan ly tai khoan chu tro, khong xem du lieu phong, hop dong, hoa don cua ho

// GET /api/admin/owners?q=&status=&page=&limit=
export const getOwners = async (req: Request, res: Response) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const status = req.query.status;
  const { page, limit, skip } = getPaging(req.query);

  const filter: QueryFilter<IUser> = { role: 'owner' };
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

  const [owners, total] = await Promise.all([
    User.find(filter).select('-idCard').sort({ isApproved: 1, createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  // kem so day tro va so nguoi thue de admin biet chu tro nao dang dung
  const items = await Promise.all(
    owners.map(async (o) => {
      const [buildingCount, tenantCount] = await Promise.all([
        Building.countDocuments({ owner: o._id }),
        User.countDocuments({ role: 'tenant', owner: o._id }),
      ]);
      return { ...o.toJSON(), buildingCount, tenantCount };
    })
  );

  res.json(pagedResult(items, total, page, limit));
};

const findOwner = async (id: unknown) => {
  const owner = await User.findOne({ _id: id, role: 'owner' });
  if (!owner) throw new ApiError(404, 'Không tìm thấy chủ trọ');
  return owner;
};

// PATCH /api/admin/owners/:id/approve
export const approveOwner = async (req: Request, res: Response) => {
  const owner = await findOwner(req.params.id);
  if (owner.isApproved) throw new ApiError(400, 'Tài khoản này đã được duyệt');
  owner.isApproved = true;
  await owner.save();
  res.json(owner);
};

// DELETE /api/admin/owners/:id/reject  (chi tai khoan dang cho duyet, chua co du lieu nao)
export const rejectOwner = async (req: Request, res: Response) => {
  const owner = await findOwner(req.params.id);
  if (owner.isApproved) throw new ApiError(400, 'Chỉ từ chối được tài khoản đang chờ duyệt');
  await owner.deleteOne();
  res.json({ message: `Đã từ chối và xóa tài khoản ${owner.email}` });
};

// PATCH /api/admin/owners/:id/active  body { isActive }  (khoa / mo khoa)
export const setOwnerActive = async (req: Request, res: Response) => {
  const { isActive } = req.body || {};
  if (typeof isActive !== 'boolean') throw new ApiError(400, 'Thiếu trạng thái khóa / mở khóa');
  const owner = await findOwner(req.params.id);
  owner.isActive = isActive;
  await owner.save();
  res.json(owner);
};
