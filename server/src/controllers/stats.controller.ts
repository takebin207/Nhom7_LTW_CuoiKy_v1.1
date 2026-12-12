import type { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import ApiError from '../utils/ApiError.js';
import Building from '../models/Building.js';
import Invoice from '../models/Invoice.js';
import Room from '../models/Room.js';
import User from '../models/User.js';
import { sendRemindEmail } from '../services/mailService.js';

const REMIND_COOLDOWN_MS = 30 * 1000;
const lastRemindedMap = new Map<string, number>();

type AuthUser = {
  _id?: mongoose.Types.ObjectId | string;
  id?: mongoose.Types.ObjectId | string;
  userId?: mongoose.Types.ObjectId | string;
};

const getDynamicModel = (name: string) => {
  return mongoose.models[name] || mongoose.model(name, new mongoose.Schema({}, { strict: false }));
};

const getOwnerObjectId = (req: Request): mongoose.Types.ObjectId => {
  const user = (req as Request & { user?: AuthUser }).user;
  const rawId = user?._id ?? user?.id ?? user?.userId;
  if (!rawId || !mongoose.Types.ObjectId.isValid(String(rawId))) {
    throw new ApiError(401, 'Chưa đăng nhập');
  }
  return new mongoose.Types.ObjectId(String(rawId));
};

const getOwnerRoomIds = async (ownerId: mongoose.Types.ObjectId): Promise<mongoose.Types.ObjectId[]> => {
  const buildings = await Building.find({ owner: ownerId }).select('_id').lean();
  const buildingIds = buildings.map((b) => b._id);
  if (buildingIds.length === 0) return [];

  const rooms = await Room.find({ building: { $in: buildingIds } }).select('_id').lean();
  return rooms.map((r) => new mongoose.Types.ObjectId(String(r._id)));
};

export const getOverview = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ownerId = getOwnerObjectId(req);
    const roomIds = await getOwnerRoomIds(ownerId);

    if (roomIds.length === 0) {
      res.json({
        totalRooms: 0,
        rentedRooms: 0,
        emptyRooms: 0,
        repairingRooms: 0,
        totalTenants: 0,
        pendingRepairs: 0,
        totalDebt: 0,
        monthlyRevenue: 0,
      });
      return;
    }

    const RepairRequest = getDynamicModel('RepairRequest');
    const Contract = mongoose.models.Contract;

    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const [
      totalRooms,
      rentedRooms,
      emptyRooms,
      repairingRooms,
      contractTenantIds,
      invoiceTenantIds,
      pendingRepairs,
      debtResult,
      monthlyRevResult,
    ] = await Promise.all([
      Room.countDocuments({ _id: { $in: roomIds } }),
      Room.countDocuments({ _id: { $in: roomIds }, status: 'rented' }),
      Room.countDocuments({ _id: { $in: roomIds }, status: 'empty' }),
      Room.countDocuments({ _id: { $in: roomIds }, status: 'repairing' }),
      Contract ? Contract.distinct('tenant', { room: { $in: roomIds } }) : Promise.resolve([]),
      Invoice.distinct('tenant', { room: { $in: roomIds } }),
      RepairRequest.countDocuments({ room: { $in: roomIds }, status: { $ne: 'done' } }),
      Invoice.aggregate([
        { $match: { room: { $in: roomIds }, status: 'unpaid' } },
        { $group: { _id: null, totalDebt: { $sum: '$total' } } },
      ]),
      Invoice.aggregate([
        { $match: { room: { $in: roomIds }, status: 'paid', month: currentMonth } },
        { $group: { _id: null, monthlyRevenue: { $sum: '$total' } } },
      ]),
    ]);

    const uniqueTenantIds = new Set(
      [...contractTenantIds, ...invoiceTenantIds].filter(Boolean).map((id) => String(id))
    );

    res.json({
      totalRooms,
      rentedRooms,
      emptyRooms,
      repairingRooms,
      totalTenants: uniqueTenantIds.size,
      pendingRepairs,
      totalDebt: debtResult[0]?.totalDebt || 0,
      monthlyRevenue: monthlyRevResult[0]?.monthlyRevenue || 0,
    });
  } catch (err) {
    next(err);
  }
};

