import type { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import ApiError from '../utils/ApiError.js';
import Room from '../models/Room.js';
import User from '../models/User.js';
import { sendRemindEmail } from '../services/mailService.js';

const REMIND_COOLDOWN_MS = 30 * 1000;
const lastRemindedMap = new Map<string, number>();

const getModel = (name: string) => {
  return mongoose.models[name] || mongoose.model(name, new mongoose.Schema({}, { strict: false }));
};

export const getOverview = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const Invoice = getModel('Invoice');
    const RepairRequest = getModel('RepairRequest');

    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const [
      totalRooms,
      rentedRooms,
      emptyRooms,
      repairingRooms,
      totalTenants,
      pendingRepairs,
      debtResult,
      monthlyRevResult,
    ] = await Promise.all([
      Room.countDocuments(),
      Room.countDocuments({ status: 'rented' }),
      Room.countDocuments({ status: 'empty' }),
      Room.countDocuments({ status: { $in: ['maintenance', 'repairing'] } }),
      User.countDocuments({ role: 'tenant', isActive: true }),
      RepairRequest.countDocuments({ status: { $ne: 'done' } }),
      Invoice.aggregate([
        { $match: { status: 'unpaid' } },
        { $group: { _id: null, totalDebt: { $sum: '$total' } } },
      ]),
      Invoice.aggregate([
        { $match: { status: 'paid', month: currentMonth } },
        { $group: { _id: null, monthlyRevenue: { $sum: '$total' } } },
      ]),
    ]);

    res.json({
      totalRooms,
      rentedRooms,
      emptyRooms,
      repairingRooms,
      totalTenants,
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

    const year = rawYear;
    const Invoice = getModel('Invoice');

    const stats = await Invoice.aggregate([
      { $match: { status: 'paid', month: { $regex: `^${year}-` } } },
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

export const getDebtors = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const Invoice = getModel('Invoice');

    const items = await Invoice.aggregate([
      { $match: { status: 'unpaid' } },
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
    const { invoiceId } = req.body as { invoiceId?: string };
    if (!invoiceId || !mongoose.Types.ObjectId.isValid(invoiceId)) {
      throw new ApiError(400, 'Mã hóa đơn không hợp lệ');
    }

    const now = Date.now();
    const lastSent = lastRemindedMap.get(invoiceId);
    if (lastSent && now - lastSent < REMIND_COOLDOWN_MS) {
      const waitSec = Math.ceil((REMIND_COOLDOWN_MS - (now - lastSent)) / 1000);
      throw new ApiError(429, `Vui lòng đợi ${waitSec} giây trước khi gửi nhắc nợ lại`);
    }

    const Invoice = getModel('Invoice');
    const invoice = await Invoice.findById(invoiceId).lean<{
      room?: mongoose.Types.ObjectId;
      tenant?: mongoose.Types.ObjectId;
      month?: string;
      total?: number;
      status?: string;
    }>();

    if (!invoice) {
      throw new ApiError(404, 'Không tìm thấy hóa đơn');
    }
    if (invoice.status === 'paid') {
      throw new ApiError(400, 'Hóa đơn này đã thanh toán');
    }

    const [room, tenant] = await Promise.all([
      invoice.room ? Room.findById(invoice.room).select('code').lean() : null,
      invoice.tenant ? User.findById(invoice.tenant).select('name email').lean() : null,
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