export const getRevenue = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rawYear = req.query.year ?? String(new Date().getFullYear());
    if (typeof rawYear !== 'string' || !/^\d{4}$/.test(rawYear)) {
      return next(new ApiError(400, 'Tham số năm không hợp lệ (phải gồm 4 chữ số)'));
    }

    const ownerId = getOwnerObjectId(req);
    const roomIds = await getOwnerRoomIds(ownerId);
    const year = rawYear;

    const stats =
      roomIds.length === 0
        ? []
        : await Invoice.aggregate([
            {
              $match: {
                room: { $in: roomIds },
                status: 'paid',
                month: { $regex: `^${year}-` },
              },
            },
            { $group: { _id: '$month', revenue: { $sum: '$total' } } },
          ]);

    const items = [];
    for (let i = 1; i <= 12; i++) {
      const m = i < 10 ? `0${i}` : `${i}`;
      const key = `${year}-${m}`;
      const found = stats.find((s) => s._id === key);
      items.push({
        month: `T${i}`,
        revenue: found ? found.revenue : 0,
      });
    }

    res.json({ year, items });
  } catch (err) {
    next(err);
  }
};

export const getDebtors = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ownerId = getOwnerObjectId(req);
    const roomIds = await getOwnerRoomIds(ownerId);

    if (roomIds.length === 0) {
      res.json({ items: [], total: 0 });
      return;
    }

    const items = await Invoice.aggregate([
      { $match: { room: { $in: roomIds }, status: 'unpaid' } },
      {
        $lookup: {
          from: 'rooms',
          localField: 'room',
          foreignField: '_id',
          as: 'roomInfo',
        },
      },
      { $unwind: { path: '$roomInfo', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'users',
          localField: 'tenant',
          foreignField: '_id',
          as: 'tenantInfo',
        },
      },
      { $unwind: { path: '$tenantInfo', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 1,
          month: 1,
          total: 1,
          roomCode: { $ifNull: ['$roomInfo.code', 'N/A'] },
          tenantName: { $ifNull: ['$tenantInfo.name', 'Người thuê'] },
          tenantEmail: { $ifNull: ['$tenantInfo.email', ''] },
        },
      },
      { $sort: { month: -1 } },
    ]);

    res.json({ items, total: items.length });
  } catch (err) {
    next(err);
  }
};

export const remindDebtor = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ownerId = getOwnerObjectId(req);

    const { invoiceId } = req.body as { invoiceId?: string };
    if (!invoiceId || !mongoose.Types.ObjectId.isValid(invoiceId)) {
      throw new ApiError(400, 'Mã hóa đơn không hợp lệ');
    }

    const invoice = await Invoice.findById(invoiceId).lean();
    if (!invoice) {
      throw new ApiError(404, 'Không tìm thấy hóa đơn');
    }

    const roomIds = await getOwnerRoomIds(ownerId);
    const isOwnedRoom = roomIds.some((id) => id.toString() === String(invoice.room));
    if (!isOwnedRoom) {
      throw new ApiError(403, 'Bạn không có quyền gửi nhắc nợ cho hóa đơn này');
    }

    if (invoice.status === 'paid') {
      throw new ApiError(400, 'Hóa đơn này đã thanh toán');
    }

    const now = Date.now();
    const lastSent = lastRemindedMap.get(invoiceId);
    if (lastSent && now - lastSent < REMIND_COOLDOWN_MS) {
      const waitSec = Math.ceil((REMIND_COOLDOWN_MS - (now - lastSent)) / 1000);
      throw new ApiError(429, `Vui lòng đợi ${waitSec} giây trước khi gửi nhắc nợ lại`);
    }

    const [room, tenant] = await Promise.all([
      Room.findById(invoice.room).select('code').lean(),
      User.findById(invoice.tenant).select('name email').lean(),
    ]);

    if (!tenant?.email) {
      throw new ApiError(400, 'Người thuê chưa có email');
    }

    const previewUrl = await sendRemindEmail({
      to: tenant.email,
      tenantName: tenant.name || 'Người thuê',
      roomCode: room?.code || 'N/A',
      month: invoice.month || '',
      total: invoice.total || 0,
    });

    lastRemindedMap.set(invoiceId, Date.now());

    res.json({
      message: `Đã gửi email nhắc nợ tới ${tenant.email}`,
      previewUrl,
    });
  } catch (err) {
    next(err);
  }
